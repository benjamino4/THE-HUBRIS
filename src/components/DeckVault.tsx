import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
} from 'motion/react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Coins,
  Crown,
  Eye,
  Flame,
  Gift,
  Layers,
  Lock,
  Plus,
  RotateCcw,
  Shield,
  Skull,
  Sparkles,
  Sword,
  Tag,
  X,
  Zap,
} from 'lucide-react';
import {
  AdminSkillCategory,
  GameEngineConfig,
  GiftRecord,
  SkillCardData,
  StoryState,
} from '../types';
import {
  clampSkillCardLevel,
  getCardLevelTierVisuals,
  getNextLevelProgressInfo,
  getRequirementTextForLevel,
  SKILL_CARD_MAX_LEVEL,
  SKILL_CARD_UPGRADE_TIERS,
} from '../utils/cardForge';
import { playSoundEffect } from '../utils/audioEngine';
import { triggerHapticImpact } from '../utils/haptics';
import { calculateMarketFee } from '../utils/marketEconomy';
import { getTcgSkillMetadata } from '../utils/skillCardVisuals';
import {
  canToggleDeckCard,
  getSkillUpgradeCost,
} from '../utils/skillProgression';
import {
  computeDeckSynergySummary,
  getCardNarrativeContext,
  getUncollectedMonsterTrophies,
  LockedMonsterTrophy,
} from '../utils/deckVault';
import { SkillCard3D } from './SkillCard3D';
import { CardDeck, type CardDeckHandle, type DrawDirection } from './ui/CardDeck';

export interface DeckVaultProps {
  inventoryCards: SkillCardData[];
  activeDeckIds: string[];
  customCategories: AdminSkillCategory[];
  recentGifts: GiftRecord[];
  storyState: StoryState;
  coins: number;
  engineConfig: GameEngineConfig;
  allies: { id: string; name: string }[];
  embedded?: boolean;
  onClose?: () => void;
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
  onHuntMonster?: () => void;
}

interface ArcanePalette {
  border: string;
  glowShadow: string;
  headerBg: string;
  crystalBg: string;
  crystalText: string;
  emblemText: string;
  underGlow: string;
  foilGradient: string;
  Icon: typeof Flame;
}

function getArcanePalette(card: SkillCardData): ArcanePalette {
  if (card.isCursed) {
    return {
      border: 'border-fuchsia-400/60',
      glowShadow: '0 16px 38px rgba(192, 38, 211, 0.34)',
      headerBg: 'from-fuchsia-950/95 via-[#15081d] to-rose-950/90',
      crystalBg: 'from-fuchsia-500 via-purple-600 to-rose-700',
      crystalText: 'text-fuchsia-100',
      emblemText: 'text-fuchsia-300',
      underGlow: 'rgba(217, 70, 239, 0.58)',
      foilGradient:
        'linear-gradient(118deg, transparent 18%, rgba(232,121,249,0.28) 36%, rgba(244,63,94,0.24) 50%, transparent 66%)',
      Icon: Skull,
    };
  }
  if (card.isMonsterExclusive) {
    return {
      border: 'border-purple-400/60',
      glowShadow: '0 16px 38px rgba(168, 85, 247, 0.34)',
      headerBg: 'from-purple-950/95 via-[#130b20] to-amber-950/80',
      crystalBg: 'from-amber-400 via-fuchsia-500 to-purple-700',
      crystalText: 'text-amber-100',
      emblemText: 'text-purple-200',
      underGlow: 'rgba(168, 85, 247, 0.58)',
      foilGradient:
        'linear-gradient(118deg, transparent 18%, rgba(192,132,252,0.3) 36%, rgba(251,191,36,0.24) 50%, transparent 66%)',
      Icon: Crown,
    };
  }
  if (card.type === 'attack') {
    return {
      border: 'border-rose-400/55',
      glowShadow: '0 16px 36px rgba(225, 29, 72, 0.3)',
      headerBg: 'from-rose-950/95 via-[#17090d] to-red-950/85',
      crystalBg: 'from-rose-400 via-red-600 to-rose-900',
      crystalText: 'text-rose-100',
      emblemText: 'text-rose-300',
      underGlow: 'rgba(244, 63, 94, 0.58)',
      foilGradient:
        'linear-gradient(118deg, transparent 18%, rgba(251,113,133,0.26) 36%, rgba(251,191,36,0.18) 50%, transparent 66%)',
      Icon: Flame,
    };
  }
  if (card.type === 'guard') {
    return {
      border: 'border-cyan-400/55',
      glowShadow: '0 16px 36px rgba(14, 165, 233, 0.3)',
      headerBg: 'from-sky-950/95 via-[#09121e] to-blue-950/85',
      crystalBg: 'from-cyan-300 via-sky-500 to-blue-800',
      crystalText: 'text-cyan-50',
      emblemText: 'text-cyan-300',
      underGlow: 'rgba(56, 189, 248, 0.58)',
      foilGradient:
        'linear-gradient(118deg, transparent 18%, rgba(56,189,248,0.28) 36%, rgba(186,230,253,0.2) 50%, transparent 66%)',
      Icon: Shield,
    };
  }
  return {
    border: 'border-emerald-400/55',
    glowShadow: '0 16px 36px rgba(16, 185, 129, 0.3)',
    headerBg: 'from-emerald-950/95 via-[#091713] to-amber-950/75',
    crystalBg: 'from-amber-300 via-emerald-500 to-teal-800',
    crystalText: 'text-emerald-50',
    emblemText: 'text-emerald-300',
    underGlow: 'rgba(16, 185, 129, 0.58)',
    foilGradient:
      'linear-gradient(118deg, transparent 18%, rgba(52,211,153,0.26) 36%, rgba(251,191,36,0.22) 50%, transparent 66%)',
    Icon: Zap,
  };
}

const CornerFiligree: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 24 24"
    aria-hidden="true"
    className={`pointer-events-none w-5 h-5 ${className}`}
    fill="none"
  >
    <path
      d="M2 16V4C2 2.89543 2.89543 2 4 2H16"
      stroke="currentColor"
      strokeWidth="1.4"
    />
    <path d="M5 10V5H10" stroke="currentColor" strokeWidth="1" strokeOpacity="0.65" />
    <circle cx="5" cy="5" r="1.2" fill="currentColor" />
  </svg>
);

type DeckCarouselEntry =
  | { kind: 'owned'; id: string; card: SkillCardData }
  | { kind: 'locked'; id: string; trophy: LockedMonsterTrophy };

const CarouselOwnedCard: React.FC<{
  card: SkillCardData;
  isEquipped: boolean;
  isSelected: boolean;
  isCenter: boolean;
  onCardClick: () => void;
}> = React.memo(({ card, isEquipped, isSelected, isCenter, onCardClick }) => {
  const containerRef = useRef<HTMLButtonElement>(null);
  const [imgError, setImgError] = useState(false);

  const meta = getTcgSkillMetadata(card);
  const palette = getArcanePalette(card);
  const CardIcon = palette.Icon;
  const level = clampSkillCardLevel(card.level ?? 1);
  const tierVisuals = getCardLevelTierVisuals(level);
  const rarity = card.isCursed ? 'Cursed' : card.rarity ?? 'Common';
  const rarityShort = card.isCursed
    ? 'HEX'
    : rarity === 'God-Tier'
      ? 'GOD'
      : rarity === 'Mythic'
        ? 'MYT'
        : rarity === 'Epic'
          ? 'EPC'
          : rarity === 'Rare'
            ? 'RAR'
            : 'COM';

  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 150, damping: 22 });
  const sy = useSpring(py, { stiffness: 150, damping: 22 });
  const rotateX = useTransform(sy, [-0.5, 0.5], [10, -10]);
  const rotateY = useTransform(sx, [-0.5, 0.5], [-10, 10]);
  const bgPos = useTransform([sx, sy], ([lx, ly]: number[]) => {
    const x = 50 + lx * 110;
    const y = 50 + ly * 110;
    return `${x}% ${y}%`;
  });
  const foilOpacity = useMotionValue(0);
  const smoothFoilOpacity = useSpring(foilOpacity, { stiffness: 150, damping: 22 });
  const boxShadow = useMotionTemplate`${palette.glowShadow}, inset 0 1px 0 rgba(255,255,255,0.18)`;

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    px.set(Math.max(-0.5, Math.min(0.5, (e.clientX - rect.left) / rect.width - 0.5)));
    py.set(Math.max(-0.5, Math.min(0.5, (e.clientY - rect.top) / rect.height - 0.5)));
    foilOpacity.set(1);
  };

  const resetPointer = () => {
    px.set(0);
    py.set(0);
    foilOpacity.set(0);
  };

  return (
    <div style={{ perspective: '1000px' }} className="relative h-full w-full">
      <motion.button
        ref={containerRef}
        type="button"
        onClick={onCardClick}
        onPointerMove={handlePointerMove}
        onPointerLeave={resetPointer}
        onBlur={resetPointer}
        whileTap={{ scale: 0.985 }}
        data-level-tier={tierVisuals.tier}
        style={{
          rotateX: isCenter ? rotateX : 0,
          rotateY: isCenter ? rotateY : 0,
          transformStyle: 'preserve-3d',
          ...(tierVisuals.tier === 'standard' ? { boxShadow } : {}),
        }}
        aria-label={`Inspect ${card.name}, ${rarity}, Level ${level}${isEquipped ? ', Equipped' : ''}`}
        className={`group relative h-full w-full flex flex-col justify-between text-left rounded-2xl border bg-[#0e1018] overflow-hidden gpu-accelerated cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 transition-colors ${
          tierVisuals.tier !== 'standard'
            ? `${tierVisuals.cardFrameClass} ${isEquipped ? 'ring-1 ring-emerald-400/60' : ''}`
            : isSelected || (isCenter && isEquipped)
              ? 'border-emerald-400/85 ring-1 ring-emerald-400/45'
              : isCenter
                ? `${palette.border} ring-1 ring-amber-300/25`
                : palette.border
        }`}
      >
        {/* Top Header */}
        <div
          className={`relative z-10 px-3 py-2 bg-gradient-to-r ${palette.headerBg} border-b border-white/15 flex items-center justify-between gap-2`}
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <span
              data-testid="card-level-badge"
              className={`shrink-0 px-1.5 py-0.5 rounded-md border font-mono text-[9px] font-black leading-none tabular-nums whitespace-nowrap ${tierVisuals.badgeClass}`}
            >
              Lvl {level}
            </span>
            <div className="min-w-0">
              <p className="text-xs font-extrabold tracking-tight text-white truncate leading-tight">
                {card.name}
              </p>
              <p className="text-[9px] font-mono uppercase tracking-wider text-white/60 truncate">
                {meta.typeLabel}
              </p>
            </div>
          </div>

          <div
            className={`relative shrink-0 w-7 h-7 rotate-45 rounded-[6px] bg-gradient-to-br ${palette.crystalBg} border border-white/45 shadow-md flex items-center justify-center`}
            title={`Mana Cost ${card.cost ?? 1}`}
          >
            <span
              className={`-rotate-45 font-crest text-xs font-black tabular-nums leading-none ${palette.crystalText}`}
            >
              {card.cost ?? 1}
            </span>
          </div>
        </div>

        {/* Central Art Frame */}
        <div className="relative flex-1 min-h-0 w-full overflow-hidden bg-[#06070b]">
          {meta.artworkUrl && !imgError ? (
            <img
              src={meta.artworkUrl}
              alt={card.name}
              loading="eager"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              style={{
                objectPosition: `${card.artPositionX ?? 50}% ${card.artPositionY ?? 50}%`,
                transform: `scale(${card.artScale ?? 1})`,
              }}
              className="w-full h-full object-cover pointer-events-none transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="relative w-full h-full flex flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-[#160b29] via-[#090812] to-black text-white/75">
              <div
                aria-hidden="true"
                className="w-12 h-12 rounded-full border border-white/20 bg-white/5 flex items-center justify-center shadow-[0_0_20px_rgba(56,189,248,0.22)]"
              >
                <CardIcon className={`w-6 h-6 ${palette.emblemText}`} aria-hidden="true" />
              </div>
              <span className="font-mono text-[9px] font-bold uppercase tracking-widest text-white/50">
                {meta.stageTag} · {meta.collectorNumber}
              </span>
            </div>
          )}

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090A0F] via-transparent to-black/25"
          />

          {tierVisuals.isMaxLevel && (
            <span
              data-testid="card-max-badge"
              className={`pointer-events-none absolute top-2 left-2 z-20 px-2 py-0.5 rounded-full border font-mono text-[9px] font-black uppercase tracking-widest leading-none ${tierVisuals.badgeClass}`}
            >
              MAX
            </span>
          )}

          {tierVisuals.isMaxLevel && (
            <div
              aria-hidden="true"
              data-testid="card-cosmic-particles"
              className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
            >
              <span className="animate-cosmic-particle absolute bottom-4 left-4 w-1.5 h-1.5 rounded-full bg-cyan-300 shadow-[0_0_8px_rgba(34,211,238,0.95)]" />
              <span
                className="animate-cosmic-particle absolute bottom-6 right-5 w-1.5 h-1.5 rounded-full bg-fuchsia-300 shadow-[0_0_8px_rgba(232,121,249,0.95)]"
                style={{ animationDelay: '0.6s' }}
              />
            </div>
          )}

          <div className="absolute top-2 right-2 z-10 px-1.5 py-0.5 rounded bg-black/85 border border-white/20 flex items-center gap-1">
            <CardIcon className={`w-2.5 h-2.5 ${palette.emblemText}`} aria-hidden="true" />
            <span className={`font-mono text-[9px] font-black tracking-wider ${palette.emblemText}`}>
              {rarityShort}
            </span>
          </div>

          {isEquipped && (
            <div className="absolute bottom-2 left-2 z-10 px-2 py-0.5 rounded bg-emerald-500 text-black font-mono text-[9px] font-black uppercase tracking-wider shadow-[0_0_12px_rgba(16,185,129,0.75)] flex items-center gap-1">
              <Check className="w-2.5 h-2.5 stroke-[3]" aria-hidden="true" />
              EQUIPPED
            </div>
          )}
        </div>

        {/* Bottom Lore & Effect Footer */}
        <div className="relative z-10 shrink-0 px-3 py-2.5 bg-[#0d1018]/95 border-t border-white/15 space-y-1">
          <div className="flex items-center justify-between gap-1">
            <span className={`text-[10px] font-black uppercase tracking-wider ${palette.emblemText} truncate`}>
              {meta.moveLabel}
            </span>
            <span className="font-crest text-base font-black text-white tabular-nums shrink-0 leading-none">
              {meta.impactStat}
            </span>
          </div>
          <p className="text-[11px] font-semibold text-white/85 leading-snug line-clamp-1">
            {card.effect}
          </p>
          <p className="text-[10px] text-white/50 leading-tight line-clamp-2 min-h-[26px]">
            {card.lore || meta.collectorNumber}
          </p>
        </div>

        {/* Specular Foil Sheen */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20"
          style={{
            opacity: smoothFoilOpacity,
            backgroundImage: palette.foilGradient,
            backgroundSize: '240% 240%',
            backgroundPosition: bgPos,
            mixBlendMode: 'screen',
          }}
        />
      </motion.button>
    </div>
  );
});

const CarouselLockedCard: React.FC<{
  trophy: LockedMonsterTrophy;
  isCenter: boolean;
  onCardClick: () => void;
}> = ({ trophy, isCenter, onCardClick }) => (
  <div className="relative h-full w-full">
    <button
      type="button"
      onClick={onCardClick}
      title={trophy.dropHint}
      aria-label={`Locked Monster Relic ${trophy.skill.name}, ${trophy.dropHint}`}
      className={`group relative h-full w-full flex flex-col justify-between text-left rounded-2xl border border-dashed ${
        isCenter ? 'border-purple-300/70 shadow-[0_16px_38px_rgba(168,85,247,0.28)]' : 'border-purple-400/35'
      } bg-[#0b0c14]/95 overflow-hidden cursor-pointer hover:border-purple-300/80 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400`}
    >
      <div className="px-3 py-2 shrink-0 bg-[#141022] border-b border-white/10 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-bold text-white/70 truncate leading-tight">
            {trophy.skill.name}
          </p>
          <p className="text-[9px] font-mono uppercase tracking-wider text-purple-300/80">
            {trophy.monsterTier} Relic
          </p>
        </div>
        <span className="shrink-0 w-7 h-7 rounded-lg bg-white/5 border border-white/15 flex items-center justify-center text-purple-200/70">
          <Lock className="w-3.5 h-3.5" aria-hidden="true" />
        </span>
      </div>

      <div className="relative flex-1 min-h-0 w-full bg-gradient-to-b from-[#18122b] to-[#08090f] flex flex-col items-center justify-center p-4 text-center">
        <Crown
          className="w-10 h-10 text-purple-300/25 group-hover:text-purple-300/50 transition-colors mb-2"
          aria-hidden="true"
        />
        <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-purple-200/75">
          Uncollected Relic
        </span>
        <span className="mt-1 text-[10px] text-white/55 line-clamp-2">
          {trophy.monsterName} · {trophy.dropRatePct}% Drop
        </span>
      </div>

      <div className="shrink-0 px-3 py-2.5 bg-[#0b0d15] border-t border-white/10 space-y-1">
        <p className="text-[10px] font-semibold text-purple-200/90 line-clamp-1">
          {trophy.dropHint}
        </p>
        <p className="text-[10px] text-white/50 truncate">
          Omen: {trophy.omenArenaName}
        </p>
      </div>
    </button>
  </div>
);

export const DeckVault: React.FC<DeckVaultProps> = ({
  inventoryCards,
  activeDeckIds,
  customCategories,
  recentGifts,
  storyState,
  coins,
  engineConfig,
  allies,
  embedded = false,
  onClose,
  onToggleDeckCard,
  onUpgradeSkillCard,
  onSellCardToMarket,
  onGiftCardToAlly,
  onHuntMonster,
}) => {
  const [deckCategory, setDeckCategory] = useState<string>('all');
  const [focusedIndex, setFocusedIndex] = useState(0);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [lockedPreview, setLockedPreview] = useState<LockedMonsterTrophy | null>(null);
  const [vaultNotice, setVaultNotice] = useState<string | null>(null);
  const [inspectAction, setInspectAction] = useState<'none' | 'sell' | 'gift'>('none');
  const [sellAskingPrice, setSellAskingPrice] = useState('150');
  const [giftRecipient, setGiftRecipient] = useState(
    allies[0]?.name ?? 'Yoo_Joonghyuk'
  );

  const cardDeckRef = useRef<CardDeckHandle>(null);

  const activeDeckCards = useMemo(
    () => inventoryCards.filter((c) => activeDeckIds.includes(c.id)),
    [inventoryCards, activeDeckIds]
  );

  const coreSlots = useMemo(
    () => Array.from({ length: 4 }, (_, idx) => activeDeckCards[idx] ?? null),
    [activeDeckCards]
  );
  const overflowEquippedCount = Math.max(0, activeDeckCards.length - 4);
  const filledCoreCount = Math.min(4, activeDeckCards.length);

  const synergy = useMemo(
    () => computeDeckSynergySummary(activeDeckCards),
    [activeDeckCards]
  );

  const lockedMonsterTrophies = useMemo(
    () => getUncollectedMonsterTrophies(inventoryCards),
    [inventoryCards]
  );

  const customCategorySlugs = useMemo(
    () => new Set(customCategories.map((cat) => cat.slug.toLowerCase())),
    [customCategories]
  );
  void customCategorySlugs;

  const filterTabs = useMemo(() => {
    const counts = {
      all: inventoryCards.length,
      cursed: inventoryCards.filter((c) => Boolean(c.isCursed)).length,
      attack: inventoryCards.filter((c) => !c.isCursed && c.type === 'attack').length,
      guard: inventoryCards.filter((c) => !c.isCursed && c.type === 'guard').length,
      utility: inventoryCards.filter((c) => !c.isCursed && c.type === 'utility').length,
      monster: inventoryCards.filter((c) => Boolean(c.isMonsterExclusive) && !c.isCursed).length,
    };

    return [
      { id: 'all', label: 'ALL', count: counts.all, accent: '#38bdf8' },
      { id: 'cursed', label: 'CURSED', count: counts.cursed, accent: '#e879f9' },
      ...customCategories.map((cat) => ({
        id: `cat-${cat.slug}`,
        label: cat.name.toUpperCase(),
        count: inventoryCards.filter(
          (c) =>
            !c.isCursed &&
            (c.category || '').trim().toLowerCase() === cat.slug.toLowerCase()
        ).length,
        accent: '#a855f7',
      })),
      { id: 'attack', label: 'ATTACK', count: counts.attack, accent: '#fb7185' },
      { id: 'guard', label: 'GUARD', count: counts.guard, accent: '#38bdf8' },
      { id: 'utility', label: 'UTILITY', count: counts.utility, accent: '#34d399' },
      {
        id: 'monster',
        label: 'MONSTER',
        count: counts.monster + lockedMonsterTrophies.length,
        accent: '#c084fc',
      },
    ];
  }, [inventoryCards, customCategories, lockedMonsterTrophies.length]);

  const filteredCards = useMemo(() => {
    if (deckCategory === 'all') return inventoryCards;
    if (deckCategory === 'cursed') {
      return inventoryCards.filter((c) => Boolean(c.isCursed));
    }
    if (deckCategory === 'monster') {
      return inventoryCards.filter((c) => Boolean(c.isMonsterExclusive) && !c.isCursed);
    }
    if (deckCategory.startsWith('cat-')) {
      const slug = deckCategory.slice(4).toLowerCase();
      return inventoryCards.filter(
        (c) => !c.isCursed && (c.category || '').trim().toLowerCase() === slug
      );
    }
    return inventoryCards.filter((c) => !c.isCursed && c.type === deckCategory);
  }, [deckCategory, inventoryCards]);

  const showLockedTrophies = deckCategory === 'monster' || deckCategory === 'all';

  const carouselEntries: DeckCarouselEntry[] = useMemo(() => {
    const owned: DeckCarouselEntry[] = filteredCards.map((card) => ({
      kind: 'owned',
      id: card.id,
      card,
    }));
    const locked: DeckCarouselEntry[] = showLockedTrophies
      ? lockedMonsterTrophies.map((trophy) => ({
          kind: 'locked',
          id: trophy.id,
          trophy,
        }))
      : [];
    return [...owned, ...locked];
  }, [filteredCards, showLockedTrophies, lockedMonsterTrophies]);

  // Reset stack to top card when switching filter tab
  useEffect(() => {
    setFocusedIndex(0);
  }, [deckCategory]);

  // Clamp focusedIndex only above carouselEntries.length so focusedIndex === carouselEntries.length renders depleted state
  useEffect(() => {
    if (carouselEntries.length > 0 && focusedIndex > carouselEntries.length) {
      setFocusedIndex(carouselEntries.length);
    }
  }, [carouselEntries.length, focusedIndex]);

  const scrollToCardIndex = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(carouselEntries.length, idx));
      setFocusedIndex(clamped);
    },
    [carouselEntries.length]
  );

  const handleDeckCardDrawn = useCallback((_drawnIndex: number, _dir: DrawDirection) => {
    triggerHapticImpact('medium');
    playSoundEffect('whoosh');
  }, []);

  const selectedCard = useMemo(
    () =>
      selectedCardId
        ? inventoryCards.find((c) => c.id === selectedCardId) ?? null
        : null,
    [inventoryCards, selectedCardId]
  );

  const remainingInStack = Math.max(0, carouselEntries.length - focusedIndex);
  const isStackDepleted = carouselEntries.length > 0 && remainingInStack === 0;
  const focusedEntry =
    focusedIndex < carouselEntries.length ? carouselEntries[focusedIndex] ?? null : null;

  const handleQuickUnequip = (card: SkillCardData) => {
    triggerHapticImpact('medium');
    const check = canToggleDeckCard({
      card,
      inventoryCards,
      activeDeckIds,
    });
    if (!check.ok) {
      setVaultNotice(check.error);
      return;
    }
    onToggleDeckCard(card.id);
    setVaultNotice(`Unequipped ${card.name} from Active Loadout.`);
  };

  const handleToggleFromInspector = (card: SkillCardData) => {
    triggerHapticImpact('medium');
    const check = canToggleDeckCard({
      card,
      inventoryCards,
      activeDeckIds,
    });
    if (!check.ok) {
      setVaultNotice(check.error);
      return;
    }
    playSoundEffect('whoosh');
    onToggleDeckCard(card.id);
    setVaultNotice(
      check.nextAction === 'remove'
        ? `${card.name} returned to Reserve Vault.`
        : `${card.name} equipped into Active Loadout!`
    );
  };

  const handleInspectOrFocus = useCallback(
    (entry: DeckCarouselEntry, idx: number) => {
      triggerHapticImpact('medium');
      if (idx !== focusedIndex) {
        scrollToCardIndex(idx);
        return;
      }
      setVaultNotice(null);
      setInspectAction('none');
      if (entry.kind === 'owned') {
        setLockedPreview(null);
        setSelectedCardId(entry.card.id);
      } else {
        setSelectedCardId(null);
        setLockedPreview(entry.trophy);
      }
    },
    [focusedIndex, scrollToCardIndex]
  );

  const selectedDuplicateCount = useMemo(() => {
    if (!selectedCard) return 0;
    return inventoryCards.filter(
      (c) => c.id !== selectedCard.id && c.name === selectedCard.name
    ).length;
  }, [inventoryCards, selectedCard]);

  const selectedNarrative = useMemo(
    () => (selectedCard ? getCardNarrativeContext(selectedCard, storyState) : null),
    [selectedCard, storyState]
  );

  const shellInner = (
    <div
      className={
        embedded
          ? 'relative w-full flex-1 min-h-0 rounded-2xl bg-[#160929]/88 backdrop-blur-md border border-white/20 border-t border-t-white/35 shadow-[0_24px_60px_rgba(0,0,0,0.88)] flex flex-col overflow-hidden'
          : 'relative w-full max-w-[1060px] h-[94dvh] max-h-[860px] rounded-2xl bg-[#160929]/92 backdrop-blur-md border border-white/20 border-t border-t-white/35 shadow-[0_24px_60px_rgba(0,0,0,0.92)] flex flex-col overflow-hidden'
      }
    >
      {/* Subtle Constellation Dust & Atmospheric Gradients */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      >
        <div
          className="animate-constellation-a absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(1.5px 1.5px at 14% 22%, rgba(255,255,255,0.55) 0%, transparent 100%), radial-gradient(1px 1px at 38% 12%, rgba(56,189,248,0.65) 0%, transparent 100%), radial-gradient(1.5px 1.5px at 72% 28%, rgba(251,191,36,0.5) 0%, transparent 100%), radial-gradient(1px 1px at 88% 64%, rgba(217,70,239,0.5) 0%, transparent 100%)',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at 50% 60%, rgba(139,92,246,0.16) 0%, transparent 62%), radial-gradient(ellipse at 50% 0%, rgba(56,189,248,0.09) 0%, transparent 50%)',
          }}
        />
      </div>

      <CornerFiligree className="hidden sm:block absolute top-2.5 left-2.5 z-20 text-amber-300/45" />
      <CornerFiligree className="hidden sm:block absolute top-2.5 right-2.5 z-20 rotate-90 text-amber-300/45" />
      <CornerFiligree className="hidden sm:block absolute bottom-2.5 left-2.5 z-20 -rotate-90 text-cyan-300/35" />
      <CornerFiligree className="hidden sm:block absolute bottom-2.5 right-2.5 z-20 rotate-180 text-cyan-300/35" />

      {!embedded && (
        <header className="relative z-10 px-3 sm:px-6 py-2.5 border-b border-white/15 bg-[#0c0e16]/90 flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back from Deck Vault"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#161924] hover:bg-[#1f2433] border border-white/15 text-xs font-bold uppercase tracking-wider text-white cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Back
          </button>

          <div className="text-center min-w-0 flex-1">
            <h2 className="font-crest text-sm sm:text-lg font-extrabold uppercase tracking-[0.16em] text-amber-200 whitespace-nowrap">
              STIGMA ARCHIVE
            </h2>
            <p className="font-mono text-[10px] text-white/60 tabular-nums whitespace-nowrap">
              <span>{filledCoreCount}/4 Slots</span>
              <span aria-hidden="true"> · </span>
              <span>{activeDeckCards.length} Active</span>
              <span aria-hidden="true"> · </span>
              <span>{inventoryCards.length} Vault</span>
            </p>
          </div>

          <div className="inline-flex items-center gap-1 font-mono text-xs font-bold text-amber-300 tabular-nums shrink-0 whitespace-nowrap">
            <Coins className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
            <span>{coins.toLocaleString()}</span>
          </div>
        </header>
      )}

      {/* 1. SCULPTED DECK BOX + 4-SLOT ACTIVE LOADOUT PEDESTAL */}
      <section
        aria-label="Active Loadout Tray"
        className="relative z-10 px-3 sm:px-5 py-2.5 bg-[#120722]/85 backdrop-blur-md border-b border-white/15 shrink-0 space-y-2"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            {/* Tactile 3D Stacked Deck Spine Icon */}
            <div
              aria-hidden="true"
              className="relative w-7 h-8 sm:w-8 sm:h-9 shrink-0 flex items-center justify-center"
            >
              <span className="absolute inset-0 translate-x-1 translate-y-1 rounded-md bg-purple-950 border border-amber-300/35" />
              <span className="absolute inset-0 translate-x-0.5 translate-y-0.5 rounded-md bg-[#1f1038] border border-cyan-300/40" />
              <span className="relative w-full h-full rounded-md bg-gradient-to-b from-[#2b154d] to-[#11081f] border border-amber-300/70 flex items-center justify-center font-crest text-[11px] font-black text-amber-200 tabular-nums shadow-md">
                {activeDeckCards.length}
              </span>
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-crest text-xs font-extrabold uppercase tracking-[0.14em] text-amber-200 whitespace-nowrap">
                  Manifested Deck
                </span>
                <span className="font-mono text-[11px] font-bold text-emerald-300 tabular-nums whitespace-nowrap">
                  {filledCoreCount}/4 Loadout
                </span>
                {overflowEquippedCount > 0 && (
                  <span className="font-mono text-[10px] text-white/55 tabular-nums whitespace-nowrap">
                    (+{overflowEquippedCount} in Battle Pool)
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 font-mono text-[10px] tabular-nums text-white/75 mt-0.5">
                <span>
                  Power <strong className="text-amber-300">{synergy.totalPower}</strong>
                </span>
                <span aria-hidden="true" className="text-white/25">·</span>
                <span>
                  Avg Cost <strong className="text-cyan-300">{synergy.averageCost}</strong>
                </span>
                <span aria-hidden="true" className="text-white/25">·</span>
                <span className="text-rose-300">ATK {synergy.attackCount}</span>
                <span className="text-sky-300">DEF {synergy.guardCount}</span>
                <span className="text-emerald-300">UTL {synergy.utilityCount}</span>
                <span className={synergy.cursedCount > 0 ? 'text-fuchsia-300' : 'text-white/45'}>
                  HEX {synergy.cursedCount}/1
                </span>
                {synergy.activeBonuses.length > 0 && (
                  <>
                    <span aria-hidden="true" className="text-white/25 hidden md:inline">·</span>
                    <span className="text-amber-200/90 hidden md:inline">
                      {synergy.activeBonuses.join(' · ')}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {vaultNotice && (
            <p
              role="status"
              className="text-[11px] font-semibold text-amber-300 truncate max-w-full"
            >
              {vaultNotice}
            </p>
          )}
        </div>

        {/* 4 Overlapping Glass Monolith Slots */}
        <div
          style={{ perspective: '900px' }}
          data-testid="deck-monolith-strip"
          className="flex items-stretch -space-x-2 sm:-space-x-2.5 px-1 pt-0.5"
        >
          {coreSlots.map((card, slotIdx) => {
            const slotLabel = ['ATK', 'UTL', 'DEF', 'FLEX'][slotIdx] ?? 'SLOT';
            if (!card) {
              return (
                <div
                  key={`empty-slot-${slotIdx}`}
                  data-testid="loadout-slot-empty"
                  style={{ zIndex: 10 + slotIdx }}
                  className="gpu-accelerated flex-1 min-w-0 h-[56px] sm:h-[62px] rounded-xl border border-dashed border-white/20 bg-[#0b0718]/85 backdrop-blur-md shadow-[inset_0_2px_10px_rgba(0,0,0,0.9),0_8px_18px_rgba(0,0,0,0.65)] flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 px-1.5 text-white/40 transition-transform duration-200 hover:-translate-y-1"
                >
                  <Plus className="w-3.5 h-3.5 opacity-60 shrink-0" aria-hidden="true" />
                  <span className="font-mono text-[9px] font-bold uppercase tracking-wider truncate">
                    {slotLabel}
                  </span>
                </div>
              );
            }

            const meta = getTcgSkillMetadata(card);
            const palette = getArcanePalette(card);
            const SlotIcon = palette.Icon;

            return (
              <motion.div
                key={`slot-${card.id}`}
                data-testid="loadout-slot-filled"
                whileHover={{ y: -4, scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                style={{
                  zIndex: 20 + slotIdx,
                  transformStyle: 'preserve-3d',
                }}
                className={`gpu-accelerated group relative flex-1 min-w-0 h-[56px] sm:h-[62px] rounded-xl border ${palette.border} bg-gradient-to-b from-[#23143d]/92 via-[#120b24]/92 to-[#090512]/95 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_10px_24px_rgba(0,0,0,0.85)] flex items-center overflow-hidden transition-colors hover:z-40`}
              >
                {/* Glass Monolith Prism Specular Edge */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/45 to-transparent"
                />
                <button
                  type="button"
                  onClick={() => {
                    triggerHapticImpact('medium');
                    const idx = carouselEntries.findIndex(
                      (e) => e.kind === 'owned' && e.card.id === card.id
                    );
                    if (idx >= 0) {
                      scrollToCardIndex(idx);
                    }
                    setVaultNotice(null);
                    setInspectAction('none');
                    setLockedPreview(null);
                    setSelectedCardId(card.id);
                  }}
                  aria-label={`Inspect equipped card ${card.name}`}
                  className="flex-1 h-full min-w-0 px-1.5 sm:px-2 flex items-center gap-1.5 sm:gap-2 text-left cursor-pointer hover:bg-white/[0.05] transition-colors"
                >
                  <div className="relative w-8 h-9 sm:w-9 sm:h-10 rounded-lg overflow-hidden border border-white/20 shrink-0 bg-[#120822] flex items-center justify-center">
                    {meta.artworkUrl ? (
                      <img
                        src={meta.artworkUrl}
                        alt=""
                        loading="eager"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover pointer-events-none"
                      />
                    ) : (
                      <SlotIcon className={`w-4 h-4 ${palette.emblemText}`} aria-hidden="true" />
                    )}
                    <span
                      className={`absolute bottom-0 right-0 px-1 bg-black/85 font-crest text-[9px] font-black leading-none tabular-nums ${palette.emblemText}`}
                    >
                      {card.cost ?? 1}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1 pr-3 hidden sm:block">
                    <p className="text-[11px] font-extrabold text-white truncate leading-tight">
                      {card.name}
                    </p>
                    <p className="font-mono text-[9px] text-white/60 tabular-nums truncate mt-0.5">
                      Lv.{card.level ?? 1} · {meta.impactStat}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleQuickUnequip(card)}
                  aria-label={`Quick unequip ${card.name}`}
                  title={`Quick unequip ${card.name}`}
                  className="absolute top-1 right-1 w-5 h-5 rounded-md bg-black/80 border border-white/15 text-white/70 hover:text-rose-200 hover:border-rose-400/60 hover:bg-rose-950/85 opacity-85 sm:opacity-60 sm:group-hover:opacity-100 flex items-center justify-center transition-opacity cursor-pointer"
                >
                  <X className="w-2.5 h-2.5" aria-hidden="true" />
                </button>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* 2. UNDERLINED TERMINAL / ARCANE FILTER TABS */}
      <div className="relative z-10 px-3 sm:px-5 pt-1.5 bg-[#0f061d]/80 border-b border-white/10 shrink-0">
        <div
          role="tablist"
          aria-label="Deck card categories"
          className="flex items-center gap-4 sm:gap-5 overflow-x-auto no-scrollbar"
        >
          {filterTabs.map((tab) => {
            const selected = deckCategory === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => {
                  triggerHapticImpact('light');
                  setDeckCategory(tab.id);
                }}
                className={`relative shrink-0 py-2 text-[11px] font-black uppercase tracking-[0.14em] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  selected ? 'text-white' : 'text-white/50 hover:text-white/85'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className="font-mono text-[10px] tabular-nums"
                  style={{ color: selected ? tab.accent : 'rgba(255,255,255,0.4)' }}
                >
                  {tab.count}
                </span>
                {selected && (
                  <motion.span
                    layoutId="deck-filter-underline"
                    transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                    style={{
                      backgroundColor: tab.accent,
                      boxShadow: `0 0 12px ${tab.accent}`,
                    }}
                    className="absolute inset-x-0 bottom-0 h-[2px] rounded-full"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. DRAGGABLE WEBBERUI STACKED DECK STAGE (loop=false) */}
      <div className="relative z-10 flex-1 min-h-0 flex flex-col justify-between py-2 sm:py-3 overflow-hidden">
        {carouselEntries.length === 0 ? (
          <div className="mx-4 my-auto min-h-[220px] rounded-2xl border border-dashed border-white/15 bg-[#0c0e16]/70 flex flex-col items-center justify-center text-center p-6">
            <Layers className="w-8 h-8 text-white/30 mb-2" aria-hidden="true" />
            <p className="text-sm font-bold text-white/80">No stigmas forged in this archive yet</p>
            <p className="mt-1 text-xs text-white/50">
              Open Dokkaebi Skill Packs or slay PVM Monsters to expand your Tactical Grimoire.
            </p>
          </div>
        ) : (
          <>
            {/* Centered Draggable Stack with Remaining Deck Counter */}
            <div className="relative flex-1 min-h-0 flex flex-col items-center justify-center px-3 py-2">
              <div className="relative w-full max-w-[440px] flex items-center justify-center">
                <button
                  type="button"
                  aria-label="Previous card in stack"
                  disabled={focusedIndex <= 0}
                  onClick={() => {
                    triggerHapticImpact('light');
                    scrollToCardIndex(focusedIndex - 1);
                  }}
                  className="hidden sm:flex shrink-0 mr-4 w-10 h-10 rounded-full bg-[#130824]/90 border border-amber-400/35 hover:border-amber-300/80 text-amber-100 items-center justify-center shadow-[0_8px_24px_rgba(0,0,0,0.85)] disabled:opacity-25 disabled:cursor-not-allowed cursor-pointer transition-all"
                >
                  <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                </button>

                <div className="relative flex flex-col items-center pb-8">
                  {/* Ambient obsidian/crimson underglow */}
                  <div
                    aria-hidden="true"
                    style={{
                      background:
                        'radial-gradient(ellipse at center, rgba(220,38,38,0.34) 0%, transparent 72%)',
                    }}
                    className="pointer-events-none absolute -bottom-3 inset-x-2 h-10 rounded-full"
                  />

                  <CardDeck
                    ref={cardDeckRef}
                    index={focusedIndex}
                    onIndexChange={(nextIdx) => setFocusedIndex(nextIdx)}
                    onDraw={handleDeckCardDrawn}
                    loop={false}
                    visibleCount={4}
                    drawThreshold={82}
                    velocityThreshold={450}
                    cardClassName="rounded-2xl border border-amber-400/45 bg-gradient-to-b from-[#170a28] via-[#0c0714] to-[#050309] shadow-[0_22px_48px_rgba(0,0,0,0.92),0_0_24px_rgba(220,38,38,0.18),inset_0_1px_0_rgba(255,255,255,0.22)]"
                    className="w-[228px] min-[390px]:w-[244px] sm:w-[272px] h-[290px] min-[390px]:h-[312px] sm:h-[344px]"
                    emptyState={
                      <div
                        data-testid="deck-stack-empty"
                        className="flex h-full w-full flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-amber-400/45 bg-gradient-to-b from-[#14071d] via-[#09040e] to-[#040206] p-5 text-center shadow-[0_20px_48px_rgba(0,0,0,0.9)]"
                      >
                        <div className="w-12 h-12 rounded-full bg-red-950/70 border border-amber-400/45 flex items-center justify-center text-amber-300 shadow-[0_0_18px_rgba(220,38,38,0.35)]">
                          <Layers className="w-6 h-6" aria-hidden="true" />
                        </div>
                        <div className="space-y-1">
                          <p className="font-crest text-sm font-black uppercase tracking-widest text-amber-200">
                            Stack Exhausted
                          </p>
                          <p className="font-mono text-[11px] text-white/60 tabular-nums">
                            0 / {carouselEntries.length} Remaining
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            triggerHapticImpact('medium');
                            cardDeckRef.current?.reset();
                          }}
                          className="mt-1 px-4 py-2 rounded-full bg-gradient-to-r from-amber-500 to-red-600 text-black text-[11px] font-black uppercase tracking-[0.14em] inline-flex items-center gap-1.5 shadow-[0_0_20px_rgba(251,191,36,0.4)] hover:brightness-110 cursor-pointer whitespace-nowrap"
                        >
                          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                          Reset Deck Stack
                        </button>
                      </div>
                    }
                  >
                    {carouselEntries.map((entry, idx) =>
                      entry.kind === 'owned' ? (
                        <CarouselOwnedCard
                          key={entry.id}
                          card={entry.card}
                          isEquipped={activeDeckIds.includes(entry.card.id)}
                          isSelected={selectedCardId === entry.card.id}
                          isCenter={idx === focusedIndex}
                          onCardClick={() => handleInspectOrFocus(entry, idx)}
                        />
                      ) : (
                        <CarouselLockedCard
                          key={entry.id}
                          trophy={entry.trophy}
                          isCenter={idx === focusedIndex}
                          onCardClick={() => handleInspectOrFocus(entry, idx)}
                        />
                      )
                    )}
                  </CardDeck>
                </div>

                <button
                  type="button"
                  aria-label="Flick next card from stack"
                  disabled={isStackDepleted}
                  onClick={() => cardDeckRef.current?.draw('right')}
                  className="hidden sm:flex shrink-0 ml-4 w-10 h-10 rounded-full bg-[#130824]/90 border border-amber-400/35 hover:border-amber-300/80 text-amber-100 items-center justify-center shadow-[0_8px_24px_rgba(0,0,0,0.85)] disabled:opacity-25 disabled:cursor-not-allowed cursor-pointer transition-all"
                >
                  <ChevronRight className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Stack Controls & Remaining Deck Size Readout */}
            <div className="relative z-30 px-3 sm:px-6 pt-1 shrink-0 space-y-2">
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    triggerHapticImpact('light');
                    scrollToCardIndex(focusedIndex - 1);
                  }}
                  disabled={focusedIndex <= 0}
                  aria-label="Previous card in stack"
                  className="sm:hidden min-h-[30px] px-2.5 py-1 rounded-full bg-[#130824]/90 border border-white/15 text-[10px] font-bold uppercase tracking-wider text-white/85 disabled:opacity-30 inline-flex items-center gap-1 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  Prev
                </button>

                <span
                  data-testid="deck-remaining-counter"
                  className="px-2.5 py-1 rounded-full bg-[#11071e] border border-amber-400/35 font-mono text-[10px] font-bold text-amber-200 tabular-nums"
                >
                  {remainingInStack} / {carouselEntries.length} Left in Stack
                </span>

                {!isStackDepleted ? (
                  <button
                    type="button"
                    onClick={() => cardDeckRef.current?.draw('right')}
                    className="min-h-[30px] px-2.5 py-1 rounded-full bg-red-950/75 hover:bg-red-900/85 border border-red-400/45 text-[10px] font-bold uppercase tracking-wider text-amber-100 inline-flex items-center gap-1 cursor-pointer"
                  >
                    Flick Next
                    <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      triggerHapticImpact('medium');
                      cardDeckRef.current?.reset();
                    }}
                    className="min-h-[30px] px-3 py-1 rounded-full bg-amber-400 text-black text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" aria-hidden="true" />
                    Reset Stack
                  </button>
                )}

                {focusedIndex > 0 && !isStackDepleted && (
                  <button
                    type="button"
                    onClick={() => {
                      triggerHapticImpact('light');
                      cardDeckRef.current?.reset();
                    }}
                    aria-label="Reset deck stack to top"
                    className="min-h-[30px] px-2 py-1 rounded-full bg-white/5 hover:bg-white/15 border border-white/15 text-[10px] font-mono font-bold text-white/70 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" aria-hidden="true" />
                    Top
                  </button>
                )}

                <span className="font-mono text-[10px] text-white/45 hidden md:inline">
                  Drag card any direction to flick · Tap top card to inspect 3D
                </span>
              </div>

              {/* Focused Card Direct Command Dock */}
              {focusedEntry && (
                <div className="mx-auto max-w-[540px] rounded-2xl bg-[#110820]/90 border border-white/15 px-3 py-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 shadow-[0_10px_28px_rgba(0,0,0,0.75)]">
                  {focusedEntry.kind === 'owned' ? (
                    <>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-white truncate">
                          {focusedEntry.card.name}
                        </p>
                        <p className="font-mono text-[10px] text-white/60 truncate">
                          Lv.{clampSkillCardLevel(focusedEntry.card.level ?? 1)} ·{' '}
                          {focusedEntry.card.isCursed
                            ? 'Cursed Hex'
                            : focusedEntry.card.rarity ?? 'Common'}{' '}
                          · {focusedEntry.card.effect}
                        </p>
                      </div>

                      <div className="grid grid-cols-2 sm:flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleFromInspector(focusedEntry.card)}
                          className={`min-h-[36px] px-3 py-1.5 rounded-xl text-[11px] font-black uppercase tracking-wider inline-flex items-center justify-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
                            activeDeckIds.includes(focusedEntry.card.id)
                              ? 'bg-emerald-400 hover:bg-emerald-300 text-black'
                              : 'bg-cyan-400 hover:bg-cyan-300 text-slate-950'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          {activeDeckIds.includes(focusedEntry.card.id) ? 'Unequip' : 'Equip'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            triggerHapticImpact('medium');
                            setVaultNotice(null);
                            setInspectAction('none');
                            setLockedPreview(null);
                            setSelectedCardId(focusedEntry.card.id);
                          }}
                          className="min-h-[36px] px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-[11px] font-bold uppercase tracking-wider text-white inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          Inspect 3D
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-purple-200 truncate">
                          {focusedEntry.trophy.skill.name}
                        </p>
                        <p className="font-mono text-[10px] text-white/60 truncate">
                          {focusedEntry.trophy.monsterName} · {focusedEntry.trophy.dropRatePct}% PVM Drop
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCardId(null);
                          setLockedPreview(focusedEntry.trophy);
                        }}
                        className="min-h-[36px] px-3 py-1.5 rounded-xl bg-purple-500/25 hover:bg-purple-500/40 border border-purple-300/45 text-[11px] font-bold uppercase tracking-wider text-purple-100 inline-flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
                      >
                        <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                        Drop Hint
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );

  const modals = (
    <>
      <AnimatePresence>
        {selectedCard && selectedNarrative && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{ perspective: 1200 }}
            className="fixed inset-0 z-[135] bg-black/82 backdrop-blur-xl flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
            onClick={() => {
              setSelectedCardId(null);
              setInspectAction('none');
            }}
          >
            <motion.div
              data-testid="deck-center-3d-flip-modal"
              initial={{ rotateY: 180, scale: 0.78, opacity: 0 }}
              animate={{ rotateY: 0, scale: 1, opacity: 1 }}
              exit={{ rotateY: -180, scale: 0.78, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 220, damping: 24 }}
              style={{ transformStyle: 'preserve-3d', backfaceVisibility: 'hidden' }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label={`Card Inspector: ${selectedCard.name}`}
              className="gpu-accelerated relative w-full max-w-[680px] max-h-[92dvh] overflow-y-auto no-scrollbar rounded-3xl bg-[#1A0B2E]/94 border border-white/25 p-5 sm:p-6 text-white shadow-[0_32px_90px_rgba(0,0,0,0.95)]"
            >
              <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCardId(null);
                    setInspectAction('none');
                  }}
                  aria-label="Back from card inspection"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold uppercase tracking-wider text-white cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  Back
                </button>

                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-white/60">
                  {selectedCard.isCursed
                    ? 'CURSED · 1X USE'
                    : `${selectedCard.rarity ?? 'Common'} · ${selectedCard.type}`}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-[200px_1fr] gap-6 items-start">
                <div className="flex flex-col items-center justify-center py-2">
                  <div className="scale-110 origin-center my-2">
                    <SkillCard3D skill={selectedCard} isRevealed showControls />
                  </div>
                  <span className="mt-4 font-mono text-[10px] text-white/50 text-center">
                    Drag 360° to inspect front &amp; embossed back seal
                  </span>
                </div>

                <div className="space-y-3 text-left min-w-0">
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-crest text-2xl font-extrabold uppercase tracking-wide text-white">
                        {selectedCard.name}
                      </h3>
                      <span className="font-mono text-xs font-bold text-cyan-300 tabular-nums shrink-0">
                        Lv.{selectedCard.level ?? 1}
                      </span>
                    </div>
                    <p className="font-mono text-[11px] text-amber-300/90 mt-0.5">
                      {selectedNarrative.originLabel}
                    </p>
                    <p className="mt-2 text-xs text-white/80 leading-relaxed">
                      {selectedNarrative.narrativeText}
                    </p>
                  </div>

                  {selectedNarrative.storyConnection && (
                    <div className="rounded-xl bg-[#111524] border border-amber-400/25 p-3 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300">
                          <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                          {selectedNarrative.storyConnection.giantStoryTitle}
                        </span>
                        <span className="font-mono text-[10px] text-white/75 tabular-nums">
                          {selectedNarrative.storyConnection.isAwakened
                            ? 'Awakened'
                            : `${selectedNarrative.storyConnection.fragmentProgress}/${selectedNarrative.storyConnection.requiredCount} Fragments`}
                        </span>
                      </div>
                      <p className="text-[11px] text-white/65">
                        Narrative Resonance: “{selectedNarrative.storyConnection.fragmentName}”
                      </p>
                    </div>
                  )}

                  {(() => {
                    const nextInfo = getNextLevelProgressInfo(selectedCard);
                    const selTierVisuals = getCardLevelTierVisuals(nextInfo.currentLevel);
                    return (
                      <div
                        data-testid="level-1-10-progress-bar"
                        className="rounded-xl bg-black/55 border border-white/15 p-3 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2 font-mono text-[10px] tabular-nums">
                          <span className="text-cyan-300 font-bold uppercase tracking-wider">
                            Level {nextInfo.currentLevel} / {SKILL_CARD_MAX_LEVEL} · {selTierVisuals.label}
                          </span>
                          <span className="text-white/75">
                            {nextInfo.playsCurrent} Plays · {nextInfo.winsCurrent} Wins
                          </span>
                        </div>

                        <div
                          aria-label={`Card Level ${nextInfo.currentLevel} of 10`}
                          className="grid grid-cols-10 gap-1"
                        >
                          {Array.from({ length: SKILL_CARD_MAX_LEVEL }, (_, i) => i + 1).map(
                            (lv) => {
                              const unlocked = lv <= nextInfo.currentLevel;
                              const isNext = nextInfo.nextLevel === lv;
                              const segClass = !unlocked
                                ? isNext
                                  ? 'bg-cyan-400/25 border border-cyan-400/60'
                                  : 'bg-white/10'
                                : lv === 10
                                  ? 'bg-gradient-to-r from-fuchsia-400 via-amber-300 to-cyan-300 shadow-[0_0_8px_rgba(244,114,182,0.75)]'
                                  : lv >= 7
                                    ? 'bg-gradient-to-r from-amber-300 to-yellow-500'
                                    : lv >= 4
                                      ? 'bg-gradient-to-r from-slate-100 to-slate-300'
                                      : 'bg-gradient-to-r from-cyan-400 to-emerald-300';
                              return (
                                <div key={lv} className="space-y-0.5 text-center">
                                  <div className={`h-2 rounded-full transition-all ${segClass}`} />
                                  <span
                                    className={`block font-mono text-[8px] tabular-nums ${
                                      unlocked
                                        ? 'text-white font-bold'
                                        : isNext
                                          ? 'text-cyan-300'
                                          : 'text-white/35'
                                    }`}
                                  >
                                    {lv}
                                  </span>
                                </div>
                              );
                            }
                          )}
                        </div>

                        <div
                          data-testid="next-level-requirement"
                          className="rounded-lg bg-[#101423] border border-cyan-400/25 px-2.5 py-2 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300">
                              {nextInfo.isMaxLevel
                                ? 'MAX LEVEL REACHED'
                                : `Next Unlock · Level ${nextInfo.nextLevel}`}
                            </span>
                            <span className="font-mono text-[10px] text-cyan-200 tabular-nums">
                              {nextInfo.progressPct}%
                            </span>
                          </div>
                          <p className="text-[11px] font-semibold text-white/90 leading-snug">
                            {nextInfo.formattedSummary}
                          </p>
                          <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                            <div
                              className="w-full h-full rounded-full bg-gradient-to-r from-cyan-400 via-amber-300 to-fuchsia-400 origin-left transition-transform duration-300"
                              style={{ transform: `scaleX(${nextInfo.progressPct / 100})` }}
                            />
                          </div>
                          <p className="font-mono text-[9px] text-white/55">
                            Scaling: +2 Base Damage / +1 Effect value per level ·{' '}
                            {selectedCard.xp ?? 0}/{engineConfig.skillXpPerLevel} XP
                          </p>
                        </div>

                        <details className="rounded-lg bg-black/40 border border-white/10 px-2.5 py-1.5 text-[10px]">
                          <summary className="font-mono font-bold uppercase tracking-wider text-white/70 cursor-pointer select-none">
                            View Level 2–10 Milestones
                          </summary>
                          <div className="mt-2 space-y-1 max-h-32 overflow-y-auto pr-1">
                            {SKILL_CARD_UPGRADE_TIERS.map((tier) => (
                              <div
                                key={tier}
                                className={`flex items-baseline justify-between gap-2 py-0.5 ${
                                  tier <= nextInfo.currentLevel
                                    ? 'text-emerald-300/85'
                                    : tier === nextInfo.nextLevel
                                      ? 'text-cyan-200 font-bold'
                                      : 'text-white/55'
                                }`}
                              >
                                <span className="font-mono shrink-0">Lv.{tier}</span>
                                <span className="text-right truncate">
                                  {getRequirementTextForLevel(selectedCard, tier)}
                                </span>
                              </div>
                            ))}
                          </div>
                        </details>

                        <p className="font-mono text-[11px] text-white/85 leading-relaxed pt-1 border-t border-white/10">
                          {selectedCard.mathBreakdown ??
                            `${selectedCard.effect} applied directly during clash resolution.`}
                        </p>
                      </div>
                    );
                  })()}

                  {selectedCard.isCursed && (
                    <div className="rounded-xl bg-rose-950/50 border border-rose-400/40 p-2.5 text-[11px] text-rose-100">
                      <strong className="uppercase tracking-wider text-rose-300">
                        Cursed Recoil:{' '}
                      </strong>
                      {selectedCard.cursePenaltyText ??
                        'Inflicts self-recoil upon activation and vanishes after 1 use.'}
                    </div>
                  )}

                  {vaultNotice && (
                    <p
                      role="status"
                      className="text-xs font-bold text-emerald-300 bg-emerald-950/35 border border-emerald-400/30 rounded-lg px-3 py-2"
                    >
                      {vaultNotice}
                    </p>
                  )}

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleToggleFromInspector(selectedCard)}
                      className={`min-h-[40px] px-3 py-2 rounded-lg text-xs font-black uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        activeDeckIds.includes(selectedCard.id)
                          ? 'bg-emerald-400 hover:bg-emerald-300 text-black'
                          : 'bg-white hover:bg-zinc-200 text-black'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      {activeDeckIds.includes(selectedCard.id) ? 'Unequip' : 'Equip'}
                    </button>

                    <button
                      type="button"
                      disabled={
                        clampSkillCardLevel(selectedCard.level ?? 1) >=
                        SKILL_CARD_MAX_LEVEL
                      }
                      onClick={() => {
                        const mode = selectedDuplicateCount > 0 ? 'fuse' : 'coins';
                        const res = onUpgradeSkillCard(selectedCard.id, mode);
                        setVaultNotice(res.message);
                      }}
                      className="min-h-[40px] px-3 py-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/55 text-amber-200 text-xs font-black uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer tabular-nums disabled:opacity-45 disabled:cursor-not-allowed"
                    >
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                      {clampSkillCardLevel(selectedCard.level ?? 1) >=
                      SKILL_CARD_MAX_LEVEL
                        ? 'MAX LEVEL (Lv.10)'
                        : selectedDuplicateCount > 0
                          ? `Fuse Dup (${selectedDuplicateCount})`
                          : `Upgrade (${getSkillUpgradeCost(selectedCard.level ?? 1)}C)`}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setInspectAction((prev) => (prev === 'sell' ? 'none' : 'sell'))
                      }
                      className={`min-h-[38px] px-3 py-2 rounded-lg border text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                        inspectAction === 'sell'
                          ? 'bg-amber-400 text-black border-amber-300'
                          : 'bg-white/10 border-white/20 text-white hover:bg-white/15'
                      }`}
                    >
                      <Tag className="w-3.5 h-3.5" aria-hidden="true" />
                      Sell
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setInspectAction((prev) => (prev === 'gift' ? 'none' : 'gift'))
                      }
                      className={`min-h-[38px] px-3 py-2 rounded-lg border text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                        inspectAction === 'gift'
                          ? 'bg-cyan-400 text-black border-cyan-300'
                          : 'bg-white/10 border-white/20 text-white hover:bg-white/15'
                      }`}
                    >
                      <Gift className="w-3.5 h-3.5" aria-hidden="true" />
                      Gift
                    </button>
                  </div>

                  {inspectAction === 'sell' && (
                    <div className="rounded-xl bg-black/60 border border-amber-400/35 p-3 space-y-2">
                      <label className="block font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300">
                        Asking Price (Coins)
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={5}
                          value={sellAskingPrice}
                          onChange={(e) => setSellAskingPrice(e.target.value)}
                          aria-label="Asking price in coins"
                          className="w-24 rounded-lg bg-black/75 border border-white/25 px-2.5 py-1.5 text-xs font-bold text-white tabular-nums"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const res = onSellCardToMarket(
                              selectedCard.id,
                              Number(sellAskingPrice) || 0
                            );
                            setVaultNotice(res.message);
                            if (res.ok) {
                              setInspectAction('none');
                              setSelectedCardId(null);
                            }
                          }}
                          className="flex-1 py-1.5 px-3 rounded-lg bg-amber-400 text-black text-xs font-black uppercase cursor-pointer hover:bg-amber-300"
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
                        coins · Net:{' '}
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

                  {inspectAction === 'gift' && (
                    <div className="rounded-xl bg-black/60 border border-cyan-400/35 p-3 space-y-2">
                      <label className="block font-mono text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                        Recipient Contender Handle
                      </label>
                      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                        {allies.map((ally) => (
                          <button
                            key={ally.id}
                            type="button"
                            onClick={() => setGiftRecipient(ally.name)}
                            className={`shrink-0 px-2.5 py-1 rounded-md text-[10px] font-bold border cursor-pointer ${
                              giftRecipient === ally.name
                                ? 'bg-cyan-400 text-black border-cyan-300'
                                : 'bg-white/10 border-white/20 text-white/80'
                            }`}
                          >
                            {ally.name}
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
                          className="flex-1 min-w-0 rounded-lg bg-black/75 border border-white/25 px-2.5 py-1.5 text-xs text-white"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const res = onGiftCardToAlly(selectedCard.id, giftRecipient);
                            setVaultNotice(res.message);
                            if (res.ok) {
                              setInspectAction('none');
                              setSelectedCardId(null);
                            }
                          }}
                          className="py-1.5 px-3 rounded-lg bg-cyan-400 text-black text-xs font-black uppercase cursor-pointer hover:bg-cyan-300 shrink-0"
                        >
                          Send Gift
                        </button>
                      </div>
                    </div>
                  )}

                  {recentGifts.length > 0 && (
                    <div className="rounded-xl bg-[#0d1018] border border-white/10 px-3 py-2 space-y-1">
                      <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-cyan-300">
                        Recent Ally Transfers
                      </p>
                      {recentGifts.slice(0, 2).map((g) => (
                        <p key={g.id} className="text-[11px] text-white/75">
                          Gifted <strong>{g.cardName}</strong> to {g.recipientName}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}

        {lockedPreview && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[135] bg-black/90 flex items-center justify-center p-4"
            onClick={() => setLockedPreview(null)}
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label={`Locked Relic: ${lockedPreview.skill.name}`}
              className="gpu-accelerated w-full max-w-[380px] rounded-3xl bg-[#1A0B2E]/94 backdrop-blur-md border border-purple-300/45 p-5 text-white shadow-[0_24px_64px_rgba(0,0,0,0.9)] space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-purple-300">
                  Locked Monster Trophy Relic
                </span>
                <button
                  type="button"
                  onClick={() => setLockedPreview(null)}
                  aria-label="Close locked relic hint"
                  className="w-7 h-7 rounded-lg bg-white/10 border border-white/20 flex items-center justify-center text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-purple-950/60 border border-purple-400/40 flex items-center justify-center shrink-0">
                  <Crown className="w-6 h-6 text-purple-300" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="font-crest text-xl font-extrabold uppercase text-white leading-tight">
                    {lockedPreview.skill.name}
                  </h3>
                  <p className="font-mono text-[11px] text-purple-200/80">
                    {lockedPreview.skill.effect} · {lockedPreview.skill.rarity}
                  </p>
                </div>
              </div>

              <p className="text-xs text-white/75 leading-relaxed">
                {lockedPreview.skill.lore}
              </p>

              <div className="rounded-xl bg-black/55 border border-purple-400/30 p-3 space-y-1 text-xs">
                <p className="font-semibold text-purple-200">{lockedPreview.dropHint}</p>
                <p className="font-mono text-[10px] text-white/55">
                  Bad Omen Scenario: {lockedPreview.omenArenaName}
                </p>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setLockedPreview(null)}
                  className="flex-1 min-h-[38px] rounded-lg bg-white/10 border border-white/20 text-xs font-bold uppercase tracking-wider text-white cursor-pointer"
                >
                  Close
                </button>
                {onHuntMonster && (
                  <button
                    type="button"
                    onClick={() => {
                      setLockedPreview(null);
                      onClose?.();
                      onHuntMonster();
                    }}
                    className="flex-1 min-h-[38px] rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-black uppercase tracking-wider text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Sword className="w-3.5 h-3.5" aria-hidden="true" />
                    Hunt in PVM
                  </button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );

  const portalModals =
    typeof document !== 'undefined' ? createPortal(modals, document.body) : null;

  if (embedded) {
    return (
      <div className="flex-1 min-h-0 flex flex-col">
        {shellInner}
        {portalModals}
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-[95] bg-black/90 flex items-center justify-center p-2 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Tactical Deck Vault"
    >
      {shellInner}
      {portalModals}
    </motion.div>
  );
};
