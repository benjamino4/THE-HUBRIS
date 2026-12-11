import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Crown,
  Lock,
  Play,
  Radio,
  Skull,
  Sparkles,
  Swords,
} from 'lucide-react';
import { STORY_CAMPAIGN_CHAPTERS } from '../data/storyCampaign';
import {
  GlobalStoryBroadcast,
  PioneerRecord,
  StoryCampaignState,
} from '../types';
import { triggerHapticImpact } from '../utils/haptics';
import { getNextPendingStoryChapter } from '../utils/storyCampaign';

interface StoryCampaignHubProps {
  storyCampaign: StoryCampaignState;
  pioneers: Record<string, PioneerRecord>;
  broadcasts: GlobalStoryBroadcast[];
  giantFablesUnlocked: number;
  giantFablesTotal: number;
  onContinueStory: (chapterId: string) => void;
  onWatchEnding?: (chapterId: string) => void;
  onOpenGiantFables: () => void;
}

export const StoryCampaignHub: React.FC<StoryCampaignHubProps> = ({
  storyCampaign,
  pioneers,
  broadcasts,
  giantFablesUnlocked,
  giantFablesTotal,
  onContinueStory,
  onWatchEnding,
  onOpenGiantFables,
}) => {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const activeChapter = getNextPendingStoryChapter(storyCampaign);
  const completedCount = storyCampaign.completedChapterIds.length;
  const latestBroadcast = broadcasts[0] ?? null;

  return (
    <motion.section
      key="tab-story"
      aria-label="Story Campaign Timeline"
      data-testid="story-campaign-hub"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="gpu-accelerated flex-1 min-h-0 flex flex-col gap-3 overflow-y-auto no-scrollbar pb-2"
    >
      {/* GLOBAL RACE BROADCAST TICKER */}
      <div
        data-testid="story-global-ticker"
        role="status"
        className="rounded-2xl bg-[#100922]/90 backdrop-blur-md border border-amber-300/35 px-3.5 py-2.5 flex items-center justify-between gap-3 shrink-0 shadow-[0_12px_30px_rgba(0,0,0,0.65)]"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <Radio className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
          <p className="font-mono text-[11px] font-bold text-amber-100 truncate">
            {latestBroadcast
              ? latestBroadcast.message
              : `[BROADCAST]: Server-First Pioneer Rewards Active — First survivor to clear each Chapter wins "Pioneer" & God-Tier Summon!`}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {storyCampaign.hasPioneerTitle && (
            <span className="inline-flex items-center gap-1 font-mono text-[10px] font-black uppercase text-amber-300 whitespace-nowrap">
              <Crown className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
              Pioneer
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              triggerHapticImpact('light');
              onOpenGiantFables();
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 font-mono text-[10px] font-bold text-cyan-200 cursor-pointer whitespace-nowrap"
          >
            <BookOpen className="w-3 h-3" aria-hidden="true" />
            <span>Fables ({giantFablesUnlocked}/{giantFablesTotal})</span>
          </button>
        </div>
      </div>

      {/* LAST DEFEAT PENALTY BANNER IF APPLICABLE */}
      {storyCampaign.lastDefeatPenalty && (
        <div
          role="alert"
          className="rounded-2xl bg-rose-950/75 border border-rose-400/55 px-3.5 py-2.5 flex items-center gap-2.5 text-xs font-semibold text-rose-100 shrink-0"
        >
          <AlertTriangle className="w-4 h-4 text-rose-300 shrink-0" aria-hidden="true" />
          <span>{storyCampaign.lastDefeatPenalty.message}</span>
        </div>
      )}

      {/* FEATURED ACTIVE CHAPTER SPOTLIGHT BANNER */}
      <div className="relative rounded-3xl overflow-hidden border border-cyan-300/45 bg-[#120826]/95 shadow-[0_24px_60px_rgba(0,0,0,0.88)] shrink-0">
        {!failedImages[`hero-${activeChapter.id}`] && activeChapter.coverBackgroundUrl && (
          <img
            src={activeChapter.coverBackgroundUrl}
            alt={activeChapter.title}
            referrerPolicy="no-referrer"
            onError={() =>
              setFailedImages((prev) => ({
                ...prev,
                [`hero-${activeChapter.id}`]: true,
              }))
            }
            className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-40"
          />
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0b0419]/95 via-[#120726]/82 to-[#0b0419]/75"
        />

        <div className="relative z-10 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-300">
              <span>{activeChapter.scenarioCode}</span>
              <span aria-hidden="true">·</span>
              <span className="text-amber-300 tabular-nums">
                {completedCount}/{STORY_CAMPAIGN_CHAPTERS.length} Chapters Cleared
              </span>
            </div>

            <h1 className="font-crest text-xl sm:text-2xl font-black text-white leading-tight">
              {activeChapter.title}
            </h1>

            <p className="text-xs text-white/80 max-w-[54ch]">
              {activeChapter.subtitle} — Boss Threat:{' '}
              <strong className="text-rose-300">
                {activeChapter.boss.name} ({activeChapter.boss.stats.wil} HP · {activeChapter.boss.stats.pwr} PWR)
              </strong>
            </p>
          </div>

          <motion.button
            type="button"
            data-testid="continue-story-btn"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => {
              triggerHapticImpact('medium');
              onContinueStory(activeChapter.id);
            }}
            className="shrink-0 px-5 py-3 rounded-2xl bg-gradient-to-r from-amber-300 via-amber-200 to-yellow-400 text-slate-950 border border-amber-100/70 font-crest text-xs sm:text-sm font-black uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 shadow-[0_12px_32px_rgba(251,191,36,0.45)] cursor-pointer whitespace-nowrap"
          >
            <Play className="w-4 h-4 fill-slate-950 shrink-0" aria-hidden="true" />
            <span>CONTINUE STORY</span>
          </motion.button>
        </div>
      </div>

      {/* LINEAR CHAPTER TIMELINE MAP */}
      <div className="relative pl-4 sm:pl-6 space-y-3 pt-1">
        {/* Vertical Timeline Spine */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-[27px] sm:left-[35px] top-4 bottom-4 w-[2px] bg-gradient-to-b from-cyan-400/70 via-amber-400/45 to-white/10"
        />

        {STORY_CAMPAIGN_CHAPTERS.map((chap) => {
          const isUnlocked = storyCampaign.unlockedChapterIds.includes(chap.id);
          const isCompleted = storyCampaign.completedChapterIds.includes(chap.id);
          const isActive = isUnlocked && !isCompleted && chap.id === activeChapter.id;
          const pioneer = pioneers[chap.id];
          const imgKey = `card-${chap.id}`;

          return (
            <div key={chap.id} className="relative flex items-stretch gap-3">
              {/* Timeline Node Circle */}
              <div
                className={`relative z-10 mt-5 w-6 h-6 rounded-full border-2 flex items-center justify-center font-crest text-[10px] font-black shrink-0 ${
                  isCompleted
                    ? 'bg-emerald-950 border-emerald-400 text-emerald-300'
                    : isActive
                      ? 'bg-cyan-950 border-cyan-300 text-cyan-100 shadow-[0_0_16px_rgba(34,211,238,0.85)]'
                      : 'bg-[#0b0614] border-white/20 text-white/40'
                }`}
              >
                {isUnlocked ? chap.episodeNumber : <Lock className="w-3 h-3" aria-hidden="true" />}
              </div>

              {/* Timeline Chapter Card */}
              <article
                data-testid={`story-chapter-card-${chap.episodeNumber}`}
                className={`relative flex-1 rounded-2xl overflow-hidden border transition-all ${
                  !isUnlocked
                    ? 'bg-[#090512]/85 border-white/10 opacity-55'
                    : isActive
                      ? 'bg-[#170c33]/92 border-cyan-300/70 shadow-[0_0_32px_rgba(34,211,238,0.22)]'
                      : 'bg-[#0f1723]/85 border-emerald-400/40'
                }`}
              >
                {isUnlocked && !failedImages[imgKey] && chap.coverBackgroundUrl && (
                  <img
                    src={chap.coverBackgroundUrl}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    onError={() => setFailedImages((prev) => ({ ...prev, [imgKey]: true }))}
                    className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-20"
                  />
                )}

                <div className="relative z-10 p-3.5 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em]">
                      <span
                        style={{ color: isUnlocked ? chap.accentColor : 'rgba(255,255,255,0.45)' }}
                        className="font-bold"
                      >
                        {chap.scenarioCode}
                      </span>
                      <span aria-hidden="true" className="text-white/25">·</span>
                      {isCompleted ? (
                        <span className="inline-flex items-center gap-1 text-emerald-300 font-bold">
                          <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                          Cleared
                        </span>
                      ) : isActive ? (
                        <span className="inline-flex items-center gap-1 text-cyan-300 font-bold">
                          <Sparkles className="w-3 h-3" aria-hidden="true" />
                          Active Chapter
                        </span>
                      ) : (
                        <span className="text-white/45">Locked</span>
                      )}
                    </div>

                    <h2 className="font-crest text-sm sm:text-base font-black text-white">
                      {chap.title}
                    </h2>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-white/70 tabular-nums">
                      <span className="inline-flex items-center gap-1 text-rose-300 font-semibold">
                        <Skull className="w-3.5 h-3.5" aria-hidden="true" />
                        {chap.boss.name} · {chap.boss.stats.wil} HP / {chap.boss.stats.pwr} PWR
                      </span>
                      <span className="text-amber-300/90 font-mono text-[10px]">
                        +{chap.rewardCoins} Coins{chap.rewardCard ? ` · Relic "${chap.rewardCard.name}"` : ''}
                      </span>
                    </div>

                    <p className="font-mono text-[10px] text-amber-200/80">
                      {pioneer
                        ? `Server-First Pioneer: ${pioneer.username}`
                        : 'Server-First Pioneer: Unclaimed (God-Tier Summon Card!)'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {isUnlocked ? (
                      <>
                        {isCompleted && onWatchEnding && (
                          <button
                            type="button"
                            data-testid={`story-chapter-ending-btn-${chap.episodeNumber}`}
                            onClick={() => {
                              triggerHapticImpact('medium');
                              onWatchEnding(chap.id);
                            }}
                            className="px-3 py-2 rounded-xl bg-emerald-400/15 hover:bg-emerald-400/25 border border-emerald-400/45 text-emerald-200 text-[11px] font-black uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                          >
                            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Ending</span>
                          </button>
                        )}
                        <button
                          type="button"
                          data-testid={`story-chapter-open-btn-${chap.episodeNumber}`}
                          onClick={() => {
                            triggerHapticImpact('medium');
                            onContinueStory(chap.id);
                          }}
                          className={`px-4 py-2 rounded-xl text-[11px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                            isActive
                              ? 'bg-cyan-400 hover:bg-cyan-300 text-slate-950 shadow-md'
                              : 'bg-white/10 hover:bg-white/20 border border-white/20 text-white'
                          }`}
                        >
                          <Swords className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{isCompleted ? 'Replay Scene' : 'Enter Chapter'}</span>
                        </button>
                      </>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-black/50 border border-white/10 font-mono text-[10px] font-bold uppercase text-white/40 whitespace-nowrap">
                        <Lock className="w-3 h-3" aria-hidden="true" />
                        Clear Ch. {chap.episodeNumber - 1}
                      </span>
                    )}
                  </div>
                </div>
              </article>
            </div>
          );
        })}
      </div>
    </motion.section>
  );
};
