import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildForgedCardDraft,
  computeGlobalEventModifiers,
  createForgedMarketListing,
  createGlobalSystemEvent,
  DEFAULT_CARD_FORGE_INPUT,
  DEFAULT_LEVEL_REQUIREMENTS,
  evaluateCardLevel1to10,
  evaluateCustomCardLevel,
  formatEventRemaining,
  getActiveSystemEvents,
  getCardLevelTierVisuals,
  getNextLevelProgressInfo,
  mapForgeTypeToSkillType,
  parseBoostModifiers,
  SKILL_CARD_MAX_LEVEL,
  validateCardForgeInput,
} from './cardForge';
import { ApiError, forgeCardServerSide } from '../api/client';

test('mapForgeTypeToSkillType maps STRIKE, TRAP, INSTANT, and SUMMON cleanly', () => {
  assert.equal(mapForgeTypeToSkillType('STRIKE'), 'attack');
  assert.equal(mapForgeTypeToSkillType('TRAP'), 'guard');
  assert.equal(mapForgeTypeToSkillType('INSTANT'), 'utility');
  assert.equal(mapForgeTypeToSkillType('SUMMON'), 'attack');
});

test('validateCardForgeInput enforces valid name, description, non-negative numbers, and at least one effect', () => {
  assert.equal(validateCardForgeInput(DEFAULT_CARD_FORGE_INPUT).ok, true);

  const missingName = validateCardForgeInput({
    ...DEFAULT_CARD_FORGE_INPUT,
    name: 'A',
  });
  assert.equal(missingName.ok, false);

  const negativeDamage = validateCardForgeInput({
    ...DEFAULT_CARD_FORGE_INPUT,
    damage: -3,
  });
  assert.equal(negativeDamage.ok, false);

  const emptyEffects = validateCardForgeInput({
    ...DEFAULT_CARD_FORGE_INPUT,
    damage: 0,
    heal: 0,
    drawCards: 0,
    bypassGuard: false,
    summonHp: 0,
    summonDamage: 0,
    scriptLogic: '',
  });
  assert.equal(emptyEffects.ok, false);
});

test('buildForgedCardDraft generates structured SkillCardData with Levels 2-10 requirements', () => {
  const card = buildForgedCardDraft({
    name: 'Shadow Vanguard',
    description: 'Strikes straight through iron stances while drawing a tactical card.',
    imageUrl: '',
    forgeType: 'STRIKE',
    rarity: 'Mythic',
    cost: 3,
    damage: 11,
    heal: 4,
    drawCards: 1,
    bypassGuard: true,
    summonHp: 0,
    summonDamage: 0,
    level2Requirement: 'Play this card 4 times',
    level3Requirement: 'Win 2 matches using this card',
    level2Boost: '+5 Base Damage',
    level3Boost: '+10 Base Damage, Add Pierce effect',
    levelRequirements: {
      ...DEFAULT_LEVEL_REQUIREMENTS,
      2: 'Play this card 4 times',
      3: 'Win 2 matches using this card',
      10: 'Play 777 times + Win 250 matches',
    },
  });

  assert.equal(card.name, 'Shadow Vanguard');
  assert.equal(card.type, 'attack');
  assert.equal(card.forgeType, 'STRIKE');
  assert.equal(card.rarity, 'Mythic');
  assert.equal(card.bonusDamage, 11);
  assert.equal(card.healAmount, 4);
  assert.equal(card.drawCardsCount, 1);
  assert.equal(card.bypassGuard, true);
  assert.equal(card.isAdminForged, true);
  assert.match(card.effect, /\+11 DMG/);
  assert.match(card.effect, /Heal \+4/);
  assert.match(card.effect, /Draw 1/);
  assert.match(card.effect, /Pierce/);
  assert.equal(card.levelUpConfig?.level2Requirement, 'Play this card 4 times');
  assert.equal(card.levelUpConfig?.levelRequirements?.[10], 'Play 777 times + Win 250 matches');
  assert.equal(card.levelUpConfig?.level3Boost, '+10 Base Damage, Add Pierce effect');

  const listing = createForgedMarketListing(card, 1);
  assert.equal(listing.seller, 'Dokkaebi Forge');
  assert.equal(listing.card.name, 'Shadow Vanguard');
  assert.ok(listing.price >= 420);
});

test('Level 1-10 progression unlocks exponentially and adds +2 base Damage / +1 Effect per level', () => {
  const card = buildForgedCardDraft(DEFAULT_CARD_FORGE_INPUT);

  const lv1 = evaluateCardLevel1to10(card, { level: 1, usageCount: 4, winsWithCard: 0 });
  assert.equal(lv1.level, 1);
  assert.equal(lv1.extraDamage, 0);
  assert.equal(lv1.extraEffect, 0);

  const lv2 = evaluateCardLevel1to10(card, { level: 1, usageCount: 10, winsWithCard: 0 });
  assert.equal(lv2.level, 2);
  assert.equal(lv2.extraDamage, 2);
  assert.equal(lv2.extraEffect, 1);

  const lv3 = evaluateCardLevel1to10(card, { level: 1, usageCount: 25, winsWithCard: 5 });
  assert.equal(lv3.level, 3);
  assert.equal(lv3.extraDamage, 4);
  assert.equal(lv3.extraEffect, 2);

  const lv5 = evaluateCardLevel1to10(card, { level: 1, usageCount: 100, winsWithCard: 30 });
  assert.equal(lv5.level, 5);
  assert.equal(lv5.extraDamage, 8);
  assert.equal(lv5.extraEffect, 4);

  const lv10 = evaluateCardLevel1to10(card, { level: 1, usageCount: 650, winsWithCard: 220 });
  assert.equal(lv10.level, SKILL_CARD_MAX_LEVEL);
  assert.equal(lv10.extraDamage, 18);
  assert.equal(lv10.extraEffect, 9);

  // Explicit custom Lv.2 & Lv.3 boosts also apply on top when authored
  const mod3 = parseBoostModifiers('+10 Base Damage, Add Pierce effect');
  assert.equal(mod3.damageBonus, 10);
  assert.equal(mod3.addsPierce, true);
  const customCard = buildForgedCardDraft({
    ...DEFAULT_CARD_FORGE_INPUT,
    level2Requirement: 'Play 5 times',
    level3Requirement: 'Win 3 matches',
    level2Boost: '+5 Base Damage',
    level3Boost: '+10 Base Damage, Add Pierce effect',
    levelRequirements: {
      ...DEFAULT_LEVEL_REQUIREMENTS,
      2: 'Play 5 times',
      3: 'Win 3 matches',
    },
  });
  const customLv3 = evaluateCustomCardLevel(customCard, { level: 1, usageCount: 6, winsWithCard: 3 });
  assert.equal(customLv3.level, 3);
  assert.equal(customLv3.extraDamage, 15);
  assert.equal(customLv3.pierceUnlocked, true);
});

test('getCardLevelTierVisuals maps 1-3 standard, 4-6 silver, 7-9 gold, and 10 cosmic MAX', () => {
  assert.equal(getCardLevelTierVisuals(1).tier, 'standard');
  assert.equal(getCardLevelTierVisuals(3).tier, 'standard');
  assert.equal(getCardLevelTierVisuals(4).tier, 'silver');
  assert.equal(getCardLevelTierVisuals(6).cardFrameClass, 'card-tier-silver');
  assert.equal(getCardLevelTierVisuals(7).tier, 'gold');
  assert.equal(getCardLevelTierVisuals(9).cardFrameClass, 'card-tier-gold');
  const cosmic = getCardLevelTierVisuals(10);
  assert.equal(cosmic.tier, 'cosmic');
  assert.equal(cosmic.isMaxLevel, true);
  assert.equal(cosmic.cardFrameClass, 'card-tier-cosmic');
});

test('getNextLevelProgressInfo formats exact next-level grind progress and MAX state', () => {
  const card = buildForgedCardDraft(DEFAULT_CARD_FORGE_INPUT);
  const infoLv1 = getNextLevelProgressInfo(card, { level: 1, usageCount: 4, winsWithCard: 0 });
  assert.equal(infoLv1.nextLevel, 2);
  assert.equal(infoLv1.playsTarget, 10);
  assert.equal(infoLv1.progressPct, 40);
  assert.match(infoLv1.formattedSummary, /Level 2: Play 10 times/);

  const infoLv7 = getNextLevelProgressInfo(card, { level: 7, usageCount: 250, winsWithCard: 90 });
  assert.equal(infoLv7.nextLevel, 8);
  assert.equal(infoLv7.playsTarget, 320);
  assert.equal(infoLv7.winsTarget, 120);
  assert.match(infoLv7.formattedSummary, /Level 8: Play 320 times \+ Win 120 matches/);

  const infoLv10 = getNextLevelProgressInfo(card, { level: 10, usageCount: 700, winsWithCard: 250 });
  assert.equal(infoLv10.isMaxLevel, true);
  assert.equal(infoLv10.progressPct, 100);
});

test('forgeCardServerSide requires Bearer token and refuses unauthorized requests', async () => {
  await assert.rejects(
    () => forgeCardServerSide(DEFAULT_CARD_FORGE_INPUT, '', { previewDelayMs: 5 }),
    (err: unknown) => err instanceof ApiError && err.status === 401
  );

  const origFetch = globalThis.fetch;
  try {
    // 1. Live server HTTP 401 must propagate immediately without local bypass
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ error: 'Unauthorized', code: 'ADMIN_FORGE_UNAUTHORIZED' }), {
        status: 401,
        headers: { 'content-type': 'application/json' },
      })) as typeof fetch;

    await assert.rejects(
      () => forgeCardServerSide(DEFAULT_CARD_FORGE_INPUT, 'WRONG_TOKEN', { previewDelayMs: 5 }),
      (err: unknown) => err instanceof ApiError && err.status === 401
    );

    // 2. Static preview fallback (404) checks DOKKAEBI_MASTER_KEY cleanly
    globalThis.fetch = (async () => new Response('Not Found', { status: 404 })) as typeof fetch;

    await assert.rejects(
      () => forgeCardServerSide(DEFAULT_CARD_FORGE_INPUT, 'WRONG_TOKEN', { previewDelayMs: 5 }),
      (err: unknown) => err instanceof ApiError && err.status === 401
    );

    const forged = await forgeCardServerSide(DEFAULT_CARD_FORGE_INPUT, 'DOKKAEBI_MASTER_KEY', {
      previewDelayMs: 5,
    });
    assert.equal(forged.ok, true);
    assert.equal(forged.card.name, DEFAULT_CARD_FORGE_INPUT.name);
    assert.equal(forged.card.level, 1);
  } finally {
    globalThis.fetch = origFetch;
  }
});

test('Global System Events enforce 24h duration, expiration, and PvM coin / VIT modifiers', () => {
  const now = Date.UTC(2026, 5, 1, 12, 0, 0);
  const pvmEvt = createGlobalSystemEvent(
    {
      title: 'Dokkaebi Golden Tide',
      description: 'Double Coins from PvM',
      effectType: 'double_pvm_coins',
      durationHours: 24,
    },
    now
  );
  const vitEvt = createGlobalSystemEvent(
    {
      title: 'Constellation Vigor',
      description: 'All Player VIT increased by 20%',
      effectType: 'vit_boost_20',
      durationHours: 24,
    },
    now
  );

  assert.equal(formatEventRemaining(pvmEvt.expiresAt, now), '24h 00m left');
  assert.equal(getActiveSystemEvents([pvmEvt, vitEvt], now + 23 * 3600 * 1000).length, 2);
  assert.equal(getActiveSystemEvents([pvmEvt, vitEvt], now + 25 * 3600 * 1000).length, 0);

  const mods = computeGlobalEventModifiers([pvmEvt, vitEvt], now + 1000);
  assert.equal(mods.pvmCoinMultiplier, 2);
  assert.equal(mods.wilPercentBonus, 20);
  assert.ok(Math.abs(mods.wilMultiplier - 1.2) < 0.0001);
});

