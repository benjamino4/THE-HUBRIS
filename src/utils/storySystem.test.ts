import test from 'node:test';
import assert from 'node:assert/strict';
import { GIANT_STORIES } from '../data/stories';
import {
  canForgeGiantStory,
  computeGiantStoryStatBonuses,
  evaluatePostMatchStoryFragment,
  forgeGiantStory,
  grantStoryFragment,
  INITIAL_STORY_STATE,
} from './storySystem';

test('evaluatePostMatchStoryFragment grants "The One Who Guarded" for blocking 5 times on victory', () => {
  const result = evaluatePostMatchStoryFragment({
    didWin: true,
    guardsUsed: 5,
    blocksLanded: 3,
    critsLanded: 1,
    skillsUsed: 2,
    attacksUsed: 2,
    cursedCardsPlayed: 0,
    scenarioTriggered: false,
  });

  assert.ok(result);
  assert.equal(result.fragmentId, 'frag-guarded');
});

test('evaluatePostMatchStoryFragment grants "The Merciless" on critical hit victory', () => {
  const result = evaluatePostMatchStoryFragment({
    didWin: true,
    guardsUsed: 1,
    blocksLanded: 1,
    critsLanded: 2,
    skillsUsed: 1,
    attacksUsed: 4,
    cursedCardsPlayed: 0,
    scenarioTriggered: false,
  });

  assert.ok(result);
  assert.equal(result.fragmentId, 'frag-merciless');
});

test('evaluatePostMatchStoryFragment returns null on defeat', () => {
  const result = evaluatePostMatchStoryFragment({
    didWin: false,
    guardsUsed: 6,
    blocksLanded: 5,
    critsLanded: 2,
    skillsUsed: 3,
    attacksUsed: 1,
    cursedCardsPlayed: 0,
    scenarioTriggered: true,
  });

  assert.equal(result, null);
});

test('collecting 5 fragments unlocks Giant Story stat buff (SHD/WIL) and prevents duplicate forging', () => {
  let state = {
    ...INITIAL_STORY_STATE,
    fragmentCounts: { ...INITIAL_STORY_STATE.fragmentCounts },
  };

  for (let i = 0; i < 4; i += 1) {
    const granted = grantStoryFragment({
      state,
      fragmentId: 'frag-guarded',
      reason: 'Guarded 5 times',
    });
    state = granted.nextState;
    assert.equal(granted.readyToUnlock, false);
  }

  assert.equal(canForgeGiantStory(state, 'giant-unbreakable-wall'), false);

  const fifth = grantStoryFragment({
    state,
    fragmentId: 'frag-guarded',
    reason: 'Guarded 5 times',
  });
  state = fifth.nextState;
  assert.equal(fifth.grant.newCount, 5);
  assert.equal(fifth.readyToUnlock, true);
  assert.equal(canForgeGiantStory(state, 'giant-unbreakable-wall'), true);

  const forged = forgeGiantStory(state, 'giant-unbreakable-wall');
  assert.equal(forged.ok, true);
  if (forged.ok) {
    assert.ok(forged.nextState.unlockedGiantStoryIds.includes('giant-unbreakable-wall'));
    const bonuses = computeGiantStoryStatBonuses(forged.nextState.unlockedGiantStoryIds);
    assert.equal(bonuses.wil, 4);
    assert.equal(bonuses.shd, 4);
    const secondForge = forgeGiantStory(forged.nextState, 'giant-unbreakable-wall');
    assert.equal(secondForge.ok, false);
  }
});

test('forging "Gospel of the Merciless Sovereign" grants King\'s Execution (+12 PWR)', () => {
  const story = GIANT_STORIES.find((g) => g.id === 'giant-merciless-king');
  assert.ok(story);
  const readyState = {
    ...INITIAL_STORY_STATE,
    fragmentCounts: {
      ...INITIAL_STORY_STATE.fragmentCounts,
      'frag-merciless': 5,
    },
  };

  const forged = forgeGiantStory(readyState, 'giant-merciless-king');
  assert.equal(forged.ok, true);
  if (forged.ok) {
    assert.ok(forged.unlockedSkillCard);
    assert.equal(forged.unlockedSkillCard.name, "King's Execution");
    assert.equal(forged.unlockedSkillCard.rarity, 'Mythic');
    assert.equal(forged.unlockedSkillCard.bonusDamage, 12);
  }
});
