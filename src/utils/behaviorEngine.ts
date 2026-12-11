import {
  CombatAction,
  PlayerBehaviorProfile,
  PlayerPredictionResult,
  PlayerTelemetryTurn,
} from '../types';

function clampPct(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(100, Math.round(n)));
}

export function predictPlayerMove(
  history: PlayerTelemetryTurn[]
): PlayerPredictionResult {
  const window = Array.isArray(history) ? history.slice(-5) : [];

  if (window.length === 0) {
    return {
      predictedMove: 'ATTACK',
      confidence: 55,
      statement: 'I predict the player will ATTACK with 55% confidence.',
      aggressionScore: 52,
      cowardiceScore: 28,
      bluffRate: 18,
      panicReaction: 20,
      predictabilityScore: 45,
      avgReactionTimeMs: 2400,
      isHesitating: false,
      hudWhisper:
        '[System Analysis: Awaiting opening telemetry. Predictability: Baseline. Watch for early strike.]',
    };
  }

  let attackScore = 0;
  let guardScore = 0;
  let totalWeight = 0;

  let aggressionPoints = 0;
  let cowardicePoints = 0;
  let panicPoints = 0;
  let bluffPoints = 0;
  let switches = 0;
  let totalReaction = 0;

  for (let i = 0; i < window.length; i += 1) {
    const turn = window[i];
    // More recent turns carry heavier tactical weight
    const weight = i + 1;
    totalWeight += weight;

    const reaction = Math.max(200, Math.min(30000, turn.reactionTime || 2000));
    totalReaction += reaction;

    if (turn.action === 'ATTACK') {
      attackScore += weight;
      aggressionPoints += turn.playerHpPct <= 45 ? 26 : 19;
      if (reaction < 1800) aggressionPoints += 5;
      if (turn.playerHpPct <= 35 && turn.playedCard) bluffPoints += 16;
    } else if (turn.action === 'GUARD') {
      guardScore += weight;
      cowardicePoints += turn.playerHpPct >= 65 ? 24 : 16;
      if (reaction < 1300 && turn.playerHpPct <= 50) panicPoints += 24;
      if (turn.playedCard && turn.playerHpPct >= 65) bluffPoints += 14;
    } else if (turn.action === 'FLEE') {
      guardScore += weight * 0.9;
      cowardicePoints += 28;
      panicPoints += 28;
    }

    if (i > 0 && window[i - 1].action !== turn.action) {
      switches += 1;
    }
  }

  const avgReactionTimeMs = Math.round(totalReaction / window.length);
  const latest = window[window.length - 1];
  const isHesitating =
    avgReactionTimeMs >= 4200 || (latest.reactionTime || 0) >= 4800;

  // Detect consecutive streak on latest move
  let streak = 1;
  for (let i = window.length - 2; i >= 0; i -= 1) {
    if (window[i].action === latest.action) {
      streak += 1;
    } else {
      break;
    }
  }

  const rawAggression = clampPct((aggressionPoints / window.length) * 4.2);
  const rawCowardice = clampPct((cowardicePoints / window.length) * 3.8);
  const panicReaction = clampPct(
    (panicPoints / window.length) * 3.5 +
      (latest.playerHpPct <= 35 && latest.reactionTime < 1500 ? 28 : 0)
  );

  const switchRatio =
    window.length > 1 ? switches / (window.length - 1) : 0.25;
  const predictabilityScore = clampPct(
    100 - switchRatio * 55 + (streak >= 3 ? 22 : streak === 2 ? 10 : -8)
  );
  const bluffRate = clampPct(
    switchRatio * 52 + (bluffPoints / window.length) * 2.2
  );

  // Predicted next move combines weighted frequency + strong streak momentum
  let effectiveAttack = attackScore / Math.max(1, totalWeight);
  let effectiveGuard = guardScore / Math.max(1, totalWeight);

  if (streak >= 3) {
    if (latest.action === 'ATTACK') effectiveAttack += 0.35;
    if (latest.action === 'GUARD') effectiveGuard += 0.35;
  }
  if (latest.playerHpPct <= 28 && rawCowardice >= 55) {
    effectiveGuard += 0.15;
  }

  const predictedMove: 'ATTACK' | 'GUARD' =
    effectiveAttack >= effectiveGuard ? 'ATTACK' : 'GUARD';

  const winnerShare =
    Math.max(effectiveAttack, effectiveGuard) /
    Math.max(0.01, effectiveAttack + effectiveGuard);
  const confidence = Math.max(
    52,
    Math.min(
      97,
      Math.round(52 + (winnerShare - 0.5) * 62 + Math.min(3, streak - 1) * 8)
    )
  );

  const statement = `I predict the player will ${predictedMove} with ${confidence}% confidence.`;

  const predictabilityLabel =
    predictabilityScore >= 72
      ? 'High'
      : predictabilityScore >= 46
        ? 'Moderate'
        : 'Low';

  let hudWhisper: string;
  if (isHesitating) {
    hudWhisper = `[System Analysis: Player is hesitating. Predictability: ${predictabilityLabel}. ${
      predictedMove === 'GUARD' ? 'Prepare Shield-Breaker.' : 'Strike now.'
    }]`;
  } else if (panicReaction >= 60) {
    hudWhisper = `[System Analysis: Elevated panic telemetry (${Math.round(
      avgReactionTimeMs
    )}ms). Predictability: ${predictabilityLabel}. Press the advantage.]`;
  } else if (rawAggression >= 70) {
    hudWhisper = `[System Analysis: Relentless aggression (${confidence}% ${predictedMove}). Counter-guard primed.]`;
  } else {
    hudWhisper = `[System Analysis: Target locked — ${confidence}% likely to ${predictedMove}. Predictability: ${predictabilityLabel}.]`;
  }

  return {
    predictedMove,
    confidence,
    statement,
    aggressionScore: rawAggression,
    cowardiceScore: rawCowardice,
    bluffRate,
    panicReaction,
    predictabilityScore,
    avgReactionTimeMs,
    isHesitating,
    hudWhisper,
  };
}

export function counterMoveForPrediction(
  prediction: PlayerPredictionResult
): 'ATTACK' | 'GUARD' {
  return prediction.predictedMove === 'ATTACK' ? 'GUARD' : 'ATTACK';
}

export function formatReactionTime(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return '0.0s';
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

export function createSeededActivePlayers(): PlayerBehaviorProfile[] {
  const now = Date.now();
  const isoOffset = (secsAgo: number) =>
    new Date(now - secsAgo * 1000).toISOString();

  return [
    {
      playerId: 'npc-yoo-joonghyuk',
      playerName: 'Yoo_Joonghyuk',
      level: 14,
      status: 'In Arena',
      lastUpdatedAt: isoOffset(18),
      history: [
        { turnNumber: 1, action: 'ATTACK', playedCard: true, cardName: 'Crimson Slash', reactionTime: 950, playerHpPct: 100, opponentHpPct: 100, timestamp: isoOffset(90) },
        { turnNumber: 2, action: 'ATTACK', playedCard: true, cardName: 'Black Flame Burst', reactionTime: 1100, playerHpPct: 86, opponentHpPct: 68, timestamp: isoOffset(70) },
        { turnNumber: 3, action: 'ATTACK', playedCard: false, reactionTime: 820, playerHpPct: 72, opponentHpPct: 45, timestamp: isoOffset(45) },
        { turnNumber: 4, action: 'ATTACK', playedCard: true, cardName: 'Breaker Cleave', reactionTime: 880, playerHpPct: 60, opponentHpPct: 24, timestamp: isoOffset(18) },
      ],
    },
    {
      playerId: 'npc-han-sooyoung',
      playerName: 'Han_Sooyoung',
      level: 11,
      status: 'Online',
      lastUpdatedAt: isoOffset(42),
      history: [
        { turnNumber: 1, action: 'GUARD', playedCard: true, cardName: 'Smoke Veil', reactionTime: 5100, playerHpPct: 100, opponentHpPct: 100, timestamp: isoOffset(160) },
        { turnNumber: 2, action: 'ATTACK', playedCard: true, cardName: 'Phantom Fang', reactionTime: 4600, playerHpPct: 92, opponentHpPct: 84, timestamp: isoOffset(120) },
        { turnNumber: 3, action: 'GUARD', playedCard: false, reactionTime: 5400, playerHpPct: 74, opponentHpPct: 70, timestamp: isoOffset(80) },
        { turnNumber: 4, action: 'GUARD', playedCard: true, cardName: 'Abyssal Ward', reactionTime: 4950, playerHpPct: 68, opponentHpPct: 66, timestamp: isoOffset(42) },
      ],
    },
    {
      playerId: 'npc-jung-heewon',
      playerName: 'Jung_Heewon',
      level: 12,
      status: 'Observing',
      lastUpdatedAt: isoOffset(75),
      history: [
        { turnNumber: 1, action: 'ATTACK', playedCard: false, reactionTime: 1650, playerHpPct: 100, opponentHpPct: 100, timestamp: isoOffset(210) },
        { turnNumber: 2, action: 'GUARD', playedCard: true, cardName: 'Aegis of Judgment', reactionTime: 2900, playerHpPct: 78, opponentHpPct: 75, timestamp: isoOffset(165) },
        { turnNumber: 3, action: 'ATTACK', playedCard: true, cardName: 'Crimson Slash', reactionTime: 1400, playerHpPct: 48, opponentHpPct: 50, timestamp: isoOffset(120) },
        { turnNumber: 4, action: 'GUARD', playedCard: false, reactionTime: 1050, playerHpPct: 32, opponentHpPct: 41, timestamp: isoOffset(75) },
      ],
    },
  ];
}
