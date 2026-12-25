/* Nombres populares y sinónimos de gimnasio/casa para encontrar ejercicios sin memorizar
 * un nombre técnico. Módulo puro (sin DOM ni IndexedDB), usado por el buscador y por Bía. */
import { fold } from '../utils/text-match.js';

export const EXERCISE_ALIASES = {
  // Pecho
  'Press banca': ['bench press', 'press plano', 'pecho plano', 'banca plana'],
  'Press inclinado con mancuernas': ['incline dumbbell press', 'press inclinado mancuernas', 'pecho inclinado mancuernas'],
  'Press inclinado con barra': ['incline bench press', 'pecho inclinado barra', 'banco inclinado barra'],
  'Press plano con mancuernas': ['press con mancuernas', 'dumbbell bench press', 'press plano mancuernas', 'pecho plano mancuernas'],
  'Press declinado con barra': ['decline bench press', 'press declinado barra', 'pecho declinado barra', 'banco declinado barra'],
  'Press declinado con mancuernas': ['decline dumbbell press', 'press declinado mancuernas', 'pecho declinado mancuernas'],
  'Aperturas planas con mancuernas': ['aperturas con mancuernas', 'dumbbell fly', 'vuelos de pecho', 'cristos', 'aperturas mancuernas', 'aperturas planas'],
  'Aperturas inclinadas con mancuernas': ['incline dumbbell fly', 'aperturas inclinadas', 'aperturas banco inclinado', 'cristos inclinados', 'vuelos inclinados'],
  'Aperturas en máquina': ['maquina de aperturas', 'aperturas maquina', 'pec deck', 'peck deck', 'mariposa', 'contractora', 'maquina de pecho', 'chest fly'],
  'Cruce de poleas': ['cable fly', 'cable crossover', 'cruces', 'aperturas en polea'],
  'Press en poleas': ['cable chest press', 'empuje en polea', 'press de pecho en poleas'],
  'Press Hammer': ['hammer strength', 'press de pecho en maquina', 'press en maquina', 'chest press maquina', 'press sentado maquina', 'maquina de pecho'],
  'Flexiones': ['lagartijas', 'push ups', 'pushups', 'pechadas', 'flexiones de pecho', 'flexiones de brazos'],
  'Flexiones diamante': ['lagartijas diamante', 'diamond push ups', 'flexiones cerradas', 'flexiones triangulo'],
  'Flexiones inclinadas': ['lagartijas inclinadas', 'incline push ups', 'flexiones manos elevadas', 'flexiones principiante'],
  'Flexiones declinadas': ['lagartijas declinadas', 'decline push ups', 'flexiones pies elevados'],
  'Flexiones abiertas': ['lagartijas abiertas', 'wide push ups', 'flexiones anchas'],

  // Espalda
  'Dominadas': ['pull ups', 'pullups', 'barra fija', 'dominadas pronas'],
  'Dominadas supinas': ['chin ups', 'chinups', 'dominadas agarre supino', 'dominadas cerradas', 'dominadas biceps'],
  'Dominadas australianas': ['remo invertido', 'inverted row', 'australian pull ups', 'remo en barra baja'],
  'Remo con barra': ['barbell row', 'bent over row', 'remo inclinado barra'],
  'Jalón al pecho': ['lat pulldown', 'polea al pecho', 'jalon dorsal', 'polea alta espalda', 'jalon prono', 'jalon agarre prono', 'jalon agarre medio'],
  'Jalón al pecho agarre abierto': ['jalon abierto', 'jalon ancho', 'jalon agarre ancho', 'jalon prono abierto', 'wide grip pulldown'],
  'Jalón al pecho agarre cerrado': ['jalon cerrado', 'jalon con triangulo', 'jalon en v', 'jalon triangulo', 'close grip pulldown', 'v bar pulldown'],
  'Jalón al pecho agarre neutro': ['jalon neutro', 'jalon agarre neutro', 'jalon barra mag', 'jalon mag', 'neutral grip pulldown'],
  'Jalón al pecho agarre supino': ['jalon supino', 'jalon invertido', 'jalon agarre inverso', 'reverse grip pulldown', 'underhand pulldown'],
  'Jalón unilateral en polea': ['jalon a un brazo', 'jalon unilateral', 'jalon una mano', 'single arm pulldown', 'one arm lat pulldown'],
  'Jalón en máquina': ['jalon maquina', 'pulldown maquina', 'jalon hammer', 'machine pulldown', 'iso lateral pulldown'],
  'Remo en polea baja': ['remo gironda', 'remo sentado', 'seated cable row', 'polea baja'],
  'Remo en máquina': ['machine row', 'remo sentado maquina', 'remo apoyado', 'chest supported row'],
  'Remo unilateral con mancuerna': ['remo unilateral', 'remo con mancuerna', 'one arm row', 'remo serrucho', 'serrucho'],
  'Remo T': ['t bar row', 'barra t', 'remo en barra t', 'landmine row'],
  'Pullover en polea': ['straight arm pulldown', 'jalon brazos rectos', 'pull over polea'],
  'Encogimientos de hombros': ['shrugs', 'encogimientos', 'trapecio con mancuernas', 'trapecio con barra'],

  // Piernas
  'Sentadilla con barra': ['sentadilla', 'squat', 'back squat', 'sentadilla trasera', 'sentadilla barra'],
  'Sentadilla sin peso': ['sentadilla libre', 'air squat', 'bodyweight squat', 'sentadilla corporal', 'sentadillas en casa'],
  'Sentadilla con mancuernas': ['dumbbell squat', 'sentadilla mancuernas', 'sentadilla con mancuerna', 'squat mancuernas'],
  'Sentadilla búlgara': ['bulgarian split squat', 'bulgaras', 'zancada bulgara', 'split squat'],
  'Sentadilla Hack': ['hack squat', 'jaca', 'maquina hack'],
  'Sentadilla copa': ['sentadilla goblet', 'goblet squat', 'goblet', 'sentadilla de copa'],
  'Prensa de piernas': ['leg press', 'prensa 45', 'prensa inclinada'],
  'Prensa de piernas vertical': ['vertical leg press', 'prensa vertical'],
  'Peso muerto': ['deadlift', 'peso muerto convencional'],
  'Peso muerto rumano con barra': ['rdl barra', 'romanian deadlift barbell', 'peso muerto rumano barra', 'peso muerto piernas rigidas'],
  'Peso muerto rumano con mancuernas': ['rdl mancuernas', 'romanian deadlift dumbbell', 'peso muerto rumano mancuernas', 'rumano mancuernas'],
  'Hip Thrust': ['empuje de cadera', 'levantamiento de cadera', 'hip thrust con barra'],
  'Hip Thrust en máquina': ['hip thrust maquina', 'maquina de gluteo', 'empuje de cadera maquina', 'glute drive'],
  'Puente de glúteo': ['glute bridge', 'puente de cadera', 'puente gluteo', 'elevacion de cadera suelo'],
  'Zancadas': ['desplantes', 'estocadas', 'lunges', 'tijeras'],
  'Extensión de pierna': ['leg extension', 'sillon de cuadriceps', 'maquina de cuadriceps', 'extensiones de cuadriceps'],
  'Curl femoral tumbado': ['lying leg curl', 'femoral acostado', 'camilla femoral', 'curl de isquios'],
  'Curl femoral sentado': ['seated leg curl', 'femoral sentado', 'maquina femoral sentado'],
  'Sentadilla péndulo': ['pendulum squat', 'pendulo'],
  'Aductores en máquina': ['hip adduction', 'maquina de aductores', 'sillon aductores', 'entrepierna maquina'],
  'Elevación de talones de pie': ['standing calf raise', 'gemelos de pie', 'pantorrilla de pie', 'pantorrillas', 'elevacion de gemelos'],
  'Elevación de talones sentado': ['seated calf raise', 'gemelos sentado', 'pantorrilla sentado', 'soleo'],

  // Hombros
  'Press militar': ['overhead press', 'ohp', 'press hombro barra', 'militar barra'],
  'Press de hombros con mancuernas': ['dumbbell shoulder press', 'press hombro mancuernas', 'press hombros mancuernas', 'press militar mancuernas'],
  'Press Arnold': ['arnold press', 'press arnold mancuernas'],
  'Press de hombros en máquina': ['shoulder press maquina', 'press hombro maquina', 'maquina de hombros'],
  'Elevaciones laterales con mancuernas': ['elevaciones laterales', 'vuelos laterales', 'lateral raise', 'laterales mancuernas'],
  'Elevaciones laterales en polea': ['cable lateral raise', 'laterales en polea', 'vuelos en polea'],
  'Elevaciones frontales con mancuernas': ['elevaciones frontales', 'front raise', 'vuelos frontales', 'frontales mancuernas'],
  'Elevaciones posteriores con mancuernas': ['pajaros', 'rear delt fly', 'vuelos posteriores', 'vuelos posteriores mancuernas', 'elevaciones posteriores mancuernas', 'reverse fly'],
  'Elevaciones posteriores en polea': ['pajaros en polea', 'vuelos posteriores en polea', 'cruce de poleas posterior', 'cable rear delt fly', 'reverse cable fly'],
  'Aperturas posteriores en máquina': ['peck deck inverso', 'pec deck inverso', 'reverse pec deck', 'maquina de deltoides posterior', 'deltoides posterior en maquina', 'pajaros en maquina', 'reverse fly machine'],
  'Jalón a la cara': ['face pull', 'facepull', 'jalon facial'],
  'Flexiones en pica': ['pike push ups', 'lagartijas en pica', 'flexiones de hombro'],

  // Bíceps
  'Curl de bíceps con mancuernas': ['dumbbell curl', 'curl con mancuernas', 'curl mancuernas', 'biceps mancuernas'],
  'Curl de bíceps con barra': ['barbell curl', 'curl con barra', 'curl barra recta', 'curl barra', 'biceps barra'],
  'Curl martillo': ['hammer curl', 'martillo'],
  'Curl con barra Z': ['ez bar curl', 'barra ez', 'curl barra ez', 'curl barra w'],
  'Curl en banco predicador': ['preacher curl', 'curl scott', 'banco scott', 'predicador'],
  'Curl inclinado con mancuernas': ['incline dumbbell curl', 'curl banco inclinado'],
  'Curl en polea': ['cable curl', 'curl polea baja', 'biceps en polea'],
  'Curl concentrado': ['concentration curl', 'concentrado de biceps'],

  // Tríceps
  'Fondos': ['dips', 'paralelas', 'fondos en paralelas'],
  'Fondos en banco': ['bench dips', 'dips en banco', 'fondos en silla', 'fondos entre bancos'],
  'Extensión de tríceps en polea': ['extension de triceps', 'triceps pushdown', 'polea triceps', 'jalon de triceps', 'triceps en polea'],
  'Extensión de tríceps con cuerda': ['rope pushdown', 'cuerda triceps', 'triceps con soga', 'polea con cuerda'],
  'Extensión sobre la cabeza en polea': ['overhead cable extension', 'katana', 'triceps trasnuca polea'],
  'Press francés': ['skullcrusher', 'skull crusher', 'rompecraneos', 'extension acostado'],
  'Copa de tríceps': ['copa', 'overhead dumbbell extension', 'extension copa', 'triceps trasnuca mancuerna'],

  // Core
  'Plancha': ['plank', 'plancha abdominal', 'plancha isometrica'],
  'Plancha lateral': ['side plank', 'plancha de lado'],
  'Crunch en polea': ['cable crunch', 'abdominales en polea', 'crunch polea alta'],
  'Crunch abdominal': ['abdominales', 'crunches', 'encogimientos abdominales', 'sit ups'],
  'Elevación de piernas colgado': ['hanging leg raise', 'leg raises', 'elevacion de rodillas', 'abdomen colgado'],
  'Abdominales en bicicleta': ['bicycle crunch', 'bicicletas', 'crunch bicicleta'],
  'Rueda abdominal': ['ab wheel', 'ab roller', 'ruedita'],
};

const ALIAS_LOOKUP = new Map();
for (const [canonical, aliases] of Object.entries(EXERCISE_ALIASES)) {
  for (const a of aliases) {
    const key = fold(a);
    if (!ALIAS_LOOKUP.has(key)) ALIAS_LOOKUP.set(key, []);
    ALIAS_LOOKUP.get(key).push(canonical);
  }
}

/** Lista de nombres alternativos conocidos para un ejercicio del catálogo. */
export function aliasesFor(nombre) {
  return EXERCISE_ALIASES[String(nombre || '').trim()] || [];
}

/** Cadena normalizada para el buscador (nombre + sinónimos). */
export function searchTermsFor(nombre) {
  const list = aliasesFor(nombre);
  return fold(list.length ? `${nombre} ${list.join(' ')}` : nombre);
}

/** Nombres canónicos que coinciden exactamente con un alias dicho o escrito. */
export function canonicalsForAlias(spoken) {
  return ALIAS_LOOKUP.get(fold(spoken)) || [];
}
