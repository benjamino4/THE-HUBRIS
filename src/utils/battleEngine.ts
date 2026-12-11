import {
  CombatAction,
  GameEngineConfig,
  GameUiConfig,
  PlayerStats,
  SkillCardData,
  SkillSlotRole,
  StigmaDefinition,
  StigmaId,
  SystemOverrideConfig,
  TriggeredStigmaEvent,
} from '../types';
import { executeCardScript } from './scriptEngine';
import { evaluateCombatStigmaTrigger } from './stigmaSystem';

export const DEFAULT_SYSTEM_OVERRIDE: SystemOverrideConfig = {
  playerHitRate: 100,
  critChancePct: null,
  critMultiplier: 1.5,
  dodgeChancePct: null,
  riggedRngEnabled: false,
  forcedNextCardName: null,
  forcedNextCrit: false,
  hideStatsMode: 'None',
  hideCardText: false,
  fakeEnemyHp: null,
  fakeEnemyMaxHp: null,
  fakeEnemyPwr: null,
  coinMultiplier: 1,
  xpMultiplier: 1,
  taxRatePct: 5,
  monsterAggressionLevel: 5,
  monsterSkillUsageRate: 75,
};

export function mergeSystemOverride(
  partial?: (Partial<SystemOverrideConfig> & { fakeEnemyStr?: number | null }) | null
): SystemOverrideConfig {
  if (!partial) return { ...DEFAULT_SYSTEM_OVERRIDE };
  const rawFakePwr = partial.fakeEnemyPwr ?? partial.fakeEnemyStr;
  return {
    ...DEFAULT_SYSTEM_OVERRIDE,
    ...partial,
    playerHitRate:
      typeof partial.playerHitRate === 'number' && Number.isFinite(partial.playerHitRate)
        ? Math.max(0, Math.min(100, partial.playerHitRate))
        : DEFAULT_SYSTEM_OVERRIDE.playerHitRate,
    critChancePct:
      partial.critChancePct === null || partial.critChancePct === undefined
        ? null
        : Math.max(0, Math.min(100, Number(partial.critChancePct) || 0)),
    critMultiplier:
      typeof partial.critMultiplier === 'number' && Number.isFinite(partial.critMultiplier)
        ? Math.max(1, Math.min(10, partial.critMultiplier))
        : DEFAULT_SYSTEM_OVERRIDE.critMultiplier,
    dodgeChancePct:
      partial.dodgeChancePct === null || partial.dodgeChancePct === undefined
        ? null
        : Math.max(0, Math.min(100, Number(partial.dodgeChancePct) || 0)),
    riggedRngEnabled: Boolean(partial.riggedRngEnabled),
    forcedNextCardName:
      typeof partial.forcedNextCardName === 'string' && partial.forcedNextCardName.trim()
        ? partial.forcedNextCardName.trim()
        : null,
    forcedNextCrit: Boolean(partial.forcedNextCrit),
    hideStatsMode:
      partial.hideStatsMode === 'All' ||
      partial.hideStatsMode === 'Enemy Only' ||
      partial.hideStatsMode === 'Player Only'
        ? partial.hideStatsMode
        : 'None',
    hideCardText: Boolean(partial.hideCardText),
    fakeEnemyHp:
      typeof partial.fakeEnemyHp === 'number' && Number.isFinite(partial.fakeEnemyHp)
        ? Math.max(0, Math.round(partial.fakeEnemyHp))
        : null,
    fakeEnemyMaxHp:
      typeof partial.fakeEnemyMaxHp === 'number' && Number.isFinite(partial.fakeEnemyMaxHp)
        ? Math.max(1, Math.round(partial.fakeEnemyMaxHp))
        : null,
    fakeEnemyPwr:
      typeof rawFakePwr === 'number' && Number.isFinite(rawFakePwr)
        ? Math.max(0, Math.round(rawFakePwr))
        : null,
    coinMultiplier:
      typeof partial.coinMultiplier === 'number' && Number.isFinite(partial.coinMultiplier)
        ? Math.max(0, Math.min(10, partial.coinMultiplier))
        : DEFAULT_SYSTEM_OVERRIDE.coinMultiplier,
    xpMultiplier:
      typeof partial.xpMultiplier === 'number' && Number.isFinite(partial.xpMultiplier)
        ? Math.max(0, Math.min(10, partial.xpMultiplier))
        : DEFAULT_SYSTEM_OVERRIDE.xpMultiplier,
    taxRatePct:
      typeof partial.taxRatePct === 'number' && Number.isFinite(partial.taxRatePct)
        ? Math.max(0, Math.min(100, partial.taxRatePct))
        : DEFAULT_SYSTEM_OVERRIDE.taxRatePct,
    monsterAggressionLevel:
      typeof partial.monsterAggressionLevel === 'number' &&
      Number.isFinite(partial.monsterAggressionLevel)
        ? Math.max(0, Math.min(10, Math.round(partial.monsterAggressionLevel)))
        : DEFAULT_SYSTEM_OVERRIDE.monsterAggressionLevel,
    monsterSkillUsageRate:
      typeof partial.monsterSkillUsageRate === 'number' &&
      Number.isFinite(partial.monsterSkillUsageRate)
        ? Math.max(0, Math.min(100, Math.round(partial.monsterSkillUsageRate)))
        : DEFAULT_SYSTEM_OVERRIDE.monsterSkillUsageRate,
  };
}

export const DEFAULT_ENGINE_CONFIG: GameEngineConfig = {
  baseWil: 0,
  hpPerWil: 1,
  pwrAttackFactor: 1,
  shdBlockFactor: 1,
  guiTrapFactor: 0.45,
  fleeBaseChance: 0.45,
  fleeGuiFactor: 0.045,
  startingStamina: 3,
  maxStamina: 5,
  staminaRegenPerTurn: 1,
  xpPerLevel: 100,
  statPointsPerLevel: 4,
  skillXpPerUse: 35,
  skillXpPerBattle: 25,
  skillXpPerLevel: 100,
  marketFeeRate: 0.05,
  coinRewardMultiplier: 1,
  xpRewardMultiplier: 1,
  customStatPool: 52,
};

export const DEFAULT_UI_CONFIG: GameUiConfig = {
  appTitle: 'THE TIDE',
  primaryAccent: '#38bdf8',
  themePreset: 'abyss',
  cardGlowIntensity: 1,
  activeEventBanner: '',
  findMatchLabel: 'FIND MATCH',
  pvmHuntLabel: 'PVM HUNT',
  globalArenaOverrideId: null,
};

export function mergeEngineConfig(
  partial?: (Partial<GameEngineConfig> & { baseHp?: number; hpPerVit?: number }) | null
): GameEngineConfig {
  if (!partial) return DEFAULT_ENGINE_CONFIG;
  const numericEntries = Object.entries(partial).filter(
    ([k, v]) => k in DEFAULT_ENGINE_CONFIG && typeof v === 'number' && Number.isFinite(v)
  );
  const merged = {
    ...DEFAULT_ENGINE_CONFIG,
    ...Object.fromEntries(numericEntries),
  } as GameEngineConfig;
  if (typeof partial.baseHp === 'number' && typeof partial.baseWil !== 'number') {
    merged.baseWil = Math.max(0, Math.round(partial.baseHp));
  }
  if (typeof partial.hpPerVit === 'number' && typeof partial.hpPerWil !== 'number') {
    merged.hpPerWil = Math.max(0.5, partial.hpPerVit);
  }
  return merged;
}

export function computeMaxWil(
  wil: number,
  engineConfig: GameEngineConfig = DEFAULT_ENGINE_CONFIG
): number {
  const safeWil = Number.isFinite(wil) ? Math.max(0, Math.round(wil)) : 10;
  return Math.max(
    1,
    Math.round((engineConfig.baseWil ?? 0) + safeWil * (engineConfig.hpPerWil ?? 1))
  );
}

/** Backwards-compatible alias */
export const computeMaxHp = computeMaxWil;

export function getSkillSlotRole(
  skill: SkillCardData | null | undefined
): SkillSlotRole {
  if (!skill) return 'equip';
  if (skill.slotRole === 'trap' || skill.slotRole === 'equip') {
    return skill.slotRole;
  }
  if (skill.forgeType === 'TRAP' || skill.type === 'guard') {
    return 'trap';
  }
  return 'equip';
}

export function computePvmRetreatPenalty(
  currentCoins: number,
  monsterTier: string = 'Common',
  kind: 'abandon' | 'flee' = 'abandon'
): { coinPenalty: number; xpPenalty: number; hpPenaltyPct: number } {
  const tierFactor =
    monsterTier === 'Mythic' || monsterTier === 'Boss'
      ? 1.8
      : monsterTier === 'Legendary'
        ? 1.5
        : monsterTier === 'Epic' || monsterTier === 'Elite'
          ? 1.25
          : monsterTier === 'Rare'
            ? 1.1
            : 1;
  const baseToll = kind === 'abandon' ? 120 : 75;
  const rawToll = Math.round(baseToll * tierFactor);
  const safeCoins = Math.max(0, Math.round(currentCoins));
  const coinPenalty = Math.min(safeCoins, rawToll);
  const xpPenalty = kind === 'abandon' ? 20 : 10;
  const hpPenaltyPct = kind === 'abandon' ? 0.2 : 0.1;
  return { coinPenalty, xpPenalty, hpPenaltyPct };
}

export interface CombatStatsPreview {
  maxWil: number;
  clashPower: number;
  shieldPower: number;
  trapPotency: number;
  fleeChance: number;
}

export function computeCombatStatsPreview(
  stats: PlayerStats,
  engine: GameEngineConfig = DEFAULT_ENGINE_CONFIG
): CombatStatsPreview {
  const maxWil = computeMaxWil(stats.wil, engine);
  const clashPower = Math.max(1, Math.round(stats.pwr * (engine.pwrAttackFactor ?? 1)));
  const shieldPower = Math.max(1, Math.round(stats.shd * (engine.shdBlockFactor ?? 1)));
  const trapPotency = Math.max(2, Math.round(stats.gui * (engine.guiTrapFactor ?? 0.45)));
  const fleeChance = Math.min(
    0.95,
    Math.max(0.15, (engine.fleeBaseChance ?? 0.45) + (stats.gui - 10) * (engine.fleeGuiFactor ?? 0.045))
  );

  return {
    maxWil,
    clashPower,
    shieldPower,
    trapPotency,
    fleeChance,
  };
}

export function computeFleeSuccessChance(
  playerStats: PlayerStats,
  opponentStats: PlayerStats,
  engine: GameEngineConfig = DEFAULT_ENGINE_CONFIG
): number {
  const guiDelta = playerStats.gui - opponentStats.gui;
  const raw =
    (engine.fleeBaseChance ?? 0.45) +
    guiDelta * (engine.fleeGuiFactor ?? 0.045);
  return Math.min(0.96, Math.max(0.15, Number(raw.toFixed(4))));
}

function getEquipPowerBonus(card: SkillCardData | null): number {
  if (!card || getSkillSlotRole(card) !== 'equip') return 0;
  if (card.scriptLogic && !card.bonusDamage && !card.summonDamage) return 0;
  const summonAtk =
    card.forgeType === 'SUMMON' || (card.summonDamage ?? 0) > 0
      ? Math.round((card.summonDamage ?? 0) * 0.6)
      : 0;
  if (card.type === 'attack') {
    return Math.max(1, Math.round((card.bonusDamage ?? 5) + summonAtk));
  }
  if (card.type === 'utility') {
    return Math.max(1, Math.round((card.bonusDamage ?? 4) + summonAtk));
  }
  return summonAtk;
}

function getEquipShieldBonus(card: SkillCardData | null): number {
  if (!card || getSkillSlotRole(card) !== 'equip') return 0;
  const summonShd =
    (card.summonHp ?? 0) > 0 ? Math.round((card.summonHp ?? 0) * 0.45) : 0;
  return (card.bonusBlock ?? 0) + summonShd;
}

function computeTrapCounterDamage(
  trapCard: SkillCardData | null,
  trapperGui: number,
  engine: GameEngineConfig
): number {
  if (!trapCard) return 0;
  const baseCardValue = trapCard.bonusBlock ?? trapCard.bonusDamage ?? 5;
  const singleTrap = Math.max(
    2,
    Math.round(trapperGui * (engine.guiTrapFactor ?? 0.45) * 0.45 + baseCardValue * 0.5)
  );
  // Prompt rule: Guile beats Power -> negates attack & deals 2x damage to attacker
  return singleTrap * 2;
}

export interface CombatTurnInput {
  playerAction: CombatAction;
  opponentAction: 'ATTACK' | 'GUARD';
  playerStats: PlayerStats;
  opponentStats: PlayerStats;
  /** Optional single legacy skill field (auto-routed by slotRole) */
  playerSkill?: SkillCardData | null;
  opponentSkill?: SkillCardData | null;
  /** Explicit Dual Skill Slots (Part 2) */
  playerEquipCard?: SkillCardData | null;
  playerTrapCard?: SkillCardData | null;
  opponentEquipCard?: SkillCardData | null;
  opponentTrapCard?: SkillCardData | null;
  playerCurrentWil: number;
  playerMaxWil: number;
  opponentCurrentWil: number;
  opponentMaxWil: number;
  playerStamina?: number;
  opponentStamina?: number;
  playerEquippedStigmas?: StigmaDefinition[];
  opponentEquippedStigmas?: StigmaDefinition[];
  playerConsumedStigmas?: StigmaId[];
  opponentConsumedStigmas?: StigmaId[];
  engineConfig?: GameEngineConfig;
  systemOverride?: Partial<SystemOverrideConfig> | null;
  opponentStunned?: boolean;
  scenarioDamageMultiplier?: number;
  rng?: () => number;
}

export interface CombatTurnResult {
  fled: boolean;
  fleeChance: number;
  dmgToOpponent: number;
  dmgToPlayer: number;
  playerCrit: boolean;
  opponentCrit: boolean;
  playerMissed: boolean;
  playerHealed: number;
  opponentHealed: number;
  cursedRecoilDamage: number;
  cursedSummary: string | null;
  reflectedDamage: number;
  drawCardsCount: number;
  opponentDiscardCount: number;
  burnAppliedToOpponent: number;
  stunAppliedToOpponent: boolean;
  summonSpawned: { hp: number; dmg: number } | null;
  playerEquipBuffs: Partial<PlayerStats>;
  playerEquipActivated: boolean;
  opponentEquipActivated: boolean;
  playerTrapTriggered: boolean;
  opponentTrapTriggered: boolean;
  trapFailedVsShield: 'player' | 'opponent' | null;
  staminaStolenBy: 'player' | 'opponent' | null;
  playerShieldShattered: boolean;
  opponentShieldShattered: boolean;
  nextPlayerStamina: number;
  nextOpponentStamina: number;
  activatedStigmas: TriggeredStigmaEvent[];
  stigmaStatBoostsPlayer: Partial<PlayerStats>;
  stigmaStatBoostsOpponent: Partial<PlayerStats>;
  playerStatBuffs: Partial<PlayerStats>;
  scriptNotes: string[];
  nextPlayerWil: number;
  nextOpponentWil: number;
  playerPopText: string;
  playerPopTone: 'damage' | 'block';
  opponentPopText: string;
  opponentPopTone: 'damage' | 'block';
}

export function resolveCombatTurn(input: CombatTurnInput): CombatTurnResult {
  const engine = input.engineConfig ?? DEFAULT_ENGINE_CONFIG;
  const override = mergeSystemOverride(input.systemOverride);
  const rng = input.rng ?? Math.random;
  const scenarioMult =
    typeof input.scenarioDamageMultiplier === 'number' &&
    Number.isFinite(input.scenarioDamageMultiplier)
      ? Math.max(0.5, Math.min(2.5, input.scenarioDamageMultiplier))
      : 1;

  // Route legacy single-skill inputs cleanly into Dual Slots when explicit slots aren't passed
  let playerEquipCard = input.playerEquipCard ?? null;
  let playerTrapCard = input.playerTrapCard ?? null;
  if (!playerEquipCard && !playerTrapCard && input.playerSkill) {
    if (getSkillSlotRole(input.playerSkill) === 'trap') {
      playerTrapCard = input.playerSkill;
    } else {
      playerEquipCard = input.playerSkill;
    }
  }

  let opponentEquipCard = input.opponentEquipCard ?? null;
  let opponentTrapCard = input.opponentTrapCard ?? null;
  if (!opponentEquipCard && !opponentTrapCard && input.opponentSkill) {
    if (getSkillSlotRole(input.opponentSkill) === 'trap') {
      opponentTrapCard = input.opponentSkill;
    } else {
      opponentEquipCard = input.opponentSkill;
    }
  }

  const maxStam = engine.maxStamina ?? 5;
  let nextPlayerStamina = Math.max(
    0,
    Math.min(maxStam, input.playerStamina ?? engine.startingStamina ?? 3)
  );
  let nextOpponentStamina = Math.max(
    0,
    Math.min(maxStam, input.opponentStamina ?? engine.startingStamina ?? 3)
  );

  const playerScript = playerEquipCard?.scriptLogic
    ? executeCardScript(playerEquipCard.scriptLogic, {
        selfHp: input.playerCurrentWil,
        selfMaxHp: input.playerMaxWil,
        enemyHp: input.opponentCurrentWil,
        enemyMaxHp: input.opponentMaxWil,
      })
    : null;

  const trapScript = playerTrapCard?.scriptLogic
    ? executeCardScript(playerTrapCard.scriptLogic, {
        selfHp: input.playerCurrentWil,
        selfMaxHp: input.playerMaxWil,
        enemyHp: input.opponentCurrentWil,
        enemyMaxHp: input.opponentMaxWil,
      })
    : null;

  const opponentScript =
    !input.opponentStunned && opponentEquipCard?.scriptLogic
      ? executeCardScript(opponentEquipCard.scriptLogic, {
          selfHp: input.opponentCurrentWil,
          selfMaxHp: input.opponentMaxWil,
          enemyHp: input.playerCurrentWil,
          enemyMaxHp: input.playerMaxWil,
        })
      : null;

  // Equip Cards temporarily boost stats for this clash
  const playerEquipBuffs: Partial<PlayerStats> = {
    pwr:
      getEquipPowerBonus(playerEquipCard) +
      (playerScript?.statBuffs.pwr ?? 0) +
      (trapScript?.statBuffs.pwr ?? 0),
    shd:
      getEquipShieldBonus(playerEquipCard) +
      (playerScript?.statBuffs.shd ?? 0) +
      (trapScript?.statBuffs.shd ?? 0),
    gui:
      (playerScript?.statBuffs.gui ?? 0) + (trapScript?.statBuffs.gui ?? 0),
    wil:
      (playerScript?.statBuffs.wil ?? 0) + (trapScript?.statBuffs.wil ?? 0),
  };

  const oppEquipPwr =
    getEquipPowerBonus(opponentEquipCard) + (opponentScript?.statBuffs.pwr ?? 0);
  const oppEquipShd =
    getEquipShieldBonus(opponentEquipCard) + (opponentScript?.statBuffs.shd ?? 0);
  const oppEquipGui = opponentScript?.statBuffs.gui ?? 0;

  const effPlayerPwr = Math.max(
    1,
    Math.round((input.playerStats.pwr + (playerEquipBuffs.pwr ?? 0)) * (engine.pwrAttackFactor ?? 1) * scenarioMult)
  );
  const effPlayerShd = Math.max(
    0,
    Math.round((input.playerStats.shd + (playerEquipBuffs.shd ?? 0)) * (engine.shdBlockFactor ?? 1))
  );
  const effPlayerGui = Math.max(1, input.playerStats.gui + (playerEquipBuffs.gui ?? 0));

  const effOppPwr = Math.max(
    1,
    Math.round((input.opponentStats.pwr + oppEquipPwr) * (engine.pwrAttackFactor ?? 1) * scenarioMult)
  );
  const effOppShd = Math.max(
    0,
    Math.round((input.opponentStats.shd + oppEquipShd) * (engine.shdBlockFactor ?? 1))
  );
  const effOppGui = Math.max(1, input.opponentStats.gui + oppEquipGui);

  // Cursed Card Penalties & Unique Modifiers
  let cursedRecoilDamage = 0;
  let cursedSummary: string | null = null;
  let cursedPierceAllGuard = Boolean(playerEquipCard?.bypassGuard);
  let cursedLifestealRatio = 0;
  let cursedReflectRatio = 0;
  let cursedVulnerabilityMult = 1;

  const cursedCard = playerEquipCard?.isCursed
    ? playerEquipCard
    : playerTrapCard?.isCursed
      ? playerTrapCard
      : null;

  if (cursedCard) {
    const minRecoil = Math.max(1, Math.round(input.playerMaxWil * 0.1));
    switch (cursedCard.curseEffectId) {
      case 'blood_pact':
        cursedPierceAllGuard = true;
        cursedRecoilDamage = Math.max(minRecoil, Math.round(input.playerMaxWil * 0.16));
        cursedSummary = `Crimson Pact pierced defenses (-${cursedRecoilDamage} WIL recoil)`;
        break;
      case 'abyssal_reflect':
        cursedReflectRatio = 0.65;
        cursedRecoilDamage = Math.max(1, Math.round(input.playerMaxWil * 0.12));
        cursedSummary = `Abyssal Mirror cursed clash (-${cursedRecoilDamage} WIL bleed)`;
        break;
      case 'soul_siphon':
        cursedLifestealRatio = 0.5;
        cursedRecoilDamage = Math.max(1, Math.round(input.playerMaxWil * 0.11));
        cursedSummary = `Soul Siphon drained target (-${cursedRecoilDamage} WIL cost)`;
        break;
      case 'void_gamble':
        cursedVulnerabilityMult = 1.25;
        cursedRecoilDamage = Math.max(1, Math.round(input.playerMaxWil * 0.1));
        cursedSummary = `Void Gamble surged power (-${cursedRecoilDamage} WIL burn)`;
        break;
      default:
        cursedRecoilDamage = Math.max(1, Math.round(input.playerMaxWil * 0.12));
        cursedSummary = `Curse backlash (-${cursedRecoilDamage} WIL)`;
        break;
    }
  }

  // Handle FLEE Action (Part 3: governed by higher GUILE)
  const fleeChance = computeFleeSuccessChance(
    { ...input.playerStats, gui: effPlayerGui },
    { ...input.opponentStats, gui: effOppGui },
    engine
  );
  if (input.playerAction === 'FLEE') {
    const fled = rng() <= fleeChance;
    if (fled) {
      const wilAfterRecoil = Math.max(1, input.playerCurrentWil - cursedRecoilDamage);
      return {
        fled: true,
        fleeChance,
        dmgToOpponent: 0,
        dmgToPlayer: cursedRecoilDamage,
        playerCrit: false,
        opponentCrit: false,
        playerMissed: false,
        playerHealed: 0,
        opponentHealed: 0,
        cursedRecoilDamage,
        cursedSummary: cursedSummary ?? 'Outmaneuvered enemy via Guile!',
        reflectedDamage: 0,
        drawCardsCount: 0,
        opponentDiscardCount: 0,
        burnAppliedToOpponent: 0,
        stunAppliedToOpponent: false,
        summonSpawned: null,
        playerEquipBuffs,
        playerEquipActivated: Boolean(playerEquipCard),
        opponentEquipActivated: Boolean(opponentEquipCard),
        playerTrapTriggered: false,
        opponentTrapTriggered: false,
        trapFailedVsShield: null,
        staminaStolenBy: null,
        playerShieldShattered: false,
        opponentShieldShattered: false,
        nextPlayerStamina,
        nextOpponentStamina,
        activatedStigmas: [],
        stigmaStatBoostsPlayer: {},
        stigmaStatBoostsOpponent: {},
        playerStatBuffs: playerEquipBuffs,
        scriptNotes: [],
        nextPlayerWil: wilAfterRecoil,
        nextOpponentWil: input.opponentCurrentWil,
        playerPopText: 'ESCAPED!',
        playerPopTone: 'block',
        opponentPopText: 'OUTWIT',
        opponentPopTone: 'block',
      };
    }

    const caughtDmg =
      !input.opponentStunned && input.opponentAction === 'ATTACK'
        ? Math.max(1, Math.round(effOppPwr * 0.6 * cursedVulnerabilityMult))
        : 0;
    const totalLoss = caughtDmg + cursedRecoilDamage;
    return {
      fled: false,
      fleeChance,
      dmgToOpponent: 0,
      dmgToPlayer: totalLoss,
      playerCrit: false,
      opponentCrit: false,
      playerMissed: false,
      playerHealed: 0,
      opponentHealed: 0,
      cursedRecoilDamage,
      cursedSummary: 'Flee failed!',
      reflectedDamage: 0,
      drawCardsCount: 0,
      opponentDiscardCount: 0,
      burnAppliedToOpponent: 0,
      stunAppliedToOpponent: false,
      summonSpawned: null,
      playerEquipBuffs,
      playerEquipActivated: Boolean(playerEquipCard),
      opponentEquipActivated: Boolean(opponentEquipCard),
      playerTrapTriggered: false,
      opponentTrapTriggered: false,
      trapFailedVsShield: null,
      staminaStolenBy: null,
      playerShieldShattered: false,
      opponentShieldShattered: false,
      nextPlayerStamina,
      nextOpponentStamina,
      activatedStigmas: [],
      stigmaStatBoostsPlayer: {},
      stigmaStatBoostsOpponent: {},
      playerStatBuffs: playerEquipBuffs,
      scriptNotes: [],
      nextPlayerWil: Math.max(0, input.playerCurrentWil - totalLoss),
      nextOpponentWil: input.opponentCurrentWil,
      playerPopText: totalLoss > 0 ? `FLEE FAIL -${totalLoss}` : 'FLEE FAILED',
      playerPopTone: totalLoss > 0 ? 'damage' : 'block',
      opponentPopText: input.opponentStunned
        ? 'STUNNED'
        : input.opponentAction === 'GUARD'
          ? 'GUARDED'
          : 'CAUGHT!',
      opponentPopTone: 'block',
    };
  }

  let dmgToOpponent = 0;
  let dmgToPlayer = 0;
  let playerCrit = false;
  let opponentCrit = false;
  let playerMissed = false;
  let reflectedDamage = 0;
  let playerTrapTriggered = false;
  let opponentTrapTriggered = false;
  let trapFailedVsShield: 'player' | 'opponent' | null = null;
  let staminaStolenBy: 'player' | 'opponent' | null = null;
  let playerShieldShattered = false;
  let opponentShieldShattered = false;

  const effectiveOppAction: 'ATTACK' | 'GUARD' = input.opponentStunned
    ? 'GUARD'
    : input.opponentAction;

  const checkPlayerHits = (): boolean => {
    if (override.playerHitRate <= 0) {
      playerMissed = true;
      return false;
    }
    if (override.playerHitRate < 100 && rng() * 100 > override.playerHitRate) {
      playerMissed = true;
      return false;
    }
    return true;
  };

  const oppAttackNegatedByPlayerTrap =
    Boolean(playerTrapCard) && effectiveOppAction === 'ATTACK' && !input.opponentStunned;
  const playerAttackNegatedByOppTrap =
    Boolean(opponentTrapCard) && input.playerAction === 'ATTACK' && !input.opponentStunned;

  // STEP A: Resolve Trap triggers (GUILE vs POWER) & Trap failures (GUILE vs SHIELD)
  if (playerTrapCard) {
    if (effectiveOppAction === 'ATTACK' && !input.opponentStunned) {
      playerTrapTriggered = true;
      dmgToOpponent += computeTrapCounterDamage(playerTrapCard, effPlayerGui, engine);
      if (cursedReflectRatio > 0) {
        const extra = Math.max(1, Math.round(effOppPwr * cursedReflectRatio));
        reflectedDamage += extra;
        dmgToOpponent += extra;
      }
    } else if (effectiveOppAction === 'GUARD') {
      // GUILE vs SHIELD: Traps fail against Guards & defender steals 1 Stamina
      trapFailedVsShield = 'player';
      staminaStolenBy = 'opponent';
      if (nextPlayerStamina > 0) {
        nextPlayerStamina -= 1;
        nextOpponentStamina = Math.min(maxStam, nextOpponentStamina + 1);
      }
    }
  }

  if (opponentTrapCard && !input.opponentStunned) {
    if (input.playerAction === 'ATTACK') {
      opponentTrapTriggered = true;
      dmgToPlayer += computeTrapCounterDamage(opponentTrapCard, effOppGui, engine);
    } else if (input.playerAction === 'GUARD') {
      // GUILE vs SHIELD: Opponent's Trap fails & Player steals 1 Stamina
      trapFailedVsShield = trapFailedVsShield ?? 'opponent';
      staminaStolenBy = 'player';
      if (nextOpponentStamina > 0) {
        nextOpponentStamina -= 1;
        nextPlayerStamina = Math.min(maxStam, nextPlayerStamina + 1);
      }
    }
  }

  // STEP B: Core Combat V3 Clash Engine (POWER vs POWER, POWER vs SHIELD)
  const critChanceOverride =
    override.critChancePct !== null ? override.critChancePct / 100 : 0;
  const critMult = override.critMultiplier || 1.5;

  if (input.playerAction === 'ATTACK' && effectiveOppAction === 'ATTACK') {
    // POWER vs POWER: Higher PWR wins, loser takes difference
    const playerCanStrike = checkPlayerHits() && !playerAttackNegatedByOppTrap;
    const oppCanStrike = !input.opponentStunned && !oppAttackNegatedByPlayerTrap;

    if (playerCanStrike && oppCanStrike) {
      playerCrit = Boolean(override.forcedNextCrit) || (critChanceOverride > 0 && rng() < critChanceOverride);
      const effectiveP = playerCrit ? Math.round(effPlayerPwr * critMult) : effPlayerPwr;
      if (effectiveP > effOppPwr) {
        dmgToOpponent += effectiveP - effOppPwr;
      } else if (effOppPwr > effectiveP) {
        dmgToPlayer += Math.round((effOppPwr - effectiveP) * cursedVulnerabilityMult);
      }
    } else if (playerCanStrike && !oppCanStrike) {
      playerCrit = Boolean(override.forcedNextCrit) || (critChanceOverride > 0 && rng() < critChanceOverride);
      const effectiveP = playerCrit ? Math.round(effPlayerPwr * critMult) : effPlayerPwr;
      const baseDirect = Math.max(1, effectiveP - Math.floor(effOppPwr * 0.4));
      dmgToOpponent += baseDirect;
    } else if (!playerCanStrike && oppCanStrike) {
      dmgToPlayer += Math.round(
        Math.max(1, effOppPwr - Math.floor(effPlayerPwr * 0.4)) * cursedVulnerabilityMult
      );
    }
  } else if (input.playerAction === 'ATTACK' && effectiveOppAction === 'GUARD') {
    // POWER vs SHIELD
    if (checkPlayerHits() && !playerAttackNegatedByOppTrap) {
      playerCrit = Boolean(override.forcedNextCrit) || (critChanceOverride > 0 && rng() < critChanceOverride);
      const strikePower = playerCrit ? Math.round(effPlayerPwr * critMult) : effPlayerPwr;

      if (input.opponentStunned || cursedPierceAllGuard) {
        dmgToOpponent += strikePower;
        opponentShieldShattered = true;
      } else if (effOppShd > strikePower) {
        // Shield > Power -> attacker takes recoil damage!
        const recoil = effOppShd - strikePower;
        dmgToPlayer += Math.round(recoil * cursedVulnerabilityMult);
        reflectedDamage += recoil;
      } else {
        const net = strikePower - effOppShd;
        dmgToOpponent += net;
        if (net > 0) {
          opponentShieldShattered = true;
        }
      }
    }
  } else if (input.playerAction === 'GUARD' && effectiveOppAction === 'ATTACK') {
    // OPPONENT POWER vs PLAYER SHIELD
    if (!oppAttackNegatedByPlayerTrap) {
      if (effPlayerShd > effOppPwr) {
        // Player Shield > Opponent Power -> opponent takes recoil damage!
        const recoil = effPlayerShd - effOppPwr;
        dmgToOpponent += recoil;
        reflectedDamage += recoil;
      } else {
        const net = effOppPwr - effPlayerShd;
        dmgToPlayer += Math.round(net * cursedVulnerabilityMult);
        if (net > 0) {
          playerShieldShattered = true;
        }
      }
    }
  }

  // Apply Safe Script Engine outputs
  const scriptNotes: string[] = [];
  let scriptPlayerHeal = 0;
  let scriptOppHeal = 0;
  let scriptSelfRecoil = 0;

  if (playerScript) {
    if (playerScript.bonusDamage > 0 && !playerMissed) {
      const bonus = playerCrit
        ? Math.round(playerScript.bonusDamage * critMult)
        : playerScript.bonusDamage;
      dmgToOpponent += bonus;
    }
    scriptPlayerHeal += playerScript.healSelf;
    scriptOppHeal += playerScript.healEnemy;
    scriptSelfRecoil += playerScript.selfRecoilDamage;
    if (playerScript.reflectPercent > 0 && dmgToPlayer > 0) {
      const extraReflect = Math.max(
        1,
        Math.round(dmgToPlayer * (playerScript.reflectPercent / 100))
      );
      reflectedDamage += extraReflect;
      dmgToOpponent += extraReflect;
    }
    scriptNotes.push(...playerScript.appliedDescriptions);
  }

  if (opponentScript) {
    if (opponentScript.bonusDamage > 0) {
      dmgToPlayer += opponentScript.bonusDamage;
    }
    scriptOppHeal += opponentScript.healSelf;
    scriptPlayerHeal += opponentScript.healEnemy;
    scriptNotes.push(...opponentScript.appliedDescriptions.map((n) => `Enemy ${n}`));
  }

  cursedRecoilDamage += scriptSelfRecoil;

  const directHeal = Math.max(
    0,
    Math.round((playerEquipCard?.healAmount ?? 0) + scriptPlayerHeal)
  );
  const siphonHeal =
    cursedLifestealRatio > 0 && dmgToOpponent > 0
      ? Math.max(1, Math.round(dmgToOpponent * cursedLifestealRatio))
      : 0;
  let playerHealed = siphonHeal + directHeal;
  let opponentHealed = scriptOppHeal;

  const scriptSummonHp = playerScript?.summonHp ?? 0;
  const scriptSummonDmg = playerScript?.summonDamage ?? 0;
  const summonWardMitigation =
    input.playerAction !== 'GUARD' &&
    ((playerEquipCard?.summonHp ?? 0) > 0 || scriptSummonHp > 0) &&
    dmgToPlayer > 0
      ? Math.min(
          dmgToPlayer,
          Math.max(
            1,
            Math.floor(((playerEquipCard?.summonHp ?? 0) + scriptSummonHp) * 0.25)
          )
        )
      : 0;
  dmgToPlayer = Math.max(0, dmgToPlayer - summonWardMitigation);

  // Automatic Stigma Checks (Part 4 & Part 5)
  const activatedStigmas: TriggeredStigmaEvent[] = [];
  const stigmaStatBoostsPlayer: Partial<PlayerStats> = {};
  const stigmaStatBoostsOpponent: Partial<PlayerStats> = {};
  let stigmaExtraDraw = 0;

  let projectedPlayerWil = Math.max(
    0,
    Math.min(input.playerMaxWil, input.playerCurrentWil - (dmgToPlayer + cursedRecoilDamage - playerHealed))
  );
  let projectedOppWil = Math.max(
    0,
    Math.min(input.opponentMaxWil, input.opponentCurrentWil - dmgToOpponent + opponentHealed)
  );

  if (input.playerEquippedStigmas && input.playerEquippedStigmas.length > 0) {
    const pStigma = evaluateCombatStigmaTrigger({
      owner: 'player',
      equippedStigmas: input.playerEquippedStigmas,
      consumedStigmaIds: input.playerConsumedStigmas ?? [],
      currentWilBeforeHit: input.playerCurrentWil,
      projectedWilAfterHit: projectedPlayerWil,
      maxWil: input.playerMaxWil,
      shieldShattered: opponentShieldShattered,
    });
    if (pStigma.event) {
      activatedStigmas.push(pStigma.event);
      if (pStigma.negateIncomingDamage) {
        dmgToPlayer = 0;
        cursedRecoilDamage = 0;
      }
      playerHealed += pStigma.healWil;
      dmgToOpponent += pStigma.damageEnemyWil;
      nextPlayerStamina = Math.min(maxStam, nextPlayerStamina + pStigma.staminaRestore);
      if (pStigma.drawExtraCard) stigmaExtraDraw += 1;
      stigmaStatBoostsPlayer.pwr = (stigmaStatBoostsPlayer.pwr ?? 0) + (pStigma.statBoosts.pwr ?? 0);
      stigmaStatBoostsPlayer.shd = (stigmaStatBoostsPlayer.shd ?? 0) + (pStigma.statBoosts.shd ?? 0);
      stigmaStatBoostsPlayer.gui = (stigmaStatBoostsPlayer.gui ?? 0) + (pStigma.statBoosts.gui ?? 0);
    }
  }

  if (input.opponentEquippedStigmas && input.opponentEquippedStigmas.length > 0) {
    const oStigma = evaluateCombatStigmaTrigger({
      owner: 'opponent',
      equippedStigmas: input.opponentEquippedStigmas,
      consumedStigmaIds: input.opponentConsumedStigmas ?? [],
      currentWilBeforeHit: input.opponentCurrentWil,
      projectedWilAfterHit: Math.max(0, input.opponentCurrentWil - dmgToOpponent + opponentHealed),
      maxWil: input.opponentMaxWil,
      shieldShattered: playerShieldShattered,
    });
    if (oStigma.event) {
      activatedStigmas.push(oStigma.event);
      if (oStigma.negateIncomingDamage) {
        dmgToOpponent = 0;
      }
      opponentHealed += oStigma.healWil;
      dmgToPlayer += oStigma.damageEnemyWil;
      nextOpponentStamina = Math.min(maxStam, nextOpponentStamina + oStigma.staminaRestore);
      stigmaStatBoostsOpponent.pwr = (stigmaStatBoostsOpponent.pwr ?? 0) + (oStigma.statBoosts.pwr ?? 0);
      stigmaStatBoostsOpponent.shd = (stigmaStatBoostsOpponent.shd ?? 0) + (oStigma.statBoosts.shd ?? 0);
      stigmaStatBoostsOpponent.gui = (stigmaStatBoostsOpponent.gui ?? 0) + (oStigma.statBoosts.gui ?? 0);
    }
  }

  const netSelfLoss = dmgToPlayer + cursedRecoilDamage - playerHealed;
  projectedPlayerWil = Math.max(
    0,
    Math.min(input.playerMaxWil, input.playerCurrentWil - netSelfLoss)
  );
  projectedOppWil = Math.max(
    0,
    Math.min(input.opponentMaxWil, input.opponentCurrentWil - dmgToOpponent + opponentHealed)
  );

  const totalPlayerDamageTaken = dmgToPlayer + cursedRecoilDamage;

  const oppPopText = playerMissed
    ? 'MISSED!'
    : playerTrapTriggered
      ? `TRAP 2X -${dmgToOpponent}`
      : opponentShieldShattered
        ? `SHIELD CRACK -${dmgToOpponent}`
        : dmgToOpponent > 0
          ? reflectedDamage > 0 && input.playerAction === 'GUARD'
            ? `SHD RECOIL -${dmgToOpponent}`
            : playerCrit
              ? `CRIT -${dmgToOpponent}`
              : `-${dmgToOpponent}`
          : staminaStolenBy === 'opponent'
            ? '+1 STAMINA'
            : input.opponentStunned
              ? 'STUNNED'
              : 'BLOCKED';

  const plyPopText =
    opponentTrapTriggered
      ? `TRAP 2X -${totalPlayerDamageTaken}`
      : playerShieldShattered
        ? `SHIELD CRACK -${totalPlayerDamageTaken}`
        : staminaStolenBy === 'player'
          ? 'TRAP READ +1 STM'
          : playerHealed > 0 && totalPlayerDamageTaken === 0
            ? `+${playerHealed} WIL`
            : totalPlayerDamageTaken > 0
              ? `-${totalPlayerDamageTaken}`
              : 'NO DAMAGE';

  return {
    fled: false,
    fleeChance,
    dmgToOpponent,
    dmgToPlayer: totalPlayerDamageTaken,
    playerCrit,
    opponentCrit,
    playerMissed,
    playerHealed,
    opponentHealed,
    cursedRecoilDamage,
    cursedSummary,
    reflectedDamage,
    drawCardsCount:
      (playerEquipCard?.drawCardsCount ?? 0) + (playerScript?.drawCards ?? 0) + stigmaExtraDraw,
    opponentDiscardCount: playerScript?.discardEnemyCards ?? 0,
    burnAppliedToOpponent: playerScript?.burnEnemyDamage ?? 0,
    stunAppliedToOpponent: Boolean(playerScript?.stunEnemy),
    summonSpawned:
      scriptSummonHp > 0 || scriptSummonDmg > 0
        ? { hp: scriptSummonHp, dmg: scriptSummonDmg }
        : null,
    playerEquipBuffs,
    playerEquipActivated: Boolean(playerEquipCard),
    opponentEquipActivated: Boolean(opponentEquipCard),
    playerTrapTriggered,
    opponentTrapTriggered,
    trapFailedVsShield,
    staminaStolenBy,
    playerShieldShattered,
    opponentShieldShattered,
    nextPlayerStamina,
    nextOpponentStamina,
    activatedStigmas,
    stigmaStatBoostsPlayer,
    stigmaStatBoostsOpponent,
    playerStatBuffs: playerEquipBuffs,
    scriptNotes,
    nextPlayerWil: projectedPlayerWil,
    nextOpponentWil: projectedOppWil,
    playerPopText: plyPopText,
    playerPopTone: totalPlayerDamageTaken > 0 ? 'damage' : 'block',
    opponentPopText: oppPopText,
    opponentPopTone: dmgToOpponent > 0 ? 'damage' : 'block',
  };
}
