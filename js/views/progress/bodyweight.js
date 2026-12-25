/* Progreso de un ejercicio de peso corporal o por tiempo: récords, métricas de la gráfica
 * e historial en repeticiones o en segundos (bw.timed). Usa las mismas piezas visuales que el progreso con pesas. */
import { esc } from '../../utils/dom.js';
import { formatShort } from '../../utils/dates.js';
import { icons } from '../../utils/icons.js';
import { fmtWeight, fromKg } from '../../utils/units.js';
import { trendBadge } from './trend.js';
import { formatTime } from '../../services/timed.js';

const DESCRIPTIONS = {
  repsMax: 'Las repeticiones de tu mejor serie de cada sesión. Es la medida exacta: no estima nada.',
  repsTotal: 'Todas las repeticiones de trabajo de la sesión, sin calentamientos.',
  timeMax: 'El tiempo de tu mejor serie de cada sesión, en segundos. Es la medida exacta.',
  timeTotal: 'Todo el tiempo de trabajo de la sesión, sin calentamientos, en segundos.',
  extra: 'El peso añadido sobre tu cuerpo. 0 es solo tu peso corporal.',
};

/** Métricas de la gráfica: Mejor serie, Total sesión y, si hay peso añadido, Peso añadido. */
export function bodyweightMetrics(bw) {
  const m = { repsMax: 'Mejor serie', repsTotal: 'Total sesión' };
  if (bw.records.extraMax > 0) m.extra = 'Peso añadido';
  return m;
}

export function bodyweightDescription(metric, timed = false) {
  if (timed && metric === 'repsMax') return DESCRIPTIONS.timeMax;
  if (timed && metric === 'repsTotal') return DESCRIPTIONS.timeTotal;
  return DESCRIPTIONS[metric] || '';
}

const isWeightMetric = (metric) => metric === 'extra';

export const bodyweightUnit = (metric, unidad, timed = false) => {
  if (isWeightMetric(metric)) return unidad;
  return timed ? 's' : 'reps';
};

/* Una cantidad de reps o de tiempo: «12» con unidad «reps», o «0:45» sin unidad. */
const amountOf = (value, timed) => (timed ? formatTime(value) : value);

export function bodyweightPoints(sessions, metric, unidad) {
  return sessions
    .filter((s) => s[metric] != null)
    .map((s) => ({
      label: formatShort(s.fecha),
      value: isWeightMetric(metric) ? Math.round(fromKg(s[metric], unidad) * 10) / 10 : s[metric],
    }));
}

function card({ icon, tone, value, unit, label, gold = false }) {
  return `
    <div class="pr-card${gold ? ' pr-card--gold' : ''}">
      <span class="pr-card-icon pr-card-icon--${tone}">${icon}</span>
      <p class="pr-card-val">${value} <span class="pr-card-unit">${esc(unit)}</span></p>
      <p class="pr-card-label">${label}</p>
    </div>`;
}

/* Récords: mejor serie, mejor sesión y, si existe, peso añadido máximo. */
export function bodyweightRecordsHtml(bw, unidad) {
  const { records, timed } = bw;
  const unit = timed ? '' : 'reps';
  const cards = [
    card({ icon: icons.crown({ size: 20 }), tone: 'primary', value: amountOf(records.repsSerie, timed), unit, label: 'Mejor serie', gold: true }),
    card({ icon: icons.trendUp({ size: 20 }), tone: 'green', value: amountOf(records.repsSesion, timed), unit, label: 'Mejor sesión' }),
  ];
  if (records.extraMax > 0) {
    cards.push(card({ icon: icons.plus({ size: 20 }), tone: 'blue', value: `+${fmtWeight(records.extraMax, unidad)}`, unit: unidad, label: 'Peso añadido' }));
  }
  return `<div class="pr-grid${cards.length === 2 ? ' pr-grid--2' : ''}">${cards.join('')}</div>`;
}

export function bodyweightSessionsHtml(sessions, unidad, timed = false) {
  if (!sessions.length) return '';
  const recent = sessions.slice(-25);
  const rows = recent.slice().reverse().map((s, i, arr) => {
    const load = s.extra > 0 ? `peso corporal + ${fmtWeight(s.extra, unidad)} ${esc(unidad)}` : 'peso corporal';
    return `
      <div class="sess-item">
        <div>
          <span class="sess-item-date">${esc(formatShort(s.fecha))}</span>
          <span class="sess-item-sub">${s.series} ${s.series === 1 ? 'serie' : 'series'} · ${timed ? `${formatTime(s.repsTotal)} en total` : `${s.repsTotal} reps`} · ${load}</span>
        </div>
        <div class="sess-item-right">
          <span class="sess-item-max">${timed ? formatTime(s.repsMax) : `${s.repsMax} reps`} máx.</span>
          ${trendBadge(s.repsMax, arr[i + 1]?.repsMax)}
        </div>
      </div>`;
  });
  return `
    <section>
      <h2 class="progress-section-label">Historial de sesiones</h2>
      <div class="sess-card">${rows.join('')}</div>
    </section>`;
}
