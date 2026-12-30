/* Transición ligera de dígitos (estilo NumberFlow) sin dependencias externas.
 * En el primer pintado no anima; solo anima los caracteres que cambian tras una acción o filtro. */

const prevValues = new Map();

/** Devuelve los índices de caracteres que cambiaron respecto al valor previo. */
export function changedCharIndices(prev, next) {
  const out = new Set();
  if (typeof prev !== 'string' || typeof next !== 'string' || prev === next) return out;
  const max = Math.max(prev.length, next.length);
  const offset = next.length - prev.length;
  for (let i = 0; i < next.length; i++) {
    const pIdx = i - offset;
    if (pIdx < 0 || pIdx >= prev.length || prev[pIdx] !== next[i] || max !== prev.length) {
      if (pIdx < 0 || prev[pIdx] !== next[i]) out.add(i);
    }
  }
  return out;
}

/** Envuelve un valor numérico ya formateado y anima solo los dígitos que cambiaron. */
export function flowNumberHtml(key, formatted) {
  const next = String(formatted ?? '');
  const prev = prevValues.get(key);
  prevValues.set(key, next);

  const reduced = typeof window !== 'undefined'
    && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  if (prev === undefined || prev === next || reduced) {
    return `<span class="num-flow">${next}</span>`;
  }

  const changed = changedCharIndices(prev, next);
  const chars = [...next].map((ch, idx) => (
    changed.has(idx)
      ? `<span class="num-flow-ch is-tick">${ch}</span>`
      : `<span class="num-flow-ch">${ch}</span>`
  )).join('');

  return `<span class="num-flow">${chars}</span>`;
}
