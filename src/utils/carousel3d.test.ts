import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCarouselCardTransform,
  resolveSwipeSnapIndex,
} from './carousel3d';

test('centered carousel card is 100% scaled, fully opaque, and unrotated', () => {
  const center = computeCarouselCardTransform(0, 220);
  assert.equal(center.scale, 1);
  assert.equal(center.opacity, 1);
  assert.equal(center.rotateY, 0);
  assert.equal(center.translateY, 0);
  assert.equal(center.isFocused, true);
});

test('left and right cover-flow cards scale to 0.75, fade to 0.4, and rotate ±45deg', () => {
  const rightCard = computeCarouselCardTransform(220, 220);
  const leftCard = computeCarouselCardTransform(-220, 220);

  assert.equal(rightCard.scale, 0.75);
  assert.equal(rightCard.opacity, 0.4);
  assert.equal(rightCard.rotateY, -45);
  assert.equal(leftCard.scale, 0.75);
  assert.equal(leftCard.opacity, 0.4);
  assert.equal(leftCard.rotateY, 45);
  assert.equal(rightCard.isFocused, false);
  assert.equal(leftCard.isFocused, false);
});

test('resolveSwipeSnapIndex snaps smoothly to next/previous slide and clamps bounds', () => {
  assert.equal(
    resolveSwipeSnapIndex({
      currentIndex: 1,
      totalCount: 5,
      dragOffsetX: -72,
      velocityX: -120,
      stridePx: 220,
    }),
    2
  );
  assert.equal(
    resolveSwipeSnapIndex({
      currentIndex: 2,
      totalCount: 5,
      dragOffsetX: 80,
      velocityX: 150,
      stridePx: 220,
    }),
    1
  );
  assert.equal(
    resolveSwipeSnapIndex({
      currentIndex: 0,
      totalCount: 5,
      dragOffsetX: 180,
      velocityX: 300,
      stridePx: 220,
    }),
    0
  );
});
