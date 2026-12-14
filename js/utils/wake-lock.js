/* Mantiene la pantalla encendida mientras hay un entreno abierto (Screen Wake Lock API).
 * Mejora progresiva: si el navegador no la soporta o el teléfono ahorra batería, no falla. */
import { state } from '../store.js';

let sentinel = null;
let wanted = false;
let visibilityBound = false;

export function wakeLockSupported() {
  return typeof navigator !== 'undefined' && Boolean(navigator.wakeLock?.request);
}

async function acquire() {
  if (!wanted || state.settings.pantallaEncendida === false || !wakeLockSupported()) return;
  if (document.visibilityState !== 'visible' || sentinel) return;
  try {
    const lock = await navigator.wakeLock.request('screen');
    if (!wanted || state.settings.pantallaEncendida === false) {
      lock.release().catch(() => {});
      return;
    }
    sentinel = lock;
    lock.addEventListener('release', () => {
      if (sentinel === lock) sentinel = null;
    }, { once: true });
  } catch {
    // El sistema puede rechazar Wake Lock (batería baja, pestaña en segundo plano, permisos).
  }
}

async function release() {
  const current = sentinel;
  sentinel = null;
  if (!current) return;
  try {
    await current.release();
  } catch {
    // Ya liberado por el sistema.
  }
}

function bindVisibility() {
  if (visibilityBound || typeof document === 'undefined') return;
  visibilityBound = true;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') acquire();
  });
}

export async function syncWakeLock(active) {
  wanted = Boolean(active);
  bindVisibility();
  if (wanted && state.settings.pantallaEncendida !== false) {
    await acquire();
  } else {
    await release();
  }
}
