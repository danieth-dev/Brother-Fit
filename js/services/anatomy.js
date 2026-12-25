/* Anatomía muscular de referencia para el catálogo de ejercicios.
 * Módulo puro (sin DOM ni IndexedDB). Una sola fuente de verdad para la línea compacta,
 * la hoja de mapa anatómico y la asistente Bía: `principales` y `secundarios` nunca se contradicen.
 * El diccionario completo vive en anatomy-catalog.js. */
import { ANATOMY } from './anatomy-catalog.js';

export { ANATOMY };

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
  ['trapecio (porción superior)', 'trapecio superior'],
  ['transverso del abdomen', 'transverso'],
]);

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
  'flexores del antebrazo': ['flexores-antebrazo'],
  'extensores del antebrazo': ['extensores-antebrazo'],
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
  'gastrocnemio': ['gemelos'],
  'sóleo': ['gemelos'],
  'tibial anterior': ['tibial-anterior'],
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
  const portion = detail.split(',')[0].trim();
  if (portion && PORTION_ZONES[`${base}|${portion}`]) {
    return PORTION_ZONES[`${base}|${portion}`];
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
