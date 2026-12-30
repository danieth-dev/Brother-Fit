/* Bienvenida guiada (Opción A — Minimalista / Enfoque único):
 * 0) Bienvenida con anillos concéntricos + importación + privacidad,
 * 1) Nombre,
 * 2) Objetivo nutricional,
 * 3) Unidad y peso actual (stepper + teclado),
 * 4) Estatura en cm (stepper + teclado),
 * 5) Creatina (sí/no) y módulo Comidas.
 * Siempre saltable con «Saltar». */
import { state, saveSettings } from '../store.js';
import { addBodyWeight } from '../services/body.js';
import { calculateTargetsForGoal } from '../services/nutrition.js';
import { DOSE_G } from '../services/creatine.js';
import { saveAthleteProfile } from '../services/bia/memory.js';
import { importData, previewCsvImport, commitCsvImport } from '../services/backup.js';
import { todayISO } from '../utils/dates.js';
import { toKg, fromKg, fmtWeight } from '../utils/units.js';
import { delegate, esc, fmtNum, go, num, shakeElement, toast } from '../utils/dom.js';
import { unitSegHtml } from '../utils/components.js';
import { icons } from '../utils/icons.js';
import { askConfirm } from '../utils/confirm-sheet.js';
import { bindSheetDrag } from '../utils/sheet-drag.js';
import { APP_INFO } from '../app-info.js';

const OBJECTIVES = [
  {
    id: 'ganar',
    label: 'Ganar masa',
    hint: 'Superávit ligero y fuerza progresiva',
    icon: 'dumbbell',
  },
  {
    id: 'mantener',
    label: 'Mantenerme',
    hint: 'Consistencia y rendimiento diario',
    icon: 'activity',
  },
  {
    id: 'definir',
    label: 'Definir',
    hint: 'Déficit controlado cuidando el músculo',
    icon: 'flame',
  },
];

const TOTAL_STEPS = 5;
const MIN_WEIGHT_KG = 25;
const MAX_WEIGHT_KG = 300;
const MIN_HEIGHT_CM = 100;
const MAX_HEIGHT_CM = 250;

let legalSheet = null;
let importSheet = null;

function closeSheet(sheetEl) {
  if (!sheetEl || sheetEl.hidden) return;
  sheetEl.classList.remove('open');
  const panel = sheetEl.querySelector('.picker-panel');
  const finish = () => {
    sheetEl.hidden = true;
  };
  if (panel) {
    panel.addEventListener('transitionend', finish, { once: true });
    setTimeout(finish, 260);
  } else {
    finish();
  }
}

function openSheet(sheetEl) {
  sheetEl.hidden = false;
  requestAnimationFrame(() => sheetEl.classList.add('open'));
}

function ensureLegalSheet() {
  if (legalSheet) return legalSheet;
  legalSheet = document.createElement('div');
  legalSheet.className = 'picker-sheet onb-legal-sheet';
  legalSheet.hidden = true;
  legalSheet.innerHTML = `
    <button type="button" class="picker-backdrop" aria-label="Cerrar"></button>
    <div class="picker-panel onb-sheet-panel" role="dialog" aria-modal="true" aria-labelledby="onb-legal-title">
      <div class="confirm-grabber" aria-hidden="true"><span></span></div>
      <div class="picker-head">
        <p class="picker-title" id="onb-legal-title">Privacidad y condiciones de uso</p>
        <button type="button" class="picker-close" aria-label="Cerrar">${icons.x({ size: 18 })}</button>
      </div>
      <div class="onb-legal-scroll">
        <p class="onb-legal-section">Política de privacidad</p>
        <div class="onb-legal-block">
          <strong>Tus datos son solo tuyos</strong>
          <p>Entrenos, creatina, peso corporal, estatura y comidas se guardan únicamente en tu teléfono. Bía no tiene cuentas de usuario, publicidad ni rastreo.</p>
        </div>
        <div class="onb-legal-block">
          <strong>IA opcional con clave propia</strong>
          <p>Si configuras a Bía o escaneas comidas, los datos necesarios viajan cifrados directamente a Google o OpenAI usando tu propia clave. Las fotos de comida nunca se guardan.</p>
        </div>
        <div class="onb-legal-block">
          <strong>Permisos bajo demanda</strong>
          <p>Micrófono, cámara o notificaciones solo se solicitan cuando decides usar voz, escanear una comida o activar recordatorios de agua.</p>
        </div>

        <p class="onb-legal-section">Condiciones de uso</p>
        <div class="onb-legal-block">
          <strong>Orientación general (+16 años)</strong>
          <p>Bía está pensada para personas de 16 años o más. La información de entrenos, esfuerzo y nutrición es orientativa y no sustituye consejo médico ni nutricional profesional.</p>
        </div>
        <div class="onb-legal-block">
          <strong>Exportación y borrado total</strong>
          <p>Puedes exportar tus datos en JSON/CSV o borrarlos por completo en cualquier momento desde Ajustes → Zona de riesgo.</p>
        </div>
      </div>
      <div class="onb-legal-actions">
        <a class="btn onb-legal-ext" href="${esc(APP_INFO.privacyUrl)}" target="_blank" rel="noopener noreferrer">
          Política completa
        </a>
        <button type="button" class="btn btn-primary" data-legal-close>Entendido</button>
      </div>
    </div>
  `;
  document.body.append(legalSheet);

  const close = () => closeSheet(legalSheet);
  legalSheet.querySelector('.picker-backdrop').addEventListener('click', close);
  legalSheet.querySelector('.picker-close').addEventListener('click', close);
  legalSheet.querySelector('[data-legal-close]').addEventListener('click', close);
  legalSheet.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); close(); }
  });
  window.addEventListener('hashchange', close);
  bindSheetDrag({
    sheet: legalSheet,
    panel: legalSheet.querySelector('.picker-panel'),
    backdrop: legalSheet.querySelector('.picker-backdrop'),
    zones: [legalSheet.querySelector('.confirm-grabber'), legalSheet.querySelector('.picker-head')],
    onClose: close,
  });
  return legalSheet;
}

function ensureImportSheet({ onDone }) {
  if (!importSheet) {
    importSheet = document.createElement('div');
    importSheet.className = 'picker-sheet onb-import-sheet';
    importSheet.hidden = true;
    importSheet.innerHTML = `
      <button type="button" class="picker-backdrop" aria-label="Cerrar"></button>
      <div class="picker-panel onb-sheet-panel" role="dialog" aria-modal="true" aria-labelledby="onb-import-title">
        <div class="confirm-grabber" aria-hidden="true"><span></span></div>
        <div class="picker-head">
          <p class="picker-title" id="onb-import-title">¿Vienes de otra app?</p>
          <button type="button" class="picker-close" aria-label="Cerrar">${icons.x({ size: 18 })}</button>
        </div>
        <p class="onb-import-sub">Todo se lee en tu teléfono, sin subir archivos a ningún servidor.</p>
        <div class="onb-import-options">
          <button type="button" class="onb-choice-row" data-import="csv">
            <span class="onb-choice-icon">${icons.upload({ size: 20 })}</span>
            <span class="onb-choice-text">
              <strong>Importar CSV de entrenos</strong>
              <span>Compatible con Strong, Hevy, FitNotes o Bía</span>
            </span>
            <span class="onb-choice-chev">${icons.chevronRight({ size: 18 })}</span>
          </button>
          <button type="button" class="onb-choice-row" data-import="json">
            <span class="onb-choice-icon">${icons.download({ size: 20 })}</span>
            <span class="onb-choice-text">
              <strong>Restaurar respaldo JSON</strong>
              <span>Copia completa exportada desde Bía</span>
            </span>
            <span class="onb-choice-chev">${icons.chevronRight({ size: 18 })}</span>
          </button>
        </div>
        <input type="file" accept=".csv,text/csv" id="onb-file-csv" hidden>
        <input type="file" accept="application/json,.json" id="onb-file-json" hidden>
      </div>
    `;
    document.body.append(importSheet);

    const close = () => closeSheet(importSheet);
    importSheet.querySelector('.picker-backdrop').addEventListener('click', close);
    importSheet.querySelector('.picker-close').addEventListener('click', close);
    importSheet.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); close(); }
    });
    window.addEventListener('hashchange', close);
    bindSheetDrag({
      sheet: importSheet,
      panel: importSheet.querySelector('.picker-panel'),
      backdrop: importSheet.querySelector('.picker-backdrop'),
      zones: [importSheet.querySelector('.confirm-grabber'), importSheet.querySelector('.picker-head')],
      onClose: close,
    });

    const csvInput = importSheet.querySelector('#onb-file-csv');
    const jsonInput = importSheet.querySelector('#onb-file-json');
    importSheet.querySelector('[data-import="csv"]').addEventListener('click', () => csvInput.click());
    importSheet.querySelector('[data-import="json"]').addEventListener('click', () => jsonInput.click());

    csvInput.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      try {
        const parsed = await previewCsvImport(file);
        close();
        const ok = await askConfirm({
          title: `Importar desde ${parsed.formatLabel}`,
          message: `Se detectaron ${parsed.workouts.length} entrenos, ${parsed.setsCount} series y ${parsed.exercisesCount} ejercicios.`,
          confirmLabel: 'Importar historial',
          cancelLabel: 'Cancelar',
          tone: 'primary',
        });
        if (!ok) return;
        const res = await commitCsvImport(parsed);
        toast(`Importados ${res.workoutsAdded} entrenos y ${res.setsAdded} series.`, { tone: 'ok' });
        await importSheet._onDone?.();
      } catch (err) {
        toast(err.message || 'No se pudo leer el archivo CSV.', { tone: 'warn' });
      }
    });

    jsonInput.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      try {
        close();
        await importData(file);
        toast('Respaldo restaurado correctamente.', { tone: 'ok' });
        await importSheet._onDone?.();
      } catch (err) {
        toast(err.message || 'No se pudo importar el respaldo JSON.', { tone: 'warn' });
      }
    });
  }
  importSheet._onDone = onDone;
  return importSheet;
}

export async function render(el) {
  const s = state.settings;
  let step = 0; // 0: bienvenida, 1: nombre, 2: objetivo, 3: peso, 4: estatura, 5: creatina/módulos
  let nombreText = '';
  let unidad = s.unidad === 'lb' ? 'lb' : 'kg';
  let objetivo = s.metaObjetivo || 'mantener';
  let modComidas = s.modComidas !== false;
  let tomaCreatina = null; // true | false (requerido en paso 5)
  let pesoText = unidad === 'lb' ? '165' : '75';
  let estaturaText = '175';

  const parsedKg = () => {
    const raw = num(pesoText);
    if (!Number.isFinite(raw) || raw <= 0) return null;
    return toKg(raw, unidad);
  };

  const parsedHeightCm = () => {
    const raw = num(estaturaText);
    if (!Number.isFinite(raw) || raw <= 0) return null;
    return Math.round(raw);
  };

  const validateNameRequired = () => {
    if (!nombreText.trim()) {
      toast('Escribe tu nombre para continuar.', { tone: 'warn' });
      shakeElement(el.querySelector('#onb-nombre'));
      return false;
    }
    return true;
  };

  const validateWeightRequired = () => {
    const kg = parsedKg();
    if (!pesoText.trim() || !kg || kg < MIN_WEIGHT_KG || kg > MAX_WEIGHT_KG) {
      const minDisp = Math.round(fromKg(MIN_WEIGHT_KG, unidad));
      const maxDisp = Math.round(fromKg(MAX_WEIGHT_KG, unidad));
      toast(`Escribe tu peso actual entre ${minDisp} y ${maxDisp} ${unidad}.`, { tone: 'warn' });
      shakeElement(el.querySelector('#onb-peso'));
      return null;
    }
    return kg;
  };

  const validateHeightRequired = () => {
    const cm = parsedHeightCm();
    if (!estaturaText.trim() || !cm || cm < MIN_HEIGHT_CM || cm > MAX_HEIGHT_CM) {
      toast(`Escribe tu estatura entre ${MIN_HEIGHT_CM} y ${MAX_HEIGHT_CM} cm.`, { tone: 'warn' });
      shakeElement(el.querySelector('#onb-estatura'));
      return null;
    }
    return cm;
  };

  const renderPreview = () => {
    const box = el.querySelector('#onb-preview');
    if (!box) return;
    const kg = parsedKg();
    const targets = modComidas && kg && kg >= MIN_WEIGHT_KG && kg <= MAX_WEIGHT_KG
      ? calculateTargetsForGoal(objetivo, kg)
      : null;
    box.hidden = !targets;
    if (!targets) {
      box.innerHTML = '';
      return;
    }
    box.innerHTML = `Meta diaria estimada: <strong>${fmtNum(targets.kcal)} kcal</strong> · ${fmtNum(targets.proteina)} g proteína`;
  };

  const topBarHtml = (stepNum, { showSkip = true } = {}) => `
    <div class="onb-topbar">
      <button type="button" class="onb-back" data-action="back" aria-label="Volver">
        ${icons.arrowLeft({ size: 22 })}
      </button>
      <div class="onb-progress" aria-label="Paso ${stepNum} de ${TOTAL_STEPS}">
        <span class="onb-progress-fill is-step-${stepNum}"></span>
      </div>
      ${showSkip
        ? '<button type="button" class="onb-text-btn onb-skip" data-action="skip">Saltar</button>'
        : '<span class="onb-topbar-spacer" aria-hidden="true"></span>'}
    </div>
  `;

  const renderStep0 = () => `
    <div class="onb-wrap onb-wrap--hero">
      <div class="onb-topbar onb-topbar--welcome">
        <button type="button" class="onb-text-btn onb-skip" data-action="skip">Saltar</button>
      </div>

      <div class="onb-rings" aria-hidden="true">
        <span class="onb-ring onb-ring--1 onb-ring--breathe"></span>
        <span class="onb-ring onb-ring--2"></span>
        <span class="onb-ring onb-ring--3"></span>
        <div class="onb-emblem">
          <img src="icons/icon.svg" alt="" class="onb-brand-icon">
        </div>
      </div>

      <div class="onb-hero-copy">
        <h1 class="onb-title">Te damos la bienvenida a Bía</h1>
        <p class="onb-sub">Entrenamiento, creatina y comidas sin crear cuenta. Todo se guarda únicamente en tu dispositivo.</p>
        <button type="button" class="onb-import-link" data-action="open-import">
          ${icons.download({ size: 16 })}
          <span>¿Vienes de otra app?</span>
        </button>
      </div>

      <div class="onb-foot">
        <button type="button" class="btn btn-primary btn-block btn-lg" data-action="next">
          Continuar
        </button>
        <p class="onb-note">
          Al continuar, aceptas el
          <button type="button" class="onb-inline-link" data-action="open-privacy">aviso de uso y privacidad</button>.
          Para mayores de +16 años; orientación general, no sustituye consejo médico.
        </p>
      </div>
    </div>
  `;

  const renderStep1 = () => `
    <div class="onb-wrap">
      ${topBarHtml(1)}

      <div class="onb-stage">
        <div class="onb-step-head">
          <h1 class="onb-title onb-title--left">¿Cómo te llamas?</h1>
          <p class="onb-sub onb-sub--left">La asistente de voz Bía usará tu nombre en tus sesiones.</p>
        </div>

        <div class="onb-name-box">
          <label class="field">
            <span>Tu nombre o apodo</span>
            <input
              type="text"
              id="onb-nombre"
              maxlength="40"
              autocomplete="given-name"
              placeholder="Ej. Danieth"
              required
              value="${esc(nombreText)}"
            >
          </label>
          <p class="onb-hint">Se guarda solo en tu teléfono. Puedes cambiarlo en Recuerdos.</p>
        </div>
      </div>

      <div class="onb-foot">
        <button type="button" class="btn btn-primary btn-block btn-lg" data-action="next">
          Continuar
        </button>
      </div>
    </div>
  `;

  const renderStep2 = () => {
    const cleanName = nombreText.trim();
    const heading = cleanName
      ? `¿Cuál es tu objetivo, ${esc(cleanName)}?`
      : '¿Cuál es tu objetivo?';
    return `
      <div class="onb-wrap">
        ${topBarHtml(2)}

        <div class="onb-stage">
          <div class="onb-step-head">
            <h1 class="onb-title onb-title--left">${heading}</h1>
            <p class="onb-sub onb-sub--left">Ajustaremos tus referencias de entrenamiento y comidas.</p>
          </div>

          <div class="onb-choice-cards" role="group" aria-label="Objetivo nutricional">
            ${OBJECTIVES.map((o) => `
              <button
                type="button"
                class="onb-choice-card ${objetivo === o.id ? 'is-selected' : ''}"
                data-action="pick-obj"
                data-obj="${o.id}"
                aria-pressed="${objetivo === o.id}"
              >
                <span class="onb-choice-icon">${icons[o.icon]({ size: 20 })}</span>
                <span class="onb-choice-text">
                  <strong>${o.label}</strong>
                  <span>${o.hint}</span>
                </span>
                <span class="onb-choice-chev">${icons.chevronRight({ size: 18 })}</span>
              </button>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  };

  const renderStep3 = () => `
    <div class="onb-wrap">
      ${topBarHtml(3)}

      <div class="onb-stage">
        <div class="onb-step-head">
          <h1 class="onb-title onb-title--left">¿Cuál es tu peso actual?</h1>
          <p class="onb-sub onb-sub--left">Calcula tus metas diarias y la carga en dominadas y fondos.</p>
        </div>

        <div class="onb-unit-wrap">
          ${unitSegHtml(unidad)}
        </div>

        <div class="onb-stepper-card">
          <button type="button" class="onb-stepper-btn" data-action="step-weight" data-delta="-1" aria-label="Restar peso">
            <span>−</span>
          </button>
          <label class="onb-stepper-val">
            <input
              type="text"
              id="onb-peso"
              inputmode="decimal"
              autocomplete="off"
              aria-label="Peso actual"
              value="${esc(pesoText)}"
            >
            <span class="onb-stepper-unit" id="onb-peso-unit">${esc(unidad)}</span>
          </label>
          <button type="button" class="onb-stepper-btn" data-action="step-weight" data-delta="1" aria-label="Sumar peso">
            ${icons.plus({ size: 20 })}
          </button>
        </div>

        <p class="onb-preview" id="onb-preview" hidden></p>
      </div>

      <div class="onb-foot">
        <button type="button" class="btn btn-primary btn-block btn-lg" data-action="next">
          Continuar
        </button>
      </div>
    </div>
  `;

  const renderStep4 = () => `
    <div class="onb-wrap">
      ${topBarHtml(4)}

      <div class="onb-stage">
        <div class="onb-step-head">
          <h1 class="onb-title onb-title--left">¿Cuánto mides?</h1>
          <p class="onb-sub onb-sub--left">En centímetros, para completar tu perfil corporal para Bía.</p>
        </div>

        <div class="onb-stepper-card">
          <button type="button" class="onb-stepper-btn" data-action="step-height" data-delta="-1" aria-label="Restar estatura">
            <span>−</span>
          </button>
          <label class="onb-stepper-val">
            <input
              type="text"
              id="onb-estatura"
              inputmode="numeric"
              autocomplete="off"
              aria-label="Estatura en centímetros"
              value="${esc(estaturaText)}"
            >
            <span class="onb-stepper-unit">cm</span>
          </label>
          <button type="button" class="onb-stepper-btn" data-action="step-height" data-delta="1" aria-label="Sumar estatura">
            ${icons.plus({ size: 20 })}
          </button>
        </div>
      </div>

      <div class="onb-foot">
        <button type="button" class="btn btn-primary btn-block btn-lg" data-action="next">
          Continuar
        </button>
      </div>
    </div>
  `;

  const renderStep5 = () => `
    <div class="onb-wrap">
      ${topBarHtml(5, { showSkip: false })}

      <div class="onb-stage">
        <div class="onb-step-head">
          <h1 class="onb-title onb-title--left">¿Tomas creatina?</h1>
          <p class="onb-sub onb-sub--left">Bía puede recordarte tu toma diaria con un solo toque y llevar tu saturación.</p>
        </div>

        <div class="onb-creatine-cards" role="group" aria-label="¿Tomas creatina?">
          <button
            type="button"
            class="onb-creatine-card ${tomaCreatina === true ? 'is-selected' : ''}"
            data-action="pick-creatine"
            data-val="si"
            aria-pressed="${tomaCreatina === true}"
          >
            <span class="onb-creatine-icon">${icons.bolt({ size: 24 })}</span>
            <strong>Sí, tomo</strong>
            <span>Activar registro</span>
          </button>

          <button
            type="button"
            class="onb-creatine-card ${tomaCreatina === false ? 'is-selected' : ''}"
            data-action="pick-creatine"
            data-val="no"
            aria-pressed="${tomaCreatina === false}"
          >
            <span class="onb-creatine-icon is-muted">${icons.stop({ size: 22 })}</span>
            <strong>No por ahora</strong>
            <span>Omitir módulo</span>
          </button>
        </div>

        <div class="onb-modules">
          <div class="onb-mod-row" data-action="toggle-mod" data-mod="comidas">
            <span class="onb-mod-text">
              <strong>Comidas</strong>
              <span>Calorías, proteína y foto con IA opcional</span>
            </span>
            <button
              type="button"
              role="switch"
              class="settings-switch"
              aria-checked="${modComidas ? 'true' : 'false'}"
              aria-label="Activar o desactivar Comidas"
            ><span class="settings-switch-thumb"></span></button>
          </div>
        </div>
      </div>

      <div class="onb-foot">
        <button type="button" class="btn btn-primary btn-block btn-lg" data-action="finish">
          Empezar con Bía
        </button>
        <p class="onb-note">
          Funciona 100 % sin conexión y sin clave de IA.
          <button type="button" class="onb-inline-link" data-action="open-privacy">Política de privacidad y condiciones</button>.
        </p>
      </div>
    </div>
  `;

  const draw = () => {
    if (step === 0) el.innerHTML = renderStep0();
    else if (step === 1) el.innerHTML = renderStep1();
    else if (step === 2) el.innerHTML = renderStep2();
    else if (step === 3) el.innerHTML = renderStep3();
    else if (step === 4) el.innerHTML = renderStep4();
    else el.innerHTML = renderStep5();
    if (step === 3) renderPreview();
    el.scrollTop = 0;
  };

  draw();

  el.addEventListener('input', (e) => {
    if (e.target.id === 'onb-nombre') {
      nombreText = e.target.value;
    } else if (e.target.id === 'onb-peso') {
      pesoText = e.target.value;
      renderPreview();
    } else if (e.target.id === 'onb-estatura') {
      estaturaText = e.target.value;
    }
  });

  el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.id === 'onb-nombre') {
      e.preventDefault();
      if (!validateNameRequired()) return;
      step = 2;
      draw();
    }
  });

  const completeOnboarding = async () => {
    await saveSettings({ onboardingDone: true });
    go('/');
  };

  delegate(el, {
    skip: completeOnboarding,
    back: () => {
      if (step > 0) {
        step -= 1;
        draw();
      }
    },
    next: () => {
      if (step === 1 && !validateNameRequired()) return;
      if (step === 3 && validateWeightRequired() == null) return;
      if (step === 4 && validateHeightRequired() == null) return;
      if (step < TOTAL_STEPS) {
        step += 1;
        draw();
      }
    },
    'open-privacy': () => {
      openSheet(ensureLegalSheet());
    },
    'open-import': () => {
      openSheet(ensureImportSheet({ onDone: completeOnboarding }));
    },
    unidad: (btn) => {
      const next = btn.dataset.unidad === 'lb' ? 'lb' : 'kg';
      if (next === unidad) return;
      const curKg = parsedKg();
      unidad = next;
      if (curKg != null) {
        pesoText = String(Math.round(fromKg(curKg, unidad)));
      }
      const input = el.querySelector('#onb-peso');
      const unitLbl = el.querySelector('#onb-peso-unit');
      if (input) input.value = pesoText;
      if (unitLbl) unitLbl.textContent = unidad;
      el.querySelectorAll('.unit-seg button').forEach((b) => {
        b.setAttribute('aria-pressed', String(b.dataset.unidad === unidad));
      });
      renderPreview();
    },
    'step-weight': (btn) => {
      const delta = Number(btn.dataset.delta) || 0;
      const minDisp = Math.round(fromKg(MIN_WEIGHT_KG, unidad));
      const maxDisp = Math.round(fromKg(MAX_WEIGHT_KG, unidad));
      const cur = Number.isFinite(num(pesoText)) ? Math.round(num(pesoText)) : (unidad === 'lb' ? 165 : 75);
      const next = Math.max(minDisp, Math.min(maxDisp, cur + delta));
      pesoText = String(next);
      const input = el.querySelector('#onb-peso');
      if (input) input.value = pesoText;
      renderPreview();
    },
    'step-height': (btn) => {
      const delta = Number(btn.dataset.delta) || 0;
      const cur = Number.isFinite(num(estaturaText)) ? Math.round(num(estaturaText)) : 175;
      const next = Math.max(MIN_HEIGHT_CM, Math.min(MAX_HEIGHT_CM, cur + delta));
      estaturaText = String(next);
      const input = el.querySelector('#onb-estatura');
      if (input) input.value = estaturaText;
    },
    'pick-obj': (btn) => {
      objetivo = btn.dataset.obj || 'mantener';
      step = 3;
      draw();
    },
    'pick-creatine': (btn) => {
      tomaCreatina = btn.dataset.val === 'si';
      el.querySelectorAll('[data-action="pick-creatine"]').forEach((b) => {
        const active = (b.dataset.val === 'si') === tomaCreatina;
        b.setAttribute('aria-pressed', String(active));
        b.classList.toggle('is-selected', active);
      });
    },
    'toggle-mod': (btn) => {
      if (btn.dataset.mod === 'comidas') modComidas = !modComidas;
      btn.querySelector('.settings-switch')?.setAttribute('aria-checked', String(modComidas));
    },
    finish: async () => {
      if (!validateNameRequired()) return;
      const kg = validateWeightRequired();
      if (kg == null) return;
      const cm = validateHeightRequired();
      if (cm == null) return;
      if (tomaCreatina === null) {
        toast('Elige si tomas creatina o no para continuar.', { tone: 'warn' });
        shakeElement(el.querySelector('.onb-creatine-cards'), { focus: false });
        return;
      }

      const cleanKg = Math.round(kg * 10) / 10;
      const patch = {
        unidad,
        metaObjetivo: objetivo,
        modCreatina: tomaCreatina,
        modComidas,
        onboardingDone: true,
      };

      await addBodyWeight({ fecha: todayISO(), peso: cleanKg });
      const targets = calculateTargetsForGoal(objetivo, cleanKg);
      if (targets) {
        patch.metaKcal = targets.kcal;
        patch.metaProteina = targets.proteina;
        patch.metaCarbos = targets.carbos;
        patch.metaGrasa = targets.grasa;
      }

      await saveAthleteProfile({
        nombre: nombreText.trim(),
        peso: `${fmtWeight(cleanKg, unidad)} ${unidad}`,
        estatura: `${cm} cm`,
        creatina: tomaCreatina ? `${DOSE_G} g al día` : 'No toma',
      });

      await saveSettings(patch);
      go('/');
    },
  });
}
