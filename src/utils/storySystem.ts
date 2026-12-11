import { GIANT_STORIES, STORY_FRAGMENTS } from '../data/stories';
import {
  GiantStoryDefinition,
  GrantedFragmentRecord,
  MatchStoryTelemetry,
  PlayerStats,
  SkillCardData,
  StoryFragmentId,
  StoryState,
} from '../types';

export const INITIAL_STORY_STATE: StoryState = {
  fragmentCounts: {
    'frag-guarded': 0,
    'frag-merciless': 0,
    'frag-stigma-weaver': 0,
    'frag-vanguard': 0,
  },
  unlockedGiantStoryIds: [],
  recentGrants: [],
};

export function normalizeStoryState(raw?: Partial<StoryState> | null): StoryState {
  if (!raw || typeof raw !== 'object') {
    return {
      fragmentCounts: { ...INITIAL_STORY_STATE.fragmentCounts },
      unlockedGiantStoryIds: [],
      recentGrants: [],
    };
  }
  const rawCounts = raw.fragmentCounts ?? ({} as Partial<Record<StoryFragmentId, number>>);
  return {
    fragmentCounts: {
      'frag-guarded': Math.max(0, Math.floor(Number(rawCounts['frag-guarded']) || 0)),
      'frag-merciless': Math.max(0, Math.floor(Number(rawCounts['frag-merciless']) || 0)),
      'frag-stigma-weaver': Math.max(0, Math.floor(Number(rawCounts['frag-stigma-weaver']) || 0)),
      'frag-vanguard': Math.max(0, Math.floor(Number(rawCounts['frag-vanguard']) || 0)),
    },
    unlockedGiantStoryIds: Array.isArray(raw.unlockedGiantStoryIds)
      ? raw.unlockedGiantStoryIds.filter((id): id is string => typeof id === 'string')
      : [],
    recentGrants: Array.isArray(raw.recentGrants) ? raw.recentGrants.slice(0, 16) : [],
  };
}

export function evaluatePostMatchStoryFragment(telemetry: MatchStoryTelemetry): {
  fragmentId: StoryFragmentId;
  reason: string;
} | null {
  if (!telemetry.didWin) {
    return null;
  }

  const totalGuards = Math.max(telemetry.guardsUsed, telemetry.blocksLanded);
  if (totalGuards >= 5) {
    return {
      fragmentId: 'frag-guarded',
      reason: `Guarded ${totalGuards} times and endured the enemy onslaught`,
    };
  }

  if (telemetry.critsLanded >= 1) {
    return {
      fragmentId: 'frag-merciless',
      reason:
        telemetry.critsLanded === 1
          ? 'Landed a decisive Shield Shatter or Crit to seal victory'
          : `Landed ${telemetry.critsLanded} Critical strikes to shatter your foe`,
    };
  }

  if (
    telemetry.cursedCardsPlayed >= 1 ||
    telemetry.scenarioTriggered ||
    telemetry.skillsUsed >= 3
  ) {
    return {
      fragmentId: 'frag-stigma-weaver',
      reason: telemetry.scenarioTriggered
        ? 'Survived and conquered an active Hidden Scenario shift'
        : telemetry.cursedCardsPlayed >= 1
          ? 'Mastered forbidden Cursed Stigma probability in battle'
          : `Activated ${telemetry.skillsUsed} Skill Cards in a single clash`,
    };
  }

  return {
    fragmentId: 'frag-vanguard',
    reason: 'Claimed victory through direct Star Stream vanguard combat',
  };
}

export function grantStoryFragment(params: {
  state: StoryState;
  fragmentId: StoryFragmentId;
  reason: string;
  nowIso?: string;
}): {
  nextState: StoryState;
  grant: GrantedFragmentRecord;
  giantStory: GiantStoryDefinition;
  readyToUnlock: boolean;
} {
  const fragment = STORY_FRAGMENTS[params.fragmentId];
  const giantStory =
    GIANT_STORIES.find((g) => g.id === fragment.giantStoryId) ?? GIANT_STORIES[0];

  const prevCount = params.state.fragmentCounts[params.fragmentId] ?? 0;
  const newCount = prevCount + 1;

  const grant: GrantedFragmentRecord = {
    id: `fable-grant-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    fragmentId: params.fragmentId,
    fragmentName: fragment.name,
    reason: params.reason,
    newCount,
    requiredCount: giantStory.requiredCount,
    giantStoryId: giantStory.id,
    giantStoryTitle: giantStory.title,
    grantedAt: params.nowIso ?? new Date().toISOString(),
  };

  const nextState: StoryState = {
    ...params.state,
    fragmentCounts: {
      ...params.state.fragmentCounts,
      [params.fragmentId]: newCount,
    },
    recentGrants: [grant, ...params.state.recentGrants].slice(0, 16),
  };

  const alreadyUnlocked = params.state.unlockedGiantStoryIds.includes(giantStory.id);
  const readyToUnlock = !alreadyUnlocked && newCount >= giantStory.requiredCount;

  return {
    nextState,
    grant,
    giantStory,
    readyToUnlock,
  };
}

export function canForgeGiantStory(state: StoryState, giantStoryId: string): boolean {
  const story = GIANT_STORIES.find((g) => g.id === giantStoryId);
  if (!story) return false;
  if (state.unlockedGiantStoryIds.includes(story.id)) return false;
  const currentCount = state.fragmentCounts[story.requiredFragmentId] ?? 0;
  return currentCount >= story.requiredCount;
}

export function forgeGiantStory(
  state: StoryState,
  giantStoryId: string
):
  | {
      ok: true;
      nextState: StoryState;
      story: GiantStoryDefinition;
      unlockedSkillCard?: SkillCardData;
    }
  | {
      ok: false;
      error: string;
    } {
  const story = GIANT_STORIES.find((g) => g.id === giantStoryId);
  if (!story) {
    return { ok: false, error: 'Giant Story not found.' };
  }
  if (state.unlockedGiantStoryIds.includes(story.id)) {
    return { ok: false, error: `"${story.title}" is already awakened.` };
  }
  const currentCount = state.fragmentCounts[story.requiredFragmentId] ?? 0;
  if (currentCount < story.requiredCount) {
    const fragmentName = STORY_FRAGMENTS[story.requiredFragmentId].name;
    return {
      ok: false,
      error: `Collect ${story.requiredCount - currentCount} more "${fragmentName}" fragments (${currentCount}/${story.requiredCount}).`,
    };
  }

  const nextState: StoryState = {
    ...state,
    unlockedGiantStoryIds: [...state.unlockedGiantStoryIds, story.id],
  };

  const unlockedSkillCard: SkillCardData | undefined = story.rewardSkillCard
    ? {
        ...story.rewardSkillCard,
        id: `fable-card-${story.id}`,
        baseCardId: `fable-card-${story.id}`,
      }
    : undefined;

  return {
    ok: true,
    nextState,
    story,
    unlockedSkillCard,
  };
}

export function computeGiantStoryStatBonuses(
  unlockedGiantStoryIds: string[]
): PlayerStats {
  const totals: PlayerStats = { pwr: 0, shd: 0, gui: 0, wil: 0 };
  for (const storyId of unlockedGiantStoryIds) {
    const story = GIANT_STORIES.find((g) => g.id === storyId);
    if (!story?.statBuff) continue;
    totals.pwr += story.statBuff.pwr ?? 0;
    totals.shd += story.statBuff.shd ?? 0;
    totals.gui += story.statBuff.gui ?? 0;
    totals.wil += story.statBuff.wil ?? 0;
  }
  return totals;
}

export function getReadyGiantStoryCount(state: StoryState): number {
  return GIANT_STORIES.filter((g) => canForgeGiantStory(state, g.id)).length;
}
