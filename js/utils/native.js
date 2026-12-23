/* Puente nativo opcional para Capacitor (Android).
 * En el navegador web no hace nada y deja el comportamiento PWA intacto.
 * En Android nativo activa:
 * 1. Notificaciones locales reales de descanso (avisan con pantalla bloqueada).
 * 2. Notificaciones locales reales de agua tras la creatina.
 * 3. Botón/gesto «Atrás» cerrando hojas abiertas antes de navegar o minimizar. */
import { state } from '../store.js';
import { loadActiveRest } from '../services/workouts.js';
import { scheduleAfterCreatine } from '../services/water-reminders.js';
import { EVENTS, on } from './events.js';
import { now } from './clock.js';
import { go } from './dom.js';

const WATER_CHANNEL_ID = 'bia-water';
const LEGACY_REST_CHANNEL_ID = 'bia-rest';
const REST_NOTIF_ID = 1001;
const WATER_NOTIF_IDS = [2001, 2002, 2003, 2004];

let initialized = false;
let channelsReady = false;

export function isNativeApp() {
  return Boolean(typeof window !== 'undefined' && window.Capacitor?.isNativePlatform?.());
}

function getPlugin(name) {
  return isNativeApp() ? window.Capacitor?.Plugins?.[name] || null : null;
}

function mapPermState(display) {
  if (display === 'granted') return 'granted';
  if (display === 'denied') return 'denied';
  return 'default';
}

export async function getNativeNotifyPermission() {
  const ln = getPlugin('LocalNotifications');
  if (!ln) return 'unsupported';
  try {
    const res = await ln.checkPermissions();
    return mapPermState(res?.display);
  } catch {
    return 'unsupported';
  }
}

export async function requestNativeNotifyPermission() {
  const ln = getPlugin('LocalNotifications');
  if (!ln) return 'unsupported';
  try {
    const cur = await ln.checkPermissions();
    if (cur?.display === 'granted') return 'granted';
    const res = await ln.requestPermissions();
    return mapPermState(res?.display);
  } catch {
    return 'denied';
  }
}

/* Programa los recordatorios de agua tras la creatina usando el canal nativo en Android o Web en navegador. */
export async function scheduleWaterForToday(fecha) {
  if (!isNativeApp()) return scheduleAfterCreatine(fecha);
  const perm = await requestNativeNotifyPermission();
  if (perm !== 'granted') return { ok: false, reason: perm };
  return scheduleAfterCreatine(fecha, { native: true });
}

async function ensureChannels(ln) {
  if (channelsReady || !ln?.createChannel) return;
  channelsReady = true;
  try {
    await ln.deleteChannel?.({ id: LEGACY_REST_CHANNEL_ID });
  } catch { /* ok */ }
  try {
    await ln.createChannel({
      id: WATER_CHANNEL_ID,
      name: 'Recordatorio de agua',
      description: 'Avisos suaves de hidratación tras registrar creatina',
      importance: 3,
      visibility: 1,
      vibration: true,
    });
  } catch { /* sin canales en plataformas que no los usan */ }
}

async function cancelIds(ln, ids) {
  const notifications = ids.map((id) => ({ id }));
  try { await ln.cancel({ notifications }); } catch { /* ok */ }
  try { await ln.removeDeliveredNotifications?.({ notifications }); } catch { /* ok */ }
}

async function syncNativeRest(restEnd, { expired = false } = {}) {
  const restAlarm = getPlugin('RestAlarm');
  const ln = getPlugin('LocalNotifications');
  if (!restAlarm && !ln) return;
  /* Si el descanso venció de forma natural, no borramos la notificación recién entregada. */
  if (expired && !(restEnd > now())) return;

  if (restAlarm) {
    try { await restAlarm.cancel({ clearDelivered: true }); } catch { /* ok */ }
    if (ln) await cancelIds(ln, [REST_NOTIF_ID]);
    if (!(restEnd > now())) return;

    const perm = await requestNativeNotifyPermission();
    if (perm !== 'granted') return;
    if (ln) await ensureChannels(ln);

    const exName = state.activeExercise?.nombre || '';
    const body = exName
      ? `Siguiente serie de ${exName}`
      : 'Toca tu siguiente serie en Bía';

    try {
      await restAlarm.schedule({ at: Math.round(restEnd), body });
    } catch { /* ok */ }
    return;
  }

  await cancelIds(ln, [REST_NOTIF_ID]);
  if (!(restEnd > now())) return;

  const perm = await requestNativeNotifyPermission();
  if (perm !== 'granted') return;
  await ensureChannels(ln);

  const exName = state.activeExercise?.nombre || '';
  const body = exName
    ? `Siguiente serie de ${exName}`
    : 'Toca tu siguiente serie en Bía';

  try {
    await ln.schedule({
      notifications: [{
        id: REST_NOTIF_ID,
        title: 'Descanso terminado',
        body,
        channelId: WATER_CHANNEL_ID,
        schedule: { at: new Date(restEnd), allowWhileIdle: true },
        extra: { route: '/workout' },
      }],
    });
  } catch { /* ok */ }
}

async function syncNativeWater(items) {
  const ln = getPlugin('LocalNotifications');
  if (!ln) return;
  await cancelIds(ln, WATER_NOTIF_IDS);
  const pending = (items || []).filter((it) => !it.done && it.at > now());
  if (!pending.length) return;

  const perm = await getNativeNotifyPermission();
  if (perm !== 'granted') return;
  await ensureChannels(ln);

  try {
    await ln.schedule({
      notifications: pending.map((it) => ({
        id: 2000 + Number(it.id || 1),
        title: 'Bía · Hidratación',
        body: it.body,
        channelId: WATER_CHANNEL_ID,
        schedule: { at: new Date(it.at), allowWhileIdle: true },
        extra: { route: '/' },
      })),
    });
  } catch { /* ok */ }
}

function closeTopOverlay() {
  const mealSheet = document.querySelector('.meal-sheet-backdrop');
  if (mealSheet) {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    return true;
  }
  const openSheets = [...document.querySelectorAll('.picker-sheet.open, .agent-sheet.open')];
  const top = openSheets.at(-1);
  if (top) {
    top.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    return true;
  }
  return false;
}

function bindAndroidBackButton() {
  const appPlugin = getPlugin('App');
  if (!appPlugin?.addListener) return;
  appPlugin.addListener('backButton', ({ canGoBack }) => {
    if (closeTopOverlay()) return;
    const hash = location.hash.replace(/^#\/?/, '');
    if (hash) {
      if (canGoBack) window.history.back();
      else go('/');
      return;
    }
    if (appPlugin.minimizeApp) appPlugin.minimizeApp();
    else appPlugin.exitApp?.();
  });
}

function bindNotificationTap() {
  const ln = getPlugin('LocalNotifications');
  if (!ln?.addListener) return;
  ln.addListener('localNotificationActionPerformed', (ev) => {
    const route = ev?.notification?.extra?.route;
    if (route) go(route);
  });
}

export async function initNativeBridge() {
  if (initialized || !isNativeApp()) return;
  initialized = true;

  on(EVENTS.REST_CHANGED, (detail) => {
    syncNativeRest(detail?.restEnd || 0, { expired: Boolean(detail?.expired) });
  });
  on(EVENTS.WATER_CHANGED, (detail) => {
    syncNativeWater(detail?.items || []);
  });

  bindAndroidBackButton();
  bindNotificationTap();

  const active = await loadActiveRest().catch(() => null);
  if (active?.restEnd > now()) syncNativeRest(active.restEnd);
}
