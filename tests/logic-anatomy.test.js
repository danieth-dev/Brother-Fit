import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ANATOMY, muscleAnatomy, muscleFocus, anatomySummaryForFit, anatomyZones } from '../js/services/anatomy.js';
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
    assert.ok(info.principal, `Falta motor principal en "${nombre}"`);
    assert.ok(Array.isArray(info.secundarios), `secundarios debe ser lista en "${nombre}"`);
  }
});

test('anatomía usa nombres anatómicos reales sin jerga ni mecánica mezclada', () => {
  for (const [nombre, entry] of Object.entries(ANATOMY)) {
    const texts = [
      entry.principal,
      entry.enfasis || '',
      ...entry.secundarios,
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

test('pectoral mayor y pectoral menor se distinguen correctamente', () => {
  const plano = muscleAnatomy('Press banca');
  assert.equal(plano.principal, 'pectoral mayor');
  assert.equal(plano.enfasis, 'porción esternocostal');
  assert.equal(muscleFocus('Press banca'), 'pectoral mayor (énfasis esternocostal) y tríceps braquial');

  const inclinado = muscleAnatomy('Press inclinado con mancuernas');
  assert.equal(inclinado.principal, 'pectoral mayor');
  assert.equal(inclinado.enfasis, 'porción clavicular');
  assert.equal(muscleFocus('Press inclinado con mancuernas'), 'pectoral mayor (énfasis clavicular)');

  const fondos = muscleAnatomy('Fondos');
  assert.ok(fondos.secundarios.some((s) => s.includes('pectoral menor (estabilizador escapular)')));
  assert.ok(fondos.secundarios.some((s) => s.includes('porción abdominal')));
});

test('muscleFocus y muscleAnatomy resuelven sin tildes ni mayúsculas y omiten propios', () => {
  assert.equal(muscleFocus('EXTENSIÓN DE PIERNA'), 'cuádriceps (énfasis en recto femoral)');
  assert.equal(muscleFocus('extension de pierna'), 'cuádriceps (énfasis en recto femoral)');
  assert.equal(muscleAnatomy('Remo en maquina propio'), null);
  assert.equal(muscleFocus('Remo en maquina propio'), '');
});

test('todo ejercicio del catálogo BASE ilumina al menos una zona del mapa anatómico', () => {
  for (const [nombre] of BASE) {
    const z = anatomyZones(nombre);
    assert.ok(z, `Sin zonas para "${nombre}"`);
    assert.ok(z.enfasis.length + z.principal.length > 0, `Sin zona principal/énfasis en "${nombre}"`);
  }
  const inclinado = anatomyZones('Press inclinado con mancuernas');
  assert.deepEqual(inclinado.enfasis, ['pec-clavicular']);
  assert.ok(inclinado.principal.includes('pec-esternocostal'));
  assert.ok(inclinado.secundarios.includes('deltoides-anterior'));
});
