import { Character, CharacterCardVariant, PlayerStats, PrimaryType } from '../types';

export const CHARACTER_STORE_PRICE = 10;
export const CUSTOM_CHARACTER_PRICE = 10;
export const STARTER_CHARACTER_ID = 'ply-kaelen-01';

export interface VariantVisualConfig {
  id: CharacterCardVariant;
  label: string;
  glow: string;
  tintOverlay: string;
  statAccentClass: string;
  badgeTextClass: string;
  borderAccentClass: string;
}

export const CHARACTER_VARIANT_STYLES: Record<CharacterCardVariant, VariantVisualConfig> = {
  obsidian: {
    id: 'obsidian',
    label: 'Obsidian',
    glow: 'rgba(220, 38, 38, 0.58)',
    tintOverlay: 'linear-gradient(145deg, rgba(24,24,27,0.35), rgba(220,38,38,0.18))',
    statAccentClass: 'text-red-400',
    badgeTextClass: 'text-red-300',
    borderAccentClass: 'border-red-400/35',
  },
  crimson: {
    id: 'crimson',
    label: 'Crimson',
    glow: 'rgba(239, 68, 68, 0.65)',
    tintOverlay: 'linear-gradient(145deg, rgba(220,38,38,0.34), rgba(153,27,27,0.28))',
    statAccentClass: 'text-rose-400',
    badgeTextClass: 'text-rose-300',
    borderAccentClass: 'border-rose-400/40',
  },
  azure: {
    id: 'azure',
    label: 'Azure',
    glow: 'rgba(56, 189, 248, 0.6)',
    tintOverlay: 'linear-gradient(145deg, rgba(56,189,248,0.32), rgba(14,116,144,0.28))',
    statAccentClass: 'text-sky-300',
    badgeTextClass: 'text-sky-300',
    borderAccentClass: 'border-sky-400/40',
  },
  violet: {
    id: 'violet',
    label: 'Astral',
    glow: 'rgba(168, 85, 247, 0.62)',
    tintOverlay: 'linear-gradient(145deg, rgba(168,85,247,0.36), rgba(76,29,149,0.3))',
    statAccentClass: 'text-purple-300',
    badgeTextClass: 'text-purple-300',
    borderAccentClass: 'border-purple-400/40',
  },
  emerald: {
    id: 'emerald',
    label: 'Verdant',
    glow: 'rgba(16, 185, 129, 0.6)',
    tintOverlay: 'linear-gradient(145deg, rgba(16,185,129,0.32), rgba(6,78,59,0.28))',
    statAccentClass: 'text-emerald-300',
    badgeTextClass: 'text-emerald-300',
    borderAccentClass: 'border-emerald-400/40',
  },
  solar: {
    id: 'solar',
    label: 'Solar',
    glow: 'rgba(245, 158, 11, 0.65)',
    tintOverlay: 'linear-gradient(145deg, rgba(251,191,36,0.35), rgba(180,83,9,0.28))',
    statAccentClass: 'text-amber-300',
    badgeTextClass: 'text-amber-300',
    borderAccentClass: 'border-amber-400/45',
  },
  rose: {
    id: 'rose',
    label: 'Velvet',
    glow: 'rgba(236, 72, 153, 0.62)',
    tintOverlay: 'linear-gradient(145deg, rgba(236,72,153,0.34), rgba(131,24,67,0.28))',
    statAccentClass: 'text-pink-300',
    badgeTextClass: 'text-pink-300',
    borderAccentClass: 'border-pink-400/40',
  },
  prismatic: {
    id: 'prismatic',
    label: 'Prismatic',
    glow: 'rgba(244, 114, 182, 0.65)',
    tintOverlay:
      'linear-gradient(135deg, rgba(56,189,248,0.28), rgba(168,85,247,0.26) 50%, rgba(251,191,36,0.28))',
    statAccentClass: 'text-cyan-300',
    badgeTextClass: 'text-amber-200',
    borderAccentClass: 'border-cyan-300/45',
  },
};

export const DEFAULT_VARIANT_BY_TYPE: Record<PrimaryType, CharacterCardVariant> = {
  PWR: 'crimson',
  SHD: 'emerald',
  GUI: 'violet',
  WIL: 'solar',
};

export const DEFAULT_REGULAR_STATS: PlayerStats = {
  pwr: 10,
  shd: 10,
  gui: 10,
  wil: 10,
};

export const ZERO_CUSTOM_STATS: PlayerStats = {
  pwr: 0,
  shd: 0,
  gui: 0,
  wil: 0,
};

export const CUSTOM_CHARACTER_STAT_POOL = 52;
export const STAT_POINTS_PER_LEVEL = 4;
export const XP_PER_LEVEL = 100;

export function calculateMaxWil(wil: number, baseWil = 0, hpPerWil = 1): number {
  const safeWil = Number.isFinite(wil) ? Math.max(0, Math.round(wil)) : 10;
  return Math.max(1, Math.round(baseWil + safeWil * hpPerWil));
}

export const STAT_PRESETS_BY_TYPE: Record<PrimaryType, PlayerStats> = {
  PWR: { pwr: 19, shd: 10, gui: 11, wil: 12 },
  SHD: { pwr: 11, shd: 19, gui: 10, wil: 12 },
  GUI: { pwr: 11, shd: 10, gui: 20, wil: 11 },
  WIL: { pwr: 12, shd: 12, gui: 10, wil: 18 },
};

export const CHARACTER_CATALOG: Character[] = [
  {
    id: STARTER_CHARACTER_ID,
    name: 'Abyssal Knight',
    title: 'Vanguard of the Rift',
    level: 1,
    primaryType: 'PWR',
    variant: 'obsidian',
    price: 0,
    stats: { ...DEFAULT_REGULAR_STATS },
    currentWil: calculateMaxWil(DEFAULT_REGULAR_STATS.wil),
    maxWil: calculateMaxWil(DEFAULT_REGULAR_STATS.wil),
    imageUrl: '',
    lore: 'Forged inside the sunken abyssal rift, Kaelen begins at Level 1 with balanced psychological instincts ready for growth.',
  },
  {
    id: 'char-crimson-striker',
    name: 'Crimson Striker',
    title: 'Flameblade Duelist',
    level: 1,
    primaryType: 'PWR',
    variant: 'crimson',
    price: CHARACTER_STORE_PRICE,
    stats: { pwr: 16, shd: 10, gui: 10, wil: 12 },
    currentWil: calculateMaxWil(12),
    maxWil: calculateMaxWil(12),
    imageUrl: '',
    lore: 'Swinging an ember-tempered greatsword, she crushes weaker Power stances in head-on clashes.',
  },
  {
    id: 'char-shadow-shinobi',
    name: 'Shadow Shinobi',
    title: 'Cyan Mirage Blade',
    level: 1,
    primaryType: 'GUI',
    variant: 'azure',
    price: CHARACTER_STORE_PRICE,
    stats: { pwr: 11, shd: 9, gui: 17, wil: 10 },
    currentWil: calculateMaxWil(10),
    maxWil: calculateMaxWil(10),
    imageUrl: '',
    lore: 'Weaves silent midnight traps that reverse reckless frontal strikes with lethal Guile.',
  },
  {
    id: 'char-astral-oracle',
    name: 'Astral Oracle',
    title: 'Star-Charted Seer',
    level: 1,
    primaryType: 'GUI',
    variant: 'violet',
    price: CHARACTER_STORE_PRICE,
    stats: { pwr: 9, shd: 11, gui: 16, wil: 11 },
    currentWil: calculateMaxWil(11),
    maxWil: calculateMaxWil(11),
    imageUrl: '',
    lore: 'Reads constellation trajectories inside spinning astrolabes to bait enemies into hidden traps.',
  },
  {
    id: 'char-verdant-warden',
    name: 'Verdant Warden',
    title: 'Elder Grove Colossus',
    level: 1,
    primaryType: 'SHD',
    variant: 'emerald',
    price: CHARACTER_STORE_PRICE,
    stats: { pwr: 10, shd: 17, gui: 8, wil: 15 },
    currentWil: calculateMaxWil(15),
    maxWil: calculateMaxWil(15),
    imageUrl: '',
    lore: 'Ancient stone plates bound with living runes punish attackers with overwhelming Shield recoil.',
  },
  {
    id: 'char-solar-sovereign',
    name: 'Solar Sovereign',
    title: 'Radiant Cathedral Marshal',
    level: 1,
    primaryType: 'WIL',
    variant: 'solar',
    price: CHARACTER_STORE_PRICE,
    stats: { pwr: 12, shd: 13, gui: 9, wil: 14 },
    currentWil: calculateMaxWil(14),
    maxWil: calculateMaxWil(14),
    imageUrl: '',
    lore: 'Crowned in solar flare steel, her unyielding Will outlasts even the darkest scenario.',
  },
  {
    id: 'char-velvet-trickster',
    name: 'Velvet Trickster',
    title: 'Porcelain Phantom',
    level: 1,
    primaryType: 'GUI',
    variant: 'rose',
    price: CHARACTER_STORE_PRICE,
    stats: { pwr: 10, shd: 10, gui: 18, wil: 9 },
    currentWil: calculateMaxWil(9),
    maxWil: calculateMaxWil(9),
    imageUrl: '',
    lore: 'Turns every clash into a psychological snare where aggressive attackers strike empty mirrors.',
  },
  {
    id: 'char-frost-valkyrie',
    name: 'Frost Valkyrie',
    title: 'Aurora Glacial Spear',
    level: 1,
    primaryType: 'SHD',
    variant: 'azure',
    price: CHARACTER_STORE_PRICE,
    stats: { pwr: 12, shd: 15, gui: 10, wil: 11 },
    currentWil: calculateMaxWil(11),
    maxWil: calculateMaxWil(11),
    imageUrl: '',
    lore: 'Carries winter storms on her halberd tip, turning guarded walls into razor-edged recoil shields.',
  },
  {
    id: 'char-obsidian-samurai',
    name: 'Obsidian Samurai',
    title: 'Oni Spirit Ronin',
    level: 1,
    primaryType: 'PWR',
    variant: 'prismatic',
    price: CHARACTER_STORE_PRICE,
    stats: { pwr: 17, shd: 9, gui: 12, wil: 11 },
    currentWil: calculateMaxWil(11),
    maxWil: calculateMaxWil(11),
    imageUrl: '',
    lore: 'An oni-masked blade master wielding spectral cyan steel forged for pure Power dominance.',
  },
];
