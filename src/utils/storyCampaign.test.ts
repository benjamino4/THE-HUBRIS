import test from 'node:test';
import assert from 'node:assert/strict';
import { STARTER_INVENTORY } from '../data/skills';
import { STORY_CAMPAIGN_CHAPTERS } from '../data/storyCampaign';
import {
  advanceStoryScene,
  applyStoryChoiceSelection,
  buildStoryEncounterSetup,
  canAdvanceChapterScene,
  computeStoryDefeatPenalty,
  createPioneerRewardCard,
  INITIAL_STORY_CAMPAIGN_STATE,
  normalizeStoryCampaignState,
  resolveStoryChapterCompletion,
} from './storyCampaign';

test('INITIAL_STORY_CAMPAIGN_STATE unlocks Chapter 1 only and starts with original Line 09 lore', () => {
  assert.equal(STORY_CAMPAIGN_CHAPTERS.length, 5);
  assert.deepEqual(INITIAL_STORY_CAMPAIGN_STATE.unlockedChapterIds, [
    'story-ep-1',
  ]);
  assert.equal(INITIAL_STORY_CAMPAIGN_STATE.activeChapterId, 'story-ep-1');
  assert.equal(STORY_CAMPAIGN_CHAPTERS[0].title, 'Chapter 1: The Abyssal Train');
  assert.equal(STORY_CAMPAIGN_CHAPTERS[4].boss.stats.wil, 500);
  assert.equal(STORY_CAMPAIGN_CHAPTERS[4].boss.stats.pwr, 50);
});

test('advancing Chapter 1 pauses at Scene 2 until player makes a branching dilemma choice and enforces coin gating', () => {
  let state = normalizeStoryCampaignState(INITIAL_STORY_CAMPAIGN_STATE);

  const s1Check = canAdvanceChapterScene(state, 'story-ep-1');
  assert.equal(s1Check.canAdvance, true);
  assert.equal(s1Check.needsChoice, false);
  state = advanceStoryScene(state, 'story-ep-1', 'next');
  assert.equal(state.sceneIndexByChapter['story-ep-1'], 1);

  const s2BeforeChoice = canAdvanceChapterScene(state, 'story-ep-1');
  assert.equal(s2BeforeChoice.canAdvance, false);
  assert.equal(s2BeforeChoice.needsChoice, true);

  // Attempting to Save the Stranger (-50 Coins) with only 20 Coins fails cleanly
  const poorAttempt = applyStoryChoiceSelection({
    state,
    chapterId: 'story-ep-1',
    sceneId: 'ep1-s2',
    choiceId: 'ep1-c-save-stranger',
    playerCoins: 20,
  });
  assert.equal(poorAttempt.ok, false);

  // With sufficient Coins, saving the stranger deducts 50 Coins and grants Emerald Halo + Mercy
  const choiceRes = applyStoryChoiceSelection({
    state,
    chapterId: 'story-ep-1',
    sceneId: 'ep1-s2',
    choiceId: 'ep1-c-save-stranger',
    playerCoins: 150,
  });
  assert.equal(choiceRes.ok, true);
  if (choiceRes.ok) {
    state = choiceRes.nextState;
    assert.equal(choiceRes.coinDelta, -50);
    assert.equal(choiceRes.choice.grantStigmaId, 'stigma-uriel-aegis');
    assert.equal(choiceRes.choice.alignmentShift, 'mercy');

    // Duplicate selection of same scene is idempotent
    const repeatRes = applyStoryChoiceSelection({
      state,
      chapterId: 'story-ep-1',
      sceneId: 'ep1-s2',
      choiceId: 'ep1-c-sacrifice-stranger',
      playerCoins: 100,
    });
    assert.equal(repeatRes.ok, true);
    if (repeatRes.ok) {
      assert.equal(repeatRes.alreadyChosen, true);
      assert.equal(repeatRes.coinDelta, 0);
    }
  }

  const s2AfterChoice = canAdvanceChapterScene(state, 'story-ep-1');
  assert.equal(s2AfterChoice.canAdvance, true);
  state = advanceStoryScene(state, 'story-ep-1', 'next');
  assert.equal(state.sceneIndexByChapter['story-ep-1'], 2);

  const finalCheck = canAdvanceChapterScene(state, 'story-ep-1');
  assert.equal(finalCheck.atFinalScene, true);
});

test('buildStoryEncounterSetup applies Butcher and Mercy modifiers accurately', () => {
  let state = normalizeStoryCampaignState(INITIAL_STORY_CAMPAIGN_STATE);
  state = advanceStoryScene(state, 'story-ep-1', 'next');
  const choiceRes = applyStoryChoiceSelection({
    state,
    chapterId: 'story-ep-1',
    sceneId: 'ep1-s2',
    choiceId: 'ep1-c-sacrifice-stranger',
    playerCoins: 0,
  });
  assert.equal(choiceRes.ok, true);
  if (!choiceRes.ok) return;
  state = choiceRes.nextState;

  const setup = buildStoryEncounterSetup(state, 'story-ep-1');
  assert.equal(setup.monster.character.name, 'The Hollow Conductor');
  assert.equal(setup.playerBonusPwr, 7);
  assert.equal(setup.playerBonusWil, 10);
  assert.equal(setup.appliedModifiers.length, 1);
  assert.equal(setup.monster.character.stats.pwr, 18); // 15 base + 3 enraged
});

test('defeat penalty forfeits 20% Coins and shatters 1 reserve card when inventory > 6', () => {
  const extraCard = {
    ...STARTER_INVENTORY[0],
    id: 'extra-reserve-card',
    name: 'Reserve Ash Blade',
  };
  const inventory = [...STARTER_INVENTORY, extraCard];
  const deckIds = STARTER_INVENTORY.map((c) => c.id);

  const { penalty, lostCardId } = computeStoryDefeatPenalty({
    playerCoins: 1000,
    inventoryCards: inventory,
    activeDeckIds: deckIds,
  });

  assert.equal(penalty.coinsLost, 200);
  assert.equal(lostCardId, 'extra-reserve-card');
  assert.equal(penalty.lostCardName, 'Reserve Ash Blade');

  // If player has <= 6 cards, no card is shattered (preserves playable deck minimum)
  const safeRes = computeStoryDefeatPenalty({
    playerCoins: 500,
    inventoryCards: STARTER_INVENTORY.slice(0, 6),
    activeDeckIds: deckIds,
  });
  assert.equal(safeRes.penalty.coinsLost, 100);
  assert.equal(safeRes.lostCardId, null);
});

test('winning Chapter 1 unlocks Chapter 2 and Pioneer reward creates a God-Tier Summon card', () => {
  const state = normalizeStoryCampaignState(INITIAL_STORY_CAMPAIGN_STATE);
  const winRes = resolveStoryChapterCompletion({
    state,
    chapterId: 'story-ep-1',
    didWin: true,
  });
  assert.equal(winRes.firstTimeClear, true);
  assert.equal(winRes.unlockedNextChapter?.id, 'story-ep-2');
  assert.ok(winRes.rewardCard);
  assert.equal(winRes.rewardCard?.name, 'Lantern of Vesper');
  assert.ok(winRes.nextState.unlockedChapterIds.includes('story-ep-2'));
  assert.equal(winRes.nextState.activeChapterId, 'story-ep-2');

  const pioneerCard = createPioneerRewardCard(1);
  assert.equal(pioneerCard.rarity, 'God-Tier');
  assert.equal(pioneerCard.forgeType, 'SUMMON');
  assert.equal(pioneerCard.name, 'Archon of the Hollow Bell');
});
