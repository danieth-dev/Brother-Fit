/* Fechas como texto local 'YYYY-MM-DD' (ordenables y sin problemas de zona horaria). */
const pad = (n) => String(n).padStart(2, '0');

export const toISO = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayISO = () => toISO(new Date());
export const nowHM = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };

/** Convierte «HH:MM» (24 h) a «3:41 p. m.» (12 h). */
export function formatTime12(hm) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hm || '').trim());
  if (!m) return hm ? String(hm) : '';
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return String(hm);
  const period = h >= 12 ? 'p. m.' : 'a. m.';
  const h12 = h % 12 || 12;
  return `${h12}:${pad(min)} ${period}`;
}

export const parseISO = (iso) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (iso, n) => { const d = parseISO(iso); d.setDate(d.getDate() + n); return toISO(d); };

/* Lunes de la semana de `iso`. */
export const startOfWeekISO = (iso = todayISO()) => {
  const d = parseISO(iso);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return toISO(d);
};

const fLong = new Intl.DateTimeFormat('es', { weekday: 'long', day: 'numeric', month: 'long' });
const fMedium = new Intl.DateTimeFormat('es', { weekday: 'long', day: 'numeric', month: 'short' });
const fShort = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short' });
const fDay = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', year: 'numeric' });
const fMonth = new Intl.DateTimeFormat('es', { month: 'long', year: 'numeric' });

export const formatLong = (iso) => fLong.format(parseISO(iso));
export const formatMedium = (iso) => {
  const str = fMedium.format(parseISO(iso)).replace(/\./g, '');
  return str.replace(/(^\w{1})|(\s+\w{1})/g, (l) => l.toUpperCase());
};
export const formatShort = (iso) => fShort.format(parseISO(iso));
export const formatDay = (iso) => fDay.format(parseISO(iso));

const DIAS_CORTOS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const MESES_CORTOS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
/** «Jue 29 Oct». Fijo en español, sin depender del idioma del teléfono. */
export function formatWeekdayShort(iso) {
  if (!iso) return '';
  const d = parseISO(iso);
  return `${DIAS_CORTOS[d.getDay()]} ${d.getDate()} ${MESES_CORTOS[d.getMonth()]}`;
}
export const formatMonth = (y, m) => fMonth.format(new Date(y, m, 1));

export function formatDuration(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return h ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
}

/** Cuenta atrás de un descanso: «1:28», «0:05». */
export function formatCountdown(secs) {
  const s = Math.max(0, Math.ceil(secs));
  return `${Math.floor(s / 60)}:${pad(s % 60)}`;
}

export function formatRelativeDays(iso) {
  if (!iso) return '';
  const now = parseISO(todayISO());
  const target = parseISO(iso);
  const diffMs = now.getTime() - target.getTime();
  const diffDays = Math.round(diffMs / (24 * 60 * 60 * 1000));
  if (diffDays === 0) return 'hoy';
  if (diffDays === 1) return 'ayer';
  if (diffDays > 1) return `hace ${diffDays} días`;
  return `en ${Math.abs(diffDays)} días`;
}
