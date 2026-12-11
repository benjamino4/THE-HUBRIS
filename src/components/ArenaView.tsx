import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  EyeOff,
  Flame,
  Layers,
  RotateCcw,
  Shield,
  Skull,
  Sparkles,
  Sword,
  Wind,
} from 'lucide-react';
import { ArenaBackdropLayer } from './ArenaBackdropLayer';
import { ArenaVfxCanvas, ArenaVfxCanvasHandle } from './ArenaVfxCanvas';
import { CharacterCard } from './CharacterCard';
import { LiquidBar } from './LiquidBar';
import { OrvSystemWindow } from './OrvSystemWindow';
import { SkillCard } from './SkillCard';
import { StarStreamCardBack } from './SkillCard3D';
import { StigmaIcon } from './StigmaIcon';
import { useParallax } from '../hooks/useParallax';
import { playSoundEffect } from '../utils/audioEngine';
import {
  buildDeckDrawDealMotion,
  buildSkillZoneDealMotion,
} from '../utils/cardDealAnimation';
import {
  computeCombatStatsPreview,
  computePvmRetreatPenalty,
  mergeSystemOverride,
} from '../utils/battleEngine';
import { triggerHapticImpact } from '../utils/haptics';
import {
  AlignmentState,
  ArenaBackdropConfig,
  ArenaFighterState,
  BattleMode,
  BattleResultResponse,
  CombatAction,
  GrantedFragmentRecord,
  JudgmentChoice,
  MonsterDefinition,
  OpponentStigmaBadge,
  PlayerStats,
  SkillCardData,
  SkillSlotRole,
  SystemOverrideConfig,
  TriggeredStigmaEvent,
  TurnPhase,
} from '../types';

const CARD_BACK_PATTERN_STYLE: React.CSSProperties = {
  backgroundColor: '#11061c',
  backgroundImage:
    'radial-gradient(circle at 50% 50%, rgba(244, 63, 94, 0.36) 0%, rgba(59, 7, 100, 0.48) 55%, rgba(8, 4, 16, 0.98) 100%), repeating-linear-gradient(45deg, rgba(251, 191, 36, 0.1) 0px, rgba(251, 191, 36, 0.1) 1px, transparent 1px, transparent 6px)',
};

export interface ArenaFloatingPop {
  id: number;
  text: string;
  tone: 'damage' | 'block';
}

export interface ArenaViewProps {
  arenaPitRef: React.RefObject<HTMLDivElement | null>;
  vfxCanvasRef: React.RefObject<ArenaVfxCanvasHandle | null>;
  opponentCardBoxRef: React.RefObject<HTMLDivElement | null>;
  playerCardBoxRef: React.RefObject<HTMLDivElement | null>;
  playerDropZoneRef: React.RefObject<HTMLDivElement | null>;
  systemOverride: SystemOverrideConfig;
  opponent: ArenaFighterState;
  player: ArenaFighterState;
  turn: TurnPhase;
  playerAction: CombatAction | null;
  opponentAction: CombatAction | null;
  isShaking: boolean;
  isChromaticAberration: boolean;
  activeArena: ArenaBackdropConfig;
  arenaStatusNote: string | null;
  scenarioTriggerBanner: ArenaBackdropConfig | null;
  isSkillWarpActive: boolean;
  isClashFlash: boolean;
  isCritCrimsonFlash: boolean;
  currentPrediction: { hudWhisper: string };
  studyCounterReason: string | null;
  opponentBurnDamage: number;
  opponentStunnedTurns: number;
  activeMonster: MonsterDefinition | null;
  oppHpHidden: boolean;
  battleMode: BattleMode;
  matchResult: 'VICTORY' | 'DEFEAT' | 'ESCAPED' | null;
  turnBadgeText: string;
  isTimeDilation: boolean;
  opponentLockedIn: boolean;
  oppDefeated: boolean;
  playerDefeated: boolean;
  critShockwaveId: number | null;
  opponentPop: ArenaFloatingPop | null;
  playerEquipCard: SkillCardData | null;
  playerTrapCard: SkillCardData | null;
  opponentEquipCard: SkillCardData | null;
  opponentTrapCard: SkillCardData | null;
  revealOpponentTrap: boolean;
  playerStamina: number;
  playerMaxStamina: number;
  opponentStamina: number;
  opponentMaxStamina: number;
  playerShieldShattered: boolean;
  opponentShieldShattered: boolean;
  equipDrainActive: boolean;
  isHoveringPlayerZone: boolean;
  isDraggingSkill: boolean;
  playerHpPct: number;
  inMatchStatBuffs: Partial<PlayerStats>;
  activeSummon: { hp: number; dmg: number } | null;
  graveyardPulse: boolean;
  shieldImpactId: number | null;
  playerPop: ArenaFloatingPop | null;
  arenaPreview: ReturnType<typeof computeCombatStatsPreview>;
  liveFleeChancePct: number;
  isDrawingCard: boolean;
  drawingCardPreview?: SkillCardData | null;
  lastDrawnSkillId?: string | null;
  activatingSkillFlight?: {
    skill: SkillCardData;
    flightId: number;
    fromX: number;
    fromY: number;
  } | null;
  graveyardFlyingSkill: SkillCardData | null;
  hand: SkillCardData[];
  poppedSkillId: string | null;
  opponentStigmaBadges: OpponentStigmaBadge[];
  showPreBattleStigmaWarning: boolean;
  activeStigmaEvent: TriggeredStigmaEvent | null;
  onDismissPreBattleWarning: () => void;
  onDismissStigmaEvent?: () => void;
  pendingJudgment: {
    opponent: { id: string; name: string; level: number };
    droppedCoins: number;
  } | null;
  alignment: AlignmentState;
  battleRewards: BattleResultResponse | null;
  skillLevelUpCount: number;
  monsterDropCard: SkillCardData | null;
  earnedStoryGrant: {
    grant: GrantedFragmentRecord;
    readyToUnlock: boolean;
    forgedStoryTitle?: string;
  } | null;
  isStoryBattle?: boolean;
  storyClearSummary?: {
    chapterTitle: string;
    episodeNumber: number;
    unlockedNextTitle?: string;
    rewardCardName?: string;
    isPioneer?: boolean;
    pioneerCardName?: string;
    broadcastMessage?: string;
  } | null;
  storyDefeatPenalty?: {
    coinsLost: number;
    lostCardName?: string;
    message: string;
  } | null;
  showArenaForfeitConfirm: boolean;
  playerCoins: number;
  onArenaHubButtonClick: () => void;
  onUnequipSlot: (role: SkillSlotRole) => void;
  onSelectPlayerAction: (action: CombatAction) => void;
  onLockIn: (overrideAction?: CombatAction) => void;
  onEquipSkillCard: (skill: SkillCardData) => void;
  onSetPoppedSkillId: React.Dispatch<React.SetStateAction<string | null>>;
  onSetIsDraggingSkill: React.Dispatch<React.SetStateAction<boolean>>;
  onUpdateHover: (point: { x: number; y: number }) => boolean;
  onSkillDrop: (skill: SkillCardData, point: { x: number; y: number }) => void;
  onResolveJudgment: (choice: JudgmentChoice) => void;
  onForgeGiantStory: (giantStoryId: string) => { ok: boolean; message: string };
  onPlayAgain: () => void;
  onReturnToDashboard: () => void;
  onSetShowArenaForfeitConfirm: React.Dispatch<React.SetStateAction<boolean>>;
  onConfirmArenaPvmForfeit: () => void;
}

function getFanLayout(idx: number, total: number) {
  if (total <= 1) return { angle: 0, offsetY: 0, zIndex: 20 };
  const center = (total - 1) / 2;
  const dist = idx - center;
  const angle = dist * (total > 3 ? 6.5 : 8.5);
  const offsetY = Math.round(Math.abs(dist) * 5);
  const zIndex = 10 + Math.round(10 - Math.abs(dist));
  return { angle, offsetY, zIndex };
}

const HexShieldOverlay: React.FC<{
  shattered: boolean;
  impactId: number | null;
  prefix: string;
}> = ({ shattered, impactId, prefix }) => {
  if (shattered) {
    return (
      <div
        key={`${prefix}-shatter`}
        aria-hidden="true"
        className="pointer-events-none absolute -inset-3.5 z-40"
      >
        <svg viewBox="0 0 140 180" className="absolute inset-0 w-full h-full hex-shield-shatter-l">
          <polygon points="70,8 70,92 10,136 10,44" fill="rgba(56,189,248,0.28)" stroke="#7dd3fc" strokeWidth="3" />
        </svg>
        <svg viewBox="0 0 140 180" className="absolute inset-0 w-full h-full hex-shield-shatter-r">
          <polygon points="70,92 130,44 130,136 70,172" fill="rgba(244,63,94,0.26)" stroke="#fb7185" strokeWidth="3" />
        </svg>
        <svg viewBox="0 0 140 180" className="absolute inset-0 w-full h-full hex-shield-shatter-t">
          <polygon points="70,8 130,44 70,92 10,44" fill="rgba(186,230,253,0.32)" stroke="#e0f2fe" strokeWidth="2.5" />
        </svg>
      </div>
    );
  }

  return (
    <motion.svg
      key={`${prefix}-hex-shield`}
      viewBox="0 0 140 180"
      aria-hidden="true"
      initial={{ opacity: 0, scale: 0.76 }}
      animate={{
        opacity: impactId ? [1, 0.85, 1] : 0.94,
        scale: impactId ? [1.08, 0.98, 1] : 1,
      }}
      exit={{ opacity: 0, scale: 1.12 }}
      transition={{ duration: 0.24 }}
      className="pointer-events-none absolute -inset-3.5 w-[calc(100%+28px)] h-[calc(100%+28px)] z-40"
      style={{
        filter:
          'drop-shadow(0 0 18px rgba(56, 189, 248, 0.9)) drop-shadow(0 0 6px rgba(255, 255, 255, 0.5))',
      }}
    >
      <polygon
        points="70,8 130,44 130,136 70,172 10,136 10,44"
        fill="rgba(14, 165, 233, 0.22)"
        stroke="#38bdf8"
        strokeWidth="3.2"
      />
      <polygon
        points="70,22 118,52 118,128 70,158 22,128 22,52"
        fill="rgba(186, 230, 253, 0.1)"
        stroke="#e0f2fe"
        strokeWidth="1.5"
        strokeDasharray="6 4"
      />
    </motion.svg>
  );
};

export const ArenaView: React.FC<ArenaViewProps> = ({
  arenaPitRef,
  vfxCanvasRef,
  opponentCardBoxRef,
  playerCardBoxRef,
  playerDropZoneRef,
  systemOverride,
  opponent,
  player,
  turn,
  playerAction,
  opponentAction,
  isShaking,
  isChromaticAberration,
  activeArena,
  arenaStatusNote,
  scenarioTriggerBanner,
  isSkillWarpActive,
  isClashFlash,
  isCritCrimsonFlash,
  studyCounterReason,
  opponentBurnDamage,
  opponentStunnedTurns,
  activeMonster,
  oppHpHidden,
  battleMode,
  matchResult,
  isTimeDilation,
  opponentLockedIn,
  oppDefeated,
  playerDefeated,
  critShockwaveId,
  opponentPop,
  playerEquipCard,
  playerTrapCard,
  opponentEquipCard,
  opponentTrapCard,
  revealOpponentTrap,
  playerStamina,
  playerMaxStamina,
  playerShieldShattered,
  opponentShieldShattered,
  equipDrainActive,
  isHoveringPlayerZone,
  isDraggingSkill,
  activeSummon,
  graveyardPulse,
  shieldImpactId,
  playerPop,
  arenaPreview,
  liveFleeChancePct,
  isDrawingCard,
  drawingCardPreview,
  lastDrawnSkillId,
  activatingSkillFlight,
  graveyardFlyingSkill,
  hand,
  poppedSkillId,
  opponentStigmaBadges,
  showPreBattleStigmaWarning,
  activeStigmaEvent,
  onDismissPreBattleWarning,
  onDismissStigmaEvent,
  pendingJudgment,
  alignment,
  battleRewards,
  skillLevelUpCount,
  monsterDropCard,
  earnedStoryGrant,
  isStoryBattle = false,
  storyClearSummary,
  storyDefeatPenalty,
  showArenaForfeitConfirm,
  playerCoins,
  onArenaHubButtonClick,
  onUnequipSlot,
  onSelectPlayerAction,
  onLockIn,
  onEquipSkillCard,
  onSetPoppedSkillId,
  onSetIsDraggingSkill,
  onUpdateHover,
  onSkillDrop,
  onResolveJudgment,
  onForgeGiantStory,
  onPlayAgain,
  onReturnToDashboard,
  onSetShowArenaForfeitConfirm,
  onConfirmArenaPvmForfeit,
}) => {
  const { x: parallaxX, y: parallaxY } = useParallax(10, true);
  const liveOverride = mergeSystemOverride(systemOverride);
  const hideEnemyStats =
    liveOverride.hideStatsMode === 'Enemy Only' ||
    liveOverride.hideStatsMode === 'All';
  const hidePlayerStats =
    liveOverride.hideStatsMode === 'Player Only' ||
    liveOverride.hideStatsMode === 'All';
  const hasFakeEnemyHp =
    liveOverride.fakeEnemyHp !== null || liveOverride.fakeEnemyMaxHp !== null;
  const shownOppWil = liveOverride.fakeEnemyHp ?? opponent.character.currentWil;
  const shownOppMaxWil = liveOverride.fakeEnemyMaxHp ?? opponent.character.maxWil;
  const effectiveOppHpHidden =
    (oppHpHidden || hideEnemyStats) &&
    !hasFakeEnemyHp &&
    opponent.character.currentWil > 0;

  const isBattleCameraActive =
    turn === 'OPPONENT_THINKING' || turn === 'RESOLVING';
  const showPlayerHexShield =
    playerAction === 'GUARD' &&
    (turn === 'OPPONENT_THINKING' || turn === 'RESOLVING' || playerShieldShattered);
  const showOpponentHexShield =
    opponentAction === 'GUARD' && (turn === 'RESOLVING' || opponentShieldShattered);

  const isCursedStigmaVfx = activeStigmaEvent?.type === 'cursed';
  const isBlessedStigmaVfx = activeStigmaEvent?.type === 'blessed';
  const isLegendaryStigmaVfx = activeStigmaEvent?.type === 'legendary';
  const blessedPlayerAura = isBlessedStigmaVfx && activeStigmaEvent?.owner === 'player';
  const blessedOpponentAura = isBlessedStigmaVfx && activeStigmaEvent?.owner === 'opponent';

  const activePlayerSkill = playerEquipCard ?? playerTrapCard;
  const activePlayerSkillRole: SkillSlotRole | null = playerEquipCard
    ? 'equip'
    : playerTrapCard
      ? 'trap'
      : null;
  const activeOppSkill = opponentEquipCard ?? opponentTrapCard;

  const handleActionClick = (action: CombatAction) => {
    if (turn !== 'PLAYER_TURN' || Boolean(matchResult)) return;
    triggerHapticImpact('light');
    playSoundEffect(action === 'ATTACK' ? 'clang' : 'whoosh');
    onSelectPlayerAction(action);
    onLockIn(action);
  };

  return (
    <div
      style={{ perspective: '1200px' }}
      className="font-ios h-[100dvh] max-h-[100dvh] bg-[#04020a] text-white flex items-center justify-center sm:py-2 overflow-hidden relative"
    >
      {/* Hidden SVG Chromatic Aberration Filter */}
      <svg className="absolute w-0 h-0 pointer-events-none" aria-hidden="true">
        <defs>
          <filter
            id="arena-chromatic-aberration"
            x="-10%"
            y="-10%"
            width="120%"
            height="120%"
          >
            <feColorMatrix
              in="SourceGraphic"
              type="matrix"
              values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
              result="redOnly"
            />
            <feOffset in="redOnly" dx="-7" dy="-2" result="redShifted" />
            <feColorMatrix
              in="SourceGraphic"
              type="matrix"
              values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
              result="greenOnly"
            />
            <feColorMatrix
              in="SourceGraphic"
              type="matrix"
              values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
              result="blueOnly"
            />
            <feOffset in="blueOnly" dx="7" dy="2" result="blueShifted" />
            <feBlend in="redShifted" in2="greenOnly" mode="screen" result="rgBlend" />
            <feBlend in="rgBlend" in2="blueShifted" mode="screen" />
          </filter>
        </defs>
      </svg>

      {/* Main Arena Stage */}
      <motion.div
        ref={arenaPitRef}
        animate={{
          scale: turn === 'RESOLVING' ? 1.08 : isBattleCameraActive ? 1.03 : 1,
          x: isCursedStigmaVfx
            ? [-15, 15, -15, 15, 0]
            : isShaking
              ? [-10, 10, -10, 10, 0]
              : 0,
          y: isShaking ? [3, -4, 3, -3, 0] : 0,
        }}
        transition={{
          scale: { duration: 0.42, ease: [0.16, 1, 0.3, 1] },
          x: { duration: 0.36, ease: 'easeOut' },
          y: { duration: 0.36, ease: 'easeOut' },
        }}
        className={`gpu-accelerated w-full max-w-[440px] md:max-w-[540px] h-[100dvh] max-h-[100dvh] sm:h-[min(830px,92dvh)] sm:rounded-[32px] sm:border sm:border-white/20 bg-[#05030b] flex flex-col justify-between px-3 pt-2 pb-2 relative overflow-hidden ${
          isCursedStigmaVfx
            ? 'stigma-cursed-invert'
            : isLegendaryStigmaVfx
              ? 'stigma-legendary-warp'
              : ''
        }`}
        style={{
          filter:
            isChromaticAberration || isLegendaryStigmaVfx
              ? 'url(#arena-chromatic-aberration)'
              : undefined,
          boxShadow: '0 20px 50px rgba(0, 0, 0, 0.9)',
        }}
      >
        {/* Parallax Dungeon / Scenario Backdrop */}
        <motion.div
          style={{ x: parallaxX, y: parallaxY }}
          className={`pointer-events-none absolute -inset-4 ${
            isBlessedStigmaVfx ? 'stigma-blessed-arena-desat' : ''
          }`}
        >
          <ArenaBackdropLayer arena={activeArena} />
        </motion.div>

        {/* Heavy Edge Vignette */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[5]"
          style={{
            background:
              'radial-gradient(circle at 50% 48%, rgba(26,11,46,0.18) 18%, rgba(5,3,11,0.72) 68%, rgba(0,0,0,0.96) 100%)',
          }}
        />

        {/* Subtle Top-Right Icon-Only Escape / Retreat Control (Zero Center Clutter) */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={() => {
            triggerHapticImpact('light');
            onArenaHubButtonClick();
          }}
          aria-label={
            isStoryBattle && !matchResult
              ? 'Return to Story Chronicle'
              : battleMode === 'pvm' && !matchResult
                ? 'Retreat from PVM battle'
                : 'Exit Arena to Hub'
          }
          className="absolute top-2 right-2.5 z-[75] w-8 h-8 rounded-full bg-[#1A0B2E]/80 backdrop-blur-xl border border-white/20 text-white/80 hover:text-white hover:border-white/45 flex items-center justify-center shadow-[0_8px_20px_rgba(0,0,0,0.75)] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
        </motion.button>

        {/* Blessed Stigma Golden Shockwave */}
        <AnimatePresence>
          {isBlessedStigmaVfx && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-[72] overflow-hidden flex items-center justify-center"
            >
              <div className="w-40 h-40 rounded-full border-4 border-amber-300 shadow-[0_0_40px_rgba(251,191,36,0.9)] stigma-gold-shockwave" />
              {[12, 26, 40, 56, 72, 86].map((leftPct, idx) => (
                <span
                  key={leftPct}
                  className="absolute top-[15%] w-2 h-2 rounded-full bg-amber-300 shadow-[0_0_10px_rgba(251,191,36,0.95)] stigma-gold-particle"
                  style={{
                    left: `${leftPct}%`,
                    animationDelay: `${idx * 0.16}s`,
                  }}
                />
              ))}
            </div>
          )}
        </AnimatePresence>

        {/* Equip Energy Stream Drain */}
        <AnimatePresence>
          {equipDrainActive && playerEquipCard && (
            <motion.svg
              key="equip-energy-stream"
              viewBox="0 0 404 844"
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 1, 0] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.72, ease: 'easeOut' }}
              className="pointer-events-none absolute inset-0 w-full h-full z-[78]"
            >
              <motion.path
                d="M 202 435 C 202 478, 202 518, 202 560"
                fill="none"
                stroke="#00E5FF"
                strokeWidth="12"
                strokeLinecap="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.42, ease: 'easeOut' }}
                style={{ filter: 'blur(5px)' }}
              />
              <motion.path
                d="M 202 435 C 202 478, 202 518, 202 560"
                fill="none"
                stroke="#ffffff"
                strokeWidth="3.5"
                strokeLinecap="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.36, ease: 'easeOut' }}
              />
            </motion.svg>
          )}
        </AnimatePresence>

        {/* Minimal Temporary Combat Alert Toast */}
        <AnimatePresence>
          {arenaStatusNote && (
            <motion.div
              key="arena-status-note"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="pointer-events-none absolute top-2 inset-x-12 z-[93] rounded-full bg-[#1A0B2E]/90 backdrop-blur-xl border border-rose-400/60 px-3 py-1 text-center font-mono text-[10px] font-bold text-rose-100 shadow-xl"
            >
              {arenaStatusNote}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mid-Battle Hidden Scenario Trigger Banner */}
        <AnimatePresence>
          {scenarioTriggerBanner && (
            <motion.div
              key={`scenario-banner-${scenarioTriggerBanner.id}`}
              initial={{ opacity: 0, y: -18, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -14, scale: 0.95 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-none absolute top-[30%] inset-x-4 z-[92] rounded-2xl bg-[#1A0B2E]/92 backdrop-blur-xl border-2 border-red-400/80 px-3.5 py-2 text-center shadow-[0_20px_50px_rgba(0,0,0,0.9)]"
            >
              <span className="block font-mono text-[9px] font-black uppercase tracking-[0.24em] text-red-300">
                {scenarioTriggerBanner.scenarioCode ?? 'HIDDEN SCENARIO TRIGGERED'}
              </span>
              <span className="mt-0.5 block font-crest text-base font-extrabold uppercase tracking-[0.14em] text-white">
                {scenarioTriggerBanner.name}
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 60FPS HTML5 Canvas VFX Layer */}
        <ArenaVfxCanvas ref={vfxCanvasRef} />

        {/* Skill Warp Glow */}
        <AnimatePresence>
          {isSkillWarpActive && (
            <motion.div
              key="skill-lens-warp"
              aria-hidden="true"
              initial={{ opacity: 0, scale: 1.06 }}
              animate={{ opacity: [0, 1, 0.85, 0], scale: [1.06, 1.01, 1] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="gpu-accelerated pointer-events-none absolute inset-0 z-[12]"
              style={{
                background:
                  'radial-gradient(circle at 50% 52%, rgba(0,229,255,0.24) 0%, transparent 66%)',
              }}
            />
          )}
        </AnimatePresence>

        {/* Clash Flash */}
        <AnimatePresence>
          {isClashFlash && (
            <motion.div
              key="clash-impact-flash"
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 0.85, 0] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24, ease: 'easeOut' }}
              className="pointer-events-none absolute inset-0 z-[85]"
              style={{
                background:
                  'radial-gradient(circle at 50% 48%, rgba(255,255,255,0.92) 0%, rgba(248,113,113,0.55) 42%, transparent 80%)',
              }}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {isCritCrimsonFlash && (
            <motion.div
              key="crit-crimson-flash"
              aria-hidden="true"
              initial={{ opacity: 1 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.04, ease: 'linear' }}
              className="pointer-events-none absolute inset-0 z-[89] bg-red-600/30"
            />
          )}
        </AnimatePresence>

        {/* ===================================================================== */}
        {/* 3D PHYSICAL OBSIDIAN TABLE BOARD (perspective: 1000px, rotateX: 15deg) */}
        {/* ===================================================================== */}
        <div
          className="relative z-10 flex-1 min-h-0 flex flex-col justify-between"
          style={{ perspective: '1000px' }}
        >
          <div
            data-testid="arena-3d-table"
            style={{
              transform: 'rotateX(15deg)',
              transformStyle: 'preserve-3d',
            }}
            className="relative flex-1 min-h-0 rounded-[28px] border border-white/20 bg-gradient-to-b from-[#1A0B2E]/85 via-[#090612]/95 to-[#120722]/90 shadow-[0_20px_50px_rgba(0,0,0,0.85),inset_0_0_50px_rgba(0,229,255,0.08)] px-2.5 py-2 flex flex-col justify-between overflow-visible"
          >
            {/* Etched Glowing Arcane Table Runes SVG */}
            <svg
              viewBox="0 0 360 520"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 w-full h-full opacity-30"
            >
              <circle
                cx="180"
                cy="260"
                r="142"
                fill="none"
                stroke="rgba(0, 229, 255, 0.55)"
                strokeWidth="1.2"
                strokeDasharray="10 6"
              />
              <circle
                cx="180"
                cy="260"
                r="108"
                fill="none"
                stroke="rgba(244, 63, 94, 0.5)"
                strokeWidth="1.2"
                strokeDasharray="6 6"
              />
              <line
                x1="24"
                y1="260"
                x2="336"
                y2="260"
                stroke="rgba(255, 255, 255, 0.14)"
                strokeWidth="1"
              />
              <polygon
                points="180,104 295,260 180,416 65,260"
                fill="none"
                stroke="rgba(168, 85, 247, 0.35)"
                strokeWidth="1"
              />
            </svg>

            {/* TOP AREA (OPPONENT): Top-Left Flat Deck · Top-Center Face-down Hand & Card · Top-Right Flat Graveyard */}
            <section aria-label="Opponent Area" className="relative z-20 flex flex-col items-center shrink-0">
              {/* Opponent Face-Down Hand Along Top Edge */}
              <div
                className="flex items-center justify-center -space-x-2.5 mb-1"
                aria-label={`Opponent hand: ${opponent.handCount} cards`}
              >
                {Array.from({ length: opponent.handCount }).map((_, idx) => (
                  <div
                    key={idx}
                    className="w-6 h-8 rounded border border-rose-500/70 overflow-hidden bg-cover-hq shadow-md"
                    style={{
                      ...CARD_BACK_PATTERN_STYLE,
                      transform: `rotate(${(idx - (opponent.handCount - 1) / 2) * 7}deg)`,
                    }}
                  />
                ))}
              </div>

              <div className="w-full grid grid-cols-[64px_1fr_64px] items-start gap-1.5">
                {/* Top-Left: Opponent Flat Deck */}
                <div className="flex flex-col items-start pt-1">
                  <div
                    aria-label={`Opponent Deck: ${opponent.deckCount} cards`}
                    className="w-9 h-12 rounded-md border border-rose-400/50 bg-[#0d0718] overflow-hidden bg-cover-hq shadow-[0_8px_16px_rgba(0,0,0,0.8)] relative"
                    style={
                      opponent.deckCount > 0
                        ? CARD_BACK_PATTERN_STYLE
                        : undefined
                    }
                  >
                    <span className="absolute inset-x-0 bottom-0 bg-black/80 text-[8px] font-mono font-black text-center text-rose-200 tabular-nums">
                      {opponent.deckCount}
                    </span>
                  </div>
                  <span className="mt-0.5 font-mono text-[7.5px] font-bold uppercase tracking-wider text-white/50">
                    DECK
                  </span>
                </div>

                {/* Top-Center: Opponent Character Card + Liquid WILL Bar */}
                <div className="flex flex-col items-center min-w-0">
                  <div className="w-full max-w-[180px] mb-1">
                    <div className="flex items-baseline justify-between gap-1 text-[10px] mb-0.5">
                      <span className="font-crest font-extrabold uppercase tracking-wider text-white truncate">
                        {opponent.character.name}
                      </span>
                      <span className="font-mono text-[9px] font-bold text-rose-200 tabular-nums shrink-0">
                        {effectiveOppHpHidden ? '???' : `${shownOppWil}/${shownOppMaxWil}`}
                      </span>
                    </div>
                    <LiquidBar
                      value={shownOppWil}
                      max={shownOppMaxWil}
                      variant={effectiveOppHpHidden ? 'unknown' : 'hp'}
                      heightClassName="h-2"
                      ariaLabel="Opponent WILL"
                    />
                  </div>

                  <motion.div
                    ref={opponentCardBoxRef}
                    animate={{
                      y: turn === 'RESOLVING' ? (isTimeDilation ? 20 : 42) : 0,
                      scale: turn === 'RESOLVING' ? 1.05 : 1,
                    }}
                    transition={
                      isTimeDilation
                        ? { type: 'spring', stiffness: 48, damping: 18, mass: 2.3 }
                        : { type: 'spring', stiffness: 520, damping: 20, mass: 0.78 }
                    }
                    className={`gpu-accelerated relative w-[72px] min-[390px]:w-[82px] z-30 rounded-xl ${
                      opponentLockedIn
                        ? 'ring-2 ring-red-500 shadow-[0_0_24px_rgba(239,68,68,0.9)]'
                        : ''
                    }`}
                  >
                    <CharacterCard
                      character={opponent.character}
                      stats={opponent.character.stats}
                      isDefeated={oppDefeated}
                      goldenAura={blessedOpponentAura}
                      overrideHideStats={hideEnemyStats && liveOverride.fakeEnemyPwr === null}
                      overrideFakeStats={
                        liveOverride.fakeEnemyPwr !== null
                          ? { pwr: liveOverride.fakeEnemyPwr }
                          : undefined
                      }
                    />

                    <AnimatePresence>
                      {critShockwaveId !== null && (
                        <motion.svg
                          key={critShockwaveId}
                          viewBox="0 0 120 120"
                          aria-hidden="true"
                          initial={{ scale: 0, opacity: 1 }}
                          animate={{ scale: 4.5, opacity: 0 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 z-50 overflow-visible"
                        >
                          <circle cx="60" cy="60" r="36" fill="none" stroke="#ffffff" strokeWidth="5" />
                        </motion.svg>
                      )}
                    </AnimatePresence>

                    <AnimatePresence>
                      {showOpponentHexShield && (
                        <HexShieldOverlay
                          shattered={opponentShieldShattered}
                          impactId={opponentShieldShattered ? Date.now() : null}
                          prefix="opp"
                        />
                      )}
                    </AnimatePresence>

                    <AnimatePresence>
                      {opponentPop && (
                        <motion.div
                          key={opponentPop.id}
                          initial={{ opacity: 0, y: 8, scale: 0.7 }}
                          animate={{ opacity: [0, 1, 1, 0], y: -34, scale: [0.85, 1.25, 1] }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 1.05, ease: 'easeOut' }}
                          className={`pointer-events-none absolute inset-x-0 top-1/3 flex justify-center z-50 font-crest italic text-2xl font-extrabold tracking-wider whitespace-nowrap drop-shadow-[0_4px_12px_rgba(0,0,0,0.98)] ${
                            opponentPop.tone === 'damage' ? 'text-red-400' : 'text-sky-300'
                          }`}
                        >
                          {opponentPop.text}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>

                  {/* Compact Buff / Stigma Row */}
                  {(opponentBurnDamage > 0 ||
                    opponentStunnedTurns > 0 ||
                    opponentStigmaBadges.length > 0 ||
                    studyCounterReason) && (
                    <div className="mt-1 flex items-center justify-center gap-1 flex-wrap">
                      {opponentBurnDamage > 0 && (
                        <span className="font-mono text-[8px] font-black uppercase px-1.5 py-0.5 rounded bg-orange-500/20 border border-orange-400/50 text-orange-200">
                          BURN {opponentBurnDamage}
                        </span>
                      )}
                      {opponentStunnedTurns > 0 && (
                        <span className="font-mono text-[8px] font-black uppercase px-1.5 py-0.5 rounded bg-yellow-500/20 border border-yellow-400/50 text-yellow-200">
                          STUNNED
                        </span>
                      )}
                      {opponentStigmaBadges.map((b) => (
                        <StigmaIcon key={b.id} iconKey={b.iconKey} type={b.type} size="xs" />
                      ))}
                    </div>
                  )}
                </div>

                {/* Top-Right: Opponent Flat Graveyard */}
                <div className="flex flex-col items-end pt-1">
                  <div
                    aria-label={`Opponent Graveyard: ${opponent.graveyardCount} cards`}
                    className="w-9 h-12 rounded-md border border-rose-800/70 bg-black/75 flex flex-col items-center justify-center shadow-[0_8px_16px_rgba(0,0,0,0.8)] relative"
                  >
                    <Skull className="w-3.5 h-3.5 text-rose-400/85" aria-hidden="true" />
                    <span className="font-mono text-[8px] font-black text-rose-200 tabular-nums mt-0.5">
                      {opponent.graveyardCount}
                    </span>
                  </div>
                  <span className="mt-0.5 font-mono text-[7.5px] font-bold uppercase tracking-wider text-white/50">
                    GRAVE
                  </span>
                </div>
              </div>
            </section>

            {/* EXACT CENTER CLASH ZONES: Top = Opponent Skill Slot (Crimson), Bottom = Your Skill Slot (Cyan) */}
            <section
              aria-label="Center Clash Slots"
              className="relative z-20 flex flex-col items-center justify-center gap-2 my-1"
            >
              {/* Top Slot: Opponent Skill Slot (Crimson Glow) */}
              <div
                data-testid="opponent-skill-slot"
                className="w-full max-w-[248px] h-[52px] rounded-2xl bg-[#1A0B2E]/80 backdrop-blur-xl border border-rose-500/70 shadow-[0_0_24px_rgba(244,63,94,0.42),inset_0_0_16px_rgba(244,63,94,0.18)] flex items-center justify-center px-3 overflow-hidden"
              >
                {opponentEquipCard ? (
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="scale-[0.26] -mx-11 pointer-events-none">
                      <SkillCard
                        skill={opponentEquipCard}
                        hideEffectText={Boolean(liveOverride.hideCardText)}
                      />
                    </div>
                    <div className="min-w-0 text-left">
                      <span className="block font-mono text-[8px] font-bold uppercase text-rose-300">
                        CRIMSON SLOT · EQUIP
                      </span>
                      <span className="block font-crest text-[11px] font-extrabold uppercase text-white truncate max-w-[130px]">
                        {opponentEquipCard.name}
                      </span>
                    </div>
                  </div>
                ) : opponentTrapCard ? (
                  revealOpponentTrap ? (
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="scale-[0.26] -mx-11 pointer-events-none">
                        <SkillCard skill={opponentTrapCard} />
                      </div>
                      <span className="font-crest text-[11px] font-extrabold uppercase text-rose-200 truncate">
                        {opponentTrapCard.name}
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-rose-200">
                      <EyeOff className="w-3.5 h-3.5 text-rose-400" aria-hidden="true" />
                      <span className="font-crest text-[10px] font-extrabold uppercase tracking-[0.14em]">
                        Opponent Skill Armed
                      </span>
                    </div>
                  )
                ) : (
                  <span className="inline-flex items-center gap-1.5 font-crest text-[10px] font-bold uppercase tracking-[0.14em] text-rose-300/80">
                    <Flame className="w-3 h-3 text-rose-400" aria-hidden="true" />
                    Opponent Skill Slot
                  </span>
                )}
              </div>

              {/* Bottom Slot: Your Skill Slot (Cyan Glow) */}
              <div
                ref={playerDropZoneRef}
                className="relative w-full max-w-[248px]"
                style={{ perspective: '1000px' }}
              >
                <motion.button
                  type="button"
                  data-testid="your-skill-slot"
                  disabled={!activePlayerSkill || turn !== 'PLAYER_TURN' || Boolean(matchResult)}
                  animate={
                    activatingSkillFlight
                      ? { scale: [1, 1.06, 0.98, 1] }
                      : { scale: 1 }
                  }
                  transition={{ duration: 0.36, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  onClick={() => {
                    if (activePlayerSkillRole) {
                      triggerHapticImpact('light');
                      onUnequipSlot(activePlayerSkillRole);
                    }
                  }}
                  aria-label={
                    activePlayerSkill
                      ? `Equipped ${activePlayerSkill.name}. Tap to return to hand.`
                      : 'Your Skill Slot'
                  }
                  className={`w-full h-[54px] rounded-2xl bg-[#1A0B2E]/85 backdrop-blur-xl border-2 flex items-center justify-center px-3 overflow-hidden transition-all ${
                    isHoveringPlayerZone || isDraggingSkill
                      ? 'border-[#00E5FF] scale-[1.03] shadow-[0_0_30px_rgba(0,229,255,0.68)]'
                      : activePlayerSkill
                        ? 'border-[#00E5FF] shadow-[0_0_26px_rgba(0,229,255,0.5)] cursor-pointer'
                        : 'border-cyan-400/65 shadow-[0_0_20px_rgba(0,229,255,0.32),inset_0_0_16px_rgba(0,229,255,0.16)]'
                  }`}
                >
                  {activePlayerSkill ? (
                    <motion.div
                      key={activePlayerSkill.id}
                      initial={{ scale: 1.18, y: -6, opacity: 0 }}
                      animate={{ scale: 1, y: 0, opacity: 1 }}
                      transition={{ type: 'spring', stiffness: 200, damping: 18 }}
                      className="flex items-center gap-2 min-w-0"
                    >
                      <div className="scale-[0.26] -mx-11 pointer-events-none">
                        <SkillCard skill={activePlayerSkill} />
                      </div>
                      <div className="min-w-0 text-left">
                        <span className="block font-mono text-[8px] font-bold uppercase text-cyan-300">
                          {activePlayerSkillRole === 'trap'
                            ? 'YOUR SKILL · TRAP'
                            : 'YOUR SKILL · EQUIP'}
                        </span>
                        <span className="block font-crest text-[11px] font-extrabold uppercase text-white truncate max-w-[130px]">
                          {activePlayerSkill.name}
                        </span>
                      </div>
                    </motion.div>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 font-crest text-[10px] font-extrabold uppercase tracking-[0.14em] text-cyan-200/90">
                      <Sparkles className="w-3 h-3 text-cyan-300" aria-hidden="true" />
                      Your Skill Slot
                    </span>
                  )}
                </motion.button>

                {/* Card Deal Activation Flight: Hand -> Skill Zone (rotateY 180->0, scale 0.5->1, spring stiffness 200) */}
                <AnimatePresence>
                  {activatingSkillFlight && (
                    <>
                      <motion.div
                        key={`slam-ring-${activatingSkillFlight.flightId}`}
                        data-testid="card-deal-slam-ring"
                        aria-hidden="true"
                        initial={{ scale: 0.45, opacity: 0 }}
                        animate={{ scale: [0.6, 1.15, 1.35], opacity: [0, 0.9, 0] }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.45, delay: 0.14, ease: 'easeOut' }}
                        className="pointer-events-none absolute -inset-1 rounded-2xl border-2 border-cyan-300 shadow-[0_0_28px_rgba(0,229,255,0.85)] z-40"
                      />

                      <motion.div
                        key={`deal-flight-${activatingSkillFlight.flightId}`}
                        data-testid="card-deal-skillzone-flight"
                        aria-hidden="true"
                        {...buildSkillZoneDealMotion({
                          fromX: activatingSkillFlight.fromX,
                          fromY: activatingSkillFlight.fromY,
                          toX: 0,
                          toY: -18,
                        })}
                        exit={{
                          scale: 0.34,
                          y: 0,
                          opacity: 0,
                          transition: { duration: 0.18, ease: 'easeIn' },
                        }}
                        style={{
                          transformStyle: 'preserve-3d',
                        }}
                        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[95] w-32 h-44"
                      >
                        <div
                          style={{
                            transform: 'translateZ(2px)',
                            backfaceVisibility: 'hidden',
                            WebkitBackfaceVisibility: 'hidden',
                          }}
                          className="absolute inset-0"
                        >
                          <SkillCard
                            skill={activatingSkillFlight.skill}
                            interactiveMode="showcase"
                            isDrawn
                            showReflection={false}
                          />
                        </div>
                        <div
                          style={{
                            transform: 'rotateY(180deg) translateZ(2px)',
                            backfaceVisibility: 'hidden',
                            WebkitBackfaceVisibility: 'hidden',
                          }}
                          className="absolute inset-0"
                        >
                          <StarStreamCardBack
                            rarity={activatingSkillFlight.skill.rarity}
                            isCursed={Boolean(activatingSkillFlight.skill.isCursed)}
                          />
                        </div>
                      </motion.div>
                    </>
                  )}
                </AnimatePresence>
              </div>
            </section>

            {/* BOTTOM AREA (PLAYER): Bottom-Left Deck · Bottom-Center Card & Liquid Bars · Bottom-Right Graveyard */}
            <section aria-label="Player Area" className="relative z-20 flex flex-col items-center shrink-0">
              <div className="w-full grid grid-cols-[64px_1fr_64px] items-end gap-1.5">
                {/* Bottom-Left: Physical Deck Stack */}
                <div
                  aria-label={`Deck: ${player.deckCount} cards`}
                  className="flex flex-col items-start pb-0.5"
                >
                  <div className="relative w-10 h-13">
                    {player.deckCount > 2 && (
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 translate-y-[4px] rounded-md bg-zinc-900 border border-white/15"
                      />
                    )}
                    {player.deckCount > 1 && (
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 translate-y-[2px] rounded-md bg-zinc-800 border border-white/20"
                      />
                    )}
                    <div
                      className={`relative w-full h-full rounded-md border overflow-hidden bg-cover-hq shadow-[0_10px_20px_rgba(0,0,0,0.85)] ${
                        turn === 'DRAW_PHASE' && player.deckCount > 0
                          ? 'border-cyan-300 shadow-[0_0_16px_rgba(0,229,255,0.75)]'
                          : 'border-cyan-400/45'
                      }`}
                      style={
                        player.deckCount > 0
                          ? CARD_BACK_PATTERN_STYLE
                          : { backgroundColor: 'rgba(12, 8, 22, 0.9)' }
                      }
                    >
                      <span className="absolute inset-x-0 bottom-0 bg-black/80 text-[8px] font-mono font-black text-center text-cyan-200 tabular-nums">
                        {player.deckCount}
                      </span>
                    </div>
                  </div>
                  <span className="mt-1 font-mono text-[7.5px] font-bold uppercase tracking-wider text-white/55">
                    DECK
                  </span>
                </div>

                {/* Bottom-Center: Player Character Card + Liquid WILL & Stamina Bars */}
                <div className="flex flex-col items-center min-w-0">
                  <motion.div
                    ref={playerCardBoxRef}
                    animate={{
                      y: turn === 'RESOLVING' ? (isTimeDilation ? -20 : -42) : 0,
                      scale: turn === 'RESOLVING' ? 1.05 : 1,
                    }}
                    transition={
                      isTimeDilation
                        ? { type: 'spring', stiffness: 48, damping: 18, mass: 2.3 }
                        : { type: 'spring', stiffness: 520, damping: 20, mass: 0.78 }
                    }
                    className="gpu-accelerated relative w-[74px] min-[390px]:w-[84px] z-30"
                  >
                    <CharacterCard
                      character={player.character}
                      stats={player.character.stats}
                      isDefeated={playerDefeated}
                      goldenAura={blessedPlayerAura}
                      overrideHideStats={hidePlayerStats}
                    />

                    <AnimatePresence>
                      {showPlayerHexShield && (
                        <HexShieldOverlay
                          shattered={playerShieldShattered}
                          impactId={shieldImpactId}
                          prefix="player"
                        />
                      )}
                    </AnimatePresence>

                    <AnimatePresence>
                      {playerPop && (
                        <motion.div
                          key={playerPop.id}
                          initial={{ opacity: 0, y: 8, scale: 0.7 }}
                          animate={{ opacity: [0, 1, 1, 0], y: -34, scale: [0.85, 1.25, 1] }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 1.05, ease: 'easeOut' }}
                          className={`pointer-events-none absolute inset-x-0 top-1/3 flex justify-center z-50 font-crest italic text-2xl font-extrabold tracking-wider whitespace-nowrap drop-shadow-[0_4px_12px_rgba(0,0,0,0.98)] ${
                            playerPop.tone === 'damage' ? 'text-red-400' : 'text-sky-300'
                          }`}
                        >
                          {playerPop.text}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>

                  <div className="w-full max-w-[196px] mt-1 space-y-1">
                    <div className="flex items-baseline justify-between gap-1 text-[10px]">
                      <span className="font-crest font-extrabold uppercase tracking-wider text-white truncate">
                        {player.character.name}
                      </span>
                      <span className="font-mono text-[9px] font-bold text-rose-200 tabular-nums shrink-0">
                        {hidePlayerStats
                          ? '???'
                          : `${player.character.currentWil}/${player.character.maxWil}`}
                      </span>
                    </div>
                    <LiquidBar
                      value={player.character.currentWil}
                      max={player.character.maxWil}
                      variant={hidePlayerStats ? 'unknown' : 'hp'}
                      heightClassName="h-2"
                      ariaLabel="Player WILL"
                    />
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[8px] font-black uppercase text-cyan-300 shrink-0 tabular-nums">
                        STM {playerStamina}/{playerMaxStamina}
                      </span>
                      <LiquidBar
                        value={playerStamina}
                        max={playerMaxStamina}
                        variant="stamina"
                        heightClassName="h-1.5"
                        ariaLabel="Player Stamina"
                      />
                    </div>
                  </div>
                </div>

                {/* Bottom-Right: Graveyard Pile + Active Summon */}
                <div
                  aria-label={`Graveyard: ${player.graveyardCount} cards`}
                  className="flex flex-col items-end pb-0.5 gap-1"
                >
                  {activeSummon && (
                    <span className="px-1.5 py-0.5 rounded bg-indigo-950/90 border border-indigo-400/50 text-[7.5px] font-mono font-bold text-indigo-200">
                      {activeSummon.hp}HP
                    </span>
                  )}
                  <motion.div
                    animate={graveyardPulse ? { scale: [1, 1.18, 1] } : { scale: 1 }}
                    transition={{ duration: 0.35 }}
                    className={`relative w-10 h-13 rounded-md border flex flex-col items-center justify-center overflow-hidden shadow-[0_10px_20px_rgba(0,0,0,0.85)] ${
                      graveyardPulse
                        ? 'border-red-400 bg-red-950/80'
                        : 'border-rose-800/70 bg-black/80'
                    }`}
                  >
                    {player.graveyardCount > 0 && (
                      <div
                        className="absolute inset-0 opacity-65"
                        style={CARD_BACK_PATTERN_STYLE}
                      />
                    )}
                    <Skull className="relative z-10 w-3.5 h-3.5 text-red-400" aria-hidden="true" />
                    <span className="relative z-10 font-mono text-[8px] font-black text-red-200 tabular-nums mt-0.5">
                      {player.graveyardCount}
                    </span>
                  </motion.div>
                  <span className="font-mono text-[7.5px] font-bold uppercase tracking-wider text-white/55">
                    GRAVE
                  </span>
                </div>
              </div>
            </section>
          </div>
        </div>

        {/* FLYING DRAW & GRAVEYARD ASH ANIMATIONS */}
        <AnimatePresence>
          {isDrawingCard && (
            <motion.div
              key="flying-draw-card"
              data-testid="card-deal-draw-flight"
              {...buildDeckDrawDealMotion()}
              exit={{ opacity: 0, scale: 0.85, transition: { duration: 0.14 } }}
              style={{
                transformStyle: 'preserve-3d',
              }}
              className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[90] w-32 h-44"
            >
              <div
                style={{
                  transform: 'translateZ(2px)',
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                }}
                className="absolute inset-0"
              >
                {drawingCardPreview ? (
                  <SkillCard
                    skill={drawingCardPreview}
                    interactiveMode="showcase"
                    isDrawn
                    showReflection={false}
                  />
                ) : (
                  <div
                    className="w-full h-full rounded-xl border-2 border-cyan-300 shadow-[0_0_24px_rgba(34,211,238,0.85)]"
                    style={CARD_BACK_PATTERN_STYLE}
                  />
                )}
              </div>
              <div
                style={{
                  transform: 'rotateY(180deg) translateZ(2px)',
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                }}
                className="absolute inset-0"
              >
                <StarStreamCardBack
                  rarity={drawingCardPreview?.rarity}
                  isCursed={Boolean(drawingCardPreview?.isCursed)}
                />
              </div>
            </motion.div>
          )}

          {graveyardFlyingSkill && (
            <motion.div
              key={`grave-fly-${graveyardFlyingSkill.id}`}
              initial={{ x: 0, y: 0, scale: 0.42, rotate: 0, opacity: 1 }}
              animate={{ x: 124, y: 124, scale: 0.16, rotate: 26, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.56, ease: [0.22, 1, 0.36, 1] }}
              className="gpu-accelerated pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[90]"
            >
              <div className="animate-graveyard-ash">
                <SkillCard skill={graveyardFlyingSkill} interactiveMode="showcase" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* SINGLE HORIZONTAL ACTION BAR ABOVE HAND: Metallic Pill-Shaped [ ATTACK | GUARD | FLEE ] */}
        <div
          data-testid="arena-action-bar"
          className="relative z-40 w-full flex items-center justify-center gap-2 pt-2 pb-1 shrink-0"
        >
          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            disabled={turn !== 'PLAYER_TURN' || Boolean(matchResult)}
            onClick={() => handleActionClick('ATTACK')}
            title={`Clash PWR ${arenaPreview.clashPower}`}
            className="flex-1 max-w-[126px] min-h-[40px] px-3 rounded-full bg-gradient-to-b from-rose-500 via-red-700 to-rose-950 border border-rose-200/65 border-t-white/75 shadow-[0_12px_28px_rgba(225,29,72,0.5),inset_0_1px_0_rgba(255,255,255,0.45)] font-crest text-[11px] font-black tracking-[0.1em] uppercase text-white inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <Sword className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>ATTACK</span>
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            disabled={turn !== 'PLAYER_TURN' || Boolean(matchResult)}
            onClick={() => handleActionClick('GUARD')}
            title={`Guard SHD ${arenaPreview.shieldPower}`}
            className="flex-1 max-w-[126px] min-h-[40px] px-3 rounded-full bg-gradient-to-b from-cyan-400 via-sky-600 to-indigo-950 border border-cyan-200/70 border-t-white/80 shadow-[0_12px_28px_rgba(0,229,255,0.42),inset_0_1px_0_rgba(255,255,255,0.45)] font-crest text-[11px] font-black tracking-[0.1em] uppercase text-white inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <Shield className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>GUARD</span>
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            disabled={turn !== 'PLAYER_TURN' || Boolean(matchResult)}
            onClick={() => handleActionClick('FLEE')}
            title={`Escape chance ${liveFleeChancePct}%`}
            className="flex-1 max-w-[126px] min-h-[40px] px-3 rounded-full bg-gradient-to-b from-slate-500 via-slate-800 to-zinc-950 border border-white/40 border-t-white/75 shadow-[0_12px_28px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.4)] font-crest text-[11px] font-black tracking-[0.1em] uppercase text-white inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <Wind className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>FLEE</span>
          </motion.button>
        </div>

        {/* PLAYER FANNED FACE-UP HAND AT BOTTOM */}
        <section
          aria-label="Player Hand"
          className="relative z-50 h-[98px] min-[390px]:h-[112px] flex justify-center items-end pointer-events-none shrink-0"
        >
          <div className="flex items-end justify-center -space-x-6 pointer-events-auto scale-[0.62] min-[390px]:scale-[0.72] origin-bottom">
            {hand.map((skill, idx) => {
              const fan = getFanLayout(idx, hand.length);
              const isPopped = poppedSkillId === skill.id;
              const cardCost = Math.max(1, skill.cost ?? 1);
              const affordable = cardCost <= playerStamina;
              return (
                <div key={skill.id} className="relative">
                  <SkillCard
                    skill={skill}
                    disabled={turn !== 'PLAYER_TURN' || Boolean(matchResult) || !affordable}
                    isPopped={isPopped}
                    isDrawn={skill.id === lastDrawnSkillId}
                    onCardClick={() => {
                      triggerHapticImpact('light');
                      playSoundEffect('whoosh');
                      onEquipSkillCard(skill);
                    }}
                    onPop={() => onSetPoppedSkillId(skill.id)}
                    onUnpop={() =>
                      onSetPoppedSkillId((prev) => (prev === skill.id ? null : prev))
                    }
                    onDragStartCard={() => onSetIsDraggingSkill(true)}
                    onDragMoveCard={onUpdateHover}
                    onDragEndCard={(point) => onSkillDrop(skill, point)}
                    fanAngle={fan.angle}
                    fanOffsetY={fan.offsetY}
                    zIndex={fan.zIndex}
                  />
                </div>
              );
            })}
          </div>
        </section>

        {/* PRE-BATTLE STIGMA WARNING */}
        <AnimatePresence>
          {showPreBattleStigmaWarning && opponentStigmaBadges.length > 0 && !matchResult && (
            <OrvSystemWindow
              variant="cyan"
              systemTag="<STAR STREAM // STIGMA SCAN>"
              title="SYSTEM WARNING"
              lines={[
                {
                  value:
                    "[SYSTEM WARNING]: Your opponent is protected by a Constellation's Stigma.",
                },
                {
                  label: 'CONCEALMENT',
                  value:
                    'Trigger conditions and hidden passive effects remain sealed until activation.',
                },
              ]}
              stigmaBadges={opponentStigmaBadges}
              buttonLabel="ENGAGE CLASH"
              onAccept={onDismissPreBattleWarning}
              onClose={onDismissPreBattleWarning}
            />
          )}
        </AnimatePresence>

        {/* MID-COMBAT STIGMA ACTIVATION WINDOW */}
        <AnimatePresence>
          {activeStigmaEvent && (
            <OrvSystemWindow
              variant={
                activeStigmaEvent.type === 'cursed'
                  ? 'cursed-stigma'
                  : activeStigmaEvent.type === 'blessed'
                    ? 'blessed-stigma'
                    : 'legendary-stigma'
              }
              systemTag={`<STIGMA MANIFESTATION // ${activeStigmaEvent.type.toUpperCase()}>`}
              title={activeStigmaEvent.headline}
              lines={[
                { label: 'CONSTELLATION', value: activeStigmaEvent.constellationTitle },
                { label: 'STIGMA', value: activeStigmaEvent.name },
                { label: 'EFFECT', value: activeStigmaEvent.effectSummary },
              ]}
              buttonLabel="PROCEED"
              onAccept={onDismissStigmaEvent}
              onClose={onDismissStigmaEvent}
            />
          )}
        </AnimatePresence>

        {/* VERDICT & VICTORY / DEFEAT / ESCAPED OVERLAYS (Zero wobble on action buttons!) */}
        <AnimatePresence>
          {pendingJudgment && matchResult === 'VICTORY' && (
            <OrvSystemWindow
              variant="judgment"
              systemTag="<STAR STREAM // VERDICT>"
              title="JUDGMENT OF THE FALLEN"
              requireChoice
              lines={[
                {
                  label: 'DEFEATED',
                  value: `${pendingJudgment.opponent.name} (Lv. ${pendingJudgment.opponent.level})`,
                },
                {
                  label: 'SPOILS',
                  value: `${pendingJudgment.droppedCoins} Dropped Coins`,
                },
                { label: 'ALIGNMENT', value: alignment.title },
              ]}
              actions={[
                {
                  id: 'kill',
                  label: 'EXECUTE',
                  sublabel: '100% Spoils · Shatter NFT',
                  tone: 'danger',
                  onClick: () => onResolveJudgment('kill'),
                },
                {
                  id: 'spare',
                  label: 'SPARE',
                  sublabel: '50% Spoils · +1 Mercy',
                  tone: 'mercy',
                  onClick: () => onResolveJudgment('spare'),
                },
              ]}
            />
          )}

          {matchResult && !pendingJudgment && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-[100] bg-black/88 flex items-center justify-center p-6"
            >
              <motion.div
                initial={{ scale: 0.85, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className={`w-full max-w-[332px] max-h-[90dvh] overflow-y-auto no-scrollbar rounded-3xl bg-[#1A0B2E]/90 backdrop-blur-xl border border-white/25 p-6 text-center shadow-[0_20px_50px_rgba(0,0,0,0.9)] ${
                  matchResult === 'VICTORY'
                    ? 'shadow-[0_0_60px_rgba(0,229,255,0.45)]'
                    : matchResult === 'ESCAPED'
                      ? 'shadow-[0_0_60px_rgba(217,70,239,0.45)]'
                      : 'shadow-[0_0_60px_rgba(244,63,94,0.5)]'
                }`}
              >
                <h2
                  className={`font-crest text-4xl font-black uppercase tracking-[0.14em] leading-none ${
                    matchResult === 'VICTORY'
                      ? 'text-cyan-300'
                      : matchResult === 'ESCAPED'
                        ? 'text-fuchsia-300'
                        : 'text-rose-400'
                  }`}
                >
                  {matchResult}
                </h2>
                <p className="mt-3 text-xs text-zinc-200 tabular-nums">
                  {matchResult === 'VICTORY'
                    ? `${opponent.character.name} defeated · ${player.character.currentWil}/${player.character.maxWil} WIL remaining`
                    : matchResult === 'ESCAPED'
                      ? `Safely disengaged from ${opponent.character.name}`
                      : `${player.character.name} defeated · ${
                          oppHpHidden
                            ? '??/??'
                            : `${opponent.character.currentWil}/${opponent.character.maxWil}`
                        } WIL remaining`}
                </p>
                {battleRewards && (
                  <p className="mt-2 text-[11px] font-mono text-amber-300 tabular-nums">
                    {battleRewards.netCoins >= 0
                      ? `+${battleRewards.netCoins} Coins (-${battleRewards.taxDeducted} Tax)`
                      : `${battleRewards.netCoins} Coins (Escape Toll)`}{' '}
                    · +{battleRewards.xpAwarded} XP
                  </p>
                )}
                {skillLevelUpCount > 0 && (
                  <p className="mt-1.5 text-[11px] font-bold text-emerald-300">
                    {skillLevelUpCount} Skill Card{skillLevelUpCount > 1 ? 's' : ''} Leveled Up!
                  </p>
                )}
                {monsterDropCard && matchResult === 'VICTORY' && (
                  <div className="mt-4 rounded-2xl bg-amber-500/10 border border-amber-400/45 p-3 flex flex-col items-center">
                    <span className="text-[10px] font-black uppercase tracking-[0.18em] text-amber-300 mb-2">
                      MONSTER SKILL DROP!
                    </span>
                    <div className="scale-90 -my-2">
                      <SkillCard skill={monsterDropCard} interactiveMode="showcase" />
                    </div>
                  </div>
                )}
                {earnedStoryGrant && matchResult === 'VICTORY' && (
                  <div className="mt-3.5 rounded-2xl bg-sky-500/10 border border-sky-400/45 p-3 text-left">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.16em] text-sky-300">
                        <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                        Story Fragment Earned
                      </span>
                      <span className="font-mono text-[10px] font-bold text-amber-300 tabular-nums">
                        {earnedStoryGrant.grant.newCount}/{earnedStoryGrant.grant.requiredCount}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-extrabold text-white">
                      “{earnedStoryGrant.grant.fragmentName}”
                    </p>
                    {earnedStoryGrant.forgedStoryTitle ? (
                      <p className="mt-2 rounded-xl bg-emerald-500/20 border border-emerald-400/50 px-2.5 py-1.5 text-center text-[10px] font-extrabold uppercase tracking-wider text-emerald-200">
                        Giant Story Awakened!
                      </p>
                    ) : (
                      earnedStoryGrant.readyToUnlock && (
                        <button
                          type="button"
                          onClick={() => onForgeGiantStory(earnedStoryGrant.grant.giantStoryId)}
                          className="mt-2.5 w-full min-h-[34px] rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black text-[10px] uppercase tracking-[0.14em] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                          Forge Giant Story
                        </button>
                      )
                    )}
                  </div>
                )}
                {storyClearSummary && matchResult === 'VICTORY' && (
                  <div className="mt-3.5 rounded-2xl bg-amber-500/15 border border-amber-300/60 p-3 text-left space-y-1.5">
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.16em] text-amber-300">
                      <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                      Chapter {storyClearSummary.episodeNumber} Cleared
                    </span>
                    <p className="text-xs font-extrabold text-white">
                      {storyClearSummary.chapterTitle}
                    </p>
                    {storyClearSummary.isPioneer && (
                      <div className="rounded-xl bg-amber-400/20 border border-amber-300 px-2.5 py-1.5">
                        <span className="block font-mono text-[10px] font-black uppercase text-amber-200">
                          SERVER-FIRST PIONEER AWARDED!
                        </span>
                        <p className="text-[11px] font-bold text-white mt-0.5">
                          Unlocked Title "Pioneer" &amp; God-Tier Card "{storyClearSummary.pioneerCardName}"
                        </p>
                      </div>
                    )}
                    {storyClearSummary.rewardCardName && (
                      <p className="text-[11px] font-bold text-cyan-200">
                        Unlocked Relic Card: {storyClearSummary.rewardCardName}
                      </p>
                    )}
                    {storyClearSummary.unlockedNextTitle && (
                      <p className="text-[11px] text-emerald-200">
                        Next Chapter Unlocked: {storyClearSummary.unlockedNextTitle}
                      </p>
                    )}
                    {storyClearSummary.broadcastMessage && (
                      <p className="font-mono text-[10px] text-amber-100/85 pt-1 border-t border-white/10">
                        {storyClearSummary.broadcastMessage}
                      </p>
                    )}
                  </div>
                )}
                {storyDefeatPenalty && matchResult === 'DEFEAT' && (
                  <div className="mt-3.5 rounded-2xl bg-rose-950/75 border border-rose-400/60 p-3 text-left">
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.16em] text-rose-300">
                      <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                      Story Trial Penalty
                    </span>
                    <p className="mt-1 text-xs font-bold text-rose-100">
                      {storyDefeatPenalty.message}
                    </p>
                  </div>
                )}
                <div className="mt-6 flex flex-col gap-2">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.95 }}
                    onClick={() => {
                      triggerHapticImpact('light');
                      onPlayAgain();
                    }}
                    className="w-full min-h-[44px] px-5 py-2.5 rounded-full bg-gradient-to-r from-[#00E5FF] to-sky-400 text-slate-950 font-crest text-sm font-black uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 shadow-[0_12px_30px_rgba(0,229,255,0.4)] cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" aria-hidden="true" />
                    {isStoryBattle ? 'Replay Scenario Duel' : 'Play Again'}
                  </motion.button>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.95 }}
                    onClick={() => {
                      triggerHapticImpact('light');
                      onReturnToDashboard();
                    }}
                    className="w-full min-h-[42px] px-4 py-2 rounded-full bg-white/10 border border-white/25 text-white font-crest text-xs font-bold uppercase tracking-[0.12em] inline-flex items-center justify-center gap-2 hover:bg-white/20 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                    {isStoryBattle ? 'Continue Story Epilogue' : 'Return to Dashboard'}
                  </motion.button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* PVM FORFEIT CONFIRMATION */}
        <AnimatePresence>
          {showArenaForfeitConfirm && !matchResult && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-[110] bg-black/90 flex items-center justify-center p-5"
              role="dialog"
              aria-modal="true"
              aria-label="PVM Arena Forfeit Penalty"
            >
              {(() => {
                const arenaPen = computePvmRetreatPenalty(
                  playerCoins,
                  activeMonster?.tier ?? 'Common',
                  'abandon'
                );
                return (
                  <div className="w-full max-w-[320px] rounded-3xl border border-rose-500/65 bg-[#1A0B2E]/90 backdrop-blur-xl p-5 text-center shadow-[0_20px_50px_rgba(0,0,0,0.9)]">
                    <div className="w-10 h-10 rounded-full bg-rose-500/20 border border-rose-400/50 mx-auto flex items-center justify-center mb-2.5">
                      <AlertTriangle className="w-5 h-5 text-amber-300" aria-hidden="true" />
                    </div>
                    <h3 className="font-crest text-lg font-extrabold uppercase tracking-wider text-white">
                      Forfeit PVM Battle?
                    </h3>
                    <p className="mt-2 text-xs text-rose-100/90 leading-relaxed">
                      Surrendering costs{' '}
                      <strong className="text-amber-300">-{arenaPen.coinPenalty} Coins</strong>,{' '}
                      <strong className="text-rose-300">-{arenaPen.xpPenalty} XP</strong>, and{' '}
                      <strong className="text-white">+1 Loss</strong>.
                    </p>
                    <div className="mt-4 flex flex-col gap-2">
                      <button
                        type="button"
                        onClick={() => onSetShowArenaForfeitConfirm(false)}
                        className="w-full min-h-[40px] rounded-full bg-white text-black font-black text-xs uppercase tracking-widest cursor-pointer"
                      >
                        Resume Battle
                      </button>
                      <button
                        type="button"
                        onClick={onConfirmArenaPvmForfeit}
                        className="w-full min-h-[40px] rounded-full bg-rose-600 hover:bg-rose-500 border border-rose-300/60 text-white font-black text-xs uppercase tracking-widest cursor-pointer"
                      >
                        Pay Penalty &amp; Exit
                      </button>
                    </div>
                  </div>
                );
              })()}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};
