import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assignPortalEmberZone,
  computePortalCardTilt,
  computePortalStageTilt,
} from './portalTilt';

test('computePortalCardTilt centers at 0deg and tilts toward hovered edges within maxDeg', () => {
  const rect = { left: 100, top: 200, width: 400, height: 300 };

  const center = computePortalCardTilt(300, 350, rect, 10);
  assert.deepEqual(center, { rotateX: 0, rotateY: 0 });

  const topRight = computePortalCardTilt(500, 200, rect, 10);
  assert.deepEqual(topRight, { rotateX: 10, rotateY: 10 });

  const bottomLeft = computePortalCardTilt(100, 500, rect, 10);
  assert.deepEqual(bottomLeft, { rotateX: -10, rotateY: -10 });

  // Extreme pointer outside bounds stays clamped
  const extreme = computePortalCardTilt(2000, -500, rect, 10);
  assert.deepEqual(extreme, { rotateX: 10, rotateY: 10 });

  // Degenerate bounds default safely to zero tilt
  assert.deepEqual(
    computePortalCardTilt(150, 150, { left: 0, top: 0, width: 0, height: 100 }, 10),
    { rotateX: 0, rotateY: 0 }
  );
});

test('assignPortalEmberZone partitions left PvP sparks as cyan and right PvM embers as crimson', () => {
  assert.equal(assignPortalEmberZone(120, 1000), 'cyan');
  assert.equal(assignPortalEmberZone(499, 1000), 'cyan');
  assert.equal(assignPortalEmberZone(500, 1000), 'crimson');
  assert.equal(assignPortalEmberZone(920, 1000), 'crimson');
});

test('computePortalStageTilt angles the portal chamber subtly toward hovered PvP or PvM rift', () => {
  assert.deepEqual(computePortalStageTilt(null), { rotateX: 0, rotateY: 0 });
  assert.deepEqual(computePortalStageTilt('pvp', 2.5), { rotateX: 1, rotateY: -2.5 });
  assert.deepEqual(computePortalStageTilt('pvm', 2.5), { rotateX: 1, rotateY: 2.5 });
});

