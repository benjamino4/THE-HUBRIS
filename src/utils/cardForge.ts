import {
  AdminCustomSkillTemplate,
  CardLevelRequirements,
  CardLevelUpConfig,
  ForgeCardType,
  GlobalSystemEvent,
  MarketListing,
  SkillCardData,
  SkillCardLevel,
  SkillCardProgress,
  SkillCardUpgradeTier,
  SkillType,
  SystemEventEffectType,
} from '../types';

export const SKILL_CARD_MAX_LEVEL: SkillCardLevel = 10;

export const SKILL_CARD_UPGRADE_TIERS: SkillCardUpgradeTier[] = [
  2, 3, 4, 5, 6, 7, 8, 9, 10,
];

export const DEFAULT_LEVEL_REQUIREMENTS: Record<SkillCardUpgradeTier, string> = {
  2: 'Play 10 times',
  3: 'Play 25 times + Win 5 matches',
  4: 'Play 50 times + Win 15 matches',
  5: 'Play 100 times + Win 30 matches',
  6: 'Play 150 times + Win 50 matches',
  7: 'Play 220 times + Win 80 matches',
  8: 'Play 320 times + Win 120 matches',
  9: 'Play 450 times + Win 160 matches',
  10: 'Play 600 times + Win 200 matches',
};

export interface CardForgeFormInput {
  name: string;
  description: string;
  imageUrl: string;
  artScale?: number;
  artPositionX?: number;
  artPositionY?: number;
  scriptLogic?: string;
  forgeType: ForgeCardType;
  rarity: 'Common' | 'Rare' | 'Mythic' | 'God-Tier';
  cost?: number;
  damage: number;
  heal: number;
  drawCards: number;
  bypassGuard: boolean;
  summonHp: number;
  summonDamage: number;
  level2Requirement: string;
  level3Requirement: string;
  level2Boost: string;
  level3Boost: string;
  levelRequirements?: CardLevelRequirements;
  marketPrice?: number;
}

export interface GlobalSystemEventInput {
  title: string;
  description: string;
  effectType: SystemEventEffectType;
  durationHours?: number;
  pvmCoinMultiplier?: number;
  wilPercentBonus?: number;
  vitPercentBonus?: number;
}

export const DEFAULT_CARD_FORGE_ARTWORKS: {
  id: string;
  label: string;
  imageUrl: string;
  accentClass?: string;
}[] = [
  {
    id: 'crimson-cleave',
    label: 'Crimson Blade',
    imageUrl: '',
    accentClass: 'from-rose-700 via-red-900 to-black',
  },
  {
    id: 'mythic-astral',
    label: 'Astral Cataclysm',
    imageUrl: '',
    accentClass: 'from-amber-500 via-purple-900 to-black',
  },
  {
    id: 'aegis-ward',
    label: 'Runic Trap Aegis',
    imageUrl: '',
    accentClass: 'from-sky-600 via-indigo-900 to-black',
  },
  {
    id: 'lightning-overdrive',
    label: 'Instant Overdrive',
    imageUrl: '',
    accentClass: 'from-cyan-500 via-blue-900 to-black',
  },
  {
    id: 'chimera-summon',
    label: 'Rift Summon',
    imageUrl: '',
    accentClass: 'from-fuchsia-600 via-purple-950 to-black',
  },
  {
    id: 'sovereign-lich',
    label: 'Sovereign Summon',
    imageUrl: '',
    accentClass: 'from-emerald-600 via-slate-900 to-black',
  },
];

export const DEFAULT_CARD_FORGE_INPUT: CardForgeFormInput = {
  name: 'Abyssal Familiar',
  description:
    'Manifests an astral rift construct from the Star Stream that strikes through weak stances and bolsters its master.',
  imageUrl: '',
  artScale: 1,
  artPositionX: 50,
  artPositionY: 50,
  scriptLogic: 'DAMAGE(TARGET, 6);\nHEAL(SELF, 3);\nSUMMON(6, 5);',
  forgeType: 'SUMMON',
  rarity: 'Mythic',
  cost: 2,
  damage: 6,
  heal: 3,
  drawCards: 1,
  bypassGuard: false,
  summonHp: 6,
  summonDamage: 5,
  level2Requirement: DEFAULT_LEVEL_REQUIREMENTS[2],
  level3Requirement: DEFAULT_LEVEL_REQUIREMENTS[3],
  level2Boost: '+2 Base Damage / +1 Effect per level',
  level3Boost: '+4 Base Damage / +2 Effect, Add Pierce option',
  levelRequirements: { ...DEFAULT_LEVEL_REQUIREMENTS },
};

export function mapForgeTypeToSkillType(forgeType: ForgeCardType): SkillType {
  switch (forgeType) {
    case 'TRAP':
      return 'guard';
    case 'INSTANT':
      return 'utility';
    case 'SUMMON':
    case 'STRIKE':
    default:
      return 'attack';
  }
}

export function clampNonNegativeInt(value: number, max = 999): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(max, Math.round(value)));
}

export function validateCardForgeInput(
  input: CardForgeFormInput
): { ok: true } | { ok: false; error: string } {
  const name = (input.name || '').trim();
  if (name.length < 2) {
    return { ok: false, error: 'Card Name must be at least 2 characters.' };
  }
  if (name.length > 42) {
    return { ok: false, error: 'Card Name must be 42 characters or fewer.' };
  }

  const desc = (input.description || '').trim();
  if (desc.length < 4) {
    return { ok: false, error: 'Card Description must be at least 4 characters.' };
  }

  const numericFields = [
    input.damage,
    input.heal,
    input.drawCards,
    input.summonHp,
    input.summonDamage,
  ];
  if (numericFields.some((n) => !Number.isFinite(n) || n < 0)) {
    return { ok: false, error: 'Base effect values cannot be negative.' };
  }

  const hasScript = Boolean((input.scriptLogic || '').trim());
  const hasEffect =
    hasScript ||
    clampNonNegativeInt(input.damage) > 0 ||
    clampNonNegativeInt(input.heal) > 0 ||
    clampNonNegativeInt(input.drawCards) > 0 ||
    Boolean(input.bypassGuard) ||
    clampNonNegativeInt(input.summonHp) > 0 ||
    clampNonNegativeInt(input.summonDamage) > 0;

  if (!hasEffect) {
    return {
      ok: false,
      error: 'Configure at least one Base Effect or Card Script command.',
    };
  }

  return { ok: true };
}

export function computeForgedMarketPrice(input: CardForgeFormInput): number {
  if (
    typeof input.marketPrice === 'number' &&
    Number.isFinite(input.marketPrice) &&
    input.marketPrice >= 10
  ) {
    return Math.round(input.marketPrice);
  }
  const rarityBase =
    input.rarity === 'God-Tier'
      ? 780
      : input.rarity === 'Mythic'
        ? 420
        : input.rarity === 'Rare'
          ? 220
          : 120;
  const powerWeight =
    clampNonNegativeInt(input.damage) * 14 +
    clampNonNegativeInt(input.heal) * 12 +
    clampNonNegativeInt(input.drawCards) * 45 +
    (input.bypassGuard ? 85 : 0) +
    clampNonNegativeInt(input.summonHp) * 10 +
    clampNonNegativeInt(input.summonDamage) * 14 +
    ((input.scriptLogic || '').trim() ? 65 : 0);
  return Math.max(80, Math.round(rarityBase + powerWeight));
}

export function formatForgedCardEffect(input: CardForgeFormInput): string {
  const dmg = clampNonNegativeInt(input.damage);
  const heal = clampNonNegativeInt(input.heal);
  const draw = clampNonNegativeInt(input.drawCards);
  const sumHp = clampNonNegativeInt(input.summonHp);
  const sumDmg = clampNonNegativeInt(input.summonDamage);

  const parts: string[] = [];
  if (input.forgeType === 'TRAP' && dmg > 0) {
    parts.push(`Block +${dmg}`);
  } else if (dmg > 0) {
    parts.push(`+${dmg} DMG`);
  }
  if (sumHp > 0 || sumDmg > 0) {
    parts.push(`Summon ${sumDmg}/${sumHp}`);
  }
  if (heal > 0) {
    parts.push(`Heal +${heal}`);
  }
  if (draw > 0) {
    parts.push(`Draw ${draw}`);
  }
  if (input.bypassGuard) {
    parts.push('Pierce');
  }

  if (parts.length > 0) {
    return parts.join(' · ');
  }
  const scriptClean = (input.scriptLogic || '').trim();
  if (scriptClean) {
    const firstCmd = scriptClean.split(/[;\n]/)[0].trim();
    return firstCmd.slice(0, 48);
  }
  return '+4 DMG next hit';
}

export function buildForgedCardDraft(
  input: CardForgeFormInput,
  idOverride?: string
): SkillCardData {
  const safeName = (input.name || '').trim() || 'Forged Sigil';
  const safeDesc =
    (input.description || '').trim() ||
    'Forged inside Dokkaebi’s Card Forge for Star Stream combat.';
  const mappedType = mapForgeTypeToSkillType(input.forgeType);

  const damage = clampNonNegativeInt(input.damage, 60);
  const heal = clampNonNegativeInt(input.heal, 40);
  const draw = clampNonNegativeInt(input.drawCards, 3);
  const summonHp = clampNonNegativeInt(input.summonHp, 60);
  const summonDamage = clampNonNegativeInt(input.summonDamage, 60);
  const cost = Math.max(1, Math.min(5, Math.round(Number(input.cost) || 2)));

  const levelRequirements: Record<SkillCardUpgradeTier, string> = {
    2: (input.levelRequirements?.[2] ?? input.level2Requirement ?? '').trim() || DEFAULT_LEVEL_REQUIREMENTS[2],
    3: (input.levelRequirements?.[3] ?? input.level3Requirement ?? '').trim() || DEFAULT_LEVEL_REQUIREMENTS[3],
    4: (input.levelRequirements?.[4] ?? '').trim() || DEFAULT_LEVEL_REQUIREMENTS[4],
    5: (input.levelRequirements?.[5] ?? '').trim() || DEFAULT_LEVEL_REQUIREMENTS[5],
    6: (input.levelRequirements?.[6] ?? '').trim() || DEFAULT_LEVEL_REQUIREMENTS[6],
    7: (input.levelRequirements?.[7] ?? '').trim() || DEFAULT_LEVEL_REQUIREMENTS[7],
    8: (input.levelRequirements?.[8] ?? '').trim() || DEFAULT_LEVEL_REQUIREMENTS[8],
    9: (input.levelRequirements?.[9] ?? '').trim() || DEFAULT_LEVEL_REQUIREMENTS[9],
    10: (input.levelRequirements?.[10] ?? '').trim() || DEFAULT_LEVEL_REQUIREMENTS[10],
  };

  const levelUpConfig: CardLevelUpConfig = {
    level2Requirement: levelRequirements[2],
    level3Requirement: levelRequirements[3],
    level2Boost: (input.level2Boost || '').trim() || '+2 Base Damage / +1 Effect per level',
    level3Boost:
      (input.level3Boost || '').trim() || '+4 Base Damage / +2 Effect per level',
    levelRequirements,
  };

  const effect = formatForgedCardEffect(input);
  const mathParts: string[] = [];
  if (mappedType === 'guard') {
    mathParts.push(`Trap Mitigation +${Math.max(damage, summonHp || 4)} Block`);
  } else if (damage > 0) {
    mathParts.push(`+${damage} Base DMG`);
  }
  if (summonHp > 0 || summonDamage > 0) {
    mathParts.push(`Summon (${summonDamage} ATK / ${summonHp} Guard Ward)`);
  }
  if (heal > 0) mathParts.push(`Restore +${heal} HP`);
  if (draw > 0) mathParts.push(`Draw ${draw} Card${draw > 1 ? 's' : ''}`);
  if (input.bypassGuard) mathParts.push('Ignores 100% Guard');

  const safeImageUrl = (input.imageUrl || '').trim();
  const forgedPrice = computeForgedMarketPrice(input);
  const artScale =
    typeof input.artScale === 'number' && Number.isFinite(input.artScale)
      ? Math.max(0.6, Math.min(2.2, Number(input.artScale.toFixed(2))))
      : 1;
  const artPositionX =
    typeof input.artPositionX === 'number' && Number.isFinite(input.artPositionX)
      ? Math.max(0, Math.min(100, Math.round(input.artPositionX)))
      : 50;
  const artPositionY =
    typeof input.artPositionY === 'number' && Number.isFinite(input.artPositionY)
      ? Math.max(0, Math.min(100, Math.round(input.artPositionY)))
      : 50;
  const scriptLogic = (input.scriptLogic || '').trim() || undefined;

  return {
    id: idOverride ?? `forged-preview-${safeName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    name: safeName,
    cost,
    type: mappedType,
    slotRole: mappedType === 'guard' ? 'trap' : 'equip',
    forgeType: input.forgeType,
    rarity: input.rarity,
    category: input.forgeType,
    effect,
    imageUrl: safeImageUrl || undefined,
    artScale,
    artPositionX,
    artPositionY,
    scriptLogic,
    buffDescription: safeDesc,
    lore: safeDesc,
    mathBreakdown: `${mathParts.join(' · ')} | Lv.2: ${levelUpConfig.level2Boost} | Lv.3: ${levelUpConfig.level3Boost}`,
    bonusDamage:
      mappedType === 'guard'
        ? undefined
        : Math.max(damage > 0 ? damage : summonDamage, 0) || (heal > 0 || draw > 0 || scriptLogic ? 1 : 4),
    bonusBlock: mappedType === 'guard' ? Math.max(damage, summonHp, 4) : undefined,
    healAmount: heal > 0 ? heal : undefined,
    drawCardsCount: draw > 0 ? draw : undefined,
    bypassGuard: input.bypassGuard || undefined,
    summonHp: summonHp > 0 ? summonHp : undefined,
    summonDamage: summonDamage > 0 ? summonDamage : undefined,
    levelUpConfig,
    isAdminForged: true,
    forgedPrice,
    level: 1,
    xp: 0,
    usageCount: 0,
    winsWithCard: 0,
  };
}

export function extractFirstThresholdNumber(text: string, fallback: number): number {
  const match = String(text || '').match(/(\d+)/);
  if (!match) return fallback;
  const parsed = Number(match[1]);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function parseBoostModifiers(boostText: string): {
  damageBonus: number;
  blockBonus: number;
  addsPierce: boolean;
} {
  const text = String(boostText || '');
  const lower = text.toLowerCase();
  const numMatch = text.match(/\+?\s*(\d+)/);
  const amount = numMatch ? Number(numMatch[1]) || 0 : 0;

  const mentionsBlock =
    lower.includes('block') || lower.includes('guard') || lower.includes('shield') || lower.includes('shd') || lower.includes('wil');
  const mentionsDamage =
    lower.includes('damage') || lower.includes('dmg') || lower.includes('atk') || lower.includes('power') || lower.includes('pwr');
  const addsPierce =
    lower.includes('pierce') || lower.includes('bypass');

  return {
    damageBonus: mentionsBlock && !mentionsDamage ? 0 : amount,
    blockBonus: mentionsBlock ? amount : 0,
    addsPierce,
  };
}

export function clampSkillCardLevel(rawLevel: number): SkillCardLevel {
  if (!Number.isFinite(rawLevel)) return 1;
  const clamped = Math.max(1, Math.min(SKILL_CARD_MAX_LEVEL, Math.round(rawLevel)));
  return clamped as SkillCardLevel;
}

export type CardLevelTier = 'standard' | 'silver' | 'gold' | 'cosmic';

export interface CardLevelTierVisuals {
  tier: CardLevelTier;
  label: string;
  isMaxLevel: boolean;
  cardFrameClass: string;
  badgeClass: string;
}

export function getCardLevelTierVisuals(rawLevel: number): CardLevelTierVisuals {
  const lv = clampSkillCardLevel(rawLevel);
  if (lv >= 10) {
    return {
      tier: 'cosmic',
      label: 'Cosmic God-Tier',
      isMaxLevel: true,
      cardFrameClass: 'card-tier-cosmic',
      badgeClass:
        'bg-gradient-to-r from-fuchsia-500 via-amber-300 to-cyan-400 text-slate-950 border-white/80 shadow-[0_0_16px_rgba(244,114,182,0.85)]',
    };
  }
  if (lv >= 7) {
    return {
      tier: 'gold',
      label: 'Gold Transcendent',
      isMaxLevel: false,
      cardFrameClass: 'card-tier-gold',
      badgeClass:
        'bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-500 text-slate-950 border-amber-200 shadow-[0_0_12px_rgba(251,191,36,0.7)]',
    };
  }
  if (lv >= 4) {
    return {
      tier: 'silver',
      label: 'Silver Awakened',
      isMaxLevel: false,
      cardFrameClass: 'card-tier-silver',
      badgeClass:
        'bg-gradient-to-r from-slate-200 via-white to-slate-300 text-slate-950 border-slate-200/90 shadow-[0_0_10px_rgba(226,232,240,0.55)]',
    };
  }
  return {
    tier: 'standard',
    label: 'Standard',
    isMaxLevel: false,
    cardFrameClass: '',
    badgeClass: 'bg-black/80 text-white/95 border-white/25',
  };
}

export function getRequirementTextForLevel(
  card: Pick<SkillCardData, 'levelUpConfig'>,
  targetLevel: SkillCardUpgradeTier
): string {
  const customMap = card.levelUpConfig?.levelRequirements;
  if (customMap && typeof customMap[targetLevel] === 'string' && customMap[targetLevel]!.trim()) {
    return customMap[targetLevel]!.trim();
  }
  if (targetLevel === 2 && card.levelUpConfig?.level2Requirement?.trim()) {
    return card.levelUpConfig.level2Requirement.trim();
  }
  if (targetLevel === 3 && card.levelUpConfig?.level3Requirement?.trim()) {
    return card.levelUpConfig.level3Requirement.trim();
  }
  return DEFAULT_LEVEL_REQUIREMENTS[targetLevel];
}

export function parseLevelRequirementThreshold(
  reqText: string,
  targetLevel: SkillCardUpgradeTier
): { playsRequired: number; winsRequired: number } {
  const clean = String(reqText || '').trim();
  if (!clean) {
    return parseLevelRequirementThreshold(DEFAULT_LEVEL_REQUIREMENTS[targetLevel], targetLevel);
  }

  let playsRequired = 0;
  let winsRequired = 0;

  const playMatch =
    clean.match(/(?:play|use|cast)[^0-9]{0,16}(\d+)/i) ||
    clean.match(/(\d+)\s*(?:times?|plays?|uses?|casts?)/i);
  const winMatch =
    clean.match(/(?:win|wins|victory)[^0-9]{0,16}(\d+)/i) ||
    clean.match(/(\d+)\s*(?:wins?|match(?:es)?|victories)/i);

  if (playMatch) playsRequired = Math.max(0, Number(playMatch[1]) || 0);
  if (winMatch) winsRequired = Math.max(0, Number(winMatch[1]) || 0);

  if (!playMatch && !winMatch) {
    const firstNum = extractFirstThresholdNumber(clean, 0);
    if (firstNum > 0) {
      if (/win|match|victory/i.test(clean)) {
        winsRequired = firstNum;
      } else {
        playsRequired = firstNum;
      }
    }
  }

  return { playsRequired, winsRequired };
}

export function evaluateCardLevel1to10(
  card: Pick<SkillCardData, 'levelUpConfig'>,
  progress: Pick<SkillCardProgress, 'level' | 'usageCount' | 'winsWithCard'>
): {
  level: SkillCardLevel;
  extraDamage: number;
  extraEffect: number;
  extraBlock: number;
  pierceUnlocked: boolean;
} {
  const usageCount = Math.max(0, progress.usageCount ?? 0);
  const winsCount = Math.max(0, progress.winsWithCard ?? 0);

  let unlockedByGrind = 1;
  for (const lv of SKILL_CARD_UPGRADE_TIERS) {
    const reqText = getRequirementTextForLevel(card, lv);
    const { playsRequired, winsRequired } = parseLevelRequirementThreshold(reqText, lv);
    if (usageCount >= playsRequired && winsCount >= winsRequired) {
      unlockedByGrind = lv;
    } else {
      break;
    }
  }

  const resolvedLevel = clampSkillCardLevel(Math.max(progress.level || 1, unlockedByGrind));
  const extraLevels = resolvedLevel - 1;

  let extraDamage = extraLevels * 2;
  const extraEffect = extraLevels * 1;
  let extraBlock = extraEffect;
  let pierceUnlocked = false;

  const cfg = card.levelUpConfig;
  if (cfg) {
    const lv2Mod = parseBoostModifiers(cfg.level2Boost);
    const lv3Mod = parseBoostModifiers(cfg.level3Boost);
    if (resolvedLevel >= 2 && !cfg.level2Boost.includes('/ +1 Effect')) {
      extraDamage = Math.max(extraDamage, lv2Mod.damageBonus + Math.max(0, resolvedLevel - 2) * 2);
      extraBlock = Math.max(extraBlock, lv2Mod.blockBonus + Math.max(0, resolvedLevel - 2));
      pierceUnlocked = pierceUnlocked || lv2Mod.addsPierce;
    }
    if (resolvedLevel >= 3 && !cfg.level3Boost.includes('/ +2 Effect')) {
      const combinedBoostDmg = lv2Mod.damageBonus + lv3Mod.damageBonus;
      const combinedBoostBlk = lv2Mod.blockBonus + lv3Mod.blockBonus;
      extraDamage = Math.max(extraDamage, combinedBoostDmg + Math.max(0, resolvedLevel - 3) * 2);
      extraBlock = Math.max(extraBlock, combinedBoostBlk + Math.max(0, resolvedLevel - 3));
      pierceUnlocked = pierceUnlocked || lv3Mod.addsPierce;
    }
  }

  return {
    level: resolvedLevel,
    extraDamage,
    extraEffect,
    extraBlock,
    pierceUnlocked,
  };
}

export function evaluateCustomCardLevel(
  card: Pick<SkillCardData, 'levelUpConfig'>,
  progress: Pick<SkillCardProgress, 'level' | 'usageCount' | 'winsWithCard'>
): {
  level: SkillCardLevel;
  extraDamage: number;
  extraBlock: number;
  pierceUnlocked: boolean;
} {
  const res = evaluateCardLevel1to10(card, progress);
  return {
    level: res.level,
    extraDamage: res.extraDamage,
    extraBlock: res.extraBlock,
    pierceUnlocked: res.pierceUnlocked,
  };
}

export interface NextLevelProgressInfo {
  currentLevel: SkillCardLevel;
  nextLevel: SkillCardUpgradeTier | null;
  isMaxLevel: boolean;
  requirementText: string;
  playsCurrent: number;
  playsTarget: number;
  winsCurrent: number;
  winsTarget: number;
  progressPct: number;
  formattedSummary: string;
}

export function getNextLevelProgressInfo(
  card: Pick<SkillCardData, 'level' | 'usageCount' | 'winsWithCard' | 'levelUpConfig'>,
  progress?: Pick<SkillCardProgress, 'level' | 'usageCount' | 'winsWithCard'> | null
): NextLevelProgressInfo {
  const currentLevel = clampSkillCardLevel(progress?.level ?? card.level ?? 1);
  const playsCurrent = Math.max(0, progress?.usageCount ?? card.usageCount ?? 0);
  const winsCurrent = Math.max(0, progress?.winsWithCard ?? card.winsWithCard ?? 0);

  if (currentLevel >= SKILL_CARD_MAX_LEVEL) {
    return {
      currentLevel: 10,
      nextLevel: null,
      isMaxLevel: true,
      requirementText: 'MAX LEVEL REACHED',
      playsCurrent,
      playsTarget: playsCurrent,
      winsCurrent,
      winsTarget: winsCurrent,
      progressPct: 100,
      formattedSummary: 'MAX LEVEL (Lv.10/10) · Cosmic God-Tier Mastery',
    };
  }

  const nextLevel = (currentLevel + 1) as SkillCardUpgradeTier;
  const requirementText = getRequirementTextForLevel(card, nextLevel);
  const { playsRequired, winsRequired } = parseLevelRequirementThreshold(
    requirementText,
    nextLevel
  );

  const playRatio =
    playsRequired > 0 ? Math.min(1, playsCurrent / playsRequired) : 1;
  const winRatio =
    winsRequired > 0 ? Math.min(1, winsCurrent / winsRequired) : 1;
  const components =
    (playsRequired > 0 ? 1 : 0) + (winsRequired > 0 ? 1 : 0);
  const combinedRatio =
    components > 0
      ? ((playsRequired > 0 ? playRatio : 0) + (winsRequired > 0 ? winRatio : 0)) /
        components
      : 0;
  const progressPct = Math.max(0, Math.min(100, Math.round(combinedRatio * 100)));

  const progressParts: string[] = [];
  if (playsRequired > 0) {
    progressParts.push(`Plays ${Math.min(playsCurrent, playsRequired)}/${playsRequired}`);
  }
  if (winsRequired > 0) {
    progressParts.push(`Wins ${Math.min(winsCurrent, winsRequired)}/${winsRequired}`);
  }

  return {
    currentLevel,
    nextLevel,
    isMaxLevel: false,
    requirementText,
    playsCurrent,
    playsTarget: playsRequired,
    winsCurrent,
    winsTarget: winsRequired,
    progressPct,
    formattedSummary:
      progressParts.length > 0
        ? `Level ${nextLevel}: ${requirementText} · Progress: ${progressParts.join(' · ')}`
        : `Level ${nextLevel}: ${requirementText}`,
  };
}

export function createForgedMarketListing(
  template: AdminCustomSkillTemplate | SkillCardData,
  indexSeed = 0
): MarketListing {
  const baseCard: SkillCardData = {
    ...template,
    id: template.id,
    baseCardId: template.baseCardId || template.id,
  };
  const price =
    typeof template.forgedPrice === 'number' && template.forgedPrice >= 10
      ? Math.round(template.forgedPrice)
      : template.rarity === 'God-Tier'
        ? 780
        : template.rarity === 'Mythic'
          ? 480
          : template.rarity === 'Rare'
            ? 240
            : 140;

  return {
    id: `mkt-forge-${template.id}-${indexSeed}`,
    price,
    status: 'active',
    sellerId: 'dokkaebi-forge',
    seller: 'Dokkaebi Forge',
    card: baseCard,
  };
}

export function createGlobalSystemEvent(
  input: GlobalSystemEventInput,
  nowMs: number = Date.now()
): GlobalSystemEvent {
  const durationHours = Math.max(1, Math.min(168, Math.round(input.durationHours ?? 24)));
  const expiresAtMs = nowMs + durationHours * 3600 * 1000;

  const title =
    (input.title || '').trim() ||
    (input.effectType === 'double_pvm_coins'
      ? 'Dokkaebi Bounty Surge'
      : input.effectType === 'vit_boost_20'
        ? 'Constellation Willpower Blessing'
        : 'Star Stream Decree');
  const description =
    (input.description || '').trim() ||
    (input.effectType === 'double_pvm_coins'
      ? 'Double Coins from PvM monster hunts for 24 hours.'
      : input.effectType === 'vit_boost_20'
        ? 'All Player WILL increased by 20% for 24 hours.'
        : 'Active Star Stream System Event.');

  const pvmCoinMultiplier =
    input.effectType === 'double_pvm_coins'
      ? Math.max(2, Number(input.pvmCoinMultiplier) || 2)
      : Math.max(1, Number(input.pvmCoinMultiplier) || 1);

  const rawWilBonus = input.wilPercentBonus ?? input.vitPercentBonus;
  const wilPercentBonus =
    input.effectType === 'vit_boost_20'
      ? Math.max(20, Number(rawWilBonus) || 20)
      : Math.max(0, Number(rawWilBonus) || 0);

  return {
    id: `sys-evt-${nowMs}-${Math.floor(Math.random() * 1000)}`,
    title,
    description,
    effectType: input.effectType,
    durationHours,
    pvmCoinMultiplier,
    wilPercentBonus,
    createdAt: new Date(nowMs).toISOString(),
    expiresAt: new Date(expiresAtMs).toISOString(),
  };
}

export function getActiveSystemEvents(
  events: GlobalSystemEvent[] | undefined | null,
  nowMs: number = Date.now()
): GlobalSystemEvent[] {
  if (!Array.isArray(events)) return [];
  return events.filter((evt) => {
    const exp = Date.parse(evt.expiresAt);
    return Number.isFinite(exp) && exp > nowMs;
  });
}

export function computeGlobalEventModifiers(
  events: GlobalSystemEvent[] | undefined | null,
  nowMs: number = Date.now()
): {
  activeEvents: GlobalSystemEvent[];
  pvmCoinMultiplier: number;
  wilPercentBonus: number;
  wilMultiplier: number;
} {
  const activeEvents = getActiveSystemEvents(events, nowMs);
  let pvmCoinMultiplier = 1;
  let wilPercentBonus = 0;

  for (const evt of activeEvents) {
    if (evt.effectType === 'double_pvm_coins') {
      pvmCoinMultiplier = Math.max(pvmCoinMultiplier, evt.pvmCoinMultiplier ?? 2);
    } else if (typeof evt.pvmCoinMultiplier === 'number' && evt.pvmCoinMultiplier > 1) {
      pvmCoinMultiplier = Math.max(pvmCoinMultiplier, evt.pvmCoinMultiplier);
    }

    if (evt.effectType === 'vit_boost_20') {
      wilPercentBonus += evt.wilPercentBonus ?? 20;
    } else if (typeof evt.wilPercentBonus === 'number' && evt.wilPercentBonus > 0) {
      wilPercentBonus += evt.wilPercentBonus;
    }
  }

  return {
    activeEvents,
    pvmCoinMultiplier,
    wilPercentBonus,
    wilMultiplier: 1 + wilPercentBonus / 100,
  };
}

export function formatEventRemaining(
  expiresAtIso: string,
  nowMs: number = Date.now()
): string {
  const diffMs = Math.max(0, Date.parse(expiresAtIso) - nowMs);
  if (diffMs <= 0) return 'Expired';
  const totalMinutes = Math.floor(diffMs / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return `${hours}h ${String(mins).padStart(2, '0')}m left`;
}
