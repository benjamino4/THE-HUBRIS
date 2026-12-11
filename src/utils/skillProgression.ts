import { GameEngineConfig, SkillCardData, SkillCardProgress } from '../types';
import { DEFAULT_ENGINE_CONFIG } from './battleEngine';
import {
  clampSkillCardLevel,
  evaluateCardLevel1to10,
  SKILL_CARD_MAX_LEVEL,
} from './cardForge';

export const MAX_CURSED_CARDS_IN_DECK = 1;
export const MIN_CARDS_IN_DECK = 3;

export const DEFAULT_SKILL_PROGRESS: SkillCardProgress = {
  level: 1,
  xp: 0,
  usageCount: 0,
  winsWithCard: 0,
};

export function getSkillProgressKey(
  card: Pick<SkillCardData, 'id' | 'baseCardId' | 'name'>
): string {
  if (card.baseCardId) return card.baseCardId;
  return card.id.replace(/-match-\d+(?:-\d+)?$/, '');
}

export function getSkillLevelBonusIncrement(
  _card: Pick<SkillCardData, 'rarity' | 'isCursed'>
): number {
  // Level 1-10 progression math: +2 Base Damage per level (+1 effect value on utility/block/heal)
  return 2;
}

export function resolveSkillCardWithProgress(
  card: SkillCardData,
  progress?: SkillCardProgress | null
): SkillCardData {
  const prog: SkillCardProgress = progress
    ? {
        level: clampSkillCardLevel(progress.level ?? 1),
        xp: Math.max(0, progress.xp ?? 0),
        usageCount: Math.max(0, progress.usageCount ?? 0),
        winsWithCard: Math.max(0, progress.winsWithCard ?? 0),
      }
    : {
        level: clampSkillCardLevel(card.level ?? 1),
        xp: Math.max(0, card.xp ?? 0),
        usageCount: Math.max(0, card.usageCount ?? 0),
        winsWithCard: Math.max(0, card.winsWithCard ?? 0),
      };

  const levelEval = evaluateCardLevel1to10(card, prog);
  const level = levelEval.level;
  const extraDamagePotency = levelEval.extraDamage;
  const extraEffectPotency = levelEval.extraEffect;
  const extraBlockPotency = card.levelUpConfig ? levelEval.extraBlock : extraEffectPotency;

  let nextBonusDamage = card.bonusDamage;
  let nextBonusBlock = card.bonusBlock;
  let nextHealAmount = card.healAmount;
  let nextSummonHp = card.summonHp;
  let nextSummonDamage = card.summonDamage;
  let nextEffect = card.effect;
  let nextMath = card.mathBreakdown;
  let nextBypassGuard = card.bypassGuard;

  if (levelEval.pierceUnlocked) {
    nextBypassGuard = true;
  }

  if (typeof card.healAmount === 'number' && card.healAmount > 0 && extraEffectPotency > 0) {
    nextHealAmount = card.healAmount + extraEffectPotency;
  }
  if (typeof card.summonHp === 'number' && card.summonHp > 0 && extraEffectPotency > 0) {
    nextSummonHp = card.summonHp + extraEffectPotency;
  }
  if (typeof card.summonDamage === 'number' && card.summonDamage > 0 && extraEffectPotency > 0) {
    nextSummonDamage = card.summonDamage + extraEffectPotency;
  }

  if (typeof card.bonusDamage === 'number' && card.bonusDamage > 0) {
    // Attack / Damage cards get +2 base Damage per level; non-attack utility boosts get +1 effect value per level
    const appliedDamageBoost =
      card.type === 'utility' && !card.isAdminForged
        ? extraEffectPotency
        : extraDamagePotency;
    nextBonusDamage = card.bonusDamage + appliedDamageBoost;
    if (card.isAdminForged) {
      nextEffect = card.effect.replace(/\+\d+\s*DMG/i, `+${nextBonusDamage} DMG`);
      if (typeof nextHealAmount === 'number') {
        nextEffect = nextEffect.replace(/Heal \+\d+/i, `Heal +${nextHealAmount}`);
      }
      if (nextBypassGuard && !/pierce/i.test(nextEffect)) {
        nextEffect = `${nextEffect} · Pierce`;
      }
    } else if (card.isCursed) {
      nextEffect = card.effect.replace(
        /\+\d+\s*(DMG|Power boost)/i,
        `+${nextBonusDamage} $1`
      );
    } else if (card.type === 'utility') {
      nextEffect = `+${nextBonusDamage} Power boost`;
    } else {
      nextEffect = `+${nextBonusDamage} DMG next hit`;
    }
    if (appliedDamageBoost > 0) {
      nextMath = `${card.mathBreakdown ?? card.effect} (Lv.${level} Boost: +${appliedDamageBoost}${nextBypassGuard ? ' + Pierce' : ''})`;
    }
  } else if (typeof card.bonusBlock === 'number' && card.bonusBlock > 0) {
    nextBonusBlock = card.bonusBlock + extraBlockPotency;
    if (card.isCursed || card.isAdminForged) {
      nextEffect = card.effect.replace(/Block \+\d+/i, `Block +${nextBonusBlock}`);
    } else {
      nextEffect = `Block +${nextBonusBlock} DMG`;
    }
    if (extraBlockPotency > 0) {
      nextMath = `${card.mathBreakdown ?? card.effect} (Lv.${level} Boost: +${extraBlockPotency})`;
    }
  }

  return {
    ...card,
    level,
    xp: prog.xp,
    usageCount: prog.usageCount,
    winsWithCard: prog.winsWithCard ?? 0,
    bonusDamage: nextBonusDamage,
    bonusBlock: nextBonusBlock,
    healAmount: nextHealAmount,
    summonHp: nextSummonHp,
    summonDamage: nextSummonDamage,
    bypassGuard: nextBypassGuard,
    effect: nextEffect,
    mathBreakdown: nextMath,
  };
}

export function applySkillBattleProgress(params: {
  progressMap: Record<string, SkillCardProgress>;
  usedCards: Pick<SkillCardData, 'id' | 'baseCardId' | 'name' | 'levelUpConfig'>[];
  deckCardIds: string[];
  didWin: boolean;
  engineConfig?: GameEngineConfig;
}): {
  nextProgressMap: Record<string, SkillCardProgress>;
  leveledUpKeys: string[];
} {
  const engine = params.engineConfig ?? DEFAULT_ENGINE_CONFIG;
  const xpPerLevel = Math.max(20, Math.round(engine.skillXpPerLevel));
  const useXp = Math.max(5, Math.round(engine.skillXpPerUse));
  const battleXp = Math.max(
    5,
    Math.round(engine.skillXpPerBattle * (params.didWin ? 1.5 : 0.8))
  );

  const usageCountsThisMatch = new Map<string, number>();
  const cardByKey = new Map<string, Pick<SkillCardData, 'id' | 'baseCardId' | 'name' | 'levelUpConfig'>>();
  for (const card of params.usedCards) {
    const key = getSkillProgressKey(card);
    usageCountsThisMatch.set(key, (usageCountsThisMatch.get(key) ?? 0) + 1);
    cardByKey.set(key, card);
  }

  const nextMap: Record<string, SkillCardProgress> = { ...params.progressMap };
  const leveledUpKeys: string[] = [];

  const targetKeys = new Set<string>([
    ...params.deckCardIds,
    ...Array.from(usageCountsThisMatch.keys()),
  ]);

  for (const key of targetKeys) {
    const uses = usageCountsThisMatch.get(key) ?? 0;
    const isInDeck = params.deckCardIds.includes(key);
    if (uses === 0 && !isInDeck) continue;

    const current = nextMap[key] ?? { ...DEFAULT_SKILL_PROGRESS };
    const prevLevel = clampSkillCardLevel(current.level);
    const nextUsageCount = current.usageCount + uses;
    const nextWinsWithCard =
      (current.winsWithCard ?? 0) + (params.didWin && (uses > 0 || isInDeck) ? 1 : 0);

    const gainedXp = uses * useXp + (isInDeck ? battleXp : 0);
    const totalXp = current.xp + gainedXp;
    const levelsGainedFromXp = Math.floor(totalXp / xpPerLevel);
    const xpNextLevel = Math.min(SKILL_CARD_MAX_LEVEL, prevLevel + levelsGainedFromXp);

    const cardStub = cardByKey.get(key) ?? {};
    const grindEval = evaluateCardLevel1to10(cardStub, {
      level: xpNextLevel,
      usageCount: nextUsageCount,
      winsWithCard: nextWinsWithCard,
    });

    const nextLevel = clampSkillCardLevel(Math.max(xpNextLevel, grindEval.level));
    const nextXp = nextLevel >= SKILL_CARD_MAX_LEVEL ? 0 : totalXp % xpPerLevel;

    if (nextLevel > prevLevel) {
      leveledUpKeys.push(key);
    }

    nextMap[key] = {
      level: nextLevel,
      xp: nextXp,
      usageCount: nextUsageCount,
      winsWithCard: nextWinsWithCard,
    };
  }

  return {
    nextProgressMap: nextMap,
    leveledUpKeys,
  };
}

export function canToggleDeckCard(params: {
  card: SkillCardData;
  inventoryCards: SkillCardData[];
  activeDeckIds: string[];
}): { ok: true; nextAction: 'add' | 'remove' } | { ok: false; error: string } {
  const isCurrentlyInDeck = params.activeDeckIds.includes(params.card.id);

  if (isCurrentlyInDeck) {
    if (params.activeDeckIds.length <= MIN_CARDS_IN_DECK) {
      return {
        ok: false,
        error: `Minimum ${MIN_CARDS_IN_DECK} Skill Cards must stay in your Deck.`,
      };
    }
    return { ok: true, nextAction: 'remove' };
  }

  if (params.card.isCursed) {
    const existingCursed = params.inventoryCards.find(
      (c) => c.id !== params.card.id && c.isCursed && params.activeDeckIds.includes(c.id)
    );
    if (existingCursed) {
      return {
        ok: false,
        error: `Only ${MAX_CURSED_CARDS_IN_DECK} Cursed Card allowed in Deck at a time (${existingCursed.name} is equipped).`,
      };
    }
  }

  return { ok: true, nextAction: 'add' };
}

export function getSkillUpgradeCost(currentLevel: number): number {
  const safeLevel = Math.max(1, Math.min(SKILL_CARD_MAX_LEVEL, Math.floor(currentLevel)));
  return safeLevel * 80;
}

export function fuseOrUpgradeSkillCard(params: {
  card: SkillCardData;
  inventoryCards: SkillCardData[];
  activeDeckIds: string[];
  progressMap: Record<string, SkillCardProgress>;
  coins: number;
  mode: 'coins' | 'fuse';
}):
  | {
      ok: true;
      nextProgressMap: Record<string, SkillCardProgress>;
      nextInventoryCards: SkillCardData[];
      nextActiveDeckIds: string[];
      nextCoins: number;
      nextLevel: number;
      message: string;
    }
  | { ok: false; error: string } {
  const key = getSkillProgressKey(params.card);
  const current = params.progressMap[key] ?? {
    level: clampSkillCardLevel(params.card.level ?? 1),
    xp: Math.max(0, params.card.xp ?? 0),
    usageCount: Math.max(0, params.card.usageCount ?? 0),
    winsWithCard: Math.max(0, params.card.winsWithCard ?? 0),
  };
  const safeCurrentLevel = clampSkillCardLevel(current.level);

  if (safeCurrentLevel >= SKILL_CARD_MAX_LEVEL) {
    return {
      ok: false,
      error: `"${params.card.name}" has already reached MAX LEVEL (Lv.10)!`,
    };
  }

  if (params.mode === 'fuse') {
    const duplicate = params.inventoryCards.find(
      (c) => c.id !== params.card.id && c.name === params.card.name
    );
    if (!duplicate) {
      return {
        ok: false,
        error: `No duplicate "${params.card.name}" copy available to fuse.`,
      };
    }

    const dupInDeck = params.activeDeckIds.includes(duplicate.id);
    if (dupInDeck && params.activeDeckIds.length <= MIN_CARDS_IN_DECK) {
      return {
        ok: false,
        error: `Cannot fuse duplicate while at minimum ${MIN_CARDS_IN_DECK} equipped deck cards.`,
      };
    }

    const nextLevel = clampSkillCardLevel(safeCurrentLevel + 1);
    const nextProgressMap: Record<string, SkillCardProgress> = {
      ...params.progressMap,
      [key]: {
        ...current,
        level: nextLevel,
      },
    };
    const nextInventoryCards = params.inventoryCards.filter((c) => c.id !== duplicate.id);
    const nextActiveDeckIds = params.activeDeckIds.filter((id) => id !== duplicate.id);

    return {
      ok: true,
      nextProgressMap,
      nextInventoryCards,
      nextActiveDeckIds,
      nextCoins: params.coins,
      nextLevel,
      message: `Fused duplicate "${params.card.name}"! Elevated to Lv.${nextLevel}.`,
    };
  }

  const cost = getSkillUpgradeCost(safeCurrentLevel);
  if (params.coins < cost) {
    return {
      ok: false,
      error: `Need ${cost} Coins to infuse "${params.card.name}" to Lv.${safeCurrentLevel + 1}.`,
    };
  }

  const nextLevel = clampSkillCardLevel(safeCurrentLevel + 1);
  const nextProgressMap: Record<string, SkillCardProgress> = {
    ...params.progressMap,
    [key]: {
      ...current,
      level: nextLevel,
    },
  };

  return {
    ok: true,
    nextProgressMap,
    nextInventoryCards: params.inventoryCards,
    nextActiveDeckIds: params.activeDeckIds,
    nextCoins: params.coins - cost,
    nextLevel,
    message: `Infused "${params.card.name}" for ${cost} Coins -> Lv.${nextLevel}!`,
  };
}

