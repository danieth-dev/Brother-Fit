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

  const sentadilla = muscleAnatomy('Sentadilla');
  assert.deepEqual(sentadilla.principales, ['cuádriceps', 'glúteo mayor']);
  assert.equal(muscleFocus('Sentadilla'), 'cuádriceps y glúteo mayor');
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
  const sheetCode = readFileSync(new URL('../js/utils/anatomy-sheet.js', import.meta.url), 'utf8');
  const svgZones = new Set([...sheetCode.matchAll(/\['([a-z-]+)',/g)].map((m) => m[1]));

  for (const [nombre] of BASE) {
    const info = muscleAnatomy(nombre);
    const z = anatomyZones(nombre);
    assert.ok(z && z.enfasis.length + z.principal.length > 0, `Sin zona principal/énfasis en "${nombre}"`);

    for (const label of [...info.principales, ...info.secundarios]) {
      const mapped = zonesForLabel(label);
      assert.ok(mapped.length > 0, `El músculo "${label}" de "${nombre}" no tiene zona mapeada en anatomy.js`);
      for (const zoneId of mapped) {
        assert.ok(svgZones.has(zoneId), `La zona "${zoneId}" de "${nombre}" no existe en anatomy-sheet.js`);
      }
    }
  }

  assert.deepEqual(zonesForLabel('supraespinoso'), ['supraespinoso']);
  assert.deepEqual(zonesForLabel('redondo menor'), ['redondo-menor']);

  const lat = anatomyZones('Elevaciones laterales');
  assert.deepEqual(lat.principal, ['deltoides-lateral']);
  assert.equal(lat.principal.includes('deltoides-posterior'), false);
  assert.equal(lat.secundarios.includes('deltoides-posterior'), false);
  assert.equal(muscleFocus('Elevaciones laterales'), 'deltoides · lateral');

  const face = anatomyZones('Jalón a la cara');
  assert.deepEqual(face.principal, ['deltoides-posterior']);
  assert.equal(face.principal.includes('deltoides-anterior'), false);
  assert.equal(muscleFocus('Jalón a la cara'), 'deltoides · posterior');
});
