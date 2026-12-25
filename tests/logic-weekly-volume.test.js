import { test } from 'node:test';
import assert from 'node:assert/strict';
import { weeklyVolumeFrom, groupForAnatomicalMuscle, filterByRange, spanDaysOf } from '../js/services/weekly-volume.js';

test('groupForAnatomicalMuscle mapea sinergistas reales y excluye estabilizadores puros', () => {
  assert.equal(groupForAnatomicalMuscle('tríceps braquial'), 'Tríceps');
  assert.equal(groupForAnatomicalMuscle('deltoides (porción anterior)'), 'Hombros');
  assert.equal(groupForAnatomicalMuscle('bíceps braquial'), 'Bíceps');
  assert.equal(groupForAnatomicalMuscle('glúteo mayor'), 'Piernas');
  assert.equal(groupForAnatomicalMuscle('trapecio (porción media)'), 'Espalda');
  assert.equal(groupForAnatomicalMuscle('trapecio (porción superior)'), null);
  assert.equal(groupForAnatomicalMuscle('pectoral menor (estabilizador escapular)'), null);
  assert.equal(groupForAnatomicalMuscle('bíceps braquial (estabilizador del codo)'), null);
  assert.equal(groupForAnatomicalMuscle('recto abdominal (estabilizador del tronco)'), null);
  assert.equal(groupForAnatomicalMuscle('oblicuos (estabilizador del tronco)'), null);
  assert.equal(groupForAnatomicalMuscle('tríceps braquial (cabeza larga, estabilizador del codo)'), null);
  assert.equal(groupForAnatomicalMuscle('dorsal ancho (estabilizador del hombro)'), null);
  assert.equal(groupForAnatomicalMuscle('serrato anterior'), null);
});

test('estabilizadores marcados en secundarios no inflan el volumen semanal indirecto', () => {
  const exercises = [
    { id: 1, nombre: 'Aperturas planas con mancuernas', grupo: 'Pecho' },
    { id: 2, nombre: 'Sentadilla copa', grupo: 'Piernas' },
    { id: 3, nombre: 'Flexiones', grupo: 'Pecho' },
    { id: 4, nombre: 'Pullover en polea', grupo: 'Espalda' },
    { id: 5, nombre: 'Rueda abdominal', grupo: 'Core' },
    { id: 6, nombre: 'Fondos en banco', grupo: 'Tríceps' },
  ];
  const workouts = [{ id: 10, fecha: '2026-12-14' }];
  const sets = [
    { workoutId: 10, exerciseId: 1, tipo: 'trabajo', peso: 14, reps: 12, rpe: 8 },
    { workoutId: 10, exerciseId: 1, tipo: 'trabajo', peso: 14, reps: 12, rpe: 9 },
    { workoutId: 10, exerciseId: 2, tipo: 'trabajo', peso: 20, reps: 10, rpe: 8 },
    { workoutId: 10, exerciseId: 3, tipo: 'trabajo', peso: 0, reps: 15, rpe: 8 },
    { workoutId: 10, exerciseId: 4, tipo: 'trabajo', peso: 25, reps: 12, rpe: 8 },
    { workoutId: 10, exerciseId: 5, tipo: 'trabajo', peso: 0, reps: 12, rpe: 8 },
    { workoutId: 10, exerciseId: 6, tipo: 'trabajo', peso: 0, reps: 12, rpe: 8 },
  ];
  const res = weeklyVolumeFrom(workouts, sets, exercises, '2026-12-14', 6);
  const pecho = res.grupos.find((g) => g.grupo === 'Pecho');
  const espalda = res.grupos.find((g) => g.grupo === 'Espalda');
  const triceps = res.grupos.find((g) => g.grupo === 'Tríceps');
  const biceps = res.grupos.find((g) => g.grupo === 'Bíceps');
  const core = res.grupos.find((g) => g.grupo === 'Core');
  assert.equal(pecho.directas, 3);
  assert.equal(pecho.indirectas, 0);
  assert.equal(espalda.directas, 1);
  assert.equal(espalda.indirectas, 0.5); // solo erector de Sentadilla copa, NO Rueda abdominal
  assert.equal(triceps.directas, 1);
  assert.equal(triceps.indirectas, 0.5); // solo Flexiones, NO Pullover en polea
  assert.equal(biceps, undefined);
  assert.equal(core.directas, 1);
  assert.equal(core.indirectas, 0); // ni Flexiones ni Sentadilla copa inflan Core
});

test('weeklyVolumeFrom cuenta series efectivas (RIR 0-3), directas e indirectas sin duplicar', () => {
  const exercises = [
    { id: 1, nombre: 'Press banca', grupo: 'Pecho' },
    { id: 2, nombre: 'Dominadas', grupo: 'Espalda' },
  ];
  const workouts = [
    { id: 10, fecha: '2026-12-08' }, // semana anterior (lunes 2026-12-07)
    { id: 11, fecha: '2026-12-14' }, // semana actual (lunes 2026-12-14)
  ];
  const sets = [
    // Semana anterior: 2 efectivas de pecho
    { workoutId: 10, exerciseId: 1, tipo: 'trabajo', peso: 80, reps: 8, rpe: 8 },
    { workoutId: 10, exerciseId: 1, tipo: 'trabajo', peso: 80, reps: 8, rpe: 9 },
    // Semana actual: 1 calentamiento (ignorado), 1 fácil (rpe 6), 1 sin esfuerzo, 3 efectivas de pecho + 2 de dominadas
    { workoutId: 11, exerciseId: 1, tipo: 'calentamiento', peso: 40, reps: 12, rpe: 6 },
    { workoutId: 11, exerciseId: 1, tipo: 'trabajo', peso: 70, reps: 10, rpe: 6 },
    { workoutId: 11, exerciseId: 1, tipo: 'trabajo', peso: 80, reps: 8 },
    { workoutId: 11, exerciseId: 1, tipo: 'trabajo', peso: 80, reps: 8, rpe: 7 },
    { workoutId: 11, exerciseId: 1, tipo: 'trabajo', peso: 80, reps: 8, rpe: 8 },
    { workoutId: 11, exerciseId: 1, tipo: 'trabajo', peso: 80, reps: 8, rpe: 10 },
    // Dominadas tiene bíceps braquial + braquial como secundarios → Bíceps debe sumar 0.5 una sola vez por serie (1.0 total)
    { workoutId: 11, exerciseId: 2, tipo: 'trabajo', peso: 0, reps: 8, rpe: 9 },
    { workoutId: 11, exerciseId: 2, tipo: 'trabajo', peso: 0, reps: 7, rpe: 10 },
  ];

  const res = weeklyVolumeFrom(workouts, sets, exercises, '2026-12-14', 6);
  assert.equal(res.actual.entrenos, 1);
  assert.equal(res.actual.efectivas, 5);
  assert.equal(res.actual.faciles, 1);
  assert.equal(res.actual.sinEsfuerzo, 1);
  assert.equal(res.anterior.efectivas, 2);
  assert.equal(res.adherencia.rachaSemanas, 2);
  assert.equal(res.adherencia.semanasActivas, 2);

  const pecho = res.grupos.find((g) => g.grupo === 'Pecho');
  assert.equal(pecho.directas, 3);
  assert.equal(pecho.prevDirectas, 2);
  assert.equal(pecho.indirectas, 0);
  assert.deepEqual(pecho.musculosDirectos, ['pectoral mayor (porción esternocostal)']);
  assert.deepEqual(pecho.ejerciciosDirectos, [{ nombre: 'Press banca', series: 3 }]);

  const triceps = res.grupos.find((g) => g.grupo === 'Tríceps');
  assert.equal(triceps.directas, 0);
  assert.equal(triceps.indirectas, 1.5); // 3 × 0.5
  assert.deepEqual(triceps.musculosIndirectos, ['tríceps braquial']);
  assert.deepEqual(triceps.ejerciciosIndirectos, [{ nombre: 'Press banca', series: 1.5 }]);

  const biceps = res.grupos.find((g) => g.grupo === 'Bíceps');
  assert.equal(biceps.directas, 0);
  assert.equal(biceps.indirectas, 1); // 2 × 0.5 (sin duplicar bíceps + braquial)
  assert.deepEqual(biceps.musculosIndirectos, ['bíceps braquial', 'braquial']);
});

test('racha semanal no se rompe si la semana actual aún no tiene entreno', () => {
  const workouts = [
    { id: 1, fecha: '2026-12-01' }, // sem 2026-11-30
    { id: 2, fecha: '2026-12-09' }, // sem 2026-12-07
  ];
  const res = weeklyVolumeFrom(workouts, [], [], '2026-12-14', 6);
  assert.equal(res.actual.entrenos, 0);
  assert.equal(res.adherencia.rachaSemanas, 2);
});

test('filterByRange y spanDaysOf recortan ventanas 3M/6M/1A/Todo sin dejar vacías', () => {
  const items = [
    { fecha: '2025-01-01', v: 1 },
    { fecha: '2025-09-01', v: 2 },
    { fecha: '2026-04-01', v: 3 },
    { fecha: '2026-10-01', v: 4 },
    { fecha: '2026-12-14', v: 5 },
  ];
  assert.equal(spanDaysOf(items), 712);
  assert.equal(filterByRange(items, 'all').length, 5);
  assert.equal(filterByRange(items, '1a').length, 3);
  assert.equal(filterByRange(items, '6m').length, 2);
  assert.equal(filterByRange(items, '3m').length, 2);
});
