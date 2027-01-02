/**
 * components.js — Componentes reutilizables de UI compartidos entre vistas.
 * Evitan la duplicacion de HTML entre vistas que renderizan los mismos elementos.
 */
import { fmtNum, esc } from './dom.js';
import { formatLong, formatTime12 } from './dates.js';
import { weightUnit } from '../store.js';

/** Conmutador kg / lb. */
export function unitSegHtml(unit = weightUnit(), action = 'unidad') {
  return `<div class="seg unit-seg" role="group" aria-label="Unidad de peso">
    <button type="button" data-action="${action}" data-unidad="kg" aria-pressed="${unit === 'kg'}">kg</button>
    <button type="button" data-action="${action}" data-unidad="lb" aria-pressed="${unit === 'lb'}">lb</button>
  </div>`;
}

/**
 * La línea «● Grupo · músculos» de un ejercicio. Es el único sitio que la escribe: Entreno,
 * Progreso y la lista de ejercicios la comparten, y siempre ocupa una línea («…» si no cabe).
 * @param {{ dot?: boolean, bold?: boolean }} [opts] dot: punto de color; bold: grupo en negrita.
 */
export function muscleLineHtml(grupo, foco, { dot = true, bold = true } = {}) {
  const dotHtml = dot ? `<i class="muscle-dot" data-g="${esc(grupo)}" aria-hidden="true"></i>` : '';
  const name = bold ? `<strong>${esc(grupo)}</strong>` : esc(grupo);
  const focus = foco ? `<span class="muscle-focus">${esc(foco)}</span>` : '';
  return `<span class="muscle">${dotHtml}${name}${focus}</span>`;
}

/**
 * Renderiza el disco olímpico de creatina (usado en Inicio).
 *
 * @param {Object} cr      - Resultado de creatineSummary()
 * @param {number} g       - Gramos configurados por el usuario
 * @param {string} action  - Valor de data-action del botón (ej: 'creatine')
 * @param {string} caption - HTML de la leyenda bajo el disco
 * @param {Object} [opts]
 * @param {string|null} [opts.brand='CREATINA'] - Texto superior de marca.
 * @param {boolean} [opts.showGrams=true]      - Si muestra la línea de dosis / hora.
 * @param {boolean} [opts.showSat=true]        - Muestra el % de saturación dentro del disco.
 * @param {string} [opts.takenTime='']         - Hora HH:MM (24 h) de la toma de hoy para mostrar en 12 h.
 * @param {string} [opts.pendingLabel='Registrar'] - Texto central cuando falta la toma.
 * @param {string} [opts.doneLabel='Tomada']       - Texto central cuando ya está tomada.
 */
const BUBBLE_COUNTS = { inicio: 2, cargando: 4, saturando: 6, mantenimiento: 8 };

export function creatinePlate(cr, g, action, caption, {
  brand = 'CREATINA',
  showGrams = true,
  showSat = true,
  takenTime = '',
  pendingLabel = 'Registrar',
  doneLabel = 'Tomada',
} = {}) {
  const done = cr.tomadaHoy;
  const sat = cr.saturacion?.porcentajeSaturacion;
  const fase = cr.saturacion?.fase || 'inicio';
  const bubbleCount = done ? (BUBBLE_COUNTS[fase] ?? 2) : 0;
  const bubblesHtml = bubbleCount
    ? `<span class="plate-bubbles" aria-hidden="true">${'<i class="plate-b"></i>'.repeat(bubbleCount)}</span>`
    : '';
  const satHtml = showSat && sat != null
    ? `<span class="plate-sat num">${sat}% saturado</span>`
    : '';
  const brandHtml = brand
    ? `<span class="plate-brand">${esc(brand)}</span>`
    : '';
  const time12 = done ? formatTime12(takenTime) : '';
  const doseG = done && cr.hoy?.gramos ? cr.hoy.gramos : g;
  const gramsText = done
    ? (time12 ? `${fmtNum(doseG)} g · ${time12}` : `${fmtNum(doseG)} g hoy`)
    : `${fmtNum(g)} g hoy`;
  const gramsHtml = showGrams
    ? `<small class="num">${esc(gramsText)}</small>`
    : '';

  return `
    <div class="plate-wrapper">
      <button class="plate ${done ? `done is-sat-${esc(fase)}` : ''}" data-action="${action}" type="button"
        aria-label="${done ? 'Quitar toma de creatina de hoy' : 'Registrar toma de creatina'}">
        ${bubblesHtml}
        ${brandHtml}
        <b>${done ? esc(doneLabel) : esc(pendingLabel)}</b>
        ${gramsHtml}
        ${satHtml}
      </button>
      ${caption ? `<div class="plate-caption">${caption}</div>` : ''}
    </div>
  `;
}

/** Cuerpo HTML personalizado de la hoja de confirmación al quitar una toma de creatina. */
export function creatineConfirmHtml(intakes, iso, note) {
  const list = intakes.filter((i) => i.fecha === iso);
  const gramos = list.reduce((sum, i) => sum + (i.cantidad || 0), 0);
  const hora = list[0]?.hora;
  const fecha = formatLong(iso).replace(',', '');
  const fechaCap = fecha.charAt(0).toUpperCase() + fecha.slice(1);
  const dosis = gramos === 1 ? '1 gramo' : `${fmtNum(gramos)} gramos`;
  const hora12 = formatTime12(hora);
  const prep = hora && (Number(hora.split(':')[0]) % 12 === 1) ? 'a la' : 'a las';
  const momento = hora12 ? ` ${prep} ${hora12}` : '';
  const frase = `${fechaCap}: Tomaste ${dosis} de creatina${momento}`;
  const detail = frase.endsWith('.') ? frase : `${frase}.`;
  return `<span class="creatine-confirm-detail">${esc(detail)}</span>${esc(note)}`;
}
