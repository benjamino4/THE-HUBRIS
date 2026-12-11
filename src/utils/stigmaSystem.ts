import { MAX_EQUIPPED_STIGMAS, STIGMA_BY_ID, STIGMA_CATALOG } from '../data/stigmas';
import {
  JudgmentChoice,
  OpponentStigmaBadge,
  PlayerStats,
  StigmaDefinition,
  StigmaFeatCounters,
  StigmaId,
  StigmaState,
  TriggeredStigmaEvent,
} from '../types';

export const INITIAL_STIGMA_FEATS: StigmaFeatCounters = {
  oneWillWins: 0,
  totalKills: 0,
  totalSpares: 0,
  totalBlocks: 0,
  trapReversals: 0,
  storiesAwakened: 0,
};

export const INITIAL_STIGMA_STATE: StigmaState = {
  unlockedStigmaIds: [],
  equippedStigmaIds: [],
  feats: { ...INITIAL_STIGMA_FEATS },
};

export function normalizeStigmaState(raw: unknown): StigmaState {
  if (!raw || typeof raw !== 'object') {
    return {
      unlockedStigmaIds: [],
      equippedStigmaIds: [],
      feats: { ...INITIAL_STIGMA_FEATS },
    };
  }
  const obj = raw as Partial<StigmaState>;
  const validIds = new Set(STIGMA_CATALOG.map((s) => s.id));
  const unlocked = Array.isArray(obj.unlockedStigmaIds)
    ? obj.unlockedStigmaIds.filter((id): id is StigmaId => validIds.has(id as StigmaId))
    : [];
  const equipped = Array.isArray(obj.equippedStigmaIds)
    ? obj.equippedStigmaIds
        .filter((id): id is StigmaId => validIds.has(id as StigmaId) && unlocked.includes(id))
        .slice(0, MAX_EQUIPPED_STIGMAS)
    : [];

  const rawFeats = (obj.feats || {}) as Partial<StigmaFeatCounters>;
  return {
    unlockedStigmaIds: Array.from(new Set(unlocked)),
    equippedStigmaIds: Array.from(new Set(equipped)),
    feats: {
      oneWillWins: Math.max(0, Math.floor(Number(rawFeats.oneWillWins) || 0)),
      totalKills: Math.max(0, Math.floor(Number(rawFeats.totalKills) || 0)),
      totalSpares: Math.max(0, Math.floor(Number(rawFeats.totalSpares) || 0)),
      totalBlocks: Math.max(0, Math.floor(Number(rawFeats.totalBlocks) || 0)),
      trapReversals: Math.max(0, Math.floor(Number(rawFeats.trapReversals) || 0)),
      storiesAwakened: Math.max(0, Math.floor(Number(rawFeats.storiesAwakened) || 0)),
    },
  };
}

export function evaluateFeatStigmaUnlocks(state: StigmaState): {
  nextState: StigmaState;
  newlyUnlocked: StigmaDefinition[];
} {
  const unlockedSet = new Set<StigmaId>(state.unlockedStigmaIds);
  const newlyUnlocked: StigmaDefinition[] = [];

  for (const stigma of STIGMA_CATALOG) {
    if (unlockedSet.has(stigma.id)) continue;
    const progress = state.feats[stigma.featKey] ?? 0;
    if (progress >= stigma.featTarget) {
      unlockedSet.add(stigma.id);
      newlyUnlocked.push(stigma);
    }
  }

  return {
    nextState: {
      ...state,
      unlockedStigmaIds: Array.from(unlockedSet),
    },
    newlyUnlocked,
  };
}

export function recordMatchStigmaFeats(
  state: StigmaState,
  telemetry: {
    didWin: boolean;
    remainingWil: number;
    blocksLanded: number;
    trapReversals: number;
  }
): {
  nextState: StigmaState;
  newlyUnlocked: StigmaDefinition[];
} {
  const nextFeats: StigmaFeatCounters = {
    ...state.feats,
    oneWillWins:
      state.feats.oneWillWins + (telemetry.didWin && telemetry.remainingWil === 1 ? 1 : 0),
    totalBlocks: state.feats.totalBlocks + Math.max(0, Math.floor(telemetry.blocksLanded)),
    trapReversals:
      state.feats.trapReversals + Math.max(0, Math.floor(telemetry.trapReversals)),
  };

  return evaluateFeatStigmaUnlocks({
    ...state,
    feats: nextFeats,
  });
}

export function recordJudgmentStigmaFeat(
  state: StigmaState,
  choice: JudgmentChoice
): {
  nextState: StigmaState;
  newlyUnlocked: StigmaDefinition[];
} {
  const nextFeats: StigmaFeatCounters = {
    ...state.feats,
    totalKills: state.feats.totalKills + (choice === 'kill' ? 1 : 0),
    totalSpares: state.feats.totalSpares + (choice === 'spare' ? 1 : 0),
  };

  return evaluateFeatStigmaUnlocks({
    ...state,
    feats: nextFeats,
  });
}

export function recordStoryAwakeningStigmaFeat(state: StigmaState): {
  nextState: StigmaState;
  newlyUnlocked: StigmaDefinition[];
} {
  const nextFeats: StigmaFeatCounters = {
    ...state.feats,
    storiesAwakened: state.feats.storiesAwakened + 1,
  };

  return evaluateFeatStigmaUnlocks({
    ...state,
    feats: nextFeats,
  });
}

export function toggleEquipStigma(
  state: StigmaState,
  stigmaId: StigmaId
): {
  ok: boolean;
  nextState: StigmaState;
  message: string;
} {
  if (!state.unlockedStigmaIds.includes(stigmaId)) {
    return {
      ok: false,
      nextState: state,
      message: 'Stigma is still sealed. Complete its constellation feat to unlock it.',
    };
  }

  if (state.equippedStigmaIds.includes(stigmaId)) {
    const nextEquipped = state.equippedStigmaIds.filter((id) => id !== stigmaId);
    return {
      ok: true,
      nextState: {
        ...state,
        equippedStigmaIds: nextEquipped,
      },
      message: `Unequipped ${STIGMA_BY_ID[stigmaId].name}.`,
    };
  }

  if (state.equippedStigmaIds.length >= MAX_EQUIPPED_STIGMAS) {
    return {
      ok: false,
      nextState: state,
      message: `Maximum of ${MAX_EQUIPPED_STIGMAS} Stigmas can be equipped at once.`,
    };
  }

  return {
    ok: true,
    nextState: {
      ...state,
      equippedStigmaIds: [...state.equippedStigmaIds, stigmaId],
    },
    message: `Equipped ${STIGMA_BY_ID[stigmaId].name}.`,
  };
}

export function getEquippedStigmas(stigmaIds: StigmaId[]): StigmaDefinition[] {
  return stigmaIds
    .slice(0, MAX_EQUIPPED_STIGMAS)
    .map((id) => STIGMA_BY_ID[id])
    .filter((s): s is StigmaDefinition => Boolean(s));
}

/**
 * Generates opponent Stigmas deterministically (by fighter ID + tier) and returns
 * BOTH full definitions (for server/engine trigger logic) and public badge icons
 * (WITHOUT effect descriptions, for the Pre-Battle Warning System Window).
 */
export function resolveOpponentStigmas(params: {
  opponentId: string;
  isMonster?: boolean;
  monsterTier?: string;
}): {
  stigmas: StigmaDefinition[];
  publicBadges: OpponentStigmaBadge[];
} {
  const { opponentId, isMonster, monsterTier } = params;
  let hash = 0;
  for (let i = 0; i < opponentId.length; i += 1) {
    hash = (hash * 31 + opponentId.charCodeAt(i)) >>> 0;
  }

  const count = isMonster && (monsterTier === 'Mythic' || monsterTier === 'Legendary') ? 2 : 1;
  const primaryIdx = hash % STIGMA_CATALOG.length;
  const secondaryIdx = (hash + 2) % STIGMA_CATALOG.length;

  const picked = [STIGMA_CATALOG[primaryIdx]];
  if (count > 1 && secondaryIdx !== primaryIdx) {
    picked.push(STIGMA_CATALOG[secondaryIdx]);
  }

  return {
    stigmas: picked,
    publicBadges: picked.map((s) => ({
      id: s.id,
      name: s.name,
      type: s.type,
      iconKey: s.iconKey,
    })),
  };
}

export function evaluateCombatStigmaTrigger(params: {
  owner: 'player' | 'opponent';
  equippedStigmas: StigmaDefinition[];
  consumedStigmaIds: StigmaId[];
  currentWilBeforeHit: number;
  projectedWilAfterHit: number;
  maxWil: number;
  shieldShattered: boolean;
}): {
  triggered: StigmaDefinition | null;
  event: TriggeredStigmaEvent | null;
  statBoosts: Partial<PlayerStats>;
  healWil: number;
  damageEnemyWil: number;
  staminaRestore: number;
  negateIncomingDamage: boolean;
  drawExtraCard: boolean;
} {
  const {
    owner,
    equippedStigmas,
    consumedStigmaIds,
    currentWilBeforeHit,
    projectedWilAfterHit,
    maxWil,
    shieldShattered,
  } = params;

  const safeMax = Math.max(1, maxWil);
  const wilPctAfter = (projectedWilAfterHit / safeMax) * 100;
  const facingLethal = currentWilBeforeHit > 0 && projectedWilAfterHit <= 0;

  for (const stigma of equippedStigmas) {
    if (consumedStigmaIds.includes(stigma.id)) continue;

    const meetsLowWill = wilPctAfter <= stigma.triggerWillPctThreshold;
    const meetsLethal = Boolean(stigma.triggerOnLethal && facingLethal);
    const meetsShieldBreak = Boolean(stigma.triggerOnShieldBreak && shieldShattered);

    if (meetsLowWill || meetsLethal || meetsShieldBreak) {
      const headline =
        stigma.type === 'cursed'
          ? `CURSED STIGMA AWAKENED: ${stigma.name.toUpperCase()}`
          : stigma.type === 'blessed'
            ? `BLESSED STIGMA MANIFESTS: ${stigma.name.toUpperCase()}`
            : `LEGENDARY STIGMA OVERRIDE: ${stigma.name.toUpperCase()}`;

      return {
        triggered: stigma,
        event: {
          owner,
          stigmaId: stigma.id,
          name: stigma.name,
          constellationTitle: stigma.constellationTitle,
          type: stigma.type,
          headline,
          effectSummary: stigma.effectDescription,
        },
        statBoosts: {
          pwr: stigma.pwrBonus ?? 0,
          shd: stigma.shdBonus ?? 0,
          gui: stigma.guiBonus ?? 0,
        },
        healWil: stigma.healWil ?? 0,
        damageEnemyWil: stigma.damageEnemyWil ?? 0,
        staminaRestore: stigma.staminaRestore ?? 0,
        negateIncomingDamage: Boolean(stigma.negateIncomingDamage),
        drawExtraCard: Boolean(stigma.drawExtraCard),
      };
    }
  }

  return {
    triggered: null,
    event: null,
    statBoosts: {},
    healWil: 0,
    damageEnemyWil: 0,
    staminaRestore: 0,
    negateIncomingDamage: false,
    drawExtraCard: false,
  };
}
