import test from 'node:test';
import assert from 'node:assert/strict';
import {
  claimDailyScenarioReward,
  createDailyScenariosForDate,
  deriveAlignmentTitle,
  generateWeeklyBiography,
  incrementDailyScenarioProgress,
  INITIAL_ALIGNMENT_STATE,
  resolveJudgmentChoice,
} from './survivalSystem';

test('KILL shatters opponent NFT, awards 100% dropped coins, and grants The Butcher title on frequent kills', () => {
  let alignment = { ...INITIAL_ALIGNMENT_STATE };

  for (let i = 1; i <= 3; i++) {
    const res = resolveJudgmentChoice({
      alignment,
      opponent: { id: `opp-${i}`, name: `Rival ${i}`, level: i },
      droppedCoins: 300,
      marketFeeRate: 0.05,
      choice: 'kill',
      nowIso: '2026-12-02T10:00:00.000Z',
    });
    assert.equal(res.grossCoins, 300);
    assert.equal(res.taxDeducted, 15);
    assert.equal(res.netCoins, 285);
    assert.equal(res.nftDestroyed, true);
    assert.equal(res.killGain, 1);
    assert.equal(res.mercyGain, 0);
    alignment = res.nextAlignment;
  }

  assert.equal(alignment.kills, 3);
  assert.equal(alignment.mercies, 0);
  assert.equal(alignment.title, 'The Butcher');
  assert.deepEqual(alignment.shatteredNftIds, ['opp-3', 'opp-2', 'opp-1']);
});

test('SPARE keeps opponent alive, awards 50% dropped coins, grants Mercy points, and earns The Merciful title', () => {
  let alignment = { ...INITIAL_ALIGNMENT_STATE };

  for (let i = 1; i <= 3; i++) {
    const res = resolveJudgmentChoice({
      alignment,
      opponent: { id: `merc-${i}`, name: `Sparred ${i}`, level: 1 },
      droppedCoins: 300,
      marketFeeRate: 0.05,
      choice: 'spare',
      nowIso: '2026-12-02T10:00:00.000Z',
    });
    assert.equal(res.grossCoins, 150);
    assert.equal(res.taxDeducted, 7);
    assert.equal(res.netCoins, 143);
    assert.equal(res.nftDestroyed, false);
    assert.equal(res.mercyGain, 1);
    assert.equal(res.killGain, 0);
    alignment = res.nextAlignment;
  }

  assert.equal(alignment.mercies, 3);
  assert.equal(alignment.kills, 0);
  assert.equal(alignment.title, 'The Merciful');
  assert.equal(alignment.shatteredNftIds.length, 0);
});

test('deriveAlignmentTitle transitions cleanly between Butcher, Merciful, and balanced states', () => {
  assert.equal(deriveAlignmentTitle(0, 0), 'Scenario Survivor');
  assert.equal(deriveAlignmentTitle(2, 0), 'Bloodstained');
  assert.equal(deriveAlignmentTitle(3, 1), 'The Butcher');
  assert.equal(deriveAlignmentTitle(0, 2), 'Mercy-Bound');
  assert.equal(deriveAlignmentTitle(1, 3), 'The Merciful');
  assert.equal(deriveAlignmentTitle(4, 4), 'Scenario Survivor');
});

test('generateWeeklyBiography outputs System chronicles matching ruthless killer and merciful beacon archetypes', () => {
  const butcherBio = generateWeeklyBiography({
    alignment: {
      kills: 15,
      mercies: 1,
      title: 'The Butcher',
      shatteredNftIds: ['a', 'b'],
      recentJudgments: [],
    },
    wins: 16,
    losses: 2,
    pvmVictories: 4,
    dailyCompleted: 3,
    date: new Date('2026-12-02T10:00:00Z'),
  });
  assert.match(butcherBio.text, /ruthless killer/i);
  assert.match(butcherBio.text, /executed 15 opponents without hesitation/i);
  assert.match(butcherBio.text, /Constellations fear them/i);

  const mercifulBio = generateWeeklyBiography({
    alignment: {
      kills: 0,
      mercies: 10,
      title: 'The Merciful',
      shatteredNftIds: [],
      recentJudgments: [],
    },
    wins: 10,
    losses: 3,
    pvmVictories: 2,
    dailyCompleted: 5,
    date: new Date('2026-12-02T10:00:00Z'),
  });
  assert.match(mercifulBio.text, /beacon of hope/i);
  assert.match(mercifulBio.text, /spared 10 enemies/i);
  assert.match(mercifulBio.text, /mercy may be their downfall/i);
});

test('Daily Scenarios generate 3 date-keyed tasks, track live progress, and award single-claim rewards', () => {
  const dateKey = '2026-12-02';
  let state = createDailyScenariosForDate(dateKey);
  assert.equal(state.tasks.length, 3);

  const pvmTask = state.tasks.find((t) => t.kind === 'pvm_slays');
  assert.ok(pvmTask, 'Expected a PvM Daily Scenario task');

  state = incrementDailyScenarioProgress(state, 'pvm_slays', pvmTask.target, dateKey);
  const updatedTask = state.tasks.find((t) => t.id === pvmTask.id)!;
  assert.equal(updatedTask.progress, updatedTask.target);

  const claimRes = claimDailyScenarioReward(state, updatedTask.id);
  assert.equal(claimRes.ok, true);
  if (claimRes.ok) {
    assert.equal(claimRes.rewardCoins, updatedTask.rewardCoins);
    assert.equal(claimRes.rewardXp, updatedTask.rewardXp);
    assert.equal(claimRes.nextState.completedTotal, 1);

    const doubleClaim = claimDailyScenarioReward(claimRes.nextState, updatedTask.id);
    assert.equal(doubleClaim.ok, false);
  }
});
