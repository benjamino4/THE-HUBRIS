import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  BookOpen,
  CalendarCheck,
  ChevronRight,
  Shield,
  Skull,
  Swords,
  UserPlus,
} from 'lucide-react';
import { CharacterCard } from './CharacterCard';
import { HeroProjectionPortrait } from './HeroProjectionPortrait';
import { STORY_CAMPAIGN_CHAPTERS } from '../data/storyCampaign';
import { getNextPendingStoryChapter } from '../utils/storyCampaign';
import { getReadyGiantStoryCount } from '../utils/storySystem';
import { GIANT_STORIES } from '../data/stories';
import { triggerHapticImpact } from '../utils/haptics';
import {
  getHeroRimTheme,
  HERO_CARD_MINI_TILT,
  HOME_CENTERPIECE_VARIANTS,
  HOME_DISCS_SLIDE_VARIANTS,
  HOME_ORBIT_EMERGE_VARIANTS,
  HOME_RISE_OBELISK_VARIANTS,
  HOME_SLIDE_LEFT_VARIANTS,
  HOME_SPATIAL_STAGE_VARIANTS,
} from '../utils/spatialHud';
import {
  Character,
  DailyScenarioState,
  GameUiConfig,
  StoryCampaignState,
  StoryState,
} from '../types';

export interface HomeAllyOrb {
  id: string;
  name: string;
  initials: string;
  status: string;
  accent: string;
}

interface HomeSpatialStageProps {
  character: Character;
  maxWil: number;
  activeUnspentStatPoints: number;
  allies: HomeAllyOrb[];
  storyCampaign: StoryCampaignState;
  dailyScenarios: DailyScenarioState;
  storyState: StoryState;
  uiConfig: GameUiConfig;
  onInspectHero: () => void;
  onOpenAllies: () => void;
  onOpenInvite: () => void;
  onContinueStory: (chapterId: string) => void;
  onFindMatch: () => void;
  onHuntMonster: () => void;
  onOpenDailies: () => void;
  onOpenFables: () => void;
  onOpenProfile: () => void;
}

// Tight curved orbital arc hugging the right edge of the compact ID card
const ALLY_ORBIT_COORDS = [
  { xPct: 18, yPct: 10 },
  { xPct: 54, yPct: 29 },
  { xPct: 68, yPct: 50 },
  { xPct: 54, yPct: 71 },
  { xPct: 18, yPct: 90 },
];

export const HomeSpatialStage: React.FC<HomeSpatialStageProps> = ({
  character,
  allies,
  storyCampaign,
  dailyScenarios,
  storyState,
  uiConfig,
  onInspectHero,
  onOpenAllies,
  onOpenInvite,
  onContinueStory,
  onFindMatch,
  onHuntMonster,
  onOpenDailies,
  onOpenFables,
  onOpenProfile,
}) => {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const heroRimTheme = getHeroRimTheme(character.primaryType);
  const activeEpisode = getNextPendingStoryChapter(storyCampaign);
  const clearedCount = storyCampaign.completedChapterIds.length;
  const claimedDailies = dailyScenarios.tasks.filter((t) => t.claimed).length;
  const awakenedFables = storyState.unlockedGiantStoryIds.length;
  const readyFables = getReadyGiantStoryCount(storyState);

  return (
    <motion.section
      key="tab-home"
      data-testid="home-spatial-stage"
      aria-label="Home Spatial Sanctuary"
      variants={HOME_SPATIAL_STAGE_VARIANTS}
      initial="hidden"
      animate="visible"
      exit="exit"
      style={{ perspective: '1200px' }}
      className="gpu-accelerated relative flex-1 min-h-0 w-full overflow-hidden select-none"
    >
      {/* ================================================================= */}
      {/* 1. DOMINANT 3D CENTERPIECE: FULL-BODY ABYSSAL KNIGHT (x: 0, ~80%H) */}
      {/* ================================================================= */}
      <motion.div
        variants={HOME_CENTERPIECE_VARIANTS}
        style={{
          maskImage: 'linear-gradient(to bottom, black 87%, transparent 99%)',
          WebkitMaskImage: 'linear-gradient(to bottom, black 87%, transparent 99%)',
        }}
        className="gpu-accelerated absolute left-1/2 -translate-x-1/2 top-[-3%] h-[102%] sm:top-[-2%] sm:h-[100%] w-[350px] min-[390px]:w-[380px] sm:w-[500px] lg:w-[600px] z-10 pointer-events-auto flex items-center justify-center"
      >
        <HeroProjectionPortrait
          character={character}
          onInspect={() => {
            triggerHapticImpact('medium');
            onInspectHero();
          }}
          className="w-full h-full"
        />
      </motion.div>

      {/* ================================================================= */}
      {/* 2. TOP-RIGHT ARCHIVE MEDALLIONS (Dailies / Fables / Dossier)      */}
      {/* ================================================================= */}
      <motion.div
        variants={HOME_ORBIT_EMERGE_VARIANTS}
        className="gpu-accelerated absolute top-[4px] right-[4px] sm:top-[8px] sm:right-[1.5%] z-30 flex items-center gap-1.5"
      >
        <button
          type="button"
          onClick={() => {
            triggerHapticImpact('medium');
            onOpenDailies();
          }}
          aria-label="Open Daily Scenarios"
          className="min-h-[32px] px-2.5 py-1 rounded-full bg-black/75 border border-cyan-300/35 hover:border-cyan-300/75 text-[10px] font-mono font-bold text-cyan-200 inline-flex items-center gap-1 cursor-pointer transition-colors"
        >
          <CalendarCheck className="w-3 h-3 text-cyan-300" aria-hidden="true" />
          <span className="tabular-nums">
            {claimedDailies}/{dailyScenarios.tasks.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            triggerHapticImpact('medium');
            onOpenFables();
          }}
          aria-label="Open Stories and Fables"
          className="min-h-[32px] px-2.5 py-1 rounded-full bg-black/75 border border-amber-300/35 hover:border-amber-300/75 text-[10px] font-mono font-bold text-amber-200 inline-flex items-center gap-1 cursor-pointer transition-colors"
        >
          <BookOpen className="w-3 h-3 text-amber-300" aria-hidden="true" />
          <span className="tabular-nums">
            {readyFables > 0 ? `${readyFables} Ready` : `${awakenedFables}/${GIANT_STORIES.length}`}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            triggerHapticImpact('medium');
            onOpenProfile();
          }}
          aria-label="Full Dossier"
          className="hidden sm:inline-flex min-h-[32px] px-3 py-1 rounded-full bg-black/75 border border-white/25 hover:border-white/60 text-[10px] font-crest font-bold uppercase tracking-wider text-white/90 items-center gap-1 cursor-pointer transition-colors"
        >
          <Shield className="w-3 h-3 text-cyan-300" aria-hidden="true" />
          <span>Dossier</span>
        </button>
      </motion.div>

      {/* ================================================================= */}
      {/* 3. TOP-LEFT FLOATING COMPACT 3D ID CARD + TIGHT ALLY ORBITAL ARC  */}
      {/* ================================================================= */}
      <motion.div
        variants={HOME_SLIDE_LEFT_VARIANTS}
        style={{ perspective: '1200px' }}
        className="gpu-accelerated absolute left-[4px] sm:left-[1.5%] top-[4px] sm:top-[8px] z-30 flex items-start pointer-events-none"
      >
        <motion.div
          data-testid="home-angled-id-card"
          animate={prefersReducedMotion ? undefined : { y: [0, -4, 0] }}
          transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
          whileHover={{ rotateY: 8, rotateX: 4, scale: 1.04 }}
          onClick={() => {
            triggerHapticImpact('medium');
            onInspectHero();
          }}
          role="button"
          tabIndex={0}
          aria-label="Tap to inspect full character card lore and stats"
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              triggerHapticImpact('medium');
              onInspectHero();
            }
          }}
          style={{
            rotateY: HERO_CARD_MINI_TILT.rotateY,
            rotateX: HERO_CARD_MINI_TILT.rotateX,
            transformStyle: 'preserve-3d',
            boxShadow: `0 20px 42px rgba(0,0,0,0.94), 0 8px 18px rgba(0,0,0,0.85), ${heroRimTheme.rimShadow}`,
            borderColor: heroRimTheme.rimBorderColor,
          }}
          className="gpu-accelerated pointer-events-auto relative w-[86px] min-[390px]:w-[92px] sm:w-[114px] lg:w-[126px] rounded-xl border p-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 shrink-0"
        >
          <CharacterCard character={character} stats={character.stats} />
        </motion.div>

        {/* TIGHT CURVED ORBITAL ARC OF NEBULA ALLIES (RI, VA, KY, OR, LY) */}
        <motion.div
          variants={HOME_ORBIT_EMERGE_VARIANTS}
          data-testid="nebula-allies-orbit"
          className="gpu-accelerated relative -ml-3.5 sm:-ml-2 mt-0.5 w-[44px] sm:w-[58px] h-[126px] sm:h-[162px] pointer-events-none"
        >
          {/* Subtle Curved Orbital Ring Hugging the Card's Right Edge */}
          <svg
            viewBox="0 0 60 164"
            aria-hidden="true"
            className="absolute inset-0 w-full h-full overflow-visible"
          >
            <defs>
              <linearGradient id="allyArcConduit" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="rgba(34,211,238,0.75)" />
                <stop offset="50%" stopColor="rgba(168,85,247,0.75)" />
                <stop offset="100%" stopColor="rgba(34,211,238,0.45)" />
              </linearGradient>
            </defs>
            <path
              d="M 8 14 Q 56 82, 8 150"
              fill="none"
              stroke="url(#allyArcConduit)"
              strokeWidth="1.2"
              strokeDasharray="3 3"
            />
          </svg>

          {allies.slice(0, 5).map((ally, idx) => {
            const coord = ALLY_ORBIT_COORDS[idx] ?? ALLY_ORBIT_COORDS[0];
            return (
              <motion.button
                key={ally.id}
                type="button"
                onClick={() => {
                  triggerHapticImpact('medium');
                  onOpenAllies();
                }}
                animate={
                  prefersReducedMotion
                    ? undefined
                    : { y: [0, idx % 2 === 0 ? -2.5 : 2.5, 0] }
                }
                transition={{
                  duration: 3.4 + idx * 0.4,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
                whileHover={{ scale: 1.18 }}
                whileTap={{ scale: 0.92 }}
                aria-label={`Inspect ally ${ally.name} (${ally.status})`}
                style={{
                  left: `${coord.xPct}%`,
                  top: `${coord.yPct}%`,
                  boxShadow:
                    ally.status === 'Online'
                      ? '0 0 12px rgba(52,211,153,0.5)'
                      : ally.status === 'In Duel'
                        ? '0 0 12px rgba(244,63,94,0.5)'
                        : '0 0 10px rgba(34,211,238,0.35)',
                }}
                className={`gpu-accelerated pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 w-[26px] h-[26px] sm:w-[30px] sm:h-[30px] rounded-full border-[1.5px] bg-gradient-to-br ${ally.accent} flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                  ally.status === 'Online'
                    ? 'border-emerald-300'
                    : ally.status === 'In Duel'
                      ? 'border-rose-400'
                      : ally.status === 'Invited'
                        ? 'border-amber-300'
                        : 'border-cyan-300/70'
                }`}
              >
                <span className="font-crest text-[8.5px] sm:text-[9.5px] font-black text-white leading-none">
                  {ally.initials}
                </span>
              </motion.button>
            );
          })}

          {/* Compact Invite Ally Node Tucked Under the Arc */}
          <motion.button
            type="button"
            onClick={() => {
              triggerHapticImpact('medium');
              onOpenInvite();
            }}
            whileHover={{ scale: 1.14 }}
            whileTap={{ scale: 0.92 }}
            aria-label="Invite Nebula Ally"
            style={{
              left: '4%',
              top: '108%',
            }}
            className="gpu-accelerated pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-cyan-950/90 border border-cyan-300/60 shadow-[0_0_12px_rgba(34,211,238,0.4)] flex items-center justify-center text-cyan-200 hover:text-white cursor-pointer"
          >
            <UserPlus className="w-3 h-3" aria-hidden="true" />
          </motion.button>
        </motion.div>
      </motion.div>

      {/* ================================================================= */}
      {/* 4. BOTTOM-LEFT: SLEEK TRANSLUCENT OBSIDIAN GLASS STORY HUD PANEL  */}
      {/* ================================================================= */}
      <motion.div
        variants={HOME_RISE_OBELISK_VARIANTS}
        data-testid="home-holographic-obelisk"
        className="gpu-accelerated absolute left-[4px] sm:left-[1.5%] bottom-[6px] sm:bottom-[10px] z-30 w-[44%] min-[390px]:w-[43%] sm:w-[272px] lg:w-[298px] max-w-[52%]"
      >
        <div className="relative overflow-hidden rounded-2xl bg-[#070913]/58 backdrop-blur-md border border-cyan-300/35 shadow-[0_14px_34px_rgba(0,0,0,0.75),0_0_24px_rgba(34,211,238,0.16),inset_0_1px_0_rgba(165,243,252,0.18)] px-2 py-1.5 sm:px-3.5 sm:py-2.5 flex flex-col gap-1 sm:gap-1.5">
          {/* Subtle Holographic Scanlines Overlay */}
          <div
            aria-hidden="true"
            className="story-holo-scanlines pointer-events-none absolute inset-0 opacity-25"
          />

          <div className="relative z-10 flex items-center justify-between gap-2 text-[8px] sm:text-[9.5px] font-mono text-cyan-200/75 tabular-nums">
            <span className="truncate">
              {clearedCount}/{STORY_CAMPAIGN_CHAPTERS.length} Scenarios
            </span>
            <span className="shrink-0 text-amber-300/90">
              {activeEpisode.episodeNumber === 2 ? 'Active' : 'Story'}
            </span>
          </div>

          <h1 className="relative z-10 font-crest text-[10.5px] min-[390px]:text-[11.5px] sm:text-sm font-black uppercase tracking-[0.05em] leading-tight text-cyan-100 drop-shadow-[0_0_14px_rgba(34,211,238,0.65)]">
            CHAPTER 2: THE SILENT CITY
          </h1>

          <motion.button
            type="button"
            data-testid="home-obelisk-continue-btn"
            aria-label="CHAPTER 2: THE SILENT CITY — CONTINUE STORY"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => {
              triggerHapticImpact('medium');
              onContinueStory(activeEpisode.id);
            }}
            style={{
              boxShadow:
                '0 0 18px rgba(34,211,238,0.36), inset 0 1px 0 rgba(165,243,252,0.45)',
            }}
            className="gpu-accelerated relative z-10 w-full py-1.5 sm:py-2 px-2.5 rounded-xl bg-gradient-to-r from-cyan-950/85 via-sky-900/80 to-cyan-950/85 hover:from-cyan-900/90 hover:to-sky-800/90 border border-cyan-300/75 font-crest text-[9.5px] sm:text-[11px] font-black uppercase tracking-[0.12em] text-cyan-100 inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200 transition-colors"
          >
            <span>CONTINUE STORY</span>
            <ChevronRight className="w-3 h-3 text-cyan-200 shrink-0" aria-hidden="true" />
          </motion.button>
        </div>
      </motion.div>

      {/* ================================================================= */}
      {/* 5. BOTTOM-RIGHT: SLEEK DARK-METALLIC HOLOGRAPHIC ACTION ORBS      */}
      {/* ================================================================= */}
      <motion.div
        variants={HOME_DISCS_SLIDE_VARIANTS}
        data-testid="home-action-portal-discs"
        className="gpu-accelerated absolute right-[4px] sm:right-[1.5%] bottom-[6px] sm:bottom-[10px] z-30 flex items-end gap-1.5 sm:gap-3"
      >
        {/* DISC 1: FIND MATCH */}
        <div className="relative flex flex-col items-center">
          <motion.div
            aria-hidden="true"
            animate={prefersReducedMotion ? undefined : { y: [0, -3, 0] }}
            transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
            className="gpu-accelerated pointer-events-none -mb-2 z-20 w-5 h-5 sm:w-7 sm:h-7 rounded-full bg-gradient-to-b from-cyan-400/25 to-slate-950/95 border border-cyan-300/70 shadow-[0_0_16px_rgba(34,211,238,0.55)] flex items-center justify-center"
          >
            <Swords className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 text-cyan-100" />
          </motion.div>

          <motion.button
            type="button"
            data-testid="home-find-match-btn"
            whileHover={{ scale: 1.07, y: -2 }}
            whileTap={{ scale: 0.93 }}
            onClick={() => {
              triggerHapticImpact('medium');
              onFindMatch();
            }}
            style={{
              boxShadow:
                '0 14px 30px rgba(0,0,0,0.9), 0 0 24px rgba(34,211,238,0.34), inset 0 1px 8px rgba(165,243,252,0.5)',
            }}
            className="gpu-accelerated relative overflow-hidden w-[58px] h-[58px] min-[390px]:w-[62px] min-[390px]:h-[62px] sm:w-[82px] sm:h-[82px] rounded-full bg-gradient-to-b from-slate-800/90 via-cyan-950/95 to-[#050a14] border border-cyan-300/70 flex flex-col items-center justify-center p-1 text-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-2.5 top-1 h-1/3 rounded-full bg-gradient-to-b from-white/25 to-transparent"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-1.5 rounded-full border border-cyan-200/25"
            />
            <span className="relative z-10 font-crest text-[8px] sm:text-[10px] font-black uppercase tracking-[0.05em] leading-[1.15] text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] max-w-[50px] sm:max-w-[68px]">
              {uiConfig.findMatchLabel || 'FIND MATCH'}
            </span>
          </motion.button>
        </div>

        {/* DISC 2: PVM HUNT */}
        <div className="relative flex flex-col items-center">
          <motion.div
            aria-hidden="true"
            animate={prefersReducedMotion ? undefined : { y: [0, -3, 0] }}
            transition={{ duration: 3.1, delay: 0.35, repeat: Infinity, ease: 'easeInOut' }}
            className="gpu-accelerated pointer-events-none -mb-2 z-20 w-5 h-5 sm:w-7 sm:h-7 rounded-full bg-gradient-to-b from-rose-400/25 to-slate-950/95 border border-rose-300/70 shadow-[0_0_16px_rgba(244,63,94,0.58)] flex items-center justify-center"
          >
            <Skull className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 text-rose-100" />
          </motion.div>

          <motion.button
            type="button"
            data-testid="home-pvm-hunt-btn"
            whileHover={{ scale: 1.07, y: -2 }}
            whileTap={{ scale: 0.93 }}
            onClick={() => {
              triggerHapticImpact('medium');
              onHuntMonster();
            }}
            style={{
              boxShadow:
                '0 14px 30px rgba(0,0,0,0.9), 0 0 24px rgba(244,63,94,0.38), inset 0 1px 8px rgba(253,164,175,0.45)',
            }}
            className="gpu-accelerated relative overflow-hidden w-[58px] h-[58px] min-[390px]:w-[62px] min-[390px]:h-[62px] sm:w-[82px] sm:h-[82px] rounded-full bg-gradient-to-b from-zinc-800/90 via-rose-950/95 to-[#120409] border border-rose-300/70 flex flex-col items-center justify-center p-1 text-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-200"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-2.5 top-1 h-1/3 rounded-full bg-gradient-to-b from-white/25 to-transparent"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-1.5 rounded-full border border-rose-200/25"
            />
            <span className="relative z-10 font-crest text-[8px] sm:text-[10px] font-black uppercase tracking-[0.05em] leading-[1.15] text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] max-w-[50px] sm:max-w-[68px]">
              {uiConfig.pvmHuntLabel || 'PVM HUNT'}
            </span>
          </motion.button>
        </div>
      </motion.div>
    </motion.section>
  );
};
