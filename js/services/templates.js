/* Plantillas científicas iniciales y cola de rotación A → B → C (función pura, sin DOM ni base).
 * Todos los ejercicios pertenecen al catálogo BASE (seed.js) y se validan contra ANATOMY y
 * weeklyVolumeFrom() en tests/logic-templates.test.js. */

export const TEMPLATES = [
  {
    id: 'full-body',
    name: 'Full Body',
    freqLabel: '2–3 días / sem',
    summary: 'Cuerpo completo en cada sesión. Ideal para empezar o entrenar 3 días manteniendo frecuencia alta.',
    weeklySessions: 3,
    sessions: [
      {
        code: 'A',
        name: 'Cuerpo completo A',
        exercises: [
          { nombre: 'Sentadilla con barra', series: 3 },
          { nombre: 'Press banca', series: 3 },
          { nombre: 'Remo en polea baja', series: 3 },
          { nombre: 'Press militar', series: 3 },
          { nombre: 'Curl femoral sentado', series: 3 },
          { nombre: 'Plancha', series: 2 },
        ],
      },
      {
        code: 'B',
        name: 'Cuerpo completo B',
        exercises: [
          { nombre: 'Peso muerto rumano con barra', series: 3 },
          { nombre: 'Press inclinado con mancuernas', series: 3 },
          { nombre: 'Jalón al pecho', series: 3 },
          { nombre: 'Prensa de piernas', series: 3 },
          { nombre: 'Elevaciones laterales con mancuernas', series: 3 },
          { nombre: 'Curl de bíceps con mancuernas', series: 2 },
          { nombre: 'Extensión sobre la cabeza en polea', series: 2 },
        ],
      },
    ],
  },
  {
    id: 'torso-pierna',
    name: 'Torso / Pierna',
    freqLabel: '4 días / sem',
    summary: 'Equilibrio clásico de frecuencia 2× por músculo con recuperación clara entre tren superior e inferior.',
    weeklySessions: 4,
    sessions: [
      {
        code: 'A',
        name: 'Torso',
        exercises: [
          { nombre: 'Press banca', series: 3 },
          { nombre: 'Remo con barra', series: 3 },
          { nombre: 'Press inclinado con mancuernas', series: 3 },
          { nombre: 'Jalón al pecho', series: 3 },
          { nombre: 'Elevaciones laterales con mancuernas', series: 3 },
          { nombre: 'Curl de bíceps con mancuernas', series: 2 },
          { nombre: 'Extensión sobre la cabeza en polea', series: 2 },
        ],
      },
      {
        code: 'B',
        name: 'Pierna y Core',
        exercises: [
          { nombre: 'Sentadilla con barra', series: 3 },
          { nombre: 'Peso muerto rumano con barra', series: 3 },
          { nombre: 'Prensa de piernas', series: 3 },
          { nombre: 'Curl femoral sentado', series: 3 },
          { nombre: 'Elevación de talones de pie', series: 3 },
          { nombre: 'Crunch en polea', series: 3 },
        ],
      },
    ],
  },
  {
    id: 'ppl',
    name: 'Empuje / Tirón / Pierna',
    freqLabel: '4–6 días / sem',
    summary: 'Sesiones cortas y enfocadas por patrón de movimiento. La rotación evita saltarte siempre el mismo grupo.',
    weeklySessions: 6,
    sessions: [
      {
        code: 'A',
        name: 'Empuje',
        exercises: [
          { nombre: 'Press banca', series: 3 },
          { nombre: 'Press inclinado con mancuernas', series: 3 },
          { nombre: 'Press militar', series: 3 },
          { nombre: 'Elevaciones laterales con mancuernas', series: 3 },
          { nombre: 'Extensión sobre la cabeza en polea', series: 3 },
        ],
      },
      {
        code: 'B',
        name: 'Tirón',
        exercises: [
          { nombre: 'Jalón al pecho', series: 3 },
          { nombre: 'Remo en polea baja', series: 3 },
          { nombre: 'Remo unilateral con mancuerna', series: 3 },
          { nombre: 'Jalón a la cara', series: 3 },
          { nombre: 'Curl de bíceps con mancuernas', series: 3 },
        ],
      },
      {
        code: 'C',
        name: 'Pierna y Core',
        exercises: [
          { nombre: 'Sentadilla con barra', series: 3 },
          { nombre: 'Peso muerto rumano con barra', series: 3 },
          { nombre: 'Extensión de pierna', series: 3 },
          { nombre: 'Curl femoral sentado', series: 3 },
          { nombre: 'Elevación de talones de pie', series: 3 },
          { nombre: 'Crunch en polea', series: 3 },
        ],
      },
    ],
  },
  {
    id: 'casa',
    name: 'En casa · Sin máquinas',
    freqLabel: '3–4 días / sem',
    summary: 'Calistenia y peso corporal equilibrado para entrenar sin gimnasio (puedes sustituir cualquier ejercicio hoy).',
    weeklySessions: 4,
    sessions: [
      {
        code: 'A',
        name: 'Casa A',
        exercises: [
          { nombre: 'Flexiones', series: 3 },
          { nombre: 'Dominadas australianas', series: 3 },
          { nombre: 'Sentadilla sin peso', series: 3 },
          { nombre: 'Flexiones en pica', series: 3 },
          { nombre: 'Plancha', series: 3 },
        ],
      },
      {
        code: 'B',
        name: 'Casa B',
        exercises: [
          { nombre: 'Sentadilla búlgara', series: 3 },
          { nombre: 'Flexiones declinadas', series: 3 },
          { nombre: 'Dominadas', series: 3 },
          { nombre: 'Puente de glúteo', series: 3 },
          { nombre: 'Flexiones diamante', series: 3 },
        ],
      },
    ],
  },
];

export function getTemplate(id) {
  return TEMPLATES.find((t) => t.id === id) || null;
}

export function sessionTotalSets(session) {
  return (session?.exercises || []).reduce((sum, ex) => sum + (ex.series || 0), 0);
}

/**
 * Devuelve { template, session, index, total } para un plan activo { templateId, nextIndex },
 * o null si el plan no existe o está desactivado.
 */
export function currentPlanSession(plan, overrideIndex = null) {
  if (!plan?.templateId) return null;
  const template = getTemplate(plan.templateId);
  if (!template || !template.sessions.length) return null;
  const total = template.sessions.length;
  const raw = overrideIndex != null ? overrideIndex : (plan.nextIndex ?? 0);
  const index = ((Number(raw) || 0) % total + total) % total;
  return { template, session: template.sessions[index], index, total };
}

/**
 * Al terminar una sesión de plantilla, avanza el puntero al siguiente hueco de la rotación.
 * Si el atleta entrenó manualmente otra letra (ej. C en lugar de B), avanza desde esa (C → A).
 */
export function advancePlan(plan, completedIndex = null) {
  const cur = currentPlanSession(plan, completedIndex);
  if (!cur) return null;
  return {
    templateId: cur.template.id,
    nextIndex: (cur.index + 1) % cur.total,
  };
}

/**
 * Resuelve los ejercicios de una sesión de plantilla contra los ejercicios reales en la base.
 * Devuelve { exerciseIds: number[], plannedCounts: Record<number, number> }.
 */
export function resolveTemplateSession(session, exercises = []) {
  const byName = new Map(exercises.map((e) => [e.nombre.toLowerCase().trim(), e]));
  const exerciseIds = [];
  const plannedCounts = {};
  for (const item of session?.exercises || []) {
    const match = byName.get(item.nombre.toLowerCase().trim());
    if (!match) continue;
    exerciseIds.push(match.id);
    plannedCounts[match.id] = item.series;
  }
  return { exerciseIds, plannedCounts };
}
