/* Auditoría científica y funcional de las plantillas iniciales y la rotación A → B → C. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TEMPLATES, getTemplate, sessionTotalSets, currentPlanSession, advancePlan, resolveTemplateSession,
} from '../js/services/templates.js';
import { BASE } from '../js/services/seed.js';
import { muscleAnatomy } from '../js/services/anatomy.js';
import { weeklyVolumeFrom } from '../js/services/weekly-volume.js';

const BASE_EXERCISES = BASE.map(([nombre, grupo], i) => ({ id: i + 1, nombre, grupo }));
const BASE_MAP = new Map(BASE_EXERCISES.map((e) => [e.nombre, e]));

test('todas las plantillas usan ejercicios existentes en BASE, con ficha anatómica y sin duplicados por sesión', () => {
  assert.ok(TEMPLATES.length >= 4);
  for (const tpl of TEMPLATES) {
    assert.ok(tpl.sessions.length >= 2, `${tpl.id} debe tener al menos 2 sesiones`);
    for (const s of tpl.sessions) {
      const seen = new Set();
      for (const item of s.exercises) {
        assert.ok(BASE_MAP.has(item.nombre), `Falta en BASE: ${item.nombre} (${tpl.id}/${s.code})`);
        assert.ok(muscleAnatomy(item.nombre), `Falta ficha anatómica: ${item.nombre}`);
        assert.ok(item.series >= 2 && item.series <= 5, `Series fuera de rango en ${item.nombre}: ${item.series}`);
        assert.ok(!seen.has(item.nombre), `Ejercicio duplicado en ${tpl.id}/${s.code}: ${item.nombre}`);
        seen.add(item.nombre);
      }
      const total = sessionTotalSets(s);
      assert.ok(total >= 12 && total <= 22, `Sesión ${tpl.id}/${s.code} con ${total} series fuera de 12–22`);
    }
  }
});

test('auditoría científica: una semana típica de cada plantilla cumple volumen efectivo saludable en grupos grandes', () => {
  const days = ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12'];
  for (const tpl of TEMPLATES) {
    const workouts = [];
    const sets = [];
    let setId = 1;
    for (let i = 0; i < tpl.weeklySessions; i++) {
      const session = tpl.sessions[i % tpl.sessions.length];
      const wId = i + 1;
      workouts.push({ id: wId, fecha: days[i], finishedAt: 1 });
      for (const item of session.exercises) {
        const ex = BASE_MAP.get(item.nombre);
        for (let k = 0; k < item.series; k++) {
          sets.push({ id: setId++, workoutId: wId, exerciseId: ex.id, peso: 50, reps: 10, tipo: 'trabajo', rpe: 8 });
        }
      }
    }
    const vol = weeklyVolumeFrom(workouts, sets, BASE_EXERCISES, '2026-12-13');
    const byGroup = new Map(vol.grupos.map((g) => [g.grupo, g]));

    for (const major of ['Pecho', 'Espalda', 'Piernas']) {
      const g = byGroup.get(major);
      assert.ok(g && g.directas >= 6, `${tpl.id}: ${major} debería tener ≥ 6 directas/sem (tuvo ${g?.directas || 0})`);
      assert.ok(g.directas <= 30, `${tpl.id}: ${major} supera 30 directas/sem (${g.directas})`);
    }
    assert.ok((byGroup.get('Hombros')?.directas || 0) >= 6, `${tpl.id}: Hombros sin estímulo directo suficiente`);
  }
});

test('rotación A → B → C avanza en orden, respeta saltos manuales y envuelve al inicio', () => {
  const plan = { templateId: 'ppl', nextIndex: 0 };
  assert.equal(currentPlanSession(plan).session.code, 'A');

  const p1 = advancePlan(plan);
  assert.deepEqual(p1, { templateId: 'ppl', nextIndex: 1 });
  assert.equal(currentPlanSession(p1).session.code, 'B');

  const p2 = advancePlan(p1);
  assert.deepEqual(p2, { templateId: 'ppl', nextIndex: 2 });
  assert.equal(currentPlanSession(p2).session.code, 'C');

  const p3 = advancePlan(p2);
  assert.deepEqual(p3, { templateId: 'ppl', nextIndex: 0 });
  assert.equal(currentPlanSession(p3).session.code, 'A');

  // Si tocaba A (0) pero el atleta eligió B (1), avanza a C (2)
  assert.deepEqual(advancePlan(plan, 1), { templateId: 'ppl', nextIndex: 2 });
  assert.equal(currentPlanSession({ templateId: 'no-existe', nextIndex: 0 }), null);
  assert.equal(advancePlan(null), null);
});

test('resolveTemplateSession traduce nombres del catálogo a ids y series objetivo', () => {
  const ppl = getTemplate('ppl');
  const { exerciseIds, plannedCounts } = resolveTemplateSession(ppl.sessions[0], BASE_EXERCISES);
  assert.equal(exerciseIds.length, ppl.sessions[0].exercises.length);
  for (const id of exerciseIds) {
    assert.equal(plannedCounts[id], 3);
  }
});
