import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_EQUIPPED_STIGMAS, STIGMA_CATALOG } from '../data/stigmas';
import {
  evaluateCombatStigmaTrigger,
  INITIAL_STIGMA_STATE,
  normalizeStigmaState,
  recordJudgmentStigmaFeat,
  recordMatchStigmaFeats,
  resolveOpponentStigmas,
  toggleEquipStigma,
} from './stigmaSystem';

test('Stigma catalog defines Cursed, Blessed, and Legendary types', () => {
  const types = new Set(STIGMA_CATALOG.map((s) => s.type));
  assert.ok(types.has('cursed'));
  assert.ok(types.has('blessed'));
  assert.ok(types.has('legendary'));
});

test('Stigmas unlock via rare achievements and enforce max 2 equipped limit', () => {
  let state = normalizeStigmaState(INITIAL_STIGMA_STATE);

  // Win with 1 WILL remaining unlocks Abyssal Hunger (cursed)
  const res1 = recordMatchStigmaFeats(state, {
    didWin: true,
    remainingWil: 1,
    blocksLanded: 5,
    trapReversals: 1,
  });
  state = res1.nextState;
  assert.ok(state.unlockedStigmaIds.includes('stigma-abyssal-hunger'));
  assert.ok(state.unlockedStigmaIds.includes('stigma-uriel-aegis'));
  assert.ok(state.unlockedStigmaIds.includes('stigma-chronos-fracture'));

  const eq1 = toggleEquipStigma(state, 'stigma-abyssal-hunger');
  assert.equal(eq1.ok, true);
  state = eq1.nextState;

  const eq2 = toggleEquipStigma(state, 'stigma-uriel-aegis');
  assert.equal(eq2.ok, true);
  state = eq2.nextState;
  assert.equal(state.equippedStigmaIds.length, MAX_EQUIPPED_STIGMAS);

  // Attempting to equip a 3rd Stigma must be rejected
  const eq3 = toggleEquipStigma(state, 'stigma-chronos-fracture');
  assert.equal(eq3.ok, false);
  assert.equal(eq3.nextState.equippedStigmaIds.length, MAX_EQUIPPED_STIGMAS);
});

test('Judgment Kills and Spares progress Stigma unlock feats cleanly', () => {
  let state = normalizeStigmaState(INITIAL_STIGMA_STATE);
  for (let i = 0; i < 3; i += 1) {
    state = recordJudgmentStigmaFeat(state, 'spare').nextState;
  }
  assert.ok(state.unlockedStigmaIds.includes('stigma-morning-star'));
});

test('Pre-battle Opponent Stigma badges expose icons/type ONLY without leaking effects', () => {
  const preview = resolveOpponentStigmas({
    opponentId: 'mon-calamity-wyrm',
    isMonster: true,
    monsterTier: 'Mythic',
  });
  assert.equal(preview.publicBadges.length, 2);
  for (const badge of preview.publicBadges) {
    assert.ok('iconKey' in badge && 'type' in badge);
    assert.equal('effectDescription' in badge, false);
  }
});

test('Stigma triggers automatically once when WILL falls below threshold or faces lethal blow', () => {
  const cursed = STIGMA_CATALOG.find((s) => s.id === 'stigma-abyssal-hunger')!;
  const noTrigger = evaluateCombatStigmaTrigger({
    owner: 'player',
    equippedStigmas: [cursed],
    consumedStigmaIds: [],
    currentWilBeforeHit: 10,
    projectedWilAfterHit: 8,
    maxWil: 10,
    shieldShattered: false,
  });
  assert.equal(noTrigger.triggered, null);

  const triggered = evaluateCombatStigmaTrigger({
    owner: 'player',
    equippedStigmas: [cursed],
    consumedStigmaIds: [],
    currentWilBeforeHit: 5,
    projectedWilAfterHit: 2,
    maxWil: 10,
    shieldShattered: false,
  });
  assert.equal(triggered.triggered?.id, cursed.id);
  assert.equal(triggered.event?.type, 'cursed');

  // Cannot trigger a second time in the same match once consumed
  const alreadyConsumed = evaluateCombatStigmaTrigger({
    owner: 'player',
    equippedStigmas: [cursed],
    consumedStigmaIds: [cursed.id],
    currentWilBeforeHit: 2,
    projectedWilAfterHit: 0,
    maxWil: 10,
    shieldShattered: false,
  });
  assert.equal(alreadyConsumed.triggered, null);
});
