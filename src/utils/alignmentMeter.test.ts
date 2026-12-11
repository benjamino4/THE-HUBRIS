import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampSliderValue,
  computeAlignmentSliderBaseline,
  evaluateAlignmentMeter,
} from './alignmentMeter';

test('computeAlignmentSliderBaseline handles zeroed and skewed judgments', () => {
  assert.equal(computeAlignmentSliderBaseline({ kills: 0, mercies: 0 }), 50);
  assert.equal(computeAlignmentSliderBaseline({ kills: 4, mercies: 0 }), 100);
  assert.equal(computeAlignmentSliderBaseline({ kills: 0, mercies: 5 }), 0);
  assert.equal(computeAlignmentSliderBaseline({ kills: 3, mercies: 1 }), 75);
});

test('evaluateAlignmentMeter computes symmetric tilt, color ratios, and particle tones', () => {
  const neutral = evaluateAlignmentMeter(50);
  assert.equal(neutral.swordTiltDeg, 0);
  assert.equal(neutral.crimsonRatioPct, 50);
  assert.equal(neutral.azureRatioPct, 50);
  assert.equal(neutral.particleTone, 'balanced');
  assert.equal(neutral.stanceTitle, 'Balanced Arbiter');

  const butcher = evaluateAlignmentMeter(92, {
    kills: 5,
    mercies: 0,
    title: 'The Butcher',
  });
  assert.ok(butcher.swordTiltDeg > 10);
  assert.equal(butcher.particleTone, 'crimson');
  assert.equal(butcher.stanceTitle, 'The Butcher');

  const merciful = evaluateAlignmentMeter(10, {
    kills: 0,
    mercies: 5,
    title: 'The Merciful',
  });
  assert.ok(merciful.swordTiltDeg < -10);
  assert.equal(merciful.particleTone, 'azure');
  assert.equal(merciful.stanceTitle, 'The Merciful');
});

test('clampSliderValue keeps extreme inputs bounded to 0..100', () => {
  assert.equal(clampSliderValue(-25), 0);
  assert.equal(clampSliderValue(140), 100);
  assert.equal(clampSliderValue(Number.NaN), 50);
});
