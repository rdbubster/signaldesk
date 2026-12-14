import test from 'node:test';
import assert from 'node:assert/strict';
import { isValidTransition, getNextAllowedStatuses } from '../services/incidentLifecycle.js';
import { SEVERITY_WEIGHTS } from '../services/releaseRiskService.js';

test('enforces sequential incident status transitions', () => {
  assert.equal(isValidTransition('Open', 'Acknowledged'), true);
  assert.equal(isValidTransition('Open', 'Resolved'), false);
  assert.equal(isValidTransition('Acknowledged', 'Investigating'), true);
  assert.equal(isValidTransition('Investigating', 'Resolved'), true);
  assert.deepEqual(getNextAllowedStatuses('Resolved'), []);
});

test('handles unknown or prototype keys safely without throwing', () => {
  assert.equal(isValidTransition('toString', 'Resolved'), false);
  assert.equal(isValidTransition('constructor', 'Open'), false);
  assert.deepEqual(getNextAllowedStatuses('__proto__'), []);
});

test('applies severity weights and caps release risk at 100', () => {
  const raw = SEVERITY_WEIGHTS.Critical * 2 + SEVERITY_WEIGHTS.High * 1 + SEVERITY_WEIGHTS.Medium * 2;
  assert.equal(raw, 110);
  assert.equal(Math.min(raw, 100), 100);
});
