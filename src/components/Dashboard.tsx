import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Coins,
  Flame,
  Gift,
  Lock,
  Plus,
  Shield,
  Sparkles,
  Sword,
  Tag,
  UserPlus,
  X,
} from 'lucide-react';
import { AmbientEmbersCanvas } from './AmbientEmbersCanvas';
import { CharacterCard } from './CharacterCard';
import { CharacterStoreSection } from './CharacterStoreSection';
import { DeckVault } from './DeckVault';
import { DimensionalPortalHub } from './DimensionalPortalHub';
import { ExchangeSection } from './ExchangeSection';
import { HomeSpatialStage } from './HomeSpatialStage';
import { PackOpening } from './PackOpening';
import { PlayerProfile } from './PlayerProfile';
import { SkillCard3D } from './SkillCard3D';
import { StigmaSanctuaryModal } from './StigmaSanctuaryModal';
import { StoriesModal } from './StoriesModal';
import { StoryCampaignHub } from './StoryCampaignHub';
import { StoryScene } from './StoryScene';
import { useParallax } from '../hooks/useParallax';
import {
  CastleKeepIcon,
  CrossedSwordsIcon,
  FannedCardsIcon,
  GothicCornerBracket,
  StoryChronicleIcon,
  TreasureChestIcon,
} from './HomeGothicChrome';
import { XP_PER_LEVEL } from '../data/characters';
import { MAX_EQUIPPED_STIGMAS, STIGMA_CATALOG } from '../data/stigmas';
import { GIANT_STORIES } from '../data/stories';
import {
  AdminSkillCategory,
  AlignmentState,
  Character,
  CharacterProgress,
  DailyScenarioState,
  GameEngineConfig,
  GameUiConfig,
  GiftRecord,
  GlobalStoryBroadcast,
  GlobalSystemEvent,
  MarketListing,
  PioneerRecord,
  PlayerStats,
  SkillCardData,
  StigmaId,
  StigmaState,
  StoryCampaignState,
  StoryState,
  WeeklyBiography,
} from '../types';
import {
  formatEventRemaining,
  getActiveSystemEvents,
  getCardLevelTierVisuals,
  getNextLevelProgressInfo,
  SKILL_CARD_MAX_LEVEL,
} from '../utils/cardForge';
import {
  computeCombatStatsPreview,
  DEFAULT_ENGINE_CONFIG,
  DEFAULT_UI_CONFIG,
} from '../utils/battleEngine';
import { CustomCharacterInput, STAT_KEYS } from '../utils/characterStore';
import { calculateMarketFee } from '../utils/marketEconomy';
import { canToggleDeckCard } from '../utils/skillProgression';
import { playSoundEffect } from '../utils/audioEngine';
import { triggerHapticImpact } from '../utils/haptics';
import {
  SPATIAL_STAGGER_ITEM_VARIANTS,
  SPATIAL_TAB_CONTAINER_VARIANTS,
} from '../utils/spatialHud';

type DashboardTab = 'home' | 'story' | 'battle' | 'deck' | 'market';
type DeckSubTab = 'cards' | 'stigmas';
type MarketSubTab = 'store' | 'exchange';
type MarketFilter = 'all' | 'packs' | 'characters' | 'custom';

const TAB_ORDER: Record<DashboardTab, number> = {
  home: 0,
  story: 1,
  battle: 2,
  deck: 3,
  market: 4,
};

interface DashboardProps {
  character: Character;
  ownedCharacterIds: string[];
  customCharacters: Character[];
  allOwnedCharacters: Character[];
  progressByCharacter: Record<string, CharacterProgress>;
  activeUnspentStatPoints: number;
  username: string;
  coins: number;
  xp: number;
  wins: number;
  losses: number;
  winRate: number;
  inventoryCards: SkillCardData[];
  activeDeckIds: string[];
  marketListings: MarketListing[];
  recentGifts: GiftRecord[];
  isLoadingListings: boolean;
  buyingListingId: string | null;
  marketNotice: string | null;
  isAuthenticating: boolean;
  backendNotice: string | null;
  uiConfig?: GameUiConfig;
  engineConfig?: GameEngineConfig;
  customCategories?: AdminSkillCategory[];
  systemEvents?: GlobalSystemEvent[];
  pvmVictories: number;
  alignment: AlignmentState;
  weeklyBiography: WeeklyBiography;
  dailyScenarios: DailyScenarioState;
  storyState: StoryState;
  storyCampaign: StoryCampaignState;
  storyPioneers?: Record<string, PioneerRecord>;
  storyBroadcasts?: GlobalStoryBroadcast[];
  pendingEpilogueChapterId?: string | null;
  openStoriesSeq?: number;
  stigmaState: StigmaState;
  onToggleEquipStigma: (stigmaId: StigmaId) => void;
  onForgeGiantStory: (giantStoryId: string) => { ok: boolean; message: string };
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
  onConsumePendingEpilogue?: () => void;
  onRefreshBiography: () => void;
  onClaimDailyScenario: (taskId: string) => void;
  onRefreshListings: () => void;
  onBuyListing: (listingId: string) => void;
  onNegotiateListing: (listingId: string, offerPrice: number) => void;
  onAcceptIncomingOffer: (listingId: string, offerId: string) => void;
  onDeclineIncomingOffer: (listingId: string, offerId: string) => void;
  onCancelPlayerListing: (listingId: string) => void;
  onToggleDeckCard: (cardId: string) => void;
  onUpgradeSkillCard: (
    cardId: string,
    mode: 'coins' | 'fuse'
  ) => { ok: boolean; message: string };
  onSellCardToMarket: (
    cardId: string,
    askingPrice: number
  ) => { ok: boolean; message: string };
  onGiftCardToAlly: (
    cardId: string,
    recipientName: string
  ) => { ok: boolean; message: string };
  onUpgradeCharacterStat: (
    characterId: string,
    statKey: keyof PlayerStats
  ) => void;
  onOpenPack: () => Promise<SkillCardData[]> | SkillCardData[];
  onPurchaseCharacter: (characterId: string) => { ok: boolean; message: string };
  onEquipCharacter: (characterId: string) => void;
  onCreateCustomCharacter: (
    input: CustomCharacterInput
  ) => { ok: boolean; message: string };
  onFindMatch: () => void;
  onHuntMonster: () => void;
  onOpenAdminPanel?: () => void;
}

const DOKKAEBI_LEDGER = [
  { id: 'ldg-1', label: 'Sub-Scenario #03 Clear', amount: '+300', isTax: false, time: '12m ago' },
  { id: 'ldg-2', label: 'Dokkaebi Channel Tax (5%)', amount: '-15', isTax: true, time: '12m ago' },
  { id: 'ldg-3', label: 'P2P Skill Sale: Crimson Slash', amount: '+450', isTax: false, time: '1h ago' },
  { id: 'ldg-4', label: 'Dokkaebi Market Levy (5%)', amount: '-23', isTax: true, time: '1h ago' },
  { id: 'ldg-5', label: 'Arena Duel Bounty', amount: '+180', isTax: false, time: '3h ago' },
  { id: 'ldg-6', label: 'Dokkaebi Entry Tribute', amount: '-50', isTax: true, time: '3h ago' },
];

type AllyStatus = 'Online' | 'In Duel' | 'Offline' | 'Invited';

interface Ally {
  id: string;
  name: string;
  title: string;
  initials: string;
  status: AllyStatus;
  accent: string;
}

const INITIAL_ALLIES: Ally[] = [
  {
    id: 'ally-1',
    name: 'Rift_Inquisitor',
    title: 'Abyssal Vanguard',
    initials: 'RI',
    status: 'Online',
    accent: 'from-cyan-500/45 to-sky-950/75',
  },
  {
    id: 'ally-2',
    name: 'Valkyrie_Ashen',
    title: 'Voidweaver Mage',
    initials: 'VA',
    status: 'Online',
    accent: 'from-purple-500/45 to-fuchsia-950/75',
  },
  {
    id: 'ally-3',
    name: 'Kaelen_Yoo',
    title: 'Blade Sovereign',
    initials: 'KY',
    status: 'In Duel',
    accent: 'from-rose-500/45 to-red-950/75',
  },
  {
    id: 'ally-4',
    name: 'Oracle_Rhea',
    title: 'Astral Seer',
    initials: 'OR',
    status: 'Online',
    accent: 'from-emerald-500/45 to-teal-950/75',
  },
  {
    id: 'ally-5',
    name: 'Lyra_Vane',
    title: 'Bastion Warden',
    initials: 'LY',
    status: 'Offline',
    accent: 'from-indigo-500/45 to-slate-900/75',
  },
];

const THEME_SHELL_BG: Record<GameUiConfig['themePreset'], string> = {
  abyss: 'bg-slate-950/35',
  crimson: 'bg-gradient-to-b from-[#1a050a]/45 via-slate-950/35 to-[#120408]/45',
  cyber: 'bg-gradient-to-b from-[#041421]/45 via-slate-950/35 to-[#07111a]/45',
  solar: 'bg-gradient-to-b from-[#1a1304]/45 via-slate-950/35 to-[#120b03]/45',
};

export const Dashboard: React.FC<DashboardProps> = ({
  character,
  ownedCharacterIds,
  customCharacters,
  allOwnedCharacters,
  progressByCharacter,
  activeUnspentStatPoints,
  username,
  coins,
  xp,
  wins,
  losses,
  winRate,
  inventoryCards,
  activeDeckIds,
  marketListings,
  recentGifts,
  isLoadingListings,
  buyingListingId,
  marketNotice,
  isAuthenticating,
  backendNotice,
  uiConfig = DEFAULT_UI_CONFIG,
  engineConfig = DEFAULT_ENGINE_CONFIG,
  customCategories = [],
  systemEvents = [],
  pvmVictories,
  alignment,
  weeklyBiography,
  dailyScenarios,
  storyState,
  storyCampaign,
  storyPioneers = {},
  storyBroadcasts = [],
  pendingEpilogueChapterId = null,
  openStoriesSeq = 0,
  stigmaState,
  onToggleEquipStigma,
  onForgeGiantStory,
  onSelectChapter,
  onStepScene,
  onSelectStoryChoice,
  onToggleReaderFont,
  onLaunchStoryBattle,
  onEpilogueComplete,
  onConsumePendingEpilogue,
  onRefreshBiography,
  onClaimDailyScenario,
  onRefreshListings,
  onBuyListing,
  onNegotiateListing,
  onAcceptIncomingOffer,
  onDeclineIncomingOffer,
  onCancelPlayerListing,
  onToggleDeckCard,
  onUpgradeSkillCard,
  onSellCardToMarket,
  onGiftCardToAlly,
  onUpgradeCharacterStat,
  onOpenPack,
  onPurchaseCharacter,
  onEquipCharacter,
  onCreateCustomCharacter,
  onFindMatch,
  onHuntMonster,
  onOpenAdminPanel,
}) => {
  const [activeTab, setActiveTab] = useState<DashboardTab>('home');
  const [navDirection, setNavDirection] = useState<1 | -1>(1);
  const [battleGlitchSeq, setBattleGlitchSeq] = useState(0);
  const [showBattleOverrideFlash, setShowBattleOverrideFlash] = useState(false);
  const [deckSubTab, setDeckSubTab] = useState<DeckSubTab>('cards');
  const [marketSubTab, setMarketSubTab] = useState<MarketSubTab>('store');
  const [marketFilter, setMarketFilter] = useState<MarketFilter>('all');
  const [tabBounceKey, setTabBounceKey] = useState<Record<DashboardTab, number>>({
    home: 0,
    story: 0,
    battle: 0,
    deck: 0,
    market: 0,
  });

  // Interactive Modal / Tooltip States
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showDailyModal, setShowDailyModal] = useState(false);
  const [showStoriesModal, setShowStoriesModal] = useState(false);
  const [storiesInitialTab, setStoriesInitialTab] = useState<'scenarios' | 'fables'>('fables');
  const [activeStorySceneChapterId, setActiveStorySceneChapterId] = useState<string | null>(null);
  const [activeStorySceneMode, setActiveStorySceneMode] = useState<'story' | 'epilogue'>('story');
  const [showXpTooltip, setShowXpTooltip] = useState(false);
  const [showLedgerModal, setShowLedgerModal] = useState(false);
  const [showCardZoom, setShowCardZoom] = useState(false);

  useEffect(() => {
    if (openStoriesSeq > 0) {
      setActiveTab('story');
    }
  }, [openStoriesSeq]);

  useEffect(() => {
    if (pendingEpilogueChapterId) {
      setActiveTab('story');
      setActiveStorySceneMode('epilogue');
      setActiveStorySceneChapterId(pendingEpilogueChapterId);
      onConsumePendingEpilogue?.();
    }
  }, [pendingEpilogueChapterId, onConsumePendingEpilogue]);

  // Skill Card Detail + Sell/Gift Modal (for Pack inspection)
  const [selectedDeckCard, setSelectedDeckCard] = useState<SkillCardData | null>(null);
  const [deckActionNotice, setDeckActionNotice] = useState<string | null>(null);
  const [cardInspectAction, setCardInspectAction] = useState<'none' | 'sell' | 'gift'>('none');
  const [sellAskingPrice, setSellAskingPrice] = useState('150');
  const [giftRecipient, setGiftRecipient] = useState('Rift_Inquisitor');

  // Nebula / Allies State
  const [allies, setAllies] = useState<Ally[]>(INITIAL_ALLIES);
  const [showAlliesModal, setShowAlliesModal] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [invitePlayerId, setInvitePlayerId] = useState('');

  const xpPerLevel = Math.max(20, Math.round(engineConfig.xpPerLevel || XP_PER_LEVEL));
  const combatPreview = computeCombatStatsPreview(character.stats, engineConfig);
  const parallax = useParallax(10, true);

  const handleInviteSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = invitePlayerId.trim();
      if (!trimmed) return;
      triggerHapticImpact('medium');
      const cleanName = trimmed.replace(/^@/, '');
      const initials = cleanName.slice(0, 2).toUpperCase();
      setAllies((prev) => [
        {
          id: `ally-${Date.now()}`,
          name: cleanName,
          title: 'Star Stream Pact',
          initials,
          status: 'Invited',
          accent: 'from-emerald-500/40 to-teal-900/60',
        },
        ...prev,
      ]);
      setInvitePlayerId('');
      setShowInviteModal(false);
    },
    [invitePlayerId]
  );

  const handleSelectTab = useCallback(
    (tab: DashboardTab) => {
      triggerHapticImpact('medium');
      setShowXpTooltip(false);
      setTabBounceKey((prev) => ({
        ...prev,
        [tab]: prev[tab] + 1,
      }));

      if (tab !== activeTab) {
        setNavDirection(TAB_ORDER[tab] >= TAB_ORDER[activeTab] ? 1 : -1);
      }

      if (tab === 'battle' && activeTab !== 'battle') {
        setBattleGlitchSeq((n) => n + 1);
        setShowBattleOverrideFlash(true);
        window.setTimeout(() => {
          setShowBattleOverrideFlash(false);
        }, 420);
      }

      setActiveTab(tab);

      if (tab === 'market') {
        onRefreshListings();
      }
    },
    [activeTab, onRefreshListings]
  );

  const handleSetInDeck = useCallback(
    (card: SkillCardData) => {
      triggerHapticImpact('medium');
      const check = canToggleDeckCard({
        card,
        inventoryCards,
        activeDeckIds,
      });
      if (!check.ok) {
        setDeckActionNotice(check.error);
        return;
      }
      onToggleDeckCard(card.id);
      setDeckActionNotice(
        check.nextAction === 'remove'
          ? `${card.name} removed from active Deck.`
          : `${card.name} set in active Deck!`
      );
    },
    [activeDeckIds, inventoryCards, onToggleDeckCard]
  );

  const handleInspectPackCard = useCallback((card: SkillCardData) => {
    triggerHapticImpact('medium');
    setDeckActionNotice(null);
    setSelectedDeckCard(card);
  }, []);

  const shellBgClass = THEME_SHELL_BG[uiConfig.themePreset] ?? 'bg-black';

  return (
    <div
      data-testid="spatial-dashboard-root"
      style={{ perspective: '1200px' }}
      className="spatial-perspective-root font-ios h-[100dvh] bg-[#030408] text-white flex items-center justify-center sm:p-3 overflow-hidden relative"
    >
      {/* Full-Screen Cinematic Ruined Dungeon Sanctuary Backdrop with Slow Breathing Parallax Drift */}
      <motion.div
        aria-hidden="true"
        data-testid="dungeon-bg-layer"
        className="gpu-accelerated pointer-events-none fixed inset-0 z-0 overflow-hidden"
        style={{
          x: parallax.x,
          y: parallax.y,
          backgroundImage:
            'radial-gradient(ellipse at 24% 18%, rgba(109, 40, 217, 0.34) 0%, transparent 55%), radial-gradient(ellipse at 82% 76%, rgba(14, 165, 233, 0.22) 0%, transparent 52%), linear-gradient(180deg, #0b0518 0%, #05020c 100%)',
        }}
      >
        <img
          src="/src/assets/images/dungeon_ruins_bg_1796980850056.jpg"
          alt=""
          loading="eager"
          decoding="async"
          referrerPolicy="no-referrer"
          className="dungeon-breath-drift gpu-accelerated w-full h-full object-cover opacity-75"
        />
      </motion.div>

      {/* Heavy Cinematic Vignette (Inset Box-Shadow + Radial Edge Falloff) */}
      <div
        aria-hidden="true"
        data-testid="global-cinematic-vignette"
        className="cinematic-vignette pointer-events-none fixed inset-0 z-[1] bg-[#06020e]/38"
        style={{
          backgroundImage:
            'radial-gradient(ellipse at 50% 44%, transparent 18%, rgba(3,1,9,0.92) 90%)',
        }}
      />

      {/* Lightweight HTML5 Canvas Glowing Embers & Dust Particles */}
      {!activeStorySceneChapterId && <AmbientEmbersCanvas />}

      {/* CINEMATIC MOVIE LETTERBOX BARS (Top & Bottom aspect ratio matte) */}
      <div
        aria-hidden="true"
        data-testid="cinematic-letterbox-top"
        className="pointer-events-none fixed top-0 inset-x-0 h-2.5 sm:h-4 bg-black border-b border-white/10 z-[35]"
      />
      <div
        aria-hidden="true"
        data-testid="cinematic-letterbox-bottom"
        className="pointer-events-none fixed bottom-0 inset-x-0 h-2.5 sm:h-4 bg-black border-t border-white/10 z-[35]"
      />

      {/* SYSTEM OVERRIDE GLITCH FLASH (Triggered on BATTLE tab entry) */}
      {showBattleOverrideFlash && (
        <div
          key={`override-flash-${battleGlitchSeq}`}
          aria-hidden="true"
          className="system-override-flash gpu-accelerated pointer-events-none fixed inset-0 z-[140] bg-white flex flex-col items-center justify-center overflow-hidden"
        >
          <div className="w-full h-1 bg-black/90 mb-2" />
          <p className="font-crest text-3xl sm:text-5xl font-black italic uppercase tracking-[0.28em] text-black">
            SYSTEM OVERRIDE
          </p>
          <p className="font-mono text-xs font-black uppercase tracking-[0.3em] text-rose-700 mt-1">
            BATTLE LAYER ENGAGED
          </p>
          <div className="w-full h-1 bg-black/90 mt-2" />
        </div>
      )}

      {/* Responsive App Shell (Wide Spatial Stage on Desktop + Ergonomic Mobile) */}
      <div
        style={{ transformStyle: 'preserve-3d' }}
        className={`gpu-accelerated relative z-10 w-full max-w-[430px] md:max-w-[820px] lg:max-w-[1160px] xl:max-w-[1240px] h-[100dvh] sm:h-[min(860px,93dvh)] sm:rounded-[28px] sm:border sm:border-white/15 ${
          activeTab === 'home' ? 'bg-transparent' : shellBgClass
        } shadow-[0_32px_90px_rgba(0,0,0,0.95)] flex flex-col justify-between px-3 sm:px-6 pt-3.5 pb-3.5 sm:py-5 overflow-hidden`}
      >
        {/* TOP VIOLET GLASS HEADER BAR */}
        <header
          data-testid="gothic-top-header"
          className="relative z-30 flex items-center justify-between gap-2 px-3.5 sm:px-5 py-2 bg-[#1A0B2E]/85 backdrop-blur-md border border-white/20 border-t-white/35 shadow-[0_20px_50px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.16)] rounded-2xl shrink-0"
        >
          <GothicCornerBracket
            side="left"
            className="pointer-events-none absolute -left-0.5 inset-y-0 h-full w-5 opacity-85"
          />
          <GothicCornerBracket
            side="right"
            className="pointer-events-none absolute -right-0.5 inset-y-0 h-full w-5 opacity-85"
          />

          {/* Left: Silver-Ringed Profile Avatar & Contender Handle */}
          <motion.button
            type="button"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => {
              setShowXpTooltip(false);
              setShowProfileModal(true);
            }}
            aria-label="Open Contender Profile"
            className="relative z-10 flex items-center gap-2 min-w-0 cursor-pointer focus-visible:outline-none text-left"
          >
            <div className="w-9 h-9 rounded-full p-[2px] bg-gradient-to-b from-zinc-200/80 via-zinc-500/60 to-zinc-800 shadow-[0_2px_10px_rgba(0,0,0,0.85)] shrink-0">
              <div className="w-full h-full rounded-full overflow-hidden bg-gradient-to-br from-violet-900 via-[#15092b] to-black border border-black/80 flex items-center justify-center">
                <span className="font-crest text-[11px] font-black uppercase tracking-wider text-amber-200">
                  {username.slice(0, 2).toUpperCase() || 'KT'}
                </span>
              </div>
            </div>
            <div className="hidden sm:block min-w-0">
              <span className="block text-[9px] font-semibold uppercase tracking-[0.16em] text-white/55 leading-none truncate">
                {storyCampaign.hasPioneerTitle
                  ? `Pioneer · ${alignment.title || 'Contender'}`
                  : alignment.title || uiConfig.appTitle || 'THE TIDE'}
              </span>
              <span className="block mt-0.5 text-xs font-bold tracking-tight text-white truncate">
                {username}
              </span>
            </div>
          </motion.button>

          {/* Center: Glossy Dark-Obsidian Level Capsule */}
          <motion.button
            type="button"
            whileHover={{ y: [0, -2, 0] }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setShowXpTooltip((prev) => !prev)}
            aria-expanded={showXpTooltip}
            aria-label="Toggle XP details"
            className="relative z-10 overflow-hidden shrink-0 min-w-[78px] sm:min-w-[92px] h-9 px-4 rounded-full bg-gradient-to-b from-slate-700/55 via-slate-900/90 to-[#090b10] border border-zinc-300/35 border-t-zinc-100/50 shadow-[inset_0_1px_1px_rgba(255,255,255,0.28),0_4px_12px_rgba(0,0,0,0.85)] hover:border-cyan-300/60 transition-colors cursor-pointer flex items-center justify-center"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-2 top-0.5 h-2 rounded-full bg-gradient-to-b from-white/25 to-transparent"
            />
            <span className="relative z-10 text-xs font-black italic tracking-tight text-white tabular-nums whitespace-nowrap">
              Lv. {character.level}
            </span>
          </motion.button>

          {/* Right: Glossy Obsidian Dual-Coin Capsule + Optional Admin Card Forge */}
          <div className="relative z-10 flex items-center gap-1.5 shrink-0">
            {onOpenAdminPanel && (
              <button
                type="button"
                onClick={onOpenAdminPanel}
                data-testid="open-card-forge-btn"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/55 text-[10px] font-black uppercase tracking-wider text-amber-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Flame className="w-3 h-3 text-amber-300" aria-hidden="true" />
                <span className="hidden sm:inline">Card Forge</span>
                <span className="sm:hidden">Forge</span>
              </button>
            )}
            <motion.button
              type="button"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => {
                setShowXpTooltip(false);
                setShowLedgerModal(true);
              }}
              aria-label="Open Dokkaebi Ledger"
              className="group relative overflow-hidden shrink-0 min-w-[96px] sm:min-w-[116px] h-9 flex items-center justify-between gap-2 px-3 rounded-full bg-gradient-to-b from-slate-700/50 via-slate-900/90 to-[#090b10] border border-zinc-300/35 border-t-zinc-100/50 shadow-[inset_0_1px_1px_rgba(255,255,255,0.25),0_4px_12px_rgba(0,0,0,0.85)] hover:border-amber-300/65 transition-colors cursor-pointer"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-2 top-0.5 h-2 rounded-full bg-gradient-to-b from-white/20 to-transparent"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 -left-full w-full bg-gradient-to-r from-transparent via-white/30 to-transparent skew-x-[-20deg] group-hover:translate-x-[200%] transition-transform duration-700 ease-out"
              />
              <Coins className="relative z-10 w-4 h-4 text-zinc-200 shrink-0" aria-hidden="true" />
              <span className="relative z-10 text-xs font-black italic tracking-tight text-white tabular-nums whitespace-nowrap">
                {coins.toLocaleString()}
              </span>
            </motion.button>
          </div>
        </header>

        {/* ACTIVE GLOBAL SYSTEM EVENTS (ONLY WHEN DEPLOYED) */}
        {(() => {
          const activeEvents = getActiveSystemEvents(systemEvents);
          const hasBanner = Boolean(uiConfig.activeEventBanner?.trim());
          if (activeEvents.length === 0 && !hasBanner) return null;
          return (
            <div className="relative z-20 mt-2 space-y-1.5 shrink-0">
              {activeEvents.length > 0 && (
                <section
                  aria-label="Active System Event Buffs"
                  role="status"
                  data-testid="system-event-window"
                  style={{
                    boxShadow:
                      '0 0 22px rgba(34, 211, 238, 0.25), inset 0 1px 0 rgba(165, 243, 252, 0.35)',
                  }}
                  className="rounded-2xl border border-cyan-400/65 bg-gradient-to-br from-[#061829]/95 via-[#07111e]/95 to-[#100a24]/95 px-3.5 py-2 text-left"
                >
                  <div className="flex items-center justify-between gap-2 pb-1 mb-1 border-b border-cyan-400/20">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-black uppercase tracking-[0.16em] text-cyan-300">
                      <Sparkles className="w-3 h-3 text-cyan-300" aria-hidden="true" />
                      GLOBAL SYSTEM EVENT
                    </span>
                    <span className="font-mono text-[10px] font-bold text-amber-300 tabular-nums shrink-0">
                      {formatEventRemaining(activeEvents[0].expiresAt)}
                    </span>
                  </div>
                  {activeEvents.slice(0, 1).map((evt) => (
                    <div key={evt.id} className="flex items-center justify-between gap-2">
                      <p className="text-xs font-extrabold text-white truncate">
                        {evt.title} — <span className="font-normal text-cyan-100/80">{evt.description}</span>
                      </p>
                      <span className="shrink-0 font-mono text-[10px] font-black uppercase text-cyan-200 whitespace-nowrap">
                        {evt.effectType === 'double_pvm_coins'
                          ? `${evt.pvmCoinMultiplier ?? 2}X PVM`
                          : evt.effectType === 'vit_boost_20'
                            ? `+${evt.wilPercentBonus ?? 20}% WIL`
                            : 'ACTIVE'}
                      </span>
                    </div>
                  ))}
                </section>
              )}
              {hasBanner && (
                <div
                  role="status"
                  style={{ borderColor: uiConfig.primaryAccent }}
                  className="rounded-xl bg-white/10 border px-3 py-1.5 text-[11px] font-bold text-center text-white"
                >
                  {uiConfig.activeEventBanner}
                </div>
              )}
            </div>
          );
        })()}

        {/* LEVEL XP TOOLTIP POPOVER */}
        <AnimatePresence>
          {showXpTooltip && (
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.96 }}
              transition={{ duration: 0.16 }}
              className="absolute top-[60px] inset-x-4 sm:left-1/2 sm:-translate-x-1/2 sm:max-w-[360px] z-40 rounded-2xl bg-[#0b0d14]/98 border border-white/25 p-3.5 shadow-[0_16px_40px_rgba(0,0,0,0.9)]"
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
                  <span className="text-[11px] font-black uppercase tracking-[0.18em] text-white">
                    XP &amp; LEVEL PROGRESSION
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowXpTooltip(false)}
                  aria-label="Dismiss XP tooltip"
                  className="text-white/60 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
              <div className="flex items-baseline justify-between text-xs mb-1.5">
                <span className="text-white/75 font-medium">Current XP</span>
                <span className="font-black italic text-cyan-300 tabular-nums">
                  {xp.toLocaleString()} / {xpPerLevel} XP
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-white/15 overflow-hidden mb-2">
                <div
                  className="w-full h-full rounded-full bg-gradient-to-r from-cyan-400 to-white origin-left transition-transform duration-300"
                  style={{
                    transform: `scaleX(${Math.min(1, xp / xpPerLevel)})`,
                  }}
                />
              </div>
              <p className="text-[11px] text-white/70 leading-relaxed">
                Every <span className="font-bold text-white">{xpPerLevel} XP</span> levels up your character and grants{' '}
                <span className="font-bold text-cyan-300">
                  +{engineConfig.statPointsPerLevel} Stat Points
                </span>{' '}
                to allocate across PWR, SHD, GUI, or WIL.
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* MAIN ROUTE STAGE (4 CLEAN HIERARCHICAL SCREENS WITH INSTANT TRANSITIONS) */}
        <main
          className={`relative z-10 flex-1 min-h-0 flex flex-col overflow-hidden ${
            activeTab === 'home' ? 'py-1' : 'py-2.5'
          }`}
        >
            {/* ===================================================================== */}
            {/* 1. HOME TAB (Gothic Showcase Layout matching Attached Reference)      */}
            {/* ===================================================================== */}
            {activeTab === 'home' && (
              <HomeSpatialStage
                character={character}
                maxWil={combatPreview.maxWil}
                activeUnspentStatPoints={activeUnspentStatPoints}
                allies={allies}
                storyCampaign={storyCampaign}
                dailyScenarios={dailyScenarios}
                storyState={storyState}
                uiConfig={uiConfig}
                onInspectHero={() => setShowCardZoom(true)}
                onOpenAllies={() => setShowAlliesModal(true)}
                onOpenInvite={() => setShowInviteModal(true)}
                onContinueStory={(chapterId) => {
                  setActiveStorySceneMode('story');
                  onSelectChapter(chapterId);
                  setActiveStorySceneChapterId(chapterId);
                }}
                onFindMatch={() => {
                  playSoundEffect('whoosh');
                  onFindMatch();
                }}
                onHuntMonster={() => {
                  playSoundEffect('whoosh');
                  onHuntMonster();
                }}
                onOpenDailies={() => setShowDailyModal(true)}
                onOpenFables={() => {
                  setStoriesInitialTab('fables');
                  setShowStoriesModal(true);
                }}
                onOpenProfile={() => setShowProfileModal(true)}
              />
            )}

            {/* ===================================================================== */}
            {/* 2. STORY TAB (Linear Campaign Timeline Map + Global Race Ticker)       */}
            {/* ===================================================================== */}
            {activeTab === 'story' && (
              <StoryCampaignHub
                storyCampaign={storyCampaign}
                pioneers={storyPioneers}
                broadcasts={storyBroadcasts}
                giantFablesUnlocked={storyState.unlockedGiantStoryIds.length}
                giantFablesTotal={GIANT_STORIES.length}
                onContinueStory={(chapId) => {
                  setActiveStorySceneMode('story');
                  onSelectChapter(chapId);
                  setActiveStorySceneChapterId(chapId);
                }}
                onWatchEnding={(chapId) => {
                  setActiveStorySceneMode('epilogue');
                  onSelectChapter(chapId);
                  setActiveStorySceneChapterId(chapId);
                }}
                onOpenGiantFables={() => {
                  setStoriesInitialTab('fables');
                  setShowStoriesModal(true);
                }}
              />
            )}

            {/* ===================================================================== */}
            {/* 3. BATTLE TAB (Full-Screen Dimensional Portal Hub)                    */}
            {/* ===================================================================== */}
            {activeTab === 'battle' && (
              <DimensionalPortalHub
                activeDeckCount={activeDeckIds.length}
                equippedStigmasCount={stigmaState.equippedStigmaIds.length}
                maxEquippedStigmas={MAX_EQUIPPED_STIGMAS}
                pvmVictories={pvmVictories}
                findMatchLabel={uiConfig.findMatchLabel}
                pvmHuntLabel={uiConfig.pvmHuntLabel}
                onSelectPvP={onFindMatch}
                onSelectPvM={onHuntMonster}
              />
            )}

            {/* ===================================================================== */}
            {/* 3. DECK TAB (Separated into Sub-Tabs: SKILL CARDS & STIGMAS)          */}
            {/* ===================================================================== */}
            {activeTab === 'deck' && (
              <motion.section
                key="tab-deck"
                aria-label="Deck and Stigmas"
                variants={SPATIAL_TAB_CONTAINER_VARIANTS}
                initial="hidden"
                animate="visible"
                exit="exit"
                className="gpu-accelerated flex-1 min-h-0 flex flex-col gap-2.5"
              >
                {/* Top Sub-Tabs: SKILL CARDS | STIGMAS */}
                <motion.div
                  variants={SPATIAL_STAGGER_ITEM_VARIANTS}
                  className="flex items-center justify-between gap-2 shrink-0"
                >
                  <div
                    role="tablist"
                    aria-label="Deck Sub-Tabs"
                    className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-[#1A0B2E]/85 backdrop-blur-md border border-white/20 border-t border-t-white/30 shadow-[0_20px_50px_rgba(0,0,0,0.75)] w-full max-w-[380px]"
                  >
                    {(
                      [
                        { id: 'cards', label: 'SKILL CARDS', count: `${activeDeckIds.length} Eq` },
                        {
                          id: 'stigmas',
                          label: 'STIGMAS',
                          count: `${stigmaState.equippedStigmaIds.length}/${MAX_EQUIPPED_STIGMAS}`,
                        },
                      ] as const
                    ).map(({ id, label, count }) => {
                      const active = deckSubTab === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => {
                            triggerHapticImpact('medium');
                            setDeckSubTab(id);
                          }}
                          className={`relative min-h-[36px] px-3 rounded-xl text-[11px] font-black uppercase tracking-[0.14em] flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                            active ? 'text-black' : 'text-white/70 hover:text-white'
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="deck-subtab-pill"
                              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                              className="absolute inset-0 rounded-xl bg-white shadow-md"
                            />
                          )}
                          <span className="relative z-10">{label}</span>
                          <span
                            className={`relative z-10 font-mono text-[10px] tabular-nums ${
                              active ? 'text-slate-700' : 'text-cyan-300'
                            }`}
                          >
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <span className="hidden md:block font-mono text-[10px] uppercase tracking-[0.18em] text-white/45 shrink-0">
                    {deckSubTab === 'cards'
                      ? `${inventoryCards.length} Skill Cards in Vault`
                      : `${stigmaState.unlockedStigmaIds.length}/${STIGMA_CATALOG.length} Seals Unlocked`}
                  </span>
                </motion.div>

                {/* Sub-Tab Animated Content */}
                <motion.div
                  variants={SPATIAL_STAGGER_ITEM_VARIANTS}
                  className="flex-1 min-h-0 flex flex-col"
                >
                    {deckSubTab === 'cards' ? (
                      <motion.div
                        key="deck-sub-cards"
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.16 }}
                        className="flex-1 min-h-0 flex flex-col"
                      >
                        <DeckVault
                          embedded
                          inventoryCards={inventoryCards}
                          activeDeckIds={activeDeckIds}
                          customCategories={customCategories}
                          recentGifts={recentGifts}
                          storyState={storyState}
                          coins={coins}
                          engineConfig={engineConfig}
                          allies={allies.map((a) => ({ id: a.id, name: a.name }))}
                          onToggleDeckCard={onToggleDeckCard}
                          onUpgradeSkillCard={onUpgradeSkillCard}
                          onSellCardToMarket={onSellCardToMarket}
                          onGiftCardToAlly={onGiftCardToAlly}
                          onHuntMonster={onHuntMonster}
                        />
                      </motion.div>
                    ) : (
                      <motion.div
                        key="deck-sub-stigmas"
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.16 }}
                        className="flex-1 min-h-0 flex flex-col"
                      >
                        <StigmaSanctuaryModal
                          embedded
                          stigmaState={stigmaState}
                          onToggleEquip={onToggleEquipStigma}
                        />
                      </motion.div>
                    )}
                </motion.div>
              </motion.section>
            )}

            {/* ===================================================================== */}
            {/* 4. MARKET TAB (Packs & Characters + P2P Exchange)                     */}
            {/* ===================================================================== */}
            {activeTab === 'market' && (
              <motion.section
                key="tab-market"
                aria-label="Market and Exchange"
                variants={SPATIAL_TAB_CONTAINER_VARIANTS}
                initial="hidden"
                animate="visible"
                exit="exit"
                className="gpu-accelerated flex-1 min-h-0 flex flex-col gap-2.5"
              >
                {/* Market Sub-Tab Switcher: PACKS & HEROES | P2P EXCHANGE */}
                <motion.div
                  variants={SPATIAL_STAGGER_ITEM_VARIANTS}
                  className="flex items-center justify-between gap-2 shrink-0"
                >
                  <div
                    role="tablist"
                    aria-label="Market Sections"
                    className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-[#1A0B2E]/85 backdrop-blur-md border border-white/20 border-t border-t-white/30 shadow-[0_20px_50px_rgba(0,0,0,0.75)] w-full max-w-[380px]"
                  >
                    {(
                      [
                        { id: 'store', label: 'PACKS & HEROES' },
                        { id: 'exchange', label: 'P2P EXCHANGE' },
                      ] as const
                    ).map(({ id, label }) => {
                      const active = marketSubTab === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => {
                            triggerHapticImpact('medium');
                            setMarketSubTab(id);
                            if (id === 'exchange') onRefreshListings();
                          }}
                          className={`relative min-h-[36px] px-3 rounded-xl text-[11px] font-black uppercase tracking-[0.12em] flex items-center justify-center transition-colors cursor-pointer whitespace-nowrap ${
                            active ? 'text-black' : 'text-white/70 hover:text-white'
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="market-subtab-pill"
                              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                              className="absolute inset-0 rounded-xl bg-amber-300 shadow-md"
                            />
                          )}
                          <span
                            className={`relative z-10 ${
                              active ? 'text-slate-950' : 'text-white/85'
                            }`}
                          >
                            {label}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <span className="hidden md:block font-mono text-[10px] uppercase tracking-[0.18em] text-amber-300/80 shrink-0 tabular-nums">
                    Balance: {coins.toLocaleString()} Coins
                  </span>
                </motion.div>

                {/* Market Sub-Tab Views */}
                <motion.div
                  variants={SPATIAL_STAGGER_ITEM_VARIANTS}
                  className="flex-1 min-h-0 flex flex-col"
                >
                    {marketSubTab === 'store' ? (
                      <motion.div
                        key="market-sub-store"
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.16 }}
                        className="flex-1 min-h-0 flex flex-col gap-3 overflow-y-auto no-scrollbar pb-2"
                      >
                        <div
                          role="tablist"
                          aria-label="Store categories"
                          className="grid grid-cols-4 gap-1 p-1 rounded-2xl bg-white/[0.06] border border-white/15 shrink-0 max-w-[460px]"
                        >
                          {(
                            [
                              { id: 'all', label: 'All' },
                              { id: 'packs', label: 'Skill Pack' },
                              { id: 'characters', label: 'Characters' },
                              { id: 'custom', label: 'Custom' },
                            ] as const
                          ).map(({ id, label }) => {
                            const isSelected = marketFilter === id;
                            return (
                              <button
                                key={id}
                                type="button"
                                role="tab"
                                aria-selected={isSelected}
                                onClick={() => setMarketFilter(id)}
                                className={`min-h-[32px] px-1.5 rounded-xl text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                                  isSelected
                                    ? 'bg-white text-black'
                                    : 'text-white/65 hover:text-white'
                                }`}
                              >
                                {label}
                              </button>
                            );
                          })}
                        </div>

                        <div
                          className={
                            marketFilter === 'all'
                              ? 'grid grid-cols-1 lg:grid-cols-[400px_1fr] gap-4 items-start'
                              : 'space-y-4'
                          }
                        >
                          {(marketFilter === 'all' || marketFilter === 'packs') && (
                            <PackOpening
                              onRipPack={onOpenPack}
                              onInspectCard={handleInspectPackCard}
                            />
                          )}

                          {(marketFilter === 'all' ||
                            marketFilter === 'characters' ||
                            marketFilter === 'custom') && (
                            <CharacterStoreSection
                              coins={coins}
                              ownedIds={ownedCharacterIds}
                              customCharacters={customCharacters}
                              progressByCharacter={progressByCharacter}
                              activeCharacterId={character.id}
                              customStatPool={engineConfig.customStatPool}
                              showCatalog={
                                marketFilter === 'all' || marketFilter === 'characters'
                              }
                              showCustomForge={
                                marketFilter === 'all' || marketFilter === 'custom'
                              }
                              onPurchaseCharacter={onPurchaseCharacter}
                              onEquipCharacter={onEquipCharacter}
                              onCreateCustomCharacter={onCreateCustomCharacter}
                            />
                          )}
                        </div>
                      </motion.div>
                    ) : (
                      <motion.div
                        key="market-sub-exchange"
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.16 }}
                        className="flex-1 min-h-0 flex flex-col"
                      >
                        <ExchangeSection
                          coins={coins}
                          marketFeeRate={engineConfig.marketFeeRate}
                          inventoryCards={inventoryCards}
                          marketListings={marketListings}
                          recentGifts={recentGifts}
                          isLoadingListings={isLoadingListings}
                          buyingListingId={buyingListingId}
                          marketNotice={marketNotice}
                          allyNames={allies.map((a) => a.name)}
                          onBack={() => setMarketSubTab('store')}
                          onRefreshListings={onRefreshListings}
                          onBuyListing={onBuyListing}
                          onNegotiateListing={onNegotiateListing}
                          onAcceptIncomingOffer={onAcceptIncomingOffer}
                          onDeclineIncomingOffer={onDeclineIncomingOffer}
                          onCancelPlayerListing={onCancelPlayerListing}
                          onSellCardToMarket={onSellCardToMarket}
                          onGiftCardToAlly={onGiftCardToAlly}
                        />
                      </motion.div>
                    )}
                </motion.div>
              </motion.section>
            )}
        </main>

        {/* ORNATE 5-TAB BOTTOM NAVIGATION DOCK (HOME, STORY, BATTLE, DECK, MARKET) */}
        <div className="relative z-30 flex justify-center pt-1.5 shrink-0">
          <nav
            aria-label="Primary Navigation"
            data-testid="gothic-bottom-dock"
            className="gpu-accelerated w-full max-w-[500px] bg-[#1A0B2E]/88 backdrop-blur-md border border-white/20 border-t-white/35 shadow-[0_-12px_40px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.16)] rounded-2xl px-1.5 py-1"
          >
            <ul className="grid grid-cols-5 gap-1">
              {(
                [
                  { id: 'home', label: 'HOME', Icon: CastleKeepIcon },
                  { id: 'story', label: 'STORY', Icon: StoryChronicleIcon },
                  { id: 'battle', label: 'BATTLE', Icon: CrossedSwordsIcon },
                  { id: 'deck', label: 'DECK', Icon: FannedCardsIcon },
                  { id: 'market', label: 'MARKET', Icon: TreasureChestIcon },
                ] as const
              ).map(({ id, label, Icon }) => {
                const isActive = activeTab === id;
                return (
                  <li key={id} className="relative">
                    <button
                      type="button"
                      onClick={() => handleSelectTab(id)}
                      aria-label={label}
                      aria-current={isActive ? 'page' : undefined}
                      className={`relative w-full min-h-[50px] px-1 py-1 rounded-xl flex flex-col items-center justify-center gap-0.5 cursor-pointer focus-visible:outline-none transition-colors ${
                        isActive
                          ? id === 'battle'
                            ? 'text-rose-200'
                            : id === 'story'
                              ? 'text-cyan-200'
                              : 'text-amber-100'
                          : 'text-white/50 hover:text-white/85'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="liquid-tab-active-pill"
                          transition={{
                            type: 'spring',
                            stiffness: 420,
                            damping: 30,
                          }}
                          style={{
                            boxShadow:
                              id === 'battle'
                                ? 'inset 0 1px 0 rgba(253,164,175,0.45), 0 0 20px rgba(244,63,94,0.38)'
                                : id === 'story'
                                  ? 'inset 0 1px 0 rgba(165,243,252,0.45), 0 0 20px rgba(34,211,238,0.38)'
                                  : 'inset 0 1px 0 rgba(253,230,138,0.45), 0 0 20px rgba(217,119,6,0.36)',
                          }}
                          className={`absolute inset-0 rounded-xl border ${
                            id === 'battle'
                              ? 'bg-gradient-to-b from-rose-600/30 via-rose-950/45 to-black/75 border-rose-400/65'
                              : id === 'story'
                                ? 'bg-gradient-to-b from-cyan-500/25 via-cyan-950/40 to-black/75 border-cyan-300/65'
                                : 'bg-gradient-to-b from-amber-500/20 via-amber-950/35 to-black/75 border-amber-300/65'
                          }`}
                        />
                      )}

                      <motion.div
                        key={`${id}-${tabBounceKey[id]}`}
                        initial={false}
                        animate={
                          tabBounceKey[id] > 0
                            ? { y: [0, -4, 0], scale: [1, 1.14, 1] }
                            : { y: 0, scale: 1 }
                        }
                        transition={{
                          duration: 0.26,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        className="relative z-10 flex flex-col items-center justify-center gap-0.5"
                      >
                        <Icon active={isActive} className="w-6 h-6" />
                        <span className="font-mono text-[8.5px] font-black tracking-[0.12em] leading-none whitespace-nowrap">
                          {label}
                        </span>
                      </motion.div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        {/* MODAL 1: PLAYER FULL PROFILE & WEEKLY BIOGRAPHY */}
        <AnimatePresence>
          {showProfileModal && (
            <PlayerProfile
              username={username}
              character={character}
              wins={wins}
              losses={losses}
              winRate={winRate}
              xp={xp}
              xpPerLevel={xpPerLevel}
              pvmVictories={pvmVictories}
              activeUnspentStatPoints={activeUnspentStatPoints}
              alignment={alignment}
              weeklyBiography={weeklyBiography}
              storyState={storyState}
              onOpenStories={() => setShowStoriesModal(true)}
              onRefreshBiography={onRefreshBiography}
              onOpenStatUpgrade={() => {
                setShowProfileModal(false);
                setShowCardZoom(true);
              }}
              onClose={() => setShowProfileModal(false)}
            />
          )}
        </AnimatePresence>

        {/* MODAL 1C: STORIES & FABLES ARCHIVE */}
        <AnimatePresence>
          {showStoriesModal && (
            <StoriesModal
              storyState={storyState}
              storyCampaign={storyCampaign}
              initialTab={storiesInitialTab}
              onSelectChapter={onSelectChapter}
              onStepScene={onStepScene}
              onSelectStoryChoice={onSelectStoryChoice}
              onToggleReaderFont={onToggleReaderFont}
              onLaunchStoryBattle={(chapterId) => {
                setShowStoriesModal(false);
                onLaunchStoryBattle(chapterId);
              }}
              onForgeGiantStory={onForgeGiantStory}
              onClose={() => setShowStoriesModal(false)}
            />
          )}
        </AnimatePresence>

        {/* FULL-SCREEN SPATIAL CINEMA STORY ENGINE */}
        <AnimatePresence>
          {activeStorySceneChapterId && (
            <StoryScene
              chapterId={activeStorySceneChapterId}
              storyCampaign={storyCampaign}
              playerCoins={coins}
              initialMode={activeStorySceneMode}
              onSelectChapter={(id) => {
                setActiveStorySceneMode('story');
                onSelectChapter(id);
                setActiveStorySceneChapterId(id);
              }}
              onStepScene={onStepScene}
              onSelectStoryChoice={onSelectStoryChoice}
              onToggleReaderFont={onToggleReaderFont}
              onLaunchStoryBattle={(chapId) => {
                setActiveStorySceneChapterId(null);
                onLaunchStoryBattle(chapId);
              }}
              onEpilogueComplete={onEpilogueComplete}
              onClose={() => {
                setActiveStorySceneChapterId(null);
                setActiveStorySceneMode('story');
              }}
            />
          )}
        </AnimatePresence>

        {/* MODAL 1B: DAILY SCENARIOS PANEL */}
        <AnimatePresence>
          {showDailyModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[115] bg-black/92 flex items-center justify-center px-3.5"
              onClick={() => setShowDailyModal(false)}
              role="dialog"
              aria-modal="true"
              aria-label="Daily Scenarios"
            >
              <motion.div
                initial={{ scale: 0.92, opacity: 0, y: 10 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.92, opacity: 0, y: 10 }}
                transition={{ type: 'spring', stiffness: 360, damping: 26 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-[366px] rounded-3xl bg-[#1A0B2E]/92 backdrop-blur-md border border-white/20 p-4 text-white shadow-[0_20px_50px_rgba(0,0,0,0.9),0_0_32px_rgba(34,211,238,0.2)]"
              >
                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/15">
                  <button
                    type="button"
                    onClick={() => setShowDailyModal(false)}
                    aria-label="Back from Daily Scenarios"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 border border-white/20 text-[11px] font-bold uppercase tracking-wider text-white hover:bg-white/20 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    Back
                  </button>
                  <div className="text-right">
                    <h3 className="font-mono text-xs font-black uppercase tracking-[0.18em] text-cyan-200">
                      DAILY SCENARIOS
                    </h3>
                    <p className="font-mono text-[9px] text-white/50">
                      Cycle: {dailyScenarios.dateKey} · Cleared Total: {dailyScenarios.completedTotal}
                    </p>
                  </div>
                </div>

                <div className="mt-3 space-y-2.5">
                  {dailyScenarios.tasks.map((task) => {
                    const pct = Math.min(100, Math.round((task.progress / task.target) * 100));
                    const isReady = !task.claimed && task.progress >= task.target;
                    return (
                      <div
                        key={task.id}
                        className={`rounded-2xl p-3 border ${
                          task.claimed
                            ? 'bg-emerald-950/25 border-emerald-400/35'
                            : isReady
                              ? 'bg-amber-950/25 border-amber-400/55'
                              : 'bg-white/[0.04] border-white/15'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span className="font-mono text-[9px] font-black uppercase tracking-[0.14em] text-cyan-300">
                              {task.code}
                            </span>
                            <h4 className="text-xs font-black text-white leading-tight">
                              {task.title}
                            </h4>
                            <p className="mt-0.5 text-[11px] text-white/70">
                              {task.description}
                            </p>
                          </div>
                          {task.claimed ? (
                            <span className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-black uppercase">
                              <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                              Cleared
                            </span>
                          ) : isReady ? (
                            <button
                              type="button"
                              onClick={() => onClaimDailyScenario(task.id)}
                              className="shrink-0 px-3 py-1.5 rounded-full bg-amber-400 hover:bg-amber-300 text-black text-[10px] font-black uppercase tracking-wider cursor-pointer"
                            >
                              Claim
                            </button>
                          ) : (
                            <span className="shrink-0 font-mono text-[10px] font-bold text-white/65 tabular-nums">
                              {task.progress}/{task.target}
                            </span>
                          )}
                        </div>

                        <div className="mt-2 flex items-center justify-between gap-2">
                          <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
                            <div
                              className={`w-full h-full rounded-full origin-left transition-transform duration-300 ${
                                task.claimed
                                  ? 'bg-emerald-400'
                                  : isReady
                                    ? 'bg-amber-400'
                                    : 'bg-cyan-400'
                              }`}
                              style={{ transform: `scaleX(${pct / 100})` }}
                            />
                          </div>
                          <span className="shrink-0 font-mono text-[9px] font-bold text-amber-300 tabular-nums">
                            +{task.rewardCoins}C · +{task.rewardXp}XP
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* MODAL 2: DOKKAEBI LEDGER (COIN GAINS & TAXES PAID) */}
        <AnimatePresence>
          {showLedgerModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[115] bg-black/92 flex items-center justify-center px-4"
              onClick={() => setShowLedgerModal(false)}
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0, y: 12 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.9, opacity: 0, y: 12 }}
                transition={{ type: 'spring', stiffness: 360, damping: 26 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-[356px] rounded-3xl bg-[#1A0B2E]/92 backdrop-blur-md border border-white/20 p-5 text-white shadow-[0_20px_50px_rgba(0,0,0,0.9)]"
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <button
                    type="button"
                    onClick={() => setShowLedgerModal(false)}
                    aria-label="Back from Dokkaebi Ledger"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 border border-white/20 text-[11px] font-bold uppercase tracking-wider text-white hover:bg-white/20 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    Back
                  </button>
                  <div className="flex items-center gap-1.5">
                    <Coins className="w-4 h-4 text-amber-400" aria-hidden="true" />
                    <h3 className="text-xs font-black uppercase tracking-[0.16em] text-white">
                      DOKKAEBI LEDGER
                    </h3>
                  </div>
                </div>

                <div className="mb-3 rounded-2xl bg-white/5 border border-white/15 px-3.5 py-2.5 flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-white/60">
                    Current Balance
                  </span>
                  <span className="text-base font-black italic text-amber-300 tabular-nums">
                    {coins.toLocaleString()} Coins
                  </span>
                </div>

                <div className="space-y-2 max-h-[260px] overflow-y-auto pr-0.5">
                  {DOKKAEBI_LEDGER.map((entry) => (
                    <div
                      key={entry.id}
                      className="rounded-xl bg-white/[0.04] border border-white/10 px-3 py-2 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white truncate">
                          {entry.label}
                        </p>
                        <p className="text-[10px] text-white/45">{entry.time}</p>
                      </div>
                      <span
                        className={`text-xs font-black italic tabular-nums shrink-0 ${
                          entry.isTax ? 'text-red-400' : 'text-emerald-300'
                        }`}
                      >
                        {entry.amount}
                      </span>
                    </div>
                  ))}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* MODAL 3: FULL-SCREEN CHARACTER CARD ZOOM WITH LORE & STATS */}
        <AnimatePresence>
          {showCardZoom && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[115] bg-black/95 flex flex-col items-center justify-center px-5 py-6 overflow-y-auto"
              onClick={() => setShowCardZoom(false)}
            >
              <motion.div
                initial={{ scale: 0.84, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.88, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-[356px] flex flex-col items-center"
              >
                <div className="sticky top-0 z-20 w-full flex items-center justify-between gap-2 mb-3 py-1 bg-black/92 rounded-full px-2 border border-white/15">
                  <button
                    type="button"
                    onClick={() => setShowCardZoom(false)}
                    aria-label="Back from card inspect"
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-[11px] font-bold uppercase tracking-wider text-white hover:bg-white/25 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    Back
                  </button>
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white/75 pr-2">
                    CONTENDER ARCHIVE
                  </span>
                </div>

                {/* Enlarged Interactive 3D Tilt Character Card */}
                <div className="w-[240px]">
                  <CharacterCard character={character} stats={character.stats} />
                </div>

                {/* Full Lore, Owned Switcher & All 6 Stats Panel */}
                <div className="mt-4 w-full rounded-2xl bg-[#1A0B2E]/92 backdrop-blur-md border border-white/20 p-4 text-left shadow-[0_20px_50px_rgba(0,0,0,0.9)]">
                  <div className="flex items-baseline justify-between gap-2 mb-1">
                    <h3 className="font-crest text-lg font-extrabold uppercase tracking-wider text-white">
                      {character.name}
                    </h3>
                    <span className="text-[11px] font-black italic text-red-400 shrink-0">
                      PRIMARY: {character.primaryType}
                    </span>
                  </div>
                  {character.title && (
                    <p className="text-[11px] font-semibold text-white/60 mb-1.5">
                      {character.title}
                      {character.isCustom ? ' · Custom Card' : ''}
                    </p>
                  )}
                  <p className="text-xs text-white/75 leading-relaxed mb-3">
                    {character.lore ??
                      'A Star Stream contender ready to enter tactical scenario duels.'}
                  </p>
                  <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-white/15 mb-2">
                    <span className="text-[10px] font-black uppercase tracking-[0.16em] text-white/65">
                      Lv. {character.level} Attributes
                    </span>
                    <span className="text-[10px] font-black uppercase tracking-wider text-amber-300 tabular-nums">
                      Stat Points: {activeUnspentStatPoints}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs tabular-nums">
                    {STAT_KEYS.map((statKey) => {
                      const label = statKey.toUpperCase();
                      const val = character.stats[statKey];
                      return (
                        <div
                          key={statKey}
                          className="rounded-lg bg-black/50 border border-white/10 px-2.5 py-1.5 flex items-center justify-between gap-1"
                        >
                          <span className="text-[10px] font-bold text-white/55">
                            {label}
                          </span>
                          <div className="flex items-center gap-1">
                            <span className="font-black italic text-white">
                              {val}
                            </span>
                            {activeUnspentStatPoints > 0 && (
                              <button
                                type="button"
                                onClick={() =>
                                  onUpgradeCharacterStat(character.id, statKey)
                                }
                                aria-label={`Upgrade ${label}`}
                                className="w-5 h-5 rounded-md bg-amber-400 text-black flex items-center justify-center hover:bg-amber-300 cursor-pointer"
                              >
                                <Plus className="w-3 h-3" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Live Engine Combat Stat Impact */}
                  <div className="mt-2.5 rounded-xl bg-black/50 border border-cyan-400/20 px-2.5 py-2 grid grid-cols-3 gap-x-2 gap-y-1 text-[10px] tabular-nums">
                    <span className="text-white/65">
                      WILL <strong className="text-emerald-300">{combatPreview.maxWil}</strong>
                    </span>
                    <span className="text-white/65">
                      PWR <strong className="text-red-300">{combatPreview.clashPower}</strong>
                    </span>
                    <span className="text-white/65">
                      SHD <strong className="text-sky-300">{combatPreview.shieldPower}</strong>
                    </span>
                    <span className="text-white/65">
                      TRAP <strong className="text-purple-300">{combatPreview.trapPotency}</strong>
                    </span>
                    <span className="text-white/65">
                      FLEE{' '}
                      <strong className="text-fuchsia-300">
                        {Math.round(combatPreview.fleeChance * 100)}%
                      </strong>
                    </span>
                  </div>

                  {allOwnedCharacters.length > 1 && (
                    <div className="mt-3 pt-2.5 border-t border-white/15">
                      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/55 mb-2">
                        Switch Owned Contender
                      </p>
                      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                        {allOwnedCharacters.map((ownedChar) => {
                          const isCurrent = ownedChar.id === character.id;
                          return (
                            <button
                              key={ownedChar.id}
                              type="button"
                              onClick={() => onEquipCharacter(ownedChar.id)}
                              className={`shrink-0 px-3 py-1.5 rounded-full text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                                isCurrent
                                  ? 'bg-white text-black'
                                  : 'bg-white/10 border border-white/20 text-white/80 hover:bg-white/20'
                              }`}
                            >
                              {ownedChar.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* MODAL 4A: NEBULA ALLIES ROSTER (Mobile Quick Drawer) */}
        <AnimatePresence>
          {showAlliesModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[114] bg-black/88 flex items-center justify-center px-4"
              onClick={() => setShowAlliesModal(false)}
            >
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-label="Nebula Allies Roster"
                initial={{ scale: 0.92, opacity: 0, y: 12 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.92, opacity: 0, y: 12 }}
                transition={{ type: 'spring', stiffness: 360, damping: 26 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-[360px] rounded-3xl bg-[#1A0B2E]/92 backdrop-blur-md border border-white/20 border-t-white/35 p-4 text-white shadow-[0_20px_50px_rgba(0,0,0,0.9)]"
              >
                <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-white/10">
                  <div>
                    <h3 className="font-mono text-xs font-black uppercase tracking-[0.18em] text-cyan-200">
                      Nebula Allies
                    </h3>
                    <p className="text-[11px] text-white/55">
                      Sworn Star Stream pact companions
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAlliesModal(false)}
                    aria-label="Close Nebula Allies"
                    className="w-8 h-8 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-white hover:bg-white/20 cursor-pointer"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="space-y-2 mb-3.5">
                  {allies.map((ally) => (
                    <div
                      key={ally.id}
                      className="rounded-xl bg-black/50 border border-white/10 p-2.5 flex items-center justify-between gap-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-full overflow-hidden border border-white/30 bg-gradient-to-br ${ally.accent} flex items-center justify-center shrink-0`}
                        >
                          <span className="font-crest text-xs font-black text-white">
                            {ally.initials}
                          </span>
                        </div>
                        <span className="text-xs font-bold text-white truncate">
                          {ally.name}
                        </span>
                      </div>
                      <span
                        className={`text-[10px] font-mono font-bold shrink-0 ${
                          ally.status === 'Online'
                            ? 'text-emerald-300'
                            : ally.status === 'In Duel'
                              ? 'text-rose-300'
                              : ally.status === 'Invited'
                                ? 'text-amber-300'
                                : 'text-white/45'
                        }`}
                      >
                        {ally.status}
                      </span>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setShowAlliesModal(false);
                    setShowInviteModal(true);
                  }}
                  className="w-full min-h-[40px] rounded-xl bg-white text-black text-xs font-black uppercase tracking-[0.16em] inline-flex items-center justify-center gap-1.5 hover:bg-zinc-200 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                  Invite Ally to Nebula
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* MODAL 4: INVITE ALLY TO NEBULA */}
        <AnimatePresence>
          {showInviteModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[115] bg-black/92 flex items-center justify-center px-4"
              onClick={() => setShowInviteModal(false)}
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0, y: 12 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.9, opacity: 0, y: 12 }}
                transition={{ type: 'spring', stiffness: 360, damping: 26 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-[348px] rounded-3xl bg-[#1A0B2E]/92 backdrop-blur-md border border-white/20 p-5 text-white shadow-[0_24px_60px_rgba(0,0,0,0.95)]"
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <UserPlus className="w-4 h-4 text-cyan-300" aria-hidden="true" />
                    <h3 className="text-xs font-black uppercase tracking-[0.2em] text-white">
                      INVITE ALLY TO NEBULA
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowInviteModal(false)}
                    aria-label="Close invite ally modal"
                    className="w-8 h-8 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-white hover:bg-white/20 cursor-pointer"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                <p className="text-xs text-white/65 leading-relaxed mb-3">
                  Enter a Contender&apos;s Player ID or Nebula handle to dispatch a Star Stream pact invitation.
                </p>

                <form onSubmit={handleInviteSubmit} className="space-y-3">
                  <input
                    type="text"
                    value={invitePlayerId}
                    onChange={(e) => setInvitePlayerId(e.target.value)}
                    placeholder="Player ID (e.g. Kim_Dokja#4951)"
                    autoFocus
                    className="w-full rounded-xl bg-black/70 border border-white/25 px-3.5 py-2.5 text-xs font-mono text-white placeholder:text-white/35 focus:outline-none focus:border-white"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowInviteModal(false)}
                      className="flex-1 py-2.5 rounded-xl bg-white/10 border border-white/20 text-[11px] font-bold uppercase tracking-[0.16em] text-white/80 hover:bg-white/15 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={!invitePlayerId.trim()}
                      className="flex-1 py-2.5 rounded-xl bg-white text-black text-[11px] font-black uppercase tracking-[0.18em] hover:bg-zinc-200 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      Send Invite
                    </button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* MODAL 6: SKILL CARD DETAIL INSPECTOR (EQUIP, SELL ON MARKET, OR GIFT) */}
        <AnimatePresence>
          {selectedDeckCard && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[135] bg-black/92 flex items-center justify-center px-4 py-5 overflow-y-auto"
              onClick={() => {
                setSelectedDeckCard(null);
                setDeckActionNotice(null);
                setCardInspectAction('none');
              }}
            >
              <motion.div
                initial={{ scale: 0.88, opacity: 0, y: 14 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.9, opacity: 0, y: 14 }}
                transition={{ type: 'spring', stiffness: 340, damping: 26 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-[356px] max-h-[92vh] overflow-y-auto no-scrollbar rounded-3xl bg-[#1A0B2E]/92 backdrop-blur-md border border-white/20 p-5 text-white shadow-[0_28px_70px_rgba(0,0,0,0.95)] flex flex-col items-center"
              >
                <div className="w-full flex items-center justify-between gap-2 mb-3">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDeckCard(null);
                      setDeckActionNotice(null);
                      setCardInspectAction('none');
                    }}
                    aria-label="Back from skill detail modal"
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/25 text-[11px] font-bold uppercase tracking-wider text-white hover:bg-white/20 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    Back
                  </button>
                  <span className="text-[10px] font-black uppercase tracking-[0.18em] text-white/60">
                    {selectedDeckCard.isCursed
                      ? 'CURSED · 1X USE'
                      : `${selectedDeckCard.rarity ?? 'Standard'} · ${selectedDeckCard.type}`}
                  </span>
                </div>

                {/* Enlarged Two-Sided 3D Card Art */}
                <div className="scale-105 mt-2 mb-4 flex flex-col items-center">
                  <SkillCard3D skill={selectedDeckCard} isRevealed showControls />
                  <span className="mt-2 font-mono text-[10px] text-white/50">
                    Drag 360° to rotate front &amp; back
                  </span>
                </div>

                <div className="w-full mt-2 space-y-2.5 text-left">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-lg font-black uppercase tracking-wide text-white">
                        {selectedDeckCard.name}
                      </h3>
                      <span className="px-2 py-0.5 rounded-full bg-cyan-400/15 border border-cyan-300/35 text-[10px] font-black text-cyan-200 tabular-nums shrink-0">
                        Lv. {selectedDeckCard.level ?? 1}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-white/75 leading-relaxed">
                      {selectedDeckCard.buffDescription ||
                        selectedDeckCard.lore ||
                        'A tactical Star Stream stigma etched onto obsidian parchment for close-quarters scenario duels.'}
                    </p>
                    {selectedDeckCard.category && (
                      <span className="mt-1.5 inline-block px-2 py-0.5 rounded-full bg-fuchsia-500/15 border border-fuchsia-400/35 text-[10px] font-bold uppercase tracking-wider text-fuchsia-200">
                        Category: {selectedDeckCard.category}
                      </span>
                    )}
                  </div>

                  {/* Full Level 1-10 Progression Bar & Next Requirement */}
                  {(() => {
                    const nextInfo = getNextLevelProgressInfo(selectedDeckCard);
                    const tierInfo = getCardLevelTierVisuals(nextInfo.currentLevel);
                    return (
                      <div className="rounded-2xl bg-cyan-950/25 border border-cyan-400/25 p-3 space-y-2">
                        <div className="flex items-center justify-between text-[10px] tabular-nums">
                          <span className="font-black uppercase tracking-[0.14em] text-cyan-300">
                            Level {nextInfo.currentLevel}/{SKILL_CARD_MAX_LEVEL} · {tierInfo.label}
                          </span>
                          <span className="font-bold text-white/80">
                            {nextInfo.playsCurrent} Plays · {nextInfo.winsCurrent} Wins
                          </span>
                        </div>
                        <div className="grid grid-cols-10 gap-1">
                          {Array.from({ length: SKILL_CARD_MAX_LEVEL }, (_, i) => i + 1).map(
                            (lv) => {
                              const unlocked = lv <= nextInfo.currentLevel;
                              return (
                                <div
                                  key={lv}
                                  className={`h-1.5 rounded-full ${
                                    !unlocked
                                      ? 'bg-white/15'
                                      : lv === 10
                                        ? 'bg-gradient-to-r from-fuchsia-400 via-amber-300 to-cyan-300'
                                        : lv >= 7
                                          ? 'bg-amber-400'
                                          : lv >= 4
                                            ? 'bg-slate-200'
                                            : 'bg-cyan-400'
                                  }`}
                                />
                              );
                            }
                          )}
                        </div>
                        <p className="text-[11px] font-semibold text-white/90">
                          {nextInfo.formattedSummary}
                        </p>
                      </div>
                    );
                  })()}

                  {selectedDeckCard.isCursed && (
                    <div className="rounded-2xl bg-rose-950/60 border border-rose-400/50 p-3">
                      <span className="block text-[10px] font-black uppercase tracking-[0.18em] text-rose-300 mb-1">
                        CURSED PENALTY · SINGLE-USE PER BATTLE
                      </span>
                      <p className="text-[11px] font-semibold text-rose-100 leading-relaxed">
                        {selectedDeckCard.cursePenaltyText ??
                          'Inflicts severe self-backlash upon activation and vanishes after 1 use per duel.'}
                      </p>
                    </div>
                  )}

                  <div className="rounded-2xl bg-white/[0.06] border border-white/15 p-3">
                    <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.18em] text-cyan-300 mb-1">
                      {selectedDeckCard.type === 'guard' ? (
                        <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <Sword className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      EXACT DAMAGE / MATH
                    </div>
                    <p className="font-mono text-[11px] text-white/90 leading-relaxed">
                      {selectedDeckCard.mathBreakdown ??
                        `${selectedDeckCard.effect} applied directly during Clash resolution.`}
                    </p>
                  </div>

                  {deckActionNotice && (
                    <p
                      role="status"
                      className="text-[11px] font-bold text-center text-emerald-300"
                    >
                      {deckActionNotice}
                    </p>
                  )}

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => handleSetInDeck(selectedDeckCard)}
                    className={`w-full py-2.5 rounded-full text-xs font-black uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                      activeDeckIds.includes(selectedDeckCard.id)
                        ? 'bg-emerald-400 text-black hover:bg-emerald-300'
                        : 'bg-white text-black hover:bg-zinc-200'
                    }`}
                  >
                    <Check className="w-4 h-4" aria-hidden="true" />
                    {activeDeckIds.includes(selectedDeckCard.id)
                      ? 'Set in Deck (Equipped)'
                      : 'Set in Deck'}
                  </motion.button>

                  {/* Sell on Exchange & Gift Out Buttons */}
                  {inventoryCards.some((c) => c.id === selectedDeckCard.id) && (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setCardInspectAction((prev) =>
                            prev === 'sell' ? 'none' : 'sell'
                          )
                        }
                        className={`py-2 rounded-full border text-[11px] font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                          cardInspectAction === 'sell'
                            ? 'bg-amber-400 text-black border-amber-300'
                            : 'bg-white/10 border-white/25 text-white hover:bg-white/15'
                        }`}
                      >
                        <Tag className="w-3.5 h-3.5" aria-hidden="true" />
                        Sell
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setCardInspectAction((prev) =>
                            prev === 'gift' ? 'none' : 'gift'
                          )
                        }
                        className={`py-2 rounded-full border text-[11px] font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                          cardInspectAction === 'gift'
                            ? 'bg-cyan-400 text-black border-cyan-300'
                            : 'bg-white/10 border-white/25 text-white hover:bg-white/15'
                        }`}
                      >
                        <Gift className="w-3.5 h-3.5" aria-hidden="true" />
                        Gift
                      </button>
                    </div>
                  )}

                  {cardInspectAction === 'sell' && (
                    <div className="rounded-2xl bg-black/65 border border-amber-400/35 p-3 space-y-2">
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-amber-300">
                        Asking Price (Coins)
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={5}
                          value={sellAskingPrice}
                          onChange={(e) => setSellAskingPrice(e.target.value)}
                          aria-label="Asking price in coins"
                          className="w-24 rounded-lg bg-black/70 border border-white/25 px-2.5 py-1.5 text-xs font-bold text-white tabular-nums"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const priceNum = Number(sellAskingPrice) || 0;
                            const res = onSellCardToMarket(
                              selectedDeckCard.id,
                              priceNum
                            );
                            setDeckActionNotice(res.message);
                            if (res.ok) {
                              setCardInspectAction('none');
                              setSelectedDeckCard(null);
                            }
                          }}
                          className="flex-1 py-1.5 px-3 rounded-lg bg-amber-400 text-black text-[11px] font-black uppercase cursor-pointer hover:bg-amber-300"
                        >
                          List on Exchange
                        </button>
                      </div>
                      <p className="text-[10px] text-white/60 tabular-nums">
                        {Math.round(engineConfig.marketFeeRate * 100)}% Fee:{' '}
                        {calculateMarketFee(
                          Number(sellAskingPrice) || 0,
                          engineConfig.marketFeeRate
                        )}{' '}
                        coins · You receive{' '}
                        {Math.max(
                          0,
                          Math.round(Number(sellAskingPrice) || 0) -
                            calculateMarketFee(
                              Number(sellAskingPrice) || 0,
                              engineConfig.marketFeeRate
                            )
                        )}{' '}
                        coins
                      </p>
                    </div>
                  )}

                  {cardInspectAction === 'gift' && (
                    <div className="rounded-2xl bg-black/65 border border-cyan-400/35 p-3 space-y-2">
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                        Recipient Contender Handle
                      </label>
                      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                        {allies.map((ally) => (
                          <button
                            key={ally.id}
                            type="button"
                            onClick={() => setGiftRecipient(ally.name)}
                            className={`shrink-0 pl-1 pr-2.5 py-1 rounded-full text-[10px] font-bold border inline-flex items-center gap-1.5 cursor-pointer ${
                              giftRecipient === ally.name
                                ? 'bg-cyan-400 text-black border-cyan-300'
                                : 'bg-white/10 border-white/20 text-white/80'
                            }`}
                          >
                            <span
                              className={`w-4 h-4 rounded-full bg-gradient-to-br ${ally.accent} inline-flex items-center justify-center text-[7px] font-black text-white`}
                            >
                              {ally.initials}
                            </span>
                            <span>{ally.name}</span>
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={giftRecipient}
                          onChange={(e) => setGiftRecipient(e.target.value)}
                          placeholder="Contender handle"
                          aria-label="Gift recipient handle"
                          className="flex-1 min-w-0 rounded-lg bg-black/70 border border-white/25 px-2.5 py-1.5 text-xs text-white"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const res = onGiftCardToAlly(
                              selectedDeckCard.id,
                              giftRecipient
                            );
                            setDeckActionNotice(res.message);
                            if (res.ok) {
                              setCardInspectAction('none');
                              setSelectedDeckCard(null);
                            }
                          }}
                          className="py-1.5 px-3 rounded-lg bg-cyan-400 text-black text-[11px] font-black uppercase cursor-pointer hover:bg-cyan-300 shrink-0"
                        >
                          Send Gift
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
