/* Espera inteligente (umbral 400 ms + mínimo visible 300 ms).
 * Evita parpadeos de carga en operaciones rápidas y bloquea el doble toque desde 0 ms. */

export const LONG_WAIT_DELAY_MS = 400;
export const LONG_WAIT_MIN_VISIBLE_MS = 300;

/** Calcula cuántos ms faltan para cumplir el tiempo mínimo visible. */
export function remainingVisibleMs(elapsedMs, minVisibleMs = LONG_WAIT_MIN_VISIBLE_MS) {
  if (!Number.isFinite(elapsedMs) || elapsedMs < 0) return minVisibleMs;
  return Math.max(0, minVisibleMs - elapsedMs);
}

/** Ejecuta una tarea asíncrona bloqueando el botón desde 0 ms y mostrando
 *  estado nombrado (`busyText` / `onShow`) solo si supera `delayMs`. */
export async function runLongWait({
  button = null,
  busyText = '',
  delayMs = LONG_WAIT_DELAY_MS,
  minVisibleMs = LONG_WAIT_MIN_VISIBLE_MS,
  onShow = null,
  onHide = null,
  task,
}) {
  const prevDisabled = button ? button.disabled : false;
  const prevHtml = button && busyText ? button.innerHTML : null;
  if (button) {
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
  }

  let shownAt = 0;
  const timer = setTimeout(() => {
    shownAt = Date.now();
    if (button && busyText) button.textContent = busyText;
    onShow?.();
  }, delayMs);

  try {
    return await task();
  } finally {
    clearTimeout(timer);
    if (shownAt > 0) {
      const rest = remainingVisibleMs(Date.now() - shownAt, minVisibleMs);
      if (rest > 0) await new Promise((r) => setTimeout(r, rest));
      onHide?.();
      if (button && prevHtml !== null) button.innerHTML = prevHtml;
    }
    if (button) {
      button.disabled = prevDisabled;
      button.removeAttribute('aria-busy');
    }
  }
}
