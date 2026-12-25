/* Plantillas de la pantalla Entreno. Reciben datos y devuelven HTML; no escuchan nada. */
import { muscleName, muscleFocus, isOwnExercise } from '../../services/workouts.js';
import { isBodyweight } from '../../services/bodyweight.js';
import { isTimed, isTimedSet, formatTime } from '../../services/timed.js';
import { stopwatchLabel } from './stopwatch.js';
import { workoutTitle } from '../../services/session-plan.js';
import { progressionCue, rirOfSet } from '../../services/progression.js';
import { TEMPLATES, currentPlanSession, sessionTotalSets } from '../../services/templates.js';
import { esc } from '../../utils/dom.js';
import { formatShort, formatWeekdayShort } from '../../utils/dates.js';
import { icons } from '../../utils/icons.js';
import { setEffortPill, effortExtra, rirButtons } from '../../utils/set-line.js';
import { fmtWeight, fmtVolume } from '../../utils/units.js';
import { unitSegHtml } from '../../utils/components.js';

export const weightStep = (unidad) => (unidad === 'lb' ? '5' : '2,5');

const kgSpan = (peso, unidad) =>
  `<span data-kg="${peso}">${fmtWeight(peso, unidad)}</span> <span data-unit>${esc(unidad)}</span>`;

/* Lo que se hizo en una serie: sus repeticiones o, si es por tiempo, «0:45». */
const amount = (s) => (isTimedSet(s) ? formatTime(s.segundos) : s.reps);

/* En un ejercicio de peso corporal 0 kg es «solo el cuerpo» y lo que se anota es el lastre.
 * loadShort cabe en una tarjeta («+10 kg»); loadPhrase es la frase entera. */
const loadShort = (peso, unidad, corporal) => {
  if (!corporal) return kgSpan(peso, unidad);
  return peso > 0 ? `+${kgSpan(peso, unidad)}` : 'Peso corporal';
};
const loadPhrase = (peso, unidad, corporal, label = 'Peso corporal') => {
  if (!corporal) return kgSpan(peso, unidad);
  return peso > 0 ? `${label} + ${kgSpan(peso, unidad)}` : label;
};

/* ---------- Sin entreno ---------- */

function repeatCard(pw, unidad) {
  const title = workoutTitle(pw.grupos);
  return `
    <div class="repeat-card">
      <div class="repeat-card-info">
        <p class="repeat-card-title">${esc(title)}</p>
        <p class="repeat-card-sub">
          <span class="muscle-dot" data-g="${esc(pw.grupos[0] || 'Otro')}" aria-hidden="true"></span>
          <span>${esc(formatWeekdayShort(pw.fecha))} · ${pw.totalSets} series · ${fmtVolume(pw.volumen, unidad)} ${esc(unidad)}</span>
        </p>
      </div>
      <button class="repeat-card-btn" data-action="repeat" data-id="${pw.id}" type="button" aria-label="Repetir entrenamiento de ${esc(title)}">
        ${icons.repeat({ size: 16 })} Repetir
      </button>
    </div>`;
}

function templateOptionCard(tpl, activeId) {
  const isCur = tpl.id === activeId;
  const codes = tpl.sessions.map((s) => s.code).join(' · ');
  return `
    <div class="plan-option-card ${isCur ? 'is-active' : ''}">
      <div class="plan-option-head">
        <div>
          <p class="plan-option-title">${esc(tpl.name)}</p>
          <p class="plan-option-meta">${esc(tpl.freqLabel)} · Rotación ${esc(codes)}</p>
        </div>
        <button
          type="button"
          class="plan-option-btn"
          data-action="${isCur ? 'clear-plan' : 'activate-plan'}"
          data-template="${esc(tpl.id)}"
        >
          ${isCur ? 'Desactivar' : 'Activar'}
        </button>
      </div>
      <p class="plan-option-desc">${esc(tpl.summary)}</p>
    </div>`;
}

function activePlanCard(plan, planCur) {
  const { template, session, index } = planCur;
  const totalSets = sessionTotalSets(session);
  const isDue = index === (plan.nextIndex ?? 0);
  const pills = template.sessions.map((s, i) => `
    <button
      type="button"
      class="plan-step-pill ${i === index ? 'is-selected' : ''}"
      data-action="select-plan-step"
      data-index="${i}"
      aria-pressed="${i === index}"
    >
      <span class="plan-step-code">${esc(s.code)}</span>
      <span class="plan-step-name">${esc(s.name)}</span>
    </button>
  `).join('');
  const list = session.exercises.map((ex) => `
    <li class="plan-ex-item">
      <span class="plan-ex-name">${esc(ex.nombre)}</span>
      <span class="plan-ex-sets num">${ex.series} ${ex.series === 1 ? 'serie' : 'series'}</span>
    </li>
  `).join('');
  return `
    <section class="plan-card" aria-label="Plan activo">
      <div class="plan-card-head">
        <span class="plan-kicker">${isDue ? 'Toca hoy · Rotación' : 'Rotación · Vista previa'}</span>
        <div class="plan-card-actions">
          <button type="button" class="plan-change-btn" data-action="toggle-plan-picker">Cambiar</button>
          <button type="button" class="plan-change-btn plan-change-btn--muted" data-action="clear-plan">Quitar</button>
        </div>
      </div>
      <div class="plan-steps" role="group" aria-label="Sesiones del plan">${pills}</div>
      <div class="plan-session-head">
        <h2 class="plan-session-title">${esc(session.code)} · ${esc(session.name)}</h2>
        <p class="plan-session-sub">${esc(template.name)} · ${session.exercises.length} ejercicios · ${totalSets} series</p>
      </div>
      <ul class="plan-ex-list">${list}</ul>
      <button
        class="btn-start-hero"
        data-action="start-plan"
        data-template="${esc(template.id)}"
        data-index="${index}"
        type="button"
        id="btn-start-plan"
      >
        ${icons.plus({ size: 22 })} Iniciar ${esc(session.code)} · ${esc(session.name)}
      </button>
    </section>`;
}

function planPickerSection(activeId, { picking = false } = {}) {
  return `
    <section class="plan-picker-section">
      <div class="plan-picker-head">
        <div>
          <h2>${picking ? 'Elige un plan con rotación' : 'Planes con rotación (A · B · C)'}</h2>
          <p>Si un día no puedes entrenar, la siguiente sesión sigue esperando su turno.</p>
        </div>
        ${picking ? '<button type="button" class="plan-change-btn" data-action="toggle-plan-picker">Volver</button>' : ''}
      </div>
      <div class="plan-options-list">
        ${TEMPLATES.map((tpl) => templateOptionCard(tpl, activeId)).join('')}
      </div>
      ${picking && activeId ? `
        <button type="button" class="btn-text-danger plan-clear-btn" data-action="clear-plan">
          Quitar plan activo (entrenar libre)
        </button>` : ''}
    </section>`;
}

const biaLink = (showBia, biaOnline) => (showBia
  ? `<a class="head-link${biaOnline ? ' is-bia-online' : ''}" href="#/agent" aria-label="${biaOnline ? 'Bía (en línea)' : 'Bía'}">${icons.bot({ size: 22 })}</a>`
  : '');

export function idleMarkup(pastWorkouts, unidad, { showBia = true, biaOnline = false, plan = null, previewIdx = null, pickingPlan = false } = {}) {
  const planCur = currentPlanSession(plan, previewIdx);
  return `
    <header class="page-head">
      <div class="page-head-row">
        <div>
          <h1>Entreno</h1>
          <p class="workout-status-idle">Sin entrenamiento en curso</p>
        </div>
        ${biaLink(showBia, biaOnline)}
      </div>
    </header>

    <div class="workout-empty-view">
      ${pickingPlan
        ? planPickerSection(plan?.templateId || null, { picking: true })
        : planCur
          ? `
            ${activePlanCard(plan, planCur)}
            <button class="btn-start-secondary" data-action="start" type="button" id="btn-start-empty">
              ${icons.plus({ size: 18 })} Iniciar entrenamiento vacío
            </button>
          `
          : `
            <button class="btn-start-hero" data-action="start" type="button" id="btn-start-empty">
              ${icons.plus({ size: 22 })} Iniciar entrenamiento vacío
            </button>
          `}
      ${!pickingPlan && pastWorkouts.length ? `
        <section class="repeat-section">
          <div class="repeat-section-head">
            <h2>O empieza desde uno anterior</h2>
            <p>Carga los mismos ejercicios y pesos de esa sesión.</p>
          </div>
          <div class="repeat-list">${pastWorkouts.map((pw) => repeatCard(pw, unidad)).join('')}</div>
        </section>
      ` : ''}
      ${!pickingPlan && !planCur ? planPickerSection(null) : ''}
    </div>`;
}

/* ---------- Serie ---------- */

function refEffort(s) {
  if (s.tipo === 'calentamiento') return 'calentamiento';
  const rir = rirOfSet(s);
  if (rir == null) return '';
  if (rir === 0) return 'al límite';
  if (rir >= 4) return 'sobraban 4+';
  return rir === 1 ? 'sobraba 1' : `sobraban ${rir}`;
}

/* La sesión anterior del ejercicio en tarjetas; la que toca superar va marcada. */
export function setRefMarkup(prev, curSets, unidad, corporal = false, timed = false) {
  const sets = prev?.sets || [];
  if (!sets.length) {
    return `<div class="set-ref-card-wrap set-ref-card-wrap--empty" id="set-ref">
      <p class="set-ref--empty">Primera vez con este ejercicio. Establece tu marca.</p>
    </div>`;
  }
  const past = curSets.length >= sets.length;
  const cue = !past ? progressionCue(sets, { unidad, corporal, timed }) : null;
  const cards = sets.map((s, i) => {
    const isTarget = i === curSets.length;
    const effort = refEffort(s);
    return `
      <div class="set-ref-card ${isTarget ? 'is-target' : ''}">
        <span class="ref-card-num">Serie ${i + 1}</span>
        <span class="ref-card-reps ${isTarget ? 'text-primary' : ''}">${amount(s)}</span>
        <span class="ref-card-detail">${loadShort(s.peso, unidad, corporal)}</span>
        ${effort ? `<span class="ref-card-detail muted">${effort}</span>` : ''}
      </div>`;
  }).join('');
  return `<div class="set-ref-card-wrap" id="set-ref">
    <div class="set-ref-card-head">
      <span>Última vez · <strong>${esc(formatShort(prev.workout.fecha))}</strong></span>
      ${past ? '<span class="set-ref-badge-done">Completada</span>' : ''}
    </div>
    <div class="set-ref-cards">${cards}</div>
    ${cue ? `<p class="set-ref-cue">${icons.trendUp({ size: 15 })}<span>${esc(cue)}</span></p>` : ''}
    ${past ? `<p class="set-ref-note">${curSets.length > sets.length ? 'Superaste' : 'Igualaste'} la sesión anterior (${sets.length} series).</p>` : ''}
  </div>`;
}

function exerciseHeading(ex, count) {
  const grupo = muscleName(ex.grupo);
  return `
    <div class="group-head">
      <div class="group-head-main">
        <i class="dot" data-g="${esc(grupo || ex.grupo)}" aria-hidden="true"></i>
        <h3>${esc(ex.nombre)}</h3>
        ${grupo ? `<span class="group-muscle">${esc(grupo)}</span>` : ''}
      </div>
      <span class="group-count num">${count} ${count === 1 ? 'serie' : 'series'}</span>
    </div>`;
}

export function todayLogMarkup(groups, unidad, { open, openEffortId }) {
  const n = groups.reduce((sum, g) => sum + g.sets.length, 0);
  if (!n) return '';
  return `<details class="today-log"${open ? ' open' : ''}>
    <summary>
      <span>Series de hoy</span>
      <span class="today-log-meta"><span class="section-count">${n}</span>${icons.chevronDown({ size: 18, cls: 'muted' })}</span>
    </summary>
    ${groups.map((g) => { const corporal = isBodyweight(g.exercise); return `
      <div class="group" data-ex-id="${g.exercise.id}">
        ${exerciseHeading(g.exercise, g.sets.length)}
        <ul class="sets">
          ${g.sets.map((s, i) => {
            const canEdit = s.tipo === 'trabajo' || s.tipo === 'calentamiento';
            const isOpen = canEdit && openEffortId === s.id;
            return `
            <li class="${isOpen ? 'is-editing' : ''}">
              <span class="n num">S${i + 1}</span>
              <div class="set-row-main">
                <span class="v">${loadShort(s.peso, unidad, corporal)} × ${amount(s)}</span>
                ${setEffortPill(s, openEffortId)}
              </div>
              <span class="set-row-actions">
                ${canEdit ? `<button class="btn-x set-edit-btn ${isOpen ? 'is-open' : ''}" data-action="effort-open" data-id="${s.id}" type="button" aria-expanded="${isOpen}" aria-label="Editar serie ${i + 1} de ${esc(g.exercise.nombre)}">${icons.pencil({ size: 15 })}</button>` : ''}
                <button class="btn-x set-del-btn" data-action="del-set" data-id="${s.id}" type="button" aria-label="Borrar serie ${i + 1} de ${esc(g.exercise.nombre)}">${icons.trash({ size: 15 })}</button>
              </span>
              ${effortExtra(s, openEffortId)}
            </li>`;
          }).join('')}
        </ul>
      </div>`; }).join('')}
  </details>`;
}

function routineBar(w, routineIdx, groups, selectedEx, exs, curExSets) {
  const total = w.routineExercises.length;
  const dots = w.routineExercises.map((id) => {
    const done = groups.some((g) => g.exercise.id === id && g.sets.length > 0);
    const name = exs.find((e) => e.id === id)?.nombre || '';
    return `<span class="routine-dot ${done ? 'is-done' : ''} ${id === selectedEx ? 'is-cur' : ''}" title="${esc(name)}" aria-hidden="true"></span>`;
  }).join('');
  const canSwap = routineIdx >= 0 && curExSets.length === 0;
  return `
    <div class="routine-progress-bar">
      <div class="routine-progress-top">
        <div class="routine-progress-info">
          <span class="routine-tag">${icons.repeat({ size: 12 })} ${esc(w.routineTitle || 'Rutina')}</span>
          <span class="routine-step">${routineIdx >= 0 ? `Ejercicio ${routineIdx + 1} de ${total}` : 'Ejercicio adicional'}</span>
        </div>
        <div class="routine-dots">${dots}</div>
      </div>
      ${canSwap ? `
        <button type="button" class="routine-swap-btn" data-action="swap-routine-ex">
          <span>¿Máquina ocupada? Sustituir solo hoy</span>
          ${icons.chevronRight({ size: 16 })}
        </button>` : ''}
    </div>`;
}

function exerciseOption(e, { selectedEx, todayIds }) {
  const grupo = muscleName(e.grupo) || e.grupo;
  const foco = muscleFocus(e.nombre);
  const attrs = [
    `value="${e.id}"`,
    `data-grupo="${esc(grupo)}"`,
    todayIds.has(e.id) ? 'data-hoy="1"' : '',
    foco ? `data-foco="${esc(foco)}"` : '',
    isOwnExercise(e) ? 'data-propio="1"' : '',
    e.id === selectedEx ? 'selected' : '',
  ].filter(Boolean).join(' ');
  return `<option ${attrs}>${esc(e.nombre)}</option>`;
}

function weightCard(unidad, corporal = false) {
  const label = corporal ? 'Peso añadido' : 'Peso';
  return `
    <div class="workout-input-card">
      <div class="input-card-head${corporal ? ' input-card-head--bw' : ''}">
        <span>${label}</span>
        ${unitSegHtml(unidad)}
      </div>
      <div class="input-card-display">
        <input name="peso" class="big-num-input" inputmode="decimal" autocomplete="off" required placeholder="0" aria-label="${label}">
        <span class="input-card-unit" data-unit>${esc(unidad)}</span>
      </div>
      <div class="input-card-actions">
        <button type="button" class="stepper-step-btn" data-action="step-peso" data-dir="-1" aria-label="Bajar ${label.toLowerCase()}">
          <span data-step-peso-down>−${weightStep(unidad)}</span>
        </button>
        <button type="button" class="stepper-step-btn" data-action="step-peso" data-dir="1" aria-label="Subir ${label.toLowerCase()}">
          <span data-step-peso-up>+${weightStep(unidad)}</span>
        </button>
      </div>
    </div>`;
}

const REPS_CARD = `
  <div class="workout-input-card">
    <div class="input-card-head">
      <span>Repeticiones</span>
    </div>
    <div class="input-card-display">
      <input name="reps" class="big-num-input" inputmode="numeric" pattern="[0-9]*" autocomplete="off" required placeholder="0" aria-label="Repeticiones">
      <span class="input-card-unit">reps</span>
    </div>
    <div class="input-card-actions">
      <button type="button" class="stepper-step-btn" data-action="step-reps" data-dir="-1" aria-label="Bajar repeticiones">−1</button>
      <button type="button" class="stepper-step-btn" data-action="step-reps" data-dir="1" aria-label="Subir repeticiones">+1</button>
    </div>
  </div>`;

/* Serie por tiempo: la tarjeta de repeticiones pasa a ser la del tiempo, con pasos de 5 s. */
const TIME_CARD = `
  <div class="workout-input-card">
    <div class="input-card-head">
      <span>Tiempo</span>
    </div>
    <div class="input-card-display">
      <input name="segundos" class="big-num-input" inputmode="numeric" autocomplete="off" required placeholder="0:00" aria-label="Tiempo en minutos y segundos">
      <span class="input-card-unit">min</span>
    </div>
    <div class="input-card-actions">
      <button type="button" class="stepper-step-btn" data-action="step-time" data-dir="-1" aria-label="Bajar 5 segundos">−5 s</button>
      <button type="button" class="stepper-step-btn" data-action="step-time" data-dir="1" aria-label="Subir 5 segundos">+5 s</button>
    </div>
  </div>`;

const stopwatchButton = () =>
  `<button class="btn btn-outline btn-block" type="button" data-action="stopwatch" aria-pressed="false">${stopwatchLabel()}</button>`;

function effortPicker(draftTipo, draftRir, timed = false) {
  const warm = draftTipo !== 'trabajo';
  return `
    <div id="rir-pick" class="stack">
      <span class="effort-label">${timed ? '¿Cuánto más podrías haber aguantado?' : '¿Cuántas más podrías haber hecho?'}</span>
      ${rirButtons('', { action: 'draft-rir', pressed: draftRir, disabled: warm, timed })}
      <div class="rir-scale-legend" id="rir-scale-legend" ${warm ? 'hidden' : ''}>
        <span class="rir-legend-left">${timed ? '0 = no aguantabas más' : '0 = al límite, no salía otra'}</span>
        <span class="rir-legend-right">Sobrado</span>
      </div>
    </div>`;
}

/**
 * Pantalla con entreno en curso.
 * v: { w, exs, orderedExs, groups, selectedEx, todayIds, routineIdx, inRoutine, nextSetNum,
 *      targetSet, prev, curExSets, unidad, elapsed, draftTipo, draftRir, todayLog }
 */
export function activeMarkup(v) {
  const corporal = isBodyweight(v.currentEx);
  const timed = isTimed(v.currentEx);
  const target = v.targetSet
    ? `<p class="workout-set-target">A superar: <strong>${loadPhrase(v.targetSet.peso, v.unidad, corporal, 'peso corporal')} × ${amount(v.targetSet)}</strong></p>`
    : '<p class="workout-set-target">Primera sesión</p>';
  return `
    <header class="page-head">
      <div class="page-head-row">
        <h1>Entreno</h1>
        ${biaLink(v.showBia !== false, Boolean(v.biaOnline))}
      </div>
      <p class="workout-status"><span class="status-dot" aria-hidden="true"></span>En curso · <span class="elapsed" id="elapsed">${v.elapsed}</span></p>
    </header>

    ${v.inRoutine ? routineBar(v.w, v.routineIdx, v.groups, v.selectedEx, v.exs, v.curExSets) : ''}

    <form class="form-card stack set-form" data-form="set">
      <label class="field">
        <span>Ejercicio</span>
        <div class="picker-input-row">
          <select name="exerciseId" data-change="exercise">
            ${v.orderedExs.map((e) => exerciseOption(e, v)).join('')}
          </select>
          ${v.showVoicePick ? `
            <button
              type="button"
              class="voice-pick-btn"
              data-action="voice-pick"
              aria-label="Elegir ejercicio por voz"
              aria-pressed="false"
            >
              ${icons.mic({ size: 20 })}
            </button>` : ''}
        </div>
      </label>

      ${v.showVoicePick ? `
        <div class="voice-pick-bar" id="voice-pick-bar" hidden aria-live="polite">
          <span class="voice-pick-dot" aria-hidden="true"></span>
          <span class="voice-pick-text" id="voice-pick-text">Escuchando ejercicio…</span>
          <button type="button" class="voice-pick-cancel" data-action="voice-cancel" aria-label="Cancelar dictado">
            ${icons.x({ size: 16 })}
          </button>
        </div>` : ''}

      <div class="workout-set-header">
        <div class="workout-set-title-wrap">
          <span class="workout-set-title">Serie ${v.nextSetNum}</span>
          ${target}
        </div>
        <div class="seg tipo-seg" role="group" aria-label="Tipo de serie" id="draft-tipo-seg">
          <button type="button" data-action="draft-tipo" data-tipo="trabajo" aria-pressed="${v.draftTipo === 'trabajo'}">Trabajo</button>
          <button type="button" data-action="draft-tipo" data-tipo="calentamiento" aria-pressed="${v.draftTipo === 'calentamiento'}">Calentamiento</button>
        </div>
      </div>

      ${setRefMarkup(v.prev, v.curExSets, v.unidad, corporal, timed)}

      <div class="workout-inputs-grid">
        ${weightCard(v.unidad, corporal)}
        ${timed ? TIME_CARD : REPS_CARD}
      </div>

      ${timed ? stopwatchButton() : ''}

      ${effortPicker(v.draftTipo, v.draftRir, timed)}

      <button class="btn btn-primary btn-block btn-lg set-submit" type="submit" data-set-submit data-n="${v.nextSetNum}">
        ${icons.plus({ size: 18 })} Guardar serie ${v.nextSetNum}
      </button>
    </form>

    ${v.todayLog}

    <div class="workout-end">
      <button class="btn btn-outline btn-block" data-action="finish" type="button">
        ${icons.check({ size: 20 })} Terminar sesión
      </button>
      <button class="btn-text-danger" data-action="discard" type="button">Descartar entreno</button>
    </div>`;
}

