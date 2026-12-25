/* Pruebas de exportación CSV y de importación desde Strong, Hevy, FitNotes y Bía CSV. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCsvRows, detectCsvFormat, parseExternalCsv, buildWorkoutsCsv } from '../js/services/csv-transfer.js';
import { BASE } from '../js/services/seed.js';

const BASE_EXS = BASE.map(([nombre, grupo], i) => ({ id: i + 1, nombre, grupo }));
const idOf = (nombre) => BASE_EXS.find((e) => e.nombre === nombre)?.id;

test('parseCsvRows maneja BOM, comillas escapadas y delimitador punto y coma', () => {
  const rows = parseCsvRows('\uFEFFDate;Workout Name;Exercise Name\r\n2026-12-10;"Push ""A""";Bench Press (Barbell)\r\n');
  assert.equal(rows.length, 2);
  assert.equal(rows[0][0], 'Date');
  assert.equal(rows[1][1], 'Push "A"');
});

test('importa CSV de Strong: mapea ejercicios en inglés, calentamientos W, RPE entero y segundos', () => {
  const csv = [
    'Date,Workout Name,Exercise Name,Set Order,Weight,Reps,Distance,Seconds,Notes,Workout Notes,RPE',
    '2026-12-10 09:00:00,Empuje,Bench Press (Barbell),W,40,10,0,0,,,',
    '2026-12-10 09:00:00,Empuje,Bench Press (Barbell),1,80,8,0,0,,,8',
    '2026-12-10 09:00:00,Empuje,Plank,1,0,0,0,60,,,9',
    '2026-12-10 09:00:00,Empuje,Landmine Press,1,30,10,0,0,,,8.5',
  ].join('\n');

  const res = parseExternalCsv(csv, BASE_EXS);
  assert.equal(res.format, 'strong');
  assert.equal(res.totalWorkouts, 1);
  assert.equal(res.totalSets, 4);
  assert.equal(res.newExercises.length, 1);
  assert.equal(res.newExercises[0].nombre, 'Landmine Press');

  const sets = res.workouts[0].sets;
  assert.equal(sets[0].exerciseId, idOf('Press banca'));
  assert.equal(sets[0].tipo, 'calentamiento');
  assert.equal(sets[1].peso, 80);
  assert.equal(sets[1].rpe, 8);
  assert.equal(sets[2].exerciseId, idOf('Plancha'));
  assert.equal(sets[2].segundos, 60);
  assert.equal(sets[3].rpe, undefined); // 8.5 no entra como RPE entero
});

test('importa CSV de Hevy con fechas en inglés y convierte weight_lbs a kg', () => {
  const csv = [
    'title,start_time,end_time,description,exercise_title,superset_id,exercise_notes,set_index,set_type,weight_lbs,reps,distance_km,duration_seconds,rpe',
    'Pull Day,"14 Dec 2026, 18:15","14 Dec 2026, 19:00",,Lat Pulldown (Cable),,,0,normal,110.23,10,,,8',
    'Pull Day,"14 Dec 2026, 18:15","14 Dec 2026, 19:00",,Hammer Curl (Dumbbell),,,0,warmup,22.05,12,,,',
  ].join('\n');

  const res = parseExternalCsv(csv, BASE_EXS);
  assert.equal(res.format, 'hevy');
  assert.equal(res.totalWorkouts, 1);
  assert.equal(res.workouts[0].fecha, '2026-12-14');
  assert.equal(res.workouts[0].sets[0].exerciseId, idOf('Jalón al pecho'));
  assert.equal(res.workouts[0].sets[0].peso, 50);
  assert.equal(res.workouts[0].sets[1].exerciseId, idOf('Curl martillo'));
  assert.equal(res.workouts[0].sets[1].tipo, 'calentamiento');
});

test('importa CSV de FitNotes agrupando por fecha y respetando categoría para ejercicios nuevos', () => {
  const csv = [
    'Date,Exercise,Category,Weight (kgs),Reps,Distance,Distance Unit,Time',
    '2026-12-12,Barbell Squat,Legs,100,5,,,',
    '2026-12-12,Zercher Squat,Legs,70,6,,,',
  ].join('\n');

  const res = parseExternalCsv(csv, BASE_EXS);
  assert.equal(res.format, 'fitnotes');
  assert.equal(res.totalWorkouts, 1);
  assert.equal(res.workouts[0].sets[0].exerciseId, idOf('Sentadilla con barra'));
  assert.equal(res.newExercises.length, 1);
  assert.deepEqual(res.newExercises[0], { nombre: 'Zercher Squat', grupo: 'Piernas' });
});

test('buildWorkoutsCsv exporta con BOM, neutraliza fórmulas Excel y hace ida y vuelta en Bía CSV', () => {
  const dump = {
    exercises: [
      { id: 1, nombre: 'Press banca', grupo: 'Pecho' },
      { id: 2, nombre: '=HYPERLINK("x")', grupo: 'Otro' },
    ],
    workouts: [{ id: 10, fecha: '2026-12-14', startedAt: 1700000000000, routineTitle: 'Empuje' }],
    sets: [
      { id: 100, workoutId: 10, exerciseId: 1, peso: 72.5, reps: 8, tipo: 'trabajo', rpe: 8, ts: 1700000010000 },
      { id: 101, workoutId: 10, exerciseId: 2, peso: 20, reps: 10, tipo: 'trabajo', ts: 1700000020000 },
    ],
  };

  const csv = buildWorkoutsCsv(dump);
  assert.ok(csv.startsWith('\uFEFFfecha,entreno,ejercicio,'));
  assert.ok(csv.includes("'=HYPERLINK("));

  const reimported = parseExternalCsv(csv, BASE_EXS);
  assert.equal(detectCsvFormat(parseCsvRows(csv)[0]), 'bia');
  assert.equal(reimported.format, 'bia');
  assert.equal(reimported.totalWorkouts, 1);
  assert.equal(reimported.totalSets, 2);
  assert.equal(reimported.workouts[0].sets[0].peso, 72.5);
  assert.equal(reimported.workouts[0].sets[0].rpe, 8);
});

test('parseExternalCsv rechaza CSV vacíos o de formato desconocido con mensaje claro', () => {
  assert.throws(() => parseExternalCsv('solo,una,fila'), /vacío/i);
  assert.throws(() => parseExternalCsv('foo,bar\n1,2'), /no reconocí el formato/i);
});
