import test from 'node:test';
import assert from 'node:assert/strict';
import { computeParallaxOffset, mapOrientationToParallax } from './parallax';

test('computeParallaxOffset maps normalized [-1, 1] coordinates into [-10, 10] px and clamps extremes', () => {
  assert.deepEqual(computeParallaxOffset(0, 0, 10), { x: 0, y: 0 });
  assert.deepEqual(computeParallaxOffset(0.5, -0.5, 10), { x: 5, y: -5 });
  assert.deepEqual(computeParallaxOffset(2.5, -4, 10), { x: 10, y: -10 });
});

test('mapOrientationToParallax maps device tilt angles into clamped [-1, 1] axes', () => {
  assert.deepEqual(mapOrientationToParallax(0, 45), { x: 0, y: 0 });
  assert.deepEqual(mapOrientationToParallax(30, 75), { x: 1, y: 1 });
  assert.deepEqual(mapOrientationToParallax(-60, -15), { x: -1, y: -1 });
});
