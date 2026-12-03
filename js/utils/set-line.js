import { esc } from './dom.js';
import { effortPhrase, needsEffortMark } from '../services/effort.js';
import { HOLD_LABELS, holdPhrase, isTimedSet } from '../services/timed.js';

const RIR = [[0, '0'], [1, '1'], [2, '2'], [3, '3'], [4, '4+']];

export function effortTag(set) {
  if (set?.tipo === 'calentamiento') return '<span class="rpe-tag">calentamiento</span>';
  if (set?.rpe == null || set.rpe === '') return '';
  return `<span class="rpe-tag">${esc(isTimedSet(set) ? holdPhrase(set.rpe) : effortPhrase(set.rpe))}</span>`;
}

export function setEffortPill(set, openId) {
  const expanded = openId === set.id;
  if (needsEffortMark(set)) {
    return `<button type="button" class="rpe-tag rpe-tag--miss" data-action="effort-open" data-id="${set.id}" aria-expanded="${expanded}">Falta esfuerzo</button>`;
  }
  if (set?.tipo === 'calentamiento') {
    return `<button type="button" class="rpe-tag rpe-tag--btn" data-action="effort-open" data-id="${set.id}" aria-expanded="${expanded}">calentamiento</button>`;
  }
  if (set?.rpe == null || set.rpe === '') return '';
  const text = isTimedSet(set) ? holdPhrase(set.rpe) : effortPhrase(set.rpe);
  return `<button type="button" class="rpe-tag rpe-tag--btn" data-action="effort-open" data-id="${set.id}" aria-expanded="${expanded}">${esc(text)}</button>`;
}

/* timed: los mismos 5 botones, leídos en segundos (0 · 5 s · 10 s · 15 s · 20 s+). */
export function rirButtons(setId, { action = 'effort-rir', pressed = null, disabled = false, timed = false } = {}) {
  const aria = timed ? 'Cuánto más podrías haber aguantado' : 'Cuántas repeticiones más podrías haber hecho';
  return `<div class="rir-pick" role="group" aria-label="${aria}">${RIR.map(([n, label]) =>
    `<button type="button" data-action="${action}" data-id="${setId || ''}" data-rir="${n}" aria-pressed="${!disabled && pressed === n}" ${disabled ? 'disabled' : ''}>${timed ? HOLD_LABELS[n] : label}</button>`
  ).join('')}</div>`;
}

export function effortExtra(set, openId) {
  if (openId !== set.id) return '';
  if (set?.tipo !== 'trabajo' && set?.tipo !== 'calentamiento') return '';
  const timed = isTimedSet(set);
  const currentRir = set.rpe != null && set.rpe !== '' ? Math.min(4, Math.max(0, 10 - Number(set.rpe))) : null;
  const tipo = `<div class="seg set-tipo-seg" role="group" aria-label="Tipo de la serie">
      <button type="button" data-action="set-tipo" data-id="${set.id}" data-tipo="trabajo" aria-pressed="${set.tipo === 'trabajo'}">Trabajo</button>
      <button type="button" data-action="set-tipo" data-id="${set.id}" data-tipo="calentamiento" aria-pressed="${set.tipo === 'calentamiento'}">Calentamiento</button>
    </div>`;
  const effort = set.tipo === 'trabajo'
    ? `<div class="set-editor-effort">
        <span class="set-editor-lbl">${timed ? '¿Cuánto más podrías haber aguantado?' : '¿Cuántas más podrías haber hecho?'}</span>
        ${rirButtons(set.id, { pressed: currentRir, timed })}
      </div>`
    : '<p class="set-editor-note">Los calentamientos no llevan esfuerzo.</p>';
  return `<div class="set-editor">${tipo}${effort}</div>`;
}
