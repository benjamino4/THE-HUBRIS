import React from 'react';
import { motion } from 'motion/react';
import { Check, Lock, Sparkles, X } from 'lucide-react';
import { MAX_EQUIPPED_STIGMAS, STIGMA_CATALOG } from '../data/stigmas';
import { StigmaId, StigmaState, StigmaType } from '../types';
import { StigmaIcon } from './StigmaIcon';

interface StigmaSanctuaryModalProps {
  stigmaState: StigmaState;
  embedded?: boolean;
  onToggleEquip: (stigmaId: StigmaId) => void;
  onClose?: () => void;
}

const TYPE_META: Record<
  StigmaType,
  { label: string; border: string; badge: string; bg: string }
> = {
  cursed: {
    label: 'CURSED STIGMA',
    border: 'border-rose-500/45',
    badge: 'bg-rose-950/90 text-rose-300 border-rose-500/45',
    bg: 'bg-gradient-to-br from-zinc-950 via-black to-rose-950/25',
  },
  blessed: {
    label: 'BLESSED STIGMA',
    border: 'border-amber-400/50',
    badge: 'bg-amber-950/90 text-amber-200 border-amber-400/50',
    bg: 'bg-gradient-to-br from-zinc-950 via-amber-950/20 to-zinc-950',
  },
  legendary: {
    label: 'LEGENDARY STIGMA',
    border: 'border-cyan-400/50',
    badge: 'bg-cyan-950/90 text-cyan-200 border-cyan-400/50',
    bg: 'bg-gradient-to-br from-slate-950 via-fuchsia-950/20 to-cyan-950/25',
  },
};

export const StigmaSanctuaryModal: React.FC<StigmaSanctuaryModalProps> = ({
  stigmaState,
  embedded = false,
  onToggleEquip,
  onClose,
}) => {
  const equippedSet = new Set(stigmaState.equippedStigmaIds);
  const unlockedSet = new Set(stigmaState.unlockedStigmaIds);

  const innerContent = (
    <div
      className={
        embedded
          ? 'w-full flex-1 min-h-0 rounded-2xl bg-[#1A0B2E]/80 backdrop-blur-md border border-white/20 border-t border-t-white/30 shadow-[0_20px_50px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden'
          : 'w-full max-w-3xl max-h-[92vh] rounded-3xl bg-[#1A0B2E]/85 backdrop-blur-md border border-white/20 border-t border-t-white/30 shadow-[0_20px_50px_rgba(0,0,0,0.9)] flex flex-col overflow-hidden'
      }
    >
      {/* Header (shown in modal mode or compact sanctuary header) */}
      {!embedded && (
        <div className="px-3.5 sm:px-6 py-3.5 sm:py-4 border-b border-white/10 flex items-center justify-between gap-2.5 bg-gradient-to-r from-cyan-950/35 via-zinc-950 to-amber-950/25">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[9px] sm:text-[10px] font-mono uppercase tracking-[0.18em] text-cyan-300">
              <Sparkles className="w-3 h-3 shrink-0" aria-hidden="true" />
              CONSTELLATION PASSIVE SEALS
            </div>
            <h2
              id="stigma-sanctuary-title"
              className="mt-0.5 font-crest text-[16px] sm:text-2xl font-black uppercase tracking-wide text-white leading-tight"
            >
              Stigma Sanctuary
            </h2>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="px-2 sm:px-3 py-1 sm:py-1.5 rounded-xl bg-black/70 border border-cyan-400/35 text-[10px] sm:text-xs font-mono text-cyan-200 tabular-nums whitespace-nowrap">
              {stigmaState.equippedStigmaIds.length}/{MAX_EQUIPPED_STIGMAS} EQUIPPED
            </div>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Stigma Sanctuary"
                className="w-9 h-9 rounded-xl bg-zinc-900 border border-white/15 text-zinc-300 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Equipped 2-Slot Sanctuary Tray */}
      <div className="px-3.5 sm:px-6 py-3.5 bg-gradient-to-b from-cyan-950/20 via-[#0a0c14] to-black/80 border-b border-white/10 space-y-3 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.18em] text-cyan-300">
              <Sparkles className="w-3 h-3 shrink-0" aria-hidden="true" />
              Equipped Stigma Seals
            </div>
            <p className="mt-0.5 text-[11px] text-zinc-400 leading-snug">
              Passive Constellation blessings trigger automatically in combat and never mix into your card Deck.
            </p>
          </div>
          <span className="shrink-0 font-mono text-xs font-black text-cyan-200 tabular-nums">
            {stigmaState.equippedStigmaIds.length}/{MAX_EQUIPPED_STIGMAS} Active
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {[0, 1].map((slotIdx) => {
            const sid = stigmaState.equippedStigmaIds[slotIdx];
            const def = sid ? STIGMA_CATALOG.find((s) => s.id === sid) : null;
            const slotMeta = def ? TYPE_META[def.type] : null;
            return (
              <div
                key={slotIdx}
                data-testid={`stigma-slot-${slotIdx + 1}`}
                className={`relative rounded-xl border p-2.5 flex items-center gap-2.5 min-h-[60px] transition-all ${
                  def && slotMeta
                    ? `${slotMeta.bg} border-cyan-300/60 shadow-[0_8px_24px_rgba(34,211,238,0.16),inset_0_1px_0_rgba(255,255,255,0.12)]`
                    : 'bg-[#07080d] border-dashed border-white/20 shadow-[inset_0_3px_10px_rgba(0,0,0,0.85)]'
                }`}
              >
                {def ? (
                  <>
                    <StigmaIcon iconKey={def.iconKey} type={def.type} size="sm" />
                    <div className="min-w-0 flex-1">
                      <span className="block font-mono text-[9px] font-bold uppercase tracking-wider text-cyan-300">
                        Slot {slotIdx + 1} · Armed
                      </span>
                      <span className="block text-xs font-extrabold text-white truncate">
                        {def.name}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleEquip(def.id)}
                      aria-label={`Unequip ${def.name}`}
                      className="w-6 h-6 rounded-lg bg-black/75 border border-white/20 text-white/70 hover:text-rose-200 hover:border-rose-400/60 flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <X className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </>
                ) : (
                  <div className="w-full flex items-center justify-center gap-2 text-zinc-500">
                    <Sparkles className="w-3.5 h-3.5 opacity-45 shrink-0" aria-hidden="true" />
                    <span className="font-mono text-[10px] font-bold uppercase tracking-widest">
                      Empty Slot {slotIdx + 1}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Stigma Cards List */}
      <div className="flex-1 overflow-y-auto no-scrollbar p-3.5 sm:p-6 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {STIGMA_CATALOG.map((stigma) => {
          const isUnlocked = unlockedSet.has(stigma.id);
          const isEquipped = equippedSet.has(stigma.id);
          const meta = TYPE_META[stigma.type];
          const progressCount = Math.min(
            stigma.featTarget,
            stigmaState.feats[stigma.featKey] ?? 0
          );
          const progressPct = Math.round((progressCount / Math.max(1, stigma.featTarget)) * 100);
          const canEquipMore = stigmaState.equippedStigmaIds.length < MAX_EQUIPPED_STIGMAS;

          return (
            <div
              key={stigma.id}
              className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-colors ${meta.bg} ${
                isEquipped
                  ? 'border-cyan-300 shadow-[0_0_24px_rgba(34,211,238,0.22)]'
                  : meta.border
              } ${!isUnlocked ? 'opacity-90' : ''}`}
            >
              <div>
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <StigmaIcon iconKey={stigma.iconKey} type={stigma.type} size="lg" />
                    <div className="min-w-0">
                      <span
                        className={`inline-block font-mono text-[9px] font-bold uppercase tracking-[0.14em] ${
                          stigma.type === 'cursed'
                            ? 'text-rose-300'
                            : stigma.type === 'blessed'
                              ? 'text-amber-300'
                              : 'text-cyan-300'
                        }`}
                      >
                        {meta.label}
                      </span>
                      <h3 className="mt-0.5 font-crest text-lg font-extrabold uppercase tracking-wide text-white truncate">
                        {stigma.name}
                      </h3>
                      <p className="text-[11px] font-medium text-zinc-400 truncate">
                        {stigma.constellationTitle}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-3 rounded-xl bg-black/55 border border-white/10 p-2.5 space-y-1.5 text-xs">
                  <div className="text-[10px] font-mono uppercase tracking-[0.14em] text-cyan-300">
                    Trigger: {stigma.triggerConditionLabel}
                  </div>
                  <p className="text-zinc-200 leading-relaxed">
                    {stigma.effectDescription}
                  </p>
                </div>
              </div>

              {/* Unlock Feat Progress + Equip Action */}
              <div className="space-y-2.5 pt-1">
                <div>
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="text-zinc-400 font-medium">
                      {stigma.unlockRequirementLabel}
                    </span>
                    <span className="font-mono font-bold text-zinc-200 tabular-nums">
                      {progressCount}/{stigma.featTarget}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-zinc-900 overflow-hidden border border-white/10">
                    <div
                      className={`h-full transition-[width] duration-300 ${
                        isUnlocked
                          ? 'bg-emerald-400'
                          : 'bg-gradient-to-r from-cyan-500 to-sky-300'
                      }`}
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>

                {isUnlocked ? (
                  <button
                    type="button"
                    disabled={!isEquipped && !canEquipMore}
                    onClick={() => onToggleEquip(stigma.id)}
                    className={`w-full py-2.5 rounded-xl font-crest text-xs font-extrabold uppercase tracking-[0.16em] flex items-center justify-center gap-1.5 border transition-colors cursor-pointer ${
                      isEquipped
                        ? 'bg-cyan-400 text-slate-950 border-white hover:bg-cyan-300'
                        : canEquipMore
                          ? 'bg-zinc-900 text-white border-white/25 hover:bg-zinc-800'
                          : 'bg-zinc-950 text-zinc-500 border-white/10 cursor-not-allowed'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    {isEquipped
                      ? 'Equipped (Tap to Remove)'
                      : canEquipMore
                        ? 'Equip Stigma'
                        : 'Slots Full (2/2)'}
                  </button>
                ) : (
                  <div className="w-full py-2 rounded-xl bg-zinc-950 border border-white/10 text-zinc-500 font-crest text-xs font-bold uppercase tracking-[0.14em] flex items-center justify-center gap-1.5">
                    <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                    Seal Locked
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  if (embedded) {
    return innerContent;
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[115] bg-black/92 flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="stigma-sanctuary-title"
    >
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12, scale: 0.97 }}
        className="w-full max-w-3xl max-h-[92vh] flex flex-col"
      >
        {innerContent}
      </motion.div>
    </motion.div>
  );
};
