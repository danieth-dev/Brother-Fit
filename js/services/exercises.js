/* Catálogo, normalización, búsqueda por nombre y CRUD de ejercicios. */
import { db } from '../db.js';
import { isCatalogExercise, BASE } from './seed.js';
import { PENDING_KEY } from './effort.js';
import { canonicalsForAlias } from './exercise-aliases.js';

export { isCatalogExercise };

export const GRUPOS = ['Pecho', 'Espalda', 'Piernas', 'Hombros', 'Bíceps', 'Tríceps', 'Core', 'Cardio', 'Otro'];

export function normalizeGrupo(grupo) {
  let g = String(grupo || '').trim();
  if (!g) return 'Otro';
  if (/b[\?íi\uFFFD]ceps/i.test(g)) return 'Bíceps';
  if (/tr[\?íi\uFFFD]ceps/i.test(g)) return 'Tríceps';
  if (/pecho|pectoral/i.test(g)) return 'Pecho';
  if (/espalda|dorsal/i.test(g)) return 'Espalda';
  if (/pierna|cuadriceps|femoral|gluteo/i.test(g)) return 'Piernas';
  if (/hombro|deltoid/i.test(g)) return 'Hombros';
  if (/core|abdomen|abdominal/i.test(g)) return 'Core';
  if (/cardio/i.test(g)) return 'Cardio';
  const match = GRUPOS.find((v) => v.toLowerCase() === g.toLowerCase());
  return match || (GRUPOS.includes(g) ? g : 'Otro');
}

export function cleanExerciseName(nombre) {
  let n = String(nombre || '').trim();
  if (!n) return '';
  n = n.replace(/Jal[\?\uFFFD]n/gi, 'Jalón')
       .replace(/b[\?\uFFFD]ceps/gi, 'bíceps')
       .replace(/tr[\?\uFFFD]ceps/gi, 'tríceps')
       .replace(/Extensi[\?\uFFFD]n/gi, 'Extensión')
       .replace(/p[\?\uFFFD]ndulo/gi, 'péndulo')
       .replace(/[\?\uFFFD]n\b/gi, 'ón');
  return n;
}

/* "Otro" no nombra un músculo: no se muestra. Si viene con caracteres rotos o mayúsculas se normaliza. */
export function muscleName(grupo) {
  const g = normalizeGrupo(grupo);
  return g && g !== 'Otro' ? g : '';
}

function foldName(value) {
  return String(value || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function sameStem(a, b) {
  return a === b || a + 's' === b || b + 's' === a || a + 'es' === b || b + 'es' === a;
}

/* Palabras que no distinguen un ejercicio de otro. */
const RELLENO = new Set(['de', 'del', 'al', 'a', 'con', 'en', 'el', 'la', 'los', 'las', 'y', 'para', 'un', 'una']);

/* Lo único que puede sobrar en la frase: el músculo. «búlgara», «mancuernas» o «martillo» no sobran: cambian el ejercicio. */
const MUSCULO = new Set([
  'pecho', 'pectoral', 'pectorales', 'espalda', 'dorsal', 'dorsales', 'pierna', 'piernas',
  'cuadriceps', 'femoral', 'femorales', 'isquios', 'isquiotibiales', 'gluteo', 'gluteos',
  'hombro', 'hombros', 'deltoides', 'biceps', 'triceps', 'core', 'abdomen', 'abdominal', 'abdominales',
  'gemelo', 'gemelos', 'pantorrilla', 'pantorrillas', 'trapecio', 'trapecios', 'lumbar', 'lumbares',
  'brazo', 'brazos', 'antebrazo', 'antebrazos',
]);

function palabras(folded) {
  return folded.split(/[^a-z0-9]+/).filter((w) => w && !RELLENO.has(w));
}

/* Tercera regla: todas las palabras del nombre guardado están en la frase y lo que sobra es solo músculo.
 * «aperturas de pecho» → Aperturas. «sentadilla búlgara» no es Sentadilla. Gana el nombre con más palabras; si empatan, son varios. */
function matchByWords(q, list) {
  const dichas = palabras(q);
  if (!dichas.length) return [];
  const hits = [];
  for (const e of list) {
    const suyas = palabras(foldName(e.nombre));
    if (!suyas.length) continue;
    const usadas = new Set();
    const todas = suyas.every((p) => {
      const i = dichas.findIndex((d, k) => !usadas.has(k) && sameStem(d, p));
      if (i < 0) return false;
      usadas.add(i);
      return true;
    });
    if (!todas) continue;
    const sobran = dichas.filter((_, k) => !usadas.has(k));
    if (sobran.every((d) => MUSCULO.has(d))) hits.push({ e, n: suyas.length });
  }
  if (!hits.length) return [];
  const max = Math.max(...hits.map((h) => h.n));
  return hits.filter((h) => h.n === max).map((h) => h.e);
}

/* El modelo dice el texto. La app elige la fila. Vacío: no nombró ninguno. */
export function matchExercise(spoken, exercises) {
  const q = foldName(spoken);
  if (!q) return { status: 'absent' };
  const list = Array.isArray(exercises) ? exercises : [];
  const exact = list.filter((e) => sameStem(foldName(e.nombre), q));
  if (exact.length === 1) return { status: 'one', exercise: exact[0] };
  if (exact.length > 1) return { status: 'many', exercises: exact };
  if (q.length < 4) return { status: 'none' };
  const partial = list.filter((e) => foldName(e.nombre).includes(q));
  if (partial.length === 1) return { status: 'one', exercise: partial[0] };
  if (partial.length > 1) return { status: 'many', exercises: partial };
  const byWords = matchByWords(q, list);
  if (byWords.length === 1) return { status: 'one', exercise: byWords[0] };
  if (byWords.length > 1) return { status: 'many', exercises: byWords };
  const aliasTargets = new Set(canonicalsForAlias(spoken).map(foldName));
  if (aliasTargets.size) {
    const byAlias = list.filter((e) => aliasTargets.has(foldName(e.nombre)));
    if (byAlias.length === 1) return { status: 'one', exercise: byAlias[0] };
    if (byAlias.length > 1) return { status: 'many', exercises: byAlias };
  }
  return { status: 'none' };
}

/* Renombres históricos del catálogo: actualizan el nombre conservando el mismo id y todo el historial. */
const CATALOG_RENAMES = new Map([
  ['aperturas', 'Aperturas planas con mancuernas'],
  ['aperturas con mancuernas', 'Aperturas planas con mancuernas'],
  ['peck deck', 'Aperturas en máquina'],
  ['pec deck', 'Aperturas en máquina'],
  ['press de pecho en maquina', 'Press Hammer'],
  ['sentadilla libre', 'Sentadilla sin peso'],
  ['press con mancuernas', 'Press plano con mancuernas'],
  ['copa', 'Copa de tríceps'],
  ['extension de triceps', 'Extensión de tríceps en polea'],
  ['remo unilateral', 'Remo unilateral con mancuerna'],
  ['pajaros', 'Elevaciones posteriores con mancuernas'],
  ['press declinado', 'Press declinado con barra'],
  ['sentadilla', 'Sentadilla con barra'],
  ['elevaciones laterales', 'Elevaciones laterales con mancuernas'],
  ['elevaciones frontales', 'Elevaciones frontales con mancuernas'],
  ['curl de biceps', 'Curl de bíceps con mancuernas'],
  ['peso muerto rumano', 'Peso muerto rumano con barra'],
  ['sentadilla goblet', 'Sentadilla copa'],
]);

export async function sanitizeExercises() {
  try {
    const all = await db.getAll('exercises').catch(() => []);
    if (!all.length) return;

    const byName = new Map();
    for (const ex of all) {
      let cleanName = cleanExerciseName(ex.nombre);
      const renamed = CATALOG_RENAMES.get(foldName(cleanName));
      if (renamed) cleanName = renamed;
      const baseMatch = BASE.find(([bName]) => foldName(bName) === foldName(cleanName));
      if (baseMatch) cleanName = baseMatch[0];
      const cleanGrupo = baseMatch ? baseMatch[1] : normalizeGrupo(ex.grupo);
      const key = foldName(cleanName);
      if (!byName.has(key)) byName.set(key, []);
      byName.get(key).push({ ex, cleanName, cleanGrupo });
    }

    for (const [, list] of byName) {
      try {
        const canonical = list.find((item) => item.ex.nombre === item.cleanName) || list[0];
        const duplicates = list.filter((item) => item.ex.id !== canonical.ex.id);

        for (const dup of duplicates) {
          try {
            const sets = await db.byIndex('sets', 'exerciseId', dup.ex.id);
            for (const s of sets) {
              await db.put('sets', { ...s, exerciseId: canonical.ex.id });
            }
            await db.remove('exercises', dup.ex.id);
          } catch (dupErr) {
            console.warn('Error fusionando ejercicio duplicado:', dup.ex, dupErr);
          }
        }

        if (canonical.ex.nombre !== canonical.cleanName || canonical.ex.grupo !== canonical.cleanGrupo) {
          await db.put('exercises', {
            ...canonical.ex,
            nombre: canonical.cleanName,
            grupo: canonical.cleanGrupo,
          });
        }
      } catch (itemErr) {
        console.warn('Error sanitizando ejercicio:', itemErr);
      }
    }
  } catch (e) {
    console.warn('Error en sanitizeExercises:', e);
  }
}

export async function listExercises() {
  await sanitizeExercises();
  return (await db.getAll('exercises')).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
}

/* corporal: se hace con el peso del cuerpo; tiempo: se mide en segundos. Solo los del atleta: el
 * catálogo ya lo sabe por el nombre. */
export async function addExercise(nombre, grupo = 'Otro', { corporal = false, tiempo = false } = {}) {
  nombre = String(nombre || '').trim();
  if (!nombre) throw new Error('Escribe el nombre del ejercicio.');
  grupo = normalizeGrupo(grupo);
  const all = await db.getAll('exercises').catch(() => []);
  const dup = all.find((e) => foldName(e.nombre) === foldName(nombre));
  if (dup) throw new Error('Ese ejercicio ya existe.');
  try {
    return await db.add('exercises', { nombre, grupo, ...(corporal ? { corporal: true } : {}), ...(tiempo ? { medida: 'tiempo' } : {}) });
  } catch (e) {
    if (e?.name === 'ConstraintError' || (e?.message && e.message.toLowerCase().includes('constraint'))) {
      throw new Error('Ese ejercicio ya existe.');
    }
    throw e;
  }
}

export function isOwnExercise(ex) {
  return !!ex && !isCatalogExercise(ex.nombre);
}

export async function getExercise(id) {
  return db.get('exercises', Number(id));
}

export async function countSetsForExercise(exerciseId) {
  const sets = await db.byIndex('sets', 'exerciseId', Number(exerciseId));
  return sets.length;
}

export async function updateExercise(id, nombre, grupo = 'Otro', { corporal = false, tiempo = false } = {}) {
  const ex = await db.get('exercises', Number(id));
  if (!ex) throw new Error('Ese ejercicio ya no está.');
  if (!isOwnExercise(ex)) throw new Error('El catálogo no se edita.');
  nombre = String(nombre || '').trim();
  if (!nombre) throw new Error('Escribe el nombre del ejercicio.');
  if (isCatalogExercise(nombre)) throw new Error('Ese nombre es del catálogo.');
  grupo = normalizeGrupo(grupo);
  const all = await db.getAll('exercises').catch(() => []);
  const dup = all.find((e) => e.id !== ex.id && foldName(e.nombre) === foldName(nombre));
  if (dup) throw new Error('Ese ejercicio ya existe.');
  try {
    const next = { ...ex, nombre, grupo };
    if (corporal) next.corporal = true;
    else delete next.corporal;
    if (tiempo) next.medida = 'tiempo';
    else delete next.medida;
    await db.put('exercises', next);
  } catch (e) {
    if (e?.name === 'ConstraintError' || (e?.message && e.message.toLowerCase().includes('constraint'))) {
      throw new Error('Ese ejercicio ya existe.');
    }
    throw e;
  }
  return ex.id;
}

/* Borra el ejercicio y sus series en una sola transacción. Devuelve cuántas series salieron. */
export async function deleteExercise(id) {
  const ex = await db.get('exercises', Number(id));
  if (!ex) return 0;
  if (!isOwnExercise(ex)) throw new Error('El catálogo no se elimina.');
  const n = await countSetsForExercise(ex.id);
  await db.mutate(['sets', 'exercises', 'meta'], (tx) => {
    const meta = tx.objectStore('meta');
    const ids = [];
    tx.objectStore('exercises').delete(ex.id);
    const req = tx.objectStore('sets').index('exerciseId').openCursor(IDBKeyRange.only(ex.id));
    req.onsuccess = () => {
      const cursor = req.result;
      if (cursor) {
        ids.push(cursor.value.id);
        cursor.delete();
        cursor.continue();
        return;
      }
      const pReq = meta.get(PENDING_KEY);
      pReq.onsuccess = () => {
        const pending = pReq.result?.value;
        if (pending && ids.includes(pending.setId)) meta.delete(PENDING_KEY);
      };
    };
  });
  return n;
}
