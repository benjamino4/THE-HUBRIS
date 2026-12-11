import { HIDDEN_SCENARIO_ARENAS, getArenaBackdropById } from '../data/arenas';
import { MONSTER_ROSTER } from '../data/monsters';
import { DOKKAEBI_PACK_POOL } from '../data/skills';
import {
  ArenaBackdropConfig,
  Character,
  GameEngineConfig,
  MonsterDefinition,
  PlayerPredictionResult,
  SkillCardData,
  SystemOverrideConfig,
} from '../types';
import { counterMoveForPrediction } from './behaviorEngine';
import { computeMaxWil, DEFAULT_ENGINE_CONFIG, getSkillSlotRole } from './battleEngine';

export function shouldHideMonsterInfo(
  character: Pick<Character, 'hideStats' | 'monsterTier'> | null | undefined
): boolean {
  if (!character) return false;
  if (character.hideStats) return true;
  return (
    character.monsterTier === 'Legendary' ||
    character.monsterTier === 'Mythic' ||
    character.monsterTier === 'Boss'
  );
}

export function formatCharacterStatReadout(
  value: number | string,
  character: Pick<Character, 'hideStats' | 'monsterTier'>
): string {
  return shouldHideMonsterInfo(character) ? '??' : String(value);
}

export function rollMonsterEncounter(
  rng: () => number = Math.random,
  roster: MonsterDefinition[] = MONSTER_ROSTER
): MonsterDefinition {
  if (roster.length === 0) {
    throw new Error('Monster roster cannot be empty.');
  }

  const totalWeight = roster.reduce(
    (sum, item) => sum + Math.max(0, item.encounterWeight),
    0
  );
  if (totalWeight <= 0) {
    return roster[0];
  }

  const roll = Math.max(0, Math.min(0.999999, rng())) * totalWeight;
  let cumulative = 0;
  for (const monster of roster) {
    cumulative += Math.max(0, monster.encounterWeight);
    if (roll < cumulative) {
      return monster;
    }
  }
  return roster[roster.length - 1];
}

export function createMonsterFighterCharacter(
  monster: MonsterDefinition,
  engineConfig: GameEngineConfig = DEFAULT_ENGINE_CONFIG
): Character {
  const maxWil = computeMaxWil(monster.character.stats.wil, engineConfig);
  return {
    ...monster.character,
    stats: { ...monster.character.stats },
    currentWil: maxWil,
    maxWil,
  };
}

export function getMonsterBadOmenArena(
  monster: MonsterDefinition
): ArenaBackdropConfig {
  return getArenaBackdropById(monster.badOmenArenaId);
}

export interface HiddenScenarioEvalInput {
  turnNumber: number;
  playerHpPct: number;
  opponentHpPct: number;
  triggeredScenarioIds: string[];
  isMonsterBattle: boolean;
  rng?: () => number;
  scenarios?: ArenaBackdropConfig[];
}

export function evaluateHiddenScenarioTrigger(
  input: HiddenScenarioEvalInput
): ArenaBackdropConfig | null {
  const scenarios =
    input.scenarios && input.scenarios.length > 0
      ? input.scenarios
      : HIDDEN_SCENARIO_ARENAS;
  if (scenarios.length === 0) return null;

  const available = scenarios.filter(
    (scene) => !input.triggeredScenarioIds.includes(scene.id)
  );
  if (available.length === 0) return null;

  const rng = input.rng ?? Math.random;

  const lowHp = input.playerHpPct <= 70 || input.opponentHpPct <= 70;
  if (input.turnNumber < 2 && !lowHp) {
    return null;
  }

  let triggerChance = 0.42;
  if (input.turnNumber >= 3) triggerChance += 0.25;
  if (lowHp) triggerChance += 0.22;
  if (input.isMonsterBattle) triggerChance += 0.1;

  if (input.triggeredScenarioIds.length === 0 && input.turnNumber >= 2 && lowHp) {
    triggerChance = 1;
  }
  if (input.triggeredScenarioIds.length === 0 && input.turnNumber >= 3) {
    triggerChance = 1;
  }

  if (rng() > Math.min(1, triggerChance)) {
    return null;
  }

  const pickIndex = Math.floor(
    Math.max(0, Math.min(0.999999, rng())) * available.length
  );
  return available[pickIndex];
}

export function pickMonsterExclusiveSkill(
  monster: MonsterDefinition,
  rng: () => number = Math.random,
  counter = 1,
  cooldowns: Record<string, number> = {}
): SkillCardData | null {
  const allPool = monster.exclusiveSkills || [];
  if (allPool.length === 0) return null;

  const readyPool = allPool.filter(
    (skill) => (cooldowns[skill.name] ?? 0) <= 0
  );
  if (readyPool.length === 0) {
    return null;
  }
  const idx = Math.floor(Math.max(0, Math.min(0.999999, rng())) * readyPool.length);
  const template = readyPool[idx];
  return {
    ...template,
    id: `monster-skill-${monster.id}-${Date.now()}-${counter}`,
  };
}

export function chooseOpponentCombatPlan(params: {
  monster: MonsterDefinition | null;
  opponentHpPct: number;
  playerHpPct: number;
  turnNumber: number;
  systemOverride?: Partial<SystemOverrideConfig> | null;
  applyAiPredictionsToEnemy?: boolean;
  prediction?: PlayerPredictionResult | null;
  cooldowns?: Record<string, number>;
  skillUsageRoll?: number;
  actionRoll?: number;
  counter?: number;
}): {
  action: 'ATTACK' | 'GUARD';
  skill: SkillCardData | null;
  equipCard: SkillCardData | null;
  trapCard: SkillCardData | null;
  reason: string;
} {
  const override = params.systemOverride;
  const actionRoll = params.actionRoll ?? Math.random();
  const skillRoll = (params.skillUsageRoll ?? Math.random()) * 100;

  let action: 'ATTACK' | 'GUARD' = actionRoll < 0.56 ? 'ATTACK' : 'GUARD';
  let reason = 'Standard combat cadence';

  if (params.applyAiPredictionsToEnemy && params.prediction) {
    action = counterMoveForPrediction(params.prediction);
    reason = `Study AI counter (${params.prediction.predictedMove} ${params.prediction.confidence}%)`;
  } else if (
    override &&
    typeof override.monsterAggressionLevel === 'number' &&
    override.monsterAggressionLevel !== 5
  ) {
    const level = Math.max(0, Math.min(10, override.monsterAggressionLevel));
    if (level <= 0) {
      action = 'GUARD';
      reason = 'System Override: Pacified (0/10 Aggression)';
    } else if (level >= 10) {
      action = 'ATTACK';
      reason = 'System Override: Berserk (10/10 Aggression)';
    } else {
      action = actionRoll < level / 10 ? 'ATTACK' : 'GUARD';
      reason = `System Override Aggression (${level}/10)`;
    }
  } else if (params.monster?.aiBehavior) {
    const ai = params.monster.aiBehavior;
    if (ai === 'Aggressive') {
      action = actionRoll < 0.85 ? 'ATTACK' : 'GUARD';
      reason = 'Monster AI: Aggressive';
    } else if (ai === 'Defensive') {
      action = params.opponentHpPct < 55 || actionRoll < 0.72 ? 'GUARD' : 'ATTACK';
      reason = 'Monster AI: Defensive';
    } else {
      if (params.playerHpPct <= 35) {
        action = 'ATTACK';
      } else if (params.opponentHpPct <= 35) {
        action = 'GUARD';
      } else {
        action = params.turnNumber % 2 === 1 ? 'ATTACK' : 'GUARD';
      }
      reason = 'Monster AI: Tactical';
    }
  }

  let chosenSkill: SkillCardData | null = null;
  if (params.monster && params.monster.exclusiveSkills.length > 0) {
    const usageThreshold =
      typeof override?.monsterSkillUsageRate === 'number'
        ? Math.max(0, Math.min(100, override.monsterSkillUsageRate))
        : 75;
    if (skillRoll <= usageThreshold) {
      chosenSkill = pickMonsterExclusiveSkill(
        params.monster,
        () => actionRoll,
        params.counter ?? params.turnNumber,
        params.cooldowns ?? {}
      );
    }
  }

  const slotRole = getSkillSlotRole(chosenSkill);
  const equipCard = chosenSkill && slotRole === 'equip' ? chosenSkill : null;
  const trapCard = chosenSkill && slotRole === 'trap' ? chosenSkill : null;

  return {
    action,
    skill: chosenSkill,
    equipCard,
    trapCard,
    reason,
  };
}

export function rollMonsterSkillDrop(params: {
  monster: MonsterDefinition;
  ownedCardNames: string[];
  scenarioTriggered: boolean;
  rng?: () => number;
  idSeed?: number;
}): SkillCardData | null {
  const rng = params.rng ?? Math.random;
  const effectiveDropRate = Math.min(
    0.85,
    params.monster.dropRate + (params.scenarioTriggered ? 0.12 : 0)
  );

  if (rng() > effectiveDropRate) {
    return null;
  }

  const unowned = params.monster.exclusiveSkills.filter(
    (skill) => !params.ownedCardNames.includes(skill.name)
  );
  const pool =
    unowned.length > 0 ? unowned : params.monster.exclusiveSkills;
  const idx = Math.floor(Math.max(0, Math.min(0.999999, rng())) * pool.length);
  const chosen = pool[idx];

  return {
    ...chosen,
    id: `monster-drop-${params.monster.id}-${params.idSeed ?? Date.now()}`,
  };
}

export function getMonsterVictoryRewards(
  monster: MonsterDefinition,
  didWin: boolean,
  scenarioTriggered: boolean,
  engineConfig: GameEngineConfig = DEFAULT_ENGINE_CONFIG
): {
  grossCoins: number;
  taxDeducted: number;
  netCoins: number;
  xpAwarded: number;
} {
  const coinMult = Math.max(0, Math.min(10, engineConfig.coinRewardMultiplier ?? 1));
  const xpMult = Math.max(0, Math.min(10, engineConfig.xpRewardMultiplier ?? 1));
  const feeRate = Math.max(0, Math.min(1, engineConfig.marketFeeRate ?? 0.05));

  if (!didWin) {
    const grossCoins = Math.round(60 * coinMult);
    const taxDeducted = Math.floor(grossCoins * feeRate);
    return {
      grossCoins,
      taxDeducted,
      netCoins: Math.max(0, grossCoins - taxDeducted),
      xpAwarded: Math.round(45 * xpMult),
    };
  }

  const scenarioCoinBonus = scenarioTriggered
    ? Math.round(monster.rewardCoins * 0.2)
    : 0;
  const scenarioXpBonus = scenarioTriggered
    ? Math.round(monster.rewardXp * 0.2)
    : 0;

  const grossCoins = Math.round((monster.rewardCoins + scenarioCoinBonus) * coinMult);
  const taxDeducted = Math.floor(grossCoins * feeRate);

  return {
    grossCoins,
    taxDeducted,
    netCoins: Math.max(0, grossCoins - taxDeducted),
    xpAwarded: Math.round((monster.rewardXp + scenarioXpBonus) * xpMult),
  };
}

export function verifyMonsterSkillsNotInPackPool(): boolean {
  const packNames = new Set(DOKKAEBI_PACK_POOL.map((card) => card.name));
  return MONSTER_ROSTER.every((monster) =>
    monster.exclusiveSkills.every((skill) => !packNames.has(skill.name))
  );
}
