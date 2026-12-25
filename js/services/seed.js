/* Catálogo base (84 ejercicios): gimnasio (máquinas, poleas, barras, mancuernas) y casa/calistenia.
 * En cada arranque se añaden los que falten; un nombre ya existente nunca se pisa ni se duplica. */
import { db } from '../db.js';
import { addExercise, sanitizeExercises } from './exercises.js';

export const BASE = [
  // Pecho (15)
  ['Press banca', 'Pecho'],
  ['Press inclinado con mancuernas', 'Pecho'],
  ['Press inclinado con barra', 'Pecho'],
  ['Press plano con mancuernas', 'Pecho'],
  ['Press declinado', 'Pecho'],
  ['Aperturas planas con mancuernas', 'Pecho'],
  ['Aperturas inclinadas con mancuernas', 'Pecho'],
  ['Aperturas en máquina', 'Pecho'],
  ['Cruce de poleas', 'Pecho'],
  ['Press en poleas', 'Pecho'],
  ['Press Hammer', 'Pecho'],
  ['Flexiones', 'Pecho'],
  ['Flexiones inclinadas', 'Pecho'],
  ['Flexiones declinadas', 'Pecho'],
  ['Flexiones abiertas', 'Pecho'],

  // Espalda (17)
  ['Dominadas', 'Espalda'],
  ['Dominadas supinas', 'Espalda'],
  ['Dominadas australianas', 'Espalda'],
  ['Remo con barra', 'Espalda'],
  ['Jalón al pecho', 'Espalda'],
  ['Jalón al pecho agarre abierto', 'Espalda'],
  ['Jalón al pecho agarre cerrado', 'Espalda'],
  ['Jalón al pecho agarre neutro', 'Espalda'],
  ['Jalón al pecho agarre supino', 'Espalda'],
  ['Jalón unilateral en polea', 'Espalda'],
  ['Jalón en máquina', 'Espalda'],
  ['Remo en polea baja', 'Espalda'],
  ['Remo en máquina', 'Espalda'],
  ['Remo unilateral con mancuerna', 'Espalda'],
  ['Remo T', 'Espalda'],
  ['Pullover en polea', 'Espalda'],
  ['Encogimientos de hombros', 'Espalda'],

  // Piernas (19)
  ['Sentadilla', 'Piernas'],
  ['Sentadilla sin peso', 'Piernas'],
  ['Sentadilla búlgara', 'Piernas'],
  ['Sentadilla Hack', 'Piernas'],
  ['Sentadilla Goblet', 'Piernas'],
  ['Prensa de piernas', 'Piernas'],
  ['Prensa de piernas vertical', 'Piernas'],
  ['Peso muerto', 'Piernas'],
  ['Peso muerto rumano', 'Piernas'],
  ['Hip Thrust', 'Piernas'],
  ['Puente de glúteo', 'Piernas'],
  ['Zancadas', 'Piernas'],
  ['Extensión de pierna', 'Piernas'],
  ['Curl femoral tumbado', 'Piernas'],
  ['Curl femoral sentado', 'Piernas'],
  ['Sentadilla péndulo', 'Piernas'],
  ['Aductores en máquina', 'Piernas'],
  ['Elevación de talones de pie', 'Piernas'],
  ['Elevación de talones sentado', 'Piernas'],

  // Hombros (11)
  ['Press militar', 'Hombros'],
  ['Press Arnold', 'Hombros'],
  ['Press de hombros en máquina', 'Hombros'],
  ['Elevaciones laterales', 'Hombros'],
  ['Elevaciones laterales en polea', 'Hombros'],
  ['Elevaciones frontales', 'Hombros'],
  ['Elevaciones posteriores con mancuernas', 'Hombros'],
  ['Elevaciones posteriores en polea', 'Hombros'],
  ['Aperturas posteriores en máquina', 'Hombros'],
  ['Jalón a la cara', 'Hombros'],
  ['Flexiones en pica', 'Hombros'],

  // Bíceps (7)
  ['Curl de bíceps', 'Bíceps'],
  ['Curl martillo', 'Bíceps'],
  ['Curl con barra Z', 'Bíceps'],
  ['Curl en banco predicador', 'Bíceps'],
  ['Curl inclinado con mancuernas', 'Bíceps'],
  ['Curl en polea', 'Bíceps'],
  ['Curl concentrado', 'Bíceps'],

  // Tríceps (8)
  ['Fondos', 'Tríceps'],
  ['Fondos en banco', 'Tríceps'],
  ['Flexiones diamante', 'Tríceps'],
  ['Extensión de tríceps en polea', 'Tríceps'],
  ['Extensión de tríceps con cuerda', 'Tríceps'],
  ['Extensión sobre la cabeza en polea', 'Tríceps'],
  ['Press francés', 'Tríceps'],
  ['Copa de tríceps', 'Tríceps'],

  // Core (7)
  ['Plancha', 'Core'],
  ['Plancha lateral', 'Core'],
  ['Crunch en polea', 'Core'],
  ['Crunch abdominal', 'Core'],
  ['Elevación de piernas colgado', 'Core'],
  ['Abdominales en bicicleta', 'Core'],
  ['Rueda abdominal', 'Core'],
];

const CATALOG = new Set(BASE.map(([nombre]) => nombre));

/* El catálogo se reconoce por el nombre exacto. Lo demás lo creó el atleta. */
export function isCatalogExercise(nombre) {
  return CATALOG.has(String(nombre || '').trim());
}

export async function ensureSeed() {
  await sanitizeExercises();
  const all = await db.getAll('exercises').catch(() => []);
  const existing = new Set(all.map((e) => e.nombre.toLowerCase().trim()));
  for (const [nombre, grupo] of BASE) {
    if (!existing.has(nombre.toLowerCase().trim())) {
      try {
        await addExercise(nombre, grupo);
        existing.add(nombre.toLowerCase().trim());
      } catch (e) {
        /* Si ya existe o falla por restricción, se ignora */
      }
    }
  }
  await db.put('meta', { key: 'seeded', value: true }).catch(() => {});
}

export async function loadFixtures() {
  try {
    const res = await fetch('./fixtures/latest-backup.json');
    if (!res.ok) return false;
    const payload = await res.json();
    if (payload?.app !== 'brother-ft' || typeof payload.data !== 'object') {
      return false;
    }
    await db.restoreAll(payload.data);
    return true;
  } catch (err) {
    console.warn('Error cargando fixtures:', err);
    return false;
  }
}
