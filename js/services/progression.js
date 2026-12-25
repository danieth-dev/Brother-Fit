/* Señal de progresión para Entreno (función pura, sin DOM ni base).
 * Solo sugiere subir carga o repeticiones cuando la última sesión dejó margen claro en todas
 * las series de trabajo (RIR ≥ 2), evitando empujar al atleta si estuvo cerca del fallo. */

export const MIN_WORK_SETS = 2;
export const EASY_RIR = 2;

const WEIGHT_STEP_LABEL = { kg: '2,5 kg', lb: '5 lb' };
const TIMED_RIR_STEP_S = 5;

export function rirOfSet(s) {
  if (!s) return null;
  if (Number.isInteger(s.rpe) && s.rpe >= 6 && s.rpe <= 10) return 10 - s.rpe;
  if (Number.isInteger(s.rir) && s.rir >= 0) return s.rir;
  return null;
}

function workingRirs(sets) {
  const work = (sets || []).filter((s) => s.tipo !== 'calentamiento');
  if (work.length < MIN_WORK_SETS) return null;
  const rirs = work.map(rirOfSet);
  if (rirs.some((r) => r == null)) return null;
  return { work, minRir: Math.min(...rirs) };
}

/**
 * Devuelve una frase breve si todas las series de trabajo de la última sesión tuvieron margen
 * suficiente (RIR ≥ 2) para progresar hoy, o null si conviene mantener la carga.
 */
export function progressionCue(prevSets, { unidad = 'kg', corporal = false, timed = false } = {}) {
  const res = workingRirs(prevSets);
  if (!res || res.minRir < EASY_RIR) return null;

  const { work, minRir } = res;
  const step = WEIGHT_STEP_LABEL[unidad] || WEIGHT_STEP_LABEL.kg;
  const maxPeso = Math.max(...work.map((s) => s.peso || 0));

  if (timed) {
    const secs = minRir * TIMED_RIR_STEP_S;
    return maxPeso > 0
      ? `Última vez con margen (≥ ${secs} s de reserva): hoy puedes sumar +5–10 s o subir +${step} de peso añadido.`
      : `Última vez con margen (≥ ${secs} s de reserva): hoy puedes sumar +5–10 s por serie.`;
  }

  if (corporal) {
    return maxPeso > 0
      ? `Última vez con margen (RIR ≥ ${minRir} en todas): hoy puedes subir +${step} de peso añadido o +1–2 reps.`
      : `Última vez con margen (RIR ≥ ${minRir} en todas): hoy puedes sumar +1–2 reps o añadir peso.`;
  }

  if (maxPeso > 0) {
    return `Última vez con margen (RIR ≥ ${minRir} en todas): hoy puedes subir +${step} o +1–2 reps.`;
  }
  return `Última vez con margen (RIR ≥ ${minRir} en todas): hoy puedes sumar +1–2 reps.`;
}
