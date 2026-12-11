import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CONFIG_FILE_PATH = path.resolve(__dirname, 'admin-config.json');

export const BUILTIN_SCENARIO_IDS = [
  { id: 'scenario-blood-eclipse', name: 'Blood Moon Eclipse', code: 'S-01' },
  { id: 'scenario-void-fracture', name: 'Abyssal Dimension Tear', code: 'S-02' },
  { id: 'scenario-cataclysm-flare', name: 'Starfall Cataclysm', code: 'S-03' },
  { id: 'scenario-glacial-stasis', name: 'Zero-Kelvin Stasis', code: 'S-04' },
  { id: 'scenario-constellation-tribunal', name: 'Constellation Tribunal', code: 'S-05' },
];

export const MONSTER_IDS = [
  { id: 'mon-bogmaw-stalker', name: 'Bogmaw Stalker (Common)' },
  { id: 'mon-tide-kraken', name: 'Tidebound Kraken (Rare)' },
  { id: 'mon-rift-chimera', name: 'Riftblade Chimera (Epic)' },
  { id: 'mon-sovereign-lich', name: 'Sovereign Lich (Legendary · ??)' },
  { id: 'mon-calamity-wyrm', name: 'Calamity Black Wyrm (Mythic · ??)' },
];

export function getDefaultGameConfigState() {
  return {
    version: 1,
    ui: {
      appTitle: 'THE TIDE',
      primaryAccent: '#38bdf8',
      themePreset: 'abyss',
      cardGlowIntensity: 1,
      activeEventBanner: '',
      findMatchLabel: 'FIND MATCH',
      pvmHuntLabel: 'PVM HUNT',
      globalArenaOverrideId: null,
    },
    engine: {
      baseWil: 0,
      hpPerWil: 1,
      pwrAttackFactor: 1,
      shdBlockFactor: 1,
      guiTrapFactor: 0.45,
      fleeBaseChance: 0.45,
      fleeGuiFactor: 0.045,
      startingStamina: 3,
      maxStamina: 5,
      staminaRegenPerTurn: 1,
      xpPerLevel: 100,
      statPointsPerLevel: 4,
      skillXpPerUse: 35,
      skillXpPerBattle: 25,
      skillXpPerLevel: 100,
      marketFeeRate: 0.05,
      coinRewardMultiplier: 1,
      xpRewardMultiplier: 1,
      customStatPool: 52,
    },
    customScenarios: [],
    customCategories: [],
    customSkillCards: [],
    customMonsters: [],
    systemOverride: {
      playerHitRate: 100,
      critChancePct: null,
      critMultiplier: 1.5,
      dodgeChancePct: null,
      riggedRngEnabled: false,
      forcedNextCardName: null,
      forcedNextCrit: false,
      hideStatsMode: 'None',
      hideCardText: false,
      fakeEnemyHp: null,
      fakeEnemyMaxHp: null,
      fakeEnemyPwr: null,
      coinMultiplier: 1,
      xpMultiplier: 1,
      taxRatePct: 5,
      monsterAggressionLevel: 5,
      monsterSkillUsageRate: 75,
    },
    studySettings: {
      applyAiPredictionsToEnemy: false,
    },
    playerTelemetry: {},
    systemEvents: [],
    pendingForcedScenarioId: null,
    forcedMonsterId: null,
    recentBroadcasts: [],
    storyPioneers: {},
    storyBroadcasts: [],
    botLogs: [],
  };
}

let state = loadStateFromDisk();

function loadStateFromDisk() {
  const defaults = getDefaultGameConfigState();
  try {
    if (!fs.existsSync(CONFIG_FILE_PATH)) {
      return defaults;
    }
    const raw = fs.readFileSync(CONFIG_FILE_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    const parsedEngine = parsed.engine || {};
    const mergedEngine = {
      ...defaults.engine,
      ...(typeof parsedEngine.baseWil === 'number' ? { baseWil: parsedEngine.baseWil } : {}),
      ...(typeof parsedEngine.hpPerWil === 'number' ? { hpPerWil: parsedEngine.hpPerWil } : {}),
      ...(typeof parsedEngine.pwrAttackFactor === 'number' ? { pwrAttackFactor: parsedEngine.pwrAttackFactor } : {}),
      ...(typeof parsedEngine.shdBlockFactor === 'number' ? { shdBlockFactor: parsedEngine.shdBlockFactor } : {}),
      ...(typeof parsedEngine.guiTrapFactor === 'number' ? { guiTrapFactor: parsedEngine.guiTrapFactor } : {}),
      ...(typeof parsedEngine.fleeBaseChance === 'number' ? { fleeBaseChance: parsedEngine.fleeBaseChance } : {}),
      ...(typeof parsedEngine.fleeGuiFactor === 'number' ? { fleeGuiFactor: parsedEngine.fleeGuiFactor } : {}),
      ...(typeof parsedEngine.startingStamina === 'number' ? { startingStamina: parsedEngine.startingStamina } : {}),
      ...(typeof parsedEngine.maxStamina === 'number' ? { maxStamina: parsedEngine.maxStamina } : {}),
      ...(typeof parsedEngine.staminaRegenPerTurn === 'number' ? { staminaRegenPerTurn: parsedEngine.staminaRegenPerTurn } : {}),
      ...(typeof parsedEngine.xpPerLevel === 'number' ? { xpPerLevel: parsedEngine.xpPerLevel } : {}),
      ...(typeof parsedEngine.statPointsPerLevel === 'number' ? { statPointsPerLevel: parsedEngine.statPointsPerLevel } : {}),
      ...(typeof parsedEngine.skillXpPerUse === 'number' ? { skillXpPerUse: parsedEngine.skillXpPerUse } : {}),
      ...(typeof parsedEngine.skillXpPerBattle === 'number' ? { skillXpPerBattle: parsedEngine.skillXpPerBattle } : {}),
      ...(typeof parsedEngine.skillXpPerLevel === 'number' ? { skillXpPerLevel: parsedEngine.skillXpPerLevel } : {}),
      ...(typeof parsedEngine.marketFeeRate === 'number' ? { marketFeeRate: parsedEngine.marketFeeRate } : {}),
      ...(typeof parsedEngine.coinRewardMultiplier === 'number' ? { coinRewardMultiplier: parsedEngine.coinRewardMultiplier } : {}),
      ...(typeof parsedEngine.xpRewardMultiplier === 'number' ? { xpRewardMultiplier: parsedEngine.xpRewardMultiplier } : {}),
      ...(typeof parsedEngine.customStatPool === 'number' && parsedEngine.customStatPool !== 78
        ? { customStatPool: parsedEngine.customStatPool }
        : {}),
    };
    return {
      ...defaults,
      ...parsed,
      ui: { ...defaults.ui, ...(parsed.ui || {}) },
      engine: mergedEngine,
      customScenarios: Array.isArray(parsed.customScenarios)
        ? parsed.customScenarios
        : [],
      customCategories: Array.isArray(parsed.customCategories)
        ? parsed.customCategories
        : [],
      customSkillCards: Array.isArray(parsed.customSkillCards)
        ? parsed.customSkillCards
        : [],
      customMonsters: Array.isArray(parsed.customMonsters)
        ? parsed.customMonsters
        : [],
      systemOverride: {
        ...defaults.systemOverride,
        ...(parsed.systemOverride || {}),
      },
      studySettings: {
        ...defaults.studySettings,
        ...(parsed.studySettings || {}),
      },
      playerTelemetry:
        parsed.playerTelemetry && typeof parsed.playerTelemetry === 'object'
          ? parsed.playerTelemetry
          : {},
      systemEvents: Array.isArray(parsed.systemEvents)
        ? parsed.systemEvents
        : [],
      recentBroadcasts: Array.isArray(parsed.recentBroadcasts)
        ? parsed.recentBroadcasts
        : [],
      storyPioneers:
        parsed.storyPioneers && typeof parsed.storyPioneers === 'object'
          ? parsed.storyPioneers
          : {},
      storyBroadcasts: Array.isArray(parsed.storyBroadcasts)
        ? parsed.storyBroadcasts
        : [],
      botLogs: Array.isArray(parsed.botLogs) ? parsed.botLogs : [],
    };
  } catch {
    return defaults;
  }
}

function saveStateToDisk() {
  try {
    fs.writeFileSync(CONFIG_FILE_PATH, JSON.stringify(state, null, 2), 'utf8');
  } catch {
    // Ignore disk write issues in read-only environments
  }
}

function bumpVersion() {
  state.version = (Number(state.version) || 1) + 1;
  saveStateToDisk();
}

export function getActiveSystemEvents(nowMs = Date.now()) {
  if (!Array.isArray(state.systemEvents)) return [];
  return state.systemEvents.filter((evt) => {
    const exp = Date.parse(evt?.expiresAt || '');
    return Number.isFinite(exp) && exp > nowMs;
  });
}

export function getPublicGameConfig() {
  return {
    version: state.version,
    ui: state.ui,
    engine: state.engine,
    customScenarios: state.customScenarios,
    customCategories: state.customCategories,
    customSkillCards: state.customSkillCards,
    customMonsters: state.customMonsters,
    systemOverride: state.systemOverride,
    studySettings: state.studySettings,
    playerTelemetry: state.playerTelemetry,
    systemEvents: getActiveSystemEvents(),
    pendingForcedScenarioId: state.pendingForcedScenarioId,
    forcedMonsterId: state.forcedMonsterId,
    recentBroadcasts: state.recentBroadcasts,
  };
}

export function getFullAdminState() {
  return {
    ...getPublicGameConfig(),
    botLogs: state.botLogs,
    builtinScenarios: BUILTIN_SCENARIO_IDS,
    monsters: MONSTER_IDS,
  };
}

export function appendBotLog(source, command, reply) {
  state.botLogs = [
    {
      id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      source,
      command,
      reply,
      at: new Date().toISOString(),
    },
    ...state.botLogs,
  ].slice(0, 40);
  saveStateToDisk();
}

const VALID_THEME_PRESETS = new Set(['abyss', 'crimson', 'cyber', 'solar']);
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

export function updateUiConfig(patch) {
  if (!patch || typeof patch !== 'object') return state.ui;
  const next = { ...state.ui };

  if (typeof patch.appTitle === 'string' && patch.appTitle.trim()) {
    next.appTitle = patch.appTitle.trim().slice(0, 32);
  }
  if (typeof patch.primaryAccent === 'string' && HEX_COLOR_RE.test(patch.primaryAccent.trim())) {
    next.primaryAccent = patch.primaryAccent.trim();
  }
  if (typeof patch.themePreset === 'string' && VALID_THEME_PRESETS.has(patch.themePreset)) {
    next.themePreset = patch.themePreset;
  }
  if (patch.cardGlowIntensity !== undefined) {
    const val = Number(patch.cardGlowIntensity);
    if (Number.isFinite(val)) {
      next.cardGlowIntensity = Math.max(0.2, Math.min(2.5, Number(val.toFixed(2))));
    }
  }
  if (typeof patch.activeEventBanner === 'string') {
    next.activeEventBanner = patch.activeEventBanner.trim().slice(0, 120);
  }
  if (typeof patch.findMatchLabel === 'string' && patch.findMatchLabel.trim()) {
    next.findMatchLabel = patch.findMatchLabel.trim().slice(0, 24);
  }
  if (typeof patch.pvmHuntLabel === 'string' && patch.pvmHuntLabel.trim()) {
    next.pvmHuntLabel = patch.pvmHuntLabel.trim().slice(0, 24);
  }
  if (patch.globalArenaOverrideId === null || patch.globalArenaOverrideId === '') {
    next.globalArenaOverrideId = null;
  } else if (typeof patch.globalArenaOverrideId === 'string') {
    next.globalArenaOverrideId = patch.globalArenaOverrideId.trim().slice(0, 64);
  }

  state.ui = next;
  bumpVersion();
  return state.ui;
}

const ENGINE_BOUNDS = {
  baseWil: [0, 500],
  hpPerWil: [0.5, 20],
  pwrAttackFactor: [0.1, 5],
  shdBlockFactor: [0.1, 5],
  guiTrapFactor: [0.05, 5],
  fleeBaseChance: [0.05, 0.9],
  fleeGuiFactor: [0, 0.25],
  startingStamina: [1, 8],
  maxStamina: [2, 10],
  staminaRegenPerTurn: [0, 5],
  xpPerLevel: [20, 2000],
  statPointsPerLevel: [1, 30],
  skillXpPerUse: [5, 200],
  skillXpPerBattle: [5, 200],
  skillXpPerLevel: [20, 1000],
  marketFeeRate: [0, 0.5],
  coinRewardMultiplier: [0.25, 10],
  xpRewardMultiplier: [0.25, 10],
  customStatPool: [20, 300],
};

export function updateEngineConfig(patch) {
  if (!patch || typeof patch !== 'object') return state.engine;
  const next = { ...state.engine };
  for (const [key, bounds] of Object.entries(ENGINE_BOUNDS)) {
    if (patch[key] !== undefined) {
      const num = Number(patch[key]);
      if (Number.isFinite(num)) {
        const clamped = Math.max(bounds[0], Math.min(bounds[1], num));
        next[key] = Number(clamped.toFixed(4));
      }
    }
  }
  state.engine = next;
  bumpVersion();
  return state.engine;
}

const SAFE_ARENA_GRADIENTS = {
  crimson:
    'radial-gradient(circle at 50% 26%, rgba(239,68,68,0.38) 0%, rgba(127,29,29,0.28) 46%, rgba(4,4,8,0.92) 100%)',
  mist:
    'radial-gradient(circle at 50% 35%, rgba(34,211,238,0.34) 0%, rgba(12,74,110,0.32) 48%, rgba(4,7,14,0.94) 100%)',
  stone:
    'radial-gradient(circle at 50% 35%, rgba(251,146,60,0.28) 0%, rgba(39,39,42,0.42) 48%, rgba(4,4,6,0.94) 100%)',
  astral:
    'radial-gradient(circle at 50% 30%, rgba(192,132,252,0.36) 0%, rgba(49,10,92,0.36) 48%, rgba(4,3,10,0.95) 100%)',
};

const VALID_MOTIFS = new Set([
  'blood-moon',
  'void-tear',
  'starfall',
  'glacial-rift',
  'astral-eye',
  'mire-roots',
  'kraken-tentacles',
  'chimera-claws',
  'lich-crown',
  'wyrm-wings',
]);

export function addCustomScenario(input) {
  const name = String(input?.name || '').trim().slice(0, 48);
  if (!name) {
    return { ok: false, error: 'Scenario name is required.' };
  }
  const subtitle =
    String(input?.subtitle || '').trim().slice(0, 96) ||
    'God-Tier Anomaly injected by Star Stream Administrator';
  const accentColor = HEX_COLOR_RE.test(String(input?.accentColor || '').trim())
    ? String(input.accentColor).trim()
    : '#f43f5e';
  const motif = VALID_MOTIFS.has(input?.omenMotif)
    ? input.omenMotif
    : 'void-tear';
  const damageMultiplier = Math.max(
    0.5,
    Math.min(2.5, Number(input?.damageMultiplier) || 1.25)
  );
  const xpBonusMultiplier = Math.max(
    1,
    Math.min(5, Number(input?.xpBonusMultiplier) || 1.35)
  );
  const tintGradient =
    SAFE_ARENA_GRADIENTS[input?.imageKey] ||
    `radial-gradient(circle at 50% 30%, ${accentColor}55 0%, rgba(0,0,0,0.68) 100%)`;

  const id = `scenario-admin-${Date.now()}`;
  const scenarioCount = state.customScenarios.length + 6;
  const newScenario = {
    id,
    kind: 'scenario',
    scenarioCode: `ADMIN SCENARIO // S-${String(scenarioCount).padStart(2, '0')}`,
    name,
    subtitle,
    imageUrl: '',
    filterCss: 'brightness(0.92) contrast(1.12)',
    tintGradient,
    vignetteGradient:
      'radial-gradient(circle at 50% 45%, rgba(255,255,255,0.06) 10%, rgba(0,0,0,0.72) 64%, rgba(0,0,0,0.96) 100%)',
    accentColor,
    omenMotif: motif,
    damageMultiplier,
    xpBonusMultiplier,
    createdByAdmin: true,
  };

  state.customScenarios = [newScenario, ...state.customScenarios];
  bumpVersion();
  return { ok: true, scenario: newScenario };
}

export function deleteCustomScenario(scenarioId) {
  const before = state.customScenarios.length;
  state.customScenarios = state.customScenarios.filter((s) => s.id !== scenarioId);
  if (state.pendingForcedScenarioId === scenarioId) {
    state.pendingForcedScenarioId = null;
  }
  if (state.ui.globalArenaOverrideId === scenarioId) {
    state.ui.globalArenaOverrideId = null;
  }
  if (state.customScenarios.length !== before) {
    bumpVersion();
    return true;
  }
  return false;
}

export function triggerScenarioByIdOrName(query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return { ok: false, error: 'Provide a scenario ID or name.' };

  const allScenarios = [
    ...BUILTIN_SCENARIO_IDS.map((s) => ({ ...s })),
    ...state.customScenarios,
  ];
  const match = allScenarios.find(
    (s) =>
      s.id.toLowerCase() === q ||
      s.name.toLowerCase().includes(q) ||
      (s.code && s.code.toLowerCase() === q)
  );
  if (!match) {
    return { ok: false, error: `No scenario matching "${query}" found.` };
  }

  state.pendingForcedScenarioId = match.id;
  bumpVersion();
  return { ok: true, scenarioId: match.id, scenarioName: match.name };
}

export function acknowledgeForcedScenario(scenarioId) {
  if (
    !scenarioId ||
    state.pendingForcedScenarioId === scenarioId
  ) {
    state.pendingForcedScenarioId = null;
    bumpVersion();
  }
  return getPublicGameConfig();
}

export function setForcedMonster(monsterId) {
  if (!monsterId || monsterId === 'random' || monsterId === 'auto') {
    state.forcedMonsterId = null;
    bumpVersion();
    return { ok: true, forcedMonsterId: null };
  }
  const found = MONSTER_IDS.find(
    (m) => m.id === monsterId || m.name.toLowerCase().includes(String(monsterId).toLowerCase())
  );
  if (!found) {
    return { ok: false, error: `Unknown monster "${monsterId}".` };
  }
  state.forcedMonsterId = found.id;
  bumpVersion();
  return { ok: true, forcedMonsterId: found.id, name: found.name };
}

export function pushAdminBroadcast(message) {
  const clean = String(message || '').trim().slice(0, 140);
  if (!clean) return { ok: false, error: 'Broadcast message cannot be empty.' };
  const entry = {
    id: `bc-${Date.now()}`,
    message: clean,
    sentAt: new Date().toISOString(),
  };
  state.recentBroadcasts = [entry, ...state.recentBroadcasts].slice(0, 12);
  state.ui.activeEventBanner = clean.slice(0, 120);
  bumpVersion();
  return { ok: true, broadcast: entry };
}

const VALID_SKILL_TYPES = new Set(['attack', 'guard', 'utility']);
const VALID_RARITIES = new Map([
  ['common', 'Common'],
  ['rare', 'Rare'],
  ['epic', 'Epic'],
  ['mythic', 'Mythic'],
  ['god-tier', 'God-Tier'],
]);
const VALID_CURSE_IDS = new Set(['blood_pact', 'abyssal_reflect', 'soul_siphon', 'void_gamble']);
const BUILTIN_CATEGORIES = new Set(['attack', 'guard', 'utility', 'cursed', 'monster']);

function sanitizeSkillImageUrl(rawUrl) {
  const s = String(rawUrl || '').trim();
  if (!s) return undefined;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(s) && s.length <= 2_500_000) {
    return s;
  }
  if (/^blob:https?:\/\//i.test(s)) {
    return s.slice(0, 512);
  }
  if (/^https?:\/\//i.test(s) || (s.startsWith('/') && !s.startsWith('//'))) {
    return s.slice(0, 512);
  }
  return undefined;
}

export function addCustomCategory(input) {
  const name = String(input?.name || '').trim().slice(0, 32);
  if (!name) {
    return { ok: false, error: 'Category name is required.' };
  }
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `cat-${Date.now()}`;
  const existing = state.customCategories.find(
    (c) => c.name.toLowerCase() === name.toLowerCase() || c.slug === slug
  );
  if (existing) {
    return { ok: false, error: `Category "${existing.name}" already exists.` };
  }
  const accentColor = HEX_COLOR_RE.test(String(input?.accentColor || '').trim())
    ? String(input.accentColor).trim()
    : '#a855f7';
  const description = String(input?.description || '').trim().slice(0, 120);
  const category = {
    id: `cat-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    name,
    slug,
    accentColor,
    description: description || `${name} class skill discipline`,
  };
  state.customCategories = [category, ...state.customCategories];
  bumpVersion();
  return { ok: true, category };
}

export function deleteCustomCategory(categoryId) {
  const before = state.customCategories.length;
  state.customCategories = state.customCategories.filter((c) => c.id !== categoryId);
  if (state.customCategories.length !== before) {
    bumpVersion();
    return true;
  }
  return false;
}

const VALID_FORGE_TYPES = new Set(['STRIKE', 'TRAP', 'INSTANT', 'SUMMON']);
const VALID_SYSTEM_EVENT_EFFECTS = new Set(['double_pvm_coins', 'vit_boost_20', 'custom_buff']);

export function addCustomSkillCard(input) {
  const name = String(input?.name || '').trim().slice(0, 42);
  if (!name) {
    return { ok: false, error: 'Skill card name is required.' };
  }

  const rawForgeType = String(input?.forgeType || '').toUpperCase().trim();
  const forgeType = VALID_FORGE_TYPES.has(rawForgeType) ? rawForgeType : undefined;

  const rawType = String(input?.type || '').toLowerCase().trim();
  const derivedTypeFromForge =
    forgeType === 'TRAP'
      ? 'guard'
      : forgeType === 'INSTANT'
        ? 'utility'
        : forgeType === 'STRIKE' || forgeType === 'SUMMON'
          ? 'attack'
          : 'attack';
  const type = VALID_SKILL_TYPES.has(rawType) ? rawType : derivedTypeFromForge;

  const rawRarityInput = String(input?.rarity || 'Rare').trim().toLowerCase();
  const rarity = VALID_RARITIES.get(rawRarityInput) || 'Rare';

  const cost = Math.max(1, Math.min(5, Math.round(Number(input?.cost) || 2)));
  const damageVal = Math.max(0, Math.min(60, Math.round(Number(input?.damage ?? input?.bonusValue ?? input?.bonusDamage ?? 0) || 0)));
  const blockVal = Math.max(0, Math.min(60, Math.round(Number(input?.bonusBlock ?? 0) || 0)));
  const healAmount = Math.max(0, Math.min(40, Math.round(Number(input?.healAmount ?? input?.heal ?? 0) || 0)));
  const drawCardsCount = Math.max(0, Math.min(3, Math.round(Number(input?.drawCardsCount ?? input?.drawCards ?? 0) || 0)));
  const bypassGuard = Boolean(input?.bypassGuard);
  const summonHp = Math.max(0, Math.min(60, Math.round(Number(input?.summonHp ?? 0) || 0)));
  const summonDamage = Math.max(0, Math.min(60, Math.round(Number(input?.summonDamage ?? 0) || 0)));

  const bonusVal = Math.max(1, damageVal || blockVal || summonDamage || summonHp || 5);
  const isCursed = Boolean(input?.isCursed) || String(input?.category || '').trim().toLowerCase() === 'cursed';
  const category =
    String(input?.category || '').trim().slice(0, 32) ||
    (isCursed ? 'Cursed' : forgeType || type.charAt(0).toUpperCase() + type.slice(1));

  if (
    category &&
    !BUILTIN_CATEGORIES.has(category.toLowerCase()) &&
    !VALID_FORGE_TYPES.has(category.toUpperCase()) &&
    !state.customCategories.some((c) => c.name.toLowerCase() === category.toLowerCase())
  ) {
    addCustomCategory({ name: category, accentColor: '#38bdf8' });
  }

  const effectParts = [];
  if (forgeType === 'TRAP' && damageVal > 0) {
    effectParts.push(`Block +${damageVal}`);
  } else if (damageVal > 0) {
    effectParts.push(`+${damageVal} DMG`);
  }
  if (summonHp > 0 || summonDamage > 0) {
    effectParts.push(`Summon ${summonDamage}/${summonHp}`);
  }
  if (healAmount > 0) {
    effectParts.push(`Heal +${healAmount}`);
  }
  if (drawCardsCount > 0) {
    effectParts.push(`Draw ${drawCardsCount}`);
  }
  if (bypassGuard) {
    effectParts.push('Pierce');
  }

  const effect =
    String(input?.effect || '').trim().slice(0, 80) ||
    (effectParts.length > 0
      ? effectParts.join(' · ')
      : type === 'guard'
        ? `Block +${bonusVal} DMG`
        : type === 'utility'
          ? `+${bonusVal} Power boost`
          : `+${bonusVal} DMG next hit`);

  const buffDescription =
    String(input?.buffDescription || input?.lore || input?.description || '').trim().slice(0, 260) ||
    `${effect}. Forged in Dokkaebi’s Card Forge for ${category} tactical loadouts.`;

  const cursePenaltyText = isCursed
    ? String(input?.cursePenaltyText || '').trim().slice(0, 120) ||
      '1-Use Per Battle · Drains 12% Max HP recoil upon cast'
    : undefined;

  const curseEffectId = isCursed
    ? VALID_CURSE_IDS.has(input?.curseEffectId)
      ? input.curseEffectId
      : 'blood_pact'
    : undefined;

  const rawLevelCfg = input?.levelUpConfig;
  const rawLevelReqs =
    input?.levelRequirements && typeof input.levelRequirements === 'object'
      ? input.levelRequirements
      : rawLevelCfg?.levelRequirements && typeof rawLevelCfg.levelRequirements === 'object'
        ? rawLevelCfg.levelRequirements
        : {};

  const DEFAULT_LV_REQS = {
    2: 'Play 10 times',
    3: 'Play 25 times + Win 5 matches',
    4: 'Play 50 times + Win 15 matches',
    5: 'Play 100 times + Win 30 matches',
    6: 'Play 150 times + Win 50 matches',
    7: 'Play 220 times + Win 80 matches',
    8: 'Play 320 times + Win 120 matches',
    9: 'Play 450 times + Win 160 matches',
    10: 'Play 600 times + Win 200 matches',
  };

  const levelRequirements = {};
  for (let lv = 2; lv <= 10; lv += 1) {
    const candidate =
      rawLevelReqs[lv] ??
      rawLevelReqs[String(lv)] ??
      (lv === 2 ? input?.level2Requirement ?? rawLevelCfg?.level2Requirement : undefined) ??
      (lv === 3 ? input?.level3Requirement ?? rawLevelCfg?.level3Requirement : undefined);
    const cleaned = String(candidate || '').trim().slice(0, 120);
    levelRequirements[lv] = cleaned || DEFAULT_LV_REQS[lv];
  }

  const levelUpConfig = {
    level2Requirement: levelRequirements[2],
    level3Requirement: levelRequirements[3],
    level2Boost: String(rawLevelCfg?.level2Boost || input?.level2Boost || '+2 Base Damage / +1 Effect per level').trim().slice(0, 120),
    level3Boost: String(rawLevelCfg?.level3Boost || input?.level3Boost || '+2 Base Damage / +1 Effect per level').trim().slice(0, 120),
    levelRequirements,
  };

  const computedWeightPrice =
    (rarity === 'Mythic' ? 420 : rarity === 'Rare' ? 220 : 120) +
    damageVal * 14 +
    healAmount * 12 +
    drawCardsCount * 45 +
    (bypassGuard ? 85 : 0) +
    summonHp * 10 +
    summonDamage * 14;

  const forgedPrice = Math.max(
    60,
    Math.min(
      5000,
      Math.round(Number(input?.forgedPrice ?? input?.marketPrice) || computedWeightPrice)
    )
  );

  const imageUrl = sanitizeSkillImageUrl(input?.imageUrl);
  const autoGrantToPlayers = input?.autoGrantToPlayers !== false;
  const artScale = Number.isFinite(Number(input?.artScale))
    ? Math.max(0.6, Math.min(2.2, Number(input.artScale)))
    : 1;
  const artPositionX = Number.isFinite(Number(input?.artPositionX))
    ? Math.max(0, Math.min(100, Math.round(Number(input.artPositionX))))
    : 50;
  const artPositionY = Number.isFinite(Number(input?.artPositionY))
    ? Math.max(0, Math.min(100, Math.round(Number(input.artPositionY))))
    : 50;
  const scriptLogic = String(input?.scriptLogic || '').trim().slice(0, 1500) || undefined;

  const card = {
    id: `admin-skill-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    name,
    category,
    type,
    forgeType,
    rarity,
    cost,
    effect,
    buffDescription,
    lore: buffDescription,
    mathBreakdown: input?.mathBreakdown
      ? String(input.mathBreakdown).trim().slice(0, 240)
      : undefined,
    bonusDamage: type === 'guard' && !isCursed ? undefined : Math.max(damageVal, summonDamage, healAmount > 0 || drawCardsCount > 0 || scriptLogic ? 1 : bonusVal),
    bonusBlock: type === 'guard' ? Math.max(blockVal, damageVal, summonHp, 4) : undefined,
    healAmount: healAmount > 0 ? healAmount : undefined,
    drawCardsCount: drawCardsCount > 0 ? drawCardsCount : undefined,
    bypassGuard: bypassGuard || undefined,
    summonHp: summonHp > 0 ? summonHp : undefined,
    summonDamage: summonDamage > 0 ? summonDamage : undefined,
    artScale,
    artPositionX,
    artPositionY,
    scriptLogic,
    levelUpConfig,
    level: 1,
    isAdminForged: Boolean(input?.isAdminForged ?? forgeType),
    forgedPrice,
    imageUrl,
    isCursed,
    cursePenaltyText,
    curseEffectId,
    autoGrantToPlayers,
    createdAt: new Date().toISOString(),
  };

  state.customSkillCards = [card, ...state.customSkillCards];
  bumpVersion();
  return { ok: true, card };
}

export function deleteCustomSkillCard(cardId) {
  const before = state.customSkillCards.length;
  state.customSkillCards = state.customSkillCards.filter((c) => c.id !== cardId);
  if (state.customSkillCards.length !== before) {
    bumpVersion();
    return true;
  }
  return false;
}

export function addSystemEvent(input) {
  const title = String(input?.title || '').trim().slice(0, 64);
  if (!title) {
    return { ok: false, error: 'System Event title is required.' };
  }
  const effectType = VALID_SYSTEM_EVENT_EFFECTS.has(input?.effectType)
    ? input.effectType
    : 'custom_buff';
  const durationHours = Math.max(1, Math.min(168, Math.round(Number(input?.durationHours) || 24)));
  const nowMs = Date.now();
  const expiresAt = new Date(nowMs + durationHours * 3600 * 1000).toISOString();

  const description =
    String(input?.description || '').trim().slice(0, 160) ||
    (effectType === 'double_pvm_coins'
      ? 'Double Coins from PvM encounters for 24 hours.'
      : effectType === 'vit_boost_20'
        ? 'All Player WILL increased by 20% for 24 hours.'
        : 'Global Star Stream buff deployed for 24 hours.');

  const pvmCoinMultiplier =
    effectType === 'double_pvm_coins'
      ? Math.max(2, Number(input?.pvmCoinMultiplier) || 2)
      : Math.max(1, Number(input?.pvmCoinMultiplier) || 1);

  const wilPercentBonus =
    effectType === 'vit_boost_20'
      ? Math.max(20, Number(input?.wilPercentBonus ?? input?.vitPercentBonus) || 20)
      : Math.max(0, Number(input?.wilPercentBonus ?? input?.vitPercentBonus) || 0);

  const evt = {
    id: `sys-evt-${nowMs}-${Math.floor(Math.random() * 1000)}`,
    title,
    description,
    effectType,
    durationHours,
    pvmCoinMultiplier,
    wilPercentBonus,
    createdAt: new Date(nowMs).toISOString(),
    expiresAt,
  };

  state.systemEvents = [evt, ...getActiveSystemEvents(nowMs)].slice(0, 10);
  bumpVersion();
  return { ok: true, event: evt };
}

export function deleteSystemEvent(eventId) {
  const before = (state.systemEvents || []).length;
  state.systemEvents = (state.systemEvents || []).filter((e) => e.id !== eventId);
  if (state.systemEvents.length !== before) {
    bumpVersion();
    return true;
  }
  return false;
}

export function resetAllGodConfig() {
  const fresh = getDefaultGameConfigState();
  fresh.version = (Number(state.version) || 1) + 1;
  state = fresh;
  saveStateToDisk();
  return getPublicGameConfig();
}

const VALID_MONSTER_TIERS = new Set(['Normal', 'Elite', 'Boss', 'Common', 'Rare', 'Epic', 'Legendary', 'Mythic']);
const VALID_MONSTER_AI = new Set(['Aggressive', 'Defensive', 'Tactical']);

export function addCustomMonster(input) {
  const name = String(input?.name || input?.character?.name || '').trim().slice(0, 48);
  if (name.length < 2) {
    return { ok: false, error: 'Monster name must be at least 2 characters.' };
  }

  const tierRaw = String(input?.tier || 'Elite').trim();
  const tier = VALID_MONSTER_TIERS.has(tierRaw) ? tierRaw : 'Elite';
  const aiRaw = String(input?.aiBehavior || 'Aggressive').trim();
  const aiBehavior = VALID_MONSTER_AI.has(aiRaw) ? aiRaw : 'Aggressive';

  const statsIn = input?.stats || input?.character?.stats || {};
  const maxWil = Math.max(8, Math.min(999, Math.round(Number(input?.maxWil ?? input?.maxHp ?? statsIn?.wil ?? statsIn?.vit ?? 24) || 24)));
  const pwr = Math.max(1, Math.min(200, Math.round(Number(input?.pwr ?? statsIn?.pwr ?? input?.str ?? statsIn?.str ?? 14) || 14)));
  const shd = Math.max(1, Math.min(200, Math.round(Number(input?.shd ?? statsIn?.shd ?? statsIn?.cha ?? 12) || 12)));
  const gui = Math.max(1, Math.min(200, Math.round(Number(input?.gui ?? statsIn?.gui ?? input?.agi ?? statsIn?.agi ?? 12) || 12)));

  const image = sanitizeSkillImageUrl(input?.imageUrl || input?.image || input?.character?.image);

  const rawSkills = Array.isArray(input?.exclusiveSkills)
    ? input.exclusiveSkills
    : Array.isArray(input?.skills)
      ? input.skills
      : [];

  const exclusiveSkills = rawSkills.slice(0, 6).map((sk, idx) => {
    const skName = String(sk?.name || `Abyssal Strike ${idx + 1}`).trim().slice(0, 42);
    const scriptLogic = String(sk?.scriptLogic || '').trim().slice(0, 1500) || undefined;
    const cooldown = Math.max(0, Math.min(10, Math.round(Number(sk?.cooldown ?? 1) || 0)));
    const skType = sk?.type === 'guard' ? 'guard' : sk?.type === 'utility' ? 'utility' : 'attack';
    return {
      id: sk?.id || `mon-sk-${Date.now()}-${idx}`,
      name: skName,
      category: 'Monster',
      type: skType,
      slotRole: sk?.slotRole === 'trap' || skType === 'guard' ? 'trap' : 'equip',
      effect: String(sk?.effect || (scriptLogic ? scriptLogic.split(/[;\n]/)[0].slice(0, 48) : '+6 Monster PWR')),
      rarity: VALID_RARITIES.get(String(sk?.rarity || 'Mythic').toLowerCase()) || 'Mythic',
      cooldown,
      scriptLogic,
      bonusDamage: Math.max(2, Math.round(Number(sk?.bonusDamage ?? 6) || 6)),
      imageUrl: image,
      lore: String(sk?.lore || `Exclusive skill unleashed by ${name}.`).slice(0, 200),
    };
  });

  if (exclusiveSkills.length === 0) {
    exclusiveSkills.push({
      id: `mon-sk-${Date.now()}-0`,
      name: `${name.split(' ')[0]} Fang`,
      category: 'Monster',
      type: 'attack',
      slotRole: 'equip',
      effect: 'DAMAGE(TARGET, 6)',
      rarity: tier === 'Boss' ? 'God-Tier' : 'Mythic',
      cooldown: 1,
      scriptLogic: 'DAMAGE(TARGET, 6)',
      bonusDamage: 6,
      imageUrl: image,
      lore: `Signature combat art of ${name}.`,
    });
  }

  const monsterId = `mon-custom-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const isBoss = tier === 'Boss' || tier === 'Mythic' || tier === 'Legendary';
  const monster = {
    id: monsterId,
    tier,
    aiBehavior,
    createdByAdmin: true,
    encounterWeight: tier === 'Boss' ? 28 : tier === 'Elite' ? 35 : 42,
    badOmenArenaId: isBoss ? 'omen-sovereign-crypt' : 'omen-crimson-rift',
    difficultyLabel: `${tier} · Star Stream Threat (${aiBehavior})`,
    rewardCoins: tier === 'Boss' ? 480 : tier === 'Elite' ? 260 : 150,
    rewardXp: tier === 'Boss' ? 180 : tier === 'Elite' ? 110 : 65,
    dropRate: tier === 'Boss' ? 0.55 : tier === 'Elite' ? 0.42 : 0.35,
    character: {
      id: monsterId,
      name,
      role: `${tier} Constellation Anomaly`,
      lore: String(input?.lore || `Unleashed from the Star Stream Admin Console (${aiBehavior} AI).`).slice(0, 220),
      imageUrl: image,
      primaryType: 'PWR',
      level: tier === 'Boss' ? 25 : tier === 'Elite' ? 14 : 7,
      stats: { pwr, shd, gui, wil: maxWil },
      currentWil: maxWil,
      maxWil,
      isMonster: true,
      monsterTier: tier,
      hideStats: Boolean(input?.hideStats),
    },
    exclusiveSkills,
  };

  state.customMonsters = [monster, ...(state.customMonsters || [])].slice(0, 20);
  bumpVersion();
  return { ok: true, monster };
}

export function deleteCustomMonster(monsterId) {
  const before = (state.customMonsters || []).length;
  state.customMonsters = (state.customMonsters || []).filter((m) => m.id !== monsterId);
  if (state.customMonsters.length !== before) {
    bumpVersion();
    return true;
  }
  return false;
}

export function updateSystemOverride(patch) {
  const cur = { ...(state.systemOverride || getDefaultGameConfigState().systemOverride) };
  if (patch.playerHitRate !== undefined) {
    cur.playerHitRate = Math.max(0, Math.min(100, Number(patch.playerHitRate) || 0));
  }
  if (patch.critChancePct !== undefined) {
    cur.critChancePct =
      patch.critChancePct === null || patch.critChancePct === ''
        ? null
        : Math.max(0, Math.min(100, Number(patch.critChancePct) || 0));
  }
  if (patch.critMultiplier !== undefined) {
    cur.critMultiplier = Math.max(1, Math.min(10, Number(patch.critMultiplier) || 1.5));
  }
  if (patch.dodgeChancePct !== undefined) {
    cur.dodgeChancePct =
      patch.dodgeChancePct === null || patch.dodgeChancePct === ''
        ? null
        : Math.max(0, Math.min(100, Number(patch.dodgeChancePct) || 0));
  }
  if (patch.riggedRngEnabled !== undefined) {
    cur.riggedRngEnabled = Boolean(patch.riggedRngEnabled);
  }
  if (patch.forcedNextCardName !== undefined) {
    const cleanCard = String(patch.forcedNextCardName || '').trim().slice(0, 48);
    cur.forcedNextCardName = cleanCard || null;
  }
  if (patch.forcedNextCrit !== undefined) {
    cur.forcedNextCrit = Boolean(patch.forcedNextCrit);
  }
  if (['None', 'All', 'Enemy Only', 'Player Only'].includes(patch.hideStatsMode)) {
    cur.hideStatsMode = patch.hideStatsMode;
  }
  if (patch.hideCardText !== undefined) {
    cur.hideCardText = Boolean(patch.hideCardText);
  }
  if (patch.fakeEnemyHp !== undefined) {
    cur.fakeEnemyHp =
      patch.fakeEnemyHp === null || patch.fakeEnemyHp === ''
        ? null
        : Math.max(0, Math.min(999999, Math.round(Number(patch.fakeEnemyHp) || 0)));
  }
  if (patch.fakeEnemyMaxHp !== undefined) {
    cur.fakeEnemyMaxHp =
      patch.fakeEnemyMaxHp === null || patch.fakeEnemyMaxHp === ''
        ? null
        : Math.max(1, Math.min(999999, Math.round(Number(patch.fakeEnemyMaxHp) || 1)));
  }
  const rawFakePwr = patch.fakeEnemyPwr !== undefined ? patch.fakeEnemyPwr : patch.fakeEnemyStr;
  if (rawFakePwr !== undefined) {
    cur.fakeEnemyPwr =
      rawFakePwr === null || rawFakePwr === ''
        ? null
        : Math.max(0, Math.min(99999, Math.round(Number(rawFakePwr) || 0)));
  }
  if (patch.coinMultiplier !== undefined) {
    cur.coinMultiplier = Math.max(0, Math.min(10, Number(patch.coinMultiplier) || 0));
    state.engine.coinRewardMultiplier = cur.coinMultiplier;
  }
  if (patch.xpMultiplier !== undefined) {
    cur.xpMultiplier = Math.max(0, Math.min(10, Number(patch.xpMultiplier) || 0));
    state.engine.xpRewardMultiplier = cur.xpMultiplier;
  }
  if (patch.taxRatePct !== undefined) {
    cur.taxRatePct = Math.max(0, Math.min(100, Number(patch.taxRatePct) || 0));
    state.engine.marketFeeRate = Number((cur.taxRatePct / 100).toFixed(4));
  }
  if (patch.monsterAggressionLevel !== undefined) {
    cur.monsterAggressionLevel = Math.max(0, Math.min(10, Math.round(Number(patch.monsterAggressionLevel) || 0)));
  }
  if (patch.monsterSkillUsageRate !== undefined) {
    cur.monsterSkillUsageRate = Math.max(0, Math.min(100, Math.round(Number(patch.monsterSkillUsageRate) || 0)));
  }

  state.systemOverride = cur;
  bumpVersion();
  return cur;
}

export function updateStudySettings(patch) {
  const cur = { ...(state.studySettings || { applyAiPredictionsToEnemy: false }) };
  if (patch.applyAiPredictionsToEnemy !== undefined) {
    cur.applyAiPredictionsToEnemy = Boolean(patch.applyAiPredictionsToEnemy);
  }
  state.studySettings = cur;
  bumpVersion();
  return cur;
}

export function recordPlayerTelemetry(input) {
  const playerId = String(input?.playerId || 'player-self').trim().slice(0, 64);
  const playerName = String(input?.playerName || 'Abyssal_Kaelen').trim().slice(0, 48);
  const cardName = input?.playedCardName ? String(input.playedCardName).slice(0, 48) : undefined;
  const reactionTime = Math.max(120, Math.min(120000, Math.round(Number(input?.reactionTimeMs) || 1500)));
  const playerHpPct = Math.max(0, Math.min(100, Math.round(Number(input?.hpPct) || 100)));
  const turn = {
    turnNumber: Math.max(1, Math.round(Number(input?.turnNumber) || 1)),
    action: ['ATTACK', 'GUARD', 'FLEE'].includes(input?.action) ? input.action : 'ATTACK',
    playedCard: Boolean(cardName),
    cardName,
    reactionTime,
    playerHpPct,
    opponentHpPct: Math.max(0, Math.min(100, Math.round(Number(input?.opponentHpPct) || 100))),
    timestamp: new Date().toISOString(),
  };

  if (!state.playerTelemetry || typeof state.playerTelemetry !== 'object') {
    state.playerTelemetry = {};
  }
  const existing = state.playerTelemetry[playerId] || {
    playerId,
    playerName,
    recentActions: [],
  };
  const nextActions = [...(existing.recentActions || []), turn].slice(-20);
  state.playerTelemetry[playerId] = {
    playerId,
    playerName,
    recentActions: nextActions,
    updatedAt: new Date().toISOString(),
  };
  bumpVersion();
  return state.playerTelemetry[playerId];
}

export function getStoryGlobalFeed() {
  return {
    pioneers: state.storyPioneers || {},
    broadcasts: Array.isArray(state.storyBroadcasts)
      ? state.storyBroadcasts
      : [],
  };
}

export function recordStoryChapterClear(input) {
  const chapterId = String(input?.chapterId || '').trim().slice(0, 64);
  const chapterNumber = Math.max(1, Math.min(20, Math.round(Number(input?.chapterNumber) || 1)));
  const chapterTitle = String(input?.chapterTitle || `Chapter ${chapterNumber}`).trim().slice(0, 80);
  const username = String(input?.username || 'Contender').trim().slice(0, 48) || 'Contender';
  const playerId = String(input?.playerId || 'player-self').trim().slice(0, 64) || 'player-self';

  if (!chapterId) {
    return {
      ok: false,
      error: 'chapterId is required.',
      isPioneer: false,
      ...getStoryGlobalFeed(),
    };
  }

  if (!state.storyPioneers || typeof state.storyPioneers !== 'object') {
    state.storyPioneers = {};
  }
  if (!Array.isArray(state.storyBroadcasts)) {
    state.storyBroadcasts = [];
  }

  const existingPioneer = state.storyPioneers[chapterId];
  let isPioneer = false;

  if (!existingPioneer) {
    isPioneer = true;
    state.storyPioneers[chapterId] = {
      chapterId,
      chapterNumber,
      chapterTitle,
      username,
      playerId,
      achievedAt: new Date().toISOString(),
    };
  } else if (existingPioneer.playerId === playerId) {
    isPioneer = false;
  }

  const message = isPioneer
    ? `[BROADCAST]: ${username} is the SERVER-FIRST PIONEER of Chapter ${chapterNumber} (${chapterTitle})!`
    : `[BROADCAST]: ${username} has cleared Chapter ${chapterNumber}!`;

  const entry = {
    id: `story-bc-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
    chapterId,
    chapterNumber,
    username,
    isPioneer,
    message,
    sentAt: new Date().toISOString(),
  };

  state.storyBroadcasts = [entry, ...state.storyBroadcasts].slice(0, 24);
  bumpVersion();

  return {
    ok: true,
    isPioneer,
    pioneerRecord: state.storyPioneers[chapterId],
    broadcast: entry,
    ...getStoryGlobalFeed(),
  };
}
