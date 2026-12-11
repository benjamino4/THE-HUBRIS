import test from 'node:test';
import assert from 'node:assert/strict';
import {
  counterMoveForPrediction,
  predictPlayerMove,
} from './behaviorEngine';
import { PlayerTelemetryTurn } from '../types';

test('predictPlayerMove detects consecutive ATTACK aggression streak with high confidence', () => {
  const history: PlayerTelemetryTurn[] = [
    { turnNumber: 1, action: 'ATTACK', playedCard: true, reactionTime: 1100, playerHpPct: 95, opponentHpPct: 90, timestamp: '2026-01-01T00:00:00Z' },
    { turnNumber: 2, action: 'ATTACK', playedCard: true, reactionTime: 900, playerHpPct: 80, opponentHpPct: 65, timestamp: '2026-01-01T00:00:10Z' },
    { turnNumber: 3, action: 'ATTACK', playedCard: false, reactionTime: 850, playerHpPct: 60, opponentHpPct: 40, timestamp: '2026-01-01T00:00:20Z' },
    { turnNumber: 4, action: 'ATTACK', playedCard: true, reactionTime: 920, playerHpPct: 38, opponentHpPct: 22, timestamp: '2026-01-01T00:00:30Z' },
  ];

  const pred = predictPlayerMove(history);
  assert.equal(pred.predictedMove, 'ATTACK');
  assert.ok(pred.confidence >= 85);
  assert.match(pred.statement, /^I predict the player will ATTACK with \d+% confidence\.$/);
  assert.equal(counterMoveForPrediction(pred), 'GUARD');
  assert.ok(pred.aggressionScore >= 70);
});

test('predictPlayerMove detects hesitation and defensive GUARD bias', () => {
  const history: PlayerTelemetryTurn[] = [
    { turnNumber: 1, action: 'GUARD', playedCard: false, reactionTime: 5200, playerHpPct: 95, opponentHpPct: 95, timestamp: '2026-01-01T00:00:00Z' },
    { turnNumber: 2, action: 'GUARD', playedCard: true, reactionTime: 4900, playerHpPct: 85, opponentHpPct: 88, timestamp: '2026-01-01T00:00:10Z' },
    { turnNumber: 3, action: 'GUARD', playedCard: false, reactionTime: 5500, playerHpPct: 75, opponentHpPct: 80, timestamp: '2026-01-01T00:00:20Z' },
  ];

  const pred = predictPlayerMove(history);
  assert.equal(pred.predictedMove, 'GUARD');
  assert.equal(pred.isHesitating, true);
  assert.match(pred.hudWhisper, /hesitating/i);
  assert.equal(counterMoveForPrediction(pred), 'ATTACK');
  assert.ok(pred.cowardiceScore >= 60);
});
