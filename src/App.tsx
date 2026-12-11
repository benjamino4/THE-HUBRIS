import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { AdminPanel } from './components/AdminPanel';
import { ArenaView } from './components/ArenaView';
import type { ArenaVfxCanvasHandle } from './components/ArenaVfxCanvas';
import { Dashboard } from './components/Dashboard';
import { OrvSystemWindow } from './components/OrvSystemWindow';
import { PvmEncounterModal } from './components/PvmEncounterModal';
import { PvpMatchmakingModal } from './components/PvpMatchmakingModal';
import { pullPackCards, STARTER_INVENTORY } from './data/skills';
import {
  CHARACTER_CATALOG,
  DEFAULT_REGULAR_STATS,
  STARTER_CHARACTER_ID,
} from './data/characters';
import {
  DEFAULT_PVP_ARENA,
  getArenaBackdropById,
  HIDDEN_SCENARIO_ARENAS,
  PVM_BAD_OMEN_ARENAS,
} from './data/arenas';
import { MONSTER_ROSTER } from './data/monsters';
import {
  chooseOpponentCombatPlan,
  createMonsterFighterCharacter,
  evaluateHiddenScenarioTrigger,
  getMonsterBadOmenArena,
  getMonsterVictoryRewards,
  pickMonsterExclusiveSkill,
  rollMonsterEncounter,
  rollMonsterSkillDrop,
  shouldHideMonsterInfo,
} from './utils/pvmEngine';
import {
  allocateCharacterStatPoint,
  applyCharacterXpGain,
  createCustomCharacterCard,
  createInitialCharacterProgress,
  CustomCharacterInput,
  getAllOwnedCharacters,
  normalizeLegacyPrimaryType,
  normalizeLegacyStats,
  pickArenaOpponent,
  purchaseCatalogCharacter,
  resolveActiveCharacter,
} from './utils/characterStore';
import {
  computeCombatStatsPreview,
  computeFleeSuccessChance,
  computeMaxWil,
  computePvmRetreatPenalty,
  DEFAULT_ENGINE_CONFIG,
  DEFAULT_SYSTEM_OVERRIDE,
  DEFAULT_UI_CONFIG,
  getSkillSlotRole,
  mergeEngineConfig,
  mergeSystemOverride,
  resolveCombatTurn,
} from './utils/battleEngine';
import { predictPlayerMove } from './utils/behaviorEngine';
import {
  applySkillBattleProgress,
  canToggleDeckCard,
  fuseOrUpgradeSkillCard,
  getSkillProgressKey,
  resolveSkillCardWithProgress,
} from './utils/skillProgression';
import {
  acceptPlayerListingOffer,
  buyListingDirect,
  calculateMarketFee,
  generateIncomingBuyerOffer,
  giftSkillCardToAlly,
  listSkillCardForSale,
  SEED_MARKET_LISTINGS,
  submitBuyerNegotiation,
} from './utils/marketEconomy';
import {
  ApiError,
  applySystemOverrideApi,
  buyMarketListing,
  checkIsAdminApi,
  createCustomMonsterApi,
  deleteCustomMonsterApi,
  deleteForgedCardApi,
  deleteSystemEventApi,
  deploySystemEventApi,
  forgeCardServerSide,
  getMarketListings,
  getStoryGlobalFeedApi,
  hasSessionToken,
  loginPlayer,
  openPackApi,
  reportBattleResult,
  reportStoryChapterClearApi,
  submitStudyTelemetryApi,
  toggleDeckCardApi,
  updateStudyConfigApi,
} from './api/client';
import {
  CardForgeFormInput,
  computeGlobalEventModifiers,
  createForgedMarketListing,
  GlobalSystemEventInput,
} from './utils/cardForge';
import { useDropZone } from './hooks/useDropZone';
import {
  claimDailyScenarioReward,
  createDailyScenariosForDate,
  deriveAlignmentTitle,
  generateWeeklyBiography,
  incrementDailyScenarioProgress,
  INITIAL_ALIGNMENT_STATE,
  resolveJudgmentChoice,
  syncDailyScenarioDate,
} from './utils/survivalSystem';
import {
  computeGiantStoryStatBonuses,
  evaluatePostMatchStoryFragment,
  forgeGiantStory,
  grantStoryFragment,
  INITIAL_STORY_STATE,
  normalizeStoryState,
} from './utils/storySystem';
import {
  advanceStoryScene,
  applyStoryChoiceSelection,
  buildStoryEncounterSetup,
  computeStoryDefeatPenalty,
  createPioneerRewardCard,
  INITIAL_STORY_CAMPAIGN_STATE,
  normalizeStoryCampaignState,
  resolveStoryChapterCompletion,
} from './utils/storyCampaign';
import {
  getEquippedStigmas,
  INITIAL_STIGMA_STATE,
  normalizeStigmaState,
  recordJudgmentStigmaFeat,
  recordMatchStigmaFeats,
  recordStoryAwakeningStigmaFeat,
  resolveOpponentStigmas,
  toggleEquipStigma,
} from './utils/stigmaSystem';
import {
  AlignmentState,
  ArenaBackdropConfig,
  ArenaFighterState,
  BattleMode,
  BattleResultResponse,
  Character,
  CharacterProgress,
  CombatAction,
  DailyScenarioState,
  GameConfigPayload,
  GiftRecord,
  GlobalStoryBroadcast,
  GrantedFragmentRecord,
  JudgmentChoice,
  MarketListing,
  MonsterDefinition,
  OpponentStigmaBadge,
  PioneerRecord,
  PlayerProfile,
  PlayerStats,
  PlayerTelemetryTurn,
  SkillCardData,
  SkillCardProgress,
  SkillSlotRole,
  StigmaDefinition,
  StigmaId,
  StigmaState,
  StoryCampaignState,
  StoryDefeatPenalty,
  StoryState,
  StudyConfig,
  SystemOverrideConfig,
  TriggeredStigmaEvent,
  TurnPhase,
  WeeklyBiography,
} from './types';

const TELEMETRY_STORAGE_KEY = 'the_tide_study_telemetry_v1';

function loadBehaviorHistory(): PlayerTelemetryTurn[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(TELEMETRY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(-20) : [];
  } catch {
    return [];
  }
}

const DEFAULT_GAME_CONFIG_PAYLOAD: GameConfigPayload = {
  version: 1,
  ui: { ...DEFAULT_UI_CONFIG },
  engine: { ...DEFAULT_ENGINE_CONFIG },
  customScenarios: [],
  customCategories: [],
  customSkillCards: [],
  customMonsters: [],
  systemEvents: [],
  systemOverride: { ...DEFAULT_SYSTEM_OVERRIDE },
  studySettings: { applyAiPredictionsToEnemy: false },
  playerTelemetry: {},
  pendingForcedScenarioId: null,
  forcedMonsterId: null,
  recentBroadcasts: [],
};

const INITIAL_OPPONENT: ArenaFighterState = {
  character: {
    id: 'char-shadow-shinobi',
    name: 'Shadow Shinobi',
    level: 1,
    primaryType: 'GUI',
    stats: {
      pwr: 11,
      shd: 9,
      gui: 15,
      wil: 10,
    },
    currentWil: computeMaxWil(10),
    maxWil: computeMaxWil(10),
    imageUrl: '',
  },
  handCount: 3,
  deckCount: 10,
  graveyardCount: 0,
};

const INITIAL_PLAYER: ArenaFighterState = {
  character: {
    id: STARTER_CHARACTER_ID,
    name: 'Abyssal Knight',
    level: 1,
    primaryType: 'PWR',
    stats: { ...DEFAULT_REGULAR_STATS },
    currentWil: computeMaxWil(DEFAULT_REGULAR_STATS.wil),
    maxWil: computeMaxWil(DEFAULT_REGULAR_STATS.wil),
    imageUrl: '',
  },
  handCount: 3,
  deckCount: 10,
  graveyardCount: 0,
};

const OPPONENT_SKILL_POOL: Omit<SkillCardData, 'id'>[] = [
  { name: 'Phantom Kunai', cost: 2, effect: '+5 PWR strike boost', type: 'attack', slotRole: 'equip', bonusDamage: 5 },
  { name: 'Smoke Veil', cost: 1, effect: 'Hidden Trap · 2x Guile counter', type: 'guard', slotRole: 'trap', bonusBlock: 6 },
  { name: 'Shadow Reflex', cost: 1, effect: '+4 PWR surge', type: 'utility', slotRole: 'equip', bonusDamage: 4 },
];

function shuffleCards(cards: SkillCardData[]): SkillCardData[] {
  const copy = [...cards];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

interface FloatingPop {
  id: number;
  text: string;
  tone: 'damage' | 'block';
}

const DEFAULT_PLAYER_PROFILE: PlayerProfile = {
  id: 'ply-kaelen-01',
  telegram_id: 'tg-preview-kaelen',
  username: 'Abyssal_Kaelen',
  level: 1,
  coins: 1200,
  xp: 0,
  wins: 0,
  losses: 0,
};

const ADMIN_IDENTITY_IDS = new Set([
  'tg-admin-dokkaebi',
  'admin-dokkaebi-01',
]);

function getInitialUrlAdminParams(): { adminId: string; wantsAdminView: boolean } {
  if (typeof window === 'undefined') {
    return { adminId: '', wantsAdminView: false };
  }
  const params = new URLSearchParams(window.location.search);
  return {
    adminId: (params.get('adminId') ?? '').trim(),
    wantsAdminView: params.get('admin') === '1',
  };
}

function normalizePlayerProfile(
  raw: Partial<PlayerProfile> | null | undefined,
  fallback: PlayerProfile = DEFAULT_PLAYER_PROFILE
): PlayerProfile {
  if (!raw || typeof raw !== 'object') {
    return fallback;
  }
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : fallback.id,
    telegram_id:
      typeof raw.telegram_id === 'string' && raw.telegram_id
        ? raw.telegram_id
        : fallback.telegram_id,
    username:
      typeof raw.username === 'string' && raw.username
        ? raw.username
        : fallback.username,
    level: typeof raw.level === 'number' && Number.isFinite(raw.level) ? raw.level : fallback.level,
    coins: typeof raw.coins === 'number' && Number.isFinite(raw.coins) ? raw.coins : fallback.coins,
    xp: typeof raw.xp === 'number' && Number.isFinite(raw.xp) ? raw.xp : fallback.xp,
    wins: typeof raw.wins === 'number' && Number.isFinite(raw.wins) ? raw.wins : fallback.wins,
    losses: typeof raw.losses === 'number' && Number.isFinite(raw.losses) ? raw.losses : fallback.losses,
  };
}

const CHARACTER_STORAGE_KEY = 'the_tide_character_store_v1';

interface PersistedCharacterState {
  statSystemVersion?: number;
  ownedCharacterIds: string[];
  customCharacters: Character[];
  activeCharacterId: string;
  progressByCharacter?: Record<string, CharacterProgress>;
  coins?: number;
  xp?: number;
  level?: number;
  wins?: number;
  losses?: number;
  pvmVictories?: number;
  unlockedMonsterSkills?: SkillCardData[];
  inventoryCards?: SkillCardData[];
  activeDeckIds?: string[];
  marketListings?: MarketListing[];
  recentGifts?: GiftRecord[];
  skillProgressById?: Record<string, SkillCardProgress>;
  alignment?: AlignmentState;
  weeklyBiography?: WeeklyBiography;
  dailyScenarios?: DailyScenarioState;
  storyState?: StoryState;
  storyCampaign?: StoryCampaignState;
  stigmaState?: StigmaState;
}

function ensureStarterCursedInInventory(cards?: SkillCardData[]): SkillCardData[] | undefined {
  if (!cards) return undefined;
  const normalized = cards.map((card) => ({
    ...card,
    slotRole: getSkillSlotRole(card),
  }));
  if (normalized.some((c) => c.isCursed)) return normalized;
  const starterCursed = STARTER_INVENTORY.filter((c) => c.isCursed);
  return [...normalized, ...starterCursed];
}

function loadPersistedCharacterState(): PersistedCharacterState {
  if (typeof window === 'undefined') {
    return {
      statSystemVersion: 3,
      ownedCharacterIds: [STARTER_CHARACTER_ID],
      customCharacters: [],
      activeCharacterId: STARTER_CHARACTER_ID,
      progressByCharacter: {},
      pvmVictories: 0,
      unlockedMonsterSkills: [],
      skillProgressById: {},
      alignment: INITIAL_ALIGNMENT_STATE,
      dailyScenarios: createDailyScenariosForDate(),
      storyState: normalizeStoryState(INITIAL_STORY_STATE),
      storyCampaign: normalizeStoryCampaignState(INITIAL_STORY_CAMPAIGN_STATE),
      stigmaState: INITIAL_STIGMA_STATE,
    };
  }
  try {
    const raw = window.localStorage.getItem(CHARACTER_STORAGE_KEY);
    if (!raw) {
      return {
        statSystemVersion: 3,
        ownedCharacterIds: [STARTER_CHARACTER_ID],
        customCharacters: [],
        activeCharacterId: STARTER_CHARACTER_ID,
        progressByCharacter: {},
        pvmVictories: 0,
        unlockedMonsterSkills: [],
        skillProgressById: {},
        alignment: INITIAL_ALIGNMENT_STATE,
        dailyScenarios: createDailyScenariosForDate(),
        storyState: normalizeStoryState(INITIAL_STORY_STATE),
        storyCampaign: normalizeStoryCampaignState(INITIAL_STORY_CAMPAIGN_STATE),
        stigmaState: INITIAL_STIGMA_STATE,
      };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedCharacterState>;
    const isModernStats = parsed.statSystemVersion === 2 || parsed.statSystemVersion === 3;
    const ownedIds = Array.isArray(parsed.ownedCharacterIds)
      ? parsed.ownedCharacterIds.filter((id): id is string => typeof id === 'string')
      : [STARTER_CHARACTER_ID];
    if (!ownedIds.includes(STARTER_CHARACTER_ID)) {
      ownedIds.unshift(STARTER_CHARACTER_ID);
    }
    const customChars: Character[] = Array.isArray(parsed.customCharacters)
      ? parsed.customCharacters
          .filter(
            (c): c is Character => Boolean(c && typeof c.id === 'string' && typeof c.name === 'string')
          )
          .map((c) => {
            const normStats = normalizeLegacyStats(c.stats);
            const maxWil = computeMaxWil(normStats.wil);
            return {
              ...c,
              primaryType: normalizeLegacyPrimaryType(c.primaryType),
              stats: normStats,
              currentWil: typeof c.currentWil === 'number' ? c.currentWil : maxWil,
              maxWil: typeof c.maxWil === 'number' ? c.maxWil : maxWil,
            };
          })
      : [];
    const activeId =
      typeof parsed.activeCharacterId === 'string' && parsed.activeCharacterId
        ? parsed.activeCharacterId
        : STARTER_CHARACTER_ID;
    const coins =
      typeof parsed.coins === 'number' && Number.isFinite(parsed.coins) && parsed.coins >= 0
        ? parsed.coins
        : undefined;
    const xp = isModernStats && typeof parsed.xp === 'number' && Number.isFinite(parsed.xp) && parsed.xp >= 0
      ? parsed.xp
      : 0;
    const level = isModernStats && typeof parsed.level === 'number' && Number.isFinite(parsed.level) && parsed.level >= 1
      ? parsed.level
      : 1;
    const wins =
      typeof parsed.wins === 'number' && Number.isFinite(parsed.wins) && parsed.wins >= 0
        ? parsed.wins
        : undefined;
    const losses =
      typeof parsed.losses === 'number' && Number.isFinite(parsed.losses) && parsed.losses >= 0
        ? parsed.losses
        : undefined;
    const pvmVictories =
      typeof parsed.pvmVictories === 'number' && Number.isFinite(parsed.pvmVictories) && parsed.pvmVictories >= 0
        ? parsed.pvmVictories
        : 0;
    const unlockedMonsterSkills = Array.isArray(parsed.unlockedMonsterSkills)
      ? parsed.unlockedMonsterSkills
          .filter(
            (c): c is SkillCardData => Boolean(c && typeof c.id === 'string' && typeof c.name === 'string')
          )
          .map((c) => ({ ...c, slotRole: getSkillSlotRole(c) }))
      : [];
    const rawProgress =
      isModernStats && parsed.progressByCharacter && typeof parsed.progressByCharacter === 'object'
        ? parsed.progressByCharacter
        : {};
    const progressByCharacter: Record<string, CharacterProgress> = {};
    for (const [k, v] of Object.entries(rawProgress)) {
      if (v && typeof v === 'object') {
        progressByCharacter[k] = {
          ...v,
          statUpgrades: normalizeLegacyStats(v.statUpgrades),
        };
      }
    }
    const inventoryCards =
      isModernStats && Array.isArray(parsed.inventoryCards) && parsed.inventoryCards.length >= 3
        ? ensureStarterCursedInInventory(parsed.inventoryCards)
        : undefined;
    const activeDeckIds =
      isModernStats && Array.isArray(parsed.activeDeckIds) && parsed.activeDeckIds.length >= 3
        ? parsed.activeDeckIds
        : undefined;
    const marketListings =
      isModernStats && Array.isArray(parsed.marketListings)
        ? parsed.marketListings
        : undefined;
    const recentGifts =
      isModernStats && Array.isArray(parsed.recentGifts)
        ? parsed.recentGifts
        : [];
    const skillProgressById =
      parsed.skillProgressById && typeof parsed.skillProgressById === 'object'
        ? parsed.skillProgressById
        : {};
    const alignment =
      parsed.alignment && typeof parsed.alignment === 'object'
        ? {
            ...INITIAL_ALIGNMENT_STATE,
            ...parsed.alignment,
            shatteredNftIds: Array.isArray(parsed.alignment.shatteredNftIds)
              ? parsed.alignment.shatteredNftIds
              : [],
            recentJudgments: Array.isArray(parsed.alignment.recentJudgments)
              ? parsed.alignment.recentJudgments
              : [],
          }
        : INITIAL_ALIGNMENT_STATE;
    const weeklyBiography =
      parsed.weeklyBiography && typeof parsed.weeklyBiography === 'object'
        ? parsed.weeklyBiography
        : undefined;
    const dailyScenarios =
      parsed.dailyScenarios && typeof parsed.dailyScenarios === 'object'
        ? syncDailyScenarioDate(parsed.dailyScenarios)
        : createDailyScenariosForDate();
    const storyState = normalizeStoryState(parsed.storyState);
    const storyCampaign = normalizeStoryCampaignState(parsed.storyCampaign);
    const stigmaState = normalizeStigmaState(parsed.stigmaState);
    return {
      statSystemVersion: 3,
      ownedCharacterIds: ownedIds,
      customCharacters: customChars,
      activeCharacterId: activeId,
      progressByCharacter,
      coins,
      xp,
      level,
      wins,
      losses,
      pvmVictories,
      unlockedMonsterSkills,
      inventoryCards,
      activeDeckIds,
      marketListings,
      recentGifts,
      skillProgressById,
      alignment,
      weeklyBiography,
      dailyScenarios,
      storyState,
      storyCampaign,
      stigmaState,
    };
  } catch {
    return {
      statSystemVersion: 3,
      ownedCharacterIds: [STARTER_CHARACTER_ID],
      customCharacters: [],
      activeCharacterId: STARTER_CHARACTER_ID,
      progressByCharacter: {},
      pvmVictories: 0,
      unlockedMonsterSkills: [],
      skillProgressById: {},
      alignment: INITIAL_ALIGNMENT_STATE,
      dailyScenarios: createDailyScenariosForDate(),
      storyState: normalizeStoryState(INITIAL_STORY_STATE),
      storyCampaign: normalizeStoryCampaignState(INITIAL_STORY_CAMPAIGN_STATE),
      stigmaState: INITIAL_STIGMA_STATE,
    };
  }
}

export default function App() {
  const [initialCharState] = useState<PersistedCharacterState>(() =>
    loadPersistedCharacterState()
  );
  const [urlAdminContext] = useState<{
    adminId: string;
    wantsAdminView: boolean;
  }>(() => getInitialUrlAdminParams());
  const [isAdminUser, setIsAdminUser] = useState<boolean>(() =>
    ADMIN_IDENTITY_IDS.has(urlAdminContext.adminId)
  );
  const [screen, setScreen] = useState<'dashboard' | 'arena' | 'admin'>(() =>
    urlAdminContext.wantsAdminView &&
    ADMIN_IDENTITY_IDS.has(urlAdminContext.adminId)
      ? 'admin'
      : 'dashboard'
  );
  const [showSystemWindow, setShowSystemWindow] = useState(false);
  const [showPvpRadar, setShowPvpRadar] = useState(false);
  const [pvpMatchedOpponent, setPvpMatchedOpponent] = useState<Character | null>(null);
  const [pvmEncounterLocked, setPvmEncounterLocked] = useState(false);
  const [showArenaForfeitConfirm, setShowArenaForfeitConfirm] = useState(false);
  const [pvmPenaltyNotice, setPvmPenaltyNotice] = useState<string | null>(null);

  // Authenticated Player Profile & Backend Sync State
  const [playerProfile, setPlayerProfile] = useState<PlayerProfile>(() => ({
    ...DEFAULT_PLAYER_PROFILE,
    coins: initialCharState.coins ?? DEFAULT_PLAYER_PROFILE.coins,
    xp: initialCharState.xp ?? DEFAULT_PLAYER_PROFILE.xp,
    level: initialCharState.level ?? DEFAULT_PLAYER_PROFILE.level,
    wins: initialCharState.wins ?? DEFAULT_PLAYER_PROFILE.wins,
    losses: initialCharState.losses ?? DEFAULT_PLAYER_PROFILE.losses,
  }));
  const playerProfileRef = useRef<PlayerProfile>(playerProfile);
  useEffect(() => {
    playerProfileRef.current = playerProfile;
  }, [playerProfile]);
  const [isAuthenticating, setIsAuthenticating] = useState(true);
  const [backendNotice, setBackendNotice] = useState<string | null>(null);

  // Character Store, Custom Roster & Per-Character Progression State
  const [ownedCharacterIds, setOwnedCharacterIds] = useState<string[]>(
    initialCharState.ownedCharacterIds
  );
  const [customCharacters, setCustomCharacters] = useState<Character[]>(
    initialCharState.customCharacters
  );
  const [activeCharacterId, setActiveCharacterId] = useState<string>(
    initialCharState.activeCharacterId
  );
  const [progressByCharacter, setProgressByCharacter] = useState<
    Record<string, CharacterProgress>
  >(initialCharState.progressByCharacter ?? {});

  // Market & Gifting State
  const [marketListings, setMarketListings] = useState<MarketListing[]>(
    initialCharState.marketListings ?? SEED_MARKET_LISTINGS
  );
  const [recentGifts, setRecentGifts] = useState<GiftRecord[]>(
    initialCharState.recentGifts ?? []
  );
  const [isLoadingListings, setIsLoadingListings] = useState(false);
  const [buyingListingId, setBuyingListingId] = useState<string | null>(null);
  const [marketNotice, setMarketNotice] = useState<string | null>(null);

  // Live Admin Bot Config State (Controlled Externally at /admin, Card Forge, or Telegram Bot)
  const [gameConfig, setGameConfig] = useState<GameConfigPayload>(
    DEFAULT_GAME_CONFIG_PAYLOAD
  );
  const gameConfigRef = useRef<GameConfigPayload>(gameConfig);
  useEffect(() => {
    gameConfigRef.current = gameConfig;
  }, [gameConfig]);

  const globalEventModifiers = useMemo(
    () => computeGlobalEventModifiers(gameConfig.systemEvents),
    [gameConfig.systemEvents]
  );

  const syncedForgeMarketIdsRef = useRef<Set<string>>(
    new Set(
      (initialCharState.marketListings ?? SEED_MARKET_LISTINGS)
        .filter((l) => l.id.startsWith('mkt-forge-'))
        .map((l) => l.card.baseCardId || l.card.id)
    )
  );

  // Persistent Skill Card Auto-Leveling Progress
  const [skillProgressById, setSkillProgressById] = useState<
    Record<string, SkillCardProgress>
  >(initialCharState.skillProgressById ?? {});

  // Persistent Player Skill Inventory, Monster Drops & Active Arena Deck
  const [unlockedMonsterSkills, setUnlockedMonsterSkills] = useState<SkillCardData[]>(
    initialCharState.unlockedMonsterSkills ?? []
  );
  const [pvmVictories, setPvmVictories] = useState<number>(
    initialCharState.pvmVictories ?? 0
  );
  const [alignment, setAlignment] = useState<AlignmentState>(
    initialCharState.alignment ?? INITIAL_ALIGNMENT_STATE
  );
  const [dailyScenarios, setDailyScenarios] = useState<DailyScenarioState>(
    () => initialCharState.dailyScenarios ?? createDailyScenariosForDate()
  );
  const [storyState, setStoryState] = useState<StoryState>(() =>
    normalizeStoryState(initialCharState.storyState ?? INITIAL_STORY_STATE)
  );
  const storyStateRef = useRef<StoryState>(storyState);
  useEffect(() => {
    storyStateRef.current = storyState;
  }, [storyState]);

  const [storyCampaign, setStoryCampaign] = useState<StoryCampaignState>(() =>
    normalizeStoryCampaignState(
      initialCharState.storyCampaign ?? INITIAL_STORY_CAMPAIGN_STATE
    )
  );
  const storyCampaignRef = useRef<StoryCampaignState>(storyCampaign);
  useEffect(() => {
    storyCampaignRef.current = storyCampaign;
  }, [storyCampaign]);

  const [activeStoryChapterId, setActiveStoryChapterId] = useState<string | null>(null);
  const activeStoryChapterIdRef = useRef<string | null>(null);
  const [storyClearSummary, setStoryClearSummary] = useState<{
    chapterTitle: string;
    episodeNumber: number;
    unlockedNextTitle?: string;
    rewardCardName?: string;
    isPioneer?: boolean;
    pioneerCardName?: string;
    broadcastMessage?: string;
  } | null>(null);
  const [storyDefeatPenalty, setStoryDefeatPenalty] =
    useState<StoryDefeatPenalty | null>(null);
  const [storyPioneers, setStoryPioneers] = useState<Record<string, PioneerRecord>>(
    {}
  );
  const [storyBroadcasts, setStoryBroadcasts] = useState<GlobalStoryBroadcast[]>(
    []
  );
  const [pendingCliffhangerChapterId, setPendingCliffhangerChapterId] =
    useState<string | null>(null);
  const pendingCliffhangerChapterIdRef = useRef<string | null>(null);
  const [openStoriesSeq, setOpenStoriesSeq] = useState(0);

  useEffect(() => {
    let active = true;
    getStoryGlobalFeedApi()
      .then((feed) => {
        if (!active) return;
        setStoryPioneers(feed.pioneers ?? {});
        setStoryBroadcasts(feed.broadcasts ?? []);
      })
      .catch(() => {
        // Offline/local fallback gracefully keeps empty global feed
      });
    return () => {
      active = false;
    };
  }, []);

  const [stigmaState, setStigmaState] = useState<StigmaState>(() =>
    normalizeStigmaState(initialCharState.stigmaState ?? INITIAL_STIGMA_STATE)
  );
  const stigmaStateRef = useRef<StigmaState>(stigmaState);
  useEffect(() => {
    stigmaStateRef.current = stigmaState;
  }, [stigmaState]);

  const handleToggleEquipStigma = useCallback((stigmaId: StigmaId) => {
    const res = toggleEquipStigma(stigmaStateRef.current, stigmaId);
    if (res.ok) {
      stigmaStateRef.current = res.nextState;
      setStigmaState(res.nextState);
    }
  }, []);

  const storyStatBonuses = useMemo(
    () => computeGiantStoryStatBonuses(storyState.unlockedGiantStoryIds),
    [storyState.unlockedGiantStoryIds]
  );

  const [weeklyBiography, setWeeklyBiography] = useState<WeeklyBiography>(() =>
    initialCharState.weeklyBiography ??
    generateWeeklyBiography({
      alignment: initialCharState.alignment ?? INITIAL_ALIGNMENT_STATE,
      wins: initialCharState.wins ?? 0,
      losses: initialCharState.losses ?? 0,
      pvmVictories: initialCharState.pvmVictories ?? 0,
      dailyCompleted: initialCharState.dailyScenarios?.completedTotal ?? 0,
    })
  );
  const [pendingJudgment, setPendingJudgment] = useState<{
    opponent: Pick<Character, 'id' | 'name' | 'level'>;
    droppedCoins: number;
  } | null>(null);
  const [earnedStoryGrant, setEarnedStoryGrant] = useState<{
    grant: GrantedFragmentRecord;
    readyToUnlock: boolean;
    forgedStoryTitle?: string;
  } | null>(null);
  const [inventoryCards, setInventoryCards] = useState<SkillCardData[]>(
    () =>
      initialCharState.inventoryCards ?? [
        ...(initialCharState.unlockedMonsterSkills ?? []),
        ...STARTER_INVENTORY,
      ]
  );
  const [activeDeckIds, setActiveDeckIds] = useState<string[]>(
    () =>
      initialCharState.activeDeckIds ?? [
        ...(initialCharState.unlockedMonsterSkills ?? []).map((c) => c.id),
        ...STARTER_INVENTORY.filter((c) => !c.isCursed).map((c) => c.id),
      ]
  );

  const resolvedInventoryCards = useMemo(
    () =>
      inventoryCards.map((card) =>
        resolveSkillCardWithProgress(
          card,
          skillProgressById[getSkillProgressKey(card)]
        )
      ),
    [inventoryCards, skillProgressById]
  );

  const combinedMonsterRoster = useMemo(
    () => [...(gameConfig.customMonsters ?? []), ...MONSTER_ROSTER],
    [gameConfig.customMonsters]
  );

  const availableCardNames = useMemo(
    () =>
      Array.from(
        new Set([
          ...resolvedInventoryCards.map((c) => c.name),
          ...gameConfig.customSkillCards.map((c) => c.name),
        ])
      ),
    [resolvedInventoryCards, gameConfig.customSkillCards]
  );

  // Study Tab Behavioral Telemetry & Live Prediction State
  const [playerBehaviorHistory, setPlayerBehaviorHistory] = useState<
    PlayerTelemetryTurn[]
  >(() => loadBehaviorHistory());
  const playerBehaviorHistoryRef = useRef<PlayerTelemetryTurn[]>(
    playerBehaviorHistory
  );
  useEffect(() => {
    playerBehaviorHistoryRef.current = playerBehaviorHistory;
    try {
      window.localStorage.setItem(
        TELEMETRY_STORAGE_KEY,
        JSON.stringify(playerBehaviorHistory.slice(-20))
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [playerBehaviorHistory]);

  const currentPrediction = useMemo(
    () => predictPlayerMove(playerBehaviorHistory),
    [playerBehaviorHistory]
  );

  // PVM & Dynamic 10-Arena Scenario State
  const [battleMode, setBattleMode] = useState<BattleMode>('pvp');
  const [showPvmModal, setShowPvmModal] = useState(false);
  const [pvmOmenMonster, setPvmOmenMonster] = useState<MonsterDefinition>(() =>
    rollMonsterEncounter()
  );
  const [activeMonster, setActiveMonster] = useState<MonsterDefinition | null>(null);
  const [activeArena, setActiveArena] = useState<ArenaBackdropConfig>(DEFAULT_PVP_ARENA);
  const [turnNumber, setTurnNumber] = useState(1);
  const [triggeredScenarioIds, setTriggeredScenarioIds] = useState<string[]>([]);
  const [scenarioTriggerBanner, setScenarioTriggerBanner] =
    useState<ArenaBackdropConfig | null>(null);
  const [monsterDropCard, setMonsterDropCard] = useState<SkillCardData | null>(null);
  const [arenaStatusNote, setArenaStatusNote] = useState<string | null>(null);
  const [skillLevelUpCount, setSkillLevelUpCount] = useState(0);

  // Script & Tactical Status Effects in Arena
  const [opponentBurnDamage, setOpponentBurnDamage] = useState(0);
  const [opponentStunnedTurns, setOpponentStunnedTurns] = useState(0);
  const [inMatchStatBuffs, setInMatchStatBuffs] = useState<Partial<PlayerStats>>({});
  const [activeSummon, setActiveSummon] = useState<{ hp: number; dmg: number } | null>(
    null
  );
  const [studyCounterReason, setStudyCounterReason] = useState<string | null>(null);

  const [opponent, setOpponent] = useState<ArenaFighterState>(INITIAL_OPPONENT);
  const [player, setPlayer] = useState<ArenaFighterState>(INITIAL_PLAYER);
  const [hand, setHand] = useState<SkillCardData[]>(() => STARTER_INVENTORY.slice(0, 2));
  const [playerDeck, setPlayerDeck] = useState<SkillCardData[]>(() =>
    STARTER_INVENTORY.slice(2)
  );
  const [, setPlayerGraveyard] = useState<SkillCardData[]>([]);

  const [turn, setTurn] = useState<TurnPhase>('DRAW_PHASE');
  const [playerAction, setPlayerAction] = useState<CombatAction | null>(null);
  const [opponentAction, setOpponentAction] = useState<CombatAction | null>(null);
  const [opponentLockedIn, setOpponentLockedIn] = useState(false);

  // Dual Skill Slots (Equip Face-Up vs Trap Face-Down) + Stamina + Shield Shatter + Stigmas
  const [playerEquipCard, setPlayerEquipCard] = useState<SkillCardData | null>(null);
  const [playerTrapCard, setPlayerTrapCard] = useState<SkillCardData | null>(null);
  const [opponentEquipCard, setOpponentEquipCard] = useState<SkillCardData | null>(null);
  const [opponentTrapCard, setOpponentTrapCard] = useState<SkillCardData | null>(null);
  const [revealOpponentTrap, setRevealOpponentTrap] = useState(false);

  const [playerStamina, setPlayerStamina] = useState<number>(
    DEFAULT_ENGINE_CONFIG.startingStamina ?? 3
  );
  const [opponentStamina, setOpponentStamina] = useState<number>(
    DEFAULT_ENGINE_CONFIG.startingStamina ?? 3
  );
  const [playerShieldShattered, setPlayerShieldShattered] = useState(false);
  const [opponentShieldShattered, setOpponentShieldShattered] = useState(false);
  const [equipDrainActive, setEquipDrainActive] = useState(false);

  const [opponentStigmas, setOpponentStigmas] = useState<StigmaDefinition[]>([]);
  const [opponentStigmaBadges, setOpponentStigmaBadges] = useState<OpponentStigmaBadge[]>([]);
  const [showPreBattleStigmaWarning, setShowPreBattleStigmaWarning] = useState(false);
  const [activeStigmaEvent, setActiveStigmaEvent] = useState<TriggeredStigmaEvent | null>(null);

  // Draw Phase, Card Deal Activation & Graveyard Flight Animations
  const [isDrawingCard, setIsDrawingCard] = useState(false);
  const [drawingCardPreview, setDrawingCardPreview] = useState<SkillCardData | null>(null);
  const [lastDrawnSkillId, setLastDrawnSkillId] = useState<string | null>(null);
  const [activatingSkillFlight, setActivatingSkillFlight] = useState<{
    skill: SkillCardData;
    flightId: number;
    fromX: number;
    fromY: number;
  } | null>(null);
  const [graveyardFlyingSkill, setGraveyardFlyingSkill] = useState<SkillCardData | null>(null);
  const [graveyardPulse, setGraveyardPulse] = useState(false);

  const [poppedSkillId, setPoppedSkillId] = useState<string | null>(null);
  const [isDraggingSkill, setIsDraggingSkill] = useState(false);
  const [isShaking, setIsShaking] = useState(false);
  const [isClashFlash, setIsClashFlash] = useState(false);

  // Advanced Game-Engine VFX States
  const [isTimeDilation, setIsTimeDilation] = useState(false);
  const [isChromaticAberration, setIsChromaticAberration] = useState(false);
  const [isCritCrimsonFlash, setIsCritCrimsonFlash] = useState(false);
  const [critShockwaveId, setCritShockwaveId] = useState<number | null>(null);
  const [shieldImpactId, setShieldImpactId] = useState<number | null>(null);
  const [isSkillWarpActive, setIsSkillWarpActive] = useState(false);

  const [playerPop, setPlayerPop] = useState<FloatingPop | null>(null);
  const [opponentPop, setOpponentPop] = useState<FloatingPop | null>(null);
  const [matchResult, setMatchResult] = useState<
    'VICTORY' | 'DEFEAT' | 'ESCAPED' | null
  >(null);
  const [battleRewards, setBattleRewards] = useState<BattleResultResponse | null>(null);

  const {
    dropZoneRef: playerDropZoneRef,
    isOver: isHoveringPlayerZone,
    updateHover,
    checkDrop,
    resetHover,
  } = useDropZone(20);

  const arenaPitRef = useRef<HTMLDivElement>(null);
  const opponentCardBoxRef = useRef<HTMLDivElement>(null);
  const playerCardBoxRef = useRef<HTMLDivElement>(null);
  const vfxCanvasRef = useRef<ArenaVfxCanvasHandle>(null);

  const timersRef = useRef<number[]>([]);
  const oppSkillCounterRef = useRef(0);
  const turnStartTimeRef = useRef<number>(Date.now());
  const opponentBurnDamageRef = useRef(0);
  const opponentStunnedTurnsRef = useRef(0);
  const opponentSkillCooldownsRef = useRef<Record<string, number>>({});
  const inMatchStatBuffsRef = useRef<Partial<PlayerStats>>({});
  const playerDeckRef = useRef<SkillCardData[]>(playerDeck);
  const usedCardsInBattleRef = useRef<SkillCardData[]>([]);
  const banishedCursedIdsRef = useRef<Set<string>>(new Set());
  const playerConsumedStigmasRef = useRef<StigmaId[]>([]);
  const opponentConsumedStigmasRef = useRef<StigmaId[]>([]);
  const ackInFlightScenarioRef = useRef<string | null>(null);
  const matchTelemetryRef = useRef({
    guardsUsed: 0,
    blocksLanded: 0,
    attacksUsed: 0,
    critsLanded: 0,
    skillsUsed: 0,
    cursedCardsPlayed: 0,
    trapReversals: 0,
  });

  useEffect(() => {
    playerDeckRef.current = playerDeck;
  }, [playerDeck]);

  useEffect(() => {
    if (screen === 'arena' && turn === 'PLAYER_TURN' && !matchResult) {
      turnStartTimeRef.current = Date.now();
    }
  }, [screen, turn, matchResult, turnNumber]);

  const scheduleTimeout = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  };

  const clearAllTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearAllTimers();
  }, [clearAllTimers]);

  const refreshMarketListings = useCallback(async () => {
    setIsLoadingListings(true);
    try {
      const listings = await getMarketListings();
      setMarketListings((prev) => {
        const playerOwn = prev.filter((l) => l.isPlayerListing);
        return listings.length > 0 ? [...playerOwn, ...listings] : prev;
      });
    } catch (err) {
      if (err instanceof ApiError && err.code === 'SUPABASE_NOT_CONFIGURED') {
        setMarketListings((prev) =>
          prev.length > 0 ? prev : SEED_MARKET_LISTINGS
        );
      }
    } finally {
      setIsLoadingListings(false);
    }
  }, []);

  // Authenticate with Express /api/auth/login on app load
  useEffect(() => {
    let active = true;
    async function bootstrapSession() {
      const urlAdminId = urlAdminContext.adminId;
      const hasKnownAdminUrl = ADMIN_IDENTITY_IDS.has(urlAdminId);
      try {
        const authData = await loginPlayer();
        if (!active) return;
        const normalizedPlayer = normalizePlayerProfile(
          authData?.player,
          DEFAULT_PLAYER_PROFILE
        );
        setPlayerProfile((prev) => normalizePlayerProfile(authData?.player, prev));
        const cards = Array.isArray(authData?.cards) ? authData.cards : [];
        if (cards.length > 0) {
          setInventoryCards([...(initialCharState.unlockedMonsterSkills ?? []), ...cards]);
          const equippedIds = cards
            .filter((card) => card.isInDeck)
            .map((card) => card.id);
          setActiveDeckIds(
            equippedIds.length >= 3
              ? [
                  ...(initialCharState.unlockedMonsterSkills ?? []).map((c) => c.id),
                  ...equippedIds,
                ]
              : [
                  ...(initialCharState.unlockedMonsterSkills ?? []).map((c) => c.id),
                  ...cards.slice(0, 7).map((card) => card.id),
                ]
          );
        }
        let verifiedAdmin =
          Boolean(authData?.isAdmin) ||
          ADMIN_IDENTITY_IDS.has(normalizedPlayer.telegram_id) ||
          ADMIN_IDENTITY_IDS.has(normalizedPlayer.id) ||
          hasKnownAdminUrl;
        if (!verifiedAdmin && urlAdminId) {
          verifiedAdmin = await checkIsAdminApi(urlAdminId, normalizedPlayer.id);
        }
        if (!active) return;
        setIsAdminUser(verifiedAdmin);
        if (verifiedAdmin && urlAdminContext.wantsAdminView) {
          setScreen('admin');
        }
        setBackendNotice(null);
        await refreshMarketListings();
      } catch (err) {
        if (!active) return;
        let verifiedAdmin = hasKnownAdminUrl;
        if (!verifiedAdmin && urlAdminId) {
          verifiedAdmin = await checkIsAdminApi(urlAdminId, DEFAULT_PLAYER_PROFILE.id);
        }
        if (!active) return;
        setIsAdminUser(verifiedAdmin);
        if (verifiedAdmin && urlAdminContext.wantsAdminView) {
          setScreen('admin');
        }
        if (err instanceof ApiError && err.code === 'SUPABASE_NOT_CONFIGURED') {
          setBackendNotice(null);
        } else {
          setBackendNotice(null);
        }
      } finally {
        if (active) setIsAuthenticating(false);
      }
    }
    bootstrapSession();
    return () => {
      active = false;
    };
  }, [initialCharState.unlockedMonsterSkills, urlAdminContext]);

  // Live Polling of Admin Bot Game Config (UI, Engine, Custom Scenarios, Forced Scenario Trigger)
  useEffect(() => {
    let active = true;
    async function pollGameConfig() {
      try {
        const res = await fetch('/api/game-config', { cache: 'no-store' });
        if (!res.ok || !active) return;
        const data = (await res.json()) as Partial<GameConfigPayload>;
        if (!active || !data) return;
        setGameConfig((prev) => ({
          version: typeof data.version === 'number' ? data.version : prev.version,
          ui: { ...DEFAULT_UI_CONFIG, ...(data.ui ?? {}) },
          engine: mergeEngineConfig(data.engine),
          customScenarios: Array.isArray(data.customScenarios)
            ? data.customScenarios
            : prev.customScenarios,
          customCategories: Array.isArray(data.customCategories)
            ? data.customCategories
            : prev.customCategories,
          customSkillCards: Array.isArray(data.customSkillCards)
            ? data.customSkillCards
            : prev.customSkillCards,
          customMonsters: Array.isArray(data.customMonsters)
            ? data.customMonsters
            : prev.customMonsters,
          systemEvents: Array.isArray(data.systemEvents)
            ? data.systemEvents
            : prev.systemEvents,
          systemOverride: data.systemOverride
            ? mergeSystemOverride(data.systemOverride)
            : prev.systemOverride,
          studySettings: data.studySettings ?? prev.studySettings,
          playerTelemetry:
            data.playerTelemetry && typeof data.playerTelemetry === 'object'
              ? data.playerTelemetry
              : prev.playerTelemetry,
          pendingForcedScenarioId:
            typeof data.pendingForcedScenarioId === 'string'
              ? data.pendingForcedScenarioId
              : null,
          forcedMonsterId:
            typeof data.forcedMonsterId === 'string' ? data.forcedMonsterId : null,
          recentBroadcasts: Array.isArray(data.recentBroadcasts)
            ? data.recentBroadcasts
            : prev.recentBroadcasts,
        }));
      } catch {
        // Offline / preview fallback gracefully preserves local defaults
      }
    }
    pollGameConfig();
    const intervalId = window.setInterval(pollGameConfig, 2500);
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, []);

  // Auto-sync Admin-forged Skill Cards into the player's Deck Vault AND P2P Market
  useEffect(() => {
    const allTemplates = gameConfig.customSkillCards;
    if (allTemplates.length === 0) return;

    const grantedTemplates = allTemplates.filter(
      (tpl) => tpl.autoGrantToPlayers !== false
    );
    if (grantedTemplates.length > 0) {
      setInventoryCards((prev) => {
        const existingKeys = new Set(prev.map((c) => c.baseCardId || c.id));
        const missing = grantedTemplates
          .filter((tpl) => !existingKeys.has(tpl.id))
          .map((tpl) => ({
            ...tpl,
            id: tpl.id,
            baseCardId: tpl.id,
          }));
        if (missing.length === 0) return prev;
        return [...missing, ...prev];
      });
    }

    const newlyMarketed = allTemplates.filter(
      (tpl) => !syncedForgeMarketIdsRef.current.has(tpl.id)
    );
    if (newlyMarketed.length > 0) {
      newlyMarketed.forEach((tpl) => syncedForgeMarketIdsRef.current.add(tpl.id));
      setMarketListings((prev) => {
        const existingListingCardIds = new Set(
          prev.map((l) => l.card.baseCardId || l.card.id)
        );
        const toPrepend = newlyMarketed
          .filter((tpl) => !existingListingCardIds.has(tpl.id))
          .map((tpl, idx) => createForgedMarketListing(tpl, idx));
        if (toPrepend.length === 0) return prev;
        return [...toPrepend, ...prev];
      });
    }
  }, [gameConfig.customSkillCards]);

  const handleForgeCardFromAdmin = async (
    input: CardForgeFormInput,
    adminToken: string
  ): Promise<{ ok: boolean; message: string }> => {
    try {
      const res = await forgeCardServerSide(input, adminToken);
      const nextConfig = res?.config;
      if (nextConfig) {
        setGameConfig((prev) => ({
          ...prev,
          ...nextConfig,
          ui: { ...DEFAULT_UI_CONFIG, ...(nextConfig.ui ?? {}) },
          engine: mergeEngineConfig(nextConfig.engine),
        }));
      } else if (res?.card) {
        setGameConfig((prev) => ({
          ...prev,
          customSkillCards: [res.card, ...prev.customSkillCards],
        }));
      }
      return {
        ok: true,
        message: `Server Forged "${res?.card?.name ?? input.name}" and deployed to Deck Builder & Market!`,
      };
    } catch (err) {
      return {
        ok: false,
        message:
          err instanceof Error
            ? err.message
            : 'Unauthorized: Server rejected card forge request.',
      };
    }
  };

  const handleDeleteForgedCardFromAdmin = async (
    cardId: string,
    adminToken: string
  ): Promise<{ ok: boolean; message: string }> => {
    const removeLocalState = () => {
      setInventoryCards((prev) =>
        prev.filter((c) => c.id !== cardId && c.baseCardId !== cardId)
      );
      setActiveDeckIds((prev) => prev.filter((id) => id !== cardId));
      setMarketListings((prev) =>
        prev.filter((l) => l.card.id !== cardId && l.card.baseCardId !== cardId)
      );
    };

    try {
      const res = await deleteForgedCardApi(cardId, adminToken);
      const nextConfig = res?.config;
      if (nextConfig) {
        setGameConfig((prev) => ({
          ...prev,
          ...nextConfig,
          ui: { ...DEFAULT_UI_CONFIG, ...(nextConfig.ui ?? {}) },
          engine: mergeEngineConfig(nextConfig.engine),
        }));
      } else {
        setGameConfig((prev) => ({
          ...prev,
          customSkillCards: prev.customSkillCards.filter((c) => c.id !== cardId),
        }));
      }
      removeLocalState();
      return { ok: true, message: 'Removed forged card from global catalog.' };
    } catch (err) {
      return {
        ok: false,
        message:
          err instanceof Error
            ? err.message
            : 'Unauthorized: Failed to remove forged card.',
      };
    }
  };

  const handleDeploySystemEventFromAdmin = async (
    input: GlobalSystemEventInput,
    adminToken: string
  ): Promise<{ ok: boolean; message: string }> => {
    try {
      const res = await deploySystemEventApi(
        input as unknown as Record<string, unknown>,
        adminToken
      );
      const nextConfig = res?.config;
      if (nextConfig) {
        setGameConfig((prev) => ({
          ...prev,
          ...nextConfig,
          ui: { ...DEFAULT_UI_CONFIG, ...(nextConfig.ui ?? {}) },
          engine: mergeEngineConfig(nextConfig.engine),
        }));
      } else if (res?.event) {
        setGameConfig((prev) => ({
          ...prev,
          systemEvents: [res.event, ...(prev.systemEvents ?? [])],
        }));
      }
      return {
        ok: true,
        message: `System Event "${res?.event?.title ?? input.title}" is now live on every player's Dashboard!`,
      };
    } catch (err) {
      return {
        ok: false,
        message:
          err instanceof Error
            ? err.message
            : 'Unauthorized: Failed to deploy System Event.',
      };
    }
  };

  const handleDeleteSystemEventFromAdmin = async (
    eventId: string,
    adminToken: string
  ): Promise<{ ok: boolean; message: string }> => {
    try {
      const res = await deleteSystemEventApi(eventId, adminToken);
      const nextConfig = res?.config;
      if (nextConfig) {
        setGameConfig((prev) => ({
          ...prev,
          ...nextConfig,
          ui: { ...DEFAULT_UI_CONFIG, ...(nextConfig.ui ?? {}) },
          engine: mergeEngineConfig(nextConfig.engine),
        }));
      } else {
        setGameConfig((prev) => ({
          ...prev,
          systemEvents: (prev.systemEvents ?? []).filter((e) => e.id !== eventId),
        }));
      }
      return { ok: true, message: 'System Event revoked.' };
    } catch (err) {
      return {
        ok: false,
        message:
          err instanceof Error
            ? err.message
            : 'Unauthorized: Failed to revoke System Event.',
      };
    }
  };

  const handleCreateMonsterFromAdmin = async (
    payload: Record<string, unknown>,
    adminToken: string
  ): Promise<{ ok: boolean; message: string }> => {
    try {
      const res = await createCustomMonsterApi(payload, adminToken);
      if (res?.config) {
        setGameConfig((prev) => ({
          ...prev,
          ...res.config,
          ui: { ...DEFAULT_UI_CONFIG, ...(res.config?.ui ?? {}) },
          engine: mergeEngineConfig(res.config?.engine),
          systemOverride: mergeSystemOverride(res.config?.systemOverride),
        }));
      } else if (res?.monster) {
        setGameConfig((prev) => ({
          ...prev,
          customMonsters: [res.monster, ...(prev.customMonsters ?? [])],
        }));
      }
      return {
        ok: true,
        message: `MONSTER ADDED TO THE STAR STREAM: "${res?.monster?.character?.name ?? String(payload.name || 'Custom Monster')}"`,
      };
    } catch (err) {
      return {
        ok: false,
        message:
          err instanceof Error
            ? err.message
            : 'Unauthorized: Failed to unleash custom monster.',
      };
    }
  };

  const handleDeleteMonsterFromAdmin = async (
    monsterId: string,
    adminToken: string
  ): Promise<{ ok: boolean; message: string }> => {
    try {
      const res = await deleteCustomMonsterApi(monsterId, adminToken);
      if (res?.config) {
        setGameConfig((prev) => ({
          ...prev,
          ...res.config,
          ui: { ...DEFAULT_UI_CONFIG, ...(res.config?.ui ?? {}) },
          engine: mergeEngineConfig(res.config?.engine),
        }));
      } else {
        setGameConfig((prev) => ({
          ...prev,
          customMonsters: (prev.customMonsters ?? []).filter((m) => m.id !== monsterId),
        }));
      }
      return { ok: true, message: 'Removed monster from Star Stream roster.' };
    } catch (err) {
      return {
        ok: false,
        message:
          err instanceof Error ? err.message : 'Unauthorized: Failed to delete monster.',
      };
    }
  };

  const handleApplySystemOverrideFromAdmin = async (
    override: SystemOverrideConfig,
    adminToken: string
  ): Promise<{ ok: boolean; message: string }> => {
    try {
      const res = await applySystemOverrideApi(override, adminToken);
      if (res?.config) {
        setGameConfig((prev) => ({
          ...prev,
          ...res.config,
          ui: { ...DEFAULT_UI_CONFIG, ...(res.config?.ui ?? {}) },
          engine: mergeEngineConfig(res.config?.engine),
          systemOverride: mergeSystemOverride(res.config?.systemOverride ?? override),
        }));
      } else {
        setGameConfig((prev) => ({
          ...prev,
          systemOverride: mergeSystemOverride(res?.systemOverride ?? override),
          engine: {
            ...prev.engine,
            coinRewardMultiplier: override.coinMultiplier,
            xpRewardMultiplier: override.xpMultiplier,
            marketFeeRate: override.taxRatePct / 100,
          },
        }));
      }
      return {
        ok: true,
        message: '[SYSTEM OVERRIDE DEPLOYED] The Star Stream rules have been altered.',
      };
    } catch (err) {
      return {
        ok: false,
        message:
          err instanceof Error
            ? err.message
            : 'Unauthorized: Failed to deploy System Override.',
      };
    }
  };

  const handleUpdateStudySettingsFromAdmin = async (
    settings: StudyConfig,
    adminToken: string
  ): Promise<{ ok: boolean; message: string }> => {
    try {
      const res = await updateStudyConfigApi(settings, adminToken);
      if (res?.config) {
        setGameConfig((prev) => ({
          ...prev,
          ...res.config,
          ui: { ...DEFAULT_UI_CONFIG, ...(res.config?.ui ?? {}) },
          engine: mergeEngineConfig(res.config?.engine),
          studySettings: res.config?.studySettings ?? settings,
        }));
      } else {
        setGameConfig((prev) => ({
          ...prev,
          studySettings: res?.studySettings ?? settings,
        }));
      }
      return {
        ok: true,
        message: settings.applyAiPredictionsToEnemy
          ? 'Enemy AI now actively counters Study behavioral predictions.'
          : 'Enemy AI returned to standard behavior.',
      };
    } catch (err) {
      return {
        ok: false,
        message:
          err instanceof Error
            ? err.message
            : 'Unauthorized: Failed to update Study AI setting.',
      };
    }
  };

  // Apply Admin Force-Triggered Scenario Mid-Battle Automatically
  useEffect(() => {
    const forcedId = gameConfig.pendingForcedScenarioId;
    if (
      screen !== 'arena' ||
      matchResult ||
      !forcedId ||
      ackInFlightScenarioRef.current === forcedId
    ) {
      return;
    }

    const pool = [...HIDDEN_SCENARIO_ARENAS, ...gameConfig.customScenarios];
    const targetScenario = pool.find((s) => s.id === forcedId);
    if (!targetScenario) return;

    ackInFlightScenarioRef.current = forcedId;
    setActiveArena(targetScenario);
    setTriggeredScenarioIds((prev) =>
      prev.includes(targetScenario.id) ? prev : [...prev, targetScenario.id]
    );
    setScenarioTriggerBanner(targetScenario);
    setIsClashFlash(true);
    scheduleTimeout(() => setIsClashFlash(false), 320);
    scheduleTimeout(() => setScenarioTriggerBanner(null), 3200);

    fetch('/api/game-config/ack-scenario', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ scenarioId: forcedId }),
    })
      .catch(() => {})
      .finally(() => {
        setGameConfig((prev) => ({ ...prev, pendingForcedScenarioId: null }));
        ackInFlightScenarioRef.current = null;
      });
  }, [
    screen,
    matchResult,
    gameConfig.pendingForcedScenarioId,
    gameConfig.customScenarios,
  ]);

  useEffect(() => {
    try {
      const payload: PersistedCharacterState = {
        statSystemVersion: 3,
        ownedCharacterIds,
        customCharacters,
        activeCharacterId,
        progressByCharacter,
        coins: playerProfile.coins,
        xp: playerProfile.xp,
        level: playerProfile.level,
        wins: playerProfile.wins,
        losses: playerProfile.losses,
        pvmVictories,
        unlockedMonsterSkills,
        inventoryCards,
        activeDeckIds,
        marketListings,
        recentGifts,
        skillProgressById,
        alignment,
        weeklyBiography,
        dailyScenarios,
        storyState,
        storyCampaign,
        stigmaState,
      };
      window.localStorage.setItem(CHARACTER_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota or private-mode failures gracefully
    }
  }, [
    ownedCharacterIds,
    customCharacters,
    activeCharacterId,
    progressByCharacter,
    playerProfile.coins,
    playerProfile.xp,
    playerProfile.level,
    playerProfile.wins,
    playerProfile.losses,
    pvmVictories,
    unlockedMonsterSkills,
    inventoryCards,
    activeDeckIds,
    marketListings,
    recentGifts,
    skillProgressById,
    alignment,
    weeklyBiography,
    dailyScenarios,
    storyState,
    storyCampaign,
    stigmaState,
  ]);

  const handleRefreshBiography = () => {
    setWeeklyBiography(
      generateWeeklyBiography({
        alignment,
        wins: playerProfile.wins,
        losses: playerProfile.losses,
        pvmVictories,
        dailyCompleted: dailyScenarios.completedTotal,
      })
    );
  };

  const handleClaimDailyScenario = (taskId: string) => {
    const res = claimDailyScenarioReward(dailyScenarios, taskId);
    if (!res.ok) return;
    setDailyScenarios(res.nextState);
    setPlayerProfile((prev) => ({
      ...prev,
      coins: prev.coins + res.rewardCoins,
      xp: prev.xp + res.rewardXp,
    }));
    setProgressByCharacter((prev) => {
      const current = prev[activeCharacterId] ?? createInitialCharacterProgress(1);
      const gained = applyCharacterXpGain(current, res.rewardXp, gameConfig.engine);
      return {
        ...prev,
        [activeCharacterId]: gained.nextProgress,
      };
    });
  };

  const handleForgeGiantStory = (giantStoryId: string) => {
    const res = forgeGiantStory(storyStateRef.current, giantStoryId);
    if (!res.ok) {
      return { ok: false, message: res.error };
    }
    storyStateRef.current = res.nextState;
    setStoryState(res.nextState);

    const stigmaAwaken = recordStoryAwakeningStigmaFeat(stigmaStateRef.current);
    stigmaStateRef.current = stigmaAwaken.nextState;
    setStigmaState(stigmaAwaken.nextState);

    if (res.unlockedSkillCard) {
      const unlockedCard = res.unlockedSkillCard;
      setInventoryCards((prev) => {
        const exists = prev.some(
          (c) => c.id === unlockedCard.id || c.name === unlockedCard.name
        );
        return exists ? prev : [unlockedCard, ...prev];
      });
      setActiveDeckIds((prev) =>
        prev.includes(unlockedCard.id) ? prev : [...prev, unlockedCard.id]
      );
    }

    setEarnedStoryGrant((prev) =>
      prev && prev.grant.giantStoryId === giantStoryId
        ? { ...prev, readyToUnlock: false, forgedStoryTitle: res.story.title }
        : prev
    );

    const stigmaMsg =
      stigmaAwaken.newlyUnlocked.length > 0
        ? ` · Unlocked Stigma: ${stigmaAwaken.newlyUnlocked.map((s) => s.name).join(', ')}!`
        : '';

    return {
      ok: true,
      message: `Awakened "${res.story.title}" — ${res.story.rewardSummary}${stigmaMsg}`,
    };
  };

  const handleSelectStoryChapter = useCallback((chapterId: string) => {
    setStoryCampaign((prev) => {
      if (!prev.unlockedChapterIds.includes(chapterId)) return prev;
      return {
        ...prev,
        activeChapterId: chapterId,
      };
    });
  }, []);

  const handleStepStoryScene = useCallback(
    (chapterId: string, direction: 'next' | 'prev') => {
      setStoryCampaign((prev) => advanceStoryScene(prev, chapterId, direction));
    },
    []
  );

  const handleSelectStoryChoice = useCallback(
    (
      chapterId: string,
      sceneId: string,
      choiceId: string
    ): { ok: boolean; message: string } => {
      const res = applyStoryChoiceSelection({
        state: storyCampaignRef.current,
        chapterId,
        sceneId,
        choiceId,
        playerCoins: playerProfileRef.current.coins,
      });
      if (!res.ok) {
        return { ok: false, message: res.error };
      }
      if (res.alreadyChosen) {
        return { ok: true, message: 'Decision already inscribed in your Reading Record.' };
      }
      storyCampaignRef.current = res.nextState;
      setStoryCampaign(res.nextState);
      if (res.coinDelta !== 0) {
        setPlayerProfile((prev) => ({
          ...prev,
          coins: Math.max(0, prev.coins + res.coinDelta),
        }));
      }
      if (res.choice.alignmentShift) {
        const shiftAmt = res.choice.alignmentAmount ?? 1;
        setAlignment((prev) => {
          const nextKills =
            prev.kills + (res.choice.alignmentShift === 'kill' ? shiftAmt : 0);
          const nextMercies =
            prev.mercies + (res.choice.alignmentShift === 'mercy' ? shiftAmt : 0);
          return {
            ...prev,
            kills: nextKills,
            mercies: nextMercies,
            title: deriveAlignmentTitle(nextKills, nextMercies),
          };
        });
      }
      if (res.choice.grantStigmaId) {
        const grantedId = res.choice.grantStigmaId as StigmaId;
        const prevStigma = stigmaStateRef.current;
        if (!prevStigma.unlockedStigmaIds.includes(grantedId)) {
          const nextStigma: StigmaState = {
            ...prevStigma,
            unlockedStigmaIds: [...prevStigma.unlockedStigmaIds, grantedId],
          };
          stigmaStateRef.current = nextStigma;
          setStigmaState(nextStigma);
        }
      }
      return {
        ok: true,
        message: res.choice.constellationReaction,
      };
    },
    []
  );

  const handleToggleStoryFont = useCallback(() => {
    setStoryCampaign((prev) => ({
      ...prev,
      fontScale: prev.fontScale === 'large' ? 'standard' : 'large',
    }));
  }, []);

  const handlePurchaseCharacter = (characterId: string) => {
    const result = purchaseCatalogCharacter({
      coins: playerProfile.coins,
      ownedIds: ownedCharacterIds,
      characterId,
      catalog: CHARACTER_CATALOG,
    });

    if (!result.ok) {
      return { ok: false, message: result.error };
    }

    setPlayerProfile((prev) => ({
      ...prev,
      coins: result.nextCoins,
    }));
    setOwnedCharacterIds(result.nextOwnedIds);
    setProgressByCharacter((prev) => ({
      ...prev,
      [result.character.id]:
        prev[result.character.id] ?? createInitialCharacterProgress(1),
    }));
    setActiveCharacterId(result.character.id);
    return {
      ok: true,
      message: `Purchased and equipped ${result.character.name} (Lv. 1) for 10 coins!`,
    };
  };

  const handleEquipCharacter = useCallback((characterId: string) => {
    setActiveCharacterId(characterId);
  }, []);

  const handleCreateCustomCharacter = (input: CustomCharacterInput) => {
    const result = createCustomCharacterCard({
      input,
      coins: playerProfile.coins,
      level: 1,
      engineConfig: gameConfig.engine,
    });

    if (!result.ok) {
      return { ok: false, message: result.error };
    }

    setPlayerProfile((prev) => ({
      ...prev,
      coins: result.nextCoins,
    }));
    setCustomCharacters((prev) => [result.character, ...prev]);
    setProgressByCharacter((prev) => ({
      ...prev,
      [result.character.id]: {
        ...createInitialCharacterProgress(1),
        unspentStatPoints: result.unspentCustomPoints,
      },
    }));
    setActiveCharacterId(result.character.id);
    return {
      ok: true,
      message: `Created & equipped custom card "${result.character.name}" (Lv. 1) for 10 coins!`,
    };
  };

  const handleUpgradeCharacterStat = useCallback(
    (characterId: string, statKey: keyof PlayerStats) => {
      setProgressByCharacter((prev) => {
        const current = prev[characterId] ?? createInitialCharacterProgress(1);
        const upgraded = allocateCharacterStatPoint({
          progress: current,
          statKey,
          amount: 1,
        });
        if (!upgraded.ok) return prev;
        return {
          ...prev,
          [characterId]: upgraded.nextProgress,
        };
      });
    },
    []
  );

  const handleToggleDeckCard = async (cardId: string) => {
    const targetCard = resolvedInventoryCards.find((c) => c.id === cardId);
    if (!targetCard) return;

    const check = canToggleDeckCard({
      card: targetCard,
      inventoryCards: resolvedInventoryCards,
      activeDeckIds,
    });
    if (!check.ok) return;

    const nextInDeck = check.nextAction === 'add';
    setActiveDeckIds((prev) =>
      nextInDeck ? [...prev, cardId] : prev.filter((id) => id !== cardId)
    );

    if (hasSessionToken()) {
      try {
        await toggleDeckCardApi(cardId, nextInDeck);
      } catch (err) {
        console.error('Failed to sync deck card toggle:', err);
      }
    }
  };

  const handleUpgradeSkillCard = (
    cardId: string,
    mode: 'coins' | 'fuse'
  ): { ok: boolean; message: string } => {
    const targetCard = resolvedInventoryCards.find((c) => c.id === cardId);
    if (!targetCard) {
      return { ok: false, message: 'Skill card not found in Vault.' };
    }

    const res = fuseOrUpgradeSkillCard({
      card: targetCard,
      inventoryCards: resolvedInventoryCards,
      activeDeckIds,
      progressMap: skillProgressById,
      coins: playerProfile.coins,
      mode,
    });

    if (!res.ok) {
      return { ok: false, message: res.error };
    }

    setSkillProgressById(res.nextProgressMap);
    if (res.nextInventoryCards.length !== inventoryCards.length) {
      const keptIds = new Set(res.nextInventoryCards.map((c) => c.id));
      setInventoryCards((prev) => prev.filter((c) => keptIds.has(c.id)));
    }
    if (res.nextActiveDeckIds.length !== activeDeckIds.length) {
      setActiveDeckIds(res.nextActiveDeckIds);
    }
    if (res.nextCoins !== playerProfile.coins) {
      setPlayerProfile((prev) => ({
        ...prev,
        coins: res.nextCoins,
      }));
    }

    return { ok: true, message: res.message };
  };

  const handleOpenPack = async (): Promise<SkillCardData[]> => {
    setDailyScenarios((prev) => incrementDailyScenarioProgress(prev, 'pack_opens', 1));
    if (hasSessionToken()) {
      try {
        const serverCards = await openPackApi();
        setInventoryCards((prev) => [...serverCards, ...prev]);
        return serverCards;
      } catch (err) {
        console.error('Server pack open failed, using local fallback:', err);
      }
    }
    const pulled = pullPackCards(3, gameConfig.customSkillCards);
    setInventoryCards((prev) => [...pulled, ...prev]);
    return pulled;
  };

  const handleBuyListing = async (listingId: string) => {
    const targetListing = marketListings.find((l) => l.id === listingId);
    if (!targetListing) return;

    if (hasSessionToken() && !listingId.startsWith('mkt-')) {
      setBuyingListingId(listingId);
      setMarketNotice(null);
      try {
        const result = await buyMarketListing(listingId);
        if (result?.player) {
          setPlayerProfile((prev) => normalizePlayerProfile(result.player, prev));
        }
        if (result?.card) {
          setInventoryCards((prev) => [result.card!, ...prev]);
        }
        setMarketListings((prev) => prev.filter((item) => item.id !== listingId));
        setMarketNotice(
          `Purchased card for ${result.purchase.price.toLocaleString()} coins (${result.purchase.taxDeducted} Dokkaebi Fee).`
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Purchase failed';
        setMarketNotice(msg);
      } finally {
        setBuyingListingId(null);
      }
      return;
    }

    const res = buyListingDirect({
      listing: targetListing,
      buyerCoins: playerProfile.coins,
    });
    if (!res.ok) {
      setMarketNotice(res.error);
      return;
    }
    setPlayerProfile((prev) => ({ ...prev, coins: res.nextBuyerCoins }));
    setInventoryCards((prev) => [res.acquiredCard, ...prev]);
    setMarketListings((prev) => prev.filter((l) => l.id !== listingId));
    setMarketNotice(
      `Bought ${res.acquiredCard.name} for ${targetListing.price} coins (${targetListing.seller} received ${res.sellerPayout} coins after ${res.feeAmount} fee).`
    );
  };

  const handleNegotiateListing = (listingId: string, offerPrice: number) => {
    const targetListing = marketListings.find((l) => l.id === listingId);
    if (!targetListing) return;

    const res = submitBuyerNegotiation({
      listing: targetListing,
      buyerId: playerProfile.id,
      buyerName: playerProfile.username,
      offerPrice,
      buyerCoins: playerProfile.coins,
    });

    if (!res.ok) {
      setMarketNotice(res.error);
      return;
    }

    if (res.accepted && res.acquiredCard) {
      setPlayerProfile((prev) => ({ ...prev, coins: res.nextBuyerCoins }));
      setInventoryCards((prev) => [res.acquiredCard!, ...prev]);
      setMarketListings((prev) => prev.filter((l) => l.id !== listingId));
    }
    setMarketNotice(res.message);
  };

  const handleSellCardToMarket = (cardId: string, askingPrice: number) => {
    const res = listSkillCardForSale({
      cardId,
      askingPrice,
      sellerId: playerProfile.id,
      sellerName: playerProfile.username,
      inventoryCards,
      activeDeckIds,
    });

    if (!res.ok) {
      return { ok: false, message: res.error };
    }

    const incomingOffer = generateIncomingBuyerOffer(res.listing);
    const listingWithOffer: MarketListing = {
      ...res.listing,
      offers: [incomingOffer],
    };

    setInventoryCards(res.nextInventory);
    setActiveDeckIds(res.nextActiveDeckIds);
    setMarketListings((prev) => [listingWithOffer, ...prev]);
    setMarketNotice(
      `Listed ${res.listing.card.name} for ${res.listing.price} coins. ${incomingOffer.buyerName} sent an offer of ${incomingOffer.offerPrice} coins!`
    );
    return {
      ok: true,
      message: `${res.listing.card.name} listed on P2P Market for ${res.listing.price} coins!`,
    };
  };

  const handleAcceptIncomingOffer = (listingId: string, offerId: string) => {
    const targetListing = marketListings.find((l) => l.id === listingId);
    if (!targetListing) return;

    const res = acceptPlayerListingOffer({
      listing: targetListing,
      offerId,
      sellerCoins: playerProfile.coins,
    });
    if (!res.ok) {
      setMarketNotice(res.error);
      return;
    }

    setPlayerProfile((prev) => ({ ...prev, coins: res.nextSellerCoins }));
    setMarketListings((prev) => prev.filter((l) => l.id !== listingId));
    setMarketNotice(
      `Accepted ${res.acceptedOffer.buyerName}'s offer of ${res.acceptedOffer.offerPrice} coins! Debited buyer, credited +${res.sellerPayout} coins (-${res.feeAmount} market fee).`
    );
  };

  const handleDeclineIncomingOffer = useCallback((listingId: string, offerId: string) => {
    setMarketListings((prev) =>
      prev.map((l) =>
        l.id === listingId
          ? {
              ...l,
              offers: (l.offers ?? []).map((o) =>
                o.id === offerId ? { ...o, status: 'declined' } : o
              ),
            }
          : l
      )
    );
    setMarketNotice('Declined buyer offer.');
  }, []);

  const handleCancelPlayerListing = useCallback((listingId: string) => {
    setMarketListings((prev) => {
      const target = prev.find((l) => l.id === listingId && l.isPlayerListing);
      if (!target) return prev;
      setInventoryCards((cards) => [target.card, ...cards]);
      setMarketNotice(`Returned ${target.card.name} from Market to your Vault.`);
      return prev.filter((l) => l.id !== listingId);
    });
  }, []);

  const handleGiftCardToAlly = (cardId: string, recipientName: string) => {
    const res = giftSkillCardToAlly({
      cardId,
      recipientName,
      inventoryCards,
      activeDeckIds,
    });
    if (!res.ok) {
      return { ok: false, message: res.error };
    }
    setInventoryCards(res.nextInventory);
    setActiveDeckIds(res.nextActiveDeckIds);
    setRecentGifts((prev) => [res.giftRecord, ...prev].slice(0, 10));
    return {
      ok: true,
      message: `Gifted ${res.giftedCard.name} to ${res.giftRecord.recipientName}!`,
    };
  };

  useEffect(() => {
    document.body.dataset.state = screen;
  }, [screen]);

  // Auto-Draw Phase at the start of the player's turn (honors System Override Rigged RNG)
  useEffect(() => {
    if (screen !== 'arena' || turn !== 'DRAW_PHASE' || matchResult) return;

    const startTimer = window.setTimeout(() => {
      const currentDeck = playerDeckRef.current;
      const override = mergeSystemOverride(gameConfigRef.current.systemOverride);
      const forcedName =
        override.riggedRngEnabled && override.forcedNextCardName
          ? override.forcedNextCardName.trim().toLowerCase()
          : '';

      if (currentDeck.length === 0 && !forcedName) {
        setTurn('PLAYER_TURN');
        return;
      }

      let drawnCard: SkillCardData | undefined;
      let restDeck = currentDeck;

      if (forcedName) {
        const deckIdx = currentDeck.findIndex(
          (c) => c.name.toLowerCase() === forcedName
        );
        if (deckIdx >= 0) {
          drawnCard = currentDeck[deckIdx];
          restDeck = [
            ...currentDeck.slice(0, deckIdx),
            ...currentDeck.slice(deckIdx + 1),
          ];
        } else {
          const catalogCard =
            resolvedInventoryCards.find((c) => c.name.toLowerCase() === forcedName) ??
            gameConfigRef.current.customSkillCards.find(
              (c) => c.name.toLowerCase() === forcedName
            );
          if (catalogCard) {
            drawnCard = catalogCard;
          }
        }
      }

      if (!drawnCard) {
        if (currentDeck.length === 0) {
          setTurn('PLAYER_TURN');
          return;
        }
        [drawnCard, ...restDeck] = currentDeck;
      }

      const baseKey = getSkillProgressKey(drawnCard!);
      const drawnInstanceId = `${baseKey}-match-${Date.now()}`;
      const materializedCard: SkillCardData = {
        ...drawnCard!,
        baseCardId: baseKey,
        id: drawnInstanceId,
      };

      playerDeckRef.current = restDeck;
      setPlayerDeck(restDeck);
      setPlayer((prev) => ({
        ...prev,
        deckCount: restDeck.length,
      }));
      setDrawingCardPreview(materializedCard);
      setIsDrawingCard(true);

      const landTimer = window.setTimeout(() => {
        setIsDrawingCard(false);
        setDrawingCardPreview(null);
        setHand((prev) => [...prev, materializedCard]);
        setLastDrawnSkillId(drawnInstanceId);
        scheduleTimeout(() => {
          setLastDrawnSkillId((prev) => (prev === drawnInstanceId ? null : prev));
        }, 1150);
        setTurn('PLAYER_TURN');
      }, 520);

      timersRef.current.push(landTimer);
    }, 260);

    return () => {
      window.clearTimeout(startTimer);
    };
  }, [screen, turn, matchResult, resolvedInventoryCards]);

  const getArenaRelativeCenter = (
    targetEl: HTMLElement | null,
    fallbackX: number,
    fallbackY: number
  ) => {
    const arenaEl = arenaPitRef.current;
    if (!arenaEl || !targetEl) return { x: fallbackX, y: fallbackY };
    const arenaRect = arenaEl.getBoundingClientRect();
    const targetRect = targetEl.getBoundingClientRect();
    const scaleX = arenaEl.offsetWidth > 0 ? arenaRect.width / arenaEl.offsetWidth : 1;
    const scaleY = arenaEl.offsetHeight > 0 ? arenaRect.height / arenaEl.offsetHeight : 1;
    return {
      x: (targetRect.left + targetRect.width / 2 - arenaRect.left) / scaleX,
      y: (targetRect.top + targetRect.height / 2 - arenaRect.top) / scaleY,
    };
  };

  const triggerSkillActivationWarp = () => {
    setIsSkillWarpActive(true);
    scheduleTimeout(() => setIsSkillWarpActive(false), 500);
  };

  const equipSkillCard = (skill: SkillCardData, sourcePoint?: { x: number; y: number }) => {
    if (turn !== 'PLAYER_TURN' || matchResult) return;
    const role = getSkillSlotRole(skill);
    const existingInSlot = role === 'equip' ? playerEquipCard : playerTrapCard;
    const refundCost = existingInSlot ? Math.max(0, existingInSlot.cost || 0) : 0;
    const neededCost = Math.max(0, skill.cost || 0);
    const maxStam = gameConfigRef.current.engine.maxStamina ?? 5;

    if (playerStamina + refundCost < neededCost) {
      setArenaStatusNote(`Not enough Stamina (${neededCost} needed for ${skill.name}).`);
      scheduleTimeout(() => setArenaStatusNote(null), 2000);
      return;
    }

    // Compute hand-to-Skill-Zone offset so Card Deal flight originates from hand/drop point
    const handIdx = hand.findIndex((item) => item.id === skill.id);
    const handCenterOffset =
      handIdx >= 0 && hand.length > 1
        ? (handIdx - (hand.length - 1) / 2) * 56
        : 0;
    let fromX = handCenterOffset;
    let fromY = 225;
    if (sourcePoint && playerDropZoneRef.current) {
      const slotRect = playerDropZoneRef.current.getBoundingClientRect();
      fromX = Math.max(-180, Math.min(180, sourcePoint.x - (slotRect.left + slotRect.width / 2)));
      fromY = Math.max(40, Math.min(280, sourcePoint.y - (slotRect.top + slotRect.height / 2)));
    }

    const flightId = Date.now() + Math.floor(Math.random() * 1000);
    setActivatingSkillFlight({ skill, flightId, fromX, fromY });
    scheduleTimeout(() => {
      setActivatingSkillFlight((prev) => (prev?.flightId === flightId ? null : prev));
    }, 640);

    const nextStamina = Math.min(maxStam, playerStamina + refundCost - neededCost);
    setPlayerStamina(nextStamina);
    setHand((prev) => {
      const filtered = prev.filter((item) => item.id !== skill.id);
      return existingInSlot ? [...filtered, existingInSlot] : filtered;
    });
    if (role === 'trap') {
      setPlayerTrapCard(skill);
    } else {
      setPlayerEquipCard(skill);
    }
    setPoppedSkillId(null);
    triggerSkillActivationWarp();
  };

  const handleUnequipSlot = (role: SkillSlotRole) => {
    if (turn !== 'PLAYER_TURN' || matchResult) return;
    const returningSkill = role === 'trap' ? playerTrapCard : playerEquipCard;
    if (!returningSkill) return;

    const maxStam = gameConfigRef.current.engine.maxStamina ?? 5;
    const refundCost = Math.max(0, returningSkill.cost || 0);
    setPlayerStamina((prev) => Math.min(maxStam, prev + refundCost));

    if (role === 'trap') {
      setPlayerTrapCard(null);
    } else {
      setPlayerEquipCard(null);
    }
    setHand((prev) => [...prev, returningSkill]);
    setPoppedSkillId(null);
  };

  const handleSkillDrop = (skill: SkillCardData, point: { x: number; y: number }) => {
    setIsDraggingSkill(false);
    const hit = checkDrop(point);

    if (hit && turn === 'PLAYER_TURN' && !matchResult) {
      equipSkillCard(skill, point);
    }
  };

  const handleLockIn = (overrideAction?: CombatAction) => {
    const activeChoice = overrideAction ?? playerAction;
    if (turn !== 'PLAYER_TURN' || !activeChoice || matchResult) return;
    if (overrideAction) {
      setPlayerAction(overrideAction);
    }

    const roundEquipCard = playerEquipCard;
    const roundTrapCard = playerTrapCard;
    const roundPrimarySkill = roundEquipCard ?? roundTrapCard;
    const currentOppWil = opponent.character.currentWil;
    const currentPlayerWil = player.character.currentWil;
    let resolvedOppWil = currentOppWil;
    let resolvedPlayerWil = currentPlayerWil;
    let didFleeBattle = false;
    let turnNextPlayerStam = playerStamina;
    let turnNextOppStam = opponentStamina;

    // Record live Study behavioral telemetry on action lock-in
    const reactionTimeMs = Math.max(
      200,
      Math.round(Date.now() - turnStartTimeRef.current)
    );
    const playerHpSnapshot = Math.max(
      0,
      Math.round((currentPlayerWil / Math.max(1, player.character.maxWil)) * 100)
    );
    const oppHpSnapshot = Math.max(
      0,
      Math.round((currentOppWil / Math.max(1, opponent.character.maxWil)) * 100)
    );
    const newTelemetryTurn: PlayerTelemetryTurn = {
      turnNumber,
      action: activeChoice,
      playedCard: Boolean(roundPrimarySkill),
      cardName: roundPrimarySkill?.name,
      reactionTime: reactionTimeMs,
      playerHpPct: playerHpSnapshot,
      opponentHpPct: oppHpSnapshot,
      timestamp: new Date().toISOString(),
    };
    const nextHistory = [...playerBehaviorHistoryRef.current, newTelemetryTurn].slice(
      -20
    );
    playerBehaviorHistoryRef.current = nextHistory;
    setPlayerBehaviorHistory(nextHistory);
    const livePrediction = predictPlayerMove(nextHistory);
    void submitStudyTelemetryApi({
      playerId: playerProfile.id,
      playerName: playerProfile.username,
      turnNumber,
      action: activeChoice,
      playedCardName: roundPrimarySkill?.name ?? null,
      reactionTimeMs,
      hpPct: playerHpSnapshot,
    });

    // PHASE 2: OPPONENT_THINKING
    setTurn('OPPONENT_THINKING');
    setOpponentLockedIn(false);

    // After 1.5s thinking delay, AI picks action & plays Equip/Trap cards
    scheduleTimeout(() => {
      const liveOverride = mergeSystemOverride(gameConfigRef.current.systemOverride);
      const applyAiPredictions = Boolean(
        gameConfigRef.current.studySettings?.applyAiPredictionsToEnemy
      );

      const nextCooldowns: Record<string, number> = {};
      for (const [k, v] of Object.entries(opponentSkillCooldownsRef.current)) {
        if (v > 1) nextCooldowns[k] = v - 1;
      }
      opponentSkillCooldownsRef.current = nextCooldowns;

      const isOppStunned = opponentStunnedTurnsRef.current > 0;
      if (isOppStunned) {
        opponentStunnedTurnsRef.current = Math.max(
          0,
          opponentStunnedTurnsRef.current - 1
        );
        setOpponentStunnedTurns(opponentStunnedTurnsRef.current);
      }

      oppSkillCounterRef.current += 1;
      let aiChoice: 'ATTACK' | 'GUARD' = 'GUARD';
      let roundOppEquip: SkillCardData | null = null;
      let roundOppTrap: SkillCardData | null = null;
      let aiDecisionNote: string | null = null;

      if (isOppStunned) {
        aiDecisionNote = '⚡ Opponent Stunned — Turn Skipped';
      } else {
        const combatPlan = chooseOpponentCombatPlan({
          monster: battleMode === 'pvm' ? activeMonster : null,
          opponentHpPct: oppHpSnapshot,
          playerHpPct: playerHpSnapshot,
          turnNumber,
          systemOverride: liveOverride,
          applyAiPredictionsToEnemy: applyAiPredictions,
          prediction: livePrediction,
          cooldowns: opponentSkillCooldownsRef.current,
          counter: oppSkillCounterRef.current,
        });
        aiChoice = combatPlan.action;
        roundOppEquip = combatPlan.equipCard;
        roundOppTrap = combatPlan.trapCard;
        if (applyAiPredictions) {
          aiDecisionNote = combatPlan.reason;
        }
        if (battleMode === 'pvp' && !roundOppEquip && !roundOppTrap) {
          const skillRoll = Math.random() * 100;
          if (skillRoll <= liveOverride.monsterSkillUsageRate && opponentStamina > 0) {
            const affordablePool = OPPONENT_SKILL_POOL.filter(
              (s) => (s.cost || 1) <= opponentStamina
            );
            const pool = affordablePool.length > 0 ? affordablePool : OPPONENT_SKILL_POOL;
            const oppTemplate = pool[Math.floor(Math.random() * pool.length)];
            const chosenOpp: SkillCardData = {
              ...oppTemplate,
              id: `opp-skill-${Date.now()}-${oppSkillCounterRef.current}`,
            };
            if (getSkillSlotRole(chosenOpp) === 'trap') {
              roundOppTrap = chosenOpp;
            } else {
              roundOppEquip = chosenOpp;
            }
          }
        }
        const usedOppCard = roundOppEquip ?? roundOppTrap;
        if (usedOppCard?.cooldown && usedOppCard.cooldown > 0) {
          opponentSkillCooldownsRef.current[usedOppCard.name] = usedOppCard.cooldown;
        }
      }

      const oppCost =
        (roundOppEquip?.cost ?? 0) + (roundOppTrap?.cost ?? 0);
      const stamAfterOppSpend = Math.max(0, opponentStamina - oppCost);
      setOpponentStamina(stamAfterOppSpend);

      setStudyCounterReason(aiDecisionNote);
      setOpponentAction(aiChoice);
      setOpponentEquipCard(roundOppEquip);
      setOpponentTrapCard(roundOppTrap);
      setRevealOpponentTrap(false);
      if (roundOppEquip || roundOppTrap) {
        setOpponent((prev) => ({
          ...prev,
          handCount: Math.max(0, prev.handCount - 1),
        }));
      }
      setOpponentLockedIn(true);

      // Brief beat showing 'OPPONENT LOCKED IN' + glowing red border before clash begins
      scheduleTimeout(() => {
        setOpponentLockedIn(false);

        // PHASE 3: RESOLVING with camera zoom & 0.3s Time Dilation hang
        setTurn('RESOLVING');
        setIsTimeDilation(true);
        if (roundEquipCard) {
          setEquipDrainActive(true);
        }

        scheduleTimeout(() => {
          setIsTimeDilation(false);
        }, 300);

        // Impact beat right as Time Dilation releases into full-speed slam
        scheduleTimeout(() => {
          setEquipDrainActive(false);
          setIsChromaticAberration(true);
          scheduleTimeout(() => setIsChromaticAberration(false), 200);

          setIsShaking(true);
          setIsClashFlash(true);
          scheduleTimeout(() => setIsShaking(false), 380);
          scheduleTimeout(() => setIsClashFlash(false), 260);

          const liveEngine = gameConfigRef.current.engine;
          const buffs = inMatchStatBuffsRef.current;
          const effectivePlayerStats: PlayerStats = {
            pwr: player.character.stats.pwr + (buffs.pwr ?? 0),
            shd: player.character.stats.shd + (buffs.shd ?? 0),
            gui: player.character.stats.gui + (buffs.gui ?? 0),
            wil: player.character.stats.wil + (buffs.wil ?? 0),
          };

          const turnResult = resolveCombatTurn({
            playerAction: activeChoice,
            opponentAction: aiChoice,
            playerStats: effectivePlayerStats,
            opponentStats: opponent.character.stats,
            playerEquipCard: roundEquipCard,
            playerTrapCard: roundTrapCard,
            opponentEquipCard: roundOppEquip,
            opponentTrapCard: roundOppTrap,
            playerCurrentWil: currentPlayerWil,
            playerMaxWil: player.character.maxWil,
            opponentCurrentWil: currentOppWil,
            opponentMaxWil: opponent.character.maxWil,
            playerStamina,
            opponentStamina: stamAfterOppSpend,
            playerEquippedStigmas: getEquippedStigmas(
              stigmaStateRef.current.equippedStigmaIds
            ),
            opponentEquippedStigmas: opponentStigmas,
            playerConsumedStigmas: playerConsumedStigmasRef.current,
            opponentConsumedStigmas: opponentConsumedStigmasRef.current,
            engineConfig: liveEngine,
            systemOverride: liveOverride,
            opponentStunned: isOppStunned,
            scenarioDamageMultiplier: activeArena.damageMultiplier ?? 1,
          });

          didFleeBattle = turnResult.fled;
          const activeBurnTick =
            !didFleeBattle && opponentBurnDamageRef.current > 0
              ? opponentBurnDamageRef.current
              : 0;
          resolvedOppWil = Math.max(0, turnResult.nextOpponentWil - activeBurnTick);
          resolvedPlayerWil = turnResult.nextPlayerWil;

          turnNextPlayerStam = turnResult.nextPlayerStamina;
          turnNextOppStam = turnResult.nextOpponentStamina;
          setPlayerStamina(turnNextPlayerStam);
          setOpponentStamina(turnNextOppStam);
          setPlayerShieldShattered(turnResult.playerShieldShattered);
          setOpponentShieldShattered(turnResult.opponentShieldShattered);
          if (
            turnResult.opponentTrapTriggered ||
            turnResult.trapFailedVsShield === 'opponent'
          ) {
            setRevealOpponentTrap(true);
          }

          // Stigma Activations (Mid-Combat Auto Trigger)
          if (turnResult.activatedStigmas.length > 0) {
            for (const evt of turnResult.activatedStigmas) {
              if (evt.owner === 'player') {
                playerConsumedStigmasRef.current = [
                  ...playerConsumedStigmasRef.current,
                  evt.stigmaId,
                ];
              } else {
                opponentConsumedStigmasRef.current = [
                  ...opponentConsumedStigmasRef.current,
                  evt.stigmaId,
                ];
              }
            }
            const featuredStigma = turnResult.activatedStigmas[0];
            setActiveStigmaEvent(featuredStigma);
            scheduleTimeout(() => setActiveStigmaEvent(null), 2400);

            if (Object.keys(turnResult.stigmaStatBoostsPlayer).length > 0) {
              const nextB = { ...inMatchStatBuffsRef.current };
              for (const [k, v] of Object.entries(turnResult.stigmaStatBoostsPlayer)) {
                const sk = k as keyof PlayerStats;
                nextB[sk] = (nextB[sk] ?? 0) + Number(v || 0);
              }
              inMatchStatBuffsRef.current = nextB;
              setInMatchStatBuffs(nextB);
            }
          }

          if (activeChoice === 'GUARD') {
            matchTelemetryRef.current.guardsUsed += 1;
            if (aiChoice === 'ATTACK' && !turnResult.playerTrapTriggered) {
              matchTelemetryRef.current.blocksLanded += 1;
            }
          } else if (activeChoice === 'ATTACK') {
            matchTelemetryRef.current.attacksUsed += 1;
          }
          if (turnResult.playerCrit && turnResult.dmgToOpponent > 0) {
            matchTelemetryRef.current.critsLanded += 1;
          }
          if (turnResult.playerTrapTriggered) {
            matchTelemetryRef.current.trapReversals += 1;
          }

          const playedCards = [roundEquipCard, roundTrapCard].filter(
            (c): c is SkillCardData => Boolean(c)
          );
          for (const played of playedCards) {
            matchTelemetryRef.current.skillsUsed += 1;
            if (played.isCursed) {
              matchTelemetryRef.current.cursedCardsPlayed += 1;
              const cursedKey = getSkillProgressKey(played);
              banishedCursedIdsRef.current.add(cursedKey);
              const nextDeck = playerDeckRef.current.filter(
                (c) => getSkillProgressKey(c) !== cursedKey
              );
              playerDeckRef.current = nextDeck;
              setPlayerDeck(nextDeck);
              setHand((prev) =>
                prev.filter((c) => getSkillProgressKey(c) !== cursedKey)
              );
            }
            usedCardsInBattleRef.current.push(played);
            setDailyScenarios((prev) =>
              incrementDailyScenarioProgress(prev, 'skill_uses', 1)
            );
          }

          // Script & Skill Extra Card Draws
          if (turnResult.drawCardsCount > 0) {
            const count = Math.min(
              turnResult.drawCardsCount,
              playerDeckRef.current.length
            );
            if (count > 0) {
              const extraDrawn = playerDeckRef.current
                .slice(0, count)
                .map((c, idx) => {
                  const baseKey = getSkillProgressKey(c);
                  return {
                    ...c,
                    baseCardId: baseKey,
                    id: `${baseKey}-fx-${Date.now()}-${idx}`,
                  };
                });
              const nextDeck = playerDeckRef.current.slice(count);
              playerDeckRef.current = nextDeck;
              setPlayerDeck(nextDeck);
              setPlayer((prev) => ({ ...prev, deckCount: nextDeck.length }));
              setHand((prev) => [...prev, ...extraDrawn]);
            }
          }

          // Script Engine Status Applications
          if (turnResult.burnAppliedToOpponent > 0) {
            opponentBurnDamageRef.current += turnResult.burnAppliedToOpponent;
            setOpponentBurnDamage(opponentBurnDamageRef.current);
          }
          if (turnResult.stunAppliedToOpponent) {
            opponentStunnedTurnsRef.current += 1;
            setOpponentStunnedTurns(opponentStunnedTurnsRef.current);
          }
          if (turnResult.opponentDiscardCount > 0) {
            setOpponent((prev) => ({
              ...prev,
              handCount: Math.max(
                0,
                prev.handCount - turnResult.opponentDiscardCount
              ),
            }));
          }
          if (turnResult.summonSpawned) {
            setActiveSummon(turnResult.summonSpawned);
          }
          if (Object.keys(turnResult.playerStatBuffs).length > 0) {
            const nextBuffs: Partial<PlayerStats> = { ...inMatchStatBuffsRef.current };
            for (const [key, val] of Object.entries(turnResult.playerStatBuffs)) {
              const statKey = key as keyof PlayerStats;
              nextBuffs[statKey] = (nextBuffs[statKey] ?? 0) + Number(val || 0);
            }
            inMatchStatBuffsRef.current = nextBuffs;
            setInMatchStatBuffs(nextBuffs);
          }

          const noteParts: string[] = [];
          if (turnResult.playerTrapTriggered) {
            noteParts.push(`🪤 Trap Sprung! Attack negated & 2x Guile counter (-${turnResult.dmgToOpponent} WIL)`);
          } else if (turnResult.trapFailedVsShield === 'player') {
            noteParts.push('🛡️ Trap failed vs Guard! Opponent stole 1 Stamina');
          } else if (turnResult.trapFailedVsShield === 'opponent') {
            noteParts.push('🛡️ Read Enemy Trap! Stole +1 Stamina');
          }
          if (turnResult.cursedSummary) {
            noteParts.push(
              playedCards.some((c) => c.isCursed)
                ? `${turnResult.cursedSummary} · Cursed Card Banished (1X)`
                : turnResult.cursedSummary
            );
          }
          if (activeBurnTick > 0) {
            noteParts.push(`🔥 Burn -${activeBurnTick} WIL`);
          }
          if (turnResult.scriptNotes.length > 0) {
            noteParts.push(turnResult.scriptNotes.slice(0, 2).join(' · '));
          } else if (aiDecisionNote && noteParts.length === 0) {
            noteParts.push(aiDecisionNote);
          }
          if (noteParts.length > 0) {
            setArenaStatusNote(noteParts.join(' · '));
            scheduleTimeout(() => setArenaStatusNote(null), 2600);
          }

          const oppCenter = getArenaRelativeCenter(
            opponentCardBoxRef.current,
            202,
            205
          );
          const playerCenter = getArenaRelativeCenter(
            playerCardBoxRef.current,
            202,
            510
          );

          // Critical Hit VFX
          if (turnResult.playerCrit && turnResult.dmgToOpponent > 0) {
            const shockId = Date.now();
            setCritShockwaveId(shockId);
            scheduleTimeout(() => setCritShockwaveId(null), 620);

            setIsCritCrimsonFlash(true);
            scheduleTimeout(() => setIsCritCrimsonFlash(false), 65);

            vfxCanvasRef.current?.spawnCritDebris(oppCenter.x, oppCenter.y);
          }

          // Block / Shield Impact VFX
          if (activeChoice === 'GUARD' && aiChoice === 'ATTACK' && !turnResult.playerTrapTriggered) {
            setShieldImpactId(Date.now());
            scheduleTimeout(() => setShieldImpactId(null), 500);
            vfxCanvasRef.current?.spawnShieldSparks(
              playerCenter.x,
              playerCenter.y,
              60
            );
          }
          if (
            aiChoice === 'GUARD' &&
            activeChoice === 'ATTACK' &&
            !turnResult.opponentTrapTriggered &&
            !roundEquipCard?.bypassGuard
          ) {
            setShieldImpactId(Date.now() + 1);
            scheduleTimeout(() => setShieldImpactId(null), 500);
            vfxCanvasRef.current?.spawnShieldSparks(oppCenter.x, oppCenter.y, 60);
          }

          setOpponent((prev) => ({
            ...prev,
            character: { ...prev.character, currentWil: resolvedOppWil },
          }));
          setPlayer((prev) => ({
            ...prev,
            character: { ...prev.character, currentWil: resolvedPlayerWil },
          }));

          const stamp = Date.now();
          setOpponentPop({
            id: stamp + 1,
            text:
              activeBurnTick > 0 && turnResult.dmgToOpponent === 0
                ? `BURN -${activeBurnTick}`
                : turnResult.opponentPopText,
            tone: activeBurnTick > 0 ? 'damage' : turnResult.opponentPopTone,
          });
          setPlayerPop({
            id: stamp + 2,
            text: turnResult.playerPopText,
            tone: turnResult.playerPopTone,
          });

          scheduleTimeout(() => {
            setOpponentPop(null);
            setPlayerPop(null);
          }, 1200);
        }, 390);

        // PHASE 4: RESET + GRAVEYARD DISINTEGRATION after 1.75s clash window
        scheduleTimeout(() => {
          setTurn('RESET');
          setPlayerShieldShattered(false);
          setOpponentShieldShattered(false);
          setRevealOpponentTrap(false);

          const ashCard = roundEquipCard ?? roundTrapCard;
          if (ashCard) {
            setPlayerEquipCard(null);
            setPlayerTrapCard(null);
            setGraveyardFlyingSkill(ashCard);
            const spentCount =
              (roundEquipCard ? 1 : 0) + (roundTrapCard ? 1 : 0);

            scheduleTimeout(() => {
              setGraveyardFlyingSkill(null);
              const allSpent = [roundEquipCard, roundTrapCard].filter(
                (c): c is SkillCardData => Boolean(c)
              );
              setPlayerGraveyard((prev) => [...prev, ...allSpent]);
              setPlayer((prev) => ({
                ...prev,
                graveyardCount: prev.graveyardCount + spentCount,
              }));
              setGraveyardPulse(true);
              scheduleTimeout(() => setGraveyardPulse(false), 380);
            }, 560);
          }

          const oppSpentCount =
            (roundOppEquip ? 1 : 0) + (roundOppTrap ? 1 : 0);
          setOpponentEquipCard(null);
          setOpponentTrapCard(null);
          setOpponent((prev) => ({
            ...prev,
            graveyardCount: prev.graveyardCount + oppSpentCount,
            deckCount: Math.max(0, prev.deckCount - oppSpentCount),
            handCount: 3,
          }));

          const settleMs = ashCard ? 620 : 280;

          scheduleTimeout(() => {
            setPlayerAction(null);
            setOpponentAction(null);

            if (didFleeBattle) {
              setTurn('PLAYER_TURN');
              const escapeXp = 15;
              const liveEngine = gameConfigRef.current.engine;
              const fleeToll =
                battleMode === 'pvm' && activeMonster
                  ? computePvmRetreatPenalty(
                      playerProfile.coins,
                      activeMonster.tier,
                      'flee'
                    )
                  : { coinPenalty: 0, xpPenalty: 0, hpPenaltyPct: 0 };

              if (battleMode === 'pvm') {
                setPvmEncounterLocked(false);
                if (fleeToll.coinPenalty > 0) {
                  setPlayerProfile((prev) => ({
                    ...prev,
                    coins: Math.max(0, prev.coins - fleeToll.coinPenalty),
                  }));
                }
              }

              const activeCharProgress =
                progressByCharacter[player.character.id] ??
                createInitialCharacterProgress(1);
              const { nextProgress, levelsGained } = applyCharacterXpGain(
                activeCharProgress,
                escapeXp,
                liveEngine
              );
              setProgressByCharacter((prev) => ({
                ...prev,
                [player.character.id]: nextProgress,
              }));
              const skillProgRes = applySkillBattleProgress({
                progressMap: skillProgressById,
                usedCards: usedCardsInBattleRef.current,
                deckCardIds: activeDeckIds,
                didWin: false,
                engineConfig: liveEngine,
              });
              setSkillProgressById(skillProgRes.nextProgressMap);
              setSkillLevelUpCount(skillProgRes.leveledUpKeys.length);
              setBattleRewards({
                player: playerProfile,
                grossCoins: -fleeToll.coinPenalty,
                taxDeducted: 0,
                netCoins: -fleeToll.coinPenalty,
                xpAwarded: escapeXp,
                leveledUp: levelsGained > 0,
              });
              scheduleTimeout(() => {
                setMatchResult('ESCAPED');
              }, 550);
              return;
            }

            if (resolvedOppWil <= 0 || resolvedPlayerWil <= 0) {
              const didWin = resolvedOppWil <= 0;
              setTurn('PLAYER_TURN');
              const hadScenarioTrigger = triggeredScenarioIds.length > 0;
              const liveEngine = gameConfigRef.current.engine;

              let xpEarned = Math.round(
                (didWin ? 120 : 40) * (liveEngine.xpRewardMultiplier || 1)
              );
              let coinsEarned = Math.round(
                (didWin ? 300 : 80) * (liveEngine.coinRewardMultiplier || 1)
              );
              let taxDeducted = calculateMarketFee(
                coinsEarned,
                liveEngine.marketFeeRate
              );
              let netCoins = Math.max(0, coinsEarned - taxDeducted);

              const currentStoryChapId = activeStoryChapterIdRef.current;

              let storyDefeatCoinLoss = 0;

              if (battleMode === 'pvm' && activeMonster) {
                const pvmReward = getMonsterVictoryRewards(
                  activeMonster,
                  didWin,
                  hadScenarioTrigger,
                  liveEngine
                );
                const pvmEventMult = computeGlobalEventModifiers(
                  gameConfigRef.current.systemEvents
                ).pvmCoinMultiplier;
                coinsEarned = Math.round(pvmReward.grossCoins * pvmEventMult);
                taxDeducted = calculateMarketFee(
                  coinsEarned,
                  liveEngine.marketFeeRate
                );
                netCoins = Math.max(0, coinsEarned - taxDeducted);
                xpEarned = pvmReward.xpAwarded;

                if (currentStoryChapId) {
                  let defeatPenResult: ReturnType<typeof computeStoryDefeatPenalty> | null =
                    null;
                  if (!didWin) {
                    defeatPenResult = computeStoryDefeatPenalty({
                      playerCoins: playerProfileRef.current.coins,
                      inventoryCards: resolvedInventoryCards,
                      activeDeckIds,
                    });
                  }

                  const chapRes = resolveStoryChapterCompletion({
                    state: storyCampaignRef.current,
                    chapterId: currentStoryChapId,
                    didWin,
                    defeatPenalty: defeatPenResult?.penalty,
                  });
                  storyCampaignRef.current = chapRes.nextState;
                  setStoryCampaign(chapRes.nextState);

                  if (didWin) {
                    coinsEarned = chapRes.rewardCoins;
                    taxDeducted = 0;
                    netCoins = chapRes.rewardCoins;
                    xpEarned = chapRes.rewardXp;

                    if (chapRes.rewardCard) {
                      const grantedStoryCard = chapRes.rewardCard;
                      setInventoryCards((prev) =>
                        prev.some((c) => c.name === grantedStoryCard.name)
                          ? prev
                          : [grantedStoryCard, ...prev]
                      );
                      setActiveDeckIds((prev) =>
                        prev.includes(grantedStoryCard.id)
                          ? prev
                          : [...prev, grantedStoryCard.id]
                      );
                    }
                    setStoryClearSummary({
                      chapterTitle: chapRes.chapter.title,
                      episodeNumber: chapRes.chapter.episodeNumber,
                      unlockedNextTitle: chapRes.unlockedNextChapter?.title,
                      rewardCardName: chapRes.rewardCard?.name,
                    });
                    pendingCliffhangerChapterIdRef.current = chapRes.chapter.id;
                    setPendingCliffhangerChapterId(chapRes.chapter.id);

                    const safeProf = normalizePlayerProfile(playerProfileRef.current);
                    reportStoryChapterClearApi({
                      chapterId: chapRes.chapter.id,
                      chapterNumber: chapRes.chapter.episodeNumber,
                      chapterTitle: chapRes.chapter.title,
                      username: safeProf.username,
                      playerId: safeProf.id,
                    })
                      .then((res) => {
                        if (res.pioneers) setStoryPioneers(res.pioneers);
                        if (res.broadcasts) setStoryBroadcasts(res.broadcasts);
                        if (res.isPioneer) {
                          const pioneerCard = createPioneerRewardCard(
                            chapRes.chapter.episodeNumber
                          );
                          setStoryCampaign((prevCamp) => {
                            const already = (prevCamp.pioneerChapterIds ?? []).includes(
                              chapRes.chapter.id
                            );
                            if (already) return prevCamp;
                            const nextCamp: StoryCampaignState = {
                              ...prevCamp,
                              hasPioneerTitle: true,
                              pioneerChapterIds: [
                                ...(prevCamp.pioneerChapterIds ?? []),
                                chapRes.chapter.id,
                              ],
                            };
                            storyCampaignRef.current = nextCamp;
                            return nextCamp;
                          });
                          setInventoryCards((prev) =>
                            prev.some(
                              (c) =>
                                c.id === pioneerCard.id || c.name === pioneerCard.name
                            )
                              ? prev
                              : [pioneerCard, ...prev]
                          );
                          setActiveDeckIds((prev) =>
                            prev.includes(pioneerCard.id)
                              ? prev
                              : [...prev, pioneerCard.id]
                          );
                          setStoryClearSummary((prevSum) =>
                            prevSum
                              ? {
                                  ...prevSum,
                                  isPioneer: true,
                                  pioneerCardName: pioneerCard.name,
                                  broadcastMessage: res.broadcasts?.[0]?.message,
                                }
                              : prevSum
                          );
                        } else if (res.broadcasts?.[0]) {
                          const latestBroadcastMsg = res.broadcasts[0].message;
                          setStoryClearSummary((prevSum) =>
                            prevSum
                              ? {
                                  ...prevSum,
                                  broadcastMessage: latestBroadcastMsg,
                                }
                              : prevSum
                          );
                        }
                      })
                      .catch(() => {
                        setStoryBroadcasts((prev) => [
                          {
                            id: `local-bcast-${Date.now()}`,
                            chapterId: chapRes.chapter.id,
                            chapterNumber: chapRes.chapter.episodeNumber,
                            username: safeProf.username,
                            isPioneer: false,
                            message: `[BROADCAST]: ${safeProf.username} has cleared Chapter ${chapRes.chapter.episodeNumber}!`,
                            sentAt: new Date().toISOString(),
                          },
                          ...prev.slice(0, 19),
                        ]);
                      });
                  } else if (defeatPenResult) {
                    storyDefeatCoinLoss = defeatPenResult.penalty.coinsLost;
                    coinsEarned = 0;
                    taxDeducted = 0;
                    netCoins = 0;
                    xpEarned = 25;
                    setStoryDefeatPenalty(defeatPenResult.penalty);
                    const lostId = defeatPenResult.lostCardId;
                    if (lostId) {
                      setInventoryCards((prev) => prev.filter((c) => c.id !== lostId));
                      setActiveDeckIds((prev) => prev.filter((id) => id !== lostId));
                    }
                  }
                } else if (didWin) {
                  setPvmVictories((prev) => prev + 1);
                  const droppedSkill = rollMonsterSkillDrop({
                    monster: activeMonster,
                    ownedCardNames: inventoryCards.map((c) => c.name),
                    scenarioTriggered: hadScenarioTrigger,
                  });
                  if (droppedSkill) {
                    setMonsterDropCard(droppedSkill);
                    setUnlockedMonsterSkills((prev) => [droppedSkill, ...prev]);
                    setInventoryCards((prev) => [droppedSkill, ...prev]);
                    setActiveDeckIds((prev) =>
                      prev.includes(droppedSkill.id) ? prev : [...prev, droppedSkill.id]
                    );
                  }
                }
              }

              const activeCharProgress =
                progressByCharacter[player.character.id] ??
                createInitialCharacterProgress(1);
              const { nextProgress, levelsGained } = applyCharacterXpGain(
                activeCharProgress,
                xpEarned,
                liveEngine
              );

              setProgressByCharacter((prev) => ({
                ...prev,
                [player.character.id]: nextProgress,
              }));

              const skillProgRes = applySkillBattleProgress({
                progressMap: skillProgressById,
                usedCards: usedCardsInBattleRef.current,
                deckCardIds: activeDeckIds,
                didWin,
                engineConfig: liveEngine,
              });
              setSkillProgressById(skillProgRes.nextProgressMap);
              setSkillLevelUpCount(skillProgRes.leveledUpKeys.length);

              const stigmaFeatRes = recordMatchStigmaFeats(stigmaStateRef.current, {
                didWin,
                remainingWil: resolvedPlayerWil,
                blocksLanded: matchTelemetryRef.current.blocksLanded,
                trapReversals: matchTelemetryRef.current.trapReversals,
              });
              stigmaStateRef.current = stigmaFeatRes.nextState;
              setStigmaState(stigmaFeatRes.nextState);
              if (stigmaFeatRes.newlyUnlocked.length > 0) {
                setArenaStatusNote(
                  `✦ STIGMA UNLOCKED: ${stigmaFeatRes.newlyUnlocked.map((s) => s.name).join(', ')}!`
                );
              }

              setBattleRewards({
                player: playerProfile,
                grossCoins: coinsEarned,
                taxDeducted,
                netCoins,
                xpAwarded: xpEarned,
                leveledUp: levelsGained > 0,
              });

              if (hasSessionToken() && battleMode === 'pvp') {
                reportBattleResult({
                  winnerId: didWin ? playerProfile.id : opponent.character.id,
                  loserId: didWin ? opponent.character.id : playerProfile.id,
                  xpEarned,
                  coinsEarned,
                })
                  .then((res) => {
                    if (res?.player) {
                      setPlayerProfile((prev) =>
                        normalizePlayerProfile(res.player, prev)
                      );
                    }
                    setBattleRewards(res);
                  })
                  .catch((err) => {
                    console.error('Failed to persist battle result:', err);
                  });
              } else {
                const coinDelta =
                  currentStoryChapId && !didWin ? -storyDefeatCoinLoss : netCoins;
                setPlayerProfile((prev) => {
                  const safePrev = normalizePlayerProfile(prev);
                  return {
                    ...safePrev,
                    coins: Math.max(0, safePrev.coins + coinDelta),
                    xp: nextProgress.xp,
                    level: nextProgress.level,
                    wins: safePrev.wins + (didWin ? 1 : 0),
                    losses: safePrev.losses + (didWin ? 0 : 1),
                  };
                });
              }

              if (battleMode === 'pvm') {
                setPvmEncounterLocked(false);
                if (didWin) {
                  setDailyScenarios((prev) =>
                    incrementDailyScenarioProgress(prev, 'pvm_slays', 1)
                  );
                }
              } else if (didWin) {
                setDailyScenarios((prev) =>
                  incrementDailyScenarioProgress(prev, 'pvp_wins', 1)
                );
              }

              if (didWin) {
                const storyEval = evaluatePostMatchStoryFragment({
                  didWin: true,
                  guardsUsed: matchTelemetryRef.current.guardsUsed,
                  blocksLanded: matchTelemetryRef.current.blocksLanded,
                  attacksUsed: matchTelemetryRef.current.attacksUsed,
                  critsLanded: matchTelemetryRef.current.critsLanded,
                  skillsUsed: matchTelemetryRef.current.skillsUsed,
                  cursedCardsPlayed: matchTelemetryRef.current.cursedCardsPlayed,
                  scenarioTriggered: hadScenarioTrigger,
                });
                if (storyEval) {
                  const granted = grantStoryFragment({
                    state: storyStateRef.current,
                    fragmentId: storyEval.fragmentId,
                    reason: storyEval.reason,
                  });
                  storyStateRef.current = granted.nextState;
                  setStoryState(granted.nextState);
                  setEarnedStoryGrant({
                    grant: granted.grant,
                    readyToUnlock: granted.readyToUnlock,
                  });
                }
              }

              scheduleTimeout(() => {
                if (didWin && battleMode === 'pvp') {
                  setPendingJudgment({
                    opponent: {
                      id: opponent.character.id,
                      name: opponent.character.name,
                      level: opponent.character.level,
                    },
                    droppedCoins: Math.max(80, Math.round(coinsEarned * 0.4)),
                  });
                }
                setMatchResult(didWin ? 'VICTORY' : 'DEFEAT');
              }, 750);
            } else {
              const nextTurnNumber = turnNumber + 1;
              setTurnNumber(nextTurnNumber);

              const liveEngine = gameConfigRef.current.engine;
              const maxStam = liveEngine.maxStamina ?? 5;
              const regen = liveEngine.staminaRegenPerTurn ?? 1;
              setPlayerStamina(Math.min(maxStam, turnNextPlayerStam + regen));
              setOpponentStamina(Math.min(maxStam, turnNextOppStam + regen));

              const scenarioPool = [
                ...HIDDEN_SCENARIO_ARENAS,
                ...gameConfigRef.current.customScenarios,
              ];
              const nextScenario = evaluateHiddenScenarioTrigger({
                turnNumber: nextTurnNumber,
                playerHpPct: Math.round(
                  (resolvedPlayerWil / player.character.maxWil) * 100
                ),
                opponentHpPct: Math.round(
                  (resolvedOppWil / opponent.character.maxWil) * 100
                ),
                triggeredScenarioIds,
                isMonsterBattle: battleMode === 'pvm',
                scenarios: scenarioPool,
              });

              if (nextScenario) {
                setActiveArena(nextScenario);
                setTriggeredScenarioIds((prev) => [...prev, nextScenario.id]);
                setScenarioTriggerBanner(nextScenario);
                setIsClashFlash(true);
                scheduleTimeout(() => setIsClashFlash(false), 320);
                scheduleTimeout(() => setScenarioTriggerBanner(null), 3200);
              }

              // Start next turn with Draw Phase if cards remain in Deck
              setTurn(playerDeckRef.current.length > 0 ? 'DRAW_PHASE' : 'PLAYER_TURN');
            }
          }, settleMs);
        }, 1750);
      }, 650);
    }, 1500);
  };

  const resolveMonsterWithAdminOverride = () => {
    const forcedId = gameConfig.forcedMonsterId;
    if (forcedId) {
      const found = combinedMonsterRoster.find((m) => m.id === forcedId);
      if (found) return found;
    }
    return rollMonsterEncounter(Math.random, combinedMonsterRoster);
  };

  const resolvePvpArenaWithAdminOverride = (): ArenaBackdropConfig => {
    const overrideId = gameConfig.ui.globalArenaOverrideId;
    if (!overrideId) return DEFAULT_PVP_ARENA;
    const allArenas = [
      DEFAULT_PVP_ARENA,
      ...HIDDEN_SCENARIO_ARENAS,
      ...PVM_BAD_OMEN_ARENAS,
      ...gameConfig.customScenarios,
    ];
    return allArenas.find((a) => a.id === overrideId) ?? getArenaBackdropById(overrideId);
  };

  const startArenaBattle = (
    mode: BattleMode,
    monsterOverride?: MonsterDefinition | null,
    pvpOpponentOverride?: Character | null,
    storyBattleOpts?: {
      chapterId: string;
      bonusPwr?: number;
      bonusShd?: number;
      bonusWil?: number;
      bonusStamina?: number;
    } | null
  ) => {
    clearAllTimers();
    const storyChapId = storyBattleOpts?.chapterId ?? null;
    activeStoryChapterIdRef.current = storyChapId;
    setActiveStoryChapterId(storyChapId);
    setStoryClearSummary(null);
    setStoryDefeatPenalty(null);
    pendingCliffhangerChapterIdRef.current = null;
    setPendingCliffhangerChapterId(null);

    oppSkillCounterRef.current = 0;
    opponentBurnDamageRef.current = 0;
    opponentStunnedTurnsRef.current = 0;
    opponentSkillCooldownsRef.current = {};
    const initialBuffs: Partial<PlayerStats> = {};
    if (storyBattleOpts?.bonusPwr && storyBattleOpts.bonusPwr > 0) {
      initialBuffs.pwr = storyBattleOpts.bonusPwr;
    }
    if (storyBattleOpts?.bonusShd && storyBattleOpts.bonusShd > 0) {
      initialBuffs.shd = storyBattleOpts.bonusShd;
    }
    inMatchStatBuffsRef.current = initialBuffs;
    setOpponentBurnDamage(0);
    setOpponentStunnedTurns(0);
    setInMatchStatBuffs(initialBuffs);
    setActiveSummon(null);
    setStudyCounterReason(null);
    usedCardsInBattleRef.current = [];
    banishedCursedIdsRef.current = new Set();
    playerConsumedStigmasRef.current = [];
    opponentConsumedStigmasRef.current = [];
    matchTelemetryRef.current = {
      guardsUsed: 0,
      blocksLanded: 0,
      attacksUsed: 0,
      critsLanded: 0,
      skillsUsed: 0,
      cursedCardsPlayed: 0,
      trapReversals: 0,
    };
    setEarnedStoryGrant(null);
    setShowArenaForfeitConfirm(false);

    const equipped = resolvedInventoryCards.filter((c) =>
      activeDeckIds.includes(c.id)
    );
    // Enforce max 1 Cursed Card in combat pool even if state migrated
    let cursedIncluded = false;
    const sanitizedEquipped = equipped.filter((c) => {
      if (!c.isCursed) return true;
      if (cursedIncluded) return false;
      cursedIncluded = true;
      return true;
    });
    const basePool =
      sanitizedEquipped.length >= 6
        ? sanitizedEquipped
        : [
            ...sanitizedEquipped,
            ...STARTER_INVENTORY.filter((c) => !c.isCursed).map((c) =>
              resolveSkillCardWithProgress(
                c,
                skillProgressById[getSkillProgressKey(c)]
              )
            ),
          ];
    const shuffled = shuffleCards(basePool);
    const openingHand = shuffled.slice(0, 2).map((c, idx) => ({
      ...c,
      baseCardId: getSkillProgressKey(c),
      id: `${getSkillProgressKey(c)}-match-init-${idx}-${Date.now()}`,
    }));
    const remainingDeck = shuffled.slice(2);

    const liveEngine = gameConfig.engine;
    const baseContender = resolveActiveCharacter({
      activeCharacterId,
      ownedIds: ownedCharacterIds,
      customCharacters,
      progressByCharacter,
      storyStatBonuses,
      wilBonusPct: globalEventModifiers.wilPercentBonus,
      profileLevel: playerProfile.level,
      engineConfig: liveEngine,
    });
    const bonusWil = Math.max(0, storyBattleOpts?.bonusWil ?? 0);
    const activeContender: Character =
      bonusWil > 0
        ? {
            ...baseContender,
            currentWil: baseContender.currentWil + bonusWil,
            maxWil: baseContender.maxWil + bonusWil,
          }
        : baseContender;

    const chosenMonster =
      mode === 'pvm'
        ? (monsterOverride ?? resolveMonsterWithAdminOverride())
        : null;
    const matchedOpponent = chosenMonster
      ? createMonsterFighterCharacter(chosenMonster, liveEngine)
      : (pvpOpponentOverride ??
        pickArenaOpponent(activeContender, CHARACTER_CATALOG, liveEngine));
    const initialBackdrop = chosenMonster
      ? getMonsterBadOmenArena(chosenMonster)
      : resolvePvpArenaWithAdminOverride();

    const oppStigmaInfo = resolveOpponentStigmas({
      opponentId: matchedOpponent.id,
      isMonster: Boolean(chosenMonster),
      monsterTier: chosenMonster?.tier,
    });

    playerDeckRef.current = remainingDeck;
    setBattleMode(mode);
    setActiveMonster(chosenMonster);
    setPvmEncounterLocked(mode === 'pvm' && !storyChapId);
    setActiveArena(initialBackdrop);
    setTurnNumber(1);
    setTriggeredScenarioIds([]);
    setScenarioTriggerBanner(null);
    setMonsterDropCard(null);
    setArenaStatusNote(null);
    setSkillLevelUpCount(0);

    setPlayerDeck(remainingDeck);
    setPlayerGraveyard([]);
    setOpponent({
      ...INITIAL_OPPONENT,
      character: matchedOpponent,
    });
    setPlayer({
      ...INITIAL_PLAYER,
      character: activeContender,
      handCount: openingHand.length,
      deckCount: remainingDeck.length,
      graveyardCount: 0,
    });
    setHand(openingHand);
    setTurn(remainingDeck.length > 0 ? 'DRAW_PHASE' : 'PLAYER_TURN');
    setPlayerAction(null);
    setOpponentAction(null);
    setOpponentLockedIn(false);
    setPlayerEquipCard(null);
    setPlayerTrapCard(null);
    setOpponentEquipCard(null);
    setOpponentTrapCard(null);
    setRevealOpponentTrap(false);
    setPlayerStamina(
      Math.min(
        liveEngine.maxStamina ?? 5,
        (liveEngine.startingStamina ?? 3) + (storyBattleOpts?.bonusStamina ?? 0)
      )
    );
    setOpponentStamina(liveEngine.startingStamina ?? 3);
    setPlayerShieldShattered(false);
    setOpponentShieldShattered(false);
    setEquipDrainActive(false);
    setOpponentStigmas(oppStigmaInfo.stigmas);
    setOpponentStigmaBadges(oppStigmaInfo.publicBadges);
    setShowPreBattleStigmaWarning(oppStigmaInfo.publicBadges.length > 0);
    setActiveStigmaEvent(null);
    setIsDrawingCard(false);
    setDrawingCardPreview(null);
    setLastDrawnSkillId(null);
    setActivatingSkillFlight(null);
    setGraveyardFlyingSkill(null);
    setGraveyardPulse(false);
    setPlayerPop(null);
    setOpponentPop(null);
    setIsShaking(false);
    setIsClashFlash(false);
    setIsTimeDilation(false);
    setIsChromaticAberration(false);
    setIsCritCrimsonFlash(false);
    setCritShockwaveId(null);
    setShieldImpactId(null);
    setIsSkillWarpActive(false);
    resetHover();
    setPendingJudgment(null);
    setBattleRewards(null);
    setMatchResult(null);
  };

  const handleResolveJudgment = (choice: JudgmentChoice) => {
    if (!pendingJudgment) return;
    const res = resolveJudgmentChoice({
      alignment,
      opponent: pendingJudgment.opponent,
      droppedCoins: pendingJudgment.droppedCoins,
      marketFeeRate: gameConfig.engine.marketFeeRate,
      choice,
    });
    setAlignment(res.nextAlignment);
    setDailyScenarios((prev) =>
      incrementDailyScenarioProgress(prev, 'judgments', 1)
    );
    const stigmaJudge = recordJudgmentStigmaFeat(stigmaStateRef.current, choice);
    stigmaStateRef.current = stigmaJudge.nextState;
    setStigmaState(stigmaJudge.nextState);
    if (res.netCoins > 0) {
      setPlayerProfile((prev) => ({
        ...prev,
        coins: prev.coins + res.netCoins,
      }));
    }
    setPendingJudgment(null);
    setWeeklyBiography(
      generateWeeklyBiography({
        alignment: res.nextAlignment,
        wins: playerProfile.wins,
        losses: playerProfile.losses,
        pvmVictories,
        dailyCompleted: dailyScenarios.completedTotal,
      })
    );
  };

  const handleLaunchStoryBattle = (chapterId: string) => {
    const setup = buildStoryEncounterSetup(storyCampaignRef.current, chapterId);
    startArenaBattle('pvm', setup.monster, null, {
      chapterId: setup.chapter.id,
      bonusPwr: setup.playerBonusPwr,
      bonusShd: setup.playerBonusShd,
      bonusWil: setup.playerBonusWil,
      bonusStamina: setup.playerBonusStamina,
    });
    setScreen('arena');
  };

  const handleEpilogueComplete = useCallback((chapterId: string) => {
    setStoryCampaign((prev) => {
      if (prev.epilogueSeenChapterIds.includes(chapterId)) return prev;
      const next: StoryCampaignState = {
        ...prev,
        epilogueSeenChapterIds: [...prev.epilogueSeenChapterIds, chapterId],
      };
      storyCampaignRef.current = next;
      return next;
    });
  }, []);

  const handlePlayAgain = () => {
    if (activeStoryChapterIdRef.current) {
      handleLaunchStoryBattle(activeStoryChapterIdRef.current);
      return;
    }
    if (battleMode === 'pvm') {
      const nextMonster = resolveMonsterWithAdminOverride();
      startArenaBattle('pvm', nextMonster);
    } else {
      startArenaBattle('pvp', null);
    }
  };

  const oppHpHidden =
    shouldHideMonsterInfo(opponent.character) && opponent.character.currentWil > 0;
  const playerHpPct = Math.round(
    (player.character.currentWil / Math.max(1, player.character.maxWil)) * 100
  );
  const arenaPreview = computeCombatStatsPreview(
    player.character.stats,
    gameConfig.engine
  );
  const liveFleeChancePct = Math.round(
    computeFleeSuccessChance(
      player.character.stats,
      opponent.character.stats,
      gameConfig.engine
    ) * 100
  );

  const oppDefeated = opponent.character.currentWil <= 0;
  const playerDefeated = player.character.currentWil <= 0;

  const turnBadgeText =
    turn === 'DRAW_PHASE'
      ? 'DRAW PHASE'
      : turn === 'PLAYER_TURN'
        ? 'YOUR TURN'
        : turn === 'OPPONENT_THINKING'
          ? opponentLockedIn
            ? 'LOCKED IN'
            : 'THINKING'
          : turn === 'RESOLVING'
            ? 'CLASH!'
            : 'RESET';

  const handleFindMatch = () => {
    const activeContender = resolveActiveCharacter({
      activeCharacterId,
      ownedIds: ownedCharacterIds,
      customCharacters,
      progressByCharacter,
      storyStatBonuses,
      wilBonusPct: globalEventModifiers.wilPercentBonus,
      profileLevel: playerProfile.level,
      engineConfig: gameConfig.engine,
    });
    const matched = pickArenaOpponent(
      activeContender,
      CHARACTER_CATALOG,
      gameConfig.engine
    );
    setPvpMatchedOpponent(matched);
    setShowPvpRadar(true);
  };

  const handleOpenPvmHunt = () => {
    if (!pvmEncounterLocked) {
      setPvmOmenMonster(resolveMonsterWithAdminOverride());
      setPvmEncounterLocked(true);
    }
    setShowPvmModal(true);
  };

  const applyPvmPenaltyAndReset = (monster: MonsterDefinition) => {
    const pen = computePvmRetreatPenalty(
      playerProfile.coins,
      monster.tier,
      'abandon'
    );
    setPlayerProfile((prev) => ({
      ...prev,
      coins: Math.max(0, prev.coins - pen.coinPenalty),
      xp: Math.max(0, prev.xp - pen.xpPenalty),
      losses: prev.losses + 1,
    }));
    setProgressByCharacter((prev) => {
      const curr = prev[activeCharacterId];
      if (!curr) return prev;
      return {
        ...prev,
        [activeCharacterId]: {
          ...curr,
          xp: Math.max(0, curr.xp - pen.xpPenalty),
        },
      };
    });
    setPvmEncounterLocked(false);
    setPvmOmenMonster(resolveMonsterWithAdminOverride());
    const msg = `PVM Retreat Penalty: -${pen.coinPenalty} Coins, -${pen.xpPenalty} XP, +1 Loss`;
    setPvmPenaltyNotice(msg);
    window.setTimeout(() => {
      setPvmPenaltyNotice((curr) => (curr === msg ? null : curr));
    }, 4500);
  };

  const handleAbandonPvmEncounter = () => {
    setShowPvmModal(false);
    applyPvmPenaltyAndReset(pvmOmenMonster);
  };

  const handleStartPvmBattle = (monster: MonsterDefinition) => {
    setShowPvmModal(false);
    startArenaBattle('pvm', monster);
    setScreen('arena');
  };

  const handleAcceptScenario = () => {
    setShowSystemWindow(false);
    startArenaBattle('pvp', null, pvpMatchedOpponent);
    setPvpMatchedOpponent(null);
    setScreen('arena');
  };

  const handleReturnToDashboard = useCallback(() => {
    const wasStoryBattle = Boolean(activeStoryChapterIdRef.current);
    clearAllTimers();
    activeStoryChapterIdRef.current = null;
    setActiveStoryChapterId(null);
    setShowSystemWindow(false);
    setShowPvpRadar(false);
    setShowArenaForfeitConfirm(false);
    setIsDrawingCard(false);
    setDrawingCardPreview(null);
    setLastDrawnSkillId(null);
    setActivatingSkillFlight(null);
    setGraveyardFlyingSkill(null);
    setIsTimeDilation(false);
    setIsChromaticAberration(false);
    setIsCritCrimsonFlash(false);
    setCritShockwaveId(null);
    setShieldImpactId(null);
    setIsSkillWarpActive(false);
    setScreen('dashboard');
    if (wasStoryBattle) {
      setOpenStoriesSeq((n) => n + 1);
    }
  }, [clearAllTimers]);

  const handleOpenAdminScreen = useCallback(() => {
    setScreen('admin');
  }, []);

  const handleCloseAdminScreen = useCallback(() => {
    setScreen('dashboard');
  }, []);

  const handleArenaHubButtonClick = () => {
    if (battleMode === 'pvm' && !matchResult && !activeStoryChapterIdRef.current) {
      setShowArenaForfeitConfirm(true);
      return;
    }
    handleReturnToDashboard();
  };

  const handleConfirmArenaPvmForfeit = () => {
    if (activeMonster) {
      applyPvmPenaltyAndReset(activeMonster);
    } else {
      setPvmEncounterLocked(false);
    }
    handleReturnToDashboard();
  };

  if (screen === 'admin' && isAdminUser) {
    return (
      <AdminPanel
        customSkillCards={gameConfig.customSkillCards}
        customMonsters={gameConfig.customMonsters ?? []}
        systemEvents={gameConfig.systemEvents ?? []}
        systemOverride={mergeSystemOverride(gameConfig.systemOverride)}
        studySettings={gameConfig.studySettings ?? { applyAiPredictionsToEnemy: false }}
        availableCardNames={availableCardNames}
        livePlayerId={playerProfile.id}
        livePlayerName={playerProfile.username}
        livePlayerHistory={playerBehaviorHistory}
        serverTelemetryByPlayer={gameConfig.playerTelemetry}
        onForgeCard={handleForgeCardFromAdmin}
        onDeleteForgedCard={handleDeleteForgedCardFromAdmin}
        onDeploySystemEvent={handleDeploySystemEventFromAdmin}
        onDeleteSystemEvent={handleDeleteSystemEventFromAdmin}
        onCreateMonster={handleCreateMonsterFromAdmin}
        onDeleteMonster={handleDeleteMonsterFromAdmin}
        onApplySystemOverride={handleApplySystemOverrideFromAdmin}
        onUpdateStudySettings={handleUpdateStudySettingsFromAdmin}
        onClose={handleCloseAdminScreen}
      />
    );
  }

  if (screen === 'dashboard') {
    const safeProfile = normalizePlayerProfile(playerProfile);
    const totalMatches = safeProfile.wins + safeProfile.losses;
    const computedWinRate =
      totalMatches > 0
        ? Math.round((safeProfile.wins / totalMatches) * 100)
        : 0;

    const contenderCharacter = resolveActiveCharacter({
      activeCharacterId,
      ownedIds: ownedCharacterIds,
      customCharacters,
      progressByCharacter,
      storyStatBonuses,
      wilBonusPct: globalEventModifiers.wilPercentBonus,
      profileLevel: safeProfile.level,
      engineConfig: gameConfig.engine,
    });
    const activeCharProgress =
      progressByCharacter[contenderCharacter.id] ??
      createInitialCharacterProgress(contenderCharacter.level);
    const allOwnedCharacters = getAllOwnedCharacters({
      ownedIds: ownedCharacterIds,
      customCharacters,
    });

    return (
      <>
        {pvmPenaltyNotice && (
          <div
            role="status"
            className="pointer-events-none fixed bottom-[86px] left-1/2 -translate-x-1/2 z-[150] max-w-[380px] w-[92%] rounded-2xl bg-rose-950/95 border border-rose-400/70 px-3.5 py-2 text-center text-[11px] font-bold text-rose-100 shadow-2xl"
          >
            {pvmPenaltyNotice}
          </div>
        )}

        <Dashboard
          character={contenderCharacter}
          ownedCharacterIds={ownedCharacterIds}
          customCharacters={customCharacters}
          allOwnedCharacters={allOwnedCharacters}
          progressByCharacter={progressByCharacter}
          activeUnspentStatPoints={activeCharProgress.unspentStatPoints}
          username={safeProfile.username}
          coins={safeProfile.coins}
          xp={activeCharProgress.xp}
          wins={safeProfile.wins}
          losses={safeProfile.losses}
          winRate={computedWinRate}
          inventoryCards={resolvedInventoryCards}
          activeDeckIds={activeDeckIds}
          marketListings={marketListings}
          recentGifts={recentGifts}
          isLoadingListings={isLoadingListings}
          buyingListingId={buyingListingId}
          marketNotice={marketNotice}
          isAuthenticating={isAuthenticating}
          backendNotice={backendNotice}
          uiConfig={gameConfig.ui}
          engineConfig={gameConfig.engine}
          customCategories={gameConfig.customCategories}
          systemEvents={gameConfig.systemEvents ?? []}
          pvmVictories={pvmVictories}
          alignment={alignment}
          weeklyBiography={weeklyBiography}
          dailyScenarios={dailyScenarios}
          storyState={storyState}
          storyCampaign={storyCampaign}
          storyPioneers={storyPioneers}
          storyBroadcasts={storyBroadcasts}
          pendingEpilogueChapterId={pendingCliffhangerChapterId}
          openStoriesSeq={openStoriesSeq}
          stigmaState={stigmaState}
          onToggleEquipStigma={handleToggleEquipStigma}
          onForgeGiantStory={handleForgeGiantStory}
          onSelectChapter={handleSelectStoryChapter}
          onStepScene={handleStepStoryScene}
          onSelectStoryChoice={handleSelectStoryChoice}
          onToggleReaderFont={handleToggleStoryFont}
          onLaunchStoryBattle={handleLaunchStoryBattle}
          onEpilogueComplete={handleEpilogueComplete}
          onConsumePendingEpilogue={() => {
            pendingCliffhangerChapterIdRef.current = null;
            setPendingCliffhangerChapterId(null);
          }}
          onRefreshBiography={handleRefreshBiography}
          onClaimDailyScenario={handleClaimDailyScenario}
          onRefreshListings={refreshMarketListings}
          onBuyListing={handleBuyListing}
          onNegotiateListing={handleNegotiateListing}
          onAcceptIncomingOffer={handleAcceptIncomingOffer}
          onDeclineIncomingOffer={handleDeclineIncomingOffer}
          onCancelPlayerListing={handleCancelPlayerListing}
          onToggleDeckCard={handleToggleDeckCard}
          onUpgradeSkillCard={handleUpgradeSkillCard}
          onSellCardToMarket={handleSellCardToMarket}
          onGiftCardToAlly={handleGiftCardToAlly}
          onUpgradeCharacterStat={handleUpgradeCharacterStat}
          onOpenPack={handleOpenPack}
          onPurchaseCharacter={handlePurchaseCharacter}
          onEquipCharacter={handleEquipCharacter}
          onCreateCustomCharacter={handleCreateCustomCharacter}
          onFindMatch={handleFindMatch}
          onHuntMonster={handleOpenPvmHunt}
          onOpenAdminPanel={isAdminUser ? handleOpenAdminScreen : undefined}
        />

        <AnimatePresence>
          {showPvpRadar && pvpMatchedOpponent && (
            <PvpMatchmakingModal
              playerCharacter={contenderCharacter}
              matchedOpponent={pvpMatchedOpponent}
              onMatchReady={() => {
                setShowPvpRadar(false);
                setShowSystemWindow(true);
              }}
              onCancel={() => {
                setShowPvpRadar(false);
                setPvpMatchedOpponent(null);
              }}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showSystemWindow && (
            <OrvSystemWindow
              lines={[
                { label: 'CATEGORY', value: 'Main PVP Duel' },
                {
                  label: 'OPPONENT',
                  value: pvpMatchedOpponent
                    ? `${pvpMatchedOpponent.name} (${pvpMatchedOpponent.maxWil} WILL)`
                    : 'Online Contender',
                },
                { label: 'CLEAR CONDITION', value: 'Defeat the opponent' },
                { label: 'FAILURE', value: 'Defeat' },
              ]}
              onAccept={handleAcceptScenario}
              onClose={() => setShowSystemWindow(false)}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showPvmModal && (
            <PvmEncounterModal
              encounterMonster={pvmOmenMonster}
              customMonsters={gameConfig.customMonsters ?? []}
              pvmVictories={pvmVictories}
              playerCoins={safeProfile.coins}
              onStartPvmBattle={handleStartPvmBattle}
              onAbandonWithPenalty={handleAbandonPvmEncounter}
            />
          )}
        </AnimatePresence>
      </>
    );
  }

  return (
    <ArenaView
      arenaPitRef={arenaPitRef}
      vfxCanvasRef={vfxCanvasRef}
      opponentCardBoxRef={opponentCardBoxRef}
      playerCardBoxRef={playerCardBoxRef}
      playerDropZoneRef={playerDropZoneRef}
      systemOverride={gameConfig.systemOverride ?? DEFAULT_SYSTEM_OVERRIDE}
      opponent={opponent}
      player={player}
      turn={turn}
      playerAction={playerAction}
      opponentAction={opponentAction}
      isShaking={isShaking}
      isChromaticAberration={isChromaticAberration}
      activeArena={activeArena}
      arenaStatusNote={arenaStatusNote}
      scenarioTriggerBanner={scenarioTriggerBanner}
      isSkillWarpActive={isSkillWarpActive}
      isClashFlash={isClashFlash}
      isCritCrimsonFlash={isCritCrimsonFlash}
      currentPrediction={currentPrediction}
      studyCounterReason={studyCounterReason}
      opponentBurnDamage={opponentBurnDamage}
      opponentStunnedTurns={opponentStunnedTurns}
      activeMonster={activeMonster}
      oppHpHidden={oppHpHidden}
      battleMode={battleMode}
      matchResult={matchResult}
      turnBadgeText={turnBadgeText}
      isTimeDilation={isTimeDilation}
      opponentLockedIn={opponentLockedIn}
      oppDefeated={oppDefeated}
      playerDefeated={playerDefeated}
      critShockwaveId={critShockwaveId}
      opponentPop={opponentPop}
      playerEquipCard={playerEquipCard}
      playerTrapCard={playerTrapCard}
      opponentEquipCard={opponentEquipCard}
      opponentTrapCard={opponentTrapCard}
      revealOpponentTrap={revealOpponentTrap}
      playerStamina={playerStamina}
      playerMaxStamina={gameConfig.engine.maxStamina ?? 5}
      opponentStamina={opponentStamina}
      opponentMaxStamina={gameConfig.engine.maxStamina ?? 5}
      playerShieldShattered={playerShieldShattered}
      opponentShieldShattered={opponentShieldShattered}
      equipDrainActive={equipDrainActive}
      isHoveringPlayerZone={isHoveringPlayerZone}
      isDraggingSkill={isDraggingSkill}
      playerHpPct={playerHpPct}
      inMatchStatBuffs={inMatchStatBuffs}
      activeSummon={activeSummon}
      graveyardPulse={graveyardPulse}
      shieldImpactId={shieldImpactId}
      playerPop={playerPop}
      arenaPreview={arenaPreview}
      liveFleeChancePct={liveFleeChancePct}
      isDrawingCard={isDrawingCard}
      drawingCardPreview={drawingCardPreview}
      lastDrawnSkillId={lastDrawnSkillId}
      activatingSkillFlight={activatingSkillFlight}
      graveyardFlyingSkill={graveyardFlyingSkill}
      hand={hand}
      poppedSkillId={poppedSkillId}
      opponentStigmaBadges={opponentStigmaBadges}
      showPreBattleStigmaWarning={showPreBattleStigmaWarning}
      activeStigmaEvent={activeStigmaEvent}
      onDismissPreBattleWarning={() => setShowPreBattleStigmaWarning(false)}
      onDismissStigmaEvent={() => setActiveStigmaEvent(null)}
      pendingJudgment={pendingJudgment}
      alignment={alignment}
      battleRewards={battleRewards}
      skillLevelUpCount={skillLevelUpCount}
      monsterDropCard={monsterDropCard}
      earnedStoryGrant={earnedStoryGrant}
      isStoryBattle={Boolean(activeStoryChapterId)}
      storyClearSummary={storyClearSummary}
      storyDefeatPenalty={storyDefeatPenalty}
      showArenaForfeitConfirm={showArenaForfeitConfirm}
      playerCoins={playerProfile.coins}
      onArenaHubButtonClick={handleArenaHubButtonClick}
      onUnequipSlot={handleUnequipSlot}
      onSelectPlayerAction={setPlayerAction}
      onLockIn={handleLockIn}
      onEquipSkillCard={equipSkillCard}
      onSetPoppedSkillId={setPoppedSkillId}
      onSetIsDraggingSkill={setIsDraggingSkill}
      onUpdateHover={updateHover}
      onSkillDrop={handleSkillDrop}
      onResolveJudgment={handleResolveJudgment}
      onForgeGiantStory={handleForgeGiantStory}
      onPlayAgain={handlePlayAgain}
      onReturnToDashboard={handleReturnToDashboard}
      onSetShowArenaForfeitConfirm={setShowArenaForfeitConfirm}
      onConfirmArenaPvmForfeit={handleConfirmArenaPvmForfeit}
    />
  );
}
