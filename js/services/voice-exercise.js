/* Motor puro de reconocimiento de ejercicio por voz (sin DOM ni IndexedDB).
 * Evalúa múltiples hipótesis del dictado, aplica normalización fonética en español,
 * sinónimos de gimnasio/casa y distancia de edición, y decide con umbral estricto:
 * - 'match': ganador único de alta confianza (se aplica directo con opción de rectificar).
 * - 'ambiguous': varios candidatos cercanos o confianza media (abre selector filtrado).
 * - 'none': ruido o frase sin ejercicio (nunca cambia el ejercicio actual). */
import { fold } from '../utils/text-match.js';
import { EXERCISE_ALIASES } from './exercise-aliases.js';

const AUTO_MATCH_MIN_SCORE = 82;
const AUTO_MATCH_MARGIN = 8;
const CANDIDATE_MIN_SCORE = 54;
const MAX_CANDIDATES = 6;
const HYPOTHESIS_RANK_PENALTY = 1.5;
const ROUTINE_BOOST = 3;
const RECENT_BOOST = 1.5;

/* Modificadores opuestos o distintos en el gym que nunca deben confundirse por distancia de edición. */
const DISTINCT_MODIFIERS = [
  ['inclinado', 'declinado'],
  ['inclinada', 'declinada'],
  ['inclinadas', 'declinadas'],
  ['abierto', 'cerrado'],
  ['abierta', 'cerrada'],
  ['abiertas', 'cerradas'],
  ['sentado', 'tumbado'],
  ['supino', 'prono'],
  ['supina', 'prona'],
  ['supinas', 'pronas'],
  ['frontal', 'lateral'],
  ['frontales', 'laterales'],
  ['biceps', 'triceps'],
];

function areOppositeModifiers(a, b) {
  return DISTINCT_MODIFIERS.some(([x, y]) => (sameStem(a, x) && sameStem(b, y)) || (sameStem(a, y) && sameStem(b, x)));
}

/* Muletillas frecuentes al dictar en el gimnasio. */
const LEADING_FILLER_RE = /^(?:por favor|oye|bia|via|ponme|pon|poner|ponemos|elige|elegir|selecciona|seleccionar|cambia a|cambiar a|cambiate a|pasa a|pasame a|vamos con|vamos a hacer|vamos a|voy a hacer|voy con|toca hacer|toca|quiero hacer|quiero|hacer|haz|hagamos|siguiente ejercicio|siguiente|ejercicio|busca|buscar|abre|abrir|ahora)\b\s*/i;
const LEADING_ARTICLE_RE = /^(?:el|la|los|las|un|una|unos|unas|de|del|al)\s+/i;

const STOP_WORDS = new Set([
  'de', 'del', 'al', 'a', 'con', 'en', 'el', 'la', 'los', 'las', 'y', 'para', 'un', 'una', 'unos', 'unas', 'por',
]);

/* Palabras de músculo que el atleta suele añadir («aperturas de pecho») sin cambiar el ejercicio. */
const MUSCLE_WORDS = new Set([
  'pecho', 'pectoral', 'pectorales', 'espalda', 'dorsal', 'dorsales', 'pierna', 'piernas',
  'cuadriceps', 'femoral', 'femorales', 'isquios', 'isquiotibiales', 'gluteo', 'gluteos',
  'hombro', 'hombros', 'deltoides', 'biceps', 'triceps', 'core', 'abdomen', 'abdominal', 'abdominales',
  'gemelo', 'gemelos', 'pantorrilla', 'pantorrillas', 'trapecio', 'trapecios', 'lumbar', 'lumbares',
  'brazo', 'brazos', 'antebrazo', 'antebrazos',
]);

/* Errores típicos del reconocedor de voz de Android en español con vocabulario de gimnasio. */
const PRESS_CONTEXT = new Set([
  'banca', 'plano', 'inclinado', 'declinado', 'militar', 'frances', 'arnold', 'mancuerna', 'mancuernas',
  'barra', 'maquina', 'hammer', 'jamer', 'amer', 'polea', 'poleas', 'hombro', 'hombros', 'pecho',
]);
const CURL_CONTEXT = new Set([
  'biceps', 'martillo', 'femoral', 'barra', 'z', 'zeta', 'predicador', 'scott', 'escot',
  'concentrado', 'polea', 'inclinado', 'mancuerna', 'mancuernas', 'isquios',
]);
const JALON_CONTEXT = new Set([
  'pecho', 'polea', 'cara', 'cerrado', 'abierto', 'neutro', 'supino', 'prono',
  'maquina', 'unilateral', 'dorsal', 'triceps', 'triangulo', 'cuerda', 'brazos',
]);

/* Alias hablados y fonéticos frecuentes de anglicismos y formas coloquiales del gym. */
const SPOKEN_ALIASES = {
  'Press banca': ['banca', 'press de banca', 'press en banca', 'pres banca', 'pres de banca'],
  'Press inclinado con mancuernas': ['inclinado con mancuernas', 'inclinado mancuernas', 'pres inclinado mancuernas'],
  'Press inclinado con barra': ['inclinado con barra', 'inclinado barra', 'pres inclinado barra'],
  'Press declinado con barra': ['declinado con barra', 'declinado barra', 'pres declinado barra'],
  'Press declinado con mancuernas': ['declinado con mancuernas', 'declinado mancuernas', 'pres declinado mancuernas'],
  'Aperturas planas con mancuernas': ['aperturas con mancuernas', 'aperturas mancuernas', 'aperturas planas', 'cristos', 'vuelos de pecho'],
  'Aperturas inclinadas con mancuernas': ['aperturas inclinadas', 'apertura inclinada', 'aperturas inclinado', 'aperturas banco inclinado', 'cristos inclinados', 'vuelos inclinados'],
  'Aperturas en máquina': ['maquina de aperturas', 'aperturas maquina', 'pec deck', 'peck deck', 'pec dec', 'pek dek', 'peg deck', 'pec de', 'pek de', 'pet deck', 'pe deck', 'peque de', 'maquina mariposa'],
  'Cruce de poleas': ['cruces en polea', 'cruce poleas', 'poleas pecho', 'cruces de polea'],
  'Press Hammer': ['press de pecho en maquina', 'hamer', 'jamer', 'press jamer', 'pres jamer', 'press amer', 'press hamer', 'press pecho maquina', 'maquina pecho'],
  'Flexiones': ['pushap', 'pushaps', 'puchap', 'push up', 'lagartija'],
  'Flexiones diamante': ['diamante', 'push ups diamante'],
  'Dominadas': ['pulap', 'pulaps', 'pull up', 'pul up', 'dominada'],
  'Dominadas supinas': ['chinap', 'chinaps', 'chin up', 'dominada supina'],
  'Remo con barra': ['remo barra'],
  'Remo en polea baja': ['remo polea', 'remo en polea', 'remo sentado'],
  'Remo en máquina': ['remo maquina'],
  'Remo unilateral con mancuerna': ['remo unilateral', 'remo mancuerna', 'remo a un brazo', 'remo una mano'],
  'Remo T': ['remo te', 'barra te', 'remo en te'],
  'Pullover en polea': ['pulover', 'pul over', 'pull over', 'pulober', 'pulover polea', 'pullover'],
  'Encogimientos de hombros': ['trapecio', 'trapecios', 'encogimiento'],
  'Sentadilla con barra': ['sentadilla', 'esquat', 'eskuat', 'squats', 'sentadillas', 'sentadilla barra'],
  'Sentadilla con mancuernas': ['sentadilla mancuernas', 'sentadilla mancuerna', 'esquat mancuernas'],
  'Sentadilla búlgara': ['bulgara', 'sentadillas bulgaras', 'sentadiya bulgara'],
  'Sentadilla Hack': ['hack', 'sentadilla jaca', 'sentadilla jac', 'jac squat', 'hack escuat'],
  'Sentadilla copa': ['sentadilla goblet', 'goblet', 'sentadilla goble', 'goble squat', 'sentadilla de copa'],
  'Prensa de piernas': ['prensa inclinada', 'prensa de pierna'],
  'Peso muerto': ['dedlif', 'dead lif', 'ded lift'],
  'Peso muerto rumano con barra': ['rumano barra', 'rumano con barra', 'peso muerto romano barra', 'peso muerto a piernas rigidas'],
  'Peso muerto rumano con mancuernas': ['rumano mancuernas', 'rumano con mancuernas', 'peso muerto romano mancuernas', 'rdl mancuernas'],
  'Hip Thrust': ['hip tras', 'hit tras', 'giptras', 'ip tras', 'hip trus', 'hip trust', 'jip tras', 'hip traz', 'hip thrust'],
  'Hip Thrust en máquina': ['hip tras maquina', 'hip tras en maquina', 'hip trust maquina', 'hip trust en maquina', 'hip thrust maquina'],
  'Puente de glúteo': ['puente de gluteos', 'puente gluteos'],
  'Zancadas': ['zancada', 'desplante', 'estocada', 'lunge'],
  'Extensión de pierna': ['extension de cuadriceps', 'cuadriceps en maquina', 'extensiones pierna', 'extension pierna', 'extension de piernas'],
  'Curl femoral tumbado': ['femoral tumbado', 'curl femoral acostado'],
  'Curl femoral sentado': ['femoral sentado', 'isquios sentado'],
  'Sentadilla péndulo': ['sentadilla pendulo'],
  'Aductores en máquina': ['aductores', 'aductor'],
  'Elevación de talones de pie': ['gemelos parado', 'pantorrillas parado', 'gemelos de pie', 'talones de pie'],
  'Elevación de talones sentado': ['gemelos sentado', 'pantorrillas sentado', 'talones sentado'],
  'Press militar': ['militar', 'press militar barra'],
  'Press de hombros con mancuernas': ['press hombro mancuernas', 'press hombros mancuernas', 'hombro con mancuernas', 'hombros con mancuernas', 'press militar con mancuernas'],
  'Press Arnold': ['arnol', 'press arnol', 'pres arnold', 'arnold'],
  'Elevaciones laterales con mancuernas': ['elevaciones laterales', 'laterales', 'elevacion lateral', 'vuelo lateral', 'laterales mancuernas'],
  'Elevaciones laterales en polea': ['lateral en polea', 'laterales polea'],
  'Elevaciones frontales con mancuernas': ['elevaciones frontales', 'frontales', 'elevacion frontal', 'vuelo frontal', 'frontales mancuernas'],
  'Elevaciones posteriores con mancuernas': ['pajaro', 'pajaros', 'pajaros mancuernas', 'pajaros con mancuernas', 'elevacion posterior mancuerna', 'vuelo posterior'],
  'Elevaciones posteriores en polea': ['pajaro en polea', 'pajaros polea', 'pajaro polea', 'posterior en polea', 'posterior polea', 'elevacion posterior polea', 'deltoides posterior polea'],
  'Aperturas posteriores en máquina': ['pec dec inverso', 'pek dek inverso', 'peck deck invertido', 'pec deck invertido', 'posterior en maquina', 'posterior maquina', 'maquina posterior', 'pajaro en maquina', 'pajaros maquina'],
  'Jalón a la cara': ['feis pul', 'face pool', 'feispul', 'face pul', 'feis pull', 'facebook', 'jalon cara'],
  'Curl de bíceps con mancuernas': ['curl mancuernas', 'curl con mancuernas', 'curl biceps mancuernas', 'curl de bicep con mancuernas'],
  'Curl de bíceps con barra': ['curl barra', 'curl con barra', 'curl barra recta', 'curl biceps barra', 'curl de bicep con barra'],
  'Curl con barra Z': ['barra zeta', 'curl barra zeta', 'curl z', 'barra z'],
  'Curl en banco predicador': ['banco escot', 'curl escot', 'scott', 'curl predicador'],
  'Curl en polea': ['curl polea'],
  'Curl concentrado': ['concentrado'],
  'Fondos': ['dip', 'fondos paralelas'],
  'Extensión de tríceps en polea': ['extension de triceps', 'extension triceps', 'triceps polea', 'jalon triceps'],
  'Extensión de tríceps con cuerda': ['cuerda de triceps', 'soga triceps', 'polea cuerda', 'extension cuerda', 'extension con cuerda'],
  'Extensión sobre la cabeza en polea': ['triceps sobre la cabeza', 'polea sobre la cabeza', 'katana triceps', 'sobre la cabeza polea'],
  'Press francés': ['rompe craneos', 'esculcrusher', 'pres frances'],
  'Copa de tríceps': ['copa', 'copa triceps', 'copa mancuerna'],
  'Plancha': ['planck', 'planks', 'planchas'],
  'Crunch abdominal': ['cranch', 'cranch abdominal', 'cranchs', 'crunch'],
  'Crunch en polea': ['cranch en polea', 'cranch polea'],
  'Elevación de piernas colgado': ['piernas colgado', 'elevacion piernas', 'abdomen colgado'],
  'Abdominales en bicicleta': ['bicicleta', 'bicicletas abdominales'],
  'Rueda abdominal': ['rueda', 'ruedita abdominal'],
};

/** Limpia muletillas, signos y errores obvios de STT en español. */
export function cleanSpokenExercise(raw) {
  let text = fold(String(raw || ''))
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!text) return '';

  for (let i = 0; i < 3; i++) {
    const next = text.replace(LEADING_FILLER_RE, '').trim();
    if (next === text) break;
    text = next;
  }
  const tokens = text.split(' ').filter(Boolean);
  if (tokens.length > 1 && LEADING_ARTICLE_RE.test(text)) {
    text = text.replace(LEADING_ARTICLE_RE, '').trim();
  }
  return correctSttTokens(text);
}

function correctSttTokens(text) {
  const words = text.split(' ').filter(Boolean);
  if (!words.length) return '';
  const wordSet = new Set(words);
  const out = words.map((w, i) => {
    if (w === 'abertura' || w === 'aberturas') return 'aperturas';
    if (w === 'pres') return 'press';
    if (w === 'tres' && words.some((o, j) => j !== i && PRESS_CONTEXT.has(o))) return 'press';
    if ((w === 'cul' || w === 'cor' || w === 'cur' || w === 'cool' || w === 'col')
      && words.some((o, j) => j !== i && CURL_CONTEXT.has(o))) return 'curl';
    if ((w === 'salon' || w === 'halon')
      && words.some((o, j) => j !== i && JALON_CONTEXT.has(o))) return 'jalon';
    if (w === 'bicep') return 'biceps';
    if (w === 'tricep') return 'triceps';
    if (w === 'zeta' && wordSet.has('barra')) return 'z';
    return w;
  });
  return out.join(' ');
}

/** Normalización fonética para español (equivalencias de sonido en dictado). */
export function phonetic(text) {
  let s = fold(text).replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!s) return '';
  // Proteger "ch" antes de quitar la "h" muda
  s = s.replace(/ch/g, 'X');
  s = s.replace(/ph/g, 'f');
  s = s.replace(/qu([ei])/g, 'k$1');
  s = s.replace(/c([ei])/g, 's$1');
  s = s.replace(/z/g, 's');
  s = s.replace(/v/g, 'b');
  s = s.replace(/ll/g, 'y');
  s = s.replace(/k/g, 'c');
  s = s.replace(/q/g, 'c');
  s = s.replace(/w/g, 'u');
  s = s.replace(/h/g, '');
  s = s.replace(/([a-z])\1+/g, '$1');
  return s.replace(/X/g, 'ch').trim();
}

function sameStem(a, b) {
  if (a === b) return true;
  if (a.length >= 3 && (a + 's' === b || b + 's' === a || a + 'es' === b || b + 'es' === a)) return true;
  return false;
}

function contentTokens(text) {
  return text.split(/\s+/).filter((w) => w && !STOP_WORDS.has(w));
}

function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = new Array(n + 1);
  let curr = new Array(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= n; j++) {
      const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    [prev, curr] = [curr, prev];
  }
  return prev[n];
}

function tokenSimilarity(a, b) {
  if (sameStem(a, b)) return 1;
  if (areOppositeModifiers(a, b)) return 0;
  const pa = phonetic(a);
  const pb = phonetic(b);
  if (pa && pa === pb) return 0.96;
  if (sameStem(pa, pb)) return 0.94;
  const maxLen = Math.max(pa.length, pb.length);
  if (maxLen < 3) return 0;
  const dist = levenshtein(pa, pb);
  if (maxLen <= 4 && dist > 1) return 0;
  if (maxLen <= 7 && dist > 2) return 0;
  return Math.max(0, 1 - dist / maxLen);
}

function allAliasesFor(nombre) {
  const base = EXERCISE_ALIASES[nombre] || [];
  const spoken = SPOKEN_ALIASES[nombre] || [];
  return [...base, ...spoken];
}

function scorePhraseMatch(q, qPhon, qTokens, targetRaw, isCanonical) {
  const t = fold(targetRaw).replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!t) return 0;
  const tPhon = phonetic(t);

  // 1. Coincidencia exacta o por plural
  if (sameStem(q, t)) return isCanonical ? 100 : 97;
  if (qPhon && tPhon && sameStem(qPhon, tPhon)) return isCanonical ? 97 : 95;

  const tTokens = contentTokens(t);
  if (!qTokens.length || !tTokens.length) return 0;

  // 2. Coincidencia exacta por tokens de contenido (ignora «de», «en», «con» y músculos extra al final)
  const matchedT = new Set();
  const matchedQ = new Set();
  let sumSim = 0;

  for (let qi = 0; qi < qTokens.length; qi++) {
    let bestTi = -1;
    let bestSim = 0;
    for (let ti = 0; ti < tTokens.length; ti++) {
      if (matchedT.has(ti)) continue;
      const sim = tokenSimilarity(qTokens[qi], tTokens[ti]);
      if (sim > bestSim) {
        bestSim = sim;
        bestTi = ti;
      }
    }
    if (bestTi >= 0 && bestSim >= 0.72) {
      matchedT.add(bestTi);
      matchedQ.add(qi);
      sumSim += bestSim;
    }
  }

  const extraQ = qTokens.filter((_, qi) => !matchedQ.has(qi));
  const extraOnlyMuscles = extraQ.every((w) => MUSCLE_WORDS.has(w));
  const allTargetCovered = matchedT.size === tTokens.length;
  const allQueryCovered = matchedQ.size === qTokens.length;

  // Todos los tokens del ejercicio están presentes y solo sobran palabras de músculo (o nada)
  if (allTargetCovered && (extraQ.length === 0 || extraOnlyMuscles)) {
    const avgSim = sumSim / tTokens.length;
    const extraPenalty = extraQ.length * 1.5;
    const base = isCanonical ? 95 : 93;
    return Math.max(0, base * avgSim - extraPenalty);
  }

  // Todos los tokens hablados están contenidos en el nombre (subconjunto, ej. «press inclinado» o «jalón»)
  if (allQueryCovered && matchedT.size < tTokens.length) {
    const coverage = matchedT.size / tTokens.length;
    const avgSim = sumSim / qTokens.length;
    const base = 70 + coverage * 18;
    return base * avgSim;
  }

  // Similitud global de frase completa (ej. palabras pegadas «giptras» / «feispul»)
  const qCompact = qPhon.replace(/\s+/g, '');
  const tCompact = tPhon.replace(/\s+/g, '');
  const maxC = Math.max(qCompact.length, tCompact.length);
  if (maxC >= 5) {
    const compactSim = 1 - levenshtein(qCompact, tCompact) / maxC;
    if (compactSim >= 0.8) {
      return (isCanonical ? 92 : 90) * compactSim;
    }
  }

  // Coincidencia parcial de tokens (para ofrecer sugerencias si hubo mucho ruido)
  if (matchedT.size > 0) {
    const precision = matchedQ.size / qTokens.length;
    const recall = matchedT.size / tTokens.length;
    const f1 = (2 * precision * recall) / (precision + recall);
    const avgSim = sumSim / matchedT.size;
    return f1 * avgSim * 82;
  }

  return 0;
}

function scoreExercise(q, exercise) {
  const qPhon = phonetic(q);
  const qTokens = contentTokens(q);
  let best = scorePhraseMatch(q, qPhon, qTokens, exercise.nombre, true);
  for (const alias of allAliasesFor(exercise.nombre)) {
    const s = scorePhraseMatch(q, qPhon, qTokens, alias, false);
    if (s > best) best = s;
  }
  return best;
}

function normalizeHypotheses(input) {
  const arr = Array.isArray(input) ? input : [input];
  const seen = new Set();
  const list = [];
  for (const item of arr) {
    const raw = typeof item === 'string' ? item : item?.text;
    const trimmed = String(raw || '').trim();
    if (!trimmed) continue;
    const cleaned = cleanSpokenExercise(trimmed);
    const key = cleaned || fold(trimmed);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    list.push({ raw: trimmed, cleaned });
  }
  return list;
}

/**
 * Resuelve lo que dijo el atleta contra la lista real de ejercicios.
 * Devuelve:
 * - { status: 'match', exercise, candidates, spoken, score }
 * - { status: 'ambiguous', candidates, spoken, score }
 * - { status: 'none', candidates: [], spoken, score: 0 }
 */
export function resolveSpokenExercise(hypotheses, exercises, { routineIds = [], recentIds = [] } = {}) {
  const hyps = normalizeHypotheses(hypotheses);
  const spoken = hyps[0]?.cleaned || hyps[0]?.raw || '';
  if (!hyps.length || !spoken) {
    return { status: 'none', candidates: [], spoken: '', score: 0 };
  }

  const list = Array.isArray(exercises) ? exercises : [];
  if (!list.length) {
    return { status: 'none', candidates: [], spoken, score: 0 };
  }

  const routineSet = new Set(routineIds);
  const recentSet = new Set(recentIds);

  const scored = [];
  for (let idx = 0; idx < list.length; idx++) {
    const ex = list[idx];
    let bestBase = 0;
    let bestMatchedSpoken = spoken;
    for (let i = 0; i < hyps.length; i++) {
      const q = hyps[i].cleaned;
      if (!q || q.length < 2) continue;
      const rawScore = scoreExercise(q, ex) - i * HYPOTHESIS_RANK_PENALTY;
      if (rawScore > bestBase) {
        bestBase = rawScore;
        bestMatchedSpoken = q;
      }
    }
    if (bestBase < CANDIDATE_MIN_SCORE) continue;
    const boost = routineSet.has(ex.id) ? ROUTINE_BOOST : recentSet.has(ex.id) ? RECENT_BOOST : 0;
    scored.push({
      exercise: ex,
      idx,
      baseScore: bestBase,
      score: bestBase + boost,
      matchedSpoken: bestMatchedSpoken,
    });
  }

  if (!scored.length) {
    return { status: 'none', candidates: [], spoken, score: 0 };
  }

  scored.sort((a, b) => b.score - a.score || a.idx - b.idx);

  const top = scored[0];
  const second = scored[1];
  const candidates = scored.slice(0, MAX_CANDIDATES).map((s) => s.exercise);
  const margin = second ? top.baseScore - second.baseScore : 100;

  // Auto-selecciona SOLO si el ganador supera el umbral alto y se despega del segundo.
  const clearWinner = top.baseScore >= AUTO_MATCH_MIN_SCORE
    && (margin >= AUTO_MATCH_MARGIN || top.baseScore >= 99);

  if (clearWinner) {
    return {
      status: 'match',
      exercise: top.exercise,
      candidates,
      spoken: top.matchedSpoken,
      score: Math.round(top.baseScore),
    };
  }

  return {
    status: 'ambiguous',
    candidates,
    spoken: top.matchedSpoken,
    score: Math.round(top.baseScore),
  };
}
