import test from 'node:test';
import assert from 'node:assert/strict';
import { STARTER_INVENTORY } from '../data/skills';
import { GIANT_STORY_SKILL_CARDS } from '../data/stories';
import { INITIAL_STORY_STATE } from './storySystem';
import {
  computeDeckCarouselPose,
  computeDeckSynergySummary,
  getCardNarrativeContext,
  getUncollectedMonsterTrophies,
} from './deckVault';

test('computeDeckSynergySummary aggregates power, average cost, and type/set bonuses', () => {
  const sampleDeck = STARTER_INVENTORY.filter((c) => !c.isCursed); // 3 atk, 2 grd, 2 utl
  const summary = computeDeckSynergySummary(sampleDeck);

  assert.equal(summary.attackCount, 3);
  assert.equal(summary.guardCount, 2);
  assert.equal(summary.utilityCount, 2);
  assert.equal(summary.cursedCount, 0);
  assert.ok(summary.totalPower > 0);
  assert.ok(summary.averageCost > 1 && summary.averageCost < 2);
  assert.ok(summary.activeBonuses.includes('Vanguard Blitz'));
  assert.ok(summary.activeBonuses.includes('Bastion Resonance'));
  assert.ok(summary.activeBonuses.includes('Star Stream Flow'));
});

test('getUncollectedMonsterTrophies excludes owned monster drops and supplies drop hints', () => {
  const allLocked = getUncollectedMonsterTrophies(STARTER_INVENTORY);
  assert.equal(allLocked.length, 10);
  assert.ok(allLocked[0].dropHint.includes('PVM Hunt'));

  const withOneOwned = [
    ...STARTER_INVENTORY,
    allLocked[0].skill,
  ];
  const remainingLocked = getUncollectedMonsterTrophies(withOneOwned);
  assert.equal(remainingLocked.length, 9);
  assert.equal(
    remainingLocked.some((item) => item.skill.name === allLocked[0].skill.name),
    false
  );
});

test('getCardNarrativeContext links Giant Story Fable cards to Story Fragment progress', () => {
  const kingsExec = {
    ...GIANT_STORY_SKILL_CARDS.kingsExecution,
    id: 'fable-card-giant-merciless-king',
  };
  const storyState = {
    ...INITIAL_STORY_STATE,
    fragmentCounts: {
      ...INITIAL_STORY_STATE.fragmentCounts,
      'frag-merciless': 5,
    },
    unlockedGiantStoryIds: ['giant-merciless-king'],
  };

  const context = getCardNarrativeContext(kingsExec, storyState);
  assert.match(context.originLabel, /Giant Story Relic/i);
  assert.ok(context.storyConnection);
  assert.equal(context.storyConnection?.giantStoryTitle, 'Gospel of the Merciless Sovereign');
  assert.equal(context.storyConnection?.fragmentProgress, 5);
  assert.equal(context.storyConnection?.isAwakened, true);
});

test('computeDeckCarouselPose centers active card cleanly and tilts flanking cards symmetrically', () => {
  const center = computeDeckCarouselPose(0);
  assert.equal(center.isCenter, true);
  assert.equal(center.scale, 1);
  assert.equal(center.rotateY, 0);
  assert.equal(center.opacity, 1);

  const left = computeDeckCarouselPose(-1);
  const right = computeDeckCarouselPose(1);
  assert.equal(left.isCenter, false);
  assert.equal(left.scale, right.scale);
  assert.equal(left.rotateY, -right.rotateY);
  assert.ok(center.zIndex > left.zIndex);

  const far = computeDeckCarouselPose(3);
  assert.ok(far.scale < right.scale);
  assert.ok(far.opacity < right.opacity);
});
