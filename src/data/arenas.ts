import { ArenaBackdropConfig } from '../types';

export const DARK_STONE_ARENA_URL = '';
export const CRIMSON_RIFT_ARENA_URL = '';
export const ABYSSAL_MIST_ARENA_URL = '';
export const ASTRAL_ABSTRACT_ARENA_URL = '';

export const DEFAULT_PVP_ARENA: ArenaBackdropConfig = {
  id: 'default-stone',
  kind: 'default',
  name: 'Obsidian Duel Pit',
  subtitle: 'Standard Scenario Arena',
  imageUrl: DARK_STONE_ARENA_URL,
  filterCss: 'brightness(0.95) contrast(1.05)',
  tintGradient: 'linear-gradient(180deg, rgba(0,0,0,0.22) 0%, rgba(0,0,0,0.35) 100%)',
  vignetteGradient:
    'radial-gradient(circle at 50% 50%, rgba(255,255,255,0.04) 0%, rgba(0,0,0,0.62) 64%, rgba(0,0,0,0.92) 100%)',
  accentColor: '#38bdf8',
  omenMotif: 'none',
};

/**
 * 5 Hidden Scenario / Scenario Trigger Battle Arena Backgrounds.
 * Any active battle morphs automatically into one of these high-tension stages
 * the instant a Hidden Scenario triggers mid-fight.
 */
export const HIDDEN_SCENARIO_ARENAS: ArenaBackdropConfig[] = [
  {
    id: 'scenario-blood-eclipse',
    kind: 'scenario',
    scenarioCode: 'HIDDEN SCENARIO // S-01',
    name: 'Blood Moon Eclipse',
    subtitle: 'Crimson reality fracture accelerates lethal clashes',
    imageUrl: CRIMSON_RIFT_ARENA_URL,
    filterCss: 'brightness(0.9) contrast(1.22) saturate(1.3)',
    tintGradient:
      'radial-gradient(circle at 50% 24%, rgba(239, 68, 68, 0.36) 0%, rgba(127, 29, 29, 0.25) 45%, rgba(0, 0, 0, 0.52) 100%)',
    vignetteGradient:
      'radial-gradient(circle at 50% 45%, rgba(248, 113, 113, 0.08) 10%, rgba(69, 10, 10, 0.56) 62%, rgba(0, 0, 0, 0.94) 100%)',
    accentColor: '#ef4444',
    omenMotif: 'blood-moon',
  },
  {
    id: 'scenario-void-fracture',
    kind: 'scenario',
    scenarioCode: 'HIDDEN SCENARIO // S-02',
    name: 'Abyssal Dimension Tear',
    subtitle: 'Space splits wide as outer probability storms flood in',
    imageUrl: CRIMSON_RIFT_ARENA_URL,
    filterCss: 'hue-rotate(245deg) brightness(0.86) contrast(1.25) saturate(1.35)',
    tintGradient:
      'linear-gradient(155deg, rgba(168, 85, 247, 0.34) 0%, rgba(49, 10, 92, 0.32) 55%, rgba(0, 0, 0, 0.58) 100%)',
    vignetteGradient:
      'radial-gradient(circle at 50% 48%, rgba(192, 132, 252, 0.08) 12%, rgba(28, 8, 56, 0.65) 66%, rgba(0, 0, 0, 0.95) 100%)',
    accentColor: '#c084fc',
    omenMotif: 'void-tear',
  },
  {
    id: 'scenario-cataclysm-flare',
    kind: 'scenario',
    scenarioCode: 'HIDDEN SCENARIO // S-03',
    name: 'Starfall Cataclysm',
    subtitle: 'Scorched basalt ignites beneath falling star embers',
    imageUrl: DARK_STONE_ARENA_URL,
    filterCss: 'sepia(0.55) hue-rotate(-25deg) brightness(0.84) contrast(1.32) saturate(1.6)',
    tintGradient:
      'radial-gradient(circle at 50% 35%, rgba(251, 146, 60, 0.34) 0%, rgba(154, 52, 18, 0.3) 48%, rgba(0, 0, 0, 0.55) 100%)',
    vignetteGradient:
      'radial-gradient(circle at 50% 46%, rgba(253, 186, 116, 0.06) 15%, rgba(67, 20, 7, 0.62) 64%, rgba(0, 0, 0, 0.95) 100%)',
    accentColor: '#fb923c',
    omenMotif: 'starfall',
  },
  {
    id: 'scenario-glacial-stasis',
    kind: 'scenario',
    scenarioCode: 'HIDDEN SCENARIO // S-04',
    name: 'Zero-Kelvin Stasis',
    subtitle: 'Freezing starlight locks every breath in razor frost',
    imageUrl: ABYSSAL_MIST_ARENA_URL,
    filterCss: 'hue-rotate(15deg) brightness(0.92) contrast(1.22) saturate(1.35)',
    tintGradient:
      'radial-gradient(circle at 50% 40%, rgba(56, 189, 248, 0.34) 0%, rgba(12, 74, 110, 0.32) 52%, rgba(0, 0, 0, 0.56) 100%)',
    vignetteGradient:
      'radial-gradient(circle at 50% 46%, rgba(186, 230, 253, 0.08) 12%, rgba(8, 47, 73, 0.64) 64%, rgba(0, 0, 0, 0.95) 100%)',
    accentColor: '#38bdf8',
    omenMotif: 'glacial-rift',
  },
  {
    id: 'scenario-constellation-tribunal',
    kind: 'scenario',
    scenarioCode: 'HIDDEN SCENARIO // S-05',
    name: 'Constellation Tribunal',
    subtitle: 'A thousand unseen constellations turn their gaze downward',
    imageUrl: ASTRAL_ABSTRACT_ARENA_URL,
    filterCss: 'hue-rotate(30deg) brightness(0.56) contrast(1.35) saturate(1.25)',
    tintGradient:
      'radial-gradient(circle at 50% 30%, rgba(250, 204, 21, 0.25) 0%, rgba(190, 24, 93, 0.28) 46%, rgba(0, 0, 0, 0.66) 100%)',
    vignetteGradient:
      'radial-gradient(circle at 50% 44%, rgba(254, 240, 138, 0.06) 14%, rgba(24, 9, 32, 0.72) 66%, rgba(0, 0, 0, 0.96) 100%)',
    accentColor: '#facc15',
    omenMotif: 'astral-eye',
  },
];

/**
 * 5 PVM Bad Omen Battle Arena Backgrounds.
 * Each gives the player an eerie visual illusion / foreshadowing of the monster
 * waiting inside PVM mode.
 */
export const PVM_BAD_OMEN_ARENAS: ArenaBackdropConfig[] = [
  {
    id: 'omen-mire',
    kind: 'bad_omen',
    scenarioCode: 'BAD OMEN // RANK I',
    name: 'Mire of Whispering Roots',
    subtitle: 'Venomous swamp vapor coils around splintered bark',
    foreshadowHint: 'Illusion: Twisted vine limbs & toxic emerald spores drift across the stone.',
    imageUrl: ABYSSAL_MIST_ARENA_URL,
    filterCss: 'hue-rotate(-48deg) brightness(0.84) contrast(1.18) saturate(1.4)',
    tintGradient:
      'radial-gradient(circle at 50% 38%, rgba(16, 185, 129, 0.34) 0%, rgba(6, 78, 59, 0.36) 50%, rgba(0, 0, 0, 0.6) 100%)',
    vignetteGradient:
      'radial-gradient(circle at 50% 46%, rgba(110, 231, 183, 0.06) 16%, rgba(2, 44, 34, 0.66) 66%, rgba(0, 0, 0, 0.95) 100%)',
    accentColor: '#10b981',
    omenMotif: 'mire-roots',
  },
  {
    id: 'omen-trench',
    kind: 'bad_omen',
    scenarioCode: 'BAD OMEN // RANK II',
    name: 'Drowned Abyssal Trench',
    subtitle: 'Crushing oceanic pressure warps the sunken floor',
    foreshadowHint: 'Illusion: Colossal pale tentacles coil inside a swirling deep-sea maelstrom.',
    imageUrl: ABYSSAL_MIST_ARENA_URL,
    filterCss: 'hue-rotate(12deg) brightness(0.82) contrast(1.24) saturate(1.45)',
    tintGradient:
      'radial-gradient(circle at 50% 42%, rgba(34, 211, 238, 0.34) 0%, rgba(8, 51, 68, 0.42) 52%, rgba(0, 0, 0, 0.64) 100%)',
    vignetteGradient:
      'radial-gradient(circle at 50% 44%, rgba(34, 211, 238, 0.08) 12%, rgba(7, 29, 51, 0.72) 66%, rgba(0, 0, 0, 0.96) 100%)',
    accentColor: '#22d3ee',
    omenMotif: 'kraken-tentacles',
  },
  {
    id: 'omen-rift',
    kind: 'bad_omen',
    scenarioCode: 'BAD OMEN // RANK III',
    name: 'Fractured Hunt Grounds',
    subtitle: 'Dimensional static crackles where apex claws just struck',
    foreshadowHint: 'Illusion: Triple violet claw-rifts slash across the fractured arena stones.',
    imageUrl: CRIMSON_RIFT_ARENA_URL,
    filterCss: 'hue-rotate(265deg) brightness(0.84) contrast(1.26) saturate(1.38)',
    tintGradient:
      'radial-gradient(circle at 50% 35%, rgba(168, 85, 247, 0.34) 0%, rgba(88, 28, 135, 0.38) 48%, rgba(0, 0, 0, 0.62) 100%)',
    vignetteGradient:
      'radial-gradient(circle at 50% 45%, rgba(216, 180, 254, 0.08) 12%, rgba(39, 13, 66, 0.7) 64%, rgba(0, 0, 0, 0.96) 100%)',
    accentColor: '#a855f7',
    omenMotif: 'chimera-claws',
  },
  {
    id: 'omen-crypt',
    kind: 'bad_omen',
    scenarioCode: 'BAD OMEN // RANK IV · ??',
    name: "Pale Monarch's Ossuary",
    subtitle: 'Spectral embers hover in dead silence; scanners return ??',
    foreshadowHint: 'Illusion: A shattered golden crown floats above ghostly soulfire mist.',
    imageUrl: ABYSSAL_MIST_ARENA_URL,
    filterCss: 'grayscale(0.55) brightness(0.76) contrast(1.32)',
    tintGradient:
      'radial-gradient(circle at 50% 32%, rgba(250, 204, 21, 0.24) 0%, rgba(148, 163, 184, 0.22) 45%, rgba(0, 0, 0, 0.68) 100%)',
    vignetteGradient:
      'radial-gradient(circle at 50% 42%, rgba(226, 232, 240, 0.08) 10%, rgba(15, 23, 42, 0.78) 62%, rgba(0, 0, 0, 0.98) 100%)',
    accentColor: '#fbbf24',
    omenMotif: 'lich-crown',
  },
  {
    id: 'omen-calamity',
    kind: 'bad_omen',
    scenarioCode: 'BAD OMEN // RANK V · ??',
    name: "Ashen Dragon's Crucible",
    subtitle: 'Black flame ash chokes the sky; every readout reads ??',
    foreshadowHint: 'Illusion: Monstrous obsidian dragon wings blot out a burning crimson eclipse.',
    imageUrl: CRIMSON_RIFT_ARENA_URL,
    filterCss: 'brightness(0.74) contrast(1.38) saturate(1.45)',
    tintGradient:
      'radial-gradient(circle at 50% 26%, rgba(244, 63, 94, 0.4) 0%, rgba(69, 10, 10, 0.48) 46%, rgba(0, 0, 0, 0.72) 100%)',
    vignetteGradient:
      'radial-gradient(circle at 50% 42%, rgba(251, 113, 133, 0.08) 10%, rgba(28, 6, 12, 0.82) 60%, rgba(0, 0, 0, 0.99) 100%)',
    accentColor: '#f43f5e',
    omenMotif: 'wyrm-wings',
  },
];

export const ALL_ARENA_BACKDROPS: ArenaBackdropConfig[] = [
  DEFAULT_PVP_ARENA,
  ...HIDDEN_SCENARIO_ARENAS,
  ...PVM_BAD_OMEN_ARENAS,
];

export function getArenaBackdropById(id?: string | null): ArenaBackdropConfig {
  if (!id) return DEFAULT_PVP_ARENA;
  return ALL_ARENA_BACKDROPS.find((arena) => arena.id === id) ?? DEFAULT_PVP_ARENA;
}
