import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Check,
  Coins,
  ImagePlus,
  Minus,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { CharacterCard } from './CharacterCard';
import {
  calculateMaxWil,
  CHARACTER_CATALOG,
  CHARACTER_STORE_PRICE,
  CHARACTER_VARIANT_STYLES,
  CUSTOM_CHARACTER_PRICE,
  CUSTOM_CHARACTER_STAT_POOL,
  DEFAULT_VARIANT_BY_TYPE,
  STAT_PRESETS_BY_TYPE,
  ZERO_CUSTOM_STATS,
} from '../data/characters';
import {
  Character,
  CharacterCardVariant,
  CharacterProgress,
  PlayerStats,
  PrimaryType,
} from '../types';
import {
  CustomCharacterInput,
  isValidImageSource,
  mergeCharacterStats,
  STAT_KEYS,
  sumPlayerStats,
} from '../utils/characterStore';

interface CharacterStoreSectionProps {
  coins: number;
  ownedIds: string[];
  customCharacters: Character[];
  progressByCharacter: Record<string, CharacterProgress>;
  activeCharacterId: string;
  showCatalog?: boolean;
  showCustomForge?: boolean;
  customStatPool?: number;
  onPurchaseCharacter: (characterId: string) => { ok: boolean; message: string };
  onEquipCharacter: (characterId: string) => void;
  onCreateCustomCharacter: (
    input: CustomCharacterInput
  ) => { ok: boolean; message: string };
}

const PRIMARY_TYPES: PrimaryType[] = ['PWR', 'SHD', 'GUI', 'WIL'];
const VARIANT_KEYS: CharacterCardVariant[] = [
  'obsidian',
  'crimson',
  'azure',
  'violet',
  'emerald',
  'solar',
  'rose',
  'prismatic',
];

async function compressImageFileToDataUrl(file: File): Promise<string> {
  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read selected image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

  if (typeof document === 'undefined') return rawDataUrl;

  return new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 480;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height, 1));
      const targetW = Math.max(1, Math.round(img.width * scale));
      const targetH = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawDataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, targetW, targetH);
      resolve(canvas.toDataURL('image/jpeg', 0.86));
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = rawDataUrl;
  });
}

export const CharacterStoreSection: React.FC<CharacterStoreSectionProps> = ({
  coins,
  ownedIds,
  customCharacters,
  progressByCharacter,
  activeCharacterId,
  showCatalog = true,
  showCustomForge = true,
  customStatPool = CUSTOM_CHARACTER_STAT_POOL,
  onPurchaseCharacter,
  onEquipCharacter,
  onCreateCustomCharacter,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [storeNotice, setStoreNotice] = useState<string | null>(null);
  const [inspectChar, setInspectChar] = useState<Character | null>(null);

  // Custom Character Card Builder State (Starts Lv. 1, All Stats = 0, Player distributes pool)
  const [customName, setCustomName] = useState('');
  const [customTitle, setCustomTitle] = useState('');
  const [customImageUrl, setCustomImageUrl] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [customPrimaryType, setCustomPrimaryType] = useState<PrimaryType>('PWR');
  const [customVariant, setCustomVariant] =
    useState<CharacterCardVariant>('crimson');
  const [customStats, setCustomStats] = useState<PlayerStats>({
    ...ZERO_CUSTOM_STATS,
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [isProcessingUpload, setIsProcessingUpload] = useState(false);

  const allocatedPoints = sumPlayerStats(customStats);
  const remainingPoints = Math.max(0, customStatPool - allocatedPoints);

  const handlePrimaryTypeSelect = (nextType: PrimaryType) => {
    setCustomPrimaryType(nextType);
    setCustomVariant(DEFAULT_VARIANT_BY_TYPE[nextType]);
  };

  const adjustCustomStat = (statKey: keyof PlayerStats, delta: number) => {
    setFormError(null);
    setCustomStats((prev) => {
      const current = prev[statKey];
      const otherTotal = sumPlayerStats(prev) - current;
      const maxForStat = Math.max(0, customStatPool - otherTotal);
      const nextValue = Math.max(0, Math.min(maxForStat, current + delta));
      return {
        ...prev,
        [statKey]: nextValue,
      };
    });
  };

  const handleStatInput = (statKey: keyof PlayerStats, rawVal: string) => {
    setFormError(null);
    const parsed = Number(rawVal);
    setCustomStats((prev) => {
      const current = prev[statKey];
      const otherTotal = sumPlayerStats(prev) - current;
      const maxForStat = Math.max(0, customStatPool - otherTotal);
      const nextValue = Number.isFinite(parsed)
        ? Math.max(0, Math.min(maxForStat, Math.round(parsed)))
        : 0;
      return {
        ...prev,
        [statKey]: nextValue,
      };
    });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFormError('Please select a valid PNG, JPG, or WebP image file.');
      return;
    }

    setFormError(null);
    setIsProcessingUpload(true);
    try {
      const dataUrl = await compressImageFileToDataUrl(file);
      setCustomImageUrl(dataUrl);
      setUploadedFileName(file.name);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to load selected image.'
      );
    } finally {
      setIsProcessingUpload(false);
      e.target.value = '';
    }
  };

  const handleBuyCatalog = (char: Character) => {
    const result = onPurchaseCharacter(char.id);
    setStoreNotice(result.message);
  };

  const handleSubmitCustomCard = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!customName.trim()) {
      setFormError('Enter a Character Name for your custom card.');
      return;
    }
    if (!isValidImageSource(customImageUrl)) {
      setFormError('Upload an image or paste a valid image URL first.');
      return;
    }
    if (allocatedPoints <= 0) {
      setFormError(
        `Allocate at least 1 stat point from your ${customStatPool}-point pool.`
      );
      return;
    }

    const result = onCreateCustomCharacter({
      name: customName,
      title: customTitle,
      imageUrl: customImageUrl,
      primaryType: customPrimaryType,
      variant: customVariant,
      stats: customStats,
    });

    if (!result.ok) {
      setFormError(result.message);
      return;
    }

    setStoreNotice(result.message);
    setCustomName('');
    setCustomTitle('');
    setCustomImageUrl('');
    setUploadedFileName(null);
    setCustomStats({ ...ZERO_CUSTOM_STATS });
  };

  const previewWil = calculateMaxWil(customStats.wil);
  const previewCharacter: Character = {
    id: 'preview-custom-card',
    name: customName.trim() || 'Your Custom Hero',
    title: customTitle.trim() || 'Custom Contender',
    level: 1,
    primaryType: customPrimaryType,
    variant: customVariant,
    stats: customStats,
    currentWil: previewWil,
    maxWil: previewWil,
    imageUrl: isValidImageSource(customImageUrl) ? customImageUrl : undefined,
    isCustom: true,
  };

  const allDisplayCharacters: Character[] = [...customCharacters, ...CHARACTER_CATALOG].map(
    (char) => {
      const prog = progressByCharacter[char.id];
      if (!prog) return char;
      const merged = mergeCharacterStats(char.stats, prog.statUpgrades);
      const maxWil = calculateMaxWil(merged.wil);
      return {
        ...char,
        level: prog.level,
        stats: merged,
        currentWil: maxWil,
        maxWil,
      };
    }
  );

  return (
    <div className="space-y-5">
      {storeNotice && (
        <div
          role="status"
          className="rounded-xl bg-white/10 border border-white/20 px-3 py-2 text-[11px] font-semibold text-emerald-300"
        >
          {storeNotice}
        </div>
      )}

      {/* CHARACTER CARDS ROSTER (10 COINS EACH) */}
      {showCatalog && (
        <section aria-label="Character Cards Store" className="space-y-3">
          <div className="flex items-baseline justify-between gap-2 px-1">
            <div>
              <h2 className="font-crest text-sm font-black tracking-[0.18em] uppercase text-amber-200">
                Character Cards
              </h2>
              <p className="text-[11px] text-white/55">
                Lv. 1 Base · Store cards start with higher unique stats
              </p>
            </div>
            <span className="text-[11px] font-bold text-amber-300 tabular-nums whitespace-nowrap">
              {ownedIds.length + customCharacters.length} Owned
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {allDisplayCharacters.map((char) => {
              const isOwned =
                Boolean(char.isCustom) || ownedIds.includes(char.id);
              const isEquipped = activeCharacterId === char.id;
              const price = char.price ?? CHARACTER_STORE_PRICE;
              const canAfford = coins >= price;
              const variantLabel =
                CHARACTER_VARIANT_STYLES[
                  char.variant ?? DEFAULT_VARIANT_BY_TYPE[char.primaryType]
                ].label;
              const statTotal = sumPlayerStats(char.stats);

              return (
                <div
                  key={char.id}
                  className="rounded-2xl bg-[#1A0B2E]/80 backdrop-blur-md border border-white/20 border-t border-t-white/30 p-2.5 flex flex-col items-center justify-between gap-2 offscreen-auto shadow-[0_20px_50px_rgba(0,0,0,0.85)]"
                >
                  <button
                    type="button"
                    onClick={() => setInspectChar(char)}
                    aria-label={`Inspect ${char.name}`}
                    className="w-[108px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 rounded-lg"
                  >
                    <CharacterCard character={char} />
                  </button>

                  <div className="w-full text-center space-y-0.5">
                    <p className="text-xs font-bold text-white truncate">
                      {char.name}
                    </p>
                    <p className="text-[10px] text-white/55 truncate tabular-nums">
                      Lv.{char.level} · {char.primaryType} · {statTotal} PTS ·{' '}
                      {char.isCustom ? 'Custom' : variantLabel}
                    </p>
                  </div>

                  {isEquipped ? (
                    <button
                      type="button"
                      disabled
                      className="w-full min-h-[34px] rounded-full bg-emerald-400/20 border border-emerald-400/50 text-emerald-200 text-[11px] font-bold inline-flex items-center justify-center gap-1 whitespace-nowrap"
                    >
                      <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Equipped</span>
                    </button>
                  ) : isOwned ? (
                    <button
                      type="button"
                      onClick={() => {
                        onEquipCharacter(char.id);
                        setStoreNotice(`${char.name} equipped as active contender.`);
                      }}
                      className="w-full min-h-[34px] rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-white text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Equip
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => handleBuyCatalog(char)}
                      aria-label={`Buy ${char.name} for ${price} coins`}
                      className={`w-full min-h-[34px] rounded-full text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                        canAfford
                          ? 'bg-white text-black hover:bg-zinc-200 cursor-pointer'
                          : 'bg-white/10 border border-white/15 text-white/45 cursor-not-allowed'
                      }`}
                    >
                      <Coins className="w-3.5 h-3.5 text-amber-500 shrink-0" aria-hidden="true" />
                      <span>Buy · {price}</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* CUSTOM CHARACTER CARD FORGE (10 COINS · LV.1 · START AT 0 + 78 STAT POOL) */}
      {showCustomForge && (
        <section
          aria-label="Custom Character Card Forge"
          className="rounded-3xl bg-[#1A0B2E]/80 backdrop-blur-md border border-white/20 border-t border-t-white/30 shadow-[0_20px_50px_rgba(0,0,0,0.85)] p-4 space-y-4"
        >
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <h2 className="font-crest text-sm font-black tracking-[0.18em] uppercase text-amber-200">
                Custom Character Card
              </h2>
              <p className="text-[11px] text-white/60 mt-0.5">
                Starts at Lv. 1 &amp; 0 stats · Distribute {CUSTOM_CHARACTER_STAT_POOL} points yourself
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-black italic text-amber-300 tabular-nums shrink-0">
              <Coins className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
              {CUSTOM_CHARACTER_PRICE} Coins
            </span>
          </div>

          {/* Live Interactive Preview */}
          <div className="flex flex-col items-center py-1">
            <div className="w-[144px]">
              <CharacterCard character={previewCharacter} />
            </div>
            <span className="mt-1.5 text-[10px] text-white/50">
              Live Card Preview · Lv. 1
            </span>
          </div>

          <form onSubmit={handleSubmitCustomCard} className="space-y-3">
            {/* Image Input: Upload or Paste URL */}
            <div className="space-y-1.5">
              <label
                htmlFor="custom-char-url"
                className="block text-[11px] font-semibold text-white/80"
              >
                Character Portrait Image
              </label>
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  aria-label="Upload custom character image file"
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isProcessingUpload}
                  className="shrink-0 min-h-[40px] px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-bold text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isProcessingUpload ? 'Loading...' : 'Upload Image'}</span>
                </button>
                <input
                  id="custom-char-url"
                  type="text"
                  value={uploadedFileName ? '' : customImageUrl}
                  onChange={(e) => {
                    setFormError(null);
                    setUploadedFileName(null);
                    setCustomImageUrl(e.target.value);
                  }}
                  placeholder={
                    uploadedFileName
                      ? `Uploaded: ${uploadedFileName}`
                      : 'Or paste image URL (https://...)'
                  }
                  className="flex-1 min-w-0 min-h-[40px] rounded-xl bg-black/60 border border-white/20 px-3 text-xs text-white placeholder:text-white/55 focus:outline-none focus:border-white"
                />
                {customImageUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setCustomImageUrl('');
                      setUploadedFileName(null);
                    }}
                    aria-label="Clear custom image"
                    className="shrink-0 w-9 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-white/70 hover:text-white cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            {/* Name & Title */}
            <div className="grid grid-cols-1 gap-2.5">
              <div>
                <label
                  htmlFor="custom-char-name"
                  className="block text-[11px] font-semibold text-white/80 mb-1"
                >
                  Character Name
                </label>
                <input
                  id="custom-char-name"
                  type="text"
                  maxLength={24}
                  value={customName}
                  onChange={(e) => {
                    setFormError(null);
                    setCustomName(e.target.value);
                  }}
                  placeholder="e.g. Eclipse Ronin"
                  className="w-full min-h-[40px] rounded-xl bg-black/60 border border-white/20 px-3 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-white"
                />
              </div>

              <div>
                <label
                  htmlFor="custom-char-title"
                  className="block text-[11px] font-semibold text-white/80 mb-1"
                >
                  Card Title (Optional)
                </label>
                <input
                  id="custom-char-title"
                  type="text"
                  maxLength={36}
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="e.g. Wanderer of the Seventh Tide"
                  className="w-full min-h-[40px] rounded-xl bg-black/60 border border-white/20 px-3 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-white"
                />
              </div>
            </div>

            {/* Primary Attribute */}
            <div>
              <span className="block text-[11px] font-semibold text-white/80 mb-1.5">
                Primary Attribute
              </span>
              <div className="grid grid-cols-6 gap-1">
                {PRIMARY_TYPES.map((type) => {
                  const active = customPrimaryType === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => handlePrimaryTypeSelect(type)}
                      className={`min-h-[34px] rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                        active
                          ? 'bg-white text-black'
                          : 'bg-black/50 border border-white/15 text-white/75 hover:text-white'
                      }`}
                    >
                      {type}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Unique Frame Aura Style */}
            <div>
              <span className="block text-[11px] font-semibold text-white/80 mb-1.5">
                Card Finish &amp; Aura
              </span>
              <div className="grid grid-cols-4 gap-1.5">
                {VARIANT_KEYS.map((key) => {
                  const cfg = CHARACTER_VARIANT_STYLES[key];
                  const active = customVariant === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setCustomVariant(key)}
                      className={`min-h-[32px] px-2 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-white text-black'
                          : 'bg-black/50 border border-white/15 text-white/75 hover:text-white'
                      }`}
                    >
                      {cfg.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom 0-Start Stat Point Pool Allocator */}
            <div className="rounded-2xl bg-black/45 border border-white/15 p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="block text-[11px] font-bold text-white">
                    Allocate Stat Points (Start: 0)
                  </span>
                  <span className="block text-[10px] text-cyan-300 font-semibold tabular-nums">
                    Remaining: {remainingPoints} / {CUSTOM_CHARACTER_STAT_POOL} pts
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setFormError(null);
                      setCustomStats({ ...STAT_PRESETS_BY_TYPE[customPrimaryType] });
                    }}
                    className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-[10px] font-bold text-white cursor-pointer"
                  >
                    Recommended
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFormError(null);
                      setCustomStats({ ...ZERO_CUSTOM_STATS });
                    }}
                    aria-label="Reset custom stats to 0"
                    className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-white/75 hover:text-white cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {STAT_KEYS.map((statKey) => {
                  const val = customStats[statKey];
                  return (
                    <div
                      key={statKey}
                      className="flex items-center justify-between gap-1 rounded-xl bg-black/60 border border-white/15 px-2 py-1.5"
                    >
                      <span className="text-[10px] font-black uppercase text-white/70 w-7">
                        {statKey}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={val <= 0}
                          onClick={() => adjustCustomStat(statKey, -1)}
                          aria-label={`Decrease ${statKey.toUpperCase()}`}
                          className="w-6 h-6 rounded-md bg-white/10 hover:bg-white/20 disabled:opacity-30 flex items-center justify-center text-white cursor-pointer"
                        >
                          <Minus className="w-3 h-3" aria-hidden="true" />
                        </button>
                        <input
                          type="number"
                          min={0}
                          max={CUSTOM_CHARACTER_STAT_POOL}
                          value={val}
                          onChange={(e) => handleStatInput(statKey, e.target.value)}
                          aria-label={`Custom ${statKey.toUpperCase()} stat`}
                          className="w-9 bg-transparent text-center text-xs font-extrabold italic tabular-nums text-white focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={remainingPoints <= 0}
                          onClick={() => adjustCustomStat(statKey, 1)}
                          aria-label={`Increase ${statKey.toUpperCase()}`}
                          className="w-6 h-6 rounded-md bg-white/15 hover:bg-white/25 disabled:opacity-30 flex items-center justify-center text-white cursor-pointer"
                        >
                          <Plus className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {formError && (
              <p role="alert" className="text-xs font-semibold text-red-400">
                {formError}
              </p>
            )}

            <button
              type="submit"
              disabled={coins < CUSTOM_CHARACTER_PRICE}
              className={`w-full min-h-[44px] rounded-full text-xs font-black uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                coins >= CUSTOM_CHARACTER_PRICE
                  ? 'bg-white text-black hover:bg-zinc-200 cursor-pointer'
                  : 'bg-white/10 border border-white/20 text-white/45 cursor-not-allowed'
              }`}
            >
              {isValidImageSource(customImageUrl) ? (
                <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <ImagePlus className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>Create Custom Card · {CUSTOM_CHARACTER_PRICE} Coins</span>
            </button>
          </form>
        </section>
      )}

      {/* Character Card Inspect Sub-Modal */}
      {inspectChar &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[130] bg-black/90 flex items-center justify-center px-4 py-6 overflow-y-auto"
            onClick={() => setInspectChar(null)}
          >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[348px] max-h-[90vh] overflow-y-auto no-scrollbar rounded-3xl bg-[#1A0B2E]/90 backdrop-blur-md border border-white/20 p-5 text-white flex flex-col items-center gap-3 shadow-[0_20px_50px_rgba(0,0,0,0.9)]"
          >
            <div className="w-full flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setInspectChar(null)}
                aria-label="Back to Store"
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 border border-white/25 text-[11px] font-bold uppercase tracking-wider text-white cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                Back
              </button>
              <span className="text-[10px] font-black uppercase tracking-[0.18em] text-white/60">
                Inspect Contender
              </span>
            </div>
            <div className="w-[210px]">
              <CharacterCard character={inspectChar} />
            </div>
            <div className="w-full text-center space-y-1">
              <h3 className="font-crest text-lg font-extrabold uppercase tracking-wider text-white">
                {inspectChar.name}
              </h3>
              <p className="text-[11px] font-semibold text-white/60 tabular-nums">
                Lv. {inspectChar.level} · {inspectChar.title || 'Contender'} ·{' '}
                {inspectChar.primaryType} · {inspectChar.stats.wil} WIL ({sumPlayerStats(inspectChar.stats)} Pts)
              </p>
              {inspectChar.lore && (
                <p className="text-xs text-white/75 leading-relaxed pt-1">
                  {inspectChar.lore}
                </p>
              )}
            </div>
            <div className="w-full flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setInspectChar(null)}
                className="flex-1 min-h-[40px] rounded-full bg-white/10 border border-white/20 text-xs font-bold text-white hover:bg-white/20 cursor-pointer"
              >
                Close
              </button>
              {activeCharacterId === inspectChar.id ? (
                <button
                  type="button"
                  disabled
                  className="flex-1 min-h-[40px] rounded-full bg-emerald-400/20 border border-emerald-400/40 text-xs font-bold text-emerald-200"
                >
                  Equipped
                </button>
              ) : Boolean(inspectChar.isCustom) ||
                ownedIds.includes(inspectChar.id) ? (
                <button
                  type="button"
                  onClick={() => {
                    onEquipCharacter(inspectChar.id);
                    setStoreNotice(`${inspectChar.name} equipped.`);
                    setInspectChar(null);
                  }}
                  className="flex-1 min-h-[40px] rounded-full bg-white text-black text-xs font-bold hover:bg-zinc-200 cursor-pointer"
                >
                  Equip
                </button>
              ) : (
                <button
                  type="button"
                  disabled={coins < (inspectChar.price ?? CHARACTER_STORE_PRICE)}
                  onClick={() => {
                    handleBuyCatalog(inspectChar);
                    setInspectChar(null);
                  }}
                  className="flex-1 min-h-[40px] rounded-full bg-white text-black text-xs font-bold hover:bg-zinc-200 disabled:opacity-40 cursor-pointer"
                >
                  Buy · {inspectChar.price ?? CHARACTER_STORE_PRICE} Coins
                </button>
              )}
            </div>
          </div>
        </div>,
          document.body
        )}
    </div>
  );
};
