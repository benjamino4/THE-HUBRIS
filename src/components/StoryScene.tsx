import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  ChevronRight,
  Coins,
  FastForward,
  Flame,
  HeartHandshake,
  Radio,
  Skull,
  Sparkles,
  Swords,
  Type,
} from 'lucide-react';
import { STORY_CAMPAIGN_CHAPTERS } from '../data/storyCampaign';
import {
  StoryCampaignState,
  StoryChapterDefinition,
  StoryChoiceOption,
  StorySceneDialogueLine,
} from '../types';
import {
  playDigitalGlyphTick,
  playSoundEffect,
  triggerCliffhangerAudioCut,
} from '../utils/audioEngine';
import { triggerHapticImpact } from '../utils/haptics';
import {
  canAdvanceChapterScene,
  getSelectedChoicesForChapter,
  getStoryChapterById,
} from '../utils/storyCampaign';

export interface StorySceneProps {
  chapterId: string;
  storyCampaign: StoryCampaignState;
  playerCoins: number;
  initialMode?: 'story' | 'epilogue';
  onSelectChapter: (chapterId: string) => void;
  onStepScene: (chapterId: string, direction: 'next' | 'prev') => void;
  onSelectStoryChoice: (
    chapterId: string,
    sceneId: string,
    choiceId: string
  ) => { ok: boolean; message: string };
  onToggleReaderFont: () => void;
  onLaunchStoryBattle: (chapterId: string) => void;
  onEpilogueComplete?: (chapterId: string) => void;
  onClose: () => void;
}

function getFallbackLinesFromScene(
  chapter: StoryChapterDefinition,
  sceneIdx: number
): StorySceneDialogueLine[] {
  const scene = chapter.scenes[sceneIdx];
  if (scene.dialogueLines && scene.dialogueLines.length > 0) {
    return scene.dialogueLines;
  }
  return scene.blocks.map((block, idx) => ({
    id: `${scene.id}-fallback-${idx}`,
    speaker: block.speaker || (block.kind === 'system' ? 'The Debt Choir' : 'Narrator'),
    side: block.kind === 'system' ? 'narrator' : 'left',
    isSystem: block.kind === 'system',
    text: block.text,
  }));
}

function getEpilogueDialogueLines(
  chapter: StoryChapterDefinition
): StorySceneDialogueLine[] {
  const lastScene = chapter.scenes[chapter.scenes.length - 1];
  const sampleLeft =
    lastScene?.dialogueLines?.find((l) => l.leftPortraitUrl)?.leftPortraitUrl;
  const sampleRight =
    lastScene?.dialogueLines?.find((l) => l.rightPortraitUrl)?.rightPortraitUrl;

  return chapter.epilogueBlocks.map((block, idx) => ({
    id: `${chapter.id}-epi-${idx}`,
    speaker:
      block.speaker || (block.kind === 'system' ? 'The Debt Choir' : 'Chronicle'),
    speakerRole: block.kind === 'system' ? 'Star Stream Scenario Protocol' : 'Aftermath',
    side: block.kind === 'system' ? 'narrator' : idx % 2 === 0 ? 'left' : 'right',
    isSystem: block.kind === 'system',
    leftPortraitUrl: sampleLeft,
    rightPortraitUrl: sampleRight,
    text: block.text,
  }));
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);
  return reduced;
}

export const StoryScene: React.FC<StorySceneProps> = ({
  chapterId,
  storyCampaign,
  playerCoins,
  initialMode = 'story',
  onSelectChapter,
  onStepScene,
  onSelectStoryChoice,
  onToggleReaderFont,
  onLaunchStoryBattle,
  onEpilogueComplete,
  onClose,
}) => {
  const prefersReducedMotion = usePrefersReducedMotion();
  const chapter = getStoryChapterById(chapterId);
  const sceneIdx = Math.min(
    chapter.scenes.length - 1,
    Math.max(0, storyCampaign.sceneIndexByChapter[chapter.id] ?? 0)
  );
  const scene = chapter.scenes[sceneIdx];
  const chapterCompleted = storyCampaign.completedChapterIds.includes(chapter.id);
  const chosenId = storyCampaign.choicesByChapter[chapter.id]?.[scene.id] ?? null;
  const chosenOption = scene.choices?.find((c) => c.id === chosenId) ?? null;
  const sceneNavState = canAdvanceChapterScene(storyCampaign, chapter.id);
  const chapterModifiers = getSelectedChoicesForChapter(storyCampaign, chapter.id);
  const largeFont = storyCampaign.fontScale === 'large';

  const [inEpilogueMode, setInEpilogueMode] = useState(initialMode === 'epilogue');
  const [lineIdx, setLineIdx] = useState(0);
  const [followUpQueue, setFollowUpQueue] = useState<StorySceneDialogueLine[] | null>(null);
  const [showChoices, setShowChoices] = useState(false);
  const [showBossCard, setShowBossCard] = useState(false);
  const [choiceNotice, setChoiceNotice] = useState<string | null>(null);
  const [glitchTransition, setGlitchTransition] = useState(false);

  // Reality Ripple when hovering/focusing floating crystalline contract shards
  const [rippleBurst, setRippleBurst] = useState<{
    id: number;
    tone: 'cyan' | 'rose' | 'amber';
  } | null>(null);

  // Chapter Cliffhanger ending state: skyward camera pan + audio drop -> [MAIN SCENARIO CLEARED]
  const [cliffhangerPhase, setCliffhangerPhase] = useState<
    'none' | 'panning' | 'shattered'
  >('none');

  const [bgFailed, setBgFailed] = useState(false);
  const [leftPortraitFailed, setLeftPortraitFailed] = useState(false);
  const [rightPortraitFailed, setRightPortraitFailed] = useState(false);
  const [bossPortraitFailed, setBossPortraitFailed] = useState(false);

  const cliffhangerTimerRef = useRef<number | null>(null);
  const battleTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (cliffhangerTimerRef.current) window.clearTimeout(cliffhangerTimerRef.current);
      if (battleTimerRef.current) window.clearTimeout(battleTimerRef.current);
    };
  }, []);

  useEffect(() => {
    setInEpilogueMode(initialMode === 'epilogue');
    setCliffhangerPhase('none');
  }, [chapter.id, initialMode]);

  const activeLines = useMemo(() => {
    if (inEpilogueMode) {
      return getEpilogueDialogueLines(chapter);
    }
    if (followUpQueue && followUpQueue.length > 0) {
      return followUpQueue;
    }
    return getFallbackLinesFromScene(chapter, sceneIdx);
  }, [chapter, sceneIdx, followUpQueue, inEpilogueMode]);

  const currentLine =
    activeLines[Math.min(lineIdx, Math.max(0, activeLines.length - 1))] ?? activeLines[0];

  const [typedCount, setTypedCount] = useState(0);
  const fullText = currentLine?.text ?? '';
  const isTyping = typedCount < fullText.length;

  useEffect(() => {
    setLineIdx(0);
    setFollowUpQueue(null);
    setShowChoices(false);
    setShowBossCard(false);
    setChoiceNotice(null);
    setBgFailed(false);
    setLeftPortraitFailed(false);
    setRightPortraitFailed(false);
  }, [chapter.id, scene.id, inEpilogueMode]);

  useEffect(() => {
    setTypedCount(0);
    if (!fullText || cliffhangerPhase !== 'none') return;
    const timer = window.setInterval(() => {
      setTypedCount((prev) => {
        const next = Math.min(fullText.length, prev + 2);
        if (next < fullText.length) {
          playDigitalGlyphTick();
        }
        if (next >= fullText.length) {
          window.clearInterval(timer);
        }
        return next;
      });
    }, 18);
    return () => window.clearInterval(timer);
  }, [fullText, currentLine?.id, cliffhangerPhase]);

  const visibleStableCount = isTyping ? Math.max(0, typedCount - 3) : fullText.length;
  const stableText = fullText.slice(0, visibleStableCount);
  const glitchTailText = isTyping ? fullText.slice(visibleStableCount, typedCount) : '';

  const triggerChapterCliffhanger = useCallback(() => {
    if (cliffhangerPhase !== 'none') return;
    setShowChoices(false);
    setShowBossCard(false);
    triggerCliffhangerAudioCut();
    triggerHapticImpact('heavy');
    setCliffhangerPhase('panning');
    onEpilogueComplete?.(chapter.id);

    cliffhangerTimerRef.current = window.setTimeout(() => {
      triggerHapticImpact('heavy');
      setCliffhangerPhase('shattered');
    }, 640);
  }, [chapter.id, cliffhangerPhase, onEpilogueComplete]);

  const triggerGlitchBattleLaunch = useCallback(() => {
    if (glitchTransition) return;
    triggerHapticImpact('heavy');
    playSoundEffect('whoosh');
    setGlitchTransition(true);
    battleTimerRef.current = window.setTimeout(() => {
      onLaunchStoryBattle(chapter.id);
    }, 950);
  }, [chapter.id, glitchTransition, onLaunchStoryBattle]);

  const handleAdvanceDialogue = useCallback(() => {
    if (
      showChoices ||
      showBossCard ||
      glitchTransition ||
      cliffhangerPhase !== 'none'
    ) {
      return;
    }

    if (isTyping) {
      setTypedCount(fullText.length);
      return;
    }

    triggerHapticImpact('light');

    if (lineIdx + 1 < activeLines.length) {
      setLineIdx((prev) => prev + 1);
      return;
    }

    if (inEpilogueMode) {
      triggerChapterCliffhanger();
      return;
    }

    if (followUpQueue) {
      setFollowUpQueue(null);
      if (sceneNavState.atFinalScene) {
        setShowBossCard(true);
      } else {
        onStepScene(chapter.id, 'next');
      }
      return;
    }

    if (scene.choices && scene.choices.length > 0 && !chosenId) {
      setShowChoices(true);
      return;
    }

    if (sceneNavState.atFinalScene || scene.triggersBossConfrontation) {
      setShowBossCard(true);
      return;
    }

    onStepScene(chapter.id, 'next');
  }, [
    activeLines.length,
    chapter.id,
    chosenId,
    cliffhangerPhase,
    followUpQueue,
    fullText.length,
    glitchTransition,
    inEpilogueMode,
    isTyping,
    lineIdx,
    onStepScene,
    scene.choices,
    scene.triggersBossConfrontation,
    sceneNavState.atFinalScene,
    showBossCard,
    showChoices,
    triggerChapterCliffhanger,
  ]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (!glitchTransition) onClose();
        return;
      }
      if (
        (e.key === ' ' || e.key === 'Enter') &&
        !showChoices &&
        !showBossCard &&
        !glitchTransition &&
        cliffhangerPhase === 'none'
      ) {
        e.preventDefault();
        handleAdvanceDialogue();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    cliffhangerPhase,
    glitchTransition,
    handleAdvanceDialogue,
    onClose,
    showBossCard,
    showChoices,
  ]);

  const handlePickChoice = (option: StoryChoiceOption) => {
    triggerHapticImpact('medium');
    const res = onSelectStoryChoice(chapter.id, scene.id, option.id);
    if (!res.ok) {
      setChoiceNotice(res.message);
      return;
    }
    playSoundEffect('chime');
    setChoiceNotice(res.message);
    setShowChoices(false);

    if (option.followUpLines && option.followUpLines.length > 0) {
      setFollowUpQueue(option.followUpLines);
      setLineIdx(0);
    } else if (sceneNavState.atFinalScene) {
      setShowBossCard(true);
    } else {
      onStepScene(chapter.id, 'next');
    }
  };

  const leftPortrait = currentLine?.leftPortraitUrl || null;
  const rightPortrait = currentLine?.rightPortraitUrl || null;
  const speakerSide = currentLine?.side ?? 'left';
  const isCharacterSpeaking =
    !showChoices &&
    !showBossCard &&
    cliffhangerPhase === 'none' &&
    (speakerSide === 'left' || speakerSide === 'right');

  const nextUnlockedChapter = STORY_CAMPAIGN_CHAPTERS.find(
    (c) =>
      c.episodeNumber === chapter.episodeNumber + 1 &&
      storyCampaign.unlockedChapterIds.includes(c.id)
  );

  const isRealityFrozen = showChoices;
  const isCliffhangerSkyPan = cliffhangerPhase !== 'none';

  return (
    <div
      data-testid="story-scene-stage"
      role="dialog"
      aria-modal="true"
      aria-label={`${chapter.title} Cinematic Scene`}
      className="fixed inset-0 z-[130] bg-black text-white flex flex-col justify-between overflow-hidden select-none"
    >
      {/* TOP CINEMA LETTERBOX BAR (2.39:1 MOVIE ASPECT + MINIMAL DIEGETIC CONTROLS) */}
      <header
        data-testid="story-letterbox-top"
        className="relative z-40 w-full h-11 sm:h-14 bg-black border-b border-white/10 px-3 sm:px-6 flex items-center justify-between gap-2 shrink-0"
      >
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => {
              triggerHapticImpact('light');
              onClose();
            }}
            aria-label="Return to Story Timeline"
            className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-white/80 hover:text-amber-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Story Map</span>
          </button>

          <span className="hidden md:inline-block h-3 w-[1px] bg-white/20" aria-hidden="true" />

          <p className="hidden md:block font-mono text-[10px] uppercase tracking-[0.18em] text-amber-300/90 truncate">
            {chapter.title} · {inEpilogueMode ? 'Epilogue' : `Beat ${sceneIdx + 1}/${chapter.scenes.length}`} · {scene.location}
          </p>
        </div>

        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-amber-200 tabular-nums whitespace-nowrap">
            <Coins className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
            <span>{playerCoins.toLocaleString()}</span>
          </span>

          <button
            type="button"
            onClick={() => {
              triggerHapticImpact('light');
              onToggleReaderFont();
            }}
            aria-label="Toggle dialogue text size"
            className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-cyan-200/85 hover:text-cyan-200 cursor-pointer whitespace-nowrap"
          >
            <Type className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
            <span className="hidden sm:inline">{largeFont ? 'Large' : 'Normal'}</span>
          </button>

          {chapterCompleted && !inEpilogueMode && !showBossCard && cliffhangerPhase === 'none' && (
            <button
              type="button"
              data-testid="story-replay-ending-btn"
              onClick={() => {
                triggerHapticImpact('medium');
                setInEpilogueMode(true);
              }}
              className="inline-flex items-center gap-1 text-[10px] font-mono font-black uppercase tracking-[0.16em] text-emerald-300 hover:text-emerald-200 cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-3 h-3" aria-hidden="true" />
              <span>Ending</span>
            </button>
          )}

          {!showBossCard && cliffhangerPhase === 'none' && (
            <button
              type="button"
              onClick={() => {
                triggerHapticImpact('light');
                if (inEpilogueMode) {
                  triggerChapterCliffhanger();
                } else if (scene.choices && scene.choices.length > 0 && !chosenId) {
                  setShowChoices(true);
                } else {
                  setShowBossCard(true);
                }
              }}
              aria-label="Skip to climax event"
              className="inline-flex items-center gap-1 text-[10px] font-mono font-black uppercase tracking-[0.16em] text-white/75 hover:text-white cursor-pointer whitespace-nowrap"
            >
              <FastForward className="w-3 h-3 text-cyan-300" aria-hidden="true" />
              <span className="hidden sm:inline">Skip</span>
            </button>
          )}
        </div>
      </header>

      {/* =================================================================== */}
      {/* SPATIAL 3D CINEMA STAGE (PERSPECTIVE: 1200PX)                        */}
      {/* =================================================================== */}
      <main
        onClick={(e) => {
          if (e.target === e.currentTarget) handleAdvanceDialogue();
        }}
        className="relative flex-1 min-h-0 overflow-hidden bg-[#04020a]"
      >
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) handleAdvanceDialogue();
          }}
          className="absolute inset-0 story-spatial-stage"
        >
        {/* 3D BREATHING HANDHELD CAMERA RIG */}
        <motion.div
          data-testid="story-spatial-camera"
          className={`relative w-full h-full story-preserve-3d ${
            !isCliffhangerSkyPan && !isRealityFrozen && !prefersReducedMotion
              ? 'story-camera-breath'
              : ''
          }`}
          style={{
            transformStyle: 'preserve-3d',
          }}
          animate={
            isCliffhangerSkyPan
              ? {
                  rotateX: prefersReducedMotion ? 6 : 16,
                  y: '-12%',
                  scale: 1.16,
                  x: prefersReducedMotion ? 0 : [0, -8, 10, -4, 0],
                }
              : isRealityFrozen
                ? { scale: 1.03, x: 0, y: 0, rotateX: 0 }
                : { rotateX: 0 }
          }
          transition={
            isCliffhangerSkyPan
              ? { duration: 0.65, ease: [0.16, 1, 0.3, 1] }
              : { duration: 0.25 }
          }
        >
          {/* BACKGROUND WORLD PLANE (Z = -140px) + DEPTH-OF-FIELD BLUR / REALITY FREEZE */}
          <div
            data-testid="story-world-backdrop"
            onClick={handleAdvanceDialogue}
            className="absolute inset-[-6%] story-preserve-3d will-change-transform"
            style={{
              transform: 'translateZ(-140px) scale(1.15)',
              filter: isRealityFrozen
                ? 'grayscale(100%) contrast(1.22) brightness(0.4) blur(3px)'
                : isCharacterSpeaking
                  ? 'blur(4px) brightness(0.76)'
                  : isCliffhangerSkyPan
                    ? 'brightness(0.95) contrast(1.18)'
                    : 'blur(0px) brightness(0.92)',
              transition: 'filter 340ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            {!bgFailed && scene.backgroundUrl ? (
              <img
                key={scene.backgroundUrl}
                src={scene.backgroundUrl}
                alt={scene.location}
                referrerPolicy="no-referrer"
                onError={() => setBgFailed(true)}
                className="w-full h-full object-cover object-center"
              />
            ) : (
              <div
                className="w-full h-full"
                style={{
                  background:
                    scene.ambientTone === 'crimson'
                      ? 'radial-gradient(circle at 50% 25%, rgba(153,27,27,0.5) 0%, #07030c 78%)'
                      : 'radial-gradient(circle at 50% 25%, rgba(30,58,138,0.48) 0%, #04020a 78%)',
                }}
              />
            )}

            {/* Cinematic vignette + depth fog */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_32%,rgba(2,1,6,0.88)_100%)]"
            />
          </div>

          {/* 3D CHARACTERS STAGE (DIFFERENT Z-AXES: +50px SPEAKING / -70px LISTENING) */}
          <div
            aria-hidden={showBossCard || isCliffhangerSkyPan}
            onClick={handleAdvanceDialogue}
            className="absolute inset-0 max-w-[1280px] mx-auto px-2 sm:px-10 flex items-end justify-between pointer-events-auto story-preserve-3d"
          >
            {/* LEFT NPC (Z-AXIS DEPTH) */}
            <div className="relative w-[48%] max-w-[340px] h-full flex items-end justify-start pointer-events-none story-preserve-3d">
              <AnimatePresence mode="wait">
                {leftPortrait && !leftPortraitFailed && !showBossCard && !isCliffhangerSkyPan && (
                  <motion.div
                    key={`left-3d-${leftPortrait}`}
                    data-testid="story-npc-left"
                    data-speaking={speakerSide === 'left' ? 'true' : 'false'}
                    initial={{ x: -80, opacity: 0, z: -90 }}
                    animate={{
                      x: 0,
                      opacity:
                        speakerSide === 'left'
                          ? 1
                          : speakerSide === 'narrator'
                            ? 0.72
                            : 0.42,
                      scale: speakerSide === 'left' ? 1.04 : 0.9,
                      z: speakerSide === 'left' ? 50 : -70,
                      rotateY: speakerSide === 'left' ? 4 : 8,
                    }}
                    exit={{ x: -80, opacity: 0 }}
                    transition={{ type: 'spring', stiffness: 180, damping: 24 }}
                    style={{
                      transformStyle: 'preserve-3d',
                      filter: isRealityFrozen
                        ? 'grayscale(100%) brightness(0.44) blur(1px)'
                        : speakerSide === 'left'
                          ? 'brightness(1.08) drop-shadow(0 0 28px rgba(251,191,36,0.28))'
                          : 'brightness(0.56) blur(1px)',
                    }}
                    className="relative w-full aspect-[3/4] max-h-[82vh] overflow-hidden story-portrait-feather"
                  >
                    <img
                      src={leftPortrait}
                      alt="Companion portrait left"
                      referrerPolicy="no-referrer"
                      onError={() => setLeftPortraitFailed(true)}
                      className="w-full h-full object-cover object-top"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 shadow-[inset_0_0_46px_26px_rgba(4,2,10,0.95)]"
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* RIGHT NPC (Z-AXIS DEPTH) */}
            <div className="relative w-[48%] max-w-[340px] h-full flex items-end justify-end pointer-events-none story-preserve-3d">
              <AnimatePresence mode="wait">
                {rightPortrait && !rightPortraitFailed && !showBossCard && !isCliffhangerSkyPan && (
                  <motion.div
                    key={`right-3d-${rightPortrait}`}
                    data-testid="story-npc-right"
                    data-speaking={speakerSide === 'right' ? 'true' : 'false'}
                    initial={{ x: 80, opacity: 0, z: -90 }}
                    animate={{
                      x: 0,
                      opacity:
                        speakerSide === 'right'
                          ? 1
                          : speakerSide === 'narrator'
                            ? 0.72
                            : 0.42,
                      scale: speakerSide === 'right' ? 1.04 : 0.9,
                      z: speakerSide === 'right' ? 50 : -70,
                      rotateY: speakerSide === 'right' ? -4 : -8,
                    }}
                    exit={{ x: 80, opacity: 0 }}
                    transition={{ type: 'spring', stiffness: 180, damping: 24 }}
                    style={{
                      transformStyle: 'preserve-3d',
                      filter: isRealityFrozen
                        ? 'grayscale(100%) brightness(0.44) blur(1px)'
                        : speakerSide === 'right'
                          ? 'brightness(1.08) drop-shadow(0 0 28px rgba(34,211,238,0.28))'
                          : 'brightness(0.56) blur(1px)',
                    }}
                    className="relative w-full aspect-[3/4] max-h-[82vh] overflow-hidden story-portrait-feather"
                  >
                    <img
                      src={rightPortrait}
                      alt="Companion portrait right"
                      referrerPolicy="no-referrer"
                      onError={() => setRightPortraitFailed(true)}
                      className="w-full h-full object-cover object-top"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 shadow-[inset_0_0_46px_26px_rgba(4,2,10,0.95)]"
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* FLOATING DIEGETIC HOLOGRAPHIC DIALOGUE PROJECTION (NOT A BOTTOM BOX!) */}
          <AnimatePresence>
            {!showChoices && !showBossCard && cliffhangerPhase === 'none' && (
              <motion.div
                key={`holo-${scene.id}-${speakerSide}`}
                data-testid="story-hologram-dialogue"
                initial={{ opacity: 0, scale: 0.94, z: 40 }}
                animate={{
                  opacity: 1,
                  scale: 1,
                  z: 95,
                  rotateY:
                    speakerSide === 'left' ? -5 : speakerSide === 'right' ? 5 : 0,
                }}
                exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.12 } }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                style={{ transformStyle: 'preserve-3d' }}
                className={`absolute z-30 w-[calc(100%-56px)] sm:w-auto max-w-[450px] ${
                  speakerSide === 'left'
                    ? 'left-7 sm:left-[30%] md:left-[28%] top-[8%] sm:top-[22%]'
                    : speakerSide === 'right'
                      ? 'right-7 sm:right-[30%] md:right-[28%] top-[8%] sm:top-[22%]'
                      : 'left-1/2 -translate-x-1/2 sm:w-[92%] max-w-[540px] top-[10%] sm:top-[22%]'
                }`}
              >
                {speakerSide !== 'narrator' && (
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none hidden sm:block absolute bottom-6 w-10 h-px ${
                      speakerSide === 'left'
                        ? '-left-10 bg-gradient-to-l from-cyan-300/80 to-transparent'
                        : '-right-10 bg-gradient-to-r from-amber-300/80 to-transparent'
                    }`}
                  />
                )}
                {choiceNotice && (
                  <div
                    role="status"
                    className="mb-2 px-3 py-1.5 bg-cyan-950/80 border border-cyan-300/50 font-mono text-[11px] font-bold text-cyan-100 backdrop-blur-md"
                  >
                    {choiceNotice}
                  </div>
                )}

                <div
                  className={`relative overflow-hidden border p-4 sm:p-5 ${
                    speakerSide === 'right'
                      ? 'story-holo-projection-amber border-amber-300/55'
                      : 'story-holo-projection border-cyan-300/55'
                  }`}
                >
                  {/* Animated CRT Scanlines inside Hologram */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 story-holo-scanlines opacity-75"
                  />

                  {/* Diegetic Holographic Reticle Corner Ticks */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0 left-0 w-3.5 h-3.5 border-t-2 border-l-2 border-white/80"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0 right-0 w-3.5 h-3.5 border-t-2 border-r-2 border-white/80"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-0 left-0 w-3.5 h-3.5 border-b-2 border-l-2 border-white/80"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-0 right-0 w-3.5 h-3.5 border-b-2 border-r-2 border-white/80"
                  />

                  {/* Holographic Speaker Telemetry */}
                  <div className="relative z-10 flex items-center justify-between gap-2 pb-2 mb-2.5 border-b border-white/15">
                    <div className="flex items-baseline gap-2 min-w-0">
                      <Radio
                        className={`w-3.5 h-3.5 shrink-0 ${
                          speakerSide === 'right' ? 'text-amber-300' : 'text-cyan-300'
                        }`}
                        aria-hidden="true"
                      />
                      <span
                        className={`font-crest text-sm sm:text-base font-black uppercase tracking-wider truncate ${
                          currentLine?.isSystem
                            ? 'text-cyan-300'
                            : speakerSide === 'right'
                              ? 'text-amber-300'
                              : 'text-white'
                        }`}
                      >
                        {currentLine?.speaker || 'Narrator'}
                      </span>
                      {currentLine?.speakerRole && (
                        <span className="hidden sm:inline font-mono text-[10px] uppercase tracking-wider text-white/60 truncate">
                          · {currentLine.speakerRole}
                        </span>
                      )}
                    </div>

                    <span className="font-mono text-[10px] text-white/65 tabular-nums shrink-0">
                      {Math.min(lineIdx + 1, activeLines.length)}/{activeLines.length}
                    </span>
                  </div>

                  {/* Glitchy Digital Typing Surface */}
                  <button
                    type="button"
                    data-testid="story-dialogue-advance-area"
                    onClick={handleAdvanceDialogue}
                    className="relative z-10 w-full text-left cursor-pointer focus-visible:outline-none min-h-[76px] flex flex-col justify-between gap-3"
                  >
                    <p
                      data-testid="story-dialogue-text"
                      className={`leading-relaxed ${
                        currentLine?.isSystem
                          ? 'font-mono text-cyan-100 font-semibold'
                          : 'text-slate-100'
                      } ${
                        largeFont
                          ? 'text-[15.5px] sm:text-[17px]'
                          : 'text-[13.5px] sm:text-[15px]'
                      }`}
                    >
                      <span>{stableText}</span>
                      {glitchTailText && (
                        <span className="inline-block story-glyph-glitch text-cyan-200 font-mono">
                          {glitchTailText}
                        </span>
                      )}
                      {isTyping && (
                        <span
                          aria-hidden="true"
                          className="inline-block w-2 h-4 ml-1 align-middle bg-cyan-300"
                        />
                      )}
                    </p>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/55">
                        {inEpilogueMode
                          ? 'Epilogue Signal'
                          : chosenOption
                            ? `Contract: ${chosenOption.stance}`
                            : scene.title}
                      </span>

                      <span className="inline-flex items-center gap-1 font-mono text-[11px] font-black uppercase tracking-wider text-amber-300 shrink-0">
                        {isTyping
                          ? 'Decode'
                          : lineIdx + 1 < activeLines.length
                            ? 'Next'
                            : inEpilogueMode
                              ? 'Scenario Clear'
                              : scene.choices && scene.choices.length > 0 && !chosenId && !followUpQueue
                                ? 'Contract'
                                : sceneNavState.atFinalScene || scene.triggersBossConfrontation
                                  ? 'Adversary'
                                  : 'Advance'}
                        <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </span>
                    </div>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
        </div>

        {/* =================================================================== */}
        {/* 4. THE DOKKAEBI'S CONTRACT: REALITY FREEZE + CRYSTALLINE SHARDS     */}
        {/* =================================================================== */}
        <AnimatePresence>
          {showChoices && scene.choices && (
            <motion.div
              key="contract-shards-overlay"
              data-testid="story-choices-panel"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24 }}
              className="absolute inset-0 z-[140] flex items-center justify-center p-3 sm:p-6 overflow-y-auto no-scrollbar"
            >
              {/* Expanding Reality Ripple Wave on Shard Hover */}
              {rippleBurst && (
                <div
                  key={rippleBurst.id}
                  data-testid="story-contract-ripple"
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
                >
                  <div
                    className={`w-[280px] h-[280px] rounded-full border-2 story-reality-ripple ${
                      rippleBurst.tone === 'rose'
                        ? 'border-rose-400/75 bg-rose-500/10'
                        : rippleBurst.tone === 'cyan'
                          ? 'border-cyan-300/80 bg-cyan-400/10'
                          : 'border-amber-300/80 bg-amber-400/10'
                    }`}
                  />
                </div>
              )}

              <div className="relative z-10 w-full max-w-[680px] space-y-4 py-2">
                <div className="text-center space-y-1">
                  <p className="font-mono text-[10px] font-black uppercase tracking-[0.3em] text-amber-300">
                    REALITY FROZEN · DEBT CHOIR CONTRACT
                  </p>
                  <h3 className="font-crest text-xl sm:text-2xl font-black text-white drop-shadow-[0_2px_18px_rgba(0,0,0,0.95)]">
                    Fracture One Crystalline Oath
                  </h3>
                  <p className="font-mono text-[11px] text-white/75 tabular-nums">
                    Vault Marks: <strong className="text-amber-300">{playerCoins.toLocaleString()} Coins</strong>
                  </p>
                </div>

                {choiceNotice && (
                  <p
                    role="status"
                    className="text-center font-mono text-xs font-bold text-rose-200 bg-rose-950/75 border border-rose-400/55 px-3 py-2"
                  >
                    {choiceNotice}
                  </p>
                )}

                <div className="space-y-3">
                  {scene.choices.map((option, idx) => {
                    const cost =
                      option.coinDelta && option.coinDelta < 0
                        ? Math.abs(option.coinDelta)
                        : 0;
                    const unaffordable = cost > 0 && playerCoins < cost;
                    const isMercy = option.alignmentShift === 'mercy';
                    const isButcher = option.alignmentShift === 'kill';
                    const tone = isButcher ? 'rose' : isMercy ? 'cyan' : 'amber';

                    return (
                      <motion.button
                        key={option.id}
                        type="button"
                        data-testid={`story-choice-${option.id}`}
                        disabled={unaffordable}
                        initial={{ opacity: 0, y: 18, scale: 0.94 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{ duration: 0.25, delay: idx * 0.06 }}
                        whileHover={unaffordable ? undefined : { scale: 1.025, y: -3 }}
                        onMouseEnter={() => {
                          if (!unaffordable) {
                            setRippleBurst({ id: Date.now(), tone });
                          }
                        }}
                        onFocus={() => {
                          if (!unaffordable) {
                            setRippleBurst({ id: Date.now(), tone });
                          }
                        }}
                        onClick={() => handlePickChoice(option)}
                        className={`group relative w-full text-left story-crystal-shard px-6 sm:px-8 py-4 border border-white/25 transition-all ${
                          unaffordable
                            ? 'bg-zinc-900/85 opacity-45 cursor-not-allowed'
                            : isMercy
                              ? 'bg-gradient-to-r from-cyan-950/92 via-slate-950/90 to-cyan-900/85 hover:brightness-125 shadow-[0_0_32px_rgba(34,211,238,0.32)] cursor-pointer'
                              : isButcher
                                ? 'bg-gradient-to-r from-rose-950/92 via-slate-950/90 to-red-950/85 hover:brightness-125 shadow-[0_0_32px_rgba(244,63,94,0.34)] cursor-pointer'
                                : 'bg-gradient-to-r from-amber-950/90 via-slate-950/90 to-amber-900/80 hover:brightness-125 shadow-[0_0_32px_rgba(251,191,36,0.3)] cursor-pointer'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-2 text-sm sm:text-base font-black text-white">
                            {isMercy ? (
                              <HeartHandshake
                                className="w-4 h-4 text-cyan-300 shrink-0"
                                aria-hidden="true"
                              />
                            ) : isButcher ? (
                              <Skull
                                className="w-4 h-4 text-rose-400 shrink-0"
                                aria-hidden="true"
                              />
                            ) : (
                              <Flame
                                className="w-4 h-4 text-amber-300 shrink-0"
                                aria-hidden="true"
                              />
                            )}
                            <span>{option.label}</span>
                          </span>

                          <span
                            className={`font-mono text-[10px] font-black uppercase tracking-wider ${
                              unaffordable
                                ? 'text-rose-300'
                                : isMercy
                                  ? 'text-cyan-300'
                                  : isButcher
                                    ? 'text-rose-300'
                                    : 'text-amber-300'
                            }`}
                          >
                            {unaffordable ? `Needs ${cost} Coins` : option.stance}
                          </span>
                        </div>

                        <p className="mt-1.5 text-xs text-white/85 leading-relaxed">
                          {option.description}
                        </p>

                        {option.bossModifier && (
                          <p className="mt-1.5 font-mono text-[10px] text-emerald-300">
                            {option.bossModifier.label}
                          </p>
                        )}
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* SLIDING NPC BOSS CHARACTER CARD REVEAL BEFORE BATTLE */}
        <AnimatePresence>
          {showBossCard && (
            <motion.div
              key="vn-boss-card-modal"
              data-testid="story-boss-reveal-card"
              initial={{ opacity: 0, y: -32, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 230, damping: 22 }}
              className="absolute inset-0 z-[145] bg-black/82 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto no-scrollbar"
            >
              <div className="w-full max-w-[560px] max-h-[82vh] overflow-y-auto no-scrollbar bg-[#13071d]/96 border-2 border-rose-500/70 shadow-[0_32px_90px_rgba(0,0,0,0.96),0_0_50px_rgba(244,63,94,0.28)]">
                <div className="grid grid-cols-1 sm:grid-cols-[200px_1fr]">
                  <div className="relative h-[200px] sm:h-auto bg-[#0a0410] overflow-hidden border-b sm:border-b-0 sm:border-r border-rose-500/35">
                    {!bossPortraitFailed && chapter.boss.portraitUrl ? (
                      <img
                        src={chapter.boss.portraitUrl}
                        alt={chapter.boss.name}
                        referrerPolicy="no-referrer"
                        onError={() => setBossPortraitFailed(true)}
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-rose-950/40">
                        <Skull className="w-12 h-12 text-rose-400" aria-hidden="true" />
                      </div>
                    )}
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#13071d] via-transparent to-transparent"
                    />
                    <span className="absolute bottom-2.5 left-3 font-mono text-[10px] font-black uppercase tracking-[0.2em] text-rose-300">
                      {chapter.boss.tier} Adversary · Lv. {chapter.boss.level}
                    </span>
                  </div>

                  <div className="p-4 sm:p-5 flex flex-col justify-between gap-3">
                    <div className="space-y-2.5">
                      <div>
                        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-rose-300">
                          {chapter.scenarioCode} · Climax Trial
                        </span>
                        <h3 className="font-crest text-xl font-black text-white leading-tight mt-0.5">
                          {chapter.boss.name}
                        </h3>
                        <p className="text-xs text-white/65">{chapter.boss.title}</p>
                      </div>

                      <div className="grid grid-cols-2 gap-2 tabular-nums">
                        <div className="bg-rose-950/55 border border-rose-400/50 px-3 py-2">
                          <span className="block font-mono text-[9px] font-bold uppercase text-rose-200">
                            Vitality (HP)
                          </span>
                          <span className="font-crest text-xl font-black text-white">
                            {chapter.boss.stats.wil} HP
                          </span>
                        </div>
                        <div className="bg-amber-950/50 border border-amber-400/45 px-3 py-2">
                          <span className="block font-mono text-[9px] font-bold uppercase text-amber-200">
                            Attack Power
                          </span>
                          <span className="font-crest text-xl font-black text-amber-300">
                            {chapter.boss.stats.pwr} PWR
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between font-mono text-[11px] text-white/75 tabular-nums">
                        <span>Guard: {chapter.boss.stats.shd} SHD</span>
                        <span>Guile: {chapter.boss.stats.gui} GUI</span>
                      </div>

                      <p className="text-xs text-white/80 leading-relaxed">
                        {chapter.boss.lore}
                      </p>

                      {chapterModifiers.length > 0 && (
                        <div className="bg-emerald-950/35 border border-emerald-400/35 px-3 py-2 space-y-1">
                          {chapterModifiers.map((m) => (
                            <p key={m.id} className="font-mono text-[10px] text-emerald-200">
                              Active Oath: {m.bossModifier?.label}
                            </p>
                          ))}
                        </div>
                      )}

                      <div className="bg-rose-950/35 border border-rose-500/40 px-3 py-2 flex items-start gap-2">
                        <AlertTriangle
                          className="w-4 h-4 text-rose-300 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <p className="text-[11px] text-rose-100 leading-snug">
                          <strong>Defeat Penalty:</strong> Losing strips <strong>20% of Coins</strong> and risks shattering an extra Skill Card.
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2 pt-1">
                      <button
                        type="button"
                        data-testid="story-confront-boss-btn"
                        onClick={triggerGlitchBattleLaunch}
                        className="w-full min-h-[44px] px-4 py-2.5 bg-gradient-to-r from-rose-600 via-red-600 to-rose-700 border border-rose-300/45 hover:brightness-110 text-white font-crest text-xs font-black uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 shadow-[0_0_28px_rgba(244,63,94,0.5)] cursor-pointer whitespace-nowrap"
                      >
                        <Swords className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>
                          {chapterCompleted ? 'Rematch Boss' : 'Confront Adversary'}
                        </span>
                      </button>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setShowBossCard(false)}
                          className="min-h-[36px] px-3 py-1.5 bg-white/10 hover:bg-white/20 border border-white/20 text-[11px] font-bold uppercase tracking-wider text-white/85 cursor-pointer whitespace-nowrap"
                        >
                          Back
                        </button>
                        {chapterCompleted ? (
                          <button
                            type="button"
                            onClick={() => {
                              setShowBossCard(false);
                              setInEpilogueMode(true);
                            }}
                            className="min-h-[36px] px-3 py-1.5 bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-[11px] font-black uppercase tracking-wider cursor-pointer whitespace-nowrap"
                          >
                            Watch Ending
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={onClose}
                            className="min-h-[36px] px-3 py-1.5 bg-white/[0.06] hover:bg-white/15 border border-white/15 text-[11px] font-bold uppercase tracking-wider text-white/75 cursor-pointer whitespace-nowrap"
                          >
                            Prepare Deck
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* =================================================================== */}
        {/* 5. THE CLIFFHANGER: SCREEN-SHATTERING [MAIN SCENARIO CLEARED]       */}
        {/* =================================================================== */}
        <AnimatePresence>
          {cliffhangerPhase === 'shattered' && (
            <motion.div
              key="main-scenario-cleared-shatter"
              data-testid="story-cliffhanger-cleared-window"
              initial={{ opacity: 0, scale: 1.24 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ type: 'spring', stiffness: 320, damping: 22 }}
              className="absolute inset-0 z-[165] bg-black/62 flex items-center justify-center p-4"
            >
              {/* Shattered glass shards radiating around the System Window */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden"
              >
                <motion.div
                  initial={{ opacity: 0.9, x: 0, y: 0, rotate: 0 }}
                  animate={{ opacity: 0, x: -160, y: -120, rotate: -28 }}
                  transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute left-1/2 top-1/2 w-28 h-28 bg-cyan-300/35 border border-white/60 story-crystal-shard"
                />
                <motion.div
                  initial={{ opacity: 0.9, x: 0, y: 0, rotate: 0 }}
                  animate={{ opacity: 0, x: 180, y: -90, rotate: 32 }}
                  transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute left-1/2 top-1/2 w-24 h-24 bg-white/30 border border-cyan-300/60 story-crystal-shard"
                />
                <motion.div
                  initial={{ opacity: 0.9, x: 0, y: 0, rotate: 0 }}
                  animate={{ opacity: 0, x: -140, y: 130, rotate: -20 }}
                  transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute left-1/2 top-1/2 w-20 h-20 bg-amber-300/25 border border-white/50 story-crystal-shard"
                />
              </div>

              {/* Massive Screen-Shattering System Window */}
              <div className="relative w-full max-w-[640px] story-shatter-window bg-[#071525]/92 border-2 border-cyan-300/90 shadow-[0_0_90px_rgba(34,211,238,0.6),inset_0_0_48px_rgba(34,211,238,0.22)] p-6 sm:p-8 text-center">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 story-holo-scanlines opacity-80"
                />

                <div className="relative z-10 space-y-4">
                  <p className="font-mono text-[11px] font-black uppercase tracking-[0.34em] text-cyan-300">
                    SYSTEM PROTOCOL · AUDIO TERMINATED
                  </p>

                  <h2 className="font-crest text-2xl sm:text-4xl font-black uppercase tracking-[0.14em] text-white drop-shadow-[0_0_24px_rgba(103,232,249,0.95)]">
                    [MAIN SCENARIO CLEARED]
                  </h2>

                  <p className="font-crest text-base sm:text-lg font-bold text-amber-300">
                    {chapter.title}
                  </p>

                  <p className="text-xs sm:text-sm text-cyan-50/90 max-w-[46ch] mx-auto leading-relaxed">
                    {chapter.epilogueBlocks[chapter.epilogueBlocks.length - 1]?.text}
                  </p>

                  <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
                    {nextUnlockedChapter && (
                      <button
                        type="button"
                        data-testid="story-cliffhanger-next-btn"
                        onClick={() => {
                          setCliffhangerPhase('none');
                          setInEpilogueMode(false);
                          onSelectChapter(nextUnlockedChapter.id);
                        }}
                        className="px-6 py-3 bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-crest text-xs font-black uppercase tracking-[0.16em] cursor-pointer whitespace-nowrap shadow-[0_0_30px_rgba(34,211,238,0.55)]"
                      >
                        Enter Chapter {nextUnlockedChapter.episodeNumber}
                      </button>
                    )}

                    <button
                      type="button"
                      data-testid="story-cliffhanger-close-btn"
                      onClick={() => {
                        setCliffhangerPhase('none');
                        setInEpilogueMode(false);
                        onClose();
                      }}
                      className="px-6 py-3 bg-white/10 hover:bg-white/20 border border-white/30 text-white font-mono text-xs font-black uppercase tracking-[0.16em] cursor-pointer whitespace-nowrap"
                    >
                      Return to Story Map
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* SCREEN GLITCH TRANSITION INTO ARENA COMBAT */}
        <AnimatePresence>
          {glitchTransition && (
            <motion.div
              key="boss-glitch-overlay"
              data-testid="story-boss-glitch-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 0.85, 1, 1] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.9, times: [0, 0.15, 0.35, 0.65, 1] }}
              className="absolute inset-0 z-[180] bg-black flex flex-col items-center justify-center overflow-hidden"
            >
              <div
                className="absolute inset-0 opacity-75"
                style={{
                  background:
                    'repeating-linear-gradient(0deg, rgba(244,63,94,0.22) 0px, rgba(244,63,94,0.22) 3px, transparent 3px, transparent 8px)',
                }}
              />
              <motion.div
                animate={{ x: [-14, 16, -8, 12, 0], skewX: [-8, 10, -4, 0] }}
                transition={{ duration: 0.45, repeat: 1 }}
                className="relative z-10 text-center px-6"
              >
                <span className="block font-mono text-xs font-black uppercase tracking-[0.34em] text-rose-400">
                  DEBT CHOIR PROTOCOL BREACH
                </span>
                <h2 className="mt-2 font-crest text-3xl sm:text-5xl font-black uppercase tracking-[0.2em] text-white drop-shadow-[0_0_24px_rgba(244,63,94,0.9)]">
                  {chapter.boss.name}
                </h2>
                <p className="mt-2 font-mono text-xs sm:text-sm font-bold text-amber-300 tabular-nums">
                  {chapter.boss.stats.wil} HP · {chapter.boss.stats.pwr} PWR · COMBAT ENGAGED
                </p>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* BOTTOM CINEMA LETTERBOX BAR (DIEGETIC FILM TELEMETRY ONLY) */}
      <footer
        data-testid="story-letterbox-bottom"
        className="relative z-40 w-full h-10 sm:h-14 bg-black border-t border-white/10 px-4 sm:px-8 flex items-center justify-between gap-4 shrink-0 font-mono text-[10px] sm:text-[11px] text-white/55"
      >
        <span className="truncate">
          {isRealityFrozen
            ? 'CONTRACT SUSPENSION · CHOOSE ONE CRYSTALLINE SHARD'
            : isCliffhangerSkyPan
              ? 'SIGNAL TERMINATED · RECORDING MAIN SCENARIO COMPLETION'
              : `${scene.location} · ${chapter.scenarioCode}`}
        </span>
        <span className="hidden sm:inline shrink-0 text-white/45">
          {isRealityFrozen
            ? 'Hover shard to ripple world'
            : 'Tap hologram or press Space'}
        </span>
      </footer>
    </div>
  );
};
