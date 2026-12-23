/* Confirmaciones de cierre/descarte y aviso final a Bía al terminar un entreno. */
import { finishWorkoutSummary } from '../../services/workouts.js';
import { saveMemory } from '../../services/bia/memory.js';
import { creatineSummary } from '../../services/creatine.js';
import { getActiveAgent } from '../../voice/fit-agent.js';
import { isModuleOn, weightUnit } from '../../store.js';
import { esc } from '../../utils/dom.js';
import { formatDuration } from '../../utils/dates.js';
import { now } from '../../utils/clock.js';
import { askConfirm } from '../../utils/confirm-sheet.js';
import { fmtVolume } from '../../utils/units.js';

export async function confirmFinish(w) {
  const pre = await finishWorkoutSummary(w.id);
  const u = weightUnit();
  return askConfirm({
    title: '¿Terminar el entreno?',
    body: 'Se guardará en tu historial y verás el progreso.',
    stats: [
      { value: String(pre.totalSets), label: pre.totalSets === 1 ? 'serie' : 'series' },
      { value: formatDuration(now() - w.startedAt), label: 'duración', mono: true },
      { value: fmtVolume(pre.volumenTotal, u) || '0', label: `${u} movidos` },
    ],
    confirmLabel: 'Terminar y guardar',
    cancelLabel: 'Seguir entrenando',
    danger: false,
    stacked: true,
  });
}

/* Bía recuerda la sesión y, si falta, recuerda la creatina al despedirse. */
export async function tellBiaWorkoutDone(w) {
  const summary = await finishWorkoutSummary(w.id);
  if (summary.totalSets <= 0) return;
  const u = weightUnit();
  const vol = fmtVolume(summary.volumenTotal, u);
  const fecha = new Date(now()).toLocaleDateString('es');
  await saveMemory(`Sesión completada el ${fecha}: ${summary.detalles}. Volumen total: ${vol} ${u} en ${summary.totalSets} series.`);
  if (isModuleOn('modBia')) {
    let cierre = `La sesión de entrenamiento ha finalizado. Resumen: ${summary.totalSets} series, volumen total ${vol} ${u}.`;
    if (isModuleOn('modCreatina') && !(await creatineSummary()).tomadaHoy) {
      cierre += ' Creatina de hoy: no tomada. Al despedirte, dilo en una sola frase y no lo repitas.';
    }
    getActiveAgent()?.sendContext(cierre);
  }
}

export function confirmDiscard(w, groups) {
  const n = groups.reduce((sum, g) => sum + g.sets.length, 0);
  const dur = esc(formatDuration(now() - w.startedAt));
  return askConfirm({
    title: '¿Descartar este entreno?',
    bodyHtml: n
      ? `Se ${n === 1 ? 'perderá la' : 'perderán las'} <strong>${n} ${n === 1 ? 'serie guardada' : 'series guardadas'}</strong> (${dur}). Esta acción no se puede deshacer.`
      : `Se borrará este entreno sin series (${dur}). Esta acción no se puede deshacer.`,
    confirmLabel: 'Descartar entreno',
    cancelLabel: 'Cancelar',
    variant: 'alert',
    icon: 'trash',
    stacked: true,
    safeFirst: true,
  });
}
