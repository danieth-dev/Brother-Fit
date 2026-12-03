/* Anatomía muscular de referencia para el catálogo de ejercicios.
 * Módulo puro (sin DOM ni IndexedDB). Una sola fuente de verdad para la línea compacta,
 * la hoja de mapa anatómico y la asistente Bía: `principales` y `secundarios` nunca se contradicen.
 * Regla: solo nombres anatómicos reales (pectoral mayor, no «pecho alto»; pectoral menor como
 * estabilizador escapular); nunca mezclar mecánica de máquinas («aislamiento», «tensión constante»). */

const COMPACT_EMPHASIS = new Map([
  ['porción clavicular', 'clavicular'],
  ['porción esternocostal', 'esternocostal'],
  ['porción abdominal', 'abdominal'],
  ['porción anterior', 'anterior'],
  ['porción lateral', 'lateral'],
  ['porción posterior', 'posterior'],
  ['porción media', 'porción media'],
  ['porción superior', 'porción superior'],
  ['porción inferior', 'porción inferior'],
  ['recto femoral', 'recto femoral'],
  ['cabeza larga', 'cabeza larga'],
]);

const COMPACT_PRIMARY = new Map([
  ['trapecio (porción media)', 'trapecio medio'],
  ['transverso del abdomen', 'transverso'],
]);

export const ANATOMY = {
  // Pecho
  'Press banca': {
    principales: ['pectoral mayor'],
    enfasis: 'porción esternocostal',
    secundarios: ['tríceps braquial', 'deltoides (porción anterior)'],
    nota: 'Base de fuerza y volumen para todo el pectoral mayor, con mayor trabajo en su porción esternocostal; tríceps braquial y deltoides anterior acompañan el empuje.',
  },
  'Press inclinado con mancuernas': {
    principales: ['pectoral mayor'],
    enfasis: 'porción clavicular',
    secundarios: ['deltoides (porción anterior)', 'tríceps braquial'],
    nota: 'Desarrolla fuerza y masa en todo el pectoral mayor desplazando el énfasis hacia su porción clavicular, mientras el deltoides anterior y el tríceps braquial asisten y cada brazo estabiliza por separado.',
  },
  'Aperturas': {
    principales: ['pectoral mayor'],
    enfasis: 'porción esternocostal',
    secundarios: ['deltoides (porción anterior)'],
    nota: 'Enfoca el estímulo en el pectoral mayor (porción esternocostal) llevándolo a un buen estiramiento, sin que el tríceps braquial se lleve la carga como en un press.',
  },
  'Press en poleas': {
    principales: ['pectoral mayor'],
    enfasis: 'porción esternocostal',
    secundarios: ['deltoides (porción anterior)', 'tríceps braquial'],
    nota: 'Empuje horizontal guiado por cables para trabajar el pectoral mayor con control en todo el recorrido, asistido por deltoides anterior y tríceps braquial.',
  },
  'Press Hammer': {
    principales: ['pectoral mayor'],
    enfasis: 'porción esternocostal',
    secundarios: ['tríceps braquial', 'deltoides (porción anterior)'],
    nota: 'Empuje convergente guiado en máquina que quita demanda de equilibrio para cargar con seguridad pectoral mayor, tríceps braquial y deltoides anterior.',
  },
  'Flexiones': {
    principales: ['pectoral mayor'],
    enfasis: 'porción esternocostal',
    secundarios: ['tríceps braquial', 'deltoides (porción anterior)', 'serrato anterior', 'recto abdominal'],
    nota: 'Empuje con tu propio peso que trabaja pectoral mayor y tríceps braquial mientras el serrato anterior estabiliza la escápula y el recto abdominal mantiene firme el tronco.',
  },

  // Espalda
  'Dominadas': {
    principales: ['dorsal ancho'],
    enfasis: null,
    secundarios: ['bíceps braquial', 'redondo mayor', 'braquial', 'trapecio (porción inferior)'],
    nota: 'Tirón vertical exigente para construir amplitud y fuerza en el dorsal ancho y redondo mayor, con apoyo del bíceps braquial, braquial y trapecio inferior.',
  },
  'Remo con barra': {
    principales: ['dorsal ancho', 'trapecio (porción media)'],
    enfasis: null,
    secundarios: ['romboides', 'deltoides (porción posterior)', 'bíceps braquial', 'erector de la columna'],
    nota: 'Construye fuerza y densidad de espalda: dorsal ancho y trapecio medio lideran el tirón, los romboides (profundos) juntan las escápulas y el erector de la columna sostiene el tronco.',
  },
  'Jalón al pecho': {
    principales: ['dorsal ancho'],
    enfasis: null,
    secundarios: ['redondo mayor', 'bíceps braquial', 'braquial', 'trapecio (porción inferior)'],
    nota: 'Trabaja el mismo patrón vertical que las dominadas pero con peso graduable, enfocando el dorsal ancho, el redondo mayor y los flexores de codo.',
  },
  'Peso muerto': {
    principales: ['glúteo mayor', 'isquiotibiales'],
    enfasis: null,
    secundarios: ['cuádriceps', 'erector de la columna', 'trapecio'],
    nota: 'Fortalece toda la cadena posterior bajo carga alta: glúteo mayor e isquiotibiales extienden la cadera, los cuádriceps ayudan al despegar y el erector de la columna mantiene la espalda firme.',
  },
  'Remo unilateral': {
    principales: ['dorsal ancho'],
    enfasis: null,
    secundarios: ['redondo mayor', 'deltoides (porción posterior)', 'trapecio (porción media)', 'bíceps braquial'],
    nota: 'Trabaja un lado a la vez para corregir desbalances y llevar el codo pegado al cuerpo, concentrando el tirón en el dorsal ancho y el redondo mayor.',
  },
  'Remo T': {
    principales: ['trapecio'],
    enfasis: 'porción media',
    secundarios: ['romboides', 'dorsal ancho', 'deltoides (porción posterior)', 'bíceps braquial'],
    nota: 'Tirón horizontal con tronco estable que permite juntar con fuerza las escápulas, destacando el trapecio medio y los romboides (profundos) junto al dorsal ancho.',
  },
  'Jalón a la cara': {
    principales: ['deltoides (porción posterior)'],
    enfasis: null,
    secundarios: ['trapecio (porción media)', 'infraespinoso', 'redondo menor'],
    nota: 'Fortalece la porción posterior del deltoides, el trapecio medio y los rotadores externos del hombro, ayudando a equilibrar la postura frente a tantos ejercicios de empuje.',
  },

  // Piernas
  'Sentadilla': {
    principales: ['cuádriceps', 'glúteo mayor'],
    enfasis: null,
    secundarios: ['aductores', 'erector de la columna'],
    nota: 'Ejercicio base de fuerza para el tren inferior: cuádriceps, glúteo mayor y aductores impulsan la subida mientras el erector de la columna estabiliza el tronco bajo la barra.',
  },
  'Prensa de piernas': {
    principales: ['cuádriceps', 'glúteo mayor'],
    enfasis: null,
    secundarios: ['aductores'],
    nota: 'Permite cargar con intensidad cuádriceps, glúteo mayor y aductores con la espalda apoyada, reduciendo la fatiga lumbar frente a la sentadilla libre.',
  },
  'Prensa de piernas vertical': {
    principales: ['cuádriceps', 'glúteo mayor'],
    enfasis: null,
    secundarios: ['aductores'],
    nota: 'Exige a los cuádriceps con gran flexión de rodilla y empuja fuerte con glúteo mayor y aductores al extender la cadera desde abajo.',
  },
  'Peso muerto rumano': {
    principales: ['isquiotibiales', 'glúteo mayor'],
    enfasis: null,
    secundarios: ['erector de la columna'],
    nota: 'Fortalece isquiotibiales y glúteo mayor con gran estiramiento en la bajada, mientras el erector de la columna mantiene la espalda neutra durante todo el recorrido.',
  },
  'Zancadas': {
    principales: ['cuádriceps', 'glúteo mayor'],
    enfasis: null,
    secundarios: ['aductores'],
    nota: 'Trabaja cada pierna por separado para mejorar equilibrio y fuerza en cuádriceps, glúteo mayor y aductores, mientras el glúteo medio estabiliza la cadera en cada paso.',
  },
  'Extensión de pierna': {
    principales: ['cuádriceps'],
    enfasis: 'recto femoral',
    secundarios: [],
    nota: 'Enfoca el trabajo directo en los cuádriceps; al estar sentado, el recto femoral participa más que en una sentadilla o prensa.',
  },
  'Sentadilla péndulo': {
    principales: ['cuádriceps', 'glúteo mayor'],
    enfasis: null,
    secundarios: ['aductores'],
    nota: 'Trayectoria guiada en arco con espalda apoyada que facilita bajar profundo y cargar fuerte cuádriceps, glúteo mayor y aductores.',
  },

  // Hombros
  'Press militar': {
    principales: ['deltoides (porción anterior)'],
    enfasis: null,
    secundarios: ['deltoides (porción lateral)', 'tríceps braquial', 'trapecio (porción superior)'],
    nota: 'Empuje vertical por encima de la cabeza para ganar fuerza en el deltoides anterior, con apoyo del deltoides lateral, el tríceps braquial y el trapecio superior.',
  },
  'Elevaciones laterales': {
    principales: ['deltoides (porción lateral)'],
    enfasis: null,
    secundarios: ['supraespinoso', 'deltoides (porción anterior)', 'trapecio (porción superior)'],
    nota: 'Desarrolla la porción lateral del deltoides para dar anchura al hombro; el supraespinoso (profundo) inicia el movimiento y el trapecio superior estabiliza la cintura escapular.',
  },
  'Elevaciones frontales': {
    principales: ['deltoides (porción anterior)'],
    enfasis: null,
    secundarios: ['pectoral mayor (porción clavicular)'],
    nota: 'Enfoca el esfuerzo al frente del hombro (deltoides anterior) con apoyo de la porción clavicular del pectoral mayor.',
  },

  // Bíceps
  'Curl de bíceps': {
    principales: ['bíceps braquial'],
    enfasis: null,
    secundarios: ['braquial', 'braquiorradial'],
    nota: 'Trabaja el bíceps braquial con la palma hacia arriba para aprovechar su función flexora y supinadora, acompañado por el braquial y el braquiorradial.',
  },
  'Curl martillo': {
    principales: ['braquiorradial', 'braquial'],
    enfasis: null,
    secundarios: ['bíceps braquial'],
    nota: 'El agarre neutro da mayor protagonismo al braquiorradial (antebrazo) y al braquial, sumando grosor al brazo junto al bíceps braquial.',
  },

  // Tríceps
  'Fondos': {
    principales: ['tríceps braquial'],
    enfasis: null,
    secundarios: [
      'pectoral mayor (porción abdominal)',
      'deltoides (porción anterior)',
      'pectoral menor (estabilizador escapular)',
    ],
    nota: 'Empuje vertical potente para el tríceps braquial con fuerte apoyo de la porción abdominal del pectoral mayor y deltoides anterior; el pectoral menor (profundo) estabiliza la escápula.',
  },
  'Extensión de tríceps': {
    principales: ['tríceps braquial'],
    enfasis: null,
    secundarios: [],
    nota: 'Trabaja de forma directa las tres cabezas del tríceps braquial con los brazos pegados al tronco y control total del codo.',
  },
  'Copa': {
    principales: ['tríceps braquial'],
    enfasis: 'cabeza larga',
    secundarios: [],
    nota: 'Al llevar el brazo por encima de la cabeza, estira la cabeza larga del tríceps braquial desde el inicio y favorece su desarrollo.',
  },

  // Core
  'Plancha': {
    principales: ['transverso del abdomen', 'recto abdominal'],
    enfasis: null,
    secundarios: ['oblicuos'],
    nota: 'Entrena la estabilidad del tronco para resistir que la zona lumbar se arquee: trabajan en conjunto el transverso del abdomen (profundo), el recto abdominal y los oblicuos.',
  },
  'Crunch en polea': {
    principales: ['recto abdominal'],
    enfasis: null,
    secundarios: ['oblicuos'],
    nota: 'Fortalece el recto abdominal y los oblicuos flexionando el tronco contra una carga fácil de progresar con el tiempo.',
  },
};

function foldKey(value) {
  return String(value || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

const BY_FOLDED = new Map(Object.entries(ANATOMY).map(([k, v]) => [foldKey(k), v]));

function spanishConj(next) {
  return /^(?:h?i(?!e)|í)/i.test(String(next || '').trim()) ? 'e' : 'y';
}

export function joinSpanish(parts) {
  if (parts.length <= 1) return parts[0] || '';
  const last = parts[parts.length - 1];
  const conj = spanishConj(last);
  if (parts.length === 2) return `${parts[0]} ${conj} ${last}`;
  return `${parts.slice(0, -1).join(', ')} ${conj} ${last}`;
}

function formatCompactPrimary(principales, enfasis) {
  const first = principales[0] || '';
  if (enfasis) {
    const short = COMPACT_EMPHASIS.get(enfasis) || enfasis;
    return `${first} · ${short}`;
  }
  if (principales.length === 1) {
    const match = first.match(/^([^(]+?)\s*\(([^)]+)\)$/);
    if (match) {
      const short = COMPACT_EMPHASIS.get(match[2].trim()) || match[2].trim();
      return `${match[1].trim()} · ${short}`;
    }
  }
  return joinSpanish(principales.map((p) => COMPACT_PRIMARY.get(p) || p));
}

/** Devuelve el registro anatómico estructurado de un ejercicio del catálogo, o null si es propio. */
export function muscleAnatomy(nombre) {
  const n = String(nombre || '').trim();
  if (!n) return null;
  const entry = ANATOMY[n] || BY_FOLDED.get(foldKey(n));
  if (!entry) return null;
  return {
    principal: entry.principales[0],
    principales: [...entry.principales],
    enfasis: entry.enfasis || null,
    secundarios: [...entry.secundarios],
    ...(entry.nota ? { nota: entry.nota } : {}),
  };
}

/** Formatea la línea compacta de anatomía (solo motores principales + énfasis, nunca secundarios). */
export function muscleFocus(nombre) {
  const n = String(nombre || '').trim();
  if (!n) return '';
  const entry = ANATOMY[n] || BY_FOLDED.get(foldKey(n));
  if (!entry) return '';
  return formatCompactPrimary(entry.principales, entry.enfasis);
}

/** Resumen estructurado breve para el contexto de Bía. */
export function anatomySummaryForFit(nombre) {
  const info = muscleAnatomy(nombre);
  if (!info) return '';
  const main = info.enfasis
    ? `${info.principal} (énfasis en ${info.enfasis})`
    : joinSpanish(info.principales);
  const parts = [`Principal: ${main}`];
  if (info.secundarios.length) parts.push(`También trabajan: ${info.secundarios.join(', ')}`);
  if (info.nota) parts.push(info.nota);
  return parts.join(' · ');
}

/* Mapeo puro de nombres anatómicos a zonas del diagrama SVG (frontal y posterior). */
const MUSCLE_ZONES = {
  'pectoral mayor': ['pec-clavicular', 'pec-esternocostal', 'pec-abdominal'],
  'pectoral menor': ['pec-menor'],
  'deltoides': ['deltoides-anterior', 'deltoides-lateral', 'deltoides-posterior'],
  'tríceps braquial': ['triceps-larga', 'triceps-lateral'],
  'bíceps braquial': ['biceps'],
  'braquial': ['braquial'],
  'braquiorradial': ['braquiorradial'],
  'dorsal ancho': ['dorsal-ancho'],
  'redondo mayor': ['redondo-mayor'],
  'trapecio': ['trapecio-superior', 'trapecio-media', 'trapecio-inferior'],
  'romboides': ['romboides'],
  'erector de la columna': ['erector'],
  'infraespinoso': ['infraespinoso'],
  'redondo menor': ['redondo-menor'],
  'supraespinoso': ['supraespinoso'],
  'serrato anterior': ['serrato'],
  'cuádriceps': ['cuadriceps', 'recto-femoral'],
  'glúteo mayor': ['gluteo-mayor'],
  'isquiotibiales': ['isquiotibiales'],
  'aductores': ['aductores'],
  'recto abdominal': ['recto-abdominal'],
  'transverso del abdomen': ['transverso'],
  'oblicuos': ['oblicuos'],
};

const PORTION_ZONES = {
  'pectoral mayor|porción clavicular': ['pec-clavicular'],
  'pectoral mayor|porción esternocostal': ['pec-esternocostal'],
  'pectoral mayor|porción abdominal': ['pec-abdominal'],
  'deltoides|porción anterior': ['deltoides-anterior'],
  'deltoides|porción lateral': ['deltoides-lateral'],
  'deltoides|porción posterior': ['deltoides-posterior'],
  'trapecio|porción superior': ['trapecio-superior'],
  'trapecio|porción media': ['trapecio-media'],
  'trapecio|porción inferior': ['trapecio-inferior'],
  'tríceps braquial|cabeza larga': ['triceps-larga'],
  'cuádriceps|recto femoral': ['recto-femoral'],
};

/** Resuelve las zonas SVG correspondientes a cualquier etiqueta anatómica. */
export function zonesForLabel(label) {
  const clean = String(label || '').trim().toLowerCase();
  const match = clean.match(/^([^(]+?)(?:\s*\(([^)]+)\))?$/);
  if (!match) return [];
  const base = match[1].trim();
  const detail = (match[2] || '').replace(/^énfasis en\s+/, '').trim();
  if (detail && PORTION_ZONES[`${base}|${detail}`]) {
    return PORTION_ZONES[`${base}|${detail}`];
  }
  return MUSCLE_ZONES[base] || [];
}

/** Devuelve las zonas SVG para resaltar: { enfasis, principal, secundarios }. */
export function anatomyZones(nombre) {
  const info = muscleAnatomy(nombre);
  if (!info) return null;
  const enfasis = info.enfasis ? (PORTION_ZONES[`${info.principal}|${info.enfasis}`] || []) : [];
  const enfasisSet = new Set(enfasis);
  const principal = [];
  const used = new Set(enfasis);
  for (const p of info.principales) {
    for (const z of zonesForLabel(p)) {
      if (!enfasisSet.has(z) && !used.has(z)) {
        used.add(z);
        principal.push(z);
      }
    }
  }
  const secundarios = [];
  for (const sec of info.secundarios) {
    for (const z of zonesForLabel(sec)) {
      if (!used.has(z)) {
        used.add(z);
        secundarios.push(z);
      }
    }
  }
  return { enfasis, principal, secundarios };
}
