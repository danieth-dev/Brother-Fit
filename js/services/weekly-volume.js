/* Volumen efectivo semanal por grupo muscular (Hard Sets, RIR 0–3) y adherencia semanal.
 * Lógica pura en weeklyVolumeFrom() para pruebas con Node; loadWeeklyVolume() lee IndexedDB.
 * Separa series directas (grupo principal del ejercicio) e indirectas (×0,5 para sinergistas
 * definidos en anatomy.js, sin duplicar el grupo principal), conservando el desglose exacto
 * de músculos anatómicos y ejercicios de cada grupo. */
import { db } from '../db.js';
import { todayISO, startOfWeekISO, addDays, parseISO } from '../utils/dates.js';
import { muscleAnatomy } from './anatomy.js';
import { muscleName, rpeEnRango } from './workouts.js';

export const EFFECTIVE_MIN_RPE = 7;
export const INDIRECT_WEIGHT = 0.5;
export const WEEKLY_WEEKS = 6;
export const REF_MIN_SETS = 10;
export const REF_MAX_SETS = 20;

const GROUP_ORDER = ['Pecho', 'Espalda', 'Piernas', 'Hombros', 'Bíceps', 'Tríceps', 'Core'];

/* Mapea un músculo anatómico de anatomy.js (secundarios) al grupo amplio para crédito indirecto.
 * Excluye estabilizadores marcados o puros (serrato, pectoral menor, trapecio superior) y antebrazo
 * para no inflar grupos que no reciben estímulo real de hipertrofia en ese movimiento. */
export function groupForAnatomicalMuscle(label) {
  const s = String(label || '').toLowerCase();
  if (!s || /estabilizador|pectoral menor|serrato|antebrazo|braquiorradial|tibial|trapecio\s*\(porci[oó]n superior\)/.test(s)) return null;
  if (/pectoral mayor/.test(s)) return 'Pecho';
  if (/dorsal ancho|trapecio|romboides|redondo mayor|erector/.test(s)) return 'Espalda';
  if (/cu[aá]driceps|isquiotibiales|gl[uú]teo|aductores|gemelos|gastrocnemio|s[oó]leo/.test(s)) return 'Piernas';
  if (/deltoides/.test(s)) return 'Hombros';
  if (/tr[ií]ceps/.test(s)) return 'Tríceps';
  if (/b[ií]ceps|braquial/.test(s)) return 'Bíceps';
  if (/recto abdominal|oblicuos|transverso/.test(s)) return 'Core';
  return null;
}

function directMusclesFor(exercise) {
  const info = muscleAnatomy(exercise?.nombre);
  if (!info?.principales?.length) return [];
  if (info.enfasis) {
    return info.principales.map((m, i) => (i === 0 ? `${m} (${info.enfasis})` : m));
  }
  return [...info.principales];
}

/* Devuelve Map<grupo, string[]> con los músculos anatómicos secundarios que aportan a cada grupo. */
function synergistDetailsFor(exercise, primaryGroup) {
  const info = muscleAnatomy(exercise?.nombre);
  const byGroup = new Map();
  if (!info?.secundarios?.length) return byGroup;
  for (const m of info.secundarios) {
    const g = groupForAnatomicalMuscle(m);
    if (!g || g === primaryGroup) continue;
    if (!byGroup.has(g)) byGroup.set(g, []);
    if (!byGroup.get(g).includes(m)) byGroup.get(g).push(m);
  }
  return byGroup;
}

function addDetail(map, grupo, exName, weight, muscles) {
  if (!map.has(grupo)) {
    map.set(grupo, { ejercicios: new Map(), musculos: new Set() });
  }
  const entry = map.get(grupo);
  if (exName) {
    entry.ejercicios.set(exName, (entry.ejercicios.get(exName) || 0) + weight);
  }
  for (const m of muscles) entry.musculos.add(m);
}

function emptyBucket(start) {
  return {
    start,
    end: addDays(start, 7),
    entrenos: 0,
    dias: new Set(),
    efectivas: 0,
    faciles: 0,
    sinEsfuerzo: 0,
    directos: new Map(),
    indirectos: new Map(),
    directDetalle: new Map(),
    indirectDetalle: new Map(),
  };
}

/** Calcula volumen efectivo semanal por grupo y adherencia de las últimas N semanas (función pura). */
export function weeklyVolumeFrom(workouts, sets, exercises, today = todayISO(), weeks = WEEKLY_WEEKS) {
  const currentStart = startOfWeekISO(today);
  const buckets = [];
  const byStart = new Map();
  for (let i = weeks - 1; i >= 0; i--) {
    const start = addDays(currentStart, -7 * i);
    const b = emptyBucket(start);
    buckets.push(b);
    byStart.set(start, b);
  }

  const byEx = new Map((exercises || []).map((e) => [e.id, e]));
  const workoutWeek = new Map();
  const trainedWeeksAll = new Set();

  for (const w of workouts || []) {
    if (!w?.fecha) continue;
    const ws = startOfWeekISO(w.fecha);
    trainedWeeksAll.add(ws);
    const b = byStart.get(ws);
    if (b) {
      b.entrenos++;
      b.dias.add(w.fecha);
      workoutWeek.set(w.id, b);
    }
  }

  for (const s of sets || []) {
    if (s.tipo !== 'trabajo') continue;
    const b = workoutWeek.get(s.workoutId);
    if (!b) continue;
    const hasRpe = rpeEnRango(s.rpe);
    if (!hasRpe) {
      b.sinEsfuerzo++;
      continue;
    }
    const r = Number(s.rpe);
    if (r < EFFECTIVE_MIN_RPE) {
      b.faciles++;
      continue;
    }
    b.efectivas++;
    const ex = byEx.get(s.exerciseId);
    const exName = ex?.nombre || '';
    const primary = muscleName(ex?.grupo);
    if (primary && primary !== 'Cardio') {
      b.directos.set(primary, (b.directos.get(primary) || 0) + 1);
      addDetail(b.directDetalle, primary, exName, 1, directMusclesFor(ex));
    }
    for (const [sg, muscles] of synergistDetailsFor(ex, primary)) {
      b.indirectos.set(sg, (b.indirectos.get(sg) || 0) + INDIRECT_WEIGHT);
      addDetail(b.indirectDetalle, sg, exName, INDIRECT_WEIGHT, muscles);
    }
  }

  // Racha de semanas consecutivas entrenando (si esta semana aún va en 0, cuenta desde la anterior).
  let rachaSemanas = 0;
  let cursor = trainedWeeksAll.has(currentStart) ? currentStart : addDays(currentStart, -7);
  while (trainedWeeksAll.has(cursor)) {
    rachaSemanas++;
    cursor = addDays(cursor, -7);
  }

  const curr = buckets[buckets.length - 1];
  const prev = buckets.length >= 2 ? buckets[buckets.length - 2] : emptyBucket(addDays(currentStart, -7));
  const prev2 = buckets.length >= 3 ? buckets[buckets.length - 3] : emptyBucket(addDays(currentStart, -14));

  const formatExercises = (detail) => {
    if (!detail) return [];
    return [...detail.ejercicios.entries()]
      .map(([nombre, series]) => ({ nombre, series: Math.round(series * 10) / 10 }))
      .sort((a, b) => b.series - a.series || a.nombre.localeCompare(b.nombre, 'es'));
  };

  const buildGroups = (target, ref) => {
    const seen = new Set([
      ...target.directos.keys(),
      ...target.indirectos.keys(),
      ...ref.directos.keys(),
    ]);
    return [...seen]
      .map((grupo) => {
        const directas = target.directos.get(grupo) || 0;
        const indirectas = Math.round((target.indirectos.get(grupo) || 0) * 10) / 10;
        const prevDirectas = ref.directos.get(grupo) || 0;
        const dirDet = target.directDetalle.get(grupo);
        const indDet = target.indirectDetalle.get(grupo);
        return {
          grupo,
          directas,
          indirectas,
          total: Math.round((directas + indirectas) * 10) / 10,
          prevDirectas,
          musculosDirectos: dirDet ? [...dirDet.musculos] : [],
          ejerciciosDirectos: formatExercises(dirDet),
          musculosIndirectos: indDet ? [...indDet.musculos] : [],
          ejerciciosIndirectos: formatExercises(indDet),
        };
      })
      .filter((g) => g.directas > 0 || g.indirectas > 0 || g.prevDirectas > 0)
      .sort((a, b) =>
        b.directas - a.directas
        || b.indirectas - a.indirectas
        || b.prevDirectas - a.prevDirectas
        || GROUP_ORDER.indexOf(a.grupo) - GROUP_ORDER.indexOf(b.grupo)
      );
  };

  const grupos = buildGroups(curr, prev);
  const gruposAnterior = buildGroups(prev, prev2);

  const semanas = buckets.map((b, idx) => ({
    start: b.start,
    entrenos: b.entrenos,
    dias: b.dias.size,
    efectivas: b.efectivas,
    faciles: b.faciles,
    sinEsfuerzo: b.sinEsfuerzo,
    isCurrent: idx === buckets.length - 1,
  }));

  const semanasActivas = semanas.filter((w) => w.entrenos > 0).length;
  const totalEntrenos = semanas.reduce((a, w) => a + w.entrenos, 0);
  const promedioEntrenos = semanasActivas ? Math.round((totalEntrenos / semanas.length) * 10) / 10 : 0;

  return {
    actual: {
      start: curr.start,
      entrenos: curr.entrenos,
      dias: curr.dias.size,
      efectivas: curr.efectivas,
      faciles: curr.faciles,
      sinEsfuerzo: curr.sinEsfuerzo,
    },
    anterior: {
      start: prev.start,
      entrenos: prev.entrenos,
      efectivas: prev.efectivas,
      sinEsfuerzo: prev.sinEsfuerzo,
    },
    anteriorPrev: {
      start: prev2.start,
      efectivas: prev2.efectivas,
    },
    grupos,
    gruposAnterior,
    semanas,
    adherencia: {
      rachaSemanas,
      semanasActivas,
      totalSemanas: semanas.length,
      promedioEntrenos,
    },
  };
}

export const RANGE_OPTIONS = [
  ['3m', '3M'],
  ['6m', '6M'],
  ['1a', '1A'],
  ['all', 'Todo'],
];

const RANGE_DAYS = { '3m': 90, '6m': 180, '1a': 365 };

/** Días entre la primera y la última fecha de una lista ordenada por `fecha`. */
export function spanDaysOf(items) {
  if (!items || items.length < 2) return 0;
  const a = parseISO(items[0].fecha);
  const b = parseISO(items[items.length - 1].fecha);
  return Math.max(0, Math.round((b - a) / 86400000));
}

/** Filtra una serie ordenada por `fecha` según rango ('3m' | '6m' | '1a' | 'all'). */
export function filterByRange(items, range = '3m') {
  if (!Array.isArray(items) || !items.length) return [];
  const days = RANGE_DAYS[range];
  if (!days) return items;
  const anchor = items[items.length - 1].fecha;
  const cutoff = addDays(anchor, -days);
  const out = items.filter((item) => item.fecha >= cutoff);
  return out.length >= 2 || items.length < 2 ? out : items.slice(-2);
}

export async function loadWeeklyVolume(weeks = WEEKLY_WEEKS) {
  const [ws, sets, exs] = await Promise.all([
    db.getAll('workouts'),
    db.getAll('sets'),
    db.getAll('exercises'),
  ]);
  return weeklyVolumeFrom(ws, sets, exs, todayISO(), weeks);
}
