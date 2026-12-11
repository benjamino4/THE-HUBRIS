import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Brain,
  CheckCircle2,
  ChevronDown,
  Code2,
  Coins,
  Flame,
  Heart,
  KeyRound,
  Layers,
  Shield,
  ShieldAlert,
  Skull,
  Sparkles,
  Swords,
  Trash2,
  Upload,
  Zap,
} from 'lucide-react';
import {
  AdminCustomSkillTemplate,
  ForgeCardType,
  GlobalSystemEvent,
  MonsterDefinition,
  PlayerTelemetryTurn,
  SkillCardLevel,
  SkillCardUpgradeTier,
  StudyConfig,
  SystemEventEffectType,
  SystemOverrideConfig,
} from '../types';
import {
  buildForgedCardDraft,
  CardForgeFormInput,
  computeForgedMarketPrice,
  DEFAULT_CARD_FORGE_ARTWORKS,
  DEFAULT_CARD_FORGE_INPUT,
  DEFAULT_LEVEL_REQUIREMENTS,
  formatEventRemaining,
  getActiveSystemEvents,
  GlobalSystemEventInput,
  SKILL_CARD_UPGRADE_TIERS,
  validateCardForgeInput,
} from '../utils/cardForge';
import { SCRIPT_CHEAT_SHEET, validateCardScript } from '../utils/scriptEngine';
import { DEFAULT_SYSTEM_OVERRIDE } from '../utils/battleEngine';
import { SkillCard } from './SkillCard';
import { MonsterForgeTab } from './admin/MonsterForgeTab';
import { SystemOverrideTab } from './admin/SystemOverrideTab';
import { StudyDashboardTab } from './admin/StudyDashboardTab';

export type AdminConsoleTab =
  | 'CARD_FORGE'
  | 'MONSTER_FORGE'
  | 'SYSTEM_OVERRIDE'
  | 'STUDY';

interface AdminPanelProps {
  customSkillCards: AdminCustomSkillTemplate[];
  customMonsters: MonsterDefinition[];
  systemEvents: GlobalSystemEvent[];
  systemOverride: SystemOverrideConfig;
  studySettings: StudyConfig;
  availableCardNames: string[];
  livePlayerId: string;
  livePlayerName: string;
  livePlayerHistory: PlayerTelemetryTurn[];
  serverTelemetryByPlayer?: Record<
    string,
    { playerId: string; playerName: string; recentActions: PlayerTelemetryTurn[] }
  >;
  onForgeCard: (
    input: CardForgeFormInput,
    adminToken: string
  ) => Promise<{ ok: boolean; message: string }>;
  onDeleteForgedCard: (
    cardId: string,
    adminToken: string
  ) => Promise<{ ok: boolean; message: string }>;
  onDeploySystemEvent: (
    input: GlobalSystemEventInput,
    adminToken: string
  ) => Promise<{ ok: boolean; message: string }>;
  onDeleteSystemEvent: (
    eventId: string,
    adminToken: string
  ) => Promise<{ ok: boolean; message: string }>;
  onCreateMonster: (
    payload: Record<string, unknown>,
    adminToken: string
  ) => Promise<{ ok: boolean; message: string }>;
  onDeleteMonster: (
    monsterId: string,
    adminToken: string
  ) => Promise<{ ok: boolean; message: string }>;
  onApplySystemOverride: (
    override: SystemOverrideConfig,
    adminToken: string
  ) => Promise<{ ok: boolean; message: string }>;
  onUpdateStudySettings: (
    settings: StudyConfig,
    adminToken: string
  ) => Promise<{ ok: boolean; message: string }>;
  onClose: () => void;
}

const FORGE_TYPES: { value: ForgeCardType; label: string; hint: string }[] = [
  { value: 'STRIKE', label: 'STRIKE', hint: 'Offensive combat strike' },
  { value: 'TRAP', label: 'TRAP', hint: 'Defensive ward & counter trap' },
  { value: 'INSTANT', label: 'INSTANT', hint: 'Rapid utility & draw surge' },
  { value: 'SUMMON', label: 'SUMMON', hint: 'Manifests allied construct' },
];

const RARITY_OPTIONS: {
  value: 'Common' | 'Rare' | 'Mythic' | 'God-Tier';
  label: string;
}[] = [
  { value: 'Common', label: 'Common' },
  { value: 'Rare', label: 'Rare' },
  { value: 'Mythic', label: 'Mythic' },
  { value: 'God-Tier', label: 'God-Tier (Prism Aura)' },
];

const SYSTEM_EVENT_PRESETS: {
  id: string;
  label: string;
  effectType: SystemEventEffectType;
  title: string;
  description: string;
  pvmCoinMultiplier?: number;
  wilPercentBonus?: number;
}[] = [
  {
    id: 'preset-pvm-2x',
    label: 'Double Coins from PvM',
    effectType: 'double_pvm_coins',
    title: 'Double Coins from PvM',
    description: 'All PvM monster hunts grant 2x Coin rewards for 24 hours.',
    pvmCoinMultiplier: 2,
    wilPercentBonus: 0,
  },
  {
    id: 'preset-vit-20',
    label: 'All Player WILL +20%',
    effectType: 'vit_boost_20',
    title: 'All Player WILL Increased by 20%',
    description:
      'Constellation blessing raises every contender’s WILL endurance by +20% for 24 hours.',
    pvmCoinMultiplier: 1,
    wilPercentBonus: 20,
  },
];

const CONSOLE_TABS: {
  id: AdminConsoleTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  activeClass: string;
}[] = [
  {
    id: 'CARD_FORGE',
    label: 'CARD FORGE',
    icon: Flame,
    activeClass:
      'bg-amber-400/20 border-amber-300/70 text-amber-100 shadow-[0_0_20px_rgba(251,191,36,0.28)]',
  },
  {
    id: 'MONSTER_FORGE',
    label: 'MONSTER FORGE',
    icon: Skull,
    activeClass:
      'bg-rose-500/20 border-rose-400/70 text-rose-100 shadow-[0_0_20px_rgba(244,63,94,0.28)]',
  },
  {
    id: 'SYSTEM_OVERRIDE',
    label: 'SYSTEM OVERRIDE',
    icon: ShieldAlert,
    activeClass:
      'bg-red-600/25 border-red-400/80 text-red-100 shadow-[0_0_20px_rgba(239,68,68,0.32)]',
  },
  {
    id: 'STUDY',
    label: 'STUDY',
    icon: Brain,
    activeClass:
      'bg-cyan-400/20 border-cyan-300/70 text-cyan-100 shadow-[0_0_20px_rgba(34,211,238,0.28)]',
  },
];

export const AdminPanel: React.FC<AdminPanelProps> = ({
  customSkillCards,
  customMonsters,
  systemEvents,
  systemOverride = DEFAULT_SYSTEM_OVERRIDE,
  studySettings = { applyAiPredictionsToEnemy: false },
  availableCardNames,
  livePlayerId,
  livePlayerName,
  livePlayerHistory,
  serverTelemetryByPlayer,
  onForgeCard,
  onDeleteForgedCard,
  onDeploySystemEvent,
  onDeleteSystemEvent,
  onCreateMonster,
  onDeleteMonster,
  onApplySystemOverride,
  onUpdateStudySettings,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<AdminConsoleTab>('CARD_FORGE');
  const [adminToken, setAdminToken] = useState('');

  // Tab 1: Card Forge State
  const [form, setForm] = useState<CardForgeFormInput>(DEFAULT_CARD_FORGE_INPUT);
  const [previewLevel, setPreviewLevel] = useState<SkillCardLevel>(1);
  const [isForging, setIsForging] = useState(false);
  const [uploadingGlitchText, setUploadingGlitchText] = useState<string | null>(null);
  const [forgeNotice, setForgeNotice] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  // Global System Events State
  const [eventEffectType, setEventEffectType] =
    useState<SystemEventEffectType>('double_pvm_coins');
  const [eventTitle, setEventTitle] = useState('Double Coins from PvM');
  const [eventDescription, setEventDescription] = useState(
    'All PvM monster hunts grant 2x Coin rewards for 24 hours.'
  );
  const [eventDurationHours, setEventDurationHours] = useState(24);
  const [isDeployingEvent, setIsDeployingEvent] = useState(false);
  const [eventNotice, setEventNotice] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const livePreviewCard = useMemo(
    () => ({ ...buildForgedCardDraft(form), level: previewLevel }),
    [form, previewLevel]
  );
  const estimatedPrice = useMemo(() => computeForgedMarketPrice(form), [form]);
  const activeEvents = useMemo(
    () => getActiveSystemEvents(systemEvents),
    [systemEvents]
  );
  const scriptValidation = useMemo(
    () => validateCardScript(form.scriptLogic),
    [form.scriptLogic]
  );

  const updateField = <K extends keyof CardForgeFormInput>(
    key: K,
    value: CardForgeFormInput[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (forgeNotice) setForgeNotice(null);
  };

  const updateLevelRequirement = (tier: SkillCardUpgradeTier, text: string) => {
    setForm((prev) => ({
      ...prev,
      ...(tier === 2 ? { level2Requirement: text } : {}),
      ...(tier === 3 ? { level3Requirement: text } : {}),
      levelRequirements: {
        ...DEFAULT_LEVEL_REQUIREMENTS,
        ...(prev.levelRequirements ?? {}),
        [tier]: text,
      },
    }));
    if (forgeNotice) setForgeNotice(null);
  };

  const handleCardAssetUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    updateField('imageUrl', objectUrl);
  };

  const appendScriptCommand = (snippet: string) => {
    const current = (form.scriptLogic || '').trim();
    updateField('scriptLogic', current ? `${current}\n${snippet}` : snippet);
  };

  const handleForgeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken.trim()) {
      setForgeNotice({
        ok: false,
        text: 'Enter the server-side Admin Bearer Token before forging.',
      });
      return;
    }

    const validation = validateCardForgeInput(form);
    if (!validation.ok) {
      setForgeNotice({ ok: false, text: validation.error });
      return;
    }

    if (!scriptValidation.valid) {
      setForgeNotice({
        ok: false,
        text: `Script Syntax Error: ${scriptValidation.errors[0]}`,
      });
      return;
    }

    setIsForging(true);
    setForgeNotice(null);
    setUploadingGlitchText('System Uploading...');
    try {
      const [res] = await Promise.all([
        onForgeCard(form, adminToken.trim()),
        new Promise((resolve) => setTimeout(resolve, 1500)),
      ]);
      setForgeNotice({ ok: res.ok, text: res.message });
    } finally {
      setUploadingGlitchText(null);
      setIsForging(false);
    }
  };

  const applyEventPreset = (preset: (typeof SYSTEM_EVENT_PRESETS)[number]) => {
    setEventEffectType(preset.effectType);
    setEventTitle(preset.title);
    setEventDescription(preset.description);
    setEventDurationHours(24);
    setEventNotice(null);
  };

  const handleDeployEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken.trim()) {
      setEventNotice({
        ok: false,
        text: 'Enter the Admin Bearer Token above before deploying global buffs.',
      });
      return;
    }
    if (!eventTitle.trim()) {
      setEventNotice({ ok: false, text: 'Enter a System Event title.' });
      return;
    }

    setIsDeployingEvent(true);
    try {
      const res = await onDeploySystemEvent(
        {
          title: eventTitle.trim(),
          description: eventDescription.trim(),
          effectType: eventEffectType,
          durationHours: Math.max(1, Math.round(Number(eventDurationHours) || 24)),
          pvmCoinMultiplier: eventEffectType === 'double_pvm_coins' ? 2 : 1,
          wilPercentBonus: eventEffectType === 'vit_boost_20' ? 20 : 0,
        },
        adminToken.trim()
      );
      setEventNotice({ ok: res.ok, text: res.message });
    } finally {
      setIsDeployingEvent(false);
    }
  };

  return (
    <div
      className="font-ios min-h-screen bg-[#07090f] text-white selection:bg-cyan-400/30 selection:text-white"
      role="dialog"
      aria-label="Star Stream Admin God-Console"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-65"
        style={{
          background:
            'radial-gradient(circle at 18% 12%, rgba(56, 189, 248, 0.12), transparent 42%), radial-gradient(circle at 82% 18%, rgba(245, 158, 11, 0.1), transparent 40%), radial-gradient(circle at 50% 90%, rgba(225, 29, 72, 0.09), transparent 45%)',
        }}
      />

      {/* SYSTEM UPLOADING GLITCH OVERLAY (1.5s) */}
      {uploadingGlitchText && (
        <div
          role="status"
          aria-live="assertive"
          className="fixed inset-0 z-[200] bg-black/90 flex flex-col items-center justify-center p-6"
        >
          <div className="animate-system-glitch rounded-2xl border border-cyan-400/80 bg-[#070b14] px-8 py-6 text-center shadow-[0_0_50px_rgba(34,211,238,0.45)] max-w-sm w-full">
            <Sparkles className="w-8 h-8 text-amber-300 mx-auto mb-3 animate-spin" aria-hidden="true" />
            <p className="text-lg font-black uppercase tracking-[0.22em] text-cyan-200">
              {uploadingGlitchText}
            </p>
            <p className="text-xs font-mono text-white/65 mt-1.5">
              Broadcasting forged card into Star Stream Registry...
            </p>
          </div>
        </div>
      )}

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-7 space-y-5">
        {/* TOP HEADER BAR */}
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-white/10">
          <div className="flex items-start sm:items-center gap-3.5 min-w-0">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-xs font-bold text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              Back to Game
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Flame className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white truncate">
                  Star Stream Admin God-Console
                </h1>
              </div>
              <p className="text-xs sm:text-sm text-white/60 mt-0.5">
                Card Forge · Monster Forge · System Rule Overrides · Behavioral Prediction Engine
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="rounded-xl bg-white/[0.04] border border-white/10 px-3 py-1.5 text-right">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-white/50">
                Cards
              </span>
              <span className="text-sm font-black text-cyan-300 tabular-nums">
                {customSkillCards.length}
              </span>
            </div>
            <div className="rounded-xl bg-white/[0.04] border border-white/10 px-3 py-1.5 text-right">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-white/50">
                Monsters
              </span>
              <span className="text-sm font-black text-rose-300 tabular-nums">
                {customMonsters.length}
              </span>
            </div>
            <div className="rounded-xl bg-white/[0.04] border border-white/10 px-3 py-1.5 text-right">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-white/50">
                Events
              </span>
              <span className="text-sm font-black text-amber-300 tabular-nums">
                {activeEvents.length}
              </span>
            </div>
          </div>
        </header>

        {/* SERVER-SIDE ADMIN AUTHORIZATION BAR (SHARED ACROSS ALL 4 TABS) */}
        <section
          aria-label="Server-Side Admin Authorization"
          className="rounded-2xl bg-[#0e121c]/95 border border-amber-400/35 p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xl"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <KeyRound className="w-4 h-4 text-amber-300 mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="text-xs font-black uppercase tracking-wider text-amber-200">
                Server-Side Authorization (Bearer Token)
              </h2>
              <p className="text-[11px] text-white/60 mt-0.5">
                Sent via Authorization: Bearer &lt;token&gt; to /api/admin/* endpoints. Held in memory only.
              </p>
            </div>
          </div>
          <div className="w-full sm:w-80 shrink-0">
            <label htmlFor="admin-forge-token" className="sr-only">
              Admin Authorization Token
            </label>
            <input
              id="admin-forge-token"
              type="password"
              autoComplete="off"
              value={adminToken}
              onChange={(e) => {
                setAdminToken(e.target.value);
                if (forgeNotice) setForgeNotice(null);
                if (eventNotice) setEventNotice(null);
              }}
              placeholder="Enter Admin Master Key..."
              className="w-full rounded-xl bg-black/70 border border-amber-400/40 focus:border-amber-300 px-3.5 py-2 text-xs font-mono text-white placeholder:text-white/35 focus:outline-none"
            />
          </div>
        </section>

        {/* 4-TAB NAVIGATION */}
        <nav
          role="tablist"
          aria-label="God-Console Modules"
          className="grid grid-cols-2 md:grid-cols-4 gap-2"
        >
          {CONSOLE_TABS.map((tab) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-3 rounded-xl border text-xs font-black uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  isSelected
                    ? tab.activeClass
                    : 'bg-white/[0.04] border-white/10 text-white/65 hover:text-white hover:border-white/25'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* TAB 1: CARD FORGE */}
        {activeTab === 'CARD_FORGE' && (
          <div className="space-y-6">
            <form
              onSubmit={handleForgeSubmit}
              className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
            >
              {/* LEFT SIDE: THE FORGE */}
              <div className="lg:col-span-7 space-y-5">
                {/* 1. BASIC INFO & ASSET UPLOAD */}
                <section className="rounded-2xl bg-[#0e121c]/90 border border-white/10 p-5 space-y-4 shadow-xl">
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
                    <div>
                      <h2 className="text-sm font-black uppercase tracking-wider text-white">
                        1. Card Identity &amp; Media Framing
                      </h2>
                      <p className="text-xs text-white/55 mt-0.5">
                        Name, Rarity (including God-Tier), Image/GIF upload, and framing sliders.
                      </p>
                    </div>
                    <span className="text-[11px] font-bold text-cyan-300 uppercase tracking-wider shrink-0">
                      Live Sync
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="forge-card-name"
                        className="block text-xs font-bold text-white/80 mb-1.5"
                      >
                        Card Name
                      </label>
                      <input
                        id="forge-card-name"
                        type="text"
                        maxLength={42}
                        value={form.name}
                        onChange={(e) => updateField('name', e.target.value)}
                        placeholder="e.g. Abyssal Familiar"
                        className="w-full rounded-xl bg-black/55 border border-white/15 focus:border-cyan-400 px-3.5 py-2.5 text-sm font-semibold text-white placeholder:text-white/30 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="forge-card-type"
                        className="block text-xs font-bold text-white/80 mb-1.5"
                      >
                        Type
                      </label>
                      <select
                        id="forge-card-type"
                        value={form.forgeType}
                        onChange={(e) =>
                          updateField('forgeType', e.target.value as ForgeCardType)
                        }
                        className="w-full rounded-xl bg-black/70 border border-white/15 focus:border-cyan-400 px-3.5 py-2.5 text-sm font-bold text-white focus:outline-none cursor-pointer"
                      >
                        {FORGE_TYPES.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label} — {opt.hint}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="forge-card-rarity"
                        className="block text-xs font-bold text-white/80 mb-1.5"
                      >
                        Rarity
                      </label>
                      <select
                        id="forge-card-rarity"
                        value={form.rarity}
                        onChange={(e) =>
                          updateField(
                            'rarity',
                            e.target.value as 'Common' | 'Rare' | 'Mythic' | 'God-Tier'
                          )
                        }
                        className="w-full rounded-xl bg-black/70 border border-white/15 focus:border-cyan-400 px-3.5 py-2.5 text-sm font-bold text-white focus:outline-none cursor-pointer"
                      >
                        {RARITY_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="forge-card-description"
                        className="block text-xs font-bold text-white/80 mb-1.5"
                      >
                        Description
                      </label>
                      <textarea
                        id="forge-card-description"
                        rows={2}
                        maxLength={260}
                        value={form.description}
                        onChange={(e) => updateField('description', e.target.value)}
                        placeholder="Describe how this Skill Card alters combat flow..."
                        className="w-full rounded-xl bg-black/55 border border-white/15 focus:border-cyan-400 px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 focus:outline-none resize-none"
                      />
                    </div>

                    {/* ASSET UPLOAD (IMAGES & GIFs) + ART SCALE / POSITION */}
                    <div className="sm:col-span-2 space-y-2.5 rounded-xl bg-black/40 border border-white/10 p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label
                          htmlFor="forge-card-image"
                          className="block text-xs font-bold text-white/85"
                        >
                          Artwork URL or Upload (Images / GIFs)
                        </label>
                        <label
                          htmlFor="forge-card-file-upload"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 text-[11px] font-bold text-cyan-100 cursor-pointer transition-colors"
                        >
                          <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                          Upload Image / GIF
                        </label>
                        <input
                          id="forge-card-file-upload"
                          type="file"
                          accept="image/*, image/gif"
                          onChange={handleCardAssetUpload}
                          className="sr-only"
                        />
                      </div>

                      <input
                        id="forge-card-image"
                        type="text"
                        value={form.imageUrl}
                        onChange={(e) => updateField('imageUrl', e.target.value)}
                        placeholder="https://... or data:image/... (optional)"
                        className="w-full rounded-xl bg-black/60 border border-white/15 focus:border-cyan-400 px-3.5 py-2 text-xs font-mono text-white placeholder:text-white/30 focus:outline-none"
                      />

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                        <div>
                          <div className="flex justify-between text-[11px] font-bold text-white/75 mb-1">
                            <label htmlFor="forge-art-scale">Art Scale</label>
                            <span className="font-mono text-cyan-300 tabular-nums">
                              {(form.artScale ?? 1).toFixed(2)}x
                            </span>
                          </div>
                          <input
                            id="forge-art-scale"
                            type="range"
                            min={0.6}
                            max={2.2}
                            step={0.05}
                            value={form.artScale ?? 1}
                            onChange={(e) => updateField('artScale', Number(e.target.value))}
                            className="w-full accent-cyan-400 cursor-pointer"
                          />
                        </div>

                        <div>
                          <div className="flex justify-between text-[11px] font-bold text-white/75 mb-1">
                            <label htmlFor="forge-art-pos-x">Art Position X</label>
                            <span className="font-mono text-cyan-300 tabular-nums">
                              {form.artPositionX ?? 50}%
                            </span>
                          </div>
                          <input
                            id="forge-art-pos-x"
                            type="range"
                            min={0}
                            max={100}
                            step={1}
                            value={form.artPositionX ?? 50}
                            onChange={(e) => updateField('artPositionX', Number(e.target.value))}
                            className="w-full accent-cyan-400 cursor-pointer"
                          />
                        </div>

                        <div>
                          <div className="flex justify-between text-[11px] font-bold text-white/75 mb-1">
                            <label htmlFor="forge-art-pos-y">Art Position Y</label>
                            <span className="font-mono text-cyan-300 tabular-nums">
                              {form.artPositionY ?? 50}%
                            </span>
                          </div>
                          <input
                            id="forge-art-pos-y"
                            type="range"
                            min={0}
                            max={100}
                            step={1}
                            value={form.artPositionY ?? 50}
                            onChange={(e) => updateField('artPositionY', Number(e.target.value))}
                            className="w-full accent-cyan-400 cursor-pointer"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 pt-1">
                        {DEFAULT_CARD_FORGE_ARTWORKS.map((art) => {
                          const selected =
                            form.imageUrl === art.imageUrl && art.id === 'crimson-cleave';
                          return (
                            <button
                              key={art.id}
                              type="button"
                              onClick={() => updateField('imageUrl', art.imageUrl)}
                              title={art.label}
                              className={`group rounded-lg overflow-hidden border text-left transition-all cursor-pointer ${
                                selected
                                  ? 'border-cyan-400 ring-1 ring-cyan-400/60'
                                  : 'border-white/15 hover:border-white/35'
                              }`}
                            >
                              <div
                                className={`aspect-[4/3] bg-gradient-to-br ${
                                  art.accentClass ?? 'from-violet-800 to-black'
                                } flex items-center justify-center`}
                              >
                                <Sparkles className="w-5 h-5 text-white/80" aria-hidden="true" />
                              </div>
                              <span className="block px-1.5 py-1 text-[10px] font-semibold text-white/75 truncate bg-black/75">
                                {art.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="forge-card-cost"
                        className="block text-xs font-bold text-white/80 mb-1.5"
                      >
                        Energy Cost (1–5)
                      </label>
                      <input
                        id="forge-card-cost"
                        type="number"
                        min={1}
                        max={5}
                        value={form.cost ?? 2}
                        onChange={(e) =>
                          updateField(
                            'cost',
                            Math.max(1, Math.min(5, Number(e.target.value) || 1))
                          )
                        }
                        className="w-full rounded-xl bg-black/55 border border-white/15 focus:border-cyan-400 px-3.5 py-2 text-sm font-bold text-white tabular-nums focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="forge-card-price"
                        className="block text-xs font-bold text-white/80 mb-1.5"
                      >
                        Market Price (Coins)
                      </label>
                      <input
                        id="forge-card-price"
                        type="number"
                        min={50}
                        max={5000}
                        value={form.marketPrice ?? estimatedPrice}
                        onChange={(e) =>
                          updateField(
                            'marketPrice',
                            e.target.value === '' ? undefined : Number(e.target.value)
                          )
                        }
                        className="w-full rounded-xl bg-black/55 border border-white/15 focus:border-cyan-400 px-3.5 py-2 text-sm font-bold text-amber-300 tabular-nums focus:outline-none"
                      />
                    </div>
                  </div>
                </section>

                {/* 2. ADVANCED SCRIPT ENGINE & CHEAT SHEET */}
                <section className="rounded-2xl bg-[#0e121c]/90 border border-cyan-500/25 p-5 space-y-3.5 shadow-xl">
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
                    <div>
                      <h2 className="text-sm font-black uppercase tracking-wider text-white flex items-center gap-2">
                        <Code2 className="w-4 h-4 text-cyan-400" aria-hidden="true" />
                        2. Card Logic (Advanced Script Engine)
                      </h2>
                      <p className="text-xs text-white/55 mt-0.5">
                        Write Star Stream commands parsed safely in battle—click any command below to insert.
                      </p>
                    </div>
                    <span
                      className={`text-[11px] font-mono font-bold px-2.5 py-1 rounded-lg border ${
                        scriptValidation.valid
                          ? 'bg-emerald-950/50 border-emerald-400/50 text-emerald-200'
                          : 'bg-rose-950/50 border-rose-400/50 text-rose-200'
                      }`}
                    >
                      {scriptValidation.valid ? 'Script Ready' : 'Syntax Alert'}
                    </span>
                  </div>

                  <div>
                    <label htmlFor="forge-card-script" className="sr-only">
                      Card Logic Code Editor
                    </label>
                    <textarea
                      id="forge-card-script"
                      rows={5}
                      value={form.scriptLogic ?? ''}
                      onChange={(e) => updateField('scriptLogic', e.target.value)}
                      placeholder={'DAMAGE(TARGET, 8);\nLIFESTEAL(4);\nIF(HP(SELF) < 15) { HEAL(SELF, 8); }'}
                      className="w-full rounded-xl bg-black/80 border border-cyan-500/35 focus:border-cyan-300 px-4 py-3 text-xs sm:text-sm font-mono text-cyan-100 placeholder:text-white/25 focus:outline-none leading-relaxed"
                    />
                    {!scriptValidation.valid && (
                      <p className="text-[11px] font-mono text-rose-300 mt-1">
                        {scriptValidation.errors[0]}
                      </p>
                    )}
                    {scriptValidation.previewSummary && (
                      <p className="text-[11px] font-mono text-emerald-300 mt-1">
                        Parsed Effects: {scriptValidation.previewSummary}
                      </p>
                    )}
                  </div>

                  {/* COMMAND CHEAT SHEET */}
                  <div className="rounded-xl bg-black/55 border border-white/10 p-3.5 space-y-2">
                    <p className="text-[11px] font-black uppercase tracking-wider text-amber-300">
                      Command Cheat Sheet (Click to Insert)
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {SCRIPT_CHEAT_SHEET.map((cmd) => (
                        <button
                          key={cmd.syntax}
                          type="button"
                          onClick={() => appendScriptCommand(cmd.snippet)}
                          className="text-left rounded-lg bg-white/[0.04] hover:bg-cyan-500/15 border border-white/10 hover:border-cyan-400/45 px-2.5 py-1.5 transition-colors cursor-pointer"
                        >
                          <span className="block text-[11px] font-mono font-bold text-cyan-200 truncate">
                            {cmd.syntax}
                          </span>
                          <span className="block text-[10px] text-white/55 truncate">
                            {cmd.description}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </section>

                {/* 3. BASE EFFECT BUILDER */}
                <section className="rounded-2xl bg-[#0e121c]/90 border border-white/10 p-5 space-y-4 shadow-xl">
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
                    <div>
                      <h2 className="text-sm font-black uppercase tracking-wider text-white">
                        3. Base Effect (Quick Numeric Modifiers)
                      </h2>
                      <p className="text-xs text-white/55 mt-0.5">
                        Combines cleanly with Script Logic above during clash resolution.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                    <div>
                      <label
                        htmlFor="forge-effect-damage"
                        className="flex items-center gap-1.5 text-xs font-bold text-rose-300 mb-1.5"
                      >
                        <Swords className="w-3.5 h-3.5" aria-hidden="true" />
                        Damage
                      </label>
                      <input
                        id="forge-effect-damage"
                        type="number"
                        min={0}
                        max={60}
                        value={form.damage}
                        onChange={(e) =>
                          updateField('damage', Math.max(0, Number(e.target.value) || 0))
                        }
                        className="w-full rounded-xl bg-black/55 border border-white/15 focus:border-rose-400 px-3 py-2 text-sm font-bold text-white tabular-nums focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="forge-effect-heal"
                        className="flex items-center gap-1.5 text-xs font-bold text-emerald-300 mb-1.5"
                      >
                        <Heart className="w-3.5 h-3.5" aria-hidden="true" />
                        Heal
                      </label>
                      <input
                        id="forge-effect-heal"
                        type="number"
                        min={0}
                        max={40}
                        value={form.heal}
                        onChange={(e) =>
                          updateField('heal', Math.max(0, Number(e.target.value) || 0))
                        }
                        className="w-full rounded-xl bg-black/55 border border-white/15 focus:border-emerald-400 px-3 py-2 text-sm font-bold text-white tabular-nums focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="forge-effect-draw"
                        className="flex items-center gap-1.5 text-xs font-bold text-cyan-300 mb-1.5"
                      >
                        <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                        Draw Cards
                      </label>
                      <input
                        id="forge-effect-draw"
                        type="number"
                        min={0}
                        max={3}
                        value={form.drawCards}
                        onChange={(e) =>
                          updateField(
                            'drawCards',
                            Math.max(0, Math.min(3, Number(e.target.value) || 0))
                          )
                        }
                        className="w-full rounded-xl bg-black/55 border border-white/15 focus:border-cyan-400 px-3 py-2 text-sm font-bold text-white tabular-nums focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="forge-effect-summon-hp"
                        className="flex items-center gap-1.5 text-xs font-bold text-amber-300 mb-1.5"
                      >
                        <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                        Summon HP
                      </label>
                      <input
                        id="forge-effect-summon-hp"
                        type="number"
                        min={0}
                        max={60}
                        value={form.summonHp}
                        onChange={(e) =>
                          updateField('summonHp', Math.max(0, Number(e.target.value) || 0))
                        }
                        className="w-full rounded-xl bg-black/55 border border-white/15 focus:border-amber-400 px-3 py-2 text-sm font-bold text-white tabular-nums focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="forge-effect-summon-dmg"
                        className="flex items-center gap-1.5 text-xs font-bold text-amber-300 mb-1.5"
                      >
                        <Zap className="w-3.5 h-3.5" aria-hidden="true" />
                        Summon Damage
                      </label>
                      <input
                        id="forge-effect-summon-dmg"
                        type="number"
                        min={0}
                        max={60}
                        value={form.summonDamage}
                        onChange={(e) =>
                          updateField(
                            'summonDamage',
                            Math.max(0, Number(e.target.value) || 0)
                          )
                        }
                        className="w-full rounded-xl bg-black/55 border border-white/15 focus:border-amber-400 px-3 py-2 text-sm font-bold text-white tabular-nums focus:outline-none"
                      />
                    </div>

                    <div className="flex items-end">
                      <label
                        htmlFor="forge-effect-bypass"
                        className={`w-full flex items-center gap-2.5 rounded-xl border px-3 py-2.5 cursor-pointer transition-colors ${
                          form.bypassGuard
                            ? 'bg-rose-500/15 border-rose-400/60 text-rose-100'
                            : 'bg-black/55 border-white/15 text-white/75 hover:border-white/30'
                        }`}
                      >
                        <input
                          id="forge-effect-bypass"
                          type="checkbox"
                          checked={form.bypassGuard}
                          onChange={(e) => updateField('bypassGuard', e.target.checked)}
                          className="w-4 h-4 accent-rose-500 cursor-pointer"
                        />
                        <span className="text-xs font-bold select-none">Bypass Guard</span>
                      </label>
                    </div>
                  </div>
                </section>

                {/* 4. COLLAPSIBLE LEVEL 2–10 REQUIREMENTS */}
                <details className="group rounded-2xl bg-[#0e121c]/90 border border-white/10 p-5 shadow-xl">
                  <summary className="list-none flex items-center justify-between gap-2 cursor-pointer">
                    <div>
                      <h2 className="text-sm font-black uppercase tracking-wider text-white">
                        4. Level 2–10 Evolution Requirements (Optional Custom Grind)
                      </h2>
                      <p className="text-xs text-white/55 mt-0.5">
                        Customize grind thresholds and Stat Boosts for Levels 2–10.
                      </p>
                    </div>
                    <ChevronDown
                      className="w-4 h-4 text-white/60 transition-transform group-open:rotate-180 shrink-0"
                      aria-hidden="true"
                    />
                  </summary>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-4 mt-4 border-t border-white/10">
                    {SKILL_CARD_UPGRADE_TIERS.map((tier) => {
                      const reqValue =
                        form.levelRequirements?.[tier] ??
                        (tier === 2
                          ? form.level2Requirement
                          : tier === 3
                            ? form.level3Requirement
                            : DEFAULT_LEVEL_REQUIREMENTS[tier]);
                      return (
                        <div key={tier}>
                          <label
                            htmlFor={`forge-lv${tier}-req`}
                            className={`block text-xs font-bold mb-1.5 ${
                              tier === 10
                                ? 'text-fuchsia-300'
                                : tier >= 7
                                  ? 'text-amber-300'
                                  : tier >= 4
                                    ? 'text-slate-200'
                                    : 'text-cyan-200'
                            }`}
                          >
                            Level {tier} Requirement
                          </label>
                          <input
                            id={`forge-lv${tier}-req`}
                            type="text"
                            maxLength={120}
                            value={reqValue}
                            onChange={(e) => updateLevelRequirement(tier, e.target.value)}
                            placeholder={DEFAULT_LEVEL_REQUIREMENTS[tier]}
                            className="w-full rounded-xl bg-black/55 border border-white/15 focus:border-cyan-400 px-3.5 py-2 text-sm text-white placeholder:text-white/30 focus:outline-none"
                          />
                        </div>
                      );
                    })}

                    <div>
                      <label
                        htmlFor="forge-lv2-boost"
                        className="block text-xs font-bold text-emerald-300 mb-1.5"
                      >
                        Level 2 Stat Boost
                      </label>
                      <input
                        id="forge-lv2-boost"
                        type="text"
                        maxLength={120}
                        value={form.level2Boost}
                        onChange={(e) => updateField('level2Boost', e.target.value)}
                        className="w-full rounded-xl bg-black/55 border border-white/15 focus:border-emerald-400 px-3.5 py-2 text-sm text-white focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="forge-lv3-boost"
                        className="block text-xs font-bold text-amber-300 mb-1.5"
                      >
                        Level 3 Stat Boost
                      </label>
                      <input
                        id="forge-lv3-boost"
                        type="text"
                        maxLength={120}
                        value={form.level3Boost}
                        onChange={(e) => updateField('level3Boost', e.target.value)}
                        className="w-full rounded-xl bg-black/55 border border-white/15 focus:border-amber-400 px-3.5 py-2 text-sm text-white focus:outline-none"
                      />
                    </div>
                  </div>
                </details>
              </div>

              {/* RIGHT SIDE: REAL-TIME PREVIEW & FORGE & BROADCAST */}
              <div className="lg:col-span-5 lg:sticky lg:top-6 space-y-5">
                <section
                  aria-label="Live Skill Card Preview"
                  className="rounded-2xl bg-[#0e121c]/95 border border-cyan-400/25 p-5 shadow-[0_24px_60px_rgba(0,0,0,0.65)] space-y-5"
                >
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
                    <div>
                      <h2 className="text-sm font-black uppercase tracking-wider text-white">
                        Live Card Preview
                      </h2>
                      <p className="text-xs text-white/55 mt-0.5">
                        Updates instantly with uploaded artwork, framing &amp; script.
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-white/[0.06] border border-white/15 text-[11px] font-bold text-amber-300 tabular-nums">
                      {form.forgeType} · {form.rarity}
                    </span>
                  </div>

                  {/* Tier Aura Preview Selector */}
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-white/55">
                      Tier Visual:
                    </span>
                    <div className="flex items-center gap-1.5">
                      {([1, 4, 7, 10] as SkillCardLevel[]).map((lv) => (
                        <button
                          key={lv}
                          type="button"
                          onClick={() => setPreviewLevel(lv)}
                          className={`px-2 py-1 rounded-lg text-[10px] font-mono font-black border transition-colors cursor-pointer ${
                            previewLevel === lv
                              ? lv === 10
                                ? 'bg-fuchsia-500/25 border-fuchsia-300 text-fuchsia-100'
                                : lv === 7
                                  ? 'bg-amber-400/25 border-amber-300 text-amber-100'
                                  : lv === 4
                                    ? 'bg-slate-200/20 border-slate-200 text-white'
                                    : 'bg-cyan-400/20 border-cyan-300 text-cyan-100'
                              : 'bg-white/[0.04] border-white/15 text-white/60 hover:text-white'
                          }`}
                        >
                          Lv.{lv}
                          {lv === 10 ? ' MAX' : ''}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Centered Scaled SkillCard Component */}
                  <div className="relative rounded-2xl bg-black/65 border border-white/10 py-8 flex items-center justify-center overflow-hidden min-h-[296px]">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute w-56 h-56 rounded-full blur-3xl opacity-45"
                      style={{
                        background:
                          form.rarity === 'God-Tier'
                            ? 'radial-gradient(circle, rgba(217,70,239,0.55), rgba(34,211,238,0.35), transparent 70%)'
                            : form.rarity === 'Mythic'
                              ? 'radial-gradient(circle, rgba(245,158,11,0.45), rgba(56,189,248,0.2), transparent 70%)'
                              : form.rarity === 'Rare'
                                ? 'radial-gradient(circle, rgba(56,189,248,0.4), transparent 70%)'
                                : 'radial-gradient(circle, rgba(161,161,170,0.25), transparent 70%)',
                      }}
                    />
                    <div className="relative z-10 scale-[1.35] origin-center my-4">
                      <SkillCard skill={livePreviewCard} interactiveMode="showcase" />
                    </div>
                  </div>

                  {/* Effect & Evolution Breakdown */}
                  <div className="rounded-xl bg-black/50 border border-white/10 p-3.5 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-white/60">Combat Effect</span>
                      <span className="font-bold text-cyan-200 text-right">
                        {livePreviewCard.effect}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-white/60">Market Listing Price</span>
                      <span className="font-black text-amber-300 tabular-nums inline-flex items-center gap-1">
                        <Coins className="w-3.5 h-3.5" aria-hidden="true" />
                        {estimatedPrice.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {forgeNotice && (
                    <div
                      role="status"
                      className={`rounded-xl border px-3.5 py-2.5 text-xs font-bold flex items-center gap-2 ${
                        forgeNotice.ok
                          ? 'bg-emerald-950/50 border-emerald-400/50 text-emerald-200'
                          : 'bg-rose-950/50 border-rose-400/50 text-rose-200'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{forgeNotice.text}</span>
                    </div>
                  )}

                  {/* MASSIVE GLOWING FORGE & BROADCAST BUTTON */}
                  <button
                    type="submit"
                    disabled={isForging}
                    style={{
                      boxShadow:
                        '0 0 32px rgba(245, 158, 11, 0.45), 0 0 18px rgba(56, 189, 248, 0.35), inset 0 1px 0 rgba(255,255,255,0.65)',
                    }}
                    className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-cyan-300 hover:brightness-105 active:scale-[0.99] text-slate-950 font-black text-base uppercase tracking-[0.18em] inline-flex items-center justify-center gap-2.5 transition-all cursor-pointer disabled:opacity-50 whitespace-nowrap"
                  >
                    <Sparkles className="w-5 h-5 shrink-0" aria-hidden="true" />
                    {isForging ? 'SYSTEM UPLOADING...' : 'FORGE & BROADCAST'}
                  </button>

                  <p className="text-[11px] text-center text-white/55">
                    Broadcasts directly to the global registry, Deck Vault, Dokkaebi Store, and Market.
                  </p>
                </section>

                {/* DEPLOYED FORGED CARDS LIST */}
                {customSkillCards.length > 0 && (
                  <section className="rounded-2xl bg-[#0e121c]/90 border border-white/10 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-black uppercase tracking-wider text-white/85">
                        Deployed Forge Registry ({customSkillCards.length})
                      </h3>
                    </div>
                    <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                      {customSkillCards.map((card) => (
                        <div
                          key={card.id}
                          className="rounded-xl bg-black/50 border border-white/10 px-3 py-2 flex items-center justify-between gap-2.5"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-white truncate">
                              {card.name}{' '}
                              <span className="text-amber-300 font-semibold">
                                · {card.forgeType ?? card.type.toUpperCase()} (
                                {card.rarity ?? 'Rare'})
                              </span>
                            </p>
                            <p className="text-[11px] text-white/60 truncate">{card.effect}</p>
                          </div>
                          <button
                            type="button"
                            onClick={async () => {
                              if (!adminToken.trim()) {
                                setForgeNotice({
                                  ok: false,
                                  text: 'Enter the Admin Bearer Token above before removing a forged card.',
                                });
                                return;
                              }
                              const res = await onDeleteForgedCard(
                                card.id,
                                adminToken.trim()
                              );
                              setForgeNotice({ ok: res.ok, text: res.message });
                            }}
                            aria-label={`Remove forged card ${card.name}`}
                            className="p-2 rounded-lg bg-white/[0.05] hover:bg-rose-500/20 border border-white/10 hover:border-rose-400/50 text-white/70 hover:text-rose-200 transition-colors cursor-pointer shrink-0"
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

            {/* SECTION 2: GLOBAL BUFFS (SYSTEM EVENTS) */}
            <section
              aria-label="Global Buffs System Events"
              className="rounded-2xl bg-[#0e121c]/95 border border-cyan-400/25 p-5 sm:p-6 shadow-2xl space-y-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-white/10">
                <div>
                  <h2 className="text-base sm:text-lg font-black tracking-tight text-white">
                    System Events · 24h Global Buffs
                  </h2>
                  <p className="text-xs text-white/60 mt-0.5">
                    Broadcast a 24-hour global buff that renders as a glowing System Window on every player&apos;s Dashboard.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {SYSTEM_EVENT_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyEventPreset(preset)}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                        eventEffectType === preset.effectType
                          ? 'bg-cyan-400/20 border-cyan-300 text-cyan-100'
                          : 'bg-white/[0.05] border-white/15 text-white/75 hover:text-white'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <form
                onSubmit={handleDeployEvent}
                className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end"
              >
                <div className="lg:col-span-3">
                  <label
                    htmlFor="sys-event-effect"
                    className="block text-xs font-bold text-white/80 mb-1.5"
                  >
                    Global Buff Effect
                  </label>
                  <select
                    id="sys-event-effect"
                    value={eventEffectType}
                    onChange={(e) => {
                      const next = e.target.value as SystemEventEffectType;
                      setEventEffectType(next);
                      const found = SYSTEM_EVENT_PRESETS.find((p) => p.effectType === next);
                      if (found) {
                        setEventTitle(found.title);
                        setEventDescription(found.description);
                      }
                    }}
                    className="w-full rounded-xl bg-black/70 border border-white/15 focus:border-cyan-400 px-3.5 py-2.5 text-sm font-bold text-white focus:outline-none cursor-pointer"
                  >
                    <option value="double_pvm_coins">Double Coins from PvM</option>
                    <option value="vit_boost_20">All Player VIT +20%</option>
                    <option value="custom_buff">Custom System Event Buff</option>
                  </select>
                </div>

                <div className="lg:col-span-3">
                  <label
                    htmlFor="sys-event-title"
                    className="block text-xs font-bold text-white/80 mb-1.5"
                  >
                    Event Title
                  </label>
                  <input
                    id="sys-event-title"
                    type="text"
                    maxLength={64}
                    value={eventTitle}
                    onChange={(e) => setEventTitle(e.target.value)}
                    placeholder="e.g. Double Coins from PvM"
                    className="w-full rounded-xl bg-black/55 border border-white/15 focus:border-cyan-400 px-3.5 py-2.5 text-sm font-semibold text-white focus:outline-none"
                  />
                </div>

                <div className="lg:col-span-3">
                  <label
                    htmlFor="sys-event-desc"
                    className="block text-xs font-bold text-white/80 mb-1.5"
                  >
                    System Window Message
                  </label>
                  <input
                    id="sys-event-desc"
                    type="text"
                    maxLength={160}
                    value={eventDescription}
                    onChange={(e) => setEventDescription(e.target.value)}
                    placeholder="Describe the 24-hour global buff effect..."
                    className="w-full rounded-xl bg-black/55 border border-white/15 focus:border-cyan-400 px-3.5 py-2.5 text-sm text-white focus:outline-none"
                  />
                </div>

                <div className="lg:col-span-3 flex items-end gap-2.5 min-w-0">
                  <div className="w-20 shrink-0">
                    <label
                      htmlFor="sys-event-hours"
                      className="block text-xs font-bold text-white/80 mb-1.5"
                    >
                      Hours
                    </label>
                    <input
                      id="sys-event-hours"
                      type="number"
                      min={1}
                      max={168}
                      value={eventDurationHours}
                      onChange={(e) =>
                        setEventDurationHours(Math.max(1, Number(e.target.value) || 24))
                      }
                      className="w-full rounded-xl bg-black/55 border border-white/15 focus:border-cyan-400 px-3 py-2.5 text-sm font-bold text-cyan-200 tabular-nums focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isDeployingEvent}
                    className="flex-1 min-w-0 py-2.5 px-4 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black text-xs uppercase tracking-wider shadow-[0_0_24px_rgba(34,211,238,0.4)] transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
                  >
                    {isDeployingEvent ? 'Deploying...' : 'Deploy Buff'}
                  </button>
                </div>
              </form>

              {eventNotice && (
                <div
                  role="status"
                  className={`rounded-xl border px-3.5 py-2 text-xs font-bold ${
                    eventNotice.ok
                      ? 'bg-cyan-950/50 border-cyan-400/50 text-cyan-100'
                      : 'bg-rose-950/50 border-rose-400/50 text-rose-200'
                  }`}
                >
                  {eventNotice.text}
                </div>
              )}

              {activeEvents.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                  {activeEvents.map((evt) => (
                    <div
                      key={evt.id}
                      className="rounded-xl bg-cyan-950/30 border border-cyan-400/40 px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-black uppercase tracking-wider text-cyan-200 truncate">
                            {evt.title}
                          </span>
                          <span className="text-[10px] font-bold text-amber-300 tabular-nums shrink-0">
                            {formatEventRemaining(evt.expiresAt)}
                          </span>
                        </div>
                        <p className="text-xs text-white/75 mt-0.5 line-clamp-2">
                          {evt.description}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!adminToken.trim()) {
                            setEventNotice({
                              ok: false,
                              text: 'Enter the Admin Bearer Token above before revoking a system event.',
                            });
                            return;
                          }
                          const res = await onDeleteSystemEvent(evt.id, adminToken.trim());
                          setEventNotice({ ok: res.ok, text: res.message });
                        }}
                        aria-label={`Revoke system event ${evt.title}`}
                        className="px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-rose-500/20 border border-white/15 hover:border-rose-400/50 text-xs font-bold text-white/80 hover:text-rose-200 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                      >
                        Revoke
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 2: MONSTER FORGE */}
        {activeTab === 'MONSTER_FORGE' && (
          <MonsterForgeTab
            adminToken={adminToken}
            customMonsters={customMonsters}
            onCreateMonster={onCreateMonster}
            onDeleteMonster={onDeleteMonster}
          />
        )}

        {/* TAB 3: SYSTEM OVERRIDE */}
        {activeTab === 'SYSTEM_OVERRIDE' && (
          <SystemOverrideTab
            adminToken={adminToken}
            currentOverride={systemOverride}
            availableCardNames={availableCardNames}
            onApplyOverrides={onApplySystemOverride}
          />
        )}

        {/* TAB 4: STUDY (AI PREDICTION ENGINE) */}
        {activeTab === 'STUDY' && (
          <StudyDashboardTab
            adminToken={adminToken}
            livePlayerId={livePlayerId}
            livePlayerName={livePlayerName}
            livePlayerHistory={livePlayerHistory}
            serverTelemetryByPlayer={serverTelemetryByPlayer}
            studySettings={studySettings}
            onUpdateStudySettings={onUpdateStudySettings}
          />
        )}
      </div>
    </div>
  );
};
