import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HIDDEN_SCENARIO_ARENAS,
  PVM_BAD_OMEN_ARENAS,
} from '../data/arenas';
import { calculateMaxWil } from '../data/characters';
import { MONSTER_ROSTER } from '../data/monsters';
import {
  createMonsterFighterCharacter,
  evaluateHiddenScenarioTrigger,
  formatCharacterStatReadout,
  getMonsterBadOmenArena,
  getMonsterVictoryRewards,
  pickMonsterExclusiveSkill,
  rollMonsterEncounter,
  rollMonsterSkillDrop,
  shouldHideMonsterInfo,
  verifyMonsterSkillsNotInPackPool,
} from './pvmEngine';

test('arena pool defines 5 Hidden Scenario backgrounds and 5 PVM Bad Omen backgrounds', () => {
  assert.equal(HIDDEN_SCENARIO_ARENAS.length, 5);
  assert.equal(PVM_BAD_OMEN_ARENAS.length, 5);
  assert.equal(MONSTER_ROSTER.length, 5);

  const omenIds = new Set(MONSTER_ROSTER.map((m) => getMonsterBadOmenArena(m).id));
  assert.equal(omenIds.size, 5);
});

test('Legendary and Mythic monsters hide stats and WILL as ??, while lower tiers reveal stats', () => {
  const common = MONSTER_ROSTER.find((m) => m.tier === 'Common')!;
  const rare = MONSTER_ROSTER.find((m) => m.tier === 'Rare')!;
  const epic = MONSTER_ROSTER.find((m) => m.tier === 'Epic')!;
  const legendary = MONSTER_ROSTER.find((m) => m.tier === 'Legendary')!;
  const mythic = MONSTER_ROSTER.find((m) => m.tier === 'Mythic')!;

  assert.equal(shouldHideMonsterInfo(common.character), false);
  assert.equal(shouldHideMonsterInfo(rare.character), false);
  assert.equal(shouldHideMonsterInfo(epic.character), false);
  assert.equal(shouldHideMonsterInfo(legendary.character), true);
  assert.equal(shouldHideMonsterInfo(mythic.character), true);

  assert.equal(formatCharacterStatReadout(legendary.character.maxWil, legendary.character), '??');
  assert.equal(formatCharacterStatReadout(mythic.character.stats.pwr, mythic.character), '??');
  assert.equal(formatCharacterStatReadout(epic.character.stats.pwr, epic.character), String(epic.character.stats.pwr));

  for (const monster of MONSTER_ROSTER) {
    assert.equal(monster.character.maxWil, calculateMaxWil(monster.character.stats.wil));
  }
});

test('monster encounter rates make intensive monsters rare, but not too rare', () => {
  const counts: Record<string, number> = {
    Common: 0,
    Rare: 0,
    Epic: 0,
    Legendary: 0,
    Mythic: 0,
  };

  const samples = 1000;
  for (let i = 0; i < samples; i += 1) {
    const m = rollMonsterEncounter(() => (i + 0.5) / samples);
    counts[m.tier] += 1;
  }

  assert.ok(counts.Mythic > 0 && counts.Mythic < counts.Common);
  assert.ok(counts.Legendary > counts.Mythic && counts.Legendary < counts.Common);
  assert.equal(counts.Common + counts.Rare + counts.Epic + counts.Legendary + counts.Mythic, samples);
});

test('exclusive monster skills are never in the Skill Card Pack pool and scale with tier', () => {
  assert.equal(verifyMonsterSkillsNotInPackPool(), true);

  for (const monster of MONSTER_ROSTER) {
    assert.equal(monster.exclusiveSkills.length, 2);
    const skill = pickMonsterExclusiveSkill(monster, () => 0.1, 1);
    assert.ok(skill);
    assert.equal(skill.isMonsterExclusive, true);
    assert.equal(skill.monsterSource, monster.character.name);
  }
});

test('evaluateHiddenScenarioTrigger shifts the battle arena mid-fight when conditions are met', () => {
  const early = evaluateHiddenScenarioTrigger({
    turnNumber: 1,
    playerHpPct: 100,
    opponentHpPct: 100,
    triggeredScenarioIds: [],
    isMonsterBattle: true,
    rng: () => 0.05,
  });
  assert.equal(early, null);

  const triggered = evaluateHiddenScenarioTrigger({
    turnNumber: 3,
    playerHpPct: 62,
    opponentHpPct: 80,
    triggeredScenarioIds: [],
    isMonsterBattle: true,
    rng: () => 0.25,
  });
  assert.ok(triggered !== null);
  assert.equal(triggered?.kind, 'scenario');

  const secondTrigger = evaluateHiddenScenarioTrigger({
    turnNumber: 4,
    playerHpPct: 45,
    opponentHpPct: 40,
    triggeredScenarioIds: [triggered!.id],
    isMonsterBattle: true,
    rng: () => 0.1,
  });
  assert.ok(secondTrigger !== null);
  assert.notEqual(secondTrigger?.id, triggered?.id);
});

test('rollMonsterSkillDrop grants unowned exclusive monster skill when lucky and scales rewards', () => {
  const wyrm = MONSTER_ROSTER.find((m) => m.tier === 'Mythic')!;
  const common = MONSTER_ROSTER.find((m) => m.tier === 'Common')!;

  const drop = rollMonsterSkillDrop({
    monster: wyrm,
    ownedCardNames: ['Apocalypse Breath'],
    scenarioTriggered: true,
    rng: () => 0.1,
    idSeed: 42,
  });
  assert.ok(drop !== null);
  assert.equal(drop?.name, 'Dragonscale Bastion');
  assert.equal(drop?.isMonsterExclusive, true);

  const missed = rollMonsterSkillDrop({
    monster: common,
    ownedCardNames: [],
    scenarioTriggered: false,
    rng: () => 0.99,
  });
  assert.equal(missed, null);

  const wyrmReward = getMonsterVictoryRewards(wyrm, true, true);
  const commonReward = getMonsterVictoryRewards(common, true, false);
  assert.ok(wyrmReward.netCoins > commonReward.netCoins);
  assert.ok(wyrmReward.xpAwarded > commonReward.xpAwarded);

  const fighter = createMonsterFighterCharacter(wyrm);
  assert.equal(fighter.currentWil, fighter.maxWil);
  assert.equal(fighter.hideStats, true);
});
