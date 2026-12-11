import { GIANT_STORIES, STORY_FRAGMENTS } from '../data/stories';
import { MONSTER_ROSTER } from '../data/monsters';
import { getArenaBackdropById } from '../data/arenas';
import { MonsterTier, SkillCardData, StoryState } from '../types';

export interface DeckSynergySummary {
  totalPower: number;
  averageCost: number;
  attackCount: number;
  guardCount: number;
  utilityCount: number;
  cursedCount: number;
  monsterCount: number;
  mythicCount: number;
  activeBonuses: string[];
}

export interface LockedMonsterTrophy {
  id: string;
  skill: SkillCardData;
  monsterId: string;
  monsterName: string;
  monsterTier: MonsterTier;
  dropRatePct: number;
  omenArenaName: string;
  dropHint: string;
}

export interface CardNarrativeContext {
  originLabel: string;
  narrativeText: string;
  storyConnection?: {
    giantStoryTitle: string;
    fragmentName: string;
    fragmentProgress: number;
    requiredCount: number;
    isAwakened: boolean;
  };
}

export function computeDeckSynergySummary(
  activeDeckCards: SkillCardData[]
): DeckSynergySummary {
  if (activeDeckCards.length === 0) {
    return {
      totalPower: 0,
      averageCost: 0,
      attackCount: 0,
      guardCount: 0,
      utilityCount: 0,
      cursedCount: 0,
      monsterCount: 0,
      mythicCount: 0,
      activeBonuses: [],
    };
  }

  let totalPower = 0;
  let totalCost = 0;
  let costCount = 0;
  let attackCount = 0;
  let guardCount = 0;
  let utilityCount = 0;
  let cursedCount = 0;
  let monsterCount = 0;
  let mythicCount = 0;

  for (const card of activeDeckCards) {
    const potency = (card.bonusDamage ?? 0) + (card.bonusBlock ?? 0);
    const levelBonus = Math.max(0, (card.level ?? 1) - 1) * 2;
    totalPower += potency + levelBonus;

    if (typeof card.cost === 'number' && Number.isFinite(card.cost)) {
      totalCost += card.cost;
      costCount += 1;
    }

    if (card.isCursed) {
      cursedCount += 1;
    } else if (card.type === 'attack') {
      attackCount += 1;
    } else if (card.type === 'guard') {
      guardCount += 1;
    } else if (card.type === 'utility') {
      utilityCount += 1;
    }

    if (card.isMonsterExclusive) monsterCount += 1;
    if (card.rarity === 'Mythic') mythicCount += 1;
  }

  const activeBonuses: string[] = [];
  if (attackCount >= 3) activeBonuses.push('Vanguard Blitz');
  if (guardCount >= 2) activeBonuses.push('Bastion Resonance');
  if (utilityCount >= 2) activeBonuses.push('Star Stream Flow');
  if (cursedCount >= 1) activeBonuses.push('Forbidden Pact');
  if (monsterCount >= 1) activeBonuses.push('Trophy Stigma');
  if (mythicCount >= 2) activeBonuses.push('Mythic Confluence');

  return {
    totalPower,
    averageCost: costCount > 0 ? Number((totalCost / costCount).toFixed(1)) : 0,
    attackCount,
    guardCount,
    utilityCount,
    cursedCount,
    monsterCount,
    mythicCount,
    activeBonuses,
  };
}

export function getUncollectedMonsterTrophies(
  inventoryCards: SkillCardData[]
): LockedMonsterTrophy[] {
  const ownedNames = new Set(
    inventoryCards.map((card) => card.name.trim().toLowerCase())
  );
  const locked: LockedMonsterTrophy[] = [];

  for (const monster of MONSTER_ROSTER) {
    const omenArena = getArenaBackdropById(monster.badOmenArenaId);
    const dropRatePct = Math.round(monster.dropRate * 100);

    for (const tpl of monster.exclusiveSkills) {
      if (ownedNames.has(tpl.name.trim().toLowerCase())) {
        continue;
      }
      locked.push({
        id: `locked-trophy-${monster.id}-${tpl.name.toLowerCase().replace(/\s+/g, '-')}`,
        skill: {
          ...tpl,
          id: `locked-preview-${monster.id}-${tpl.name.toLowerCase().replace(/\s+/g, '-')}`,
        },
        monsterId: monster.id,
        monsterName: monster.character.name,
        monsterTier: monster.tier,
        dropRatePct,
        omenArenaName: omenArena.name,
        dropHint: `Slay ${monster.character.name} (${monster.tier}) in PVM Hunt (${dropRatePct}% drop rate).`,
      });
    }
  }

  return locked;
}

export function getCardNarrativeContext(
  card: SkillCardData,
  storyState?: StoryState | null
): CardNarrativeContext {
  const linkedGiantStory = GIANT_STORIES.find(
    (g) => g.rewardSkillCard && g.rewardSkillCard.name === card.name
  );

  if (linkedGiantStory) {
    const frag = STORY_FRAGMENTS[linkedGiantStory.requiredFragmentId];
    const currentCount = storyState?.fragmentCounts?.[frag.id] ?? 0;
    const isAwakened = Boolean(
      storyState?.unlockedGiantStoryIds?.includes(linkedGiantStory.id)
    );
    return {
      originLabel: `Giant Story Relic · ${linkedGiantStory.grade} Fable`,
      narrativeText: card.lore || linkedGiantStory.lore,
      storyConnection: {
        giantStoryTitle: linkedGiantStory.title,
        fragmentName: frag.name,
        fragmentProgress: currentCount,
        requiredCount: linkedGiantStory.requiredCount,
        isAwakened,
      },
    };
  }

  if (card.isMonsterExclusive) {
    const sourceMonster = MONSTER_ROSTER.find(
      (m) =>
        m.character.name === card.monsterSource ||
        m.exclusiveSkills.some((s) => s.name === card.name)
    );
    const tierNote = sourceMonster
      ? `${sourceMonster.character.name} (${sourceMonster.tier} Calamity)`
      : card.monsterSource || 'PVM Anomaly';
    return {
      originLabel: `Monster Trophy Relic · ${tierNote}`,
      narrativeText:
        card.lore ||
        `Torn from the fallen corpse of ${tierNote} inside a Bad Omen Scenario.`,
    };
  }

  if (card.isCursed) {
    const stigmaFrag = STORY_FRAGMENTS['frag-stigma-weaver'];
    const currentCount = storyState?.fragmentCounts?.[stigmaFrag.id] ?? 0;
    const isAwakened = Boolean(
      storyState?.unlockedGiantStoryIds?.includes(stigmaFrag.giantStoryId)
    );
    return {
      originLabel: 'Forbidden Cursed Stigma · Single-Use Hex',
      narrativeText:
        card.lore ||
        'An illicit Star Stream stigma inscribed in blood probability. Wielding it accelerates Bearer of Twisted Probability.',
      storyConnection: {
        giantStoryTitle: 'Myth of the Fourth Wall',
        fragmentName: stigmaFrag.name,
        fragmentProgress: currentCount,
        requiredCount: 5,
        isAwakened,
      },
    };
  }

  const mappedFragId =
    card.type === 'guard'
      ? 'frag-guarded'
      : card.type === 'attack'
        ? 'frag-merciless'
        : 'frag-vanguard';
  const mappedFrag = STORY_FRAGMENTS[mappedFragId];
  const mappedGiant = GIANT_STORIES.find((g) => g.id === mappedFrag.giantStoryId);

  return {
    originLabel: `${card.rarity ?? 'Common'} Star Stream Stigma`,
    narrativeText:
      card.lore ||
      card.buffDescription ||
      'A tactical Star Stream stigma etched onto obsidian parchment for close-quarters scenario duels.',
    storyConnection: mappedGiant
      ? {
          giantStoryTitle: mappedGiant.title,
          fragmentName: mappedFrag.name,
          fragmentProgress: storyState?.fragmentCounts?.[mappedFrag.id] ?? 0,
          requiredCount: mappedGiant.requiredCount,
          isAwakened: Boolean(
            storyState?.unlockedGiantStoryIds?.includes(mappedGiant.id)
          ),
        }
      : undefined,
  };
}

export interface DeckCarouselPose {
  scale: number;
  rotateY: number;
  translateY: number;
  opacity: number;
  zIndex: number;
  isCenter: boolean;
}

export function computeDeckCarouselPose(offset: number): DeckCarouselPose {
  const abs = Math.abs(offset);
  if (abs === 0) {
    return {
      scale: 1,
      rotateY: 0,
      translateY: 0,
      opacity: 1,
      zIndex: 30,
      isCenter: true,
    };
  }
  const sign = offset > 0 ? 1 : -1;
  if (abs === 1) {
    return {
      scale: 0.89,
      rotateY: -14 * sign,
      translateY: 10,
      opacity: 0.82,
      zIndex: 20,
      isCenter: false,
    };
  }
  return {
    scale: Math.max(0.74, 0.84 - (abs - 1) * 0.05),
    rotateY: -Math.min(26, 16 + (abs - 1) * 4) * sign,
    translateY: Math.min(24, 14 + (abs - 1) * 4),
    opacity: Math.max(0.42, 0.72 - (abs - 1) * 0.14),
    zIndex: Math.max(1, 18 - abs),
    isCenter: false,
  };
}
