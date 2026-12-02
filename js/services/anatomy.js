/* Anatomía muscular de referencia para el catálogo de ejercicios.
 * Módulo puro (sin DOM ni IndexedDB). Distingue motor principal, énfasis respaldado y sinergistas.
 * Regla: solo nombres anatómicos reales (pectoral mayor, no «pecho alto»; pectoral menor como
 * estabilizador escapular); nunca mezclar mecánica de máquinas («aislamiento», «tensión constante»). */

const SHORT_PORTION_EMPHASIS = new Map([
  ['porción clavicular', 'énfasis clavicular'],
  ['porción esternocostal', 'énfasis esternocostal'],
  ['porción anterior', 'énfasis anterior'],
  ['porción lateral', 'énfasis lateral'],
  ['porción posterior', 'énfasis posterior'],
]);

export const ANATOMY = {
  // Pecho
  'Press banca': {
    principal: 'pectoral mayor',
    enfasis: 'porción esternocostal',
    secundarios: ['tríceps braquial', 'deltoides (porción anterior)'],
    enLinea: 1,
  },
  'Press inclinado con mancuernas': {
    principal: 'pectoral mayor',
    enfasis: 'porción clavicular',
    secundarios: ['deltoides (porción anterior)', 'tríceps braquial'],
    enLinea: 0,
  },
  'Aperturas': {
    principal: 'pectoral mayor',
    enfasis: 'porción esternocostal',
    secundarios: ['deltoides (porción anterior)'],
    enLinea: 0,
  },
  'Press en poleas': {
    principal: 'pectoral mayor',
    enfasis: 'porción esternocostal',
    secundarios: ['deltoides (porción anterior)', 'tríceps braquial'],
    enLinea: 0,
  },
  'Press Hammer': {
    principal: 'pectoral mayor',
    enfasis: 'porción esternocostal',
    secundarios: ['tríceps braquial', 'deltoides (porción anterior)'],
    enLinea: 1,
  },
  'Flexiones': {
    principal: 'pectoral mayor',
    enfasis: 'porción esternocostal',
    secundarios: ['tríceps braquial', 'deltoides (porción anterior)', 'serrato anterior', 'recto abdominal'],
    enLinea: 1,
  },

  // Espalda
  'Dominadas': {
    principal: 'dorsal ancho',
    enfasis: null,
    secundarios: ['bíceps braquial', 'redondo mayor', 'braquial', 'trapecio (porción inferior)'],
    enLinea: 1,
  },
  'Remo con barra': {
    principal: 'dorsal ancho',
    enfasis: null,
    secundarios: ['trapecio (porción media)', 'romboides', 'deltoides (porción posterior)', 'erector de la columna'],
    enLinea: 2,
  },
  'Jalón al pecho': {
    principal: 'dorsal ancho',
    enfasis: null,
    secundarios: ['redondo mayor', 'bíceps braquial'],
    enLinea: 0,
  },
  'Peso muerto': {
    principal: 'glúteo mayor',
    enfasis: null,
    secundarios: ['isquiotibiales', 'erector de la columna', 'trapecio'],
    enLinea: 2,
  },
  'Remo unilateral': {
    principal: 'dorsal ancho',
    enfasis: null,
    secundarios: ['redondo mayor', 'deltoides (porción posterior)', 'trapecio (porción media)'],
    enLinea: 0,
  },
  'Remo T': {
    principal: 'trapecio',
    enfasis: 'porción media',
    secundarios: ['romboides', 'dorsal ancho', 'deltoides (porción posterior)'],
    enLinea: 2,
  },
  'Jalón a la cara': {
    principal: 'deltoides',
    enfasis: 'porción posterior',
    secundarios: ['trapecio (porción media)', 'infraespinoso', 'redondo menor'],
    enLinea: 1,
  },

  // Piernas
  'Sentadilla': {
    principal: 'cuádriceps',
    enfasis: null,
    secundarios: ['glúteo mayor', 'aductores'],
    enLinea: 1,
  },
  'Prensa de piernas': {
    principal: 'cuádriceps',
    enfasis: null,
    secundarios: ['glúteo mayor', 'aductores'],
    enLinea: 1,
  },
  'Prensa de piernas vertical': {
    principal: 'cuádriceps',
    enfasis: null,
    secundarios: ['glúteo mayor', 'isquiotibiales'],
    enLinea: 1,
  },
  'Peso muerto rumano': {
    principal: 'isquiotibiales',
    enfasis: null,
    secundarios: ['glúteo mayor', 'erector de la columna'],
    enLinea: 1,
  },
  'Zancadas': {
    principal: 'cuádriceps',
    enfasis: null,
    secundarios: ['glúteo mayor', 'aductores'],
    enLinea: 1,
  },
  'Extensión de pierna': {
    principal: 'cuádriceps',
    enfasis: 'recto femoral',
    secundarios: [],
    enLinea: 0,
  },
  'Sentadilla péndulo': {
    principal: 'cuádriceps',
    enfasis: null,
    secundarios: ['glúteo mayor'],
    enLinea: 1,
  },

  // Hombros
  'Press militar': {
    principal: 'deltoides',
    enfasis: 'porción anterior',
    secundarios: ['tríceps braquial', 'trapecio (porción superior)'],
    enLinea: 1,
  },
  'Elevaciones laterales': {
    principal: 'deltoides',
    enfasis: 'porción lateral',
    secundarios: ['supraespinoso', 'trapecio (porción superior)'],
    enLinea: 0,
  },
  'Elevaciones frontales': {
    principal: 'deltoides',
    enfasis: 'porción anterior',
    secundarios: ['pectoral mayor (porción clavicular)'],
    enLinea: 0,
  },

  // Bíceps
  'Curl de bíceps': {
    principal: 'bíceps braquial',
    enfasis: null,
    secundarios: ['braquial', 'braquiorradial'],
    enLinea: 0,
  },
  'Curl martillo': {
    principal: 'braquiorradial',
    enfasis: null,
    secundarios: ['braquial', 'bíceps braquial'],
    enLinea: 1,
  },

  // Tríceps
  'Fondos': {
    principal: 'tríceps braquial',
    enfasis: null,
    secundarios: [
      'pectoral mayor (énfasis en porción abdominal)',
      'deltoides (porción anterior)',
      'pectoral menor (estabilizador escapular)',
    ],
    enLinea: 1,
    nota: 'El pectoral mayor trabaja sobre todo su porción abdominal por la línea descendente; el pectoral menor estabiliza y deprime la escápula.',
  },
  'Extensión de tríceps': {
    principal: 'tríceps braquial',
    enfasis: null,
    secundarios: [],
    enLinea: 0,
  },
  'Copa': {
    principal: 'tríceps braquial',
    enfasis: 'cabeza larga',
    secundarios: [],
    enLinea: 0,
  },

  // Core
  'Plancha': {
    principal: 'transverso del abdomen',
    enfasis: null,
    secundarios: ['recto abdominal', 'oblicuos'],
    enLinea: 1,
  },
  'Crunch en polea': {
    principal: 'recto abdominal',
    enfasis: null,
    secundarios: ['oblicuos'],
    enLinea: 0,
  },
};

function foldKey(value) {
  return String(value || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

const BY_FOLDED = new Map(Object.entries(ANATOMY).map(([k, v]) => [foldKey(k), v]));

function formatEmphasis(principal, enfasis) {
  if (!enfasis) return principal;
  const short = SHORT_PORTION_EMPHASIS.get(enfasis);
  return short ? `${principal} (${short})` : `${principal} (énfasis en ${enfasis})`;
}

function joinSpanish(parts) {
  if (parts.length <= 1) return parts[0] || '';
  if (parts.length === 2) return `${parts[0]} y ${parts[1]}`;
  return `${parts.slice(0, -1).join(', ')} y ${parts[parts.length - 1]}`;
}

/** Devuelve el registro anatómico estructurado de un ejercicio del catálogo, o null si es propio. */
export function muscleAnatomy(nombre) {
  const n = String(nombre || '').trim();
  if (!n) return null;
  const entry = ANATOMY[n] || BY_FOLDED.get(foldKey(n));
  if (!entry) return null;
  return {
    principal: entry.principal,
    enfasis: entry.enfasis || null,
    secundarios: [...entry.secundarios],
    ...(entry.nota ? { nota: entry.nota } : {}),
  };
}

/** Formatea la línea corta de anatomía para las tarjetas, selector e historial. */
export function muscleFocus(nombre) {
  const n = String(nombre || '').trim();
  if (!n) return '';
  const entry = ANATOMY[n] || BY_FOLDED.get(foldKey(n));
  if (!entry) return '';
  const head = formatEmphasis(entry.principal, entry.enfasis);
  const extra = entry.enLinea > 0 ? entry.secundarios.slice(0, entry.enLinea) : [];
  return joinSpanish([head, ...extra]);
}

/** Resumen estructurado breve para el contexto de Bía. */
export function anatomySummaryForFit(nombre) {
  const info = muscleAnatomy(nombre);
  if (!info) return '';
  const main = formatEmphasis(info.principal, info.enfasis);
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
  'redondo menor': ['infraespinoso'],
  'supraespinoso': ['trapecio-superior'],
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

function zonesForLabel(label) {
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
  const principal = (MUSCLE_ZONES[info.principal] || []).filter((z) => !enfasisSet.has(z));
  const used = new Set([...enfasis, ...principal]);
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
