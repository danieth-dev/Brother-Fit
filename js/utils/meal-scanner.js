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
  let filterText = '';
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
    if (!previewUrl && !isAnalyzing) return '';
    if (previewUrl) {
      return `
        <div class="meal-photo-hero">
          <img src="${esc(previewUrl)}" alt="Foto del plato" class="meal-photo-img" />
          <div class="meal-photo-frame" aria-hidden="true"></div>
          <div class="meal-photo-topbar">
            <button type="button" class="meal-topbar-close" data-action="close" aria-label="Cerrar">
              ${icons.close({ size: 22 })}
            </button>
            <button type="button" class="meal-topbar-retake" id="btn-retake-photo" data-action="retake">
              Repetir foto
            </button>
          </div>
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
        <div class="meal-photo-topbar">
          <button type="button" class="meal-topbar-close" data-action="close" aria-label="Cerrar">
            ${icons.close({ size: 22 })}
          </button>
        </div>
        <div class="meal-photo-scanning">
          ${biaOrbHtml({ state: 'thinking', size: 28 })}
          <span>Bía está analizando tu plato…</span>
        </div>
      </div>
    `;
  };

  const renderQuickFoodChips = () => {
    const protEl = overlay.querySelector('#meal-quick-prot');
    const carbEl = overlay.querySelector('#meal-quick-carb');
    if (!protEl || !carbEl) return;
    const q = filterText.trim().toLowerCase();
    const entries = COMMON_FOODS
      .map((f, idx) => ({ f, idx }))
      .filter(({ f }) => !q || f.nombre.toLowerCase().includes(q));
    const chipHtml = ({ f, idx }) => `
      <button type="button" class="meal-quick-food-chip" data-action="quick-food" data-food-idx="${idx}">
        + ${esc(f.nombre)} (${f.porcion}g)
      </button>
    `;
    const protChips = entries.filter(({ f }) => f.p100 >= 12).map(chipHtml).join('');
    const carbChips = entries.filter(({ f }) => f.p100 < 12).map(chipHtml).join('');
    protEl.innerHTML = protChips || '<span class="meal-quick-empty">Sin coincidencias</span>';
    carbEl.innerHTML = carbChips || '<span class="meal-quick-empty">Sin coincidencias</span>';
  };

  const renderItemsAndTotals = () => {
    const listEl = overlay.querySelector('#meal-items-list');
    const totalsEl = overlay.querySelector('#meal-totals-box');
    const saveBtn = overlay.querySelector('#btn-save-meal');
    const bodyEl = overlay.querySelector('.meal-sheet-body');
    const inlineHeadEl = overlay.querySelector('#meal-inline-head-actions');

    if (bodyEl) {
      bodyEl.classList.toggle('meal-sheet-body--over-hero', Boolean(previewUrl || isAnalyzing));
    }
    if (inlineHeadEl) {
      inlineHeadEl.hidden = Boolean(previewUrl || isAnalyzing);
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
            Aún no hay alimentos en el plato. Toca una opción abajo o busca arriba.
          </div>
        `;
      } else {
        listEl.innerHTML = items.map((it, idx) => `
          <div class="meal-item-row" data-idx="${idx}">
            <span class="meal-item-info">
              <span class="meal-item-name">${esc(it.nombre)}</span>
              <span class="meal-item-sub">${fmtNum(it.gramos)} g · ${fmtNum(it.kcal)} kcal</span>
            </span>
            <span class="meal-item-stepper">
              <button type="button" class="meal-step-btn" data-action="step-item" data-idx="${idx}" data-dir="-1" aria-label="Menos ${esc(it.nombre)}">−</button>
              <span class="meal-item-grams">${fmtNum(it.gramos)}g</span>
              <button type="button" class="meal-step-btn" data-action="step-item" data-idx="${idx}" data-dir="1" aria-label="Más ${esc(it.nombre)}">+</button>
            </span>
          </div>
        `).join('');
      }
    }

    const totals = summarizeItems(items);
    if (totalsEl) {
      totalsEl.innerHTML = `
        <div class="meal-total-top">
          <div class="meal-total-kcal-row">
            <span class="meal-total-kcal">${fmtNum(totals.kcal)}</span>
            <span class="meal-total-kcal-unit">kcal</span>
          </div>
          <div class="meal-total-macro-tiles">
            <div class="meal-macro-tile">
              <span class="meal-macro-tile-lbl meal-macro-tile-lbl--p">P</span>
              <span class="meal-macro-tile-val">${fmtNum(totals.proteina)}g</span>
            </div>
            <div class="meal-macro-tile">
              <span class="meal-macro-tile-lbl meal-macro-tile-lbl--c">C</span>
              <span class="meal-macro-tile-val">${fmtNum(totals.carbos)}g</span>
            </div>
            <div class="meal-macro-tile">
              <span class="meal-macro-tile-lbl meal-macro-tile-lbl--g">G</span>
              <span class="meal-macro-tile-val">${fmtNum(totals.grasa)}g</span>
            </div>
          </div>
        </div>
        <span class="meal-est-badge">
          ${icons.info({ size: 13 })}
          <span id="meal-est-badge-text">${usedAi ? 'Estimado con IA · revisa porciones' : 'Estimado · revisa porciones'}</span>
        </span>
      `;
    }

    renderQuickFoodChips();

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
        <div class="meal-sheet-scroll">
          <div id="meal-hero-slot">
            ${renderHeroPlate()}
          </div>

          <div class="meal-sheet-body">
            <div class="meal-sheet-handle" aria-hidden="true"></div>

            <div class="meal-sheet-head">
              <div class="meal-sheet-head-left" id="meal-inline-head-actions">
                <button type="button" class="meal-head-close" data-action="close" aria-label="Cerrar">
                  ${icons.close({ size: 18 })}
                </button>
                <h1 class="meal-sheet-title">${existingMeal ? 'Editar comida' : 'Esto es lo que veo'}</h1>
              </div>
              <button type="button" class="meal-head-photo-btn" id="btn-retake-photo" data-action="retake" aria-label="Subir foto">
                ${icons.camera({ size: 16 })}
                <span>${previewUrl ? 'Repetir foto' : 'Foto'}</span>
              </button>
            </div>

            <div class="meal-type-pills" role="group" aria-label="Momento de la comida">
              ${MEAL_TYPES.map((t) => `
                <button type="button" class="meal-type-pill" data-action="select-type" data-tipo="${esc(t)}" aria-pressed="${t === selectedTipo}">
                  ${esc(t)}
                </button>
              `).join('')}
            </div>

            <div class="meal-hint-row">
              <label class="meal-search-box" for="meal-hint-input">
                ${icons.search({ size: 16 })}
                <input
                  type="text"
                  id="meal-hint-input"
                  class="meal-search-input"
                  placeholder="Buscar o aclarar a Bía…"
                  autocomplete="off"
                />
              </label>
              <button type="button" class="meal-custom-add-btn" id="btn-recalc-hint" data-action="recalc-hint">
                Recalcular
              </button>
            </div>

            <div class="meal-total-card" id="meal-totals-box"></div>

            <div class="meal-items-card" id="meal-items-list"></div>

            <div class="meal-quick-groups">
              <div class="meal-quick-group">
                <div class="meal-quick-group-head">
                  <span class="meal-macro-dot meal-macro-dot--proteina"></span>
                  <span class="meal-quick-group-title">Proteínas</span>
                </div>
                <div class="meal-quick-row" id="meal-quick-prot"></div>
              </div>
              <div class="meal-quick-group">
                <div class="meal-quick-group-head">
                  <span class="meal-macro-dot meal-macro-dot--carbos"></span>
                  <span class="meal-quick-group-title">Carbos y vegetales</span>
                </div>
                <div class="meal-quick-row" id="meal-quick-carb"></div>
              </div>
            </div>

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
      paintHeroPlate();
      renderItemsAndTotals();
    }
  };

  renderFull();
  mountAllBiaOrbs(overlay);
  document.body.appendChild(overlay);

  const hintInputEl = overlay.querySelector('#meal-hint-input');
  if (hintInputEl) {
    hintInputEl.addEventListener('input', () => {
      filterText = hintInputEl.value || '';
      renderQuickFoodChips();
    });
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

