/* Dictado puntual (one-shot) de una sola frase para elegir ejercicios por voz.
 * En Android Capacitor usa OneShotSpeechPlugin (SpeechRecognizer nativo con hasta 5 hipótesis);
 * en navegador PWA usa Web Speech API (SpeechRecognition). Si Bía tiene el micrófono abierto,
 * lo pausa durante esos 2 segundos y lo reanuda al terminar. */
import { getActiveAgent } from '../voice/fit-agent.js';

const WEB_TIMEOUT_MS = 8000;

const nativePlugin = () => window.Capacitor?.Plugins?.OneShotSpeech || null;
const webSpeechClass = () => window.SpeechRecognition || window.webkitSpeechRecognition || null;

let activeSession = null;

export function voiceInputSupported() {
  return Boolean(nativePlugin() || webSpeechClass());
}

export function isVoiceInputActive() {
  return Boolean(activeSession);
}

export function cancelVoiceInput() {
  activeSession?.cancel?.();
}

/**
 * Inicia un dictado puntual de 1 frase.
 * Devuelve { promise, cancel }.
 * promise resuelve a { results: string[], cancelled: boolean, noSpeech?: boolean }.
 */
export function listenForExercise({ onPartial, onReady } = {}) {
  cancelVoiceInput();

  const agent = getActiveAgent();
  const resumeBiaMic = Boolean(agent?.isLiveMode && !agent?.isMuted);
  if (resumeBiaMic) agent.muteMic();

  const cleanupBia = () => {
    if (resumeBiaMic && getActiveAgent() === agent && agent.isLiveMode) {
      agent.unmuteMic();
    }
  };

  const native = nativePlugin();
  const session = native
    ? startNative(native, { onPartial, onReady })
    : startWeb({ onPartial, onReady });

  const wrapped = {
    cancel: () => session.cancel(),
    promise: session.promise.finally(() => {
      if (activeSession === wrapped) activeSession = null;
      cleanupBia();
    }),
  };
  activeSession = wrapped;
  return wrapped;
}

function startNative(plugin, { onPartial, onReady }) {
  let cancelled = false;
  let partialHandle = null;
  let readyHandle = null;

  const removeListeners = () => {
    partialHandle?.remove?.().catch?.(() => {});
    readyHandle?.remove?.().catch?.(() => {});
    partialHandle = null;
    readyHandle = null;
  };

  const cancel = () => {
    if (cancelled) return;
    cancelled = true;
    removeListeners();
    plugin.cancel?.().catch?.(() => {});
  };

  const promise = (async () => {
    try {
      if (plugin.addListener) {
        partialHandle = await plugin.addListener('speechPartial', (d) => {
          if (!cancelled && d?.text) onPartial?.(String(d.text));
        });
        readyHandle = await plugin.addListener('speechReady', () => {
          if (!cancelled) onReady?.();
        });
      }
      const res = await plugin.listenOnce({ lang: 'es' });
      const results = Array.isArray(res?.results) ? res.results.filter(Boolean) : [];
      return {
        results,
        cancelled: Boolean(cancelled || res?.cancelled),
        noSpeech: Boolean(res?.noSpeech),
      };
    } catch (err) {
      if (cancelled) return { results: [], cancelled: true };
      throw new Error(err?.message || 'No se pudo escuchar el ejercicio.');
    } finally {
      removeListeners();
    }
  })();

  return { promise, cancel };
}

function startWeb({ onPartial, onReady }) {
  const SpeechRec = webSpeechClass();
  if (!SpeechRec) {
    return {
      cancel: () => {},
      promise: Promise.reject(new Error('Este navegador no admite dictado por voz. Elígelo de la lista.')),
    };
  }

  let rec = null;
  let cancelled = false;
  let settled = false;
  let timer = null;

  const clearTimer = () => {
    if (!timer) return;
    clearTimeout(timer);
    timer = null;
  };

  let resolveFn;
  let rejectFn;
  const promise = new Promise((resolve, reject) => {
    resolveFn = resolve;
    rejectFn = reject;
  });

  const finish = (payload) => {
    if (settled) return;
    settled = true;
    clearTimer();
    resolveFn(payload);
  };

  const fail = (message) => {
    if (settled) return;
    settled = true;
    clearTimer();
    rejectFn(new Error(message));
  };

  const cancel = () => {
    if (cancelled) return;
    cancelled = true;
    clearTimer();
    if (rec) {
      rec.onstart = rec.onresult = rec.onerror = rec.onend = null;
      try { rec.abort(); } catch {}
      rec = null;
    }
    finish({ results: [], cancelled: true });
  };

  rec = new SpeechRec();
  rec.lang = 'es-ES';
  rec.continuous = false;
  rec.interimResults = true;
  rec.maxAlternatives = 5;

  let collected = [];
  let lastError = '';

  rec.onstart = () => {
    if (!cancelled) onReady?.();
  };

  rec.onresult = (e) => {
    if (cancelled) return;
    let interim = '';
    const finals = [];
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const res = e.results[i];
      if (res.isFinal) {
        for (let alt = 0; alt < res.length; alt++) {
          const t = String(res[alt]?.transcript || '').trim();
          if (t) finals.push(t);
        }
      } else {
        interim += res[0]?.transcript || '';
      }
    }
    if (finals.length) collected = finals;
    const shown = (interim || finals[0] || '').trim();
    if (shown) onPartial?.(shown);
  };

  rec.onerror = (e) => {
    lastError = e?.error || '';
  };

  rec.onend = () => {
    rec = null;
    if (cancelled) {
      finish({ results: [], cancelled: true });
      return;
    }
    if (collected.length) {
      finish({ results: collected, cancelled: false });
      return;
    }
    if (!lastError || lastError === 'no-speech') {
      finish({ results: [], cancelled: false, noSpeech: true });
      return;
    }
    if (lastError === 'not-allowed' || lastError === 'service-not-allowed') {
      fail('Permite el micrófono para dictar ejercicios.');
      return;
    }
    if (lastError === 'network') {
      fail('Sin conexión para reconocer la voz. Elígelo de la lista.');
      return;
    }
    fail('No se pudo escuchar el ejercicio. Intenta de nuevo.');
  };

  timer = setTimeout(() => {
    if (rec && !settled) {
      try { rec.stop(); } catch { cancel(); }
    }
  }, WEB_TIMEOUT_MS);

  try {
    rec.start();
  } catch {
    fail('No se pudo abrir el micrófono.');
  }

  return { promise, cancel };
}
