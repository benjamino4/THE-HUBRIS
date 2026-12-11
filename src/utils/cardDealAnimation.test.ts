import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDeckDrawDealMotion,
  buildSkillZoneDealMotion,
  computeDrawHoloPulse,
} from './cardDealAnimation';

test('buildSkillZoneDealMotion follows Card Deal spring spec (rotateY 180->0, scale 0.5->1, stiffness 200)', () => {
  const cfg = buildSkillZoneDealMotion({ fromX: -48, fromY: 210, toX: 0, toY: -12 });

  assert.equal(cfg.initial.rotateY, 180);
  assert.equal(cfg.initial.scale, 0.5);
  assert.equal(cfg.initial.x, -48);
  assert.equal(cfg.initial.y, 210);

  assert.equal(cfg.animate.rotateY, 0);
  assert.equal(cfg.animate.scale, 1);
  assert.equal(cfg.animate.x, 0);
  assert.equal(cfg.animate.y, -12);

  assert.equal(cfg.transition.type, 'spring');
  assert.equal(cfg.transition.stiffness, 200);
});

test('buildDeckDrawDealMotion flips from deck face-down at scale 0.5 to hand at scale 1', () => {
  const cfg = buildDeckDrawDealMotion();

  assert.equal(cfg.initial.rotateY, 180);
  assert.equal(cfg.initial.scale, 0.5);
  assert.equal(cfg.animate.rotateY, 0);
  assert.equal(cfg.animate.scale, 1);
  assert.equal(cfg.transition.type, 'spring');
  assert.equal(cfg.transition.stiffness, 200);
});

test('computeDrawHoloPulse sweeps 3D tilt and CSS holo variables across draw pulse', () => {
  const start = computeDrawHoloPulse(0);
  const mid = computeDrawHoloPulse(0.5);
  const end = computeDrawHoloPulse(1);

  assert.equal(start.styleVars['--card-opacity'], 1);
  assert.notEqual(start.styleVars['--background-x'], end.styleVars['--background-x']);
  assert.ok(mid.rotation.x > 0);
  assert.ok(Math.abs(start.rotation.y) > Math.abs(mid.rotation.y));
});
