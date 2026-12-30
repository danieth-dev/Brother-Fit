import { icons } from './icons.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));

/* Acepta coma o punto decimal. Devuelve NaN si no es un número. */
export const num = (v) => {
  const n = parseFloat(String(v ?? '').replace(',', '.'));
  return Number.isFinite(n) ? n : NaN;
};
/* fmtNum vive en units.js (utilidad pura); se reexporta para no cambiar a quien lo usa. */
export { fmtNum } from './units.js';
export const go = (path) => { location.hash = '#' + path; };

/* Un solo listener por tipo de evento y elemento: re-renderizar no los acumula. */
function on(el, type, handler) {
  el._h ??= {};
  if (el._h[type]) el.removeEventListener(type, el._h[type]);
  el._h[type] = handler;
  el.addEventListener(type, handler);
}

/* Clicks:  <button data-action="nombre"> */
export function delegate(root, handlers) {
  on(root, 'click', (e) => {
    const t = e.target.closest('[data-action]');
    if (t && root.contains(t)) handlers[t.dataset.action]?.(t, e);
  });
}
/* Formularios:  <form data-form="nombre"> */
export function forms(root, handlers) {
  on(root, 'submit', (e) => {
    const f = e.target.closest('form[data-form]');
    if (!f) return;
    e.preventDefault();
    handlers[f.dataset.form]?.(f, e);
  });
}
/* Cambios en inputs/selects:  <select data-change="nombre"> */
export function changes(root, handlers) {
  on(root, 'change', (e) => {
    const t = e.target.closest('[data-change]');
    if (t) handlers[t.dataset.change]?.(t, e);
  });
}

let toastTimer;
let toastAudioCtx = null;
const TOAST_SHORT_MS = 2600;
const TOAST_LONG_MS = 4200;
const TOAST_ACTION_MS = 4800;
const TOAST_WIDE_CHARS = 44;

function primeToastAudio() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!toastAudioCtx || toastAudioCtx.state === 'closed') toastAudioCtx = new Ctx();
    if (toastAudioCtx.state === 'suspended') toastAudioCtx.resume().catch(() => {});
    return toastAudioCtx;
  } catch {
    return null;
  }
}

if (typeof document !== 'undefined') {
  document.addEventListener('pointerdown', primeToastAudio, { once: true, passive: true });
}

/* Toque corto y limpio para confirmar acciones (check ascendente en ok; pulso grave en aviso). */
function playToastCue(tone) {
  if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
  try { navigator.vibrate?.(tone === 'ok' ? 12 : 24); } catch { /* sin vibración */ }
  const ctx = primeToastAudio();
  if (!ctx || ctx.state !== 'running') return;
  try {
    const t0 = ctx.currentTime;
    const notes = tone === 'ok'
      ? [[0, 740, 0.055, 0.09], [0.048, 1046.5, 0.095, 0.11]]
      : [[0, 330, 0.075, 0.085]];
    for (const [offset, freq, dur, peak] of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t0 + offset);
      if (tone !== 'ok') osc.frequency.exponentialRampToValueAtTime(260, t0 + offset + dur);
      gain.gain.setValueAtTime(0.0001, t0 + offset);
      gain.gain.exponentialRampToValueAtTime(peak, t0 + offset + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + offset + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0 + offset);
      osc.stop(t0 + offset + dur + 0.01);
    }
  } catch { /* sin audio */ }
}

/** @param {'ok'|'warn'|'danger'} [opts.tone] ok = check verde, warn = aviso acento, danger = alerta roja. */
export function toast(msg, { actionLabel, onAction, ms, tone = 'ok', sound = true } = {}) {
  const el = document.getElementById('toast');
  if (!el) return;
  const text = String(msg ?? '');
  const wide = Boolean(actionLabel) || text.length > TOAST_WIDE_CHARS;
  const duration = ms ?? (actionLabel ? TOAST_ACTION_MS : text.length > TOAST_WIDE_CHARS ? TOAST_LONG_MS : TOAST_SHORT_MS);
  const hide = () => {
    clearTimeout(toastTimer);
    el.hidden = true;
  };

  el.setAttribute('role', tone === 'danger' ? 'alert' : 'status');
  el.className = [
    'toast',
    tone === 'warn' ? 'toast--warn' : tone === 'danger' ? 'toast--danger' : 'toast--ok',
    wide ? 'toast--wide' : '',
  ].filter(Boolean).join(' ');
  el.replaceChildren();

  const iconWrap = document.createElement('span');
  iconWrap.className = 'toast-icon';
  iconWrap.setAttribute('aria-hidden', 'true');
  iconWrap.innerHTML = tone === 'ok' ? icons.check({ size: 14 }) : icons.alert({ size: 14 });
  el.append(iconWrap);

  const span = document.createElement('span');
  span.className = 'toast-msg';
  span.textContent = text;
  el.append(span);

  if (actionLabel) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'toast-action';
    b.textContent = actionLabel;
    b.addEventListener('click', (e) => { e.stopPropagation(); hide(); onAction?.(); });
    el.append(b);
  }

  el.onclick = hide;
  el.hidden = true;
  void el.offsetWidth;
  el.hidden = false;
  if (sound) playToastCue(tone);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hide, duration);
}

/* Sacudida breve (180 ms) + borde de error temporal para señalar validación fallida. */
export function shakeElement(target, { focus = true } = {}) {
  if (!target) return;
  target.classList.remove('is-shaking');
  void target.offsetWidth;
  target.classList.add('is-shaking');
  if (focus && typeof target.focus === 'function') target.focus();
  clearTimeout(target._shakeTimer);
  target._shakeTimer = setTimeout(() => {
    target.classList.remove('is-shaking');
  }, 650);
}
