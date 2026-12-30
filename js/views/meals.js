/* Vista Tablero 20 · Comida de hoy (#/meals).
 * Diario completo de calorías y macronutrientes con anillo circular de progreso,
 * escáner IA por foto, integración con Bía y edición por comida. */

import { todayMealsSummary, getMealById } from '../services/meals.js';
import { getAgentConfig } from '../services/bia/config.js';
import { calculateTargetsForGoal } from '../services/nutrition.js';
import { latestWeight } from '../services/body.js';
import { triggerPhotoPicker, openMealResultSheet } from '../utils/meal-scanner.js';
import { saveSettings, isModuleOn } from '../store.js';
import { delegate, esc, fmtNum, toast, go, num } from '../utils/dom.js';
import { flowNumberHtml } from '../utils/number-flow.js';
import { formatMedium, todayISO } from '../utils/dates.js';
import { icons } from '../utils/icons.js';

const OBJETIVO_LABELS = {
  ganar: 'ganar masa',
  mantener: 'mantener peso',
  definir: 'definición',
};

function largeCalorieRingSvg(kcal, targetKcal) {
  const r = 76;
  const circ = 2 * Math.PI * r; // ~477.52
  const ratio = targetKcal > 0 ? Math.min(1, Math.max(0, kcal / targetKcal)) : 0;
  const dash = (ratio * circ).toFixed(1);
  const totalCirc = circ.toFixed(1);

  return `
    <svg width="170" height="170" viewBox="0 0 180 180" role="img" aria-label="${fmtNum(kcal)} de ${fmtNum(targetKcal)} kcal" class="meal-ring-svg">
      <circle cx="90" cy="90" r="${r}" fill="none" stroke="var(--line)" stroke-width="14"></circle>
      <circle cx="90" cy="90" r="${r}" fill="none" class="ring-progress" stroke-width="14" stroke-linecap="round" stroke-dasharray="${dash} ${totalCirc}" transform="rotate(-90 90 90)"></circle>
      <text x="90" y="92" text-anchor="middle" fill="var(--text)" font-size="36" class="ring-val">${fmtNum(kcal)}</text>
      <text x="90" y="114" text-anchor="middle" fill="var(--muted)" font-size="13" class="ring-sub">de ${fmtNum(targetKcal)} kcal</text>
    </svg>
  `;
}

export async function render(el) {
  const [summary, lastW, aiCfg] = await Promise.all([
    todayMealsSummary(todayISO()),
    latestWeight().catch(() => null),
    getAgentConfig().catch(() => null),
  ]);
  const hasAiKey = Boolean(aiCfg?.geminiKey || aiCfg?.openaiKey);
  const pesoActualKg = lastW?.peso || null;
  const { meals, totals, targets, pct, remainingKcal, surplusKcal } = summary;
  const objText = OBJETIVO_LABELS[targets.objetivo] || OBJETIVO_LABELS.mantener;
  let currentObj = targets.objetivo || 'mantener';

  el.innerHTML = `
    <div class="meals-head">
      <a class="head-back" href="#/" aria-label="Volver a Inicio">${icons.chevronLeft({ size: 24 })}</a>
      <div>
        <h1 class="meals-title">Comidas</h1>
        <p class="meals-subtitle">Hoy · ${esc(formatMedium(todayISO()))}</p>
      </div>
    </div>

    <div class="meals-body">
      <!-- Tarjeta Principal de Calorías y Macros -->
      <div class="meals-hero-card">
        <div class="meals-hero-top">
          ${largeCalorieRingSvg(totals.kcal, targets.kcal)}
          <div class="meals-hero-info">
            <p class="meals-hero-kicker">${surplusKcal > 0 ? 'Meta alcanzada' : 'Te quedan'}</p>
            <p class="meals-hero-remaining">
              ${flowNumberHtml('meals-kcal', surplusKcal > 0 ? `+${fmtNum(surplusKcal)}` : fmtNum(remainingKcal))}
              <span class="meals-hero-unit">kcal</span>
            </p>
            <p class="meals-hero-note">
              Meta de ${esc(objText)}.
              <button type="button" class="meals-edit-goal-link" data-action="toggle-goal">Cambiar meta ›</button>
            </p>
          </div>
        </div>

        <!-- Editor rápido de metas nutricionales -->
        <form class="meals-goal-editor" id="meals-goal-form" hidden>
          <div class="meal-goal-pills" role="group" aria-label="Objetivo nutricional">
            <button type="button" class="meal-goal-pill" data-action="pick-goal" data-obj="ganar" aria-pressed="${currentObj === 'ganar'}">Ganar masa</button>
            <button type="button" class="meal-goal-pill" data-action="pick-goal" data-obj="mantener" aria-pressed="${currentObj === 'mantener'}">Mantener</button>
            <button type="button" class="meal-goal-pill" data-action="pick-goal" data-obj="definir" aria-pressed="${currentObj === 'definir'}">Definir</button>
          </div>
          <div class="meals-goal-grid">
            <label>
              <span>Calorías (kcal)</span>
              <input type="number" name="metaKcal" value="${targets.kcal}" min="1000" max="6000" step="50" />
            </label>
            <label>
              <span>Proteína (g)</span>
              <input type="number" name="metaProteina" value="${targets.proteina}" min="30" max="350" step="5" />
            </label>
            <label>
              <span>Carbohidratos (g)</span>
              <input type="number" name="metaCarbos" value="${targets.carbos}" min="30" max="700" step="10" />
            </label>
            <label>
              <span>Grasa (g)</span>
              <input type="number" name="metaGrasa" value="${targets.grasa}" min="20" max="250" step="5" />
            </label>
          </div>
          <div class="meals-goal-actions">
            <button type="button" class="btn btn-sm" data-action="toggle-goal">Cancelar</button>
            <button type="submit" class="btn btn-primary btn-sm">Guardar meta</button>
          </div>
        </form>

        <!-- Barras de Macronutrientes -->
        <div class="meals-macros-bars">
          <div class="meals-macro-item">
            <div class="meals-macro-head">
              <span class="meals-macro-name">Proteína</span>
              <span class="meals-macro-val">${fmtNum(totals.proteina)} <span class="meals-macro-target">/ ${fmtNum(targets.proteina)} g</span></span>
            </div>
            <div class="meals-macro-track">
              <div class="meals-macro-fill meals-macro-fill--proteina" style="--pct: ${pct.proteina}%"></div>
            </div>
          </div>

          <div class="meals-macro-item">
            <div class="meals-macro-head">
              <span class="meals-macro-name">Carbohidratos</span>
              <span class="meals-macro-val">${fmtNum(totals.carbos)} <span class="meals-macro-target">/ ${fmtNum(targets.carbos)} g</span></span>
            </div>
            <div class="meals-macro-track">
              <div class="meals-macro-fill meals-macro-fill--carbos" style="--pct: ${pct.carbos}%"></div>
            </div>
          </div>

          <div class="meals-macro-item">
            <div class="meals-macro-head">
              <span class="meals-macro-name">Grasa</span>
              <span class="meals-macro-val">${fmtNum(totals.grasa)} <span class="meals-macro-target">/ ${fmtNum(targets.grasa)} g</span></span>
            </div>
            <div class="meals-macro-track">
              <div class="meals-macro-fill meals-macro-fill--grasa" style="--pct: ${pct.grasa}%"></div>
            </div>
          </div>
        </div>
      </div>

      <!-- Botones de Acción (sin clave IA, el registro manual es la acción principal) -->
      ${hasAiKey ? `
      <button type="button" class="meals-scan-primary-btn" data-action="scan-photo">
        ${icons.camera({ size: 24 })}
        Escanear comida
      </button>

      <div class="meals-secondary-actions${isModuleOn('modBia') ? '' : ' meals-secondary-actions--single'}">
        ${isModuleOn('modBia') ? `
        <button type="button" class="meals-sec-btn" data-action="ask-fit">
          ${icons.message({ size: 20 })}
          Decírselo a Bía
        </button>
        ` : ''}
        <button type="button" class="meals-sec-btn" data-action="add-manual">
          ${icons.plus({ size: 20 })}
          Añadir a mano
        </button>
      </div>
      ` : `
      <button type="button" class="meals-scan-primary-btn" data-action="add-manual">
        ${icons.plus({ size: 24 })}
        Añadir comida
      </button>

      <div class="meals-secondary-actions${isModuleOn('modBia') ? '' : ' meals-secondary-actions--single'}">
        <button type="button" class="meals-sec-btn" data-action="scan-photo">
          ${icons.camera({ size: 20 })}
          Foto con IA
        </button>
        ${isModuleOn('modBia') ? `
        <button type="button" class="meals-sec-btn" data-action="ask-fit">
          ${icons.message({ size: 20 })}
          Asistente Bía
        </button>
        ` : ''}
      </div>
      `}

      <!-- Lista de Comidas del Día -->
      <section>
        <h2 class="meals-section-heading">Comidas de hoy</h2>
        ${meals.length ? `
          <div class="meals-list-card">
            ${meals.map((m) => `
              <button type="button" class="meals-list-row" data-action="edit-meal" data-id="${m.id}">
                <span class="meals-row-time">${esc(m.hora || '—')}</span>
                <span class="meals-row-main">
                  <span class="meals-row-title">${esc(m.nombre)}</span>
                  <span class="meals-row-sub">${esc(m.tipo || 'Comida')} · Proteína ${fmtNum(m.proteina)} g</span>
                </span>
                <span class="meals-row-kcal">${fmtNum(m.kcal)} <span class="meals-row-kcal-unit">kcal</span></span>
              </button>
            `).join('')}
          </div>
          <p class="meals-list-footnote">Son estimados. Toca una comida para ajustar porciones o borrarla.</p>
        ` : `
          <div class="meals-empty-card">
            <p class="meals-empty-title">Todavía no has registrado comidas hoy</p>
            <p class="meals-empty-sub">Escanea tu plato con una foto, díselo a Bía o añade alimentos manualmente.</p>
          </div>
        `}
      </section>
    </div>
  `;

  const goalForm = el.querySelector('#meals-goal-form');
  if (goalForm) {
    goalForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(goalForm);
      const metaKcal = Math.max(800, Math.round(num(fd.get('metaKcal')) || 2100));
      const metaProteina = Math.max(30, Math.round(num(fd.get('metaProteina')) || 100));
      const metaCarbos = Math.max(30, Math.round(num(fd.get('metaCarbos')) || 270));
      const metaGrasa = Math.max(20, Math.round(num(fd.get('metaGrasa')) || 66));
      await saveSettings({ metaKcal, metaProteina, metaCarbos, metaGrasa, metaObjetivo: currentObj });
      toast('Meta nutricional actualizada');
      await render(el);
    });
  }

  delegate(el, {
    'toggle-goal': () => {
      if (goalForm) goalForm.hidden = !goalForm.hidden;
    },
    'pick-goal': (btn) => {
      currentObj = btn.dataset.obj || 'mantener';
      el.querySelectorAll('.meal-goal-pill').forEach((p) => {
        p.setAttribute('aria-pressed', String(p.dataset.obj === currentObj));
      });
      const rec = calculateTargetsForGoal(currentObj, pesoActualKg);
      if (!rec) {
        toast('Registra tu peso en Progreso para calcular la meta. Mientras, puedes escribirla a mano.');
        return;
      }
      if (goalForm) {
        goalForm.elements.metaKcal.value = rec.kcal;
        goalForm.elements.metaProteina.value = rec.proteina;
        goalForm.elements.metaCarbos.value = rec.carbos;
        goalForm.elements.metaGrasa.value = rec.grasa;
      }
    },
    'scan-photo': () => {
      triggerPhotoPicker({
        onSaved: () => render(el),
      });
    },
    'add-manual': () => {
      openMealResultSheet({
        manualMode: true,
        onSaved: () => render(el),
      });
    },
    'ask-fit': () => {
      sessionStorage.setItem('brother_fit_prefill_prompt', 'Anótame esta comida: ');
      go('/agent');
    },
    'edit-meal': async (btn) => {
      const meal = await getMealById(btn.dataset.id);
      if (!meal) return;
      openMealResultSheet({
        existingMeal: meal,
        onSaved: () => render(el),
      });
    },
  });
}

