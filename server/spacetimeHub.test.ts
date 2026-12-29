import test from 'node:test';
import assert from 'node:assert/strict';
import {
  sanitizeText,
  validateSafeFilePath,
  buildNavigationEvent,
  createInitialSystemPresences,
} from './spacetimeHub.js';

test('validateSafeFilePath allows valid paths and blocks traversal', () => {
  assert.equal(validateSafeFilePath('src/core/infinityEngine.ts'), 'src/core/infinityEngine.ts');
  assert.equal(validateSafeFilePath('../secret.env'), null);
  assert.equal(validateSafeFilePath('src/../../etc/passwd'), null);
  assert.equal(validateSafeFilePath('src/%2e%2e/config.ts'), null);
  assert.equal(validateSafeFilePath('   '), null);
});

test('sanitizeText strips control characters and clamps length', () => {
  assert.equal(sanitizeText('  Eterna\u0000\nHost  ', 20), 'EternaHost');
  assert.equal(sanitizeText('a'.repeat(50), 10).length, 10);
});

test('buildNavigationEvent validates kind, target, and color', () => {
  const valid = buildNavigationEvent({
    agentId: 'op-1',
    agentName: 'FaerAlex',
    color: '#10b981',
    beingMode: 'MK-3',
    kind: 'file-open',
    target: 'src/core/infinityEngine.ts',
  }, 1700000000000);
  assert.ok(valid);
  assert.equal(valid.kind, 'file-open');
  assert.equal(valid.beingMode, 'MK-3');
  assert.equal(valid.color, '#10b981');

  const badColor = buildNavigationEvent({
    kind: 'screen',
    target: 'host',
    color: 'javascript:alert(1)',
  });
  assert.ok(badColor);
  assert.equal(badColor.color, '#fb923c');

  const badKind = buildNavigationEvent({
    kind: 'drop-table',
    target: 'users',
  });
  assert.equal(badKind, null);
});

test('createInitialSystemPresences seeds core PRM system workers', () => {
  const seeded = createInitialSystemPresences(123456);
  assert.equal(seeded.length, 3);
  assert.ok(seeded.every((p) => p.isSystemAgent === true && p.updatedAt === 123456));
});
