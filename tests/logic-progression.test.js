/* Pruebas de señal de progresión en Entreno y sustitución de ejercicio en rutina activa. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { progressionCue, rirOfSet } from '../js/services/progression.js';
import { swapRoutineExercise } from '../js/services/session-plan.js';

test('rirOfSet lee rpe entero (6–10) o rir directo y rechaza valores inválidos', () => {
  assert.equal(rirOfSet({ rpe: 8 }), 2);
  assert.equal(rirOfSet({ rpe: 10 }), 0);
  assert.equal(rirOfSet({ rpe: 6 }), 4);
  assert.equal(rirOfSet({ rir: 3 }), 3);
  assert.equal(rirOfSet({ rpe: 8.5 }), null);
  assert.equal(rirOfSet({ rpe: 5 }), null);
  assert.equal(rirOfSet({}), null);
});

test('progressionCue exige al menos 2 series de trabajo con esfuerzo y margen RIR ≥ 2', () => {
  assert.equal(progressionCue([{ peso: 60, reps: 10, tipo: 'trabajo', rpe: 8 }]), null);
  assert.equal(progressionCue([
    { peso: 40, reps: 12, tipo: 'calentamiento' },
    { peso: 60, reps: 10, tipo: 'trabajo', rpe: 8 },
  ]), null);
  assert.equal(progressionCue([
    { peso: 60, reps: 10, tipo: 'trabajo', rpe: 8 },
    { peso: 60, reps: 10, tipo: 'trabajo', rpe: 9 },
  ]), null);
  assert.equal(progressionCue([
    { peso: 60, reps: 10, tipo: 'trabajo', rpe: 8 },
    { peso: 60, reps: 10, tipo: 'trabajo' },
  ]), null);
});

test('progressionCue sugiere subir carga o reps según unidad, peso corporal y tiempo', () => {
  const workKg = [
    { peso: 40, reps: 12, tipo: 'calentamiento' },
    { peso: 70, reps: 8, tipo: 'trabajo', rpe: 8 },
    { peso: 70, reps: 8, tipo: 'trabajo', rpe: 7 },
  ];
  assert.match(progressionCue(workKg, { unidad: 'kg' }), /\+2,5 kg/);
  assert.match(progressionCue(workKg, { unidad: 'lb' }), /\+5 lb/);

  const bwNoLoad = [
    { peso: 0, reps: 10, tipo: 'trabajo', rpe: 8 },
    { peso: 0, reps: 10, tipo: 'trabajo', rpe: 8 },
  ];
  assert.match(progressionCue(bwNoLoad, { corporal: true }), /añadir peso/);

  const bwLoad = [
    { peso: 10, reps: 8, tipo: 'trabajo', rpe: 8 },
    { peso: 10, reps: 8, tipo: 'trabajo', rpe: 8 },
  ];
  assert.match(progressionCue(bwLoad, { corporal: true, unidad: 'kg' }), /\+2,5 kg de peso añadido/);

  const timed = [
    { peso: 0, reps: 0, segundos: 45, tipo: 'trabajo', rpe: 8 },
    { peso: 0, reps: 0, segundos: 45, tipo: 'trabajo', rpe: 8 },
  ];
  assert.match(progressionCue(timed, { corporal: true, timed: true }), /10 s de reserva.*\+5–10 s/);
});

test('swapRoutineExercise cambia el ejercicio en su hueco sin duplicar ni alterar el orden del resto', () => {
  assert.deepEqual(swapRoutineExercise([1, 2, 3, 4], 2, 9), [1, 9, 3, 4]);
  assert.deepEqual(swapRoutineExercise([1, 2, 3, 4], 2, 4), [1, 4, 3]);
  assert.deepEqual(swapRoutineExercise([1, 2, 3], 2, 2), [1, 2, 3]);
  assert.deepEqual(swapRoutineExercise([1, 2, 3], 99, 5), [1, 2, 3]);
});
