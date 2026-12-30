/* Hoja / Modal de Escaneo y Edición de Comida (Tablero 21: Foto → resultado).
 * Permite:
 * 1. Tomar o elegir foto (comprimida en memoria, sin guardar imagen en IndexedDB).
 * 2. Ver el desglose de alimentos detectados por IA o añadidos a mano.
 * 3. Ajustar gramos con − / + recalculando kcal y macros en tiempo real.
 * 4. Añadir alimentos faltantes desde el catálogo rápido o escribiendo nombre y gramos.
 * 5. Elegir comida (Desayuno, Almuerzo, Merienda, Cena) y guardar en el día. */

import {
  MEAL_TYPES, defaultMealTypeByHour, stepForGrams, recalcItemGrams, buildItemFromCatalog, summarizeItems, buildMealTitle,
} from '../services/nutrition.js';
import { COMMON_FOODS } from '../services/food-catalog.js';
import { analyzeMealImage, analyzeMealText } from '../services/meal-ai.js';
import { saveMeal, deleteMeal, getMealById, todayMealsSummary } from '../services/meals.js';
import { saveAiReport, reportMailtoUrl } from '../services/bia/reports.js';
import { esc, fmtNum, toast } from './dom.js';
import { biaOrbHtml, mountAllBiaOrbs } from './bia-orb.js';
import { runLongWait } from './long-wait.js';
import { compressImageFile } from './image.js';
import { icons } from './icons.js';
import { openReportSheet } from './report-sheet.js';

let activeOverlay = null;

function revokeIfNeeded(url) {
  if (url && url.startsWith('blob:')) {
    try { URL.revokeObjectURL(url); } catch { /* ignore */ }
  }
}

/* Abre el selector nativo de archivo/cámara o abre directamente la hoja de resultado. */
export function triggerPhotoPicker({ onSaved, defaultTipo } = {}) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.hidden = true;
  document.body.appendChild(input);

  const cleanup = () => {
    setTimeout(() => input.remove(), 500);
  };

  input.addEventListener('cancel', cleanup, { once: true });
  input.addEventListener('change', async () => {
    const file = input.files?.[0];
    cleanup();
    if (!file) return;
    await openMealResultSheet({ file, onSaved, defaultTipo });
  }, { once: true });

  input.click();
}

/* Abre la hoja Tablero 21 ("Foto → resultado" o "Añadir / Editar comida"). */
export async function openMealResultSheet({
  file = null,
  existingMeal = null,
  initialResult = null,
  manualMode = false,
  defaultTipo = null,
  onSaved = null,
} = {}) {
  if (activeOverlay) {
    activeOverlay._close?.();
    activeOverlay = null;
  }

  let currentFile = file || null;
  let compressedData = null;
  let previewUrl = currentFile ? URL.createObjectURL(currentFile) : null;
  let isAnalyzing = Boolean(currentFile);
  let analysisError = '';
  let analysisErrorCode = '';
  let selectedTipo = existingMeal?.tipo || defaultTipo || defaultMealTypeByHour();
  if (!MEAL_TYPES.includes(selectedTipo)) selectedTipo = 'Almuerzo';

  let items = [];
  let customPlatoName = existingMeal?.nombre || '';
  let showAddForm = Boolean(manualMode && !existingMeal && !initialResult && !currentFile);
  let usedAi = Boolean(currentFile || initialResult || existingMeal?.origen === 'foto');
  let reportedAi = false;

  if (existingMeal) {
    items = (existingMeal.items && existingMeal.items.length)
      ? existingMeal.items.map((i) => recalcItemGrams(i, i.gramos))
      : [
          recalcItemGrams(
            {
              nombre: existingMeal.nombre || 'Plato registrado',
              gramos: 250,
              kcal: existingMeal.kcal,
              proteina: existingMeal.proteina,
              carbos: existingMeal.carbos,
              grasa: existingMeal.grasa,
            },
            250
          ),
        ];
  } else if (initialResult) {
    items = (initialResult.items || []).map((i) => recalcItemGrams(i, i.gramos));
    customPlatoName = initialResult.plato || '';
  }

  const overlay = document.createElement('div');
  overlay.className = 'meal-sheet-backdrop';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Resultado de comida');
  activeOverlay = overlay;

  let closed = false;
  const onHashChange = () => closeSheet();
  const onKeyDown = (e) => {
    if (e.key === 'Escape') closeSheet();
  };

  const closeSheet = () => {
    if (closed) return;
    closed = true;
    window.removeEventListener('hashchange', onHashChange);
    document.removeEventListener('keydown', onKeyDown);
    revokeIfNeeded(previewUrl);
    previewUrl = null;
    overlay.remove();
    if (activeOverlay === overlay) activeOverlay = null;
  };
  overlay._close = closeSheet;
  window.addEventListener('hashchange', onHashChange);
  document.addEventListener('keydown', onKeyDown);

  const renderHeroPlate = () => {
    if (previewUrl) {
      return `
        <div class="meal-photo-hero">
          <img src="${esc(previewUrl)}" alt="Foto del plato" class="meal-photo-img" />
          <div class="meal-photo-frame" aria-hidden="true"></div>
          ${isAnalyzing ? `
            <div class="meal-photo-scanning">
              ${biaOrbHtml({ state: 'thinking', size: 28 })}
              <span>Bía está analizando tu plato…</span>
            </div>
          ` : ''}
        </div>
      `;
    }
    return `
      <div class="meal-photo-hero meal-photo-hero--art" aria-hidden="true">
        <div class="meal-plate-art">
          <span class="meal-plate-item meal-plate-item--rice"></span>
          <span class="meal-plate-item meal-plate-item--protein"></span>
          <span class="meal-plate-item meal-plate-item--veg"></span>
        </div>
        <div class="meal-photo-frame"></div>
        ${isAnalyzing ? `
          <div class="meal-photo-scanning">
            ${biaOrbHtml({ state: 'thinking', size: 28 })}
            <span>Bía está analizando tu plato…</span>
          </div>
        ` : ''}
      </div>
    `;
  };

  const renderItemsAndTotals = () => {
    const listEl = overlay.querySelector('#meal-items-list');
    const totalsEl = overlay.querySelector('#meal-totals-box');
    const saveBtn = overlay.querySelector('#btn-save-meal');
    const retakeBtn = overlay.querySelector('#btn-retake-photo');

    if (retakeBtn) {
      retakeBtn.textContent = previewUrl ? 'Repetir foto' : 'Subir foto';
    }

    if (listEl) {
      if (isAnalyzing) {
        listEl.innerHTML = `
          <div class="meal-items-placeholder">
            Detectando ingredientes y calculando porciones…
          </div>
        `;
      } else if (!items.length && analysisError) {
        const isNotFood = analysisErrorCode === 'NOT_FOOD';
        listEl.innerHTML = `
          <div class="meal-items-placeholder">
            <p class="meal-items-error">${esc(analysisError)}</p>
            <button type="button" class="btn btn-sm" data-action="${isNotFood ? 'retake' : 'retry-scan'}">
              ${isNotFood ? 'Tomar otra foto' : 'Reintentar análisis con IA'}
            </button>
          </div>
        `;
      } else if (!items.length) {
        listEl.innerHTML = `
          <div class="meal-items-placeholder">
            Aún no hay alimentos en el plato. Usa las opciones de abajo para añadirlos.
          </div>
        `;
      } else {
        listEl.innerHTML = items.map((it, idx) => `
          <div class="meal-item-row" data-idx="${idx}">
            <span class="meal-item-name">${esc(it.nombre)}</span>
            <span class="meal-item-stepper">
              <button type="button" class="meal-step-btn" data-action="step-item" data-idx="${idx}" data-dir="-1" aria-label="Menos ${esc(it.nombre)}">−</button>
              <span class="meal-item-grams">${fmtNum(it.gramos)} g</span>
              <button type="button" class="meal-step-btn" data-action="step-item" data-idx="${idx}" data-dir="1" aria-label="Más ${esc(it.nombre)}">+</button>
            </span>
            <span class="meal-item-kcal">${fmtNum(it.kcal)} <span class="meal-item-kcal-unit">kcal</span></span>
          </div>
        `).join('');
      }
    }

    const totals = summarizeItems(items);
    if (totalsEl) {
      totalsEl.innerHTML = `
        <span>
          <span class="meal-total-label">Total</span>
          <span class="meal-total-kcal">${fmtNum(totals.kcal)} <span class="meal-total-kcal-unit">kcal</span></span>
        </span>
        <span class="meal-total-macros">
          <span class="meal-macro-line"><span class="meal-macro-dot meal-macro-dot--proteina"></span>Proteína ${fmtNum(totals.proteina)} g</span>
          <span class="meal-macro-line"><span class="meal-macro-dot meal-macro-dot--carbos"></span>Carbohidratos ${fmtNum(totals.carbos)} g</span>
          <span class="meal-macro-line"><span class="meal-macro-dot meal-macro-dot--grasa"></span>Grasa ${fmtNum(totals.grasa)} g</span>
        </span>
      `;
    }

    const badgeEl = overlay.querySelector('#meal-est-badge-text');
    if (badgeEl) badgeEl.textContent = usedAi ? 'Estimado con IA · revisa porciones' : 'Estimado · revisa porciones';

    const reportBtn = overlay.querySelector('#btn-report-meal-ai');
    if (reportBtn) {
      reportBtn.hidden = !usedAi || isAnalyzing || items.length === 0;
      reportBtn.disabled = reportedAi;
      reportBtn.textContent = reportedAi ? 'Resultado reportado' : 'Reportar estimación de IA';
    }

    if (saveBtn) {
      saveBtn.disabled = isAnalyzing || items.length === 0;
      saveBtn.textContent = existingMeal
        ? `Guardar cambios en ${selectedTipo}`
        : `Guardar en ${selectedTipo}`;
    }
  };

  const renderFull = () => {
    overlay.innerHTML = `
      <div class="meal-sheet-modal">
        <div class="meal-photo-topbar">
          <button type="button" class="meal-topbar-close" data-action="close" aria-label="Cerrar">
            ${icons.close({ size: 22 })}
          </button>
          <button type="button" class="meal-topbar-retake" id="btn-retake-photo" data-action="retake">
            ${previewUrl ? 'Repetir foto' : 'Subir foto'}
          </button>
        </div>

        <div class="meal-sheet-scroll">
          <div id="meal-hero-slot">
            ${renderHeroPlate()}
          </div>

          <div class="meal-sheet-body">
            <div class="meal-sheet-handle" aria-hidden="true"></div>

            <div class="meal-sheet-head">
              <h1 class="meal-sheet-title">${existingMeal ? 'Editar comida' : 'Esto es lo que veo'}</h1>
              <span class="meal-est-badge">
                ${icons.info({ size: 14 })}
                <span id="meal-est-badge-text">${usedAi ? 'Estimado con IA · revisa porciones' : 'Estimado · revisa porciones'}</span>
              </span>
            </div>

            <div class="meal-type-pills" role="group" aria-label="Momento de la comida">
              ${MEAL_TYPES.map((t) => `
                <button type="button" class="meal-type-pill" data-action="select-type" data-tipo="${esc(t)}" aria-pressed="${t === selectedTipo}">
                  ${esc(t)}
                </button>
              `).join('')}
            </div>

            <!-- Barra rápida para aclarar método de cocción (ej. Air Fryer) o ingredientes a Bía -->
            <div class="meal-hint-row">
              <input
                type="text"
                id="meal-hint-input"
                class="meal-custom-input"
                placeholder="Aclarar a Bía: ej. papas en air fryer, huevo y carne…"
                autocomplete="off"
              />
              <button type="button" class="meal-custom-add-btn" id="btn-recalc-hint" data-action="recalc-hint">
                Recalcular
              </button>
            </div>

            <div class="meal-items-card" id="meal-items-list"></div>

            <button type="button" class="meal-add-missing-btn" data-action="toggle-add-food">
              ${icons.plus({ size: 18 })}
              Añadir alimento que falta
            </button>

            <div class="meal-add-drawer" id="meal-add-drawer" ${showAddForm ? '' : 'hidden'}>
              <div class="meal-add-quick-chips">
                ${COMMON_FOODS.slice(0, 12).map((f, i) => `
                  <button type="button" class="meal-quick-food-chip" data-action="quick-food" data-food-idx="${i}">
                    + ${esc(f.nombre)} (${f.porcion}g)
                  </button>
                `).join('')}
              </div>
              <div class="meal-add-custom-row">
                <input type="text" id="meal-custom-input" class="meal-custom-input" placeholder="Ej: 2 huevos fritos, 150g papas…" autocomplete="off" />
                <button type="button" class="meal-custom-add-btn" data-action="add-custom-text">Añadir</button>
              </div>
            </div>

            <div class="meal-total-card" id="meal-totals-box"></div>

            <button type="button" class="meal-ai-report-btn" id="btn-report-meal-ai" data-action="report-ai" hidden>
              Reportar estimación de IA
            </button>

            ${existingMeal ? `
              <button type="button" class="meal-delete-btn" data-action="delete-meal">
                ${icons.trash({ size: 16 })} Eliminar esta comida del día
              </button>
            ` : ''}
          </div>
        </div>

        <div class="meal-sheet-footer">
          <button type="button" class="meal-save-btn" id="btn-save-meal" data-action="save-meal">
            Guardar en ${esc(selectedTipo)}
          </button>
        </div>
      </div>
    `;
    renderItemsAndTotals();
  };

  const runPhotoAnalysis = async (targetFile, userHint = '') => {
    if (!targetFile && !compressedData) return;
    if (targetFile && targetFile !== currentFile) {
      currentFile = targetFile;
      compressedData = null;
    }
    isAnalyzing = true;
    analysisError = '';
    analysisErrorCode = '';
    const heroSlot = overlay.querySelector('#meal-hero-slot');
    const paintHeroPlate = () => {
      if (!heroSlot) return;
      heroSlot.innerHTML = renderHeroPlate();
      mountAllBiaOrbs(heroSlot);
    };
    paintHeroPlate();
    renderItemsAndTotals();

    try {
      if (!compressedData && currentFile) {
        const compressed = await compressImageFile(currentFile);
        if (closed) {
          revokeIfNeeded(compressed.previewUrl);
          return;
        }
        compressedData = { base64: compressed.base64, mimeType: compressed.mimeType };
        revokeIfNeeded(previewUrl);
        previewUrl = compressed.previewUrl;
        paintHeroPlate();
        renderItemsAndTotals();
      }

      const hintVal = userHint || overlay.querySelector('#meal-hint-input')?.value?.trim() || '';
      const result = await analyzeMealImage({
        base64: compressedData.base64,
        mimeType: compressedData.mimeType,
        userHint: hintVal,
      });
      if (closed) return;
      isAnalyzing = false;
      usedAi = true;
      reportedAi = false;
      items = (result.items || []).map((i) => recalcItemGrams(i, i.gramos));
      customPlatoName = result.plato || '';
      paintHeroPlate();
      renderItemsAndTotals();
    } catch (err) {
      if (closed) return;
      console.warn('Error al analizar imagen:', err);
      isAnalyzing = false;
      analysisErrorCode = err?.code || '';
      if (err?.code === 'NOT_FOOD') {
        items = [];
        analysisError = 'No veo comida ni bebida en esta foto. Toma otra foto del plato o añade los alimentos abajo.';
        toast('No se detectó comida en la foto');
      } else if (err?.code === 'NO_API_KEY') {
        analysisError = 'Configura tu API Key en Bía › Conexión para que la IA reconozca la foto, o añade los alimentos abajo.';
        toast('Configura tu API Key en Bía › Conexión');
      } else {
        const detail = err?.userMessage || err?.message || '';
        analysisError = detail
          ? `${detail} Puedes reintentar o añadir los alimentos abajo.`
          : 'No se pudo analizar la foto en este momento. Reintenta o añade los alimentos abajo.';
        toast('Error al analizar la foto con IA');
      }
      const drawer = overlay.querySelector('#meal-add-drawer');
      if (drawer) drawer.hidden = false;
      paintHeroPlate();
      renderItemsAndTotals();
    }
  };

  renderFull();
  mountAllBiaOrbs(overlay);
  document.body.appendChild(overlay);

  const hintInputEl = overlay.querySelector('#meal-hint-input');
  if (hintInputEl) {
    hintInputEl.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' && !ev.isComposing && ev.keyCode !== 229) {
        ev.preventDefault();
        overlay.querySelector('#btn-recalc-hint')?.click();
      }
    });
  }

  if (currentFile) {
    runPhotoAnalysis(currentFile);
  }

  overlay.addEventListener('click', async (e) => {
    if (e.target === overlay) {
      closeSheet();
      return;
    }
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;

    if (action === 'close') {
      closeSheet();
      return;
    }

    if (action === 'retry-scan' && (currentFile || compressedData)) {
      await runPhotoAnalysis(currentFile);
      return;
    }

    if (action === 'recalc-hint') {
      const hintVal = overlay.querySelector('#meal-hint-input')?.value?.trim() || '';
      if (!hintVal && !currentFile && !compressedData) {
        toast('Escribe una aclaración (ej. papas en air fryer)');
        return;
      }
      btn.disabled = true;
      btn.textContent = '…';
      try {
        if (currentFile || compressedData) {
          await runPhotoAnalysis(currentFile, hintVal);
        } else if (hintVal) {
          isAnalyzing = true;
          renderItemsAndTotals();
          const parsed = await analyzeMealText(hintVal);
          if (closed) return;
          isAnalyzing = false;
          if (parsed?.items?.length) {
            usedAi = true;
            reportedAi = false;
            items = parsed.items.map((it) => recalcItemGrams(it, it.gramos));
            customPlatoName = parsed.plato || '';
          } else {
            toast('No reconocí esos alimentos. Añádelos desde la lista o escribe nombre y gramos.');
          }
          renderItemsAndTotals();
        }
      } catch (err) {
        if (!closed) {
          isAnalyzing = false;
          renderItemsAndTotals();
          toast(err?.userMessage || err?.message || 'No se pudo analizar la descripción');
        }
      } finally {
        btn.disabled = false;
        btn.textContent = 'Recalcular';
      }
      return;
    }

    if (action === 'retake') {
      const fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.accept = 'image/*';
      fileInput.hidden = true;
      document.body.appendChild(fileInput);
      fileInput.addEventListener('cancel', () => fileInput.remove(), { once: true });
      fileInput.addEventListener('change', async () => {
        const nextFile = fileInput.files?.[0];
        fileInput.remove();
        if (!nextFile || closed) return;
        await runPhotoAnalysis(nextFile);
      }, { once: true });
      fileInput.click();
      return;
    }

    if (action === 'select-type') {
      selectedTipo = btn.dataset.tipo || 'Almuerzo';
      overlay.querySelectorAll('.meal-type-pill').forEach((p) => {
        p.setAttribute('aria-pressed', String(p.dataset.tipo === selectedTipo));
      });
      renderItemsAndTotals();
      return;
    }

    if (action === 'step-item') {
      const idx = Number(btn.dataset.idx);
      const dir = Number(btn.dataset.dir);
      const item = items[idx];
      if (!item) return;
      const step = stepForGrams(item.gramos);
      const nextGrams = Math.max(0, item.gramos + dir * step);
      if (nextGrams === 0) {
        items.splice(idx, 1);
      } else {
        items[idx] = recalcItemGrams(item, nextGrams);
      }
      customPlatoName = '';
      renderItemsAndTotals();
      return;
    }

    if (action === 'toggle-add-food') {
      const drawer = overlay.querySelector('#meal-add-drawer');
      if (drawer) {
        drawer.hidden = !drawer.hidden;
        if (!drawer.hidden) {
          overlay.querySelector('#meal-custom-input')?.focus();
        }
      }
      return;
    }

    if (action === 'quick-food') {
      const fIdx = Number(btn.dataset.foodIdx);
      const food = COMMON_FOODS[fIdx];
      if (!food) return;
      const existingIdx = items.findIndex((i) => i.nombre.toLowerCase() === food.nombre.toLowerCase());
      if (existingIdx >= 0) {
        const cur = items[existingIdx];
        items[existingIdx] = recalcItemGrams(cur, cur.gramos + food.porcion);
      } else {
        items.push(buildItemFromCatalog(food));
      }
      customPlatoName = '';
      renderItemsAndTotals();
      return;
    }

    if (action === 'add-custom-text') {
      const input = overlay.querySelector('#meal-custom-input');
      const val = (input?.value || '').trim();
      if (!val) return;
      await runLongWait({
        button: btn,
        busyText: 'Buscando…',
        task: async () => {
          try {
            const parsed = await analyzeMealText(val);
            if (closed) return;
            if (parsed?.items?.length) {
              for (const newIt of parsed.items) {
                items.push(recalcItemGrams(newIt, newIt.gramos));
              }
              customPlatoName = '';
              if (input) input.value = '';
              renderItemsAndTotals();
            } else {
              toast('No reconocí ese alimento. Prueba con otro nombre o elígelo de la lista.');
            }
          } catch (err) {
            if (!closed) toast(err?.userMessage || err?.message || 'No se pudo analizar ese alimento');
          }
        },
      });
      return;
    }

    if (action === 'report-ai' && !reportedAi) {
      const choice = await openReportSheet();
      if (!choice || closed) return;
      try {
        const title = customPlatoName || buildMealTitle(items, selectedTipo);
        const summary = items.map((i) => `${i.nombre} (${i.gramos}g, ${i.kcal} kcal)`).join(', ');
        const saved = await saveAiReport({
          text: `Comida (${title}): ${summary}`,
          ...choice,
        });
        reportedAi = true;
        renderItemsAndTotals();
        const mailto = reportMailtoUrl(saved);
        toast(mailto ? 'Reporte guardado. Se abrirá tu correo para enviarlo.' : 'Reporte guardado. Gracias por avisar.');
        if (mailto) setTimeout(() => { window.location.href = mailto; }, 600);
      } catch (err) {
        toast(err?.message || 'No se pudo guardar el reporte.', { tone: 'danger' });
      }
      return;
    }

    if (action === 'delete-meal' && existingMeal?.id != null) {
      await deleteMeal(existingMeal.id);
      closeSheet();
      toast('Comida eliminada');
      if (typeof onSaved === 'function') await onSaved(null, await todayMealsSummary());
      return;
    }

    if (action === 'save-meal') {
      if (!items.length) return;
      btn.disabled = true;
      const title = customPlatoName || buildMealTitle(items, selectedTipo);
      const savedId = await saveMeal({
        id: existingMeal?.id,
        fecha: existingMeal?.fecha,
        ts: existingMeal?.ts,
        hora: existingMeal?.hora,
        tipo: selectedTipo,
        nombre: title,
        items,
        origen: previewUrl ? 'foto' : (existingMeal?.origen || 'manual'),
      });
      const [savedRecord, summary] = await Promise.all([
        getMealById(savedId),
        todayMealsSummary(),
      ]);
      closeSheet();
      toast(`Guardado en ${selectedTipo}`);
      if (typeof onSaved === 'function') await onSaved(savedRecord, summary);
    }
  });
}

