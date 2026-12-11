import { PIONEER_GOD_TIER_REWARD_CARD, STORY_CAMPAIGN_CHAPTERS } from '../data/storyCampaign';
import { calculateMaxWil } from '../data/characters';
import {
  MonsterDefinition,
  SkillCardData,
  StoryCampaignState,
  StoryChapterDefinition,
  StoryChoiceOption,
  StoryDefeatPenalty,
} from '../types';

export const INITIAL_STORY_CAMPAIGN_STATE: StoryCampaignState = {
  unlockedChapterIds: [STORY_CAMPAIGN_CHAPTERS[0].id],
  completedChapterIds: [],
  activeChapterId: STORY_CAMPAIGN_CHAPTERS[0].id,
  sceneIndexByChapter: {
    [STORY_CAMPAIGN_CHAPTERS[0].id]: 0,
  },
  choicesByChapter: {},
  discoveredHiddenPieces: [],
  probabilityTension: 14,
  channelViewers: STORY_CAMPAIGN_CHAPTERS[0].baseViewers,
  fontScale: 'standard',
  epilogueSeenChapterIds: [],
  pioneerChapterIds: [],
  hasPioneerTitle: false,
  lastDefeatPenalty: null,
};

export function normalizeStoryCampaignState(
  raw?: Partial<StoryCampaignState> | null
): StoryCampaignState {
  if (!raw || typeof raw !== 'object') {
    return {
      ...INITIAL_STORY_CAMPAIGN_STATE,
      unlockedChapterIds: [...INITIAL_STORY_CAMPAIGN_STATE.unlockedChapterIds],
      completedChapterIds: [],
      sceneIndexByChapter: { ...INITIAL_STORY_CAMPAIGN_STATE.sceneIndexByChapter },
      choicesByChapter: {},
      discoveredHiddenPieces: [],
      epilogueSeenChapterIds: [],
      pioneerChapterIds: [],
      hasPioneerTitle: false,
      lastDefeatPenalty: null,
    };
  }

  const validChapterIds = new Set(STORY_CAMPAIGN_CHAPTERS.map((c) => c.id));
  const unlocked = Array.isArray(raw.unlockedChapterIds)
    ? raw.unlockedChapterIds.filter((id): id is string => typeof id === 'string' && validChapterIds.has(id))
    : [];
  if (!unlocked.includes(STORY_CAMPAIGN_CHAPTERS[0].id)) {
    unlocked.unshift(STORY_CAMPAIGN_CHAPTERS[0].id);
  }

  const completed = Array.isArray(raw.completedChapterIds)
    ? raw.completedChapterIds.filter((id): id is string => typeof id === 'string' && validChapterIds.has(id))
    : [];

  const activeId =
    typeof raw.activeChapterId === 'string' && unlocked.includes(raw.activeChapterId)
      ? raw.activeChapterId
      : unlocked[unlocked.length - 1] ?? STORY_CAMPAIGN_CHAPTERS[0].id;

  const sceneIndexByChapter: Record<string, number> = {};
  if (raw.sceneIndexByChapter && typeof raw.sceneIndexByChapter === 'object') {
    for (const chapter of STORY_CAMPAIGN_CHAPTERS) {
      const idx = raw.sceneIndexByChapter[chapter.id];
      if (typeof idx === 'number' && Number.isFinite(idx)) {
        sceneIndexByChapter[chapter.id] = Math.max(
          0,
          Math.min(chapter.scenes.length - 1, Math.floor(idx))
        );
      }
    }
  }

  const choicesByChapter: Record<string, Record<string, string>> = {};
  if (raw.choicesByChapter && typeof raw.choicesByChapter === 'object') {
    for (const [chapId, sceneMap] of Object.entries(raw.choicesByChapter)) {
      if (!validChapterIds.has(chapId) || !sceneMap || typeof sceneMap !== 'object') continue;
      choicesByChapter[chapId] = {};
      for (const [sceneId, choiceId] of Object.entries(sceneMap)) {
        if (typeof choiceId === 'string') {
          choicesByChapter[chapId][sceneId] = choiceId;
        }
      }
    }
  }

  const pioneerChapterIds = Array.isArray(raw.pioneerChapterIds)
    ? raw.pioneerChapterIds.filter((id): id is string => typeof id === 'string' && validChapterIds.has(id))
    : [];

  return {
    unlockedChapterIds: Array.from(new Set(unlocked)),
    completedChapterIds: Array.from(new Set(completed)),
    activeChapterId: activeId,
    sceneIndexByChapter,
    choicesByChapter,
    discoveredHiddenPieces: Array.isArray(raw.discoveredHiddenPieces)
      ? raw.discoveredHiddenPieces.filter((p): p is string => typeof p === 'string')
      : [],
    probabilityTension:
      typeof raw.probabilityTension === 'number' && Number.isFinite(raw.probabilityTension)
        ? Math.max(0, Math.min(100, Math.round(raw.probabilityTension)))
        : 14,
    channelViewers:
      typeof raw.channelViewers === 'number' && Number.isFinite(raw.channelViewers)
        ? Math.max(12, Math.round(raw.channelViewers))
        : STORY_CAMPAIGN_CHAPTERS[0].baseViewers,
    fontScale: raw.fontScale === 'large' ? 'large' : 'standard',
    epilogueSeenChapterIds: Array.isArray(raw.epilogueSeenChapterIds)
      ? raw.epilogueSeenChapterIds.filter((id): id is string => typeof id === 'string')
      : [],
    pioneerChapterIds: Array.from(new Set(pioneerChapterIds)),
    hasPioneerTitle: Boolean(raw.hasPioneerTitle) || pioneerChapterIds.length > 0,
    lastDefeatPenalty:
      raw.lastDefeatPenalty && typeof raw.lastDefeatPenalty.coinsLost === 'number'
        ? raw.lastDefeatPenalty
        : null,
  };
}

export function getStoryChapterById(
  chapterId?: string | null
): StoryChapterDefinition {
  return (
    STORY_CAMPAIGN_CHAPTERS.find((c) => c.id === chapterId) ??
    STORY_CAMPAIGN_CHAPTERS[0]
  );
}

export function getNextPendingStoryChapter(
  state: StoryCampaignState
): StoryChapterDefinition {
  const uncompletedUnlocked = STORY_CAMPAIGN_CHAPTERS.find(
    (c) =>
      state.unlockedChapterIds.includes(c.id) &&
      !state.completedChapterIds.includes(c.id)
  );
  if (uncompletedUnlocked) return uncompletedUnlocked;
  return getStoryChapterById(state.activeChapterId);
}

export function getSelectedChoicesForChapter(
  state: StoryCampaignState,
  chapterId: string
): StoryChoiceOption[] {
  const chapter = getStoryChapterById(chapterId);
  const chosenMap = state.choicesByChapter[chapterId] ?? {};
  const result: StoryChoiceOption[] = [];
  for (const scene of chapter.scenes) {
    const selectedId = chosenMap[scene.id];
    if (!selectedId || !scene.choices) continue;
    const match = scene.choices.find((opt) => opt.id === selectedId);
    if (match) result.push(match);
  }
  return result;
}

export function canAdvanceChapterScene(
  state: StoryCampaignState,
  chapterId: string
): { canAdvance: boolean; atFinalScene: boolean; needsChoice: boolean } {
  const chapter = getStoryChapterById(chapterId);
  const currentIdx = Math.min(
    chapter.scenes.length - 1,
    Math.max(0, state.sceneIndexByChapter[chapterId] ?? 0)
  );
  const scene = chapter.scenes[currentIdx];
  const hasChoices = Boolean(scene.choices && scene.choices.length > 0);
  const chosenId = state.choicesByChapter[chapterId]?.[scene.id];
  const needsChoice = hasChoices && !chosenId;
  const atFinalScene = currentIdx >= chapter.scenes.length - 1;
  return {
    canAdvance: !atFinalScene && !needsChoice,
    atFinalScene,
    needsChoice,
  };
}

export function advanceStoryScene(
  state: StoryCampaignState,
  chapterId: string,
  direction: 'next' | 'prev' = 'next'
): StoryCampaignState {
  const chapter = getStoryChapterById(chapterId);
  const currentIdx = Math.min(
    chapter.scenes.length - 1,
    Math.max(0, state.sceneIndexByChapter[chapterId] ?? 0)
  );
  if (direction === 'prev') {
    const nextIdx = Math.max(0, currentIdx - 1);
    return {
      ...state,
      activeChapterId: chapterId,
      sceneIndexByChapter: {
        ...state.sceneIndexByChapter,
        [chapterId]: nextIdx,
      },
    };
  }

  const check = canAdvanceChapterScene(state, chapterId);
  if (!check.canAdvance) return state;

  const nextIdx = Math.min(chapter.scenes.length - 1, currentIdx + 1);
  return {
    ...state,
    activeChapterId: chapterId,
    channelViewers: state.channelViewers + Math.round(chapter.baseViewers * 0.2),
    sceneIndexByChapter: {
      ...state.sceneIndexByChapter,
      [chapterId]: nextIdx,
    },
  };
}

export function applyStoryChoiceSelection(params: {
  state: StoryCampaignState;
  chapterId: string;
  sceneId: string;
  choiceId: string;
  playerCoins?: number;
}): {
  ok: true;
  nextState: StoryCampaignState;
  choice: StoryChoiceOption;
  alreadyChosen: boolean;
  coinDelta: number;
} | { ok: false; error: string } {
  const chapter = STORY_CAMPAIGN_CHAPTERS.find((c) => c.id === params.chapterId);
  if (!chapter) return { ok: false, error: 'Story chapter not found.' };
  const scene = chapter.scenes.find((s) => s.id === params.sceneId);
  if (!scene || !scene.choices) return { ok: false, error: 'Scene choice not found.' };
  const choice = scene.choices.find((opt) => opt.id === params.choiceId);
  if (!choice) return { ok: false, error: 'Choice option not found.' };

  if (
    typeof choice.coinDelta === 'number' &&
    choice.coinDelta < 0 &&
    typeof params.playerCoins === 'number' &&
    params.playerCoins < Math.abs(choice.coinDelta)
  ) {
    return {
      ok: false,
      error: `Requires ${Math.abs(choice.coinDelta)} Coins to pay this toll.`,
    };
  }

  const prevChoice = params.state.choicesByChapter[chapter.id]?.[scene.id];
  if (prevChoice) {
    return {
      ok: true,
      nextState: params.state,
      choice,
      alreadyChosen: true,
      coinDelta: 0,
    };
  }

  const nextHiddenPieces =
    choice.hiddenPieceLabel &&
    !params.state.discoveredHiddenPieces.includes(choice.hiddenPieceLabel)
      ? [...params.state.discoveredHiddenPieces, choice.hiddenPieceLabel]
      : params.state.discoveredHiddenPieces;

  const nextTension = Math.max(
    0,
    Math.min(100, params.state.probabilityTension + (choice.tensionDelta ?? 0))
  );

  const nextState: StoryCampaignState = {
    ...params.state,
    activeChapterId: chapter.id,
    choicesByChapter: {
      ...params.state.choicesByChapter,
      [chapter.id]: {
        ...(params.state.choicesByChapter[chapter.id] ?? {}),
        [scene.id]: choice.id,
      },
    },
    discoveredHiddenPieces: nextHiddenPieces,
    probabilityTension: nextTension,
    channelViewers:
      params.state.channelViewers + Math.max(15, Math.round(chapter.baseViewers * 0.45)),
  };

  return {
    ok: true,
    nextState,
    choice,
    alreadyChosen: false,
    coinDelta: choice.coinDelta ?? 0,
  };
}

export function buildStoryEncounterSetup(
  state: StoryCampaignState,
  chapterId: string
): {
  chapter: StoryChapterDefinition;
  monster: MonsterDefinition;
  playerBonusPwr: number;
  playerBonusShd: number;
  playerBonusWil: number;
  playerBonusStamina: number;
  appliedModifiers: string[];
} {
  const chapter = getStoryChapterById(chapterId);
  const selectedChoices = getSelectedChoicesForChapter(state, chapter.id);

  let enemyWilMultiplier = 1;
  let enemyPwrDelta = 0;
  let playerBonusStamina = 0;
  let playerBonusPwr = 0;
  let playerBonusShd = 0;
  let playerBonusWil = 0;
  const appliedModifiers: string[] = [];

  for (const choice of selectedChoices) {
    const mod = choice.bossModifier;
    if (!mod) continue;
    appliedModifiers.push(mod.label);
    if (typeof mod.enemyWilMultiplier === 'number') {
      enemyWilMultiplier *= mod.enemyWilMultiplier;
    }
    if (typeof mod.enemyPwrDelta === 'number') {
      enemyPwrDelta += mod.enemyPwrDelta;
    }
    if (typeof mod.playerBonusStamina === 'number') {
      playerBonusStamina += mod.playerBonusStamina;
    }
    if (typeof mod.playerBonusPwr === 'number') {
      playerBonusPwr += mod.playerBonusPwr;
    }
    if (typeof mod.playerBonusShd === 'number') {
      playerBonusShd += mod.playerBonusShd;
    }
    if (typeof mod.playerBonusWil === 'number') {
      playerBonusWil += mod.playerBonusWil;
    }
  }

  const adjustedStats = {
    pwr: Math.max(6, chapter.boss.stats.pwr + enemyPwrDelta),
    shd: chapter.boss.stats.shd,
    gui: chapter.boss.stats.gui,
    wil: Math.max(10, Math.round(chapter.boss.stats.wil * enemyWilMultiplier)),
  };
  const bossMaxWil = calculateMaxWil(adjustedStats.wil);

  const monster: MonsterDefinition = {
    id: chapter.boss.id,
    tier: chapter.boss.tier,
    difficultyLabel: `Chapter ${chapter.episodeNumber} · Story Boss`,
    hideStats: false,
    encounterWeight: 0,
    badOmenArenaId: chapter.boss.arenaId,
    rewardCoins: chapter.rewardCoins,
    rewardXp: chapter.rewardXp,
    dropRate: 0,
    aiBehavior: chapter.boss.primaryType === 'SHD' ? 'Defensive' : 'Tactical',
    character: {
      id: chapter.boss.id,
      name: chapter.boss.name,
      title: chapter.boss.title,
      level: chapter.boss.level,
      primaryType: chapter.boss.primaryType,
      variant: chapter.boss.variant,
      isMonster: true,
      monsterTier: chapter.boss.tier,
      hideStats: false,
      stats: adjustedStats,
      currentWil: bossMaxWil,
      maxWil: bossMaxWil,
      imageUrl: chapter.boss.portraitUrl,
      lore: chapter.boss.lore,
    },
    exclusiveSkills: chapter.boss.exclusiveSkills,
  };

  return {
    chapter,
    monster,
    playerBonusPwr,
    playerBonusShd,
    playerBonusWil,
    playerBonusStamina,
    appliedModifiers,
  };
}

export function computeStoryDefeatPenalty(params: {
  playerCoins: number;
  inventoryCards: SkillCardData[];
  activeDeckIds: string[];
}): {
  penalty: StoryDefeatPenalty;
  lostCardId: string | null;
} {
  const safeCoins = Math.max(0, Math.round(params.playerCoins));
  const coinsLost =
    safeCoins >= 50 ? Math.max(50, Math.round(safeCoins * 0.2)) : safeCoins;

  // Never drop total inventory below playable minimum (6 cards)
  let lostCard: SkillCardData | undefined;
  if (params.inventoryCards.length > 6) {
    const reserveCards = params.inventoryCards.filter(
      (c) => !params.activeDeckIds.includes(c.id)
    );
    lostCard = reserveCards[0] ?? params.inventoryCards[params.inventoryCards.length - 1];
  }

  const message = lostCard
    ? `Story Defeat Penalty: -${coinsLost.toLocaleString()} Coins (20%) & Shattered "${lostCard.name}"`
    : `Story Defeat Penalty: -${coinsLost.toLocaleString()} Coins (20%)`;

  return {
    penalty: {
      coinsLost,
      lostCardName: lostCard?.name,
      message,
    },
    lostCardId: lostCard?.id ?? null,
  };
}

export function createPioneerRewardCard(chapterNumber: number): SkillCardData {
  return {
    ...PIONEER_GOD_TIER_REWARD_CARD,
    id: `pioneer-god-ch-${chapterNumber}-${Date.now()}`,
    baseCardId: 'pioneer-archon-hollow-bell',
  };
}

export function resolveStoryChapterCompletion(params: {
  state: StoryCampaignState;
  chapterId: string;
  didWin: boolean;
  defeatPenalty?: StoryDefeatPenalty | null;
}): {
  nextState: StoryCampaignState;
  chapter: StoryChapterDefinition;
  firstTimeClear: boolean;
  unlockedNextChapter?: StoryChapterDefinition;
  rewardCoins: number;
  rewardXp: number;
  rewardCard?: SkillCardData;
} {
  const chapter = getStoryChapterById(params.chapterId);
  if (!params.didWin) {
    return {
      nextState: {
        ...params.state,
        probabilityTension: Math.min(100, params.state.probabilityTension + 8),
        lastDefeatPenalty: params.defeatPenalty ?? null,
      },
      chapter,
      firstTimeClear: false,
      rewardCoins: 0,
      rewardXp: 0,
    };
  }

  const alreadyCompleted = params.state.completedChapterIds.includes(chapter.id);
  const completedChapterIds = alreadyCompleted
    ? params.state.completedChapterIds
    : [...params.state.completedChapterIds, chapter.id];

  const currentIdx = STORY_CAMPAIGN_CHAPTERS.findIndex((c) => c.id === chapter.id);
  const nextChapter =
    currentIdx >= 0 && currentIdx + 1 < STORY_CAMPAIGN_CHAPTERS.length
      ? STORY_CAMPAIGN_CHAPTERS[currentIdx + 1]
      : undefined;

  const unlockedChapterIds = [...params.state.unlockedChapterIds];
  if (nextChapter && !unlockedChapterIds.includes(nextChapter.id)) {
    unlockedChapterIds.push(nextChapter.id);
  }

  const nextActiveChapterId =
    nextChapter && !alreadyCompleted ? nextChapter.id : params.state.activeChapterId;

  const rewardCard: SkillCardData | undefined =
    !alreadyCompleted && chapter.rewardCard
      ? {
          ...chapter.rewardCard,
          id: `story-card-${chapter.id}`,
          baseCardId: `story-card-${chapter.id}`,
        }
      : undefined;

  const nextState: StoryCampaignState = {
    ...params.state,
    completedChapterIds,
    unlockedChapterIds,
    activeChapterId: nextActiveChapterId,
    channelViewers: Math.max(
      params.state.channelViewers,
      nextChapter ? nextChapter.baseViewers : params.state.channelViewers + 350
    ),
    probabilityTension: Math.max(10, params.state.probabilityTension - 10),
    lastDefeatPenalty: null,
  };

  return {
    nextState,
    chapter,
    firstTimeClear: !alreadyCompleted,
    unlockedNextChapter: nextChapter && !alreadyCompleted ? nextChapter : undefined,
    rewardCoins: alreadyCompleted ? Math.round(chapter.rewardCoins * 0.25) : chapter.rewardCoins,
    rewardXp: alreadyCompleted ? Math.round(chapter.rewardXp * 0.35) : chapter.rewardXp,
    rewardCard,
  };
}
