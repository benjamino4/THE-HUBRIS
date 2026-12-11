import { SkillCardData, SkillType } from '../types';

export const TCG_ARTWORK_BY_KEY = {
  crimsonCleave: '',
  blackFlame: '',
  ironBulwark: '',
  aegisWard: '',
  tidalSurge: '',
  lightningOverdrive: '',
  cursedBloodPact: '',
  cursedSoulSiphon: '',
  mythicAstral: '',
  rareAzure: '',
} as const;

export const PVP_RADAR_BG_URL = '';

const ARTWORK_BY_CARD_NAME: Record<string, string> = {};

const COLLECTOR_NUMBER_BY_NAME: Record<string, string> = {
  'Breaker Cleave': '01/15',
  'Tidal Surge': '02/15',
  'Iron Bulwark': '03/15',
  'Crimson Slash': '04/15',
  'Abyssal Ward': '05/15',
  'Soul Overdrive': '06/15',
  'Riptide Edge': '07/15',
  'Black Flame Burst': '08/15',
  'Fourth Wall Aegis': '09/15',
  'Electrification': '10/15',
  'Way of the Wind': '11/15',
  'Aegis of Judgment': '12/15',
  'Phantom Fang': '13/15',
  'Starlight Resonance': '14/15',
  'Obsidian Bastion': '15/15',
  'Mire Snare': 'M01/10',
  'Root Crusher': 'M02/10',
  'Abyssal Grasp': 'M03/10',
  'Maelstrom Veil': 'M04/10',
  'Triple Fang Rend': 'M05/10',
  'Phase Pounce': 'M06/10',
  'Soul Harvest': 'M07/10',
  'Phylactery Ward': 'M08/10',
  'Apocalypse Breath': 'M09/10',
  'Dragonscale Bastion': 'M10/10',
  'Crimson Blood Pact': 'C01/04',
  'Abyssal Mirror Curse': 'C02/04',
  'Soul Siphon Hex': 'C03/04',
  'Void Star Gamble': 'C04/04',
  "King's Execution": 'F01/02',
  'Omniscient Bookmark': 'F02/02',
};

export interface TcgSkillMetadata {
  artworkUrl: string;
  stageTag: 'ATK' | 'DEF' | 'SPL' | 'HEX';
  typeLabel: string;
  collectorNumber: string;
  raritySymbol: '●' | '◆' | '★' | '✦';
  rarityLabel: string;
  moveLabel: string;
  impactStat: string;
  energyOrbCount: number;
  isMonsterExclusive: boolean;
  isCursed: boolean;
}

export function resolveSkillArtwork(
  skill: Pick<SkillCardData, 'name' | 'type' | 'rarity' | 'isCursed' | 'imageUrl'>
): string {
  const trimmed = skill.imageUrl?.trim() ?? '';
  if (trimmed && !trimmed.startsWith('/src/assets/') && !trimmed.startsWith('/assets/')) {
    return trimmed;
  }
  return ARTWORK_BY_CARD_NAME[skill.name] ?? '';
}

export function getRaritySymbol(rarity?: string): '●' | '◆' | '★' | '✦' {
  if (rarity === 'God-Tier' || rarity === 'Mythic') return '✦';
  if (rarity === 'Epic') return '★';
  if (rarity === 'Rare') return '◆';
  return '●';
}

export function getStageTag(type: SkillType, isCursed?: boolean): 'ATK' | 'DEF' | 'SPL' | 'HEX' {
  if (isCursed) return 'HEX';
  if (type === 'attack') return 'ATK';
  if (type === 'guard') return 'DEF';
  return 'SPL';
}

export function getTypeLabel(type: SkillType): string {
  if (type === 'attack') return 'FIRE';
  if (type === 'guard') return 'AEGIS';
  return 'SURGE';
}

export function extractImpactStat(skill: Pick<SkillCardData, 'type' | 'bonusDamage' | 'bonusBlock' | 'effect'>): string {
  if (typeof skill.bonusDamage === 'number' && skill.bonusDamage > 0) {
    return `+${skill.bonusDamage}`;
  }
  if (typeof skill.bonusBlock === 'number' && skill.bonusBlock > 0) {
    return `+${skill.bonusBlock}`;
  }
  const match = skill.effect.match(/\+\s*(\d+)/);
  if (match) {
    return `+${match[1]}`;
  }
  return skill.type === 'guard' ? 'DEF' : 'ATK';
}

export function getMoveLabel(
  type: SkillType,
  isCursed?: boolean,
  forgeType?: SkillCardData['forgeType']
): string {
  if (isCursed) return 'Curse';
  if (forgeType === 'SUMMON') return 'Summon';
  if (forgeType === 'TRAP') return 'Trap';
  if (forgeType === 'INSTANT') return 'Instant';
  if (forgeType === 'STRIKE') return 'Strike';
  if (type === 'attack') return 'Strike';
  if (type === 'guard') return 'Guard';
  return 'Surge';
}

export function getTcgSkillMetadata(skill: SkillCardData): TcgSkillMetadata {
  const rawCost = typeof skill.cost === 'number' ? skill.cost : 1;
  const energyOrbCount = Math.max(1, Math.min(3, Math.round(rawCost)));
  const rarityLabel = skill.rarity ?? 'Common';
  const isCursed = Boolean(skill.isCursed);
  const forgeLabel = skill.forgeType
    ? skill.forgeType === 'SUMMON' && (skill.summonDamage || skill.summonHp)
      ? `SUMMON ${skill.summonDamage ?? 0}/${skill.summonHp ?? 0}`
      : skill.forgeType
    : null;
  const customCategory =
    skill.category &&
    !['attack', 'guard', 'utility', 'cursed', 'monster', 'strike', 'trap', 'instant', 'summon'].includes(
      skill.category.toLowerCase()
    )
      ? skill.category.toUpperCase().slice(0, 12)
      : null;

  return {
    artworkUrl: resolveSkillArtwork(skill),
    stageTag: getStageTag(skill.type, isCursed),
    typeLabel: forgeLabel
      ? forgeLabel
      : customCategory
        ? customCategory
        : isCursed
          ? 'CURSED · 1X'
          : skill.isMonsterExclusive
            ? 'MONSTER EX'
            : getTypeLabel(skill.type),
    collectorNumber: COLLECTOR_NUMBER_BY_NAME[skill.name] ?? (skill.isAdminForged ? 'FG/01' : 'EX/15'),
    raritySymbol: getRaritySymbol(rarityLabel),
    rarityLabel,
    moveLabel: getMoveLabel(skill.type, isCursed, skill.forgeType),
    impactStat: extractImpactStat(skill),
    energyOrbCount,
    isMonsterExclusive: Boolean(skill.isMonsterExclusive),
    isCursed,
  };
}
