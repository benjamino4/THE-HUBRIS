import test from 'node:test';
import assert from 'node:assert/strict';
import { CURSED_SKILL_CARDS } from '../data/skills';
import { MONSTER_ROSTER } from '../data/monsters';
import { STIGMA_CATALOG } from '../data/stigmas';
import { PlayerStats, SkillCardData } from '../types';
import {
  computeCombatStatsPreview,
  computeFleeSuccessChance,
  computeMaxWil,
  computePvmRetreatPenalty,
  DEFAULT_ENGINE_CONFIG,
  getSkillSlotRole,
  resolveCombatTurn,
} from './battleEngine';

const BALANCED_STATS: PlayerStats = {
  pwr: 10,
  shd: 10,
  gui: 10,
  wil: 10,
};

test('WILL maps 1:1 to player and monster Max HP via computeMaxWil', () => {
  assert.equal(computeMaxWil(10), 10);
  assert.equal(computeMaxWil(20), 20);

  for (const monster of MONSTER_ROSTER) {
    assert.equal(
      monster.character.maxWil,
      computeMaxWil(monster.character.stats.wil),
      `${monster.character.name} Max WILL should match its WIL 1:1`
    );
  }
});

test('all 4 psychological stats affect Combat V3 preview accurately', () => {
  const basePreview = computeCombatStatsPreview(BALANCED_STATS);

  const highPwr = computeCombatStatsPreview({ ...BALANCED_STATS, pwr: 22 });
  const highShd = computeCombatStatsPreview({ ...BALANCED_STATS, shd: 22 });
  const highGui = computeCombatStatsPreview({ ...BALANCED_STATS, gui: 22 });
  const highWil = computeCombatStatsPreview({ ...BALANCED_STATS, wil: 22 });

  assert.ok(highPwr.clashPower > basePreview.clashPower, 'PWR increases clashPower');
  assert.ok(highShd.shieldPower > basePreview.shieldPower, 'SHD increases shieldPower');
  assert.ok(highGui.trapPotency > basePreview.trapPotency, 'GUI increases trapPotency');
  assert.ok(highGui.fleeChance > basePreview.fleeChance, 'GUI increases fleeChance');
  assert.ok(highWil.maxWil > basePreview.maxWil, 'WIL increases maxWil');
});

test('Combat V3 POWER vs POWER deals difference to lower PWR fighter and supports Equip Card buff', () => {
  const atkEquip: SkillCardData = {
    id: 'eq-pwr-5',
    name: 'Breaker Cleave',
    type: 'attack',
    slotRole: 'equip',
    effect: '+5 PWR',
    bonusDamage: 5,
  };

  // Player PWR 10 + 5 Equip = 15 vs Opponent PWR 10 => Opponent takes 5 difference
  const winClash = resolveCombatTurn({
    playerAction: 'ATTACK',
    opponentAction: 'ATTACK',
    playerStats: BALANCED_STATS,
    opponentStats: BALANCED_STATS,
    playerEquipCard: atkEquip,
    playerCurrentWil: 10,
    playerMaxWil: 10,
    opponentCurrentWil: 15,
    opponentMaxWil: 15,
    rng: () => 0.5,
  });

  assert.equal(winClash.playerEquipActivated, true);
  assert.equal(winClash.playerEquipBuffs.pwr, 5);
  assert.equal(winClash.dmgToOpponent, 5);
  assert.equal(winClash.dmgToPlayer, 0);
  assert.equal(winClash.nextOpponentWil, 10);
});

test('Combat V3 POWER vs SHIELD reduces damage, shatters Shield when PWR > SHD, and deals recoil when SHD > PWR', () => {
  // Attack 16 vs Guard Shield 10 -> 6 damage + opponentShieldShattered = true
  const shatterTurn = resolveCombatTurn({
    playerAction: 'ATTACK',
    opponentAction: 'GUARD',
    playerStats: { ...BALANCED_STATS, pwr: 16 },
    opponentStats: BALANCED_STATS,
    playerCurrentWil: 10,
    playerMaxWil: 10,
    opponentCurrentWil: 15,
    opponentMaxWil: 15,
    rng: () => 0.5,
  });
  assert.equal(shatterTurn.dmgToOpponent, 6);
  assert.equal(shatterTurn.opponentShieldShattered, true);

  // Attack 10 vs Guard Shield 17 -> 0 damage + attacker takes 7 recoil
  const recoilTurn = resolveCombatTurn({
    playerAction: 'ATTACK',
    opponentAction: 'GUARD',
    playerStats: BALANCED_STATS,
    opponentStats: { ...BALANCED_STATS, shd: 17 },
    playerCurrentWil: 15,
    playerMaxWil: 15,
    opponentCurrentWil: 15,
    opponentMaxWil: 15,
    rng: () => 0.5,
  });
  assert.equal(recoilTurn.dmgToOpponent, 0);
  assert.equal(recoilTurn.opponentShieldShattered, false);
  assert.equal(recoilTurn.dmgToPlayer, 7);
  assert.equal(recoilTurn.nextPlayerWil, 8);
});

test('Combat V3 TRAP triggers vs ATTACK (negating attack + 2x dmg) and fails vs GUARD (stealing 1 Stamina)', () => {
  const trapCard: SkillCardData = {
    id: 'trap-1',
    name: 'Iron Bulwark Trap',
    type: 'guard',
    slotRole: 'trap',
    effect: 'Trap +6',
    bonusBlock: 6,
  };
  assert.equal(getSkillSlotRole(trapCard), 'trap');

  // Trap vs Attack -> negates opponent attack (0 to player) + 2x Trap dmg
  const sprung = resolveCombatTurn({
    playerAction: 'GUARD',
    opponentAction: 'ATTACK',
    playerStats: BALANCED_STATS,
    opponentStats: { ...BALANCED_STATS, pwr: 22 },
    playerTrapCard: trapCard,
    playerCurrentWil: 10,
    playerMaxWil: 10,
    opponentCurrentWil: 20,
    opponentMaxWil: 20,
    playerStamina: 3,
    opponentStamina: 3,
    rng: () => 0.5,
  });
  assert.equal(sprung.playerTrapTriggered, true);
  assert.equal(sprung.dmgToPlayer, 0);
  assert.ok(sprung.dmgToOpponent >= 8, 'Trap deals 2x counter damage');

  // GUILE vs SHIELD -> Trap fails against Opponent GUARD & Opponent steals 1 Stamina
  const blockedTrap = resolveCombatTurn({
    playerAction: 'ATTACK',
    opponentAction: 'GUARD',
    playerStats: BALANCED_STATS,
    opponentStats: BALANCED_STATS,
    playerTrapCard: trapCard,
    playerCurrentWil: 10,
    playerMaxWil: 10,
    opponentCurrentWil: 20,
    opponentMaxWil: 20,
    playerStamina: 3,
    opponentStamina: 2,
    rng: () => 0.5,
  });
  assert.equal(blockedTrap.playerTrapTriggered, false);
  assert.equal(blockedTrap.trapFailedVsShield, 'player');
  assert.equal(blockedTrap.staminaStolenBy, 'opponent');
  assert.equal(blockedTrap.nextPlayerStamina, 2);
  assert.equal(blockedTrap.nextOpponentStamina, 3);
});

test('FLEE action uses higher GUILE to escape cleanly or takes damage on failure', () => {
  const highGuiChance = computeFleeSuccessChance(
    { ...BALANCED_STATS, gui: 22 },
    BALANCED_STATS
  );
  assert.ok(highGuiChance > 0.75);

  const escaped = resolveCombatTurn({
    playerAction: 'FLEE',
    opponentAction: 'ATTACK',
    playerStats: { ...BALANCED_STATS, gui: 22 },
    opponentStats: BALANCED_STATS,
    playerCurrentWil: 9,
    playerMaxWil: 10,
    opponentCurrentWil: 10,
    opponentMaxWil: 10,
    rng: () => 0.1,
  });
  assert.equal(escaped.fled, true);
  assert.equal(escaped.dmgToPlayer, 0);
  assert.equal(escaped.nextPlayerWil, 9);

  const failed = resolveCombatTurn({
    playerAction: 'FLEE',
    opponentAction: 'ATTACK',
    playerStats: BALANCED_STATS,
    opponentStats: { ...BALANCED_STATS, pwr: 18 },
    playerCurrentWil: 15,
    playerMaxWil: 15,
    opponentCurrentWil: 15,
    opponentMaxWil: 15,
    rng: () => 0.99,
  });
  assert.equal(failed.fled, false);
  assert.ok(failed.dmgToPlayer > 0);
  assert.ok(failed.nextPlayerWil < 15);
});

test('Stigma triggers automatically mid-combat when WILL drops below threshold', () => {
  const blessedStigma = STIGMA_CATALOG.find((s) => s.type === 'blessed')!;
  const turn = resolveCombatTurn({
    playerAction: 'ATTACK',
    opponentAction: 'ATTACK',
    playerStats: BALANCED_STATS,
    opponentStats: { ...BALANCED_STATS, pwr: 19 },
    playerCurrentWil: 8,
    playerMaxWil: 12,
    opponentCurrentWil: 12,
    opponentMaxWil: 12,
    playerEquippedStigmas: [blessedStigma],
    playerConsumedStigmas: [],
    rng: () => 0.5,
  });

  assert.ok(turn.activatedStigmas.some((e) => e.stigmaId === blessedStigma.id && e.owner === 'player'));
  assert.ok(turn.nextPlayerWil > 8, 'Blessed Stigma negates lethal damage and heals WILL');
});

test('Cursed cards, PVM retreat penalties, and System Overrides function under Combat V3', () => {
  const bloodPact: SkillCardData = {
    ...CURSED_SKILL_CARDS[0],
    id: 'cursed-test-1',
  };
  const pactTurn = resolveCombatTurn({
    playerAction: 'ATTACK',
    opponentAction: 'GUARD',
    playerStats: BALANCED_STATS,
    opponentStats: { ...BALANCED_STATS, shd: 18 },
    playerEquipCard: bloodPact,
    playerCurrentWil: 15,
    playerMaxWil: 15,
    opponentCurrentWil: 20,
    opponentMaxWil: 20,
    engineConfig: DEFAULT_ENGINE_CONFIG,
    rng: () => 0.5,
  });
  assert.ok(pactTurn.dmgToOpponent >= 5, 'Blood Pact pierces enemy Guard');
  assert.ok(pactTurn.cursedRecoilDamage >= 1, 'Blood Pact inflicts WIL recoil');

  const commonAbandon = computePvmRetreatPenalty(1200, 'Common', 'abandon');
  const mythicAbandon = computePvmRetreatPenalty(1200, 'Mythic', 'abandon');
  assert.equal(commonAbandon.coinPenalty, 120);
  assert.ok(mythicAbandon.coinPenalty > commonAbandon.coinPenalty);

  const missed = resolveCombatTurn({
    playerAction: 'ATTACK',
    opponentAction: 'GUARD',
    playerStats: BALANCED_STATS,
    opponentStats: BALANCED_STATS,
    playerCurrentWil: 20,
    playerMaxWil: 20,
    opponentCurrentWil: 20,
    opponentMaxWil: 20,
    systemOverride: { playerHitRate: 0 },
    rng: () => 0.5,
  });
  assert.equal(missed.playerMissed, true);
  assert.equal(missed.opponentPopText, 'MISSED!');
});
