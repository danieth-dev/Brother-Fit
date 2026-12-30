/* Mini Orbe de Bía (20 px, 30 fps en GPU, pausado en segundo plano y con Reduce Motion).
 * Reemplaza spinners genéricos de IA en el panel de Bía y el escáner de comidas. */

const FRAME_MS = 1000 / 30;
const REDUCED_T = 0.6;

export function biaOrbHtml({ state = 'idle', size = 20, cls = '' } = {}) {
  const extra = cls ? ` ${cls}` : '';
  return `<span class="bia-orb${extra}" data-orb-state="${state}" style="--orb-size:${size}px" aria-hidden="true">
    <svg class="bia-orb-svg" viewBox="0 0 24 24" width="${size}" height="${size}">
      <circle class="bia-orb-track" cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.5" />
      <g class="bia-orb-orbit">
        <circle class="bia-orb-sat" cx="12" cy="3" r="1.8" fill="currentColor" />
        <circle class="bia-orb-sat bia-orb-sat--dim" cx="19.8" cy="16.5" r="1.4" fill="currentColor" />
        <circle class="bia-orb-sat bia-orb-sat--dim" cx="4.2" cy="16.5" r="1.4" fill="currentColor" />
      </g>
      <circle class="bia-orb-core" cx="12" cy="12" r="3.2" fill="currentColor" />
    </svg>
  </span>`;
}

function paintOrbFrame(el, t) {
  const state = el.dataset.orbState || 'idle';
  const orbit = el.querySelector('.bia-orb-orbit');
  const core = el.querySelector('.bia-orb-core');
  if (!orbit || !core) return;

  if (state === 'idle') {
    orbit.style.transform = 'rotate(0deg) scale(0.92)';
    orbit.style.opacity = '0.35';
    core.style.transform = 'scale(0.92)';
    return;
  }

  if (state === 'listening') {
    const pulse = 0.94 + Math.sin(t * 3.4) * 0.1;
    orbit.style.transform = `rotate(${(t * 28) % 360}deg) scale(${pulse.toFixed(3)})`;
    orbit.style.opacity = '0.78';
    core.style.transform = `scale(${(0.96 + Math.sin(t * 3.4) * 0.14).toFixed(3)})`;
    return;
  }

  if (state === 'speaking') {
    const wave = 1 + Math.sin(t * 7.5) * 0.16;
    orbit.style.transform = `rotate(${(t * 95) % 360}deg) scale(${(0.98 + Math.cos(t * 5) * 0.08).toFixed(3)})`;
    orbit.style.opacity = '0.95';
    core.style.transform = `scale(${wave.toFixed(3)})`;
    return;
  }

  // thinking
  orbit.style.transform = `rotate(${(t * 170) % 360}deg) scale(1)`;
  orbit.style.opacity = '0.95';
  core.style.transform = `scale(${(0.86 + Math.sin(t * 5.2) * 0.18).toFixed(3)})`;
}

/** Inicia el ciclo a 30 fps sobre un `.bia-orb` montado y devuelve una función de limpieza. */
export function mountBiaOrb(el) {
  if (!el) return () => {};
  const reduced = typeof window !== 'undefined'
    && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  if (reduced) {
    paintOrbFrame(el, REDUCED_T);
    return () => {};
  }

  let raf = 0;
  let lastPaint = 0;
  const start = performance.now();

  const tick = (now) => {
    if (!el.isConnected) { raf = 0; return; }
    if (document.hidden) { raf = 0; return; }
    if (now - lastPaint >= FRAME_MS) {
      lastPaint = now;
      paintOrbFrame(el, (now - start) / 1000);
    }
    raf = requestAnimationFrame(tick);
  };

  const onVis = () => {
    if (!el.isConnected) {
      document.removeEventListener('visibilitychange', onVis);
      return;
    }
    if (document.hidden) {
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
    } else if (!raf) {
      raf = requestAnimationFrame(tick);
    }
  };

  document.addEventListener('visibilitychange', onVis);
  if (!document.hidden) raf = requestAnimationFrame(tick);

  return () => {
    if (raf) cancelAnimationFrame(raf);
    document.removeEventListener('visibilitychange', onVis);
  };
}

/** Actualiza el estado visual de un orbe sin desmontarlo. */
export function setBiaOrbState(el, state) {
  if (!el) return;
  el.dataset.orbState = state;
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    paintOrbFrame(el, REDUCED_T);
  }
}

export function mountAllBiaOrbs(root = document) {
  const cleanups = [...root.querySelectorAll('.bia-orb')].map((el) => mountBiaOrb(el));
  return () => cleanups.forEach((fn) => fn());
}
