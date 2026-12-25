import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  estimate1RM, adjusted1RM, rpeEnRango, volume, normalizeGrupo, muscleName, matchExercise,
  prFromSets, progressFromSets,
} from '../js/services/workouts.js';

test('1RM de Epley: una repetición es el peso', () => {
  assert.equal(estimate1RM(100, 1), 100);
  assert.equal(estimate1RM(100, 10), 100 * (1 + 10 / 30));
});

test('1RM ajustado solo con RPE entero de 6 a 10', () => {
  assert.equal(rpeEnRango(8), true);
  assert.equal(rpeEnRango(8.5), false);
  assert.equal(rpeEnRango(5), false);
  assert.equal(rpeEnRango(11), false);
  assert.equal(adjusted1RM(100, 5, 12), null);
  const r = adjusted1RM(100, 5, 8); // 5 reps + 2 en reserva = 7 efectivas
  assert.equal(r.value, 100 * (1 + 7 / 30));
  assert.equal(r.reliable, true);
  assert.equal(r.floor, false);
  assert.equal(adjusted1RM(100, 10, 6).reliable, false); // 14 efectivas
  assert.equal(adjusted1RM(100, 3, 6).floor, true);
});

test('volumen es peso por repeticiones', () => {
  assert.equal(volume([{ peso: 50, reps: 10 }, { peso: 60, reps: 5 }]), 800);
});

test('grupos musculares se normalizan y «Otro» no se muestra', () => {
  assert.equal(normalizeGrupo('triceps'), 'Tríceps');
  assert.equal(normalizeGrupo('Pectoral'), 'Pecho');
  assert.equal(normalizeGrupo(''), 'Otro');
  assert.equal(muscleName('Otro'), '');
  assert.equal(muscleName('espalda'), 'Espalda');
});

const LISTA = [
  { id: 1, nombre: 'Press banca', grupo: 'Pecho' },
  { id: 2, nombre: 'Aperturas', grupo: 'Pecho' },
  { id: 3, nombre: 'Copa', grupo: 'Tríceps' },
  { id: 4, nombre: 'Curl de bíceps', grupo: 'Bíceps' },
  { id: 5, nombre: 'Curl martillo', grupo: 'Bíceps' },
  { id: 6, nombre: 'Dominadas', grupo: 'Espalda' },
];

test('el ejercicio dicho se resuelve sin acentos ni mayúsculas', () => {
  assert.equal(matchExercise('PRESS BANCA', LISTA).exercise?.id, 1);
  assert.equal(matchExercise('curl de biceps', LISTA).exercise?.id, 4);
  assert.equal(matchExercise('dominada', LISTA).exercise?.id, 6); // singular
});

test('el músculo añadido al final no impide reconocerlo', () => {
  assert.equal(matchExercise('aperturas de pecho', LISTA).exercise?.id, 2);
  assert.equal(matchExercise('copa de tríceps', LISTA).exercise?.id, 3);
});

test('varios candidatos o ninguno no eligen por su cuenta', () => {
  assert.equal(matchExercise('curl', LISTA).status, 'many');
  assert.equal(matchExercise('sentadilla búlgara', LISTA).status, 'none');
  assert.equal(matchExercise('', LISTA).status, 'absent');
});

test('récords y progreso no cuentan calentamientos', () => {
  const sets = [
    { workoutId: 1, peso: 60, reps: 20, tipo: 'calentamiento' },
    { workoutId: 1, peso: 80, reps: 5, tipo: 'trabajo', rpe: 9 },
  ];
  const pr = prFromSets(sets);
  assert.equal(pr.maxReps, 5);
  assert.equal(pr.e1rmMax, estimate1RM(80, 5));
  const { sessions } = progressFromSets(sets, new Map([[1, '2026-11-18']]));
  assert.equal(sessions.length, 1);
  assert.equal(sessions[0].series, 1);
  assert.equal(sessions[0].e1rm, estimate1RM(80, 5));
  assert.equal(sessions[0].volumen, 400);
});

test('un día solo de calentamiento no es una sesión ni un récord', () => {
  const sets = [{ workoutId: 2, peso: 40, reps: 12, tipo: 'calentamiento' }];
  assert.deepEqual(prFromSets(sets), { maxPeso: 0, maxReps: 0, e1rmMax: 0 });
  assert.equal(progressFromSets(sets, new Map([[2, '2026-11-18']])).sessions.length, 0);
});

test('progressFromSets calcula series efectivas (RIR 0-3) y mejor serie de trabajo del día', () => {
  const sets = [
    { workoutId: 1, peso: 60, reps: 10, tipo: 'trabajo', rpe: 6 },
    { workoutId: 1, peso: 80, reps: 8, tipo: 'trabajo', rpe: 8 },
    { workoutId: 1, peso: 80, reps: 10, tipo: 'trabajo', rpe: 9 },
  ];
  const { sessions } = progressFromSets(sets, new Map([[1, '2026-12-10']]));
  assert.equal(sessions.length, 1);
  assert.equal(sessions[0].series, 3);
  assert.equal(sessions[0].efectivas, 2);
  assert.deepEqual(sessions[0].bestSet, { peso: 80, reps: 10, rpe: 9 });
});

test('matchExercise resuelve sinónimos populares de gimnasio y casa sin falsos positivos', () => {
  const catalog = [
    { id: 1, nombre: 'Flexiones', grupo: 'Pecho' },
    { id: 2, nombre: 'Aperturas en máquina', grupo: 'Pecho' },
    { id: 3, nombre: 'Jalón a la cara', grupo: 'Hombros' },
    { id: 4, nombre: 'Press francés', grupo: 'Tríceps' },
    { id: 5, nombre: 'Sentadilla búlgara', grupo: 'Piernas' },
  ];
  assert.equal(matchExercise('lagartijas', catalog).exercise?.id, 1);
  assert.equal(matchExercise('mariposa', catalog).exercise?.id, 2);
  assert.equal(matchExercise('máquina de aperturas', catalog).exercise?.id, 2);
  assert.equal(matchExercise('face pull', catalog).exercise?.id, 3);
  assert.equal(matchExercise('rompecráneos', catalog).exercise?.id, 4);
  assert.equal(matchExercise('búlgaras', catalog).exercise?.id, 5);
});
