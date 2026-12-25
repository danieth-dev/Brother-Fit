/* Dictado puntual de ejercicios dentro de la hoja del selector (picker.js).
 * Muestra la franja «Escuché: …», filtra por candidatos cuando hay duda y permite
 * rectificar o repetir el dictado en un toque. Trabaja sobre el estado `ui` de picker.js. */
import { esc, toast } from './dom.js';
import { resolveSpokenExercise } from '../services/voice-exercise.js';
import { listenForExercise, isVoiceInputActive, cancelVoiceInput } from './voice-input.js';
import { applyFind } from './picker-find.js';

export function clearVoiceFilter(ui) {
  ui.voiceOrder = null;
  if (ui.voiceBannerEl) ui.voiceBannerEl.hidden = true;
  if (ui.voiceAllBtn) ui.voiceAllBtn.hidden = true;
}

export function setPickerMicListening(ui, on) {
  if (!ui.searchMicBtn) return;
  ui.searchMicBtn.classList.toggle('is-listening', on);
  ui.searchMicBtn.setAttribute('aria-pressed', String(on));
  ui.searchMicBtn.setAttribute('aria-label', on ? 'Cancelar dictado' : 'Dictar ejercicio');
}

function setVoiceBanner(ui, { heard = '', hint = '', showAll = false, listening = false } = {}) {
  if (!ui.voiceBannerEl) return;
  ui.voiceBannerEl.hidden = !heard && !hint;
  ui.voiceBannerEl.classList.toggle('is-listening', listening);
  ui.voiceHeardEl.innerHTML = heard;
  ui.voiceHintEl.textContent = hint;
  ui.voiceHintEl.hidden = !hint;
  ui.voiceAllBtn.hidden = !showAll;
}

export function applyVoiceMatch(ui, voiceMatch) {
  if (!voiceMatch) {
    clearVoiceFilter(ui);
    return;
  }
  const ids = Array.isArray(voiceMatch.candidateIds) && voiceMatch.candidateIds.length
    ? voiceMatch.candidateIds.map(String)
    : null;
  ui.voiceOrder = ids ? new Map(ids.map((id, i) => [id, i])) : null;
  setVoiceBanner(ui, {
    heard: voiceMatch.spoken ? `Escuché: «<strong>${esc(voiceMatch.spoken)}</strong>»` : '',
    hint: voiceMatch.hint || '',
    showAll: Boolean(ui.voiceOrder),
  });
}

export function bindPickerVoice(ui, { choose, openPicker }) {
  ui.searchMicBtn.addEventListener('click', () => runPickerVoice(ui, { choose, openPicker }));
  ui.voiceAllBtn.addEventListener('click', () => {
    clearVoiceFilter(ui);
    applyFind(ui);
    ui.list.scrollTop = 0;
  });
}

async function runPickerVoice(ui, { choose, openPicker }) {
  if (!ui.openSelect) return;
  if (isVoiceInputActive()) {
    cancelVoiceInput();
    return;
  }
  const select = ui.openSelect;
  setPickerMicListening(ui, true);
  setVoiceBanner(ui, { heard: 'Escuchando ejercicio…', hint: 'Di el nombre del ejercicio', listening: true });

  const session = listenForExercise({
    onReady: () => {
      if (ui.openSelect === select) {
        setVoiceBanner(ui, { heard: 'Di el ejercicio…', hint: '', listening: true });
      }
    },
    onPartial: (text) => {
      if (ui.openSelect === select) {
        setVoiceBanner(ui, { heard: `«<strong>${esc(text)}</strong>»`, hint: '', listening: true });
      }
    },
  });

  let res;
  try {
    res = await session.promise;
  } catch (err) {
    setPickerMicListening(ui, false);
    clearVoiceFilter(ui);
    toast(err?.message || 'No se pudo escuchar el ejercicio.', { tone: 'warn' });
    return;
  }

  setPickerMicListening(ui, false);
  if (ui.openSelect !== select || res.cancelled) {
    clearVoiceFilter(ui);
    return;
  }
  if (!res.results.length || res.noSpeech) {
    setVoiceBanner(ui, { heard: 'No se escuchó nada', hint: 'Toca el micrófono e intenta de nuevo' });
    return;
  }

  const exercises = [...select.options].map((opt) => ({
    id: opt.value,
    nombre: opt.textContent.trim(),
    grupo: opt.dataset.grupo || '',
  }));
  const match = resolveSpokenExercise(res.results, exercises);

  if (match.status === 'match') {
    const label = ui.titleEl.textContent;
    const trigger = ui.lastTrigger;
    const onPick = ui.onPick;
    choose(select, String(match.exercise.id));
    toast(match.exercise.nombre, {
      tone: 'ok',
      actionLabel: 'Cambiar',
      onAction: () => openPicker(select, label, trigger, {
        onPick,
        initialQuery: match.candidates.length > 1 ? '' : match.spoken,
        voiceMatch: {
          spoken: match.spoken,
          candidateIds: match.candidates.length > 1 ? match.candidates.map((c) => String(c.id)) : null,
          hint: '¿No era este? Elige otro o repite el dictado',
        },
      }),
    });
    return;
  }

  ui.findGrupo = '';
  for (const chip of ui.groupsEl.children) {
    chip.setAttribute('aria-pressed', String(chip.dataset.grupo === ''));
  }

  if (match.status === 'ambiguous') {
    ui.searchEl.value = '';
    ui.findQuery = '';
    ui.searchClearBtn.hidden = true;
    applyVoiceMatch(ui, {
      spoken: match.spoken,
      candidateIds: match.candidates.map((c) => String(c.id)),
      hint: 'Elige uno o toca el micrófono para repetir',
    });
    applyFind(ui);
    ui.list.scrollTop = 0;
    return;
  }

  ui.searchEl.value = match.spoken;
  ui.findQuery = match.spoken;
  ui.searchClearBtn.hidden = !match.spoken;
  applyVoiceMatch(ui, {
    spoken: match.spoken,
    candidateIds: null,
    hint: 'No coincide con la lista. Repite o créalo abajo',
  });
  applyFind(ui);
  ui.list.scrollTop = 0;
}
