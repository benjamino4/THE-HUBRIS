import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getAdaptiveParticleCount,
  getHeroRimTheme,
  HERO_CARD_DEFAULT_TILT,
  HERO_CARD_MINI_TILT,
  HOME_CENTERPIECE_VARIANTS,
  HOME_DISCS_SLIDE_VARIANTS,
  HOME_RISE_OBELISK_VARIANTS,
  HOME_SLIDE_LEFT_VARIANTS,
  HOME_SLIDE_RIGHT_VARIANTS,
  HOME_SPATIAL_STAGE_VARIANTS,
  isDocumentVisible,
  MOBILE_PARTICLE_CAP,
  SPATIAL_STAGGER_ITEM_VARIANTS,
  SPATIAL_TAB_CONTAINER_VARIANTS,
} from './spatialHud';

test('getAdaptiveParticleCount caps mobile particle rendering at 30 particles', () => {
  assert.equal(getAdaptiveParticleCount(390, 72), MOBILE_PARTICLE_CAP);
  assert.equal(getAdaptiveParticleCount(767, 42), MOBILE_PARTICLE_CAP);
  assert.equal(getAdaptiveParticleCount(390, 18), 18);
  assert.equal(getAdaptiveParticleCount(1280, 48), 48);
  assert.equal(getAdaptiveParticleCount(0, 48), MOBILE_PARTICLE_CAP);
});

test('isDocumentVisible pauses rAF loops whenever visibilityState is not visible', () => {
  assert.equal(isDocumentVisible({ visibilityState: 'visible', hidden: false }), true);
  assert.equal(isDocumentVisible({ visibilityState: 'hidden', hidden: true }), false);
  assert.equal(isDocumentVisible({ visibilityState: 'prerender', hidden: true }), false);
  assert.equal(isDocumentVisible({ hidden: true }), false);
  assert.equal(isDocumentVisible(undefined), true);
});

test('getHeroRimTheme resolves distinct primary-type rim light colors and preserves 3D ID card angles', () => {
  const pwr = getHeroRimTheme('PWR');
  const shd = getHeroRimTheme('SHD');
  const gui = getHeroRimTheme('GUI');
  const wil = getHeroRimTheme('WIL');

  assert.notEqual(pwr.auraColor, shd.auraColor);
  assert.notEqual(gui.auraColor, wil.auraColor);
  assert.equal(HERO_CARD_DEFAULT_TILT.rotateY, 15);
  assert.equal(HERO_CARD_DEFAULT_TILT.rotateX, 10);
  assert.equal(HERO_CARD_MINI_TILT.rotateY, 16);
});

test('spatial Framer Motion presets use staggerChildren and compositor-only transform/opacity', () => {
  const visible = SPATIAL_TAB_CONTAINER_VARIANTS.visible as {
    transition?: { staggerChildren?: number };
  };
  assert.ok((visible.transition?.staggerChildren ?? 0) > 0);
  const itemVisible = SPATIAL_STAGGER_ITEM_VARIANTS.visible as Record<string, unknown>;
  assert.ok('opacity' in itemVisible);
  assert.ok('y' in itemVisible);
  assert.equal('width' in itemVisible, false);
  assert.equal('height' in itemVisible, false);
});

test('Home spatial stage presets stagger distinct directional entrances cleanly', () => {
  const stageVisible = HOME_SPATIAL_STAGE_VARIANTS.visible as {
    transition?: { staggerChildren?: number };
  };
  assert.ok((stageVisible.transition?.staggerChildren ?? 0) > 0);
  assert.ok(((HOME_SLIDE_LEFT_VARIANTS.hidden as { x?: number }).x ?? 0) < 0);
  assert.ok(((HOME_SLIDE_RIGHT_VARIANTS.hidden as { x?: number }).x ?? 0) > 0);
  assert.equal((HOME_CENTERPIECE_VARIANTS.visible as { opacity?: number }).opacity, 1);
  assert.ok(((HOME_RISE_OBELISK_VARIANTS.hidden as { y?: number }).y ?? 0) > 0);
  assert.ok(((HOME_DISCS_SLIDE_VARIANTS.hidden as { x?: number }).x ?? 0) > 0);
});
