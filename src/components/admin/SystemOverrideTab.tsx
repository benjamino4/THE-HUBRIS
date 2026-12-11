import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Coins,
  Cpu,
  EyeOff,
  RotateCcw,
  ShieldAlert,
  Sliders,
} from 'lucide-react';
import { Character, HideStatsMode, SkillCardData, SystemOverrideConfig } from '../../types';
import { DEFAULT_SYSTEM_OVERRIDE, mergeSystemOverride } from '../../utils/battleEngine';
import { CharacterCard } from '../CharacterCard';
import { SkillCard } from '../SkillCard';

interface SystemOverrideTabProps {
  adminToken: string;
  currentOverride: SystemOverrideConfig;
  availableCardNames: string[];
  onApplyOverrides: (
    override: SystemOverrideConfig,
    adminToken: string
  ) => Promise<{ ok: boolean; message: string }>;
}

const PREVIEW_ENEMY_CHAR: Character = {
  id: 'override-preview-enemy',
  name: 'Riftblade Chimera',
  level: 7,
  primaryType: 'PWR',
  imageUrl: '',
  stats: { pwr: 16, shd: 14, gui: 13, wil: 24 },
  currentWil: 24,
  maxWil: 24,
  isMonster: true,
  monsterTier: 'Elite',
};

const PREVIEW_OPP_CARD: SkillCardData = {
  id: 'override-preview-card',
  name: 'Void Fang Slash',
  type: 'attack',
  effect: '+7 DMG & Bleed Strike',
  rarity: 'Mythic',
  cost: 2,
  bonusDamage: 7,
};

export const SystemOverrideTab: React.FC<SystemOverrideTabProps> = ({
  adminToken,
  currentOverride,
  availableCardNames,
  onApplyOverrides,
}) => {
  const [draft, setDraft] = useState<SystemOverrideConfig>(() =>
    mergeSystemOverride(currentOverride)
  );
  const [isApplying, setIsApplying] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string; glitch?: boolean } | null>(
    null
  );

  useEffect(() => {
    setDraft(mergeSystemOverride(currentOverride));
  }, [currentOverride]);

  const update = <K extends keyof SystemOverrideConfig>(
    key: K,
    val: SystemOverrideConfig[K]
  ) => {
    setDraft((prev) => ({ ...prev, [key]: val }));
    if (notice) setNotice(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken.trim()) {
      setNotice({
        ok: false,
        text: 'Enter the Admin Bearer Token at the top before deploying overrides.',
      });
      return;
    }

    setIsApplying(true);
    try {
      const normalized = mergeSystemOverride(draft);
      const res = await onApplyOverrides(normalized, adminToken.trim());
      setNotice({
        ok: res.ok,
        text: res.ok
          ? '[SYSTEM OVERRIDE DEPLOYED] The Star Stream rules have been altered.'
          : res.message,
        glitch: res.ok,
      });
    } finally {
      setIsApplying(false);
    }
  };

  const critPercent = Math.round((draft.critMultiplier || 1.5) * 100);
  const hideEnemyPreview =
    draft.hideStatsMode === 'Enemy Only' || draft.hideStatsMode === 'All';

  return (
    <form
      onSubmit={handleSubmit}
      className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
    >
      {/* LEFT COLUMN: OVERRIDE CONTROLS */}
      <div className="lg:col-span-7 space-y-5">
        {/* 1. RNG & COMBAT MANIPULATION */}
        <section className="rounded-2xl bg-[#0e121c]/95 border border-rose-500/25 p-5 space-y-4 shadow-xl">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
            <div>
              <h2 className="text-sm font-black uppercase tracking-wider text-white flex items-center gap-2">
                <Sliders className="w-4 h-4 text-rose-400" aria-hidden="true" />
                1. RNG &amp; Combat Manipulation
              </h2>
              <p className="text-xs text-white/55 mt-0.5">
                Rig hit rates, critical damage scaling, dodge probability, and guaranteed draws.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between text-xs font-bold mb-1">
                <label htmlFor="ovr-hit-rate" className="text-white/85">
                  Player Hit Rate
                </label>
                <span className="font-mono text-cyan-300 tabular-nums">{draft.playerHitRate}%</span>
              </div>
              <input
                id="ovr-hit-rate"
                type="range"
                min={0}
                max={100}
                value={draft.playerHitRate}
                onChange={(e) => update('playerHitRate', Number(e.target.value))}
                className="w-full accent-rose-500 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-bold mb-1">
                <label htmlFor="ovr-crit-chance" className="text-white/85">
                  Critical Hit Chance
                </label>
                <span className="font-mono text-amber-300 tabular-nums">
                  {draft.critChancePct === null ? 'Stat Default' : `${draft.critChancePct}%`}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  id="ovr-crit-chance"
                  type="range"
                  min={0}
                  max={100}
                  value={draft.critChancePct ?? 15}
                  onChange={(e) => update('critChancePct', Number(e.target.value))}
                  className="flex-1 accent-amber-400 cursor-pointer"
                />
                {draft.critChancePct !== null && (
                  <button
                    type="button"
                    onClick={() => update('critChancePct', null)}
                    className="px-2 py-1 rounded-md bg-white/10 text-[10px] font-bold text-white/80 cursor-pointer"
                  >
                    Auto
                  </button>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="ovr-crit-mult" className="block text-xs font-bold text-white/85 mb-1">
                Crit Multiplier (1x – 10x)
              </label>
              <input
                id="ovr-crit-mult"
                type="number"
                step="0.5"
                min={1}
                max={10}
                value={draft.critMultiplier}
                onChange={(e) =>
                  update('critMultiplier', Math.max(1, Math.min(10, Number(e.target.value) || 1.5)))
                }
                className="w-full rounded-xl bg-black/55 border border-white/15 focus:border-amber-400 px-3.5 py-2 text-sm font-bold text-amber-300 tabular-nums focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-bold mb-1">
                <label htmlFor="ovr-dodge-chance" className="text-white/85">
                  Player Dodge Chance
                </label>
                <span className="font-mono text-cyan-300 tabular-nums">
                  {draft.dodgeChancePct === null ? 'Stat Default' : `${draft.dodgeChancePct}%`}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  id="ovr-dodge-chance"
                  type="range"
                  min={0}
                  max={100}
                  value={draft.dodgeChancePct ?? 10}
                  onChange={(e) => update('dodgeChancePct', Number(e.target.value))}
                  className="flex-1 accent-cyan-400 cursor-pointer"
                />
                {draft.dodgeChancePct !== null && (
                  <button
                    type="button"
                    onClick={() => update('dodgeChancePct', null)}
                    className="px-2 py-1 rounded-md bg-white/10 text-[10px] font-bold text-white/80 cursor-pointer"
                  >
                    Auto
                  </button>
                )}
              </div>
            </div>

            <div className="sm:col-span-2 rounded-xl bg-black/50 border border-white/10 p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-wider text-rose-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.riggedRngEnabled}
                    onChange={(e) => update('riggedRngEnabled', e.target.checked)}
                    className="w-4 h-4 accent-rose-500 cursor-pointer"
                  />
                  Forced RNG (Rigged Draws &amp; Outcomes)
                </label>

                <label className="inline-flex items-center gap-2 text-xs font-bold text-amber-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.forcedNextCrit}
                    onChange={(e) => update('forcedNextCrit', e.target.checked)}
                    className="w-4 h-4 accent-amber-400 cursor-pointer"
                  />
                  Force Player Crits (100%)
                </label>
              </div>

              {draft.riggedRngEnabled && (
                <div>
                  <label htmlFor="ovr-forced-card" className="block text-[11px] font-bold text-white/75 mb-1">
                    Force Next Card Draw
                  </label>
                  <select
                    id="ovr-forced-card"
                    value={draft.forcedNextCardName ?? ''}
                    onChange={(e) => update('forcedNextCardName', e.target.value || null)}
                    className="w-full rounded-xl bg-black/75 border border-rose-400/40 px-3 py-2 text-xs font-bold text-white focus:outline-none cursor-pointer"
                  >
                    <option value="">-- Natural RNG Draw --</option>
                    {availableCardNames.map((cardName) => (
                      <option key={cardName} value={cardName}>
                        {cardName}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 2. INFORMATION ASYMMETRY (MIND GAMES) */}
        <section className="rounded-2xl bg-[#0e121c]/95 border border-white/10 p-5 space-y-4 shadow-xl">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
            <div>
              <h2 className="text-sm font-black uppercase tracking-wider text-white flex items-center gap-2">
                <EyeOff className="w-4 h-4 text-cyan-400" aria-hidden="true" />
                2. Information Asymmetry (Mind Games)
              </h2>
              <p className="text-xs text-white/55 mt-0.5">
                Obscure stats as ???, hide enemy skill effects, or broadcast illusory WILL/PWR.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="ovr-hide-stats" className="block text-xs font-bold text-white/85 mb-1">
                Hide Stats Mode
              </label>
              <select
                id="ovr-hide-stats"
                value={draft.hideStatsMode}
                onChange={(e) => update('hideStatsMode', e.target.value as HideStatsMode)}
                className="w-full rounded-xl bg-black/75 border border-white/15 focus:border-cyan-400 px-3.5 py-2.5 text-sm font-bold text-white focus:outline-none cursor-pointer"
              >
                <option value="None">None (Visible)</option>
                <option value="All">All (Hide Both Combatants)</option>
                <option value="Enemy Only">Enemy Only (Show ???)</option>
                <option value="Player Only">Player Only (Blind Self)</option>
              </select>
            </div>

            <div className="flex items-end">
              <label
                className={`w-full flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 cursor-pointer transition-colors ${
                  draft.hideCardText
                    ? 'bg-cyan-500/15 border-cyan-400/60 text-cyan-100'
                    : 'bg-black/55 border-white/15 text-white/75'
                }`}
              >
                <input
                  type="checkbox"
                  checked={draft.hideCardText}
                  onChange={(e) => update('hideCardText', e.target.checked)}
                  className="w-4 h-4 accent-cyan-400 cursor-pointer"
                />
                <span className="text-xs font-bold">Hide Opponent Card Text (&quot;Unknown Effect&quot;)</span>
              </label>
            </div>

            <div>
              <label htmlFor="ovr-fake-hp" className="block text-xs font-bold text-white/80 mb-1">
                Fake Enemy HP (Illusion)
              </label>
              <input
                id="ovr-fake-hp"
                type="number"
                placeholder="Leave blank for real"
                value={draft.fakeEnemyHp ?? ''}
                onChange={(e) =>
                  update('fakeEnemyHp', e.target.value === '' ? null : Number(e.target.value))
                }
                className="w-full rounded-xl bg-black/55 border border-white/15 px-3 py-2 text-xs font-bold text-white tabular-nums focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="ovr-fake-str" className="block text-xs font-bold text-white/80 mb-1">
                Fake Enemy PWR (Illusion)
              </label>
              <input
                id="ovr-fake-str"
                type="number"
                placeholder="Leave blank for real"
                value={draft.fakeEnemyPwr ?? ''}
                onChange={(e) =>
                  update('fakeEnemyPwr', e.target.value === '' ? null : Number(e.target.value))
                }
                className="w-full rounded-xl bg-black/55 border border-white/15 px-3 py-2 text-xs font-bold text-white tabular-nums focus:outline-none"
              />
            </div>
          </div>
        </section>

        {/* 3. ECONOMY & PROGRESSION + 4. MONSTER AI */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <section className="rounded-2xl bg-[#0e121c]/95 border border-white/10 p-5 space-y-3.5 shadow-xl">
            <h2 className="text-sm font-black uppercase tracking-wider text-white flex items-center gap-2 pb-2 border-b border-white/10">
              <Coins className="w-4 h-4 text-amber-400" aria-hidden="true" />
              3. Economy Overrides
            </h2>
            <div>
              <div className="flex justify-between text-xs font-bold mb-1">
                <label htmlFor="ovr-coin-mult">Coin Multiplier</label>
                <span className="font-mono text-amber-300 tabular-nums">{draft.coinMultiplier}x</span>
              </div>
              <input
                id="ovr-coin-mult"
                type="range"
                min={0}
                max={10}
                step={0.5}
                value={draft.coinMultiplier}
                onChange={(e) => update('coinMultiplier', Number(e.target.value))}
                className="w-full accent-amber-400 cursor-pointer"
              />
            </div>
            <div>
              <div className="flex justify-between text-xs font-bold mb-1">
                <label htmlFor="ovr-xp-mult">XP Multiplier</label>
                <span className="font-mono text-cyan-300 tabular-nums">{draft.xpMultiplier}x</span>
              </div>
              <input
                id="ovr-xp-mult"
                type="range"
                min={0}
                max={10}
                step={0.5}
                value={draft.xpMultiplier}
                onChange={(e) => update('xpMultiplier', Number(e.target.value))}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>
            <div>
              <label htmlFor="ovr-tax-rate" className="block text-xs font-bold text-white/80 mb-1">
                Tax Rate Override (%)
              </label>
              <input
                id="ovr-tax-rate"
                type="number"
                min={0}
                max={100}
                value={draft.taxRatePct}
                onChange={(e) =>
                  update('taxRatePct', Math.max(0, Math.min(100, Number(e.target.value) || 0)))
                }
                className="w-full rounded-xl bg-black/55 border border-white/15 px-3 py-2 text-sm font-bold text-white tabular-nums focus:outline-none"
              />
            </div>
          </section>

          <section className="rounded-2xl bg-[#0e121c]/95 border border-white/10 p-5 space-y-3.5 shadow-xl">
            <h2 className="text-sm font-black uppercase tracking-wider text-white flex items-center gap-2 pb-2 border-b border-white/10">
              <Cpu className="w-4 h-4 text-rose-400" aria-hidden="true" />
              4. Monster AI Overrides
            </h2>
            <div>
              <div className="flex justify-between text-xs font-bold mb-1">
                <label htmlFor="ovr-aggression">Aggression Level</label>
                <span className="font-mono text-rose-300 tabular-nums">
                  {draft.monsterAggressionLevel}/10
                </span>
              </div>
              <input
                id="ovr-aggression"
                type="range"
                min={0}
                max={10}
                value={draft.monsterAggressionLevel}
                onChange={(e) => update('monsterAggressionLevel', Number(e.target.value))}
                className="w-full accent-rose-500 cursor-pointer"
              />
              <p className="text-[10px] text-white/50 mt-0.5">
                0 = Always Guard · 5 = Normal · 10 = Always Attack
              </p>
            </div>
            <div>
              <div className="flex justify-between text-xs font-bold mb-1">
                <label htmlFor="ovr-skill-rate">Skill Usage Rate</label>
                <span className="font-mono text-amber-300 tabular-nums">
                  {draft.monsterSkillUsageRate}%
                </span>
              </div>
              <input
                id="ovr-skill-rate"
                type="range"
                min={0}
                max={100}
                value={draft.monsterSkillUsageRate}
                onChange={(e) => update('monsterSkillUsageRate', Number(e.target.value))}
                className="w-full accent-amber-400 cursor-pointer"
              />
            </div>
          </section>
        </div>
      </div>

      {/* RIGHT COLUMN: LIVE IMPACT PREVIEW + DEPLOY */}
      <div className="lg:col-span-5 lg:sticky lg:top-6 space-y-5">
        <section className="rounded-2xl bg-[#0e121c]/95 border border-rose-500/35 p-5 shadow-2xl space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
            <div>
              <h2 className="text-sm font-black uppercase tracking-wider text-white flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-rose-400" aria-hidden="true" />
                Live Arena Rule Preview
              </h2>
              <p className="text-xs text-white/55 mt-0.5">
                Real-time rendering of how contenders perceive enemies &amp; cards.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDraft({ ...DEFAULT_SYSTEM_OVERRIDE })}
              className="px-2.5 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-[11px] font-bold text-white/80 inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              Reset
            </button>
          </div>

          {draft.critMultiplier >= 3 && (
            <div
              role="alert"
              className="rounded-xl bg-rose-950/70 border border-rose-400/70 px-3.5 py-2.5 text-xs font-black text-amber-200 flex items-center gap-2 shadow-[0_0_24px_rgba(244,63,94,0.45)]"
            >
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" aria-hidden="true" />
              <span>WARNING: Crits will deal {critPercent}% damage.</span>
            </div>
          )}

          {draft.playerHitRate === 0 && (
            <div
              role="alert"
              className="rounded-xl bg-amber-950/60 border border-amber-400/60 px-3.5 py-2 text-xs font-bold text-amber-200 flex items-center gap-2"
            >
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>WARNING: 0% Hit Rate forces all player strikes to MISS.</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center bg-black/45 rounded-2xl border border-white/10 p-3">
            <div className="mx-auto w-[170px]">
              <CharacterCard
                character={PREVIEW_ENEMY_CHAR}
                stats={PREVIEW_ENEMY_CHAR.stats}
                overrideHideStats={hideEnemyPreview}
                overrideFakeStats={
                  draft.fakeEnemyPwr !== null
                    ? { pwr: draft.fakeEnemyPwr }
                    : undefined
                }
              />
            </div>
            <div className="mx-auto scale-[0.95] origin-center">
              <SkillCard
                skill={PREVIEW_OPP_CARD}
                interactiveMode="showcase"
                hideEffectText={draft.hideCardText}
              />
            </div>
          </div>

          {notice && (
            <div
              role="status"
              className={`rounded-xl border px-3.5 py-2.5 text-xs font-black tracking-wide flex items-center gap-2 ${
                notice.glitch ? 'animate-system-glitch ' : ''
              }${
                notice.ok
                  ? 'bg-rose-950/60 border-rose-400/70 text-amber-200 shadow-[0_0_24px_rgba(244,63,94,0.45)]'
                  : 'bg-rose-950/50 border-rose-400/50 text-rose-200'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{notice.text}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isApplying}
            style={{
              boxShadow: '0 0 32px rgba(225, 29, 72, 0.5), inset 0 1px 0 rgba(255,255,255,0.4)',
            }}
            className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-rose-600 via-red-500 to-rose-700 hover:brightness-110 active:scale-[0.99] text-white font-black text-base uppercase tracking-[0.18em] inline-flex items-center justify-center gap-2.5 transition-all cursor-pointer disabled:opacity-50"
          >
            <ShieldAlert className="w-5 h-5 shrink-0" aria-hidden="true" />
            {isApplying ? 'REWRITING STAR STREAM...' : 'APPLY OVERRIDES'}
          </button>
        </section>
      </div>
    </form>
  );
};
