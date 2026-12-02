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
    nota: 'El empuje horizontal reparte la carga en todo el pectoral mayor con predominio de su porción esternocostal, asistido por tríceps braquial y deltoides anterior.',
  },
  'Press inclinado con mancuernas': {
    principales: ['pectoral mayor'],
    enfasis: 'porción clavicular',
    secundarios: ['deltoides (porción anterior)', 'tríceps braquial'],
    nota: 'El banco en ángulo ascendente desplaza ligeramente el énfasis hacia la porción clavicular del pectoral mayor y aumenta la participación del deltoides anterior; todo el pectoral sigue trabajando.',
  },
  'Aperturas': {
    principales: ['pectoral mayor'],
    enfasis: 'porción esternocostal',
    secundarios: ['deltoides (porción anterior)'],
    nota: 'Aducción horizontal del hombro con mínima flexión de codo: concentra el trabajo en el pectoral mayor sin la asistencia del tríceps braquial.',
  },
  'Press en poleas': {
    principales: ['pectoral mayor'],
    enfasis: 'porción esternocostal',
    secundarios: ['deltoides (porción anterior)', 'tríceps braquial'],
    nota: 'Empuje horizontal guiado por cables donde el pectoral mayor aduce el húmero durante todo el recorrido junto a deltoides anterior y tríceps braquial.',
  },
  'Press Hammer': {
    principales: ['pectoral mayor'],
    enfasis: 'porción esternocostal',
    secundarios: ['tríceps braquial', 'deltoides (porción anterior)'],
    nota: 'Empuje convergente guiado en máquina que reduce la demanda de estabilización y centra la fuerza en pectoral mayor, tríceps braquial y deltoides anterior.',
  },
  'Flexiones': {
    principales: ['pectoral mayor'],
    enfasis: 'porción esternocostal',
    secundarios: ['tríceps braquial', 'deltoides (porción anterior)', 'serrato anterior', 'recto abdominal'],
    nota: 'Empuje en cadena cerrada: además del pectoral mayor y tríceps braquial, el serrato anterior protruye y estabiliza la escápula y el recto abdominal evita que caiga la pelvis.',
  },

  // Espalda
  'Dominadas': {
    principales: ['dorsal ancho'],
    enfasis: null,
    secundarios: ['bíceps braquial', 'redondo mayor', 'braquial', 'trapecio (porción inferior)'],
    nota: 'Tirón vertical en el que dorsal ancho y redondo mayor aducen y extienden el hombro, mientras la porción inferior del trapecio deprime la escápula.',
  },
  'Remo con barra': {
    principales: ['dorsal ancho', 'trapecio (porción media)'],
    enfasis: null,
    secundarios: ['romboides', 'deltoides (porción posterior)', 'bíceps braquial', 'erector de la columna'],
    nota: 'Tirón horizontal con tronco inclinado al frente: dorsal ancho y trapecio medio lideran la tracción, los romboides (profundos) retraen la escápula y el erector mantiene la columna neutra.',
  },
  'Jalón al pecho': {
    principales: ['dorsal ancho'],
    enfasis: null,
    secundarios: ['redondo mayor', 'bíceps braquial', 'braquial', 'trapecio (porción inferior)'],
    nota: 'Tirón vertical sentado: reproduce el patrón de las dominadas con carga graduable, activando dorsal ancho, redondo mayor y flexores de codo.',
  },
  'Peso muerto': {
    principales: ['glúteo mayor', 'isquiotibiales'],
    enfasis: null,
    secundarios: ['cuádriceps', 'erector de la columna', 'trapecio'],
    nota: 'Bisagra de cadera desde el suelo: glúteo mayor e isquiotibiales extienden la cadera, los cuádriceps asisten al despegar la barra y el erector de la columna estabiliza el tronco en isométrico bajo carga alta.',
  },
  'Remo unilateral': {
    principales: ['dorsal ancho'],
    enfasis: null,
    secundarios: ['redondo mayor', 'deltoides (porción posterior)', 'trapecio (porción media)', 'bíceps braquial'],
    nota: 'Tirón horizontal a un brazo con trayectoria pegada al costado que favorece la extensión de hombro por el dorsal ancho y el redondo mayor.',
  },
  'Remo T': {
    principales: ['trapecio'],
    enfasis: 'porción media',
    secundarios: ['romboides', 'dorsal ancho', 'deltoides (porción posterior)', 'bíceps braquial'],
    nota: 'Tirón horizontal con apoyo o tronco estable que permite retraer con fuerza la escápula, destacando la porción media del trapecio y los romboides (profundos).',
  },
  'Jalón a la cara': {
    principales: ['deltoides (porción posterior)'],
    enfasis: null,
    secundarios: ['trapecio (porción media)', 'infraespinoso', 'redondo menor'],
    nota: 'Combina abducción horizontal y rotación externa del hombro: trabaja la porción posterior del deltoides junto al trapecio medio y los rotadores externos del manguito.',
  },

  // Piernas
  'Sentadilla': {
    principales: ['cuádriceps', 'glúteo mayor'],
    enfasis: null,
    secundarios: ['aductores', 'erector de la columna'],
    nota: 'Extensión simultánea de rodilla y cadera: los cuádriceps extienden la rodilla, glúteo mayor y aductor mayor extienden la cadera, y el erector de la columna estabiliza el tronco bajo la barra.',
  },
  'Prensa de piernas': {
    principales: ['cuádriceps', 'glúteo mayor'],
    enfasis: null,
    secundarios: ['aductores'],
    nota: 'Patrón de sentadilla con respaldo fijo: libera la fatiga lumbar para cargar cuádriceps, glúteo mayor y aductores.',
  },
  'Prensa de piernas vertical': {
    principales: ['cuádriceps', 'glúteo mayor'],
    enfasis: null,
    secundarios: ['aductores'],
    nota: 'Empuje vertical con cadera muy flexionada al fondo: exige a los cuádriceps en gran flexión de rodilla y al glúteo mayor junto a los aductores al extender la cadera.',
  },
  'Peso muerto rumano': {
    principales: ['isquiotibiales', 'glúteo mayor'],
    enfasis: null,
    secundarios: ['erector de la columna'],
    nota: 'Con las rodillas casi extendidas, la bisagra de cadera estira y carga principalmente isquiotibiales y glúteo mayor, con el erector de la columna en isométrico.',
  },
  'Zancadas': {
    principales: ['cuádriceps', 'glúteo mayor'],
    enfasis: null,
    secundarios: ['aductores'],
    nota: 'Trabajo unilateral de extensión de rodilla y cadera: además de cuádriceps, glúteo mayor y aductores, el glúteo medio estabiliza la pelvis en cada paso.',
  },
  'Extensión de pierna': {
    principales: ['cuádriceps'],
    enfasis: 'recto femoral',
    secundarios: [],
    nota: 'Con la cadera fija en flexión, el recto femoral (biarticular) trabaja con mayor protagonismo junto a los vastos del cuádriceps que en una sentadilla.',
  },
  'Sentadilla péndulo': {
    principales: ['cuádriceps', 'glúteo mayor'],
    enfasis: null,
    secundarios: ['aductores'],
    nota: 'Trayectoria en arco con espalda apoyada que facilita una gran flexión de rodilla y profunda participación de cuádriceps, glúteo mayor y aductores.',
  },

  // Hombros
  'Press militar': {
    principales: ['deltoides (porción anterior)'],
    enfasis: null,
    secundarios: ['deltoides (porción lateral)', 'tríceps braquial', 'trapecio (porción superior)'],
    nota: 'Empuje vertical sobre la cabeza liderado por la porción anterior del deltoides, con asistencia de la porción lateral, el tríceps braquial y el trapecio superior al rotar la escápula.',
  },
  'Elevaciones laterales': {
    principales: ['deltoides (porción lateral)'],
    enfasis: null,
    secundarios: ['supraespinoso', 'deltoides (porción anterior)', 'trapecio (porción superior)'],
    nota: 'El supraespinoso (profundo) inicia los primeros grados de abducción; a partir de ahí domina la porción lateral del deltoides mientras el trapecio superior estabiliza la cintura escapular.',
  },
  'Elevaciones frontales': {
    principales: ['deltoides (porción anterior)'],
    enfasis: null,
    secundarios: ['pectoral mayor (porción clavicular)'],
    nota: 'Flexión de hombro en plano frontal que concentra el esfuerzo en la porción anterior del deltoides con ayuda de la porción clavicular del pectoral mayor.',
  },

  // Bíceps
  'Curl de bíceps': {
    principales: ['bíceps braquial'],
    enfasis: null,
    secundarios: ['braquial', 'braquiorradial'],
    nota: 'Con el antebrazo en supinación, el bíceps braquial ejerce su máxima palanca como flexor de codo y supinador, acompañado por braquial y braquiorradial.',
  },
  'Curl martillo': {
    principales: ['braquiorradial', 'braquial'],
    enfasis: null,
    secundarios: ['bíceps braquial'],
    nota: 'El agarre neutro coloca al braquiorradial y al braquial en mejor ventaja mecánica como flexores de codo, reduciendo el predominio del bíceps braquial.',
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
    nota: 'Por la trayectoria descendente del empuje suele atribuirse mayor énfasis a las fibras inferiores (porción abdominal) del pectoral mayor; el pectoral menor (profundo) estabiliza y deprime la escápula.',
  },
  'Extensión de tríceps': {
    principales: ['tríceps braquial'],
    enfasis: null,
    secundarios: [],
    nota: 'Extensión de codo con el brazo junto al tronco: reparte el trabajo entre las tres cabezas del tríceps braquial.',
  },
  'Copa': {
    principales: ['tríceps braquial'],
    enfasis: 'cabeza larga',
    secundarios: [],
    nota: 'Al elevar el hombro por encima de la cabeza, la cabeza larga del tríceps braquial (biarticular) parte estirada, lo que favorece su desarrollo.',
  },

  // Core
  'Plancha': {
    principales: ['transverso del abdomen', 'recto abdominal'],
    enfasis: null,
    secundarios: ['oblicuos'],
    nota: 'Ejercicio isométrico anti-extensión: el transverso del abdomen (profundo), el recto abdominal y los oblicuos estabilizan la pelvis y la columna lumbar.',
  },
  'Crunch en polea': {
    principales: ['recto abdominal'],
    enfasis: null,
    secundarios: ['oblicuos'],
    nota: 'Flexión activa de la columna torácica y lumbar contra carga progresiva, con protagonismo del recto abdominal y apoyo de los oblicuos.',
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
