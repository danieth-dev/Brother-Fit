import test from 'node:test';
import assert from 'node:assert/strict';
import { BASE } from '../js/services/seed.js';
import { resolveSpokenExercise, cleanSpokenExercise, phonetic } from '../js/services/voice-exercise.js';

const CATALOG = BASE.map(([nombre, grupo], i) => ({ id: i + 1, nombre, grupo }));
const byName = (name) => CATALOG.find((e) => e.nombre === name);

test('cleanSpokenExercise quita muletillas y corrige errores obvios de dictado', () => {
  assert.equal(cleanSpokenExercise('Ponme press banca'), 'press banca');
  assert.equal(cleanSpokenExercise('Vamos a hacer el jalón cerrado'), 'jalon cerrado');
  assert.equal(cleanSpokenExercise('Siguiente ejercicio: flexiones'), 'flexiones');
  assert.equal(cleanSpokenExercise('tres banca'), 'press banca');
  assert.equal(cleanSpokenExercise('aberturas de pecho'), 'aperturas de pecho');
  assert.equal(cleanSpokenExercise('cul martillo'), 'curl martillo');
});

test('phonetic unifica equivalencias de sonido del español', () => {
  assert.equal(phonetic('Press'), phonetic('pres'));
  assert.equal(phonetic('Sentadilla'), phonetic('sentadiya'));
  assert.equal(phonetic('Peck Deck'), phonetic('pec dec'));
  assert.equal(phonetic('Elevaciones'), phonetic('elebasiones'));
});

test('dictado exacto y directo: 100 % de acierto en ejercicios frecuentes', () => {
  const cases = [
    ['flexiones', 'Flexiones'],
    ['press banca', 'Press banca'],
    ['sentadilla', 'Sentadilla con barra'],
    ['sentadilla con barra', 'Sentadilla con barra'],
    ['dominadas', 'Dominadas'],
    ['fondos', 'Fondos'],
    ['plancha', 'Plancha'],
    ['peso muerto', 'Peso muerto'],
    ['peso muerto rumano con barra', 'Peso muerto rumano con barra'],
    ['peso muerto rumano con mancuernas', 'Peso muerto rumano con mancuernas'],
    ['sentadilla con mancuernas', 'Sentadilla con mancuernas'],
    ['sentadilla copa', 'Sentadilla copa'],
    ['hip thrust', 'Hip Thrust'],
    ['hip thrust en máquina', 'Hip Thrust en máquina'],
    ['press de hombros con mancuernas', 'Press de hombros con mancuernas'],
    ['zancadas', 'Zancadas'],
    ['press militar', 'Press militar'],
    ['curl martillo', 'Curl martillo'],
    ['press francés', 'Press francés'],
    ['copa', 'Copa de tríceps'],
    ['copa de tríceps', 'Copa de tríceps'],
    ['rueda abdominal', 'Rueda abdominal'],
    ['jalón al pecho', 'Jalón al pecho'],
    ['jalón al pecho agarre cerrado', 'Jalón al pecho agarre cerrado'],
    ['jalón al pecho agarre abierto', 'Jalón al pecho agarre abierto'],
    ['jalón al pecho agarre neutro', 'Jalón al pecho agarre neutro'],
    ['jalón al pecho agarre supino', 'Jalón al pecho agarre supino'],
    ['press inclinado con mancuernas', 'Press inclinado con mancuernas'],
    ['press inclinado con barra', 'Press inclinado con barra'],
    ['press declinado con barra', 'Press declinado con barra'],
    ['press declinado con mancuernas', 'Press declinado con mancuernas'],
    ['curl de bíceps con mancuernas', 'Curl de bíceps con mancuernas'],
    ['curl de bíceps con barra', 'Curl de bíceps con barra'],
    ['aperturas planas con mancuernas', 'Aperturas planas con mancuernas'],
    ['aperturas inclinadas con mancuernas', 'Aperturas inclinadas con mancuernas'],
    ['elevaciones posteriores con mancuernas', 'Elevaciones posteriores con mancuernas'],
    ['elevaciones posteriores en polea', 'Elevaciones posteriores en polea'],
    ['aperturas posteriores en máquina', 'Aperturas posteriores en máquina'],
  ];
  for (const [spoken, expected] of cases) {
    const r = resolveSpokenExercise(spoken, CATALOG);
    assert.equal(r.status, 'match', `«${spoken}» debía ser match, fue ${r.status} (candidatos: ${r.candidates.map((c) => c.nombre).join(', ')})`);
    assert.equal(r.exercise.nombre, expected, `«${spoken}»`);
  }
});

test('sinónimos coloquiales de gimnasio y casa aciertan directo', () => {
  const cases = [
    ['lagartijas', 'Flexiones'],
    ['pecho plano', 'Press banca'],
    ['mariposa', 'Aperturas en máquina'],
    ['máquina de aperturas', 'Aperturas en máquina'],
    ['aperturas en máquina', 'Aperturas en máquina'],
    ['cristos', 'Aperturas planas con mancuernas'],
    ['aperturas inclinadas', 'Aperturas inclinadas con mancuernas'],
    ['jalón con triángulo', 'Jalón al pecho agarre cerrado'],
    ['jalón a un brazo', 'Jalón unilateral en polea'],
    ['remo serrucho', 'Remo unilateral con mancuerna'],
    ['sentadilla libre', 'Sentadilla sin peso'],
    ['sentadilla goblet', 'Sentadilla copa'],
    ['press de pecho en máquina', 'Press Hammer'],
    ['extensión de tríceps en polea', 'Extensión de tríceps en polea'],
    ['búlgaras', 'Sentadilla búlgara'],
    ['sillón de cuádriceps', 'Extensión de pierna'],
    ['rompecráneos', 'Press francés'],
    ['banco scott', 'Curl en banco predicador'],
    ['vuelos laterales', 'Elevaciones laterales con mancuernas'],
    ['elevaciones laterales', 'Elevaciones laterales con mancuernas'],
    ['elevaciones frontales', 'Elevaciones frontales con mancuernas'],
    ['curl con barra', 'Curl de bíceps con barra'],
    ['curl con mancuernas', 'Curl de bíceps con mancuernas'],
    ['pájaros', 'Elevaciones posteriores con mancuernas'],
    ['pájaros en polea', 'Elevaciones posteriores en polea'],
    ['peck deck inverso', 'Aperturas posteriores en máquina'],
    ['face pull', 'Jalón a la cara'],
    ['barra z', 'Curl con barra Z'],
    ['gemelos sentado', 'Elevación de talones sentado'],
    ['gemelos de pie', 'Elevación de talones de pie'],
    ['cuerda de tríceps', 'Extensión de tríceps con cuerda'],
    ['paralelas', 'Fondos'],
    ['desplantes', 'Zancadas'],
  ];
  for (const [spoken, expected] of cases) {
    const r = resolveSpokenExercise(spoken, CATALOG);
    assert.equal(r.status, 'match', `«${spoken}» debía ser match, fue ${r.status}`);
    assert.equal(r.exercise.nombre, expected, `«${spoken}»`);
  }
});

test('errores fonéticos reales de STT de Android en español y anglicismos aciertan', () => {
  const cases = [
    ['tres banca', 'Press banca'],
    ['pec dec', 'Aperturas en máquina'],
    ['pek dek', 'Aperturas en máquina'],
    ['hip tras', 'Hip Thrust'],
    ['giptras', 'Hip Thrust'],
    ['feis pul', 'Jalón a la cara'],
    ['cul martillo', 'Curl martillo'],
    ['aberturas con mancuernas', 'Aperturas planas con mancuernas'],
    ['aberturas en maquina', 'Aperturas en máquina'],
    ['sentadiya bulgara', 'Sentadilla búlgara'],
    ['extencion de pierna', 'Extensión de pierna'],
    ['press jamer', 'Press Hammer'],
    ['pulover en polea', 'Pullover en polea'],
    ['press arnol', 'Press Arnold'],
    ['cranch en polea', 'Crunch en polea'],
    ['barra zeta', 'Curl con barra Z'],
    ['remo te', 'Remo T'],
  ];
  for (const [spoken, expected] of cases) {
    const r = resolveSpokenExercise(spoken, CATALOG);
    assert.equal(r.status, 'match', `«${spoken}» debía ser match, fue ${r.status} (top: ${r.candidates[0]?.nombre})`);
    assert.equal(r.exercise.nombre, expected, `«${spoken}»`);
  }
});

test('frases naturales con muletillas y músculo extra aciertan directo', () => {
  const cases = [
    ['ponme flexiones', 'Flexiones'],
    ['vamos a hacer press inclinado con mancuernas', 'Press inclinado con mancuernas'],
    ['siguiente ejercicio jalón cerrado', 'Jalón al pecho agarre cerrado'],
    ['quiero hacer aperturas con mancuernas', 'Aperturas planas con mancuernas'],
    ['ponme máquina de aperturas', 'Aperturas en máquina'],
    ['cambia a peso muerto rumano con barra', 'Peso muerto rumano con barra'],
    ['toca curl de bíceps con mancuernas', 'Curl de bíceps con mancuernas'],
  ];
  for (const [spoken, expected] of cases) {
    const r = resolveSpokenExercise(spoken, CATALOG);
    assert.equal(r.status, 'match', `«${spoken}» debía ser match, fue ${r.status}`);
    assert.equal(r.exercise.nombre, expected, `«${spoken}»`);
  }
});

test('múltiples hipótesis de Android rescatan el ejercicio cuando la #1 viene mal transcrita', () => {
  const r1 = resolveSpokenExercise(['tres blanca', 'press banca', 'pres blanca'], CATALOG);
  assert.equal(r1.status, 'match');
  assert.equal(r1.exercise.nombre, 'Press banca');

  const r2 = resolveSpokenExercise(['hit trust', 'hip thrust'], CATALOG);
  assert.equal(r2.status, 'match');
  assert.equal(r2.exercise.nombre, 'Hip Thrust');

  const r3 = resolveSpokenExercise(['curso martillo', 'curl martillo'], CATALOG);
  assert.equal(r3.status, 'match');
  assert.equal(r3.exercise.nombre, 'Curl martillo');
});

test('casos ambiguos NUNCA eligen a ciegas: devuelven ambiguous con candidatos relevantes', () => {
  const ambiguousCases = [
    ['press inclinado', ['Press inclinado con mancuernas', 'Press inclinado con barra']],
    ['press declinado', ['Press declinado con barra', 'Press declinado con mancuernas']],
    ['peso muerto rumano', ['Peso muerto rumano con barra', 'Peso muerto rumano con mancuernas']],
    ['press de hombros', ['Press de hombros con mancuernas', 'Press de hombros en máquina']],
    ['curl de bíceps', ['Curl de bíceps con mancuernas', 'Curl de bíceps con barra']],
    ['aperturas', ['Aperturas planas con mancuernas', 'Aperturas inclinadas con mancuernas', 'Aperturas en máquina']],
    ['elevaciones posteriores', ['Elevaciones posteriores con mancuernas', 'Elevaciones posteriores en polea']],
    ['jalón', ['Jalón al pecho']],
    ['curl femoral', ['Curl femoral tumbado', 'Curl femoral sentado']],
    ['remo', ['Remo con barra', 'Remo en máquina']],
    ['curl', ['Curl de bíceps con mancuernas', 'Curl martillo']],
    ['elevación de talones', ['Elevación de talones de pie', 'Elevación de talones sentado']],
  ];
  for (const [spoken, mustInclude] of ambiguousCases) {
    const r = resolveSpokenExercise(spoken, CATALOG);
    assert.equal(r.status, 'ambiguous', `«${spoken}» debía ser ambiguous, fue ${r.status} (${r.exercise?.nombre || ''})`);
    const names = r.candidates.map((c) => c.nombre);
    for (const expected of mustInclude) {
      assert.ok(names.includes(expected), `«${spoken}» debía incluir «${expected}» en [${names.join(', ')}]`);
    }
  }
});

test('desempate contextual ordena primero el ejercicio de la rutina sin adivinar en silencio', () => {
  const barra = byName('Press inclinado con barra');
  const r = resolveSpokenExercise('press inclinado', CATALOG, { routineIds: [barra.id] });
  assert.equal(r.status, 'ambiguous');
  assert.equal(r.candidates[0].nombre, 'Press inclinado con barra');
});

test('ruido o frases sin ejercicio devuelven none y jamás cambian de ejercicio', () => {
  const noiseCases = [
    '',
    '   ',
    'hola qué tal',
    'pon música',
    'cuánto falta de descanso',
    'agua fría',
    'buenos días con barra',
    'mañana vamos al parque',
  ];
  for (const spoken of noiseCases) {
    const r = resolveSpokenExercise(spoken, CATALOG);
    assert.equal(r.status, 'none', `«${spoken}» debía ser none, fue ${r.status} (${r.exercise?.nombre || r.candidates[0]?.nombre || ''})`);
  }
});

test('ejercicios propios del atleta también se reconocen por voz', () => {
  const withOwn = [...CATALOG, { id: 999, nombre: 'Buenos días con barra', grupo: 'Piernas' }];
  const r = resolveSpokenExercise('ponme buenos días con barra', withOwn);
  assert.equal(r.status, 'match');
  assert.equal(r.exercise.id, 999);
});
