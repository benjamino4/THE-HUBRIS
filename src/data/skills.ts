import { SkillCardData } from '../types';

export const CURSED_SKILL_CARDS: Omit<SkillCardData, 'id'>[] = [
  {
    name: 'Crimson Blood Pact',
    cost: 2,
    effect: '+10 PWR · Pierces Shield',
    type: 'attack',
    slotRole: 'equip',
    rarity: 'Mythic',
    isCursed: true,
    curseEffectId: 'blood_pact',
    cursePenaltyText: 'Penalty: Lose 16% Max WILL in self-recoil upon activation (1 use/battle).',
    bonusDamage: 10,
    bypassGuard: true,
    lore: 'An outlawed covenant written in crimson ink. It shears through Guard Shields—at the cost of your own Will.',
    mathBreakdown:
      'Equip Card (Face-Up): +10 PWR & pierces Shield. Penalty: -16% Max WILL recoil.',
  },
  {
    name: 'Abyssal Mirror Curse',
    cost: 2,
    effect: 'Trap +10 GUI · Reflect 65%',
    type: 'guard',
    slotRole: 'trap',
    rarity: 'Mythic',
    isCursed: true,
    curseEffectId: 'abyssal_reflect',
    cursePenaltyText: 'Penalty: Suffers 3 WILL abyssal bleed when triggered (1 use/battle).',
    bonusBlock: 10,
    lore: 'A cracked obsidian mirror stolen from an outer constellation that returns enemy strikes manifold.',
    mathBreakdown:
      'Trap Card (Face-Down): Negates Attack, deals 2x Trap + 65% reflect. Penalty: -3 WILL bleed.',
  },
  {
    name: 'Soul Siphon Hex',
    cost: 2,
    effect: '+7 PWR · Drain 50% WILL',
    type: 'utility',
    slotRole: 'equip',
    rarity: 'Epic',
    isCursed: true,
    curseEffectId: 'soul_siphon',
    cursePenaltyText: 'Penalty: Drains 11% Max WILL upfront to ignite the hex (1 use/battle).',
    bonusDamage: 7,
    lore: 'Tears endurance out of both contenders at once, rewarding only those who win the clash.',
    mathBreakdown:
      'Equip Card (Face-Up): +7 PWR & heals 50% damage dealt. Penalty: -11% Max WILL activation cost.',
  },
  {
    name: 'Void Star Gamble',
    cost: 2,
    effect: '+8 PWR · +4 GUI Surge',
    type: 'attack',
    slotRole: 'equip',
    rarity: 'Mythic',
    isCursed: true,
    curseEffectId: 'void_gamble',
    cursePenaltyText: 'Penalty: Take +25% incoming DMG this turn & 3 WILL burn (1 use/battle).',
    bonusDamage: 8,
    lore: 'Forces Star Stream probability into an overwhelming surge while exposing your guard.',
    mathBreakdown:
      'Equip Card (Face-Up): +8 PWR surge. Penalty: +25% DMG taken & -3 WILL burn.',
  },
];

export const STARTER_INVENTORY: SkillCardData[] = [
  {
    id: 'skill-atk-1',
    name: 'Breaker Cleave',
    cost: 2,
    effect: 'Equip +5 PWR this turn',
    type: 'attack',
    slotRole: 'equip',
    rarity: 'Rare',
    bonusDamage: 5,
    lore: 'An abyssal overhead arc forged in the first scenario. Drains into your blade to overwhelm rival Power.',
    mathBreakdown: 'Equip (Face-Up): +5 temporary PWR for this turn clash.',
  },
  {
    id: 'skill-utl-2',
    name: 'Tidal Surge',
    cost: 1,
    effect: 'Equip +4 PWR boost',
    type: 'utility',
    slotRole: 'equip',
    rarity: 'Common',
    bonusDamage: 4,
    lore: 'Channeled currents surge from the Equip Card into your stance with hydrostatic force.',
    mathBreakdown: 'Equip (Face-Up): +4 temporary PWR boost.',
  },
  {
    id: 'skill-grd-3',
    name: 'Iron Bulwark Trap',
    cost: 1,
    effect: 'Trap: +6 Counter GUI',
    type: 'guard',
    slotRole: 'trap',
    rarity: 'Common',
    bonusBlock: 6,
    lore: 'Hidden beneath a dark-steel sigil, it catches reckless attackers off guard for double counter damage.',
    mathBreakdown: 'Trap (Face-Down): Negates enemy Attack & counters for 2x Trap DMG. Fails vs Guard.',
  },
  {
    id: 'collection-res-0',
    name: 'Crimson Slash',
    cost: 2,
    effect: 'Equip +5 PWR this turn',
    type: 'attack',
    slotRole: 'equip',
    rarity: 'Rare',
    bonusDamage: 5,
    lore: 'A high-velocity crimson crescent favored by vanguard duelists inside the Star Stream.',
    mathBreakdown: 'Equip (Face-Up): +5 temporary PWR during clash.',
  },
  {
    id: 'collection-res-1',
    name: 'Abyssal Ward Trap',
    cost: 1,
    effect: 'Trap: +6 Counter GUI',
    type: 'guard',
    slotRole: 'trap',
    rarity: 'Rare',
    bonusBlock: 6,
    lore: 'A face-down constellation snare that punishes brute force with reversed kinetic shockwaves.',
    mathBreakdown: 'Trap (Face-Down): Negates Attack & deals 2x counter damage.',
  },
  {
    id: 'collection-res-2',
    name: 'Soul Overdrive',
    cost: 1,
    effect: 'Equip +4 PWR · +2 WIL',
    type: 'utility',
    slotRole: 'equip',
    rarity: 'Epic',
    bonusDamage: 4,
    healAmount: 2,
    lore: 'Temporarily uncaps neural limiters, draining bright ether straight into your Character Card.',
    mathBreakdown: 'Equip (Face-Up): +4 PWR & restores +2 WILL before shattering to ash.',
  },
  {
    id: 'collection-res-3',
    name: 'Riptide Edge',
    cost: 1,
    effect: 'Equip +4 PWR this turn',
    type: 'attack',
    slotRole: 'equip',
    rarity: 'Common',
    bonusDamage: 4,
    lore: 'A serrated twin-arc thrust engineered to punish lower-Power stances.',
    mathBreakdown: 'Equip (Face-Up): +4 temporary PWR boost.',
  },
  {
    ...CURSED_SKILL_CARDS[0],
    id: 'cursed-starter-1',
  },
];

export const DOKKAEBI_PACK_POOL: Omit<SkillCardData, 'id'>[] = [
  {
    name: 'Black Flame Burst',
    cost: 2,
    effect: 'Equip +8 PWR this turn',
    type: 'attack',
    slotRole: 'equip',
    rarity: 'Mythic',
    bonusDamage: 8,
    lore: 'Abyssal Black Flame Dragon stigma condensed into a single catastrophic blade eruption.',
    mathBreakdown: 'Equip (Face-Up): +8 temporary PWR for decisive clash dominance.',
  },
  {
    name: 'Fourth Wall Snare',
    cost: 2,
    effect: 'Trap: +9 Counter GUI',
    type: 'guard',
    slotRole: 'trap',
    rarity: 'Mythic',
    bonusBlock: 9,
    lore: 'A hidden narrative membrane that absorbs hostile Power and detonates in double recoil.',
    mathBreakdown: 'Trap (Face-Down): Negates enemy Attack & counters for 2x Trap DMG.',
  },
  {
    name: 'Electrification',
    cost: 1,
    effect: 'Equip +6 PWR boost',
    type: 'utility',
    slotRole: 'equip',
    rarity: 'Epic',
    bonusDamage: 6,
    lore: 'Pure azure lightning drains from the card into your vanguard, turning a lunge into thunder.',
    mathBreakdown: 'Equip (Face-Up): +6 temporary PWR boost.',
  },
  {
    name: 'Way of the Wind',
    cost: 1,
    effect: 'Equip +5 PWR this turn',
    type: 'attack',
    slotRole: 'equip',
    rarity: 'Rare',
    bonusDamage: 5,
    lore: 'Compression of swirling gales around the blade tip for razor-thin vacuum slashes.',
    mathBreakdown: 'Equip (Face-Up): +5 temporary PWR.',
  },
  {
    name: 'Aegis of Judgment',
    cost: 1,
    effect: 'Trap: +7 Counter GUI',
    type: 'guard',
    slotRole: 'trap',
    rarity: 'Epic',
    bonusBlock: 7,
    lore: 'A hidden scales sigil that punishes bloodthirsty attackers while vulnerable to patient Guards.',
    mathBreakdown: 'Trap (Face-Down): Negates Attack & deals 2x counter DMG.',
  },
  {
    name: 'Starlight Resonance',
    cost: 1,
    effect: 'Equip +4 PWR · +2 SHD',
    type: 'utility',
    slotRole: 'equip',
    rarity: 'Rare',
    bonusDamage: 4,
    bonusBlock: 2,
    lore: 'Distant constellations answer your call, lending probability weight to your clash.',
    mathBreakdown: 'Equip (Face-Up): +4 PWR & +2 SHD this turn.',
  },
  {
    name: 'Phantom Fang',
    cost: 2,
    effect: 'Equip +7 PWR this turn',
    type: 'attack',
    slotRole: 'equip',
    rarity: 'Epic',
    bonusDamage: 7,
    lore: 'Spectral teeth snap shut along the trajectory of your blade after the primary feint.',
    mathBreakdown: 'Equip (Face-Up): +7 temporary PWR.',
  },
  {
    name: 'Obsidian Bastion',
    cost: 1,
    effect: 'Trap: +6 Counter GUI',
    type: 'guard',
    slotRole: 'trap',
    rarity: 'Common',
    bonusBlock: 6,
    lore: 'Forged volcanic stone plates lie concealed until an attacker strikes.',
    mathBreakdown: 'Trap (Face-Down): Negates Attack & deals 2x counter DMG.',
  },
];

let packPullCounter = 0;

export function pullPackCards(
  count = 3,
  extraCustomTemplates: Omit<SkillCardData, 'id'>[] = []
): SkillCardData[] {
  const nonCursedExtras = extraCustomTemplates.filter((c) => !c.isCursed);
  const cursedExtras = extraCustomTemplates.filter((c) => Boolean(c.isCursed));
  const normalPool = [...DOKKAEBI_PACK_POOL, ...nonCursedExtras];
  const cursedPool = [...CURSED_SKILL_CARDS, ...cursedExtras];

  const pulled: SkillCardData[] = [];
  for (let i = 0; i < count; i += 1) {
    packPullCounter += 1;
    const rollCursed = Math.random() < 0.14;
    const pool = rollCursed ? cursedPool : normalPool;
    const template = pool[Math.floor(Math.random() * pool.length)];
    pulled.push({
      ...template,
      id: `pack-card-${Date.now()}-${packPullCounter}`,
    });
  }
  return pulled;
}
