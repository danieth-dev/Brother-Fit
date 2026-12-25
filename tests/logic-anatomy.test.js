import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ANATOMY, muscleAnatomy, muscleFocus, anatomySummaryForFit, anatomyZones, zonesForLabel } from '../js/services/anatomy.js';
import { BASE } from '../js/services/seed.js';

const BANNED = [
  /pecho\s+(alto|medio|bajo)/i,
  /espalda\s+media/i,
  /aislamiento/i,
  /tensi[oó]n\s+constante/i,
  /\b90\s*°/,
  /inclinada/i,
  /\bcore\b/i,
  /fibras\s+bajas/i,
  /\bgl[uú]teo\b(?!\s+mayor|\s+medio|\s+menor)/i,
  /\btr[ií]ceps\b(?!\s+braquial)/i,
  /\bb[ií]ceps\b(?!\s+braquial)/i,
];

test('todo ejercicio del catálogo BASE tiene ficha anatómica estructurada', () => {
  for (const [nombre] of BASE) {
    const info = muscleAnatomy(nombre);
    assert.ok(info, `Falta ficha anatómica para "${nombre}"`);
    assert.ok(info.principales.length > 0, `Falta motor principal en "${nombre}"`);
    assert.ok(Array.isArray(info.secundarios), `secundarios debe ser lista en "${nombre}"`);
    assert.ok(info.nota && info.nota.length > 20, `Falta nota explicativa en "${nombre}"`);
  }
});

test('anatomía usa nombres anatómicos reales sin jerga ni mecánica mezclada', () => {
  for (const [nombre, entry] of Object.entries(ANATOMY)) {
    const texts = [
      ...entry.principales,
      entry.enfasis || '',
      ...entry.secundarios,
      entry.nota || '',
      muscleFocus(nombre),
      anatomySummaryForFit(nombre),
    ];
    for (const txt of texts) {
      for (const re of BANNED) {
        assert.equal(re.test(txt), false, `"${nombre}" contiene término no anatómico (${re}) en: "${txt}"`);
      }
    }
  }
});

test('pectoral mayor y pectoral menor se distinguen y la línea compacta no se contradice con la hoja', () => {
  const plano = muscleAnatomy('Press banca');
  assert.deepEqual(plano.principales, ['pectoral mayor']);
  assert.equal(plano.enfasis, 'porción esternocostal');
  assert.equal(muscleFocus('Press banca'), 'pectoral mayor · esternocostal');

  const inclinado = muscleAnatomy('Press inclinado con mancuernas');
  assert.deepEqual(inclinado.principales, ['pectoral mayor']);
  assert.equal(inclinado.enfasis, 'porción clavicular');
  assert.equal(muscleFocus('Press inclinado con mancuernas'), 'pectoral mayor · clavicular');

  const sentadilla = muscleAnatomy('Sentadilla con barra');
  assert.deepEqual(sentadilla.principales, ['cuádriceps', 'glúteo mayor']);
  assert.equal(muscleFocus('Sentadilla con barra'), 'cuádriceps y glúteo mayor');
  assert.equal(sentadilla.secundarios.includes('glúteo mayor'), false);

  const fondos = muscleAnatomy('Fondos');
  assert.ok(fondos.secundarios.some((s) => s.includes('pectoral menor (estabilizador escapular)')));
  assert.ok(fondos.secundarios.some((s) => s.includes('pectoral mayor (porción abdominal)')));

  assert.equal(muscleFocus('Remo con barra'), 'dorsal ancho y trapecio medio');
  assert.equal(muscleFocus('Plancha'), 'transverso y recto abdominal');
  assert.equal(muscleFocus('Peso muerto'), 'glúteo mayor e isquiotibiales');
  for (const [nombre] of BASE) {
    const f = muscleFocus(nombre);
    assert.ok(f.length <= 32, `Línea compacta demasiado larga (${f.length}) en "${nombre}": "${f}"`);
  }
});

test('muscleFocus y muscleAnatomy resuelven sin tildes ni mayúsculas y omiten propios', () => {
  assert.equal(muscleFocus('EXTENSIÓN DE PIERNA'), 'cuádriceps · recto femoral');
  assert.equal(muscleFocus('extension de pierna'), 'cuádriceps · recto femoral');
  assert.equal(muscleAnatomy('Remo en maquina propio'), null);
  assert.equal(muscleFocus('Remo en maquina propio'), '');
});

test('cada músculo listado en principales y secundarios tiene zona real en el SVG', () => {
  const sheetCode = readFileSync(new URL('../js/utils/anatomy-svg.js', import.meta.url), 'utf8');
  const svgZones = new Set([...sheetCode.matchAll(/\['([a-z-]+)',/g)].map((m) => m[1]));

  for (const [nombre] of BASE) {
    const info = muscleAnatomy(nombre);
    const z = anatomyZones(nombre);
    assert.ok(z && z.enfasis.length + z.principal.length > 0, `Sin zona principal/énfasis en "${nombre}"`);

    for (const label of [...info.principales, ...info.secundarios]) {
      const mapped = zonesForLabel(label);
      assert.ok(mapped.length > 0, `El músculo "${label}" de "${nombre}" no tiene zona mapeada en anatomy.js`);
      for (const zoneId of mapped) {
        assert.ok(svgZones.has(zoneId), `La zona "${zoneId}" de "${nombre}" no existe en anatomy-svg.js`);
      }
    }
  }

  assert.deepEqual(zonesForLabel('supraespinoso'), ['supraespinoso']);
  assert.deepEqual(zonesForLabel('redondo menor'), ['redondo-menor']);
  assert.deepEqual(zonesForLabel('tríceps braquial (cabeza larga, estabilizador del codo)'), ['triceps-larga']);
  assert.deepEqual(zonesForLabel('dorsal ancho (estabilizador del hombro)'), ['dorsal-ancho']);

  const lat = anatomyZones('Elevaciones laterales con mancuernas');
  assert.deepEqual(lat.principal, ['deltoides-lateral']);
  assert.equal(lat.principal.includes('deltoides-posterior'), false);
  assert.equal(lat.secundarios.includes('deltoides-posterior'), false);
  assert.equal(muscleFocus('Elevaciones laterales con mancuernas'), 'deltoides · lateral');

  const face = anatomyZones('Jalón a la cara');
  assert.deepEqual(face.principal, ['deltoides-posterior']);
  assert.equal(face.principal.includes('deltoides-anterior'), false);
  assert.equal(muscleFocus('Jalón a la cara'), 'deltoides · posterior');
});

function extractSheetConst(src, name) {
  const m = src.match(new RegExp(`const ${name} =([\\s\\S]*?);\\r?\\n`));
  assert.ok(m, `Falta constante ${name} en anatomy-svg.js`);
  return Function(`return (${m[1]})`)();
}

function sampleSvgPolys(d, samples = 20) {
  const tokens = d.match(/[MLCZmlcz]|-?\d+(?:\.\d+)?/g) || [];
  const polys = [];
  let cur = [];
  let cx = 0; let cy = 0; let sx = 0; let sy = 0; let i = 0;
  const num = () => Number(tokens[i++]);
  while (i < tokens.length) {
    const cmd = tokens[i++];
    if (cmd === 'M') {
      if (cur.length) polys.push(cur);
      cx = sx = num(); cy = sy = num();
      cur = [[cx, cy]];
    } else if (cmd === 'L') {
      cx = num(); cy = num();
      cur.push([cx, cy]);
    } else if (cmd === 'C') {
      const x1 = num(); const y1 = num();
      const x2 = num(); const y2 = num();
      const x3 = num(); const y3 = num();
      for (let k = 1; k <= samples; k++) {
        const t = k / samples; const mt = 1 - t;
        cur.push([
          mt ** 3 * cx + 3 * mt ** 2 * t * x1 + 3 * mt * t ** 2 * x2 + t ** 3 * x3,
          mt ** 3 * cy + 3 * mt ** 2 * t * y1 + 3 * mt * t ** 2 * y2 + t ** 3 * y3,
        ]);
      }
      cx = x3; cy = y3;
    } else if (cmd === 'Z') {
      cur.push([sx, sy]);
      polys.push(cur);
      cur = [];
    }
  }
  if (cur.length) polys.push(cur);
  return polys;
}

function pointInPoly(px, py, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]; const [xj, yj] = poly[j];
    const inter = ((yi > py) !== (yj > py)) && (px < ((xj - xi) * (py - yi)) / (yj - yi) + xi);
    if (inter) inside = !inside;
  }
  return inside;
}

function distToPoly(px, py, poly) {
  let minD = Infinity;
  for (let i = 0; i < poly.length - 1; i++) {
    const [x1, y1] = poly[i]; const [x2, y2] = poly[i + 1];
    const dx = x2 - x1; const dy = y2 - y1;
    const l2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / l2));
    const d = Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
    if (d < minD) minD = d;
  }
  return minD;
}

test('todo músculo dibujado en el SVG es interactivo, tiene etiqueta y queda dentro de su silueta', () => {
  const sheetCode = readFileSync(new URL('../js/utils/anatomy-svg.js', import.meta.url), 'utf8');
  assert.equal(sheetCode.includes('anat-passive-muscles'), false, 'No debe haber músculos pasivos sin interacción en el SVG');

  const bodyPoly = sampleSvgPolys(extractSheetConst(sheetCode, 'BODY_SILHOUETTE'), 24)[0];
  const sidePoly = sampleSvgPolys(extractSheetConst(sheetCode, 'SIDE_SILHOUETTE'), 24)[0];
  const sideArmPoly = sampleSvgPolys(extractSheetConst(sheetCode, 'SIDE_ARM_SILHOUETTE'), 24)[0];
  const labels = extractSheetConst(sheetCode, 'ZONE_LABELS');

  const groups = [
    ['Frontal', extractSheetConst(sheetCode, 'FRONT_ZONES'), bodyPoly],
    ['Posterior', extractSheetConst(sheetCode, 'BACK_ZONES'), bodyPoly],
    ['Perfil torso', extractSheetConst(sheetCode, 'SIDE_TORSO_ZONES'), sidePoly],
    ['Perfil brazo', extractSheetConst(sheetCode, 'SIDE_ARM_ZONES'), sideArmPoly],
  ];

  const fuera = [];
  for (const [vista, zones, poly] of groups) {
    for (const [id, d] of zones) {
      assert.ok(labels[id], `Falta etiqueta en ZONE_LABELS para "${id}" (${vista})`);
      let maxOut = 0;
      for (const sp of sampleSvgPolys(d, 20)) {
        for (const [x, y] of sp) {
          if (!pointInPoly(x, y, poly)) {
            maxOut = Math.max(maxOut, distToPoly(x, y, poly));
          }
        }
      }
      if (maxOut > 0.25) fuera.push(`${vista}/${id} (+${maxOut.toFixed(2)})`);
    }
  }
  assert.deepEqual(fuera, [], `Músculos fuera de su silueta: ${fuera.join(', ')}`);
});
