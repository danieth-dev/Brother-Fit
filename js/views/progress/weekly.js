/* Pestaña «Semanal» de Progreso: series efectivas (RIR 0–3) por grupo muscular y adherencia.
 * Español llano y directo, sin abreviaturas crípticas. Cada grupo con actividad se despliega
 * para mostrar los músculos anatómicos trabajados y de qué ejercicios salió cada serie. */
import { esc, fmtNum } from '../../utils/dom.js';
import { formatShort } from '../../utils/dates.js';
import { icons } from '../../utils/icons.js';
import { REF_MIN_SETS, REF_MAX_SETS } from '../../services/weekly-volume.js';
import { trendBadge } from './trend.js';

function seriesWord(n) {
  return n === 1 ? 'serie' : 'series';
}

function indirectLabel(n) {
  if (!(n > 0)) return '';
  return `+${fmtNum(n)} ${n === 1 ? 'indirecta' : 'indirectas'}`;
}

function compareNote(curr, prev, inProgress) {
  if (prev === 0 && curr === 0) return '<span class="weekly-meta-ref">Sin actividad reciente</span>';
  if (prev === 0) return '<span class="weekly-meta-ref weekly-meta-ref--up">Nuevo esta semana</span>';
  const diff = curr - prev;
  if (diff === 0) return `<span class="weekly-meta-ref">${inProgress ? 'Igual que la pasada' : 'Igual que la anterior'}</span>`;
  if (diff > 0) return `<span class="weekly-meta-ref weekly-meta-ref--up">+${diff} sobre la ${inProgress ? 'pasada' : 'anterior'}</span>`;
  if (inProgress) return `<span class="weekly-meta-ref">Semana pasada: ${prev}</span>`;
  return `<span class="weekly-meta-ref weekly-meta-ref--down">−${Math.abs(diff)} frente a la anterior</span>`;
}

function capitalize(str) {
  return str ? str[0].toUpperCase() + str.slice(1) : '';
}

function groupDetailHtml(g) {
  const parts = [];
  if (g.directas > 0) {
    const muscles = g.musculosDirectos?.length ? capitalize(g.musculosDirectos.join(', ')) : '';
    const exercises = (g.ejerciciosDirectos || [])
      .map((e) => `${esc(e.nombre)} (${fmtNum(e.series)})`)
      .join(' · ');
    parts.push(`
      <div class="weekly-detail-block">
        <span class="weekly-detail-kicker weekly-detail-kicker--direct">Directas · ${g.directas} ${seriesWord(g.directas)}</span>
        ${muscles ? `<p class="weekly-detail-muscles">${esc(muscles)}</p>` : ''}
        ${exercises ? `<p class="weekly-detail-ex">${exercises}</p>` : ''}
      </div>
    `);
  }
  if (g.indirectas > 0) {
    const muscles = g.musculosIndirectos?.length ? capitalize(g.musculosIndirectos.join(', ')) : '';
    const exercises = (g.ejerciciosIndirectos || [])
      .map((e) => `${esc(e.nombre)} (+${fmtNum(e.series)})`)
      .join(' · ');
    parts.push(`
      <div class="weekly-detail-block">
        <span class="weekly-detail-kicker">Indirectas (apoyo) · +${fmtNum(g.indirectas)}</span>
        ${muscles ? `<p class="weekly-detail-muscles">${esc(muscles)}</p>` : ''}
        ${exercises ? `<p class="weekly-detail-ex">${exercises}</p>` : ''}
      </div>
    `);
  }
  return `<div class="weekly-group-detail">${parts.join('')}</div>`;
}

function groupInnerHtml(g, scaleMax, inProgress, expandable) {
  const directPct = Math.min(100, Math.round((g.directas / scaleMax) * 100));
  const totalPct = Math.min(100, Math.round((g.total / scaleMax) * 100));
  const indirectPct = Math.max(0, totalPct - directPct);
  const indText = indirectLabel(g.indirectas);
  return `
    <div class="weekly-group-head">
      <span class="weekly-group-name">${esc(g.grupo)}</span>
      <div class="weekly-group-right">
        <strong class="weekly-group-val">${g.directas}</strong>
        <span class="weekly-group-unit">${seriesWord(g.directas)}</span>
        ${expandable ? `<span class="weekly-group-chev" aria-hidden="true">${icons.chevronRight({ size: 16 })}</span>` : ''}
      </div>
    </div>
    <div class="weekly-group-track" aria-hidden="true">
      <div class="weekly-group-fill" style="--pct: ${directPct}%"></div>
      ${indirectPct > 0 ? `<div class="weekly-group-fill weekly-group-fill--ind" style="--pct: ${indirectPct}%"></div>` : ''}
    </div>
    <div class="weekly-group-meta">
      <span class="weekly-group-ind">${esc(indText)}</span>
      ${compareNote(g.directas, g.prevDirectas, inProgress)}
    </div>
  `;
}

function barsHtml(semanas) {
  const maxEntrenos = Math.max(4, ...semanas.map((w) => w.entrenos));
  return `
    <div class="weekly-bars" role="list" aria-label="Entrenamientos por semana en las últimas ${semanas.length} semanas">
      ${semanas.map((w) => {
        const pct = w.entrenos > 0 ? Math.max(14, Math.round((w.entrenos / maxEntrenos) * 100)) : 0;
        const lbl = w.isCurrent ? 'Hoy' : formatShort(w.start);
        const aria = `${w.isCurrent ? 'Esta semana' : `Semana del ${formatShort(w.start)}`}: ${w.entrenos} ${w.entrenos === 1 ? 'entreno' : 'entrenos'}, ${w.efectivas} series efectivas`;
        return `
          <div class="weekly-bar-col${w.isCurrent ? ' is-current' : ''}" role="listitem" aria-label="${esc(aria)}">
            <span class="weekly-bar-val">${w.entrenos}</span>
            <div class="weekly-bar-track">
              <div class="weekly-bar-fill${w.entrenos === 0 ? ' is-empty' : ''}" style="--pct: ${pct}%"></div>
            </div>
            <span class="weekly-bar-lbl">${esc(lbl)}</span>
          </div>`;
      }).join('')}
    </div>
  `;
}

function groupsCardHtml(grupos, sinEsfuerzo, inProgress) {
  if (!grupos.length) {
    return `
      <div class="weekly-empty">
        <p>Todavía no hay series efectivas en este periodo.</p>
        <p class="weekly-empty-sub">Anota el esfuerzo al guardar tus series de trabajo (0 a 3 repeticiones en reserva) para ver cuántas acumula cada grupo muscular.</p>
      </div>
    `;
  }
  const scaleMax = Math.max(REF_MAX_SETS, ...grupos.map((g) => Math.ceil(g.total)));
  const rows = grupos.map((g) => {
    const expandable = g.directas > 0 || g.indirectas > 0;
    if (!expandable) {
      return `<div class="weekly-group-row">${groupInnerHtml(g, scaleMax, inProgress, false)}</div>`;
    }
    return `
      <details class="weekly-group-details">
        <summary class="weekly-group-summary">${groupInnerHtml(g, scaleMax, inProgress, true)}</summary>
        ${groupDetailHtml(g)}
      </details>`;
  }).join('');

  const missingNote = sinEsfuerzo > 0
    ? `<p class="weekly-warn-note">${sinEsfuerzo} ${sinEsfuerzo === 1 ? 'serie de trabajo sin esfuerzo anotado no cuenta' : 'series de trabajo sin esfuerzo anotado no cuentan'} como efectiva.</p>`
    : '';

  return `
    <div class="weekly-groups-list">${rows}</div>
    ${missingNote}
    <p class="chart-card-note">
      Toca cualquier grupo activo para ver los músculos y ejercicios exactos. Solo cuentan series cerca del fallo (0 a 3 en reserva); las indirectas suman media serie por apoyo. Referencia orientativa: ${REF_MIN_SETS} a ${REF_MAX_SETS} series por semana por grupo.
    </p>
  `;
}

export function weeklySectionHtml(data, scope = 'actual') {
  if (!data) return '';
  const { actual, anterior, anteriorPrev, grupos, gruposAnterior, semanas, adherencia } = data;
  const isCurrent = scope !== 'anterior';
  const activeGroups = isCurrent ? grupos : (gruposAnterior || []);
  const activeMissing = isCurrent ? actual.sinEsfuerzo : (anterior.sinEsfuerzo || 0);
  const headText = isCurrent
    ? `Semana pasada: <strong>${anterior.efectivas}</strong> ${seriesWord(anterior.efectivas)}`
    : `Semana del ${esc(formatShort(anterior.start))} · <strong>${anterior.efectivas}</strong> ${seriesWord(anterior.efectivas)}`;
  const headBadge = isCurrent
    ? (actual.efectivas >= anterior.efectivas && anterior.efectivas > 0
      ? trendBadge(actual.efectivas, anterior.efectivas)
      : '<span class="weekly-delta weekly-delta--flat">En curso</span>')
    : trendBadge(anterior.efectivas, anteriorPrev?.efectivas || 0);

  return `
    <div id="weekly-tab-pane">
      <div class="pr-grid pr-grid--2 weekly-hero-grid">
        <div class="pr-card pr-card--gold">
          <span class="pr-card-icon pr-card-icon--primary">
            ${icons.pulse({ size: 20 })}
          </span>
          <p class="pr-card-val">${actual.efectivas} <span class="pr-card-unit">${seriesWord(actual.efectivas)}</span></p>
          <p class="pr-card-label">Efectivas esta semana</p>
        </div>

        <div class="pr-card">
          <span class="pr-card-icon pr-card-icon--green">
            ${icons.calendar({ size: 20 })}
          </span>
          <p class="pr-card-val">${adherencia.rachaSemanas} <span class="pr-card-unit">${adherencia.rachaSemanas === 1 ? 'semana' : 'semanas'}</span></p>
          <p class="pr-card-label">Semanas seguidas</p>
        </div>
      </div>

      <section>
        <h2 class="progress-section-label">Series efectivas por grupo</h2>
        <div class="range-pills range-pills--full" role="group" aria-label="Semana a mostrar">
          <button type="button" class="range-pill" data-action="weekly-scope" data-scope="actual" aria-pressed="${isCurrent}">Esta semana</button>
          <button type="button" class="range-pill" data-action="weekly-scope" data-scope="anterior" aria-pressed="${!isCurrent}">Semana pasada</button>
        </div>
        <div class="weekly-card">
          <div class="weekly-card-head">
            <span class="weekly-card-sub">${headText}</span>
            ${headBadge}
          </div>
          ${groupsCardHtml(activeGroups, activeMissing, isCurrent)}
        </div>
      </section>

      <section>
        <h2 class="progress-section-label">Adherencia · Últimas ${semanas.length} semanas</h2>
        <div class="weekly-card">
          <div class="weekly-card-head">
            <span class="weekly-card-sub">Promedio: <strong>${fmtNum(adherencia.promedioEntrenos)}</strong> entrenos por semana</span>
            <span class="weekly-card-sub"><strong>${adherencia.semanasActivas} de ${adherencia.totalSemanas}</strong> activas</span>
          </div>
          ${barsHtml(semanas)}
        </div>
      </section>
    </div>
  `;
}
