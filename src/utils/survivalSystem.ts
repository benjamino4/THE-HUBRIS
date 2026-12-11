import {
  AlignmentState,
  AlignmentTitle,
  Character,
  DailyScenarioKind,
  DailyScenarioState,
  DailyScenarioTask,
  JudgmentChoice,
  JudgmentRecord,
  WeeklyBiography,
} from '../types';
import { calculateMarketFee } from './marketEconomy';

export const BUTCHER_THRESHOLD = 3;
export const MERCIFUL_THRESHOLD = 3;

export const INITIAL_ALIGNMENT_STATE: AlignmentState = {
  kills: 0,
  mercies: 0,
  title: 'Scenario Survivor',
  shatteredNftIds: [],
  recentJudgments: [],
};

export function deriveAlignmentTitle(kills: number, mercies: number): AlignmentTitle {
  const safeKills = Math.max(0, Math.floor(kills));
  const safeMercies = Math.max(0, Math.floor(mercies));

  if (safeKills >= BUTCHER_THRESHOLD && safeKills > safeMercies) {
    return 'The Butcher';
  }
  if (safeMercies >= MERCIFUL_THRESHOLD && safeMercies > safeKills) {
    return 'The Merciful';
  }
  if (safeKills > safeMercies) {
    return 'Bloodstained';
  }
  if (safeMercies > safeKills) {
    return 'Mercy-Bound';
  }
  return 'Scenario Survivor';
}

export function resolveJudgmentChoice(params: {
  alignment: AlignmentState;
  opponent: Pick<Character, 'id' | 'name' | 'level'>;
  droppedCoins: number;
  marketFeeRate: number;
  choice: JudgmentChoice;
  nowIso?: string;
}): {
  nextAlignment: AlignmentState;
  grossCoins: number;
  taxDeducted: number;
  netCoins: number;
  mercyGain: number;
  killGain: number;
  nftDestroyed: boolean;
  record: JudgmentRecord;
} {
  const safeDropped = Math.max(0, Math.round(params.droppedCoins));
  const isKill = params.choice === 'kill';
  const grossCoins = isKill ? safeDropped : Math.floor(safeDropped * 0.5);
  const taxDeducted = calculateMarketFee(grossCoins, params.marketFeeRate);
  const netCoins = Math.max(0, grossCoins - taxDeducted);

  const nextKills = params.alignment.kills + (isKill ? 1 : 0);
  const nextMercies = params.alignment.mercies + (isKill ? 0 : 1);
  const nextTitle = deriveAlignmentTitle(nextKills, nextMercies);
  const nextShattered =
    isKill && !params.alignment.shatteredNftIds.includes(params.opponent.id)
      ? [params.opponent.id, ...params.alignment.shatteredNftIds]
      : params.alignment.shatteredNftIds;

  const decidedAt = params.nowIso ?? new Date().toISOString();
  const record: JudgmentRecord = {
    id: `jdg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    opponentId: params.opponent.id,
    opponentName: params.opponent.name,
    opponentLevel: params.opponent.level,
    choice: params.choice,
    coinsAwarded: netCoins,
    nftDestroyed: isKill,
    decidedAt,
  };

  return {
    nextAlignment: {
      kills: nextKills,
      mercies: nextMercies,
      title: nextTitle,
      shatteredNftIds: nextShattered,
      recentJudgments: [record, ...params.alignment.recentJudgments].slice(0, 12),
    },
    grossCoins,
    taxDeducted,
    netCoins,
    mercyGain: isKill ? 0 : 1,
    killGain: isKill ? 1 : 0,
    nftDestroyed: isKill,
    record,
  };
}

export function getWeekSeasonInfo(date: Date = new Date()): {
  weekKey: string;
  seasonLabel: string;
} {
  const utc = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((utc.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  const paddedWeek = String(weekNo).padStart(2, '0');
  const weekKey = `${utc.getUTCFullYear()}-W${paddedWeek}`;
  return {
    weekKey,
    seasonLabel: `SEASON WEEK ${paddedWeek} · STAR STREAM CHRONICLE`,
  };
}

export function generateWeeklyBiography(params: {
  alignment: AlignmentState;
  wins: number;
  losses: number;
  pvmVictories: number;
  dailyCompleted: number;
  date?: Date;
  nowIso?: string;
}): WeeklyBiography {
  const { kills, mercies, title, shatteredNftIds } = params.alignment;
  const { weekKey, seasonLabel } = getWeekSeasonInfo(params.date ?? new Date());
  const generatedAt = params.nowIso ?? new Date().toISOString();
  const oppWord = (n: number) => (n === 1 ? 'opponent' : 'opponents');
  const enemyWord = (n: number) => (n === 1 ? 'enemy' : 'enemies');

  let headline = 'UNWRITTEN INCARNATION';
  let text =
    'A newly awakened Contender wandering the early scenarios. Neither blood nor mercy stains their record yet.';

  if (title === 'The Butcher' || (kills > mercies && kills >= BUTCHER_THRESHOLD)) {
    headline = 'CONSTELLATION DREAD // THE BUTCHER';
    text = `This player is a ruthless killer. They have executed ${kills} ${oppWord(kills)} without hesitation. The Constellations fear them.`;
    if (shatteredNftIds.length > 0 || params.pvmVictories > 0) {
      text += ` (${shatteredNftIds.length} Contender NFT${shatteredNftIds.length === 1 ? '' : 's'} shattered · ${params.pvmVictories} PvM monsters slain.)`;
    }
  } else if (title === 'The Merciful' || (mercies > kills && mercies >= MERCIFUL_THRESHOLD)) {
    headline = 'STAR STREAM LANTERN // THE MERCIFUL';
    text = `This player is a beacon of hope. They have spared ${mercies} ${enemyWord(mercies)}, but their mercy may be their downfall.`;
    if (params.dailyCompleted > 0) {
      text += ` (${params.dailyCompleted} Daily Scenario${params.dailyCompleted === 1 ? '' : 's'} cleared without losing their humanity.)`;
    }
  } else if (kills > mercies) {
    headline = 'BLOODSTAINED DUELIST';
    text = `This player chose execution over clemency, shattering ${kills} defeated ${oppWord(kills)} to claim full Coin spoils. One more step toward cruelty will seal their fame as The Butcher.`;
  } else if (mercies > kills) {
    headline = 'MERCY-BOUND SURVIVOR';
    text = `This player lowered their blade and spared ${mercies} fallen ${enemyWord(mercies)}, sacrificing half their spoils for Karma. The Constellations watch closely to see if hope survives.`;
  } else if (kills > 0 && kills === mercies) {
    headline = 'SCALES OF THE FOURTH WALL';
    text = `This player walks the razor edge between salvation and slaughter—having executed ${kills} and spared ${mercies} ${oppWord(mercies)} across ${params.wins} victories and ${params.losses} defeats.`;
  } else if (params.wins > 0 || params.pvmVictories > 0 || params.dailyCompleted > 0) {
    headline = 'SCENARIO SURVIVOR';
    text = `This player has survived ${params.wins} Arena clashes, felled ${params.pvmVictories} PvM horrors, and cleared ${params.dailyCompleted} Daily Scenarios while keeping their final judgment blade steady.`;
  }

  return {
    weekKey,
    seasonLabel,
    headline,
    text,
    generatedAt,
  };
}

export function getDateKey(date: Date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

interface DailyTemplate {
  code: string;
  title: string;
  description: string;
  kind: DailyScenarioKind;
  target: number;
  rewardCoins: number;
  rewardXp: number;
}

const DAILY_DUEL_TEMPLATES: DailyTemplate[] = [
  {
    code: 'DAILY #01',
    title: 'Proof of Worth',
    description: 'Defeat 1 Contender in a PVP Duel.',
    kind: 'pvp_wins',
    target: 1,
    rewardCoins: 180,
    rewardXp: 70,
  },
  {
    code: 'DAILY #01',
    title: 'The Verdict Blade',
    description: 'Pass Judgment (Kill or Spare) on 1 defeated rival.',
    kind: 'judgments',
    target: 1,
    rewardCoins: 200,
    rewardXp: 80,
  },
];

const DAILY_PVM_TEMPLATES: DailyTemplate[] = [
  {
    code: 'DAILY #02',
    title: 'Purge the Rift',
    description: 'Slay 1 Monster in PvM Hunt mode.',
    kind: 'pvm_slays',
    target: 1,
    rewardCoins: 220,
    rewardXp: 90,
  },
  {
    code: 'DAILY #02',
    title: 'Bad Omen Hunter',
    description: 'Survive and defeat 2 PvM Monster encounters.',
    kind: 'pvm_slays',
    target: 2,
    rewardCoins: 360,
    rewardXp: 140,
  },
];

const DAILY_TACTICAL_TEMPLATES: DailyTemplate[] = [
  {
    code: 'DAILY #03',
    title: 'Stigma Resonance',
    description: 'Activate 3 Skill Cards during Arena clashes.',
    kind: 'skill_uses',
    target: 3,
    rewardCoins: 160,
    rewardXp: 65,
  },
  {
    code: 'DAILY #03',
    title: 'Dokkaebi Patronage',
    description: 'Rip open 1 Dokkaebi Bag Skill Pack in the Store.',
    kind: 'pack_opens',
    target: 1,
    rewardCoins: 190,
    rewardXp: 75,
  },
];

function hashDateKey(dateKey: string): number {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function createDailyScenariosForDate(
  dateKey: string = getDateKey(),
  completedTotal = 0
): DailyScenarioState {
  const seed = hashDateKey(dateKey);
  const duelTpl = DAILY_DUEL_TEMPLATES[seed % DAILY_DUEL_TEMPLATES.length];
  const pvmTpl = DAILY_PVM_TEMPLATES[(seed >> 1) % DAILY_PVM_TEMPLATES.length];
  const tactTpl = DAILY_TACTICAL_TEMPLATES[(seed >> 2) % DAILY_TACTICAL_TEMPLATES.length];

  const tasks: DailyScenarioTask[] = [duelTpl, pvmTpl, tactTpl].map((tpl, idx) => ({
    id: `daily-${dateKey}-${idx + 1}-${tpl.kind}`,
    code: tpl.code,
    title: tpl.title,
    description: tpl.description,
    kind: tpl.kind,
    target: tpl.target,
    progress: 0,
    rewardCoins: tpl.rewardCoins,
    rewardXp: tpl.rewardXp,
    claimed: false,
  }));

  return {
    dateKey,
    tasks,
    completedTotal: Math.max(0, completedTotal),
  };
}

export function syncDailyScenarioDate(
  state: DailyScenarioState,
  currentDateKey: string = getDateKey()
): DailyScenarioState {
  if (state.dateKey === currentDateKey && Array.isArray(state.tasks) && state.tasks.length > 0) {
    return state;
  }
  return createDailyScenariosForDate(currentDateKey, state.completedTotal ?? 0);
}

export function incrementDailyScenarioProgress(
  state: DailyScenarioState,
  kind: DailyScenarioKind,
  amount = 1,
  currentDateKey: string = getDateKey()
): DailyScenarioState {
  const synced = syncDailyScenarioDate(state, currentDateKey);
  const step = Math.max(1, Math.floor(amount));
  let changed = false;

  const tasks = synced.tasks.map((task) => {
    if (task.kind !== kind || task.claimed || task.progress >= task.target) {
      return task;
    }
    changed = true;
    return {
      ...task,
      progress: Math.min(task.target, task.progress + step),
    };
  });

  return changed ? { ...synced, tasks } : synced;
}

export function claimDailyScenarioReward(
  state: DailyScenarioState,
  taskId: string
):
  | {
      ok: true;
      nextState: DailyScenarioState;
      rewardCoins: number;
      rewardXp: number;
      taskTitle: string;
    }
  | {
      ok: false;
      error: string;
    } {
  const target = state.tasks.find((t) => t.id === taskId);
  if (!target) {
    return { ok: false, error: 'Daily scenario not found.' };
  }
  if (target.claimed) {
    return { ok: false, error: 'Reward already claimed today.' };
  }
  if (target.progress < target.target) {
    return { ok: false, error: 'Clear the scenario objective before claiming.' };
  }

  return {
    ok: true,
    nextState: {
      ...state,
      completedTotal: (state.completedTotal ?? 0) + 1,
      tasks: state.tasks.map((t) =>
        t.id === taskId ? { ...t, claimed: true } : t
      ),
    },
    rewardCoins: target.rewardCoins,
    rewardXp: target.rewardXp,
    taskTitle: target.title,
  };
}
