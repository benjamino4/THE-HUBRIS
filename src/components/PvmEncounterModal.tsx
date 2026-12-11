import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  BookOpen,
  Coins,
  Lock,
  Shuffle,
  Skull,
  Sparkles,
  Swords,
} from 'lucide-react';
import { MONSTER_ROSTER, getMonsterTierStyle } from '../data/monsters';
import { MonsterDefinition } from '../types';
import { computePvmRetreatPenalty } from '../utils/battleEngine';
import {
  getMonsterBadOmenArena,
  shouldHideMonsterInfo,
} from '../utils/pvmEngine';
import { ArenaBackdropLayer } from './ArenaBackdropLayer';
import { CharacterCard } from './CharacterCard';

interface PvmEncounterModalProps {
  encounterMonster: MonsterDefinition;
  customMonsters?: MonsterDefinition[];
  pvmVictories: number;
  playerCoins: number;
  onStartPvmBattle: (monster: MonsterDefinition) => void;
  onAbandonWithPenalty: () => void;
}

export const PvmEncounterModal: React.FC<PvmEncounterModalProps> = ({
  encounterMonster,
  customMonsters = [],
  pvmVictories,
  playerCoins,
  onStartPvmBattle,
  onAbandonWithPenalty,
}) => {
  const [activeView, setActiveView] = useState<'omen' | 'bestiary'>('omen');
  const [confirmAbandon, setConfirmAbandon] = useState(false);
  const [selectedBestiaryId, setSelectedBestiaryId] = useState<string>(
    encounterMonster.id
  );

  const combinedRoster = [...MONSTER_ROSTER, ...customMonsters];
  const omenArena = getMonsterBadOmenArena(encounterMonster);
  const tierStyle = getMonsterTierStyle(encounterMonster.tier);
  const isHidden = shouldHideMonsterInfo(encounterMonster.character);
  const penalty = computePvmRetreatPenalty(
    playerCoins,
    encounterMonster.tier,
    'abandon'
  );

  const inspectedMonster =
    combinedRoster.find((m) => m.id === selectedBestiaryId) ??
    combinedRoster[0];
  const inspectedArena = getMonsterBadOmenArena(inspectedMonster);
  const inspectedStyle = getMonsterTierStyle(inspectedMonster.tier);
  const inspectedHidden = shouldHideMonsterInfo(inspectedMonster.character);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[120] bg-black/92 flex items-center justify-center px-3.5 py-4"
      role="dialog"
      aria-modal="true"
      aria-label="Random PVM Matchmaking & Bad Omen"
    >
      <motion.div
        initial={{ scale: 0.92, opacity: 0, y: 14 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.94, opacity: 0, y: 10 }}
        transition={{ type: 'spring', stiffness: 320, damping: 25 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[392px] max-h-[90vh] rounded-3xl bg-[#1A0B2E]/90 backdrop-blur-xl border border-white/20 overflow-hidden flex flex-col shadow-[0_28px_70px_rgba(0,0,0,0.98)]"
      >
        {/* Header (Monster Selection & Bad Omen Lock) */}
        <div className="px-4 py-3 border-b border-white/15 bg-gradient-to-r from-emerald-950/35 via-[#1A0B2E]/85 to-cyan-950/35 flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <Skull className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
              <h2 className="font-crest text-sm font-black uppercase tracking-[0.16em] text-white truncate">
                MONSTER SELECTION
              </h2>
            </div>
            <p className="mt-0.5 text-[11px] text-white/60 tabular-nums flex items-center gap-1.5">
              <Shuffle className="w-3 h-3 text-cyan-300 shrink-0" aria-hidden="true" />
              <span>Bad Omen Active · Slain: <strong className="text-white">{pvmVictories}</strong></span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => setConfirmAbandon((prev) => !prev)}
            className="shrink-0 px-2.5 py-1.5 rounded-full bg-rose-950/80 hover:bg-rose-900 border border-rose-400/50 text-[10px] font-black uppercase tracking-wider text-rose-200 inline-flex items-center gap-1 cursor-pointer"
          >
            <Lock className="w-3 h-3" aria-hidden="true" />
            Retreat
          </button>
        </div>

        {/* Retreat Penalty Confirmation Banner */}
        {confirmAbandon && (
          <div
            role="alert"
            className="px-4 py-3 bg-rose-950/90 border-b border-rose-400/55 space-y-2 shrink-0"
          >
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-[11px] leading-snug text-rose-100">
                <p className="font-black uppercase tracking-wider text-amber-200">
                  PVM Retreat Penalty
                </p>
                <p className="mt-0.5">
                  Abandoning <strong>{encounterMonster.character.name}</strong> forfeits{' '}
                  <strong className="text-amber-300">-{penalty.coinPenalty} Coins</strong>,{' '}
                  <strong className="text-rose-300">-{penalty.xpPenalty} XP</strong>, and{' '}
                  <strong className="text-rose-200">+1 Loss</strong>.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmAbandon(false)}
                className="flex-1 py-2 rounded-xl bg-white/10 border border-white/25 text-[10px] font-bold uppercase tracking-wider text-white hover:bg-white/20 cursor-pointer"
              >
                Stay &amp; Fight
              </button>
              <button
                type="button"
                onClick={onAbandonWithPenalty}
                className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 border border-rose-300/60 text-[10px] font-black uppercase tracking-wider text-white cursor-pointer"
              >
                Pay Penalty &amp; Exit
              </button>
            </div>
          </div>
        )}

        {/* Sub-view Switcher */}
        <div className="px-4 pt-2.5 shrink-0">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-white/[0.06] border border-white/15">
            <button
              type="button"
              onClick={() => setActiveView('omen')}
              className={`min-h-[32px] rounded-xl text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                activeView === 'omen'
                  ? 'bg-emerald-400 text-slate-950'
                  : 'text-white/70 hover:text-white'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
              Active Target
            </button>
            <button
              type="button"
              onClick={() => setActiveView('bestiary')}
              className={`min-h-[32px] rounded-xl text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                activeView === 'bestiary'
                  ? 'bg-cyan-400 text-slate-950'
                  : 'text-white/70 hover:text-white'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              Monster Roster ({combinedRoster.length})
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 no-scrollbar">
          {activeView === 'omen' ? (
            <>
              <div
                className={`relative rounded-2xl border ${tierStyle.borderClass} overflow-hidden p-3.5`}
                style={{
                  boxShadow: `0 16px 36px rgba(0,0,0,0.85), 0 0 24px ${tierStyle.glowColor}`,
                }}
              >
                <ArenaBackdropLayer arena={omenArena} compact />

                <div className="relative z-10 flex items-center justify-between gap-2 mb-2.5">
                  <span
                    className={`px-2 py-0.5 rounded-full border text-[10px] font-black uppercase tracking-wider ${tierStyle.badgeClass}`}
                  >
                    {tierStyle.label}
                  </span>
                  <span className="text-[10px] font-mono font-bold text-white/85">
                    {omenArena.scenarioCode}
                  </span>
                </div>

                <div className="relative z-10 flex items-center gap-3">
                  <div className="w-[112px] shrink-0">
                    <CharacterCard
                      character={encounterMonster.character}
                      stats={encounterMonster.character.stats}
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-2">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-white/70">
                        {omenArena.name}
                      </p>
                      <h3 className="font-crest text-lg font-extrabold uppercase tracking-wide text-white leading-tight">
                        {encounterMonster.character.name}
                      </h3>
                      <p className="text-[11px] font-semibold text-white/75">
                        {encounterMonster.difficultyLabel}
                      </p>
                    </div>

                    <div className="rounded-xl bg-black/65 border border-white/15 p-2 space-y-1">
                      <p className="text-[10px] text-white/80 leading-snug">
                        {omenArena.foreshadowHint ?? omenArena.subtitle}
                      </p>
                      <p className="text-[10px] font-mono text-amber-200/90 tabular-nums">
                        WILL: {isHidden ? '?? / ??' : `${encounterMonster.character.maxWil} WIL`} · Drop:{' '}
                        {Math.round(encounterMonster.dropRate * 100)}%
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Victory Rewards & Exclusive Monster Skills */}
              <div className="rounded-2xl bg-white/[0.05] border border-white/15 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-black uppercase tracking-[0.18em] text-white/70">
                    Bounty &amp; Exclusive Drops
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-black italic text-amber-300 tabular-nums">
                    <Coins className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                    +{encounterMonster.rewardCoins} · +{encounterMonster.rewardXp} XP
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {encounterMonster.exclusiveSkills.map((skill) => (
                    <div
                      key={skill.name}
                      className="rounded-xl bg-black/60 border border-white/15 px-2.5 py-2"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11px] font-extrabold text-white truncate">
                          {skill.name}
                        </span>
                        <Sparkles className="w-3 h-3 text-amber-300 shrink-0" aria-hidden="true" />
                      </div>
                      <p className="mt-0.5 text-[10px] text-cyan-300 font-semibold">
                        {skill.effect}
                      </p>
                      <p className="mt-0.5 text-[9px] uppercase tracking-wider text-white/50">
                        {skill.rarity} · Monster Only
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-1 space-y-2">
                <button
                  type="button"
                  onClick={() => onStartPvmBattle(encounterMonster)}
                  className="w-full min-h-[44px] px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 border border-cyan-300/60 text-xs font-black uppercase tracking-[0.16em] text-white inline-flex items-center justify-center gap-2 shadow-[0_0_24px_rgba(16,185,129,0.45)] transition-all cursor-pointer"
                >
                  <Swords className="w-4 h-4" aria-hidden="true" />
                  Confront {encounterMonster.character.name}
                </button>
                <p className="text-center text-[10px] text-white/60">
                  Or switch to Monster Roster to select another target. Retreating costs -{penalty.coinPenalty} Coins.
                </p>
              </div>
            </>
          ) : (
            <>
              <p className="text-[11px] text-white/65 leading-snug px-0.5">
                Select any Star Stream beast below to inspect its Bad Omen domain, exclusive drop table, and engage in combat.
              </p>

              <div className="grid grid-cols-2 gap-1.5 pb-1">
                {combinedRoster.map((monster) => {
                  const selected = monster.id === inspectedMonster.id;
                  const isOmen = monster.id === encounterMonster.id;
                  return (
                    <button
                      key={monster.id}
                      type="button"
                      onClick={() => setSelectedBestiaryId(monster.id)}
                      className={`px-2.5 py-2 rounded-xl text-left border transition-all cursor-pointer ${
                        selected
                          ? 'bg-emerald-950/75 text-white border-cyan-300 shadow-[0_0_16px_rgba(34,211,238,0.25)]'
                          : 'bg-white/[0.06] text-white/80 border-white/15 hover:bg-white/10'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] font-black uppercase tracking-wider truncate">
                          {monster.character.name}
                        </span>
                        {isOmen && (
                          <span className="text-[8px] font-mono font-black uppercase text-amber-300 shrink-0">
                            OMEN
                          </span>
                        )}
                      </div>
                      <span className="block text-[9px] font-mono text-white/55 uppercase mt-0.5">
                        {monster.tier} · +{monster.rewardCoins}C
                      </span>
                    </button>
                  );
                })}
              </div>

              <div
                className={`relative rounded-2xl border ${inspectedStyle.borderClass} overflow-hidden p-3.5`}
              >
                <ArenaBackdropLayer arena={inspectedArena} compact />
                <div className="relative z-10 flex items-center gap-3">
                  <div className="w-[108px] shrink-0">
                    <CharacterCard
                      character={inspectedMonster.character}
                      stats={inspectedMonster.character.stats}
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <span
                      className={`inline-block px-2 py-0.5 rounded-full border text-[9px] font-black uppercase tracking-wider ${inspectedStyle.badgeClass}`}
                    >
                      {inspectedStyle.label}
                    </span>
                    <h3 className="font-crest text-base font-extrabold uppercase text-white leading-tight">
                      {inspectedMonster.character.name}
                    </h3>
                    <p className="text-[11px] text-white/75 leading-snug">
                      {inspectedMonster.character.lore}
                    </p>
                    <p className="text-[10px] font-mono text-amber-200 tabular-nums">
                      Omen: {inspectedArena.name}
                    </p>
                    <p className="text-[10px] font-mono text-cyan-200 tabular-nums">
                      Encounter Rate: {inspectedMonster.encounterWeight}% · Will:{' '}
                      {inspectedHidden ? '??' : `${inspectedMonster.character.maxWil} WIL`}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-white/[0.05] border border-white/15 p-3 space-y-2">
                <p className="text-[10px] font-black uppercase tracking-[0.18em] text-white/65">
                  Exclusive Monster Skills ({Math.round(inspectedMonster.dropRate * 100)}% Lucky Drop)
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {inspectedMonster.exclusiveSkills.map((skill) => (
                    <div
                      key={skill.name}
                      className="rounded-xl bg-black/60 border border-white/15 p-2"
                    >
                      <p className="text-[11px] font-extrabold text-white truncate">
                        {skill.name}
                      </p>
                      <p className="text-[10px] font-semibold text-cyan-300 mt-0.5">
                        {skill.effect}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setActiveView('omen');
                  onStartPvmBattle(inspectedMonster);
                }}
                className="w-full min-h-[42px] px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 border border-cyan-300/60 text-xs font-black uppercase tracking-[0.16em] text-white inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Swords className="w-4 h-4" aria-hidden="true" />
                Hunt {inspectedMonster.character.name}
              </button>
            </>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};
