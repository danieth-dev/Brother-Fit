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
const TOAST_SHORT_MS = 2600;
const TOAST_LONG_MS = 4200;
const TOAST_ACTION_MS = 4800;
const TOAST_WIDE_CHARS = 44;

/** @param {'ok'|'warn'|'danger'} [opts.tone] ok = check verde, warn = aviso acento, danger = alerta roja. */
export function toast(msg, { actionLabel, onAction, ms, tone = 'ok' } = {}) {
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
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hide, duration);
}
