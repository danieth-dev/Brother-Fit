import test from 'node:test';
import assert from 'node:assert/strict';

import {
  LONG_WAIT_DELAY_MS,
  LONG_WAIT_MIN_VISIBLE_MS,
  remainingVisibleMs,
} from '../js/utils/long-wait.js';
import { changedCharIndices } from '../js/utils/number-flow.js';

test('espera inteligente: constantes 400 ms de umbral y 300 ms mínimo visible', () => {
  assert.equal(LONG_WAIT_DELAY_MS, 400);
  assert.equal(LONG_WAIT_MIN_VISIBLE_MS, 300);
  assert.equal(remainingVisibleMs(100), 200);
  assert.equal(remainingVisibleMs(350), 0);
  assert.equal(remainingVisibleMs(-10), 300);
});

test('números vivos: detecta solo los dígitos modificados', () => {
  const same = changedCharIndices('75.0', '75.0');
  assert.equal(same.size, 0);

  const dec = changedCharIndices('75.0', '75.4');
  assert.deepEqual([...dec], [3]);

  const lenChange = changedCharIndices('980', '1,020');
  assert.equal(lenChange.has(0), true);
  assert.equal(lenChange.has(1), true);
  assert.equal(lenChange.has(4), false);
});
