import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Flame,
  Plus,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  Character,
  MonsterAiBehavior,
  MonsterDefinition,
  SkillCardData,
} from '../../types';
import { SCRIPT_CHEAT_SHEET, validateCardScript } from '../../utils/scriptEngine';
import { CharacterCard } from '../CharacterCard';
import { SkillCard } from '../SkillCard';

interface MonsterForgeTabProps {
  adminToken: string;
  customMonsters: MonsterDefinition[];
  onCreateMonster: (
    payload: Record<string, unknown>,
    adminToken: string
  ) => Promise<{ ok: boolean; message: string }>;
  onDeleteMonster: (
    monsterId: string,
    adminToken: string
  ) => Promise<{ ok: boolean; message: string }>;
}

const PRESET_MONSTER_ARTWORKS = [
  {
    id: 'chimera',
    label: 'Rift Chimera',
    url: '',
    accentClass: 'from-violet-700 via-purple-950 to-black',
  },
  {
    id: 'lich',
    label: 'Sovereign Lich',
    url: '',
    accentClass: 'from-amber-600 via-slate-900 to-black',
  },
  {
    id: 'bogmaw',
    label: 'Bogmaw Stalker',
    url: '',
    accentClass: 'from-emerald-700 via-slate-950 to-black',
  },
  {
    id: 'kraken',
    label: 'Tide Kraken',
    url: '',
    accentClass: 'from-sky-600 via-indigo-950 to-black',
  },
];

export const MonsterForgeTab: React.FC<MonsterForgeTabProps> = ({
  adminToken,
  customMonsters,
  onCreateMonster,
  onDeleteMonster,
}) => {
  const [name, setName] = useState('Abyssal Tyrant');
  const [tier, setTier] = useState<'Normal' | 'Elite' | 'Boss'>('Boss');
  const [aiBehavior, setAiBehavior] = useState<MonsterAiBehavior>('Aggressive');
  const [imageUrl, setImageUrl] = useState('');
  const [maxWil, setMaxWil] = useState(32);
  const [pwr, setPwr] = useState(18);
  const [shd, setShd] = useState(14);
  const [gui, setGui] = useState(15);
  const [hideStats, setHideStats] = useState(false);

  // Monster Skill Creator State
  const [skillName, setSkillName] = useState('Cataclysmic Roar');
  const [skillCooldown, setSkillCooldown] = useState(2);
  const [skillScript, setSkillScript] = useState('DAMAGE(TARGET, 7);\nBURN(ENEMY, 2);');
  const [monsterSkills, setMonsterSkills] = useState<SkillCardData[]>([
    {
      id: 'preview-mon-sk-1',
      name: 'Void Maw Crush',
      category: 'Monster',
      type: 'attack',
      effect: 'DAMAGE(TARGET, 6) · STUN(ENEMY)',
      rarity: 'Mythic',
      cooldown: 2,
      scriptLogic: 'DAMAGE(TARGET, 6);\nSTUN(ENEMY);',
      bonusDamage: 6,
      imageUrl: PRESET_MONSTER_ARTWORKS[2].url,
    },
  ]);

  const [isUnleashing, setIsUnleashing] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string; glitch?: boolean } | null>(
    null
  );

  const skillScriptValidation = useMemo(
    () => validateCardScript(skillScript),
    [skillScript]
  );

  const previewCharacter: Character = useMemo(
    () => ({
      id: 'preview-monster',
      name: name.trim() || 'Unnamed Anomaly',
      level: tier === 'Boss' ? 12 : tier === 'Elite' ? 7 : 3,
      primaryType: 'PWR',
      imageUrl: imageUrl || PRESET_MONSTER_ARTWORKS[0].url,
      stats: {
        pwr,
        shd,
        gui,
        wil: maxWil,
      },
      currentWil: maxWil,
      maxWil,
      isMonster: true,
      monsterTier: tier,
      hideStats,
    }),
    [name, tier, imageUrl, maxWil, pwr, shd, gui, hideStats]
  );

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    setImageUrl(objectUrl);
    setNotice(null);
  };

  const handleAddSkillToMonster = () => {
    const cleanName = skillName.trim();
    if (cleanName.length < 2) {
      setNotice({ ok: false, text: 'Enter a Monster Skill Name (min 2 characters).' });
      return;
    }
    if (!skillScriptValidation.valid) {
      setNotice({
        ok: false,
        text: `Fix script syntax first: ${skillScriptValidation.errors[0]}`,
      });
      return;
    }

    const newSkill: SkillCardData = {
      id: `mon-sk-draft-${Date.now()}-${monsterSkills.length}`,
      name: cleanName,
      category: 'Monster',
      type: 'attack',
      effect:
        skillScriptValidation.previewSummary ||
        skillScript.split(/[;\n]/)[0]?.trim() ||
        '+6 Monster DMG',
      rarity: tier === 'Boss' ? 'God-Tier' : 'Mythic',
      cooldown: Math.max(0, Math.min(10, Number(skillCooldown) || 0)),
      scriptLogic: skillScript.trim() || undefined,
      bonusDamage: 6,
      imageUrl: imageUrl || PRESET_MONSTER_ARTWORKS[0].url,
    };

    setMonsterSkills((prev) => [...prev, newSkill].slice(0, 6));
    setSkillName('');
    setNotice({ ok: true, text: `Added skill "${newSkill.name}" to monster loadout.` });
  };

  const handleUnleashMonster = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken.trim()) {
      setNotice({
        ok: false,
        text: 'Enter the Admin Bearer Token at the top before unleashing a monster.',
      });
      return;
    }
    if (name.trim().length < 2) {
      setNotice({ ok: false, text: 'Monster Name must be at least 2 characters.' });
      return;
    }

    setIsUnleashing(true);
    setNotice(null);
    try {
      const res = await onCreateMonster(
        {
          name: name.trim(),
          tier,
          aiBehavior,
          imageUrl,
          maxWil,
          pwr,
          shd,
          gui,
          hideStats,
          exclusiveSkills: monsterSkills,
        },
        adminToken.trim()
      );
      setNotice({
        ok: res.ok,
        text: res.ok ? 'MONSTER ADDED TO THE STAR STREAM' : res.message,
        glitch: res.ok,
      });
    } finally {
      setIsUnleashing(false);
    }
  };

  return (
    <form
      onSubmit={handleUnleashMonster}
      className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
    >
      {/* LEFT COLUMN: MONSTER CREATOR + SKILL CREATOR */}
      <div className="lg:col-span-7 space-y-5">
        <section className="rounded-2xl bg-[#0e121c]/95 border border-rose-500/25 p-5 space-y-4 shadow-xl">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
            <div>
              <h2 className="text-sm font-black uppercase tracking-wider text-white flex items-center gap-2">
                <Skull className="w-4 h-4 text-rose-400" aria-hidden="true" />
                1. Monster Character Creator
              </h2>
              <p className="text-xs text-white/55 mt-0.5">
                Configure PvM threat tier, GIF/image visual, base combat stats, and AI behavior.
              </p>
            </div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-rose-300">
              {tier} Tier
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label htmlFor="monster-forge-name" className="block text-xs font-bold text-white/80 mb-1.5">
                Monster Name
              </label>
              <input
                id="monster-forge-name"
                type="text"
                maxLength={48}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Abyssal Tyrant"
                className="w-full rounded-xl bg-black/55 border border-white/15 focus:border-rose-400 px-3.5 py-2.5 text-sm font-semibold text-white placeholder:text-white/30 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="monster-forge-tier" className="block text-xs font-bold text-white/80 mb-1.5">
                Tier
              </label>
              <select
                id="monster-forge-tier"
                value={tier}
                onChange={(e) => setTier(e.target.value as 'Normal' | 'Elite' | 'Boss')}
                className="w-full rounded-xl bg-black/75 border border-white/15 focus:border-rose-400 px-3.5 py-2.5 text-sm font-bold text-white focus:outline-none cursor-pointer"
              >
                <option value="Normal">Normal (Standard Threat)</option>
                <option value="Elite">Elite (High Bounty)</option>
                <option value="Boss">Boss (Constellation Calamity)</option>
              </select>
            </div>

            <div>
              <label htmlFor="monster-forge-ai" className="block text-xs font-bold text-white/80 mb-1.5">
                AI Behavior
              </label>
              <select
                id="monster-forge-ai"
                value={aiBehavior}
                onChange={(e) => setAiBehavior(e.target.value as MonsterAiBehavior)}
                className="w-full rounded-xl bg-black/75 border border-white/15 focus:border-rose-400 px-3.5 py-2.5 text-sm font-bold text-white focus:outline-none cursor-pointer"
              >
                <option value="Aggressive">Aggressive (85% Attack Pressure)</option>
                <option value="Defensive">Defensive (Heavy Guard + Sustain)</option>
                <option value="Tactical">Tactical (Adapts to Player HP)</option>
              </select>
            </div>

            {/* Asset Upload (Image / GIF) */}
            <div className="sm:col-span-2 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="monster-forge-upload" className="text-xs font-bold text-white/80">
                  Asset Upload (Image or Animated GIF)
                </label>
                <label
                  htmlFor="monster-forge-upload"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/50 text-[11px] font-bold text-rose-100 cursor-pointer transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  Upload File / GIF
                </label>
                <input
                  id="monster-forge-upload"
                  type="file"
                  accept="image/*, image/gif"
                  onChange={handleFileUpload}
                  className="sr-only"
                />
              </div>

              <input
                type="text"
                aria-label="Monster Image URL"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="Paste URL or upload file above..."
                className="w-full rounded-xl bg-black/55 border border-white/15 focus:border-rose-400 px-3.5 py-2 text-xs font-mono text-white placeholder:text-white/30 focus:outline-none"
              />

              <div className="grid grid-cols-4 gap-2 pt-1">
                {PRESET_MONSTER_ARTWORKS.map((art) => (
                  <button
                    key={art.id}
                    type="button"
                    onClick={() => setImageUrl(art.url)}
                    className={`rounded-lg overflow-hidden border text-left cursor-pointer transition-all ${
                      imageUrl === art.url && art.id === 'bogmaw'
                        ? 'border-rose-400 ring-1 ring-rose-400/60'
                        : 'border-white/15 hover:border-white/35'
                    }`}
                  >
                    <div
                      className={`aspect-[4/3] bg-gradient-to-br ${art.accentClass} flex items-center justify-center`}
                    >
                      <Skull className="w-5 h-5 text-white/80" aria-hidden="true" />
                    </div>
                    <span className="block px-1.5 py-1 text-[10px] font-semibold text-white/75 truncate bg-black/75">
                      {art.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Stats Row */}
            <div>
              <label htmlFor="monster-stat-hp" className="block text-xs font-bold text-emerald-300 mb-1">
                Max WILL (WIL)
              </label>
              <input
                id="monster-stat-hp"
                type="number"
                min={8}
                max={999}
                value={maxWil}
                onChange={(e) => setMaxWil(Math.max(8, Number(e.target.value) || 8))}
                className="w-full rounded-xl bg-black/55 border border-white/15 focus:border-emerald-400 px-3 py-2 text-sm font-bold text-white tabular-nums focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="monster-stat-str" className="block text-xs font-bold text-rose-300 mb-1">
                PWR (Attack Power)
              </label>
              <input
                id="monster-stat-str"
                type="number"
                min={1}
                max={200}
                value={pwr}
                onChange={(e) => setPwr(Math.max(1, Number(e.target.value) || 1))}
                className="w-full rounded-xl bg-black/55 border border-white/15 focus:border-rose-400 px-3 py-2 text-sm font-bold text-white tabular-nums focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="monster-stat-agi" className="block text-xs font-bold text-cyan-300 mb-1">
                SHD (Shield Guard)
              </label>
              <input
                id="monster-stat-agi"
                type="number"
                min={1}
                max={200}
                value={shd}
                onChange={(e) => setShd(Math.max(1, Number(e.target.value) || 1))}
                className="w-full rounded-xl bg-black/55 border border-white/15 focus:border-cyan-400 px-3 py-2 text-sm font-bold text-white tabular-nums focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="monster-stat-wis" className="block text-xs font-bold text-violet-300 mb-1">
                GUI (Guile &amp; Traps)
              </label>
              <input
                id="monster-stat-wis"
                type="number"
                min={1}
                max={200}
                value={gui}
                onChange={(e) => setGui(Math.max(1, Number(e.target.value) || 1))}
                className="w-full rounded-xl bg-black/55 border border-white/15 focus:border-violet-400 px-3 py-2 text-sm font-bold text-white tabular-nums focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="inline-flex items-center gap-2 text-xs font-bold text-white/80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hideStats}
                  onChange={(e) => setHideStats(e.target.checked)}
                  className="w-4 h-4 accent-rose-500 cursor-pointer"
                />
                Enshroud Monster Stats as ??? in Arena (Mystery Omen)
              </label>
            </div>
          </div>
        </section>

        {/* MONSTER SKILL CREATOR */}
        <section className="rounded-2xl bg-[#0e121c]/95 border border-white/10 p-5 space-y-4 shadow-xl">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
            <div>
              <h2 className="text-sm font-black uppercase tracking-wider text-white flex items-center gap-2">
                <Swords className="w-4 h-4 text-amber-400" aria-hidden="true" />
                2. Monster Skill Creator
              </h2>
              <p className="text-xs text-white/55 mt-0.5">
                Author signature combat skills with cooldowns and Star Stream script commands.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label htmlFor="monster-skill-name" className="block text-xs font-bold text-white/80 mb-1">
                Skill Name
              </label>
              <input
                id="monster-skill-name"
                type="text"
                maxLength={42}
                value={skillName}
                onChange={(e) => setSkillName(e.target.value)}
                placeholder="e.g. Abyssal Nova"
                className="w-full rounded-xl bg-black/55 border border-white/15 focus:border-amber-400 px-3 py-2 text-sm font-semibold text-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="monster-skill-cd" className="block text-xs font-bold text-white/80 mb-1">
                Cooldown (Turns)
              </label>
              <input
                id="monster-skill-cd"
                type="number"
                min={0}
                max={10}
                value={skillCooldown}
                onChange={(e) => setSkillCooldown(Math.max(0, Number(e.target.value) || 0))}
                className="w-full rounded-xl bg-black/55 border border-white/15 focus:border-amber-400 px-3 py-2 text-sm font-bold text-amber-200 tabular-nums focus:outline-none"
              />
            </div>

            <div className="sm:col-span-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="monster-skill-script" className="text-xs font-bold text-cyan-200">
                  Script Logic
                </label>
                <span className="text-[11px] font-mono text-white/50">
                  {skillScriptValidation.valid ? 'Syntax Valid' : 'Check Syntax'}
                </span>
              </div>
              <textarea
                id="monster-skill-script"
                rows={3}
                value={skillScript}
                onChange={(e) => setSkillScript(e.target.value)}
                className="w-full rounded-xl bg-black/75 border border-cyan-500/30 focus:border-cyan-400 px-3.5 py-2.5 text-xs font-mono text-cyan-100 focus:outline-none"
              />

              <div className="flex flex-wrap gap-1.5">
                {SCRIPT_CHEAT_SHEET.slice(0, 8).map((item) => (
                  <button
                    key={item.syntax}
                    type="button"
                    onClick={() =>
                      setSkillScript((prev) => (prev.trim() ? `${prev.trim()}\n${item.snippet}` : item.snippet))
                    }
                    title={item.description}
                    className="px-2 py-1 rounded-md bg-white/[0.05] hover:bg-cyan-500/20 border border-white/15 hover:border-cyan-400/50 text-[10px] font-mono text-cyan-200 cursor-pointer transition-colors"
                  >
                    + {item.syntax}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleAddSkillToMonster}
            className="w-full py-2.5 px-4 rounded-xl bg-amber-400/20 hover:bg-amber-400/30 border border-amber-400/50 text-xs font-black uppercase tracking-wider text-amber-100 inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Add Skill to Monster
          </button>

          {monsterSkills.length > 0 && (
            <div className="space-y-2 pt-1">
              {monsterSkills.map((sk) => (
                <div
                  key={sk.id}
                  className="rounded-xl bg-black/50 border border-white/10 px-3 py-2 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">
                      {sk.name}{' '}
                      <span className="text-amber-300 font-mono text-[11px]">
                        · CD {sk.cooldown ?? 0}t
                      </span>
                    </p>
                    <p className="text-[11px] font-mono text-cyan-200/80 truncate">
                      {sk.scriptLogic || sk.effect}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setMonsterSkills((prev) => prev.filter((item) => item.id !== sk.id))
                    }
                    aria-label={`Remove monster skill ${sk.name}`}
                    className="p-1.5 rounded-lg bg-white/[0.05] hover:bg-rose-500/25 text-white/60 hover:text-rose-200 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* RIGHT COLUMN: REAL-TIME MONSTER PREVIEW + UNLEASH */}
      <div className="lg:col-span-5 lg:sticky lg:top-6 space-y-5">
        <section className="rounded-2xl bg-[#0e121c]/95 border border-rose-500/30 p-5 shadow-2xl space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
            <div>
              <h2 className="text-sm font-black uppercase tracking-wider text-white">
                Real-Time Monster Preview
              </h2>
              <p className="text-xs text-white/55 mt-0.5">
                Inspect card presence and bound skills before unleashing into PvM.
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-rose-500/15 border border-rose-400/40 text-[11px] font-black text-rose-200">
              {aiBehavior} AI
            </span>
          </div>

          <div className="flex justify-center py-2">
            <div className="w-[220px]">
              <CharacterCard
                character={previewCharacter}
                stats={previewCharacter.stats}
                overrideHideStats={hideStats}
              />
            </div>
          </div>

          {monsterSkills.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-white/10">
              <p className="text-[11px] font-black uppercase tracking-wider text-white/65 flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                Equipped Monster Skills ({monsterSkills.length})
              </p>
              <div className="flex flex-wrap gap-3 justify-center py-2 bg-black/45 rounded-xl border border-white/10 px-2">
                {monsterSkills.slice(0, 3).map((sk) => (
                  <div key={sk.id} className="scale-[0.9] origin-center">
                    <SkillCard skill={sk} interactiveMode="showcase" />
                  </div>
                ))}
              </div>
            </div>
          )}

          {notice && (
            <div
              role="status"
              className={`rounded-xl border px-3.5 py-2.5 text-xs font-black tracking-wide flex items-center gap-2 ${
                notice.glitch ? 'animate-system-glitch ' : ''
              }${
                notice.ok
                  ? 'bg-rose-950/60 border-rose-400/60 text-amber-200 shadow-[0_0_20px_rgba(244,63,94,0.35)]'
                  : 'bg-rose-950/50 border-rose-400/50 text-rose-200'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{notice.text}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isUnleashing}
            style={{
              boxShadow: '0 0 32px rgba(225, 29, 72, 0.5), inset 0 1px 0 rgba(255,255,255,0.4)',
            }}
            className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-rose-600 via-red-500 to-amber-500 hover:brightness-110 active:scale-[0.99] text-white font-black text-base uppercase tracking-[0.18em] inline-flex items-center justify-center gap-2.5 transition-all cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="w-5 h-5 shrink-0" aria-hidden="true" />
            {isUnleashing ? 'SUMMONING INTO STAR STREAM...' : 'UNLEASH MONSTER'}
          </button>
        </section>

        {customMonsters.length > 0 && (
          <section className="rounded-2xl bg-[#0e121c]/90 border border-white/10 p-4 space-y-2.5">
            <h3 className="text-xs font-black uppercase tracking-wider text-white/85 flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-rose-400" aria-hidden="true" />
              Active Custom Monsters ({customMonsters.length})
            </h3>
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {customMonsters.map((m) => (
                <div
                  key={m.id}
                  className="rounded-xl bg-black/50 border border-white/10 px-3 py-2 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">
                      {m.character.name}{' '}
                      <span className="text-rose-300">· {m.tier}</span>
                    </p>
                    <p className="text-[11px] text-white/60 truncate">
                      WIL {m.character.maxWil} · PWR {m.character.stats.pwr} · {m.exclusiveSkills.length} Skills
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!adminToken.trim()) {
                        setNotice({
                          ok: false,
                          text: 'Enter the Admin Bearer Token above before removing a monster.',
                        });
                        return;
                      }
                      const res = await onDeleteMonster(m.id, adminToken.trim());
                      setNotice({ ok: res.ok, text: res.message });
                    }}
                    aria-label={`Remove monster ${m.character.name}`}
                    className="p-2 rounded-lg bg-white/[0.05] hover:bg-rose-500/20 border border-white/10 text-white/70 hover:text-rose-200 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </form>
  );
};
