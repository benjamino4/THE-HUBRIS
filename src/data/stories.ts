import {
  GiantStoryDefinition,
  SkillCardData,
  StoryFragmentDefinition,
  StoryFragmentId,
} from '../types';

export const FABLE_CODEX_ALTAR_BG = '';

export const FABLE_ARTWORK = {
  kingsExecution: '',
  omniscientBookmark: '',
  unbreakableWall: '',
  torchFirstScenario: '',
} as const;

export const GIANT_STORY_SKILL_CARDS: Record<
  'kingsExecution' | 'omniscientBookmark',
  Omit<SkillCardData, 'id'>
> = {
  kingsExecution: {
    name: "King's Execution",
    cost: 2,
    effect: 'Equip +12 PWR next hit',
    type: 'attack',
    slotRole: 'equip',
    rarity: 'Mythic',
    category: 'Fable',
    bonusDamage: 12,
    imageUrl: FABLE_ARTWORK.kingsExecution,
    lore: 'A Giant Story materialized into steel. Five merciless criticals converge into one sovereign slash.',
    buffDescription:
      'Giant Story Fable Skill: Equip +12 PWR this turn. Rewarded by Gospel of the Merciless Sovereign.',
    mathBreakdown:
      'Fable Equip: Adds +12 temporary PWR straight into your clash power.',
  },
  omniscientBookmark: {
    name: 'Omniscient Bookmark',
    cost: 1,
    effect: 'Equip +9 PWR · +4 GUI',
    type: 'utility',
    slotRole: 'equip',
    rarity: 'Mythic',
    category: 'Fable',
    bonusDamage: 9,
    imageUrl: FABLE_ARTWORK.omniscientBookmark,
    lore: 'Pages from a thousand read scenarios flutter open, granting sudden mastery over fate.',
    buffDescription:
      'Giant Story Fable Skill: Equip +9 PWR boost. Rewarded by Myth of the Fourth Wall.',
    mathBreakdown:
      'Fable Resonance: +9 PWR surges directly into your Character Card.',
  },
};

export const STORY_FRAGMENTS: Record<StoryFragmentId, StoryFragmentDefinition> = {
  'frag-guarded': {
    id: 'frag-guarded',
    name: 'The One Who Guarded',
    triggerHint: 'Guard 5 times in a winning duel',
    giantStoryId: 'giant-unbreakable-wall',
    accentColor: '#38bdf8',
  },
  'frag-merciless': {
    id: 'frag-merciless',
    name: 'The Merciless',
    triggerHint: 'Shatter an enemy Shield or win aggressively',
    giantStoryId: 'giant-merciless-king',
    accentColor: '#f43f5e',
  },
  'frag-stigma-weaver': {
    id: 'frag-stigma-weaver',
    name: 'Bearer of Twisted Probability',
    triggerHint: 'Play 3+ Skill Cards or clear a Hidden Scenario',
    giantStoryId: 'giant-fourth-wall',
    accentColor: '#a855f7',
  },
  'frag-vanguard': {
    id: 'frag-vanguard',
    name: 'First Scenario Vanguard',
    triggerHint: 'Win any Arena clash through direct vanguard combat',
    giantStoryId: 'giant-star-vanguard',
    accentColor: '#f59e0b',
  },
};

export const GIANT_STORIES: GiantStoryDefinition[] = [
  {
    id: 'giant-unbreakable-wall',
    title: 'Chronicle of the Unbreakable Wall',
    grade: 'Historical',
    requiredFragmentId: 'frag-guarded',
    requiredCount: 5,
    lore: 'The Constellations whisper of the Contender who stood firm through five relentless salvos without yielding a single step.',
    rewardType: 'stat_buff',
    statBuff: { shd: 4, wil: 4 },
    rewardSummary: 'Permanent +4 WIL (Max Health) & +4 SHD (Shield Guard)',
  },
  {
    id: 'giant-merciless-king',
    title: 'Gospel of the Merciless Sovereign',
    grade: 'Mythical',
    requiredFragmentId: 'frag-merciless',
    requiredCount: 5,
    lore: 'Five decisive clashes carved an unmistakable truth across the Star Stream: hesitation is death.',
    rewardType: 'skill_card',
    rewardSummary: 'Unlocks Mythic Fable Card: King’s Execution (+12 PWR)',
    rewardSkillCard: GIANT_STORY_SKILL_CARDS.kingsExecution,
  },
  {
    id: 'giant-fourth-wall',
    title: 'Myth of the Fourth Wall',
    grade: 'Mythical',
    requiredFragmentId: 'frag-stigma-weaver',
    requiredCount: 5,
    lore: 'By weaving stigmas and twisting scenario probability, the reader became the author of the outcome.',
    rewardType: 'skill_card',
    rewardSummary: 'Unlocks Mythic Fable Card: Omniscient Bookmark (+9 PWR)',
    rewardSkillCard: GIANT_STORY_SKILL_CARDS.omniscientBookmark,
  },
  {
    id: 'giant-star-vanguard',
    title: 'Torch of the First Scenario',
    grade: 'Historical',
    requiredFragmentId: 'frag-vanguard',
    requiredCount: 5,
    lore: 'Early victories kindle a stubborn ember that illuminates even the darkest sub-scenarios.',
    rewardType: 'stat_buff',
    statBuff: { pwr: 4, gui: 3 },
    rewardSummary: 'Permanent +4 PWR & +3 GUI',
  },
];

export interface FableCodexVisualMeta {
  chapterNumeral: string;
  constellationSign: string;
  epigraph: string;
  artworkUrl: string;
  auraGradient: string;
  glowRgb: string;
}

export const FABLE_CODEX_VISUALS: Record<string, FableCodexVisualMeta> = {
  'giant-unbreakable-wall': {
    chapterNumeral: 'I',
    constellationSign: 'Bastion of the Iron Vow',
    epigraph: '“When blades shatter upon resolve, the wall itself speaks your name.”',
    artworkUrl: FABLE_ARTWORK.unbreakableWall,
    auraGradient: 'from-cyan-500/30 via-sky-900/20 to-indigo-950/60',
    glowRgb: '56, 189, 248',
  },
  'giant-merciless-king': {
    chapterNumeral: 'II',
    constellationSign: 'Crown of Crimson Verdict',
    epigraph: '“A sovereign never negotiates with fractured shields.”',
    artworkUrl: FABLE_ARTWORK.kingsExecution,
    auraGradient: 'from-rose-600/35 via-red-900/25 to-amber-950/50',
    glowRgb: '244, 63, 94',
  },
  'giant-fourth-wall': {
    chapterNumeral: 'III',
    constellationSign: 'Eye Beyond the Margin',
    epigraph: '“Every scenario is a page already folded in the reader’s palm.”',
    artworkUrl: FABLE_ARTWORK.omniscientBookmark,
    auraGradient: 'from-purple-600/35 via-fuchsia-900/25 to-indigo-950/50',
    glowRgb: '168, 85, 247',
  },
  'giant-star-vanguard': {
    chapterNumeral: 'IV',
    constellationSign: 'Ember of the First Gate',
    epigraph: '“Before constellations watch, one lone flame refuses to go dark.”',
    artworkUrl: FABLE_ARTWORK.torchFirstScenario,
    auraGradient: 'from-amber-500/35 via-orange-900/20 to-stone-950/50',
    glowRgb: '245, 158, 11',
  },
};
