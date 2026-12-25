/* Exportación e importación CSV (Strong, Hevy, FitNotes y Bía CSV).
 * 100 % puro (sin DOM ni IndexedDB) para probar todas las reglas en tests/logic-csv.test.js. */
import { fold } from '../utils/text-match.js';
import { inferMuscleGroup } from './muscle-groups.js';
import { searchTermsFor } from './exercise-aliases.js';

const LB_PER_KG = 2.20462262;
const BOM = '\uFEFF';

const MONTH_MAP = {
  jan: 1, ene: 1, feb: 2, mar: 3, apr: 4, abr: 4, may: 5, jun: 6,
  jul: 7, aug: 8, ago: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12, dic: 12,
};

const CATEGORY_TO_GROUP = {
  chest: 'Pecho', pecho: 'Pecho',
  back: 'Espalda', espalda: 'Espalda',
  legs: 'Piernas', piernas: 'Piernas', quads: 'Piernas', hamstrings: 'Piernas', glutes: 'Piernas', calves: 'Piernas',
  shoulders: 'Hombros', hombros: 'Hombros',
  biceps: 'Bíceps', bíceps: 'Bíceps', arms: 'Bíceps',
  triceps: 'Tríceps', tríceps: 'Tríceps',
  abs: 'Core', core: 'Core', abdominales: 'Core',
  cardio: 'Cardio',
};

/* Mapeo de nombres habituales de Strong, Hevy y FitNotes (en inglés) al catálogo BASE de Bía. */
const ENGLISH_TO_BASE = [
  ['bench press (barbell)', 'Press banca'],
  ['barbell bench press', 'Press banca'],
  ['flat barbell bench press', 'Press banca'],
  ['incline bench press (dumbbell)', 'Press inclinado con mancuernas'],
  ['incline dumbbell bench press', 'Press inclinado con mancuernas'],
  ['incline dumbbell press', 'Press inclinado con mancuernas'],
  ['incline bench press (barbell)', 'Press inclinado con barra'],
  ['incline barbell bench press', 'Press inclinado con barra'],
  ['bench press (dumbbell)', 'Press plano con mancuernas'],
  ['dumbbell bench press', 'Press plano con mancuernas'],
  ['press con mancuernas', 'Press plano con mancuernas'],
  ['decline dumbbell press', 'Press declinado con mancuernas'],
  ['decline bench press (dumbbell)', 'Press declinado con mancuernas'],
  ['decline bench press', 'Press declinado con barra'],
  ['chest fly (machine)', 'Aperturas en máquina'],
  ['pec deck', 'Aperturas en máquina'],
  ['peck deck', 'Aperturas en máquina'],
  ['butterfly (pec deck)', 'Aperturas en máquina'],
  ['incline chest fly', 'Aperturas inclinadas con mancuernas'],
  ['incline dumbbell fly', 'Aperturas inclinadas con mancuernas'],
  ['incline fly', 'Aperturas inclinadas con mancuernas'],
  ['chest fly (dumbbell)', 'Aperturas planas con mancuernas'],
  ['dumbbell fly', 'Aperturas planas con mancuernas'],
  ['aperturas', 'Aperturas planas con mancuernas'],
  ['cable crossover', 'Cruce de poleas'],
  ['cable fly', 'Cruce de poleas'],
  ['chest press (machine)', 'Press Hammer'],
  ['press de pecho en maquina', 'Press Hammer'],
  ['push up', 'Flexiones'],
  ['push-up', 'Flexiones'],
  ['incline push up', 'Flexiones inclinadas'],
  ['decline push up', 'Flexiones declinadas'],
  ['diamond push up', 'Flexiones diamante'],
  ['pike push up', 'Flexiones en pica'],
  ['pull up', 'Dominadas'],
  ['pull-up', 'Dominadas'],
  ['chin up', 'Dominadas supinas'],
  ['chin-up', 'Dominadas supinas'],
  ['inverted row', 'Dominadas australianas'],
  ['wide grip lat pulldown', 'Jalón al pecho agarre abierto'],
  ['wide grip pulldown', 'Jalón al pecho agarre abierto'],
  ['close grip lat pulldown', 'Jalón al pecho agarre cerrado'],
  ['v-bar pulldown', 'Jalón al pecho agarre cerrado'],
  ['v bar pulldown', 'Jalón al pecho agarre cerrado'],
  ['neutral grip lat pulldown', 'Jalón al pecho agarre neutro'],
  ['reverse grip lat pulldown', 'Jalón al pecho agarre supino'],
  ['underhand lat pulldown', 'Jalón al pecho agarre supino'],
  ['single arm lat pulldown', 'Jalón unilateral en polea'],
  ['one arm lat pulldown', 'Jalón unilateral en polea'],
  ['lat pulldown (machine)', 'Jalón en máquina'],
  ['machine pulldown', 'Jalón en máquina'],
  ['lat pulldown', 'Jalón al pecho'],
  ['bent over row (barbell)', 'Remo con barra'],
  ['barbell row', 'Remo con barra'],
  ['seated cable row', 'Remo en polea baja'],
  ['seated row (cable)', 'Remo en polea baja'],
  ['seated row (machine)', 'Remo en máquina'],
  ['dumbbell row', 'Remo unilateral con mancuerna'],
  ['single arm dumbbell row', 'Remo unilateral con mancuerna'],
  ['bent over one arm row', 'Remo unilateral con mancuerna'],
  ['remo unilateral', 'Remo unilateral con mancuerna'],
  ['t bar row', 'Remo T'],
  ['t-bar row', 'Remo T'],
  ['straight arm lat pulldown', 'Pullover en polea'],
  ['shrug', 'Encogimientos de hombros'],
  ['squat (barbell)', 'Sentadilla con barra'],
  ['barbell squat', 'Sentadilla con barra'],
  ['back squat', 'Sentadilla con barra'],
  ['squat (dumbbell)', 'Sentadilla con mancuernas'],
  ['dumbbell squat', 'Sentadilla con mancuernas'],
  ['bodyweight squat', 'Sentadilla sin peso'],
  ['air squat', 'Sentadilla sin peso'],
  ['sentadilla libre', 'Sentadilla sin peso'],
  ['bulgarian split squat', 'Sentadilla búlgara'],
  ['hack squat', 'Sentadilla Hack'],
  ['goblet squat', 'Sentadilla copa'],
  ['leg press', 'Prensa de piernas'],
  ['romanian deadlift (dumbbell)', 'Peso muerto rumano con mancuernas'],
  ['dumbbell romanian deadlift', 'Peso muerto rumano con mancuernas'],
  ['romanian deadlift', 'Peso muerto rumano con barra'],
  ['deadlift (barbell)', 'Peso muerto'],
  ['barbell deadlift', 'Peso muerto'],
  ['deadlift', 'Peso muerto'],
  ['hip thrust (machine)', 'Hip Thrust en máquina'],
  ['machine hip thrust', 'Hip Thrust en máquina'],
  ['hip thrust', 'Hip Thrust'],
  ['glute bridge', 'Puente de glúteo'],
  ['lunge', 'Zancadas'],
  ['walking lunge', 'Zancadas'],
  ['leg extension', 'Extensión de pierna'],
  ['seated leg curl', 'Curl femoral sentado'],
  ['lying leg curl', 'Curl femoral tumbado'],
  ['hip adduction', 'Aductores en máquina'],
  ['standing calf raise', 'Elevación de talones de pie'],
  ['seated calf raise', 'Elevación de talones sentado'],
  ['overhead press', 'Press militar'],
  ['military press', 'Press militar'],
  ['shoulder press (barbell)', 'Press militar'],
  ['shoulder press (dumbbell)', 'Press de hombros con mancuernas'],
  ['dumbbell shoulder press', 'Press de hombros con mancuernas'],
  ['arnold press', 'Press Arnold'],
  ['shoulder press (machine)', 'Press de hombros en máquina'],
  ['lateral raise (cable)', 'Elevaciones laterales en polea'],
  ['cable lateral raise', 'Elevaciones laterales en polea'],
  ['lateral raise', 'Elevaciones laterales con mancuernas'],
  ['front raise', 'Elevaciones frontales con mancuernas'],
  ['reverse fly (machine)', 'Aperturas posteriores en máquina'],
  ['reverse pec deck', 'Aperturas posteriores en máquina'],
  ['rear delt machine', 'Aperturas posteriores en máquina'],
  ['reverse fly (cable)', 'Elevaciones posteriores en polea'],
  ['cable rear delt', 'Elevaciones posteriores en polea'],
  ['reverse fly', 'Elevaciones posteriores con mancuernas'],
  ['rear delt', 'Elevaciones posteriores con mancuernas'],
  ['face pull', 'Jalón a la cara'],
  ['hammer curl', 'Curl martillo'],
  ['ez bar biceps curl', 'Curl con barra Z'],
  ['preacher curl', 'Curl en banco predicador'],
  ['incline curl', 'Curl inclinado con mancuernas'],
  ['cable curl', 'Curl en polea'],
  ['concentration curl', 'Curl concentrado'],
  ['barbell curl', 'Curl de bíceps con barra'],
  ['biceps curl (barbell)', 'Curl de bíceps con barra'],
  ['bicep curl (barbell)', 'Curl de bíceps con barra'],
  ['dumbbell curl', 'Curl de bíceps con mancuernas'],
  ['bicep curl', 'Curl de bíceps con mancuernas'],
  ['biceps curl', 'Curl de bíceps con mancuernas'],
  ['bench dip', 'Fondos en banco'],
  ['chest dip', 'Fondos'],
  ['triceps dip', 'Fondos'],
  ['dip', 'Fondos'],
  ['triceps rope pushdown', 'Extensión de tríceps con cuerda'],
  ['rope pushdown', 'Extensión de tríceps con cuerda'],
  ['overhead triceps extension', 'Extensión sobre la cabeza en polea'],
  ['triceps pushdown', 'Extensión de tríceps en polea'],
  ['triceps extension', 'Extensión de tríceps en polea'],
  ['extension de triceps', 'Extensión de tríceps en polea'],
  ['skullcrusher', 'Press francés'],
  ['lying triceps extension', 'Press francés'],
  ['side plank', 'Plancha lateral'],
  ['plank', 'Plancha'],
  ['cable crunch', 'Crunch en polea'],
  ['hanging leg raise', 'Elevación de piernas colgado'],
  ['bicycle crunch', 'Abdominales en bicicleta'],
  ['ab wheel', 'Rueda abdominal'],
  ['crunch', 'Crunch abdominal'],
];

const pad2 = (n) => String(n).padStart(2, '0');

/* Detecta delimitador dominante en la primera línea (coma o punto y coma). */
function detectDelimiter(line) {
  let commas = 0, semis = 0, inQuotes = false;
  for (const ch of line) {
    if (ch === '"') inQuotes = !inQuotes;
    else if (!inQuotes && ch === ',') commas++;
    else if (!inQuotes && ch === ';') semis++;
  }
  return semis > commas ? ';' : ',';
}

/** Parser CSV RFC-4180 (soporta BOM, comillas escapadas, saltos dentro de comillas y , o ;). */
export function parseCsvRows(rawText) {
  const text = String(rawText || '').replace(/^\uFEFF/, '');
  if (!text.trim()) return [];
  const firstLine = text.split(/\r?\n/, 1)[0] || '';
  const delim = detectDelimiter(firstLine);
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') inQuotes = false;
      else cell += ch;
      continue;
    }
    if (ch === '"') { inQuotes = true; continue; }
    if (ch === delim) { row.push(cell); cell = ''; continue; }
    if (ch === '\r') continue;
    if (ch === '\n') {
      row.push(cell);
      if (row.some((c) => c.trim() !== '')) rows.push(row);
      row = [];
      cell = '';
      continue;
    }
    cell += ch;
  }
  row.push(cell);
  if (row.some((c) => c.trim() !== '')) rows.push(row);
  return rows;
}

const normHeader = (h) => fold(String(h || '').trim());

/** Detecta el formato de un CSV a partir de sus cabeceras: 'hevy' | 'strong' | 'fitnotes' | 'bia' | null. */
export function detectCsvFormat(headers = []) {
  const hs = new Set(headers.map(normHeader));
  if (hs.has('fecha') && hs.has('ejercicio') && hs.has('peso_kg')) return 'bia';
  if (hs.has('start_time') && hs.has('exercise_title')) return 'hevy';
  if (hs.has('date') && hs.has('exercise name') && (hs.has('workout name') || hs.has('set order'))) return 'strong';
  if (hs.has('date') && hs.has('exercise') && hs.has('category')) return 'fitnotes';
  return null;
}

function parseNumber(raw) {
  if (raw == null) return NaN;
  const s = String(raw).trim().replace(',', '.');
  if (!s) return NaN;
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}

function parseSeconds(raw) {
  const s = String(raw || '').trim();
  if (!s) return 0;
  if (/^\d+:\d{1,2}(:\d{1,2})?$/.test(s)) {
    const parts = s.split(':').map(Number);
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    return parts[0] * 60 + parts[1];
  }
  const n = parseNumber(s);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
}

function parseDateISO(raw) {
  const s = String(raw || '').trim();
  if (!s) return null;
  const iso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (iso) return `${iso[1]}-${pad2(iso[2])}-${pad2(iso[3])}`;
  // Hevy: "14 Dec 2026, 09:30" o "Dec 14, 2026 09:30"
  const dmy = s.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);
  if (dmy) {
    const m = MONTH_MAP[fold(dmy[2])];
    if (m) return `${dmy[3]}-${pad2(m)}-${pad2(dmy[1])}`;
  }
  const mdy = s.match(/^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})/);
  if (mdy) {
    const m = MONTH_MAP[fold(mdy[1])];
    if (m) return `${mdy[3]}-${pad2(m)}-${pad2(mdy[2])}`;
  }
  const slash = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (slash) return `${slash[3]}-${pad2(slash[2])}-${pad2(slash[1])}`;
  return null;
}

function parseTimestamp(raw, fechaISO) {
  const s = String(raw || '').trim();
  const timeMatch = s.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  const [y, m, d] = fechaISO.split('-').map(Number);
  const hh = timeMatch ? Number(timeMatch[1]) : 12;
  const mm = timeMatch ? Number(timeMatch[2]) : 0;
  const ss = timeMatch && timeMatch[3] ? Number(timeMatch[3]) : 0;
  return new Date(y, m - 1, d, hh, mm, ss).getTime();
}

function toKgRounded(val, isLbs) {
  if (!Number.isFinite(val) || val < 0) return 0;
  const kg = isLbs ? val / LB_PER_KG : val;
  return Math.round(kg * 100) / 100;
}

function parseRpe(raw) {
  const n = parseNumber(raw);
  if (!Number.isFinite(n)) return undefined;
  const rounded = Math.round(n);
  if (Math.abs(n - rounded) > 0.05) return undefined;
  return rounded >= 6 && rounded <= 10 ? rounded : undefined;
}

function buildExerciseMatcher(existingExercises = []) {
  const byFold = new Map();
  const byAlias = new Map();
  for (const ex of existingExercises) {
    byFold.set(fold(ex.nombre), ex);
    for (const term of searchTermsFor(ex.nombre)) {
      if (!byAlias.has(term)) byAlias.set(term, ex);
    }
  }
  return (rawName, rawCategory = '') => {
    const clean = String(rawName || '').trim();
    const key = fold(clean);
    if (!key) return null;
    if (byFold.has(key)) return { exercise: byFold.get(key), isNew: false };
    for (const [en, esName] of ENGLISH_TO_BASE) {
      if (key === en || key.startsWith(`${en} (`) || key.includes(en)) {
        const match = byFold.get(fold(esName));
        if (match) return { exercise: match, isNew: false };
      }
    }
    if (byAlias.has(key)) return { exercise: byAlias.get(key), isNew: false };
    const catGroup = CATEGORY_TO_GROUP[fold(rawCategory)] || inferMuscleGroup(clean) || 'Otro';
    return { exercise: { nombre: clean, grupo: catGroup }, isNew: true };
  };
}

function headerIndex(headers, candidates) {
  const normed = headers.map(normHeader);
  for (const c of candidates) {
    const idx = normed.indexOf(c);
    if (idx >= 0) return { idx, header: normed[idx] };
  }
  return { idx: -1, header: '' };
}

/**
 * Parsea un archivo CSV de Strong, Hevy, FitNotes o Bía CSV en entrenamientos, series y ejercicios
 * nuevos listos para previsualizar e importar (sin tocar la base de datos).
 */
export function parseExternalCsv(rawText, existingExercises = []) {
  const rows = parseCsvRows(rawText);
  if (rows.length < 2) throw new Error('El archivo CSV está vacío o no tiene filas de datos.');
  const headers = rows[0];
  const format = detectCsvFormat(headers);
  if (!format) {
    throw new Error('No reconocí el formato del CSV. Acepta archivos exportados de Strong, Hevy, FitNotes o Bía.');
  }

  const col = {
    date: headerIndex(headers, ['fecha', 'start_time', 'date']),
    workout: headerIndex(headers, ['entreno', 'title', 'workout name']),
    exercise: headerIndex(headers, ['ejercicio', 'exercise_title', 'exercise name', 'exercise']),
    category: headerIndex(headers, ['grupo', 'category']),
    setType: headerIndex(headers, ['tipo', 'set_type', 'set order']),
    weight: headerIndex(headers, ['peso_kg', 'weight_kg', 'weight (kg)', 'weight (kgs)', 'weight_lbs', 'weight (lbs)', 'weight']),
    reps: headerIndex(headers, ['reps']),
    seconds: headerIndex(headers, ['segundos', 'duration_seconds', 'seconds', 'time']),
    rpe: headerIndex(headers, ['rpe']),
  };
  const isLbs = col.weight.header.includes('lb');

  const resolveEx = buildExerciseMatcher(existingExercises);
  const newExercisesMap = new Map();
  const workoutsMap = new Map();
  let skipped = 0;

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    const rawDate = col.date.idx >= 0 ? r[col.date.idx] : '';
    const fecha = parseDateISO(rawDate);
    const rawExName = col.exercise.idx >= 0 ? r[col.exercise.idx] : '';
    if (!fecha || !rawExName?.trim()) { skipped++; continue; }

    const rawSetType = fold(col.setType.idx >= 0 ? r[col.setType.idx] : '');
    if (rawSetType === 'rest' || rawSetType === 'note') { skipped++; continue; }
    const tipo = (rawSetType === 'w' || rawSetType === 'warmup' || rawSetType === 'warm up' || rawSetType === 'calentamiento')
      ? 'calentamiento'
      : 'trabajo';

    const rawWeight = col.weight.idx >= 0 ? parseNumber(r[col.weight.idx]) : 0;
    const peso = toKgRounded(Number.isFinite(rawWeight) ? rawWeight : 0, isLbs);
    const rawReps = col.reps.idx >= 0 ? parseNumber(r[col.reps.idx]) : 0;
    const reps = Number.isFinite(rawReps) && rawReps > 0 ? Math.round(rawReps) : 0;
    const segundos = col.seconds.idx >= 0 ? parseSeconds(r[col.seconds.idx]) : 0;
    if (reps === 0 && segundos === 0) { skipped++; continue; }

    const rawCat = col.category.idx >= 0 ? r[col.category.idx] : '';
    const mapped = resolveEx(rawExName, rawCat);
    if (!mapped) { skipped++; continue; }
    if (mapped.isNew) {
      const k = fold(mapped.exercise.nombre);
      if (!newExercisesMap.has(k)) newExercisesMap.set(k, mapped.exercise);
    }

    const wTitle = (col.workout.idx >= 0 ? r[col.workout.idx] : '').trim();
    const wKey = format === 'fitnotes' ? fecha : `${rawDate.trim()}|${wTitle}`;
    if (!workoutsMap.has(wKey)) {
      const startedAt = parseTimestamp(rawDate, fecha);
      workoutsMap.set(wKey, {
        fecha,
        startedAt,
        finishedAt: startedAt + 45 * 60 * 1000,
        duracion: 45 * 60 * 1000,
        notas: wTitle,
        sets: [],
      });
    }
    const w = workoutsMap.get(wKey);
    const rpe = tipo === 'trabajo' && col.rpe.idx >= 0 ? parseRpe(r[col.rpe.idx]) : undefined;
    w.sets.push({
      exerciseId: mapped.isNew ? null : mapped.exercise.id,
      exerciseName: mapped.exercise.nombre,
      peso,
      reps,
      ...(segundos > 0 && reps === 0 ? { segundos } : {}),
      tipo,
      ...(rpe != null ? { rpe } : {}),
      ts: w.startedAt + w.sets.length * 60 * 1000,
    });
  }

  const workouts = [...workoutsMap.values()].filter((w) => w.sets.length > 0);
  const totalSets = workouts.reduce((sum, w) => sum + w.sets.length, 0);
  if (!workouts.length || !totalSets) {
    throw new Error('No se encontraron series válidas para importar en ese CSV.');
  }

  const formatLabels = { hevy: 'Hevy', strong: 'Strong', fitnotes: 'FitNotes', bia: 'Bía CSV' };
  return {
    format,
    formatLabel: formatLabels[format],
    workouts,
    totalWorkouts: workouts.length,
    totalSets,
    newExercises: [...newExercisesMap.values()],
    skipped,
  };
}

function csvCell(val) {
  let s = val == null ? '' : String(val);
  // Neutraliza inyección de fórmulas al abrir en Excel / Sheets.
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

/** Genera un CSV limpio de todos los entrenamientos y series (UTF-8 con BOM para Excel). */
export function buildWorkoutsCsv(dump) {
  const workouts = [...(dump?.workouts || [])].sort((a, b) => (a.startedAt || 0) - (b.startedAt || 0));
  const exMap = new Map((dump?.exercises || []).map((e) => [e.id, e]));
  const setsByWorkout = new Map();
  for (const s of dump?.sets || []) {
    if (!setsByWorkout.has(s.workoutId)) setsByWorkout.set(s.workoutId, []);
    setsByWorkout.get(s.workoutId).push(s);
  }

  const lines = ['fecha,entreno,ejercicio,grupo,serie,tipo,peso_kg,reps,segundos,rpe'];
  for (const w of workouts) {
    const sets = (setsByWorkout.get(w.id) || []).slice().sort((a, b) => (a.ts || 0) - (b.ts || 0));
    if (!sets.length) continue;
    const perExCount = new Map();
    for (const s of sets) {
      const ex = exMap.get(s.exerciseId);
      const exName = ex?.nombre || 'Ejercicio';
      const grupo = ex?.grupo || '';
      const n = (perExCount.get(s.exerciseId) || 0) + 1;
      perExCount.set(s.exerciseId, n);
      lines.push([
        w.fecha || '',
        w.routineTitle || w.notas || '',
        exName,
        grupo,
        n,
        s.tipo || 'trabajo',
        s.peso ?? 0,
        s.reps ?? 0,
        s.segundos || '',
        s.rpe ?? '',
      ].map(csvCell).join(','));
    }
  }
  return BOM + lines.join('\r\n');
}
