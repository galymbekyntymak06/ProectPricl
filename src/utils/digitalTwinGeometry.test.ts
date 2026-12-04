import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeOrbitPosition,
  generateDigitalTwinParticles,
} from './digitalTwinGeometry';

test('generateDigitalTwinParticles формирует корректные и детерминированные буферы', () => {
  const first = generateDigitalTwinParticles(600, 42);
  const second = generateDigitalTwinParticles(600, 42);

  assert.equal(first.count, 600);
  assert.equal(first.positions.length, 600 * 3);
  assert.equal(first.colors.length, 600 * 3);
  assert.deepEqual(first.positions, second.positions);
  assert.deepEqual(first.colors, second.colors);

  for (let i = 0; i < first.colors.length; i++) {
    const channel = first.colors[i];
    assert.ok(Number.isFinite(channel), 'Цветовой канал должен быть конечным числом');
    assert.ok(channel >= 0 && channel <= 1, 'Цветовой канал в диапазоне 0..1');
  }
});

test('computeOrbitPosition сохраняет радиус относительно центра с учётом yOffset', () => {
  const radius = 2.2;
  const yOffset = 0.35;
  const pos = computeOrbitPosition({
    radius,
    angle: Math.PI / 3,
    tiltX: 0.4,
    tiltZ: -0.25,
    yOffset,
  });

  const dy = pos.y - yOffset;
  const distance = Math.hypot(pos.x, dy, pos.z);
  assert.ok(Math.abs(distance - radius) < 1e-6);
});
