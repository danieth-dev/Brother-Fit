/* Dictado puntual de ejercicio desde la pantalla Entreno.
 * Resuelve la frase con voice-exercise.js: aplica directo si hay ganador único
 * (con botón «Cambiar» para rectificar en 1 toque), o abre el selector filtrado si hay duda. */
import { resolveSpokenExercise } from '../../services/voice-exercise.js';
import { listenForExercise, isVoiceInputActive, cancelVoiceInput } from '../../utils/voice-input.js';
import { openPicker } from '../../utils/picker.js';
import { toast } from '../../utils/dom.js';

function setListeningUi(el, listening, text = 'Escuchando ejercicio…') {
  const btn = el.querySelector('[data-action="voice-pick"]');
  const bar = el.querySelector('#voice-pick-bar');
  const label = el.querySelector('#voice-pick-text');
  if (btn) {
    btn.classList.toggle('is-listening', listening);
    btn.setAttribute('aria-pressed', String(listening));
    btn.setAttribute('aria-label', listening ? 'Cancelar dictado de ejercicio' : 'Elegir ejercicio por voz');
  }
  if (bar) bar.hidden = !listening;
  if (label && listening) label.textContent = text;
}

function openRectifyPicker(el, match, { hint, showCandidates }) {
  const select = el.querySelector('select[name="exerciseId"]');
  const trigger = el.querySelector('.picker-trigger');
  if (!select) return;
  const candidateIds = showCandidates && match.candidates.length
    ? match.candidates.map((c) => String(c.id))
    : null;
  openPicker(select, 'Elegir ejercicio', trigger, {
    initialQuery: candidateIds ? '' : match.spoken,
    voiceMatch: {
      spoken: match.spoken,
      candidateIds,
      hint,
    },
  });
}

export async function triggerVoiceExercisePick(el, d, onSelectExercise) {
  if (isVoiceInputActive()) {
    cancelVoiceInput();
    return;
  }

  setListeningUi(el, true, 'Escuchando ejercicio…');
  const session = listenForExercise({
    onReady: () => {
      if (el.isConnected) setListeningUi(el, true, 'Di el ejercicio…');
    },
    onPartial: (partial) => {
      if (el.isConnected) setListeningUi(el, true, `«${partial}»`);
    },
  });

  let res;
  try {
    res = await session.promise;
  } catch (err) {
    if (el.isConnected) setListeningUi(el, false);
    toast(err?.message || 'No se pudo escuchar el ejercicio.', { tone: 'warn' });
    return;
  }

  if (el.isConnected) setListeningUi(el, false);
  if (!el.isConnected || res.cancelled) return;

  if (!res.results.length || res.noSpeech) {
    toast('No se escuchó nada. Toca el micrófono e intenta de nuevo.', { tone: 'warn' });
    return;
  }

  const match = resolveSpokenExercise(res.results, d.exs, {
    routineIds: d.w.routineExercises || [],
    recentIds: d.groups.map((g) => g.exercise.id),
  });

  if (match.status === 'match') {
    await onSelectExercise(match.exercise.id);
    toast(match.exercise.nombre, {
      tone: 'ok',
      actionLabel: 'Cambiar',
      onAction: () => openRectifyPicker(el, match, {
        hint: '¿No era este? Elige otro o repite el dictado',
        showCandidates: match.candidates.length > 1,
      }),
    });
    return;
  }

  if (match.status === 'ambiguous') {
    openRectifyPicker(el, match, {
      hint: 'Elige uno o toca el micrófono para repetir',
      showCandidates: true,
    });
    return;
  }

  openRectifyPicker(el, match, {
    hint: 'No coincide con la lista. Repite o créalo abajo',
    showCandidates: false,
  });
}
