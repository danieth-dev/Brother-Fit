/* Gráfico de línea en SVG puro con sombreado de área y valores sobre los puntos. points = [{ label, value }].
 * ref: { value, label } dibuja una línea punteada de referencia (lo habitual). openLast: el último
 * punto va hueco porque la sesión sigue en curso. */
import { esc, fmtNum } from './dom.js';

export function lineChart(points, { height = 190, desc = 'Gráfico de evolución', unit = '', showValues = true, ref = null, openLast = false } = {}) {
  if (!points.length) return '<p class="empty-note">Aún no hay datos para graficar.</p>';

  const W = 460, H = height, L = 46, R = 22, T = 26, B = 30;
  const vals = points.map((p) => p.value).concat(ref ? [ref.value] : []);
  let min = Math.min(...vals), max = Math.max(...vals);
  if (min === max) { min -= 1; max += 1; }
  const pad = (max - min) * 0.18;
  const lo = min - pad, hi = max + pad;

  const x = (i) => (points.length === 1 ? L + (W - L - R) / 2 : L + (i * (W - L - R)) / (points.length - 1));
  const y = (v) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);

  const refY = ref ? y(ref.value) : null;
  const refLine = ref
    ? `<line class="ref-line" x1="${L}" x2="${W - R}" y1="${refY.toFixed(1)}" y2="${refY.toFixed(1)}"/>`
    : '';

  if (points.length === 1) {
    const cx = x(0).toFixed(1);
    const cy = y(points[0].value).toFixed(1);
    const valStr = `${fmtNum(points[0].value)}${unit ? ' ' + esc(unit) : ''}`;
    const yy = y(points[0].value).toFixed(1);
    const refLabelSingle = ref
      ? `<text class="ref-label" x="${W - R}" y="${(refY - 6).toFixed(1)}" text-anchor="end">${esc(ref.label)}</text>`
      : '';
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(desc)}">
      <line class="grid" x1="${L}" x2="${W - R}" y1="${T + (H - T - B) * 0.2}" y2="${T + (H - T - B) * 0.2}"/>
      <line class="grid" x1="${L}" x2="${W - R}" y1="${yy}" y2="${yy}"/>
      <line class="grid" x1="${L}" x2="${W - R}" y1="${T + (H - T - B) * 0.8}" y2="${T + (H - T - B) * 0.8}"/>
      <text class="grid-label" x="${L - 6}" y="${(+yy + 4).toFixed(1)}" text-anchor="end">${fmtNum(points[0].value)}</text>
      ${refLine}<circle class="pt pt--single${openLast ? ' pt--open' : ''}" cx="${cx}" cy="${cy}" r="4.5"/>
      ${refLabelSingle}
      <text class="val-text" x="${cx}" y="${(+cy - 10).toFixed(1)}" text-anchor="middle">${valStr}</text>
      <text class="x-label" x="${cx}" y="${H - 6}" text-anchor="middle">${esc(points[0].label)}</text>
    </svg>`;
  }

  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`).join(' ');
  const last = points.length - 1;
  const area = `${line} L${x(last).toFixed(1)} ${H - B} L${x(0).toFixed(1)} ${H - B} Z`;

  const ticks = [max, (max + min) / 2, min].map((v) => {
    const yy = y(v).toFixed(1);
    return `<line class="grid" x1="${L}" x2="${W - R}" y1="${yy}" y2="${yy}"/>` +
           `<text class="grid-label" x="${L - 6}" y="${(+yy + 4).toFixed(1)}" text-anchor="end">${fmtNum(Math.round(v * 10) / 10)}</text>`;
  }).join('');

  const dotClass = (i) => (openLast && i === last ? 'pt pt--open' : 'pt');
  const dots = points.length <= 30
    ? points.map((p, i) => `<circle class="${dotClass(i)}" cx="${x(i).toFixed(1)}" cy="${y(p.value).toFixed(1)}" r="3.2"/>`).join('')
    : `<circle class="${dotClass(last)}" cx="${x(last).toFixed(1)}" cy="${y(points[last].value).toFixed(1)}" r="3.8"/>`;

  // Valores sobre los puntos (evitando solapes con la curva, extremos y máximo)
  let valLabels = '';
  const placedLabels = [];
  if (showValues) {
    const MIN_LABEL_GAP = 92;
    let maxIdx = -1;
    if (points.length > 6 && max > points[0].value && max > points[last].value) {
      for (let i = 1; i < last; i++) {
        if (points[i].value === max && (x(i) - x(0)) >= MIN_LABEL_GAP && (x(last) - x(i)) >= MIN_LABEL_GAP) {
          maxIdx = i;
          break;
        }
      }
    }
    const shouldShow = (i) => {
      if (points.length <= 6) return true;
      return i === 0 || i === last || i === maxIdx;
    };
    valLabels = points.map((p, i) => {
      if (!shouldShow(i)) return '';
      const cx = x(i);
      const cy = y(p.value);
      const anchor = i === 0 ? 'start' : (i === last ? 'end' : 'middle');
      const dx = i === 0 ? cx + 2 : (i === last ? cx - 2 : cx);
      // Si el primer punto sube bruscamente hacia el segundo, bajar su etiqueta evita cruzar la curva.
      const placeBelow = i === 0 && points[1].value > p.value && cy + 17 <= H - B + 8;
      const ly = placeBelow ? cy + 17 : cy - 10;
      const str = `${fmtNum(p.value)}${unit ? ' ' + esc(unit) : ''}`;
      placedLabels.push({ x: dx, y: ly - 5, anchor, w: str.length * 7.2 });
      return `<text class="val-text" x="${dx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${anchor}">${str}</text>`;
    }).join('');
  }

  // Etiqueta de referencia (lo habitual): elige el extremo y lado con más aire respecto a puntos y textos.
  let refLabel = '';
  if (ref) {
    const rw = ref.label.length * 6.5;
    const candidates = [
      { x: L + 4, y: refY - 6, anchor: 'start', bx1: L + 4, bx2: L + 4 + rw },
      { x: L + 4, y: refY + 13, anchor: 'start', bx1: L + 4, bx2: L + 4 + rw },
      { x: W - R, y: refY - 6, anchor: 'end', bx1: W - R - rw, bx2: W - R },
      { x: W - R, y: refY + 13, anchor: 'end', bx1: W - R - rw, bx2: W - R },
    ];
    let best = candidates[0];
    let bestScore = -Infinity;
    for (const c of candidates) {
      const cy = c.y - 4;
      if (c.y < 14 || c.y > H - B + 4) continue;
      let clearance = 999;
      for (let i = 0; i < points.length; i++) {
        const px = x(i), py = y(points[i].value);
        if (px >= c.bx1 - 14 && px <= c.bx2 + 14) {
          clearance = Math.min(clearance, Math.abs(cy - py));
        }
      }
      for (const lbl of placedLabels) {
        const lx1 = lbl.anchor === 'start' ? lbl.x : (lbl.anchor === 'end' ? lbl.x - lbl.w : lbl.x - lbl.w / 2);
        const lx2 = lx1 + lbl.w;
        if (lx2 >= c.bx1 - 8 && lx1 <= c.bx2 + 8) {
          clearance = Math.min(clearance, Math.abs(cy - lbl.y));
        }
      }
      if (clearance > bestScore) {
        bestScore = clearance;
        best = c;
      }
    }
    refLabel = `<text class="ref-label" x="${best.x.toFixed(1)}" y="${best.y.toFixed(1)}" text-anchor="${best.anchor}">${esc(ref.label)}</text>`;
  }

  // Etiquetas X
  const xl = points.length <= 6
    ? points.map((p, i) => `<text class="x-label" x="${x(i).toFixed(1)}" y="${H - 6}" text-anchor="${i === 0 ? 'start' : (i === last ? 'end' : 'middle')}">${esc(p.label)}</text>`).join('')
    : `<text class="x-label" x="${L}" y="${H - 6}">${esc(points[0].label)}</text><text class="x-label" x="${W - R}" y="${H - 6}" text-anchor="end">${esc(points[last].label)}</text>`;

  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(desc)}">
    ${ticks}<path class="area" d="${area}"/>${refLine}<path class="line" pathLength="100" d="${line}"/>${dots}${refLabel}${valLabels}${xl}</svg>`;
}
