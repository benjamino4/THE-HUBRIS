import type { ThemeOptions } from 'pack-opener-js';
import type { SkillCardData } from '../types';
import { getRarityFXProfile, normalizeRarity, type RarityTier } from './packEffects';
import { getTcgSkillMetadata } from './skillCardVisuals';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function wrapTextLines(input: string, maxChars: number, maxLines: number): string[] {
  const words = input.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      current = word;
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length > maxLines) {
    return lines.slice(0, maxLines);
  }
  return lines;
}

export function encodeSvgDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * Pure vector obsidian, crimson, and gold booster pack artwork data URL
 * passed into pack-opener-js (assets.pack.url) with zero raster files.
 */
export function buildDarkFantasyPackArtworkUrl(): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="780" viewBox="0 0 520 780">
  <defs>
    <linearGradient id="foilBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#19050b"/>
      <stop offset="38%" stop-color="#09050d"/>
      <stop offset="72%" stop-color="#2a0612"/>
      <stop offset="100%" stop-color="#050308"/>
    </linearGradient>
    <radialGradient id="crimsonCore" cx="50%" cy="46%" r="54%">
      <stop offset="0%" stop-color="#dc2626" stop-opacity="0.62"/>
      <stop offset="45%" stop-color="#7f1d1d" stop-opacity="0.34"/>
      <stop offset="100%" stop-color="#050308" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="goldTrim" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#fef08a"/>
      <stop offset="50%" stop-color="#d97706"/>
      <stop offset="100%" stop-color="#fde047"/>
    </linearGradient>
    <pattern id="crimp" width="10" height="34" patternUnits="userSpaceOnUse">
      <rect x="0" y="0" width="4" height="34" fill="#ffffff" fill-opacity="0.16"/>
      <rect x="4" y="0" width="6" height="34" fill="#000000" fill-opacity="0.35"/>
    </pattern>
  </defs>

  <rect width="520" height="780" rx="22" fill="url(#foilBg)"/>
  <rect width="520" height="780" rx="22" fill="url(#crimsonCore)"/>

  <!-- Top and bottom foil crimps -->
  <rect x="0" y="0" width="520" height="36" fill="url(#crimp)"/>
  <rect x="0" y="744" width="520" height="36" fill="url(#crimp)"/>
  <line x1="20" y1="158" x2="500" y2="158" stroke="url(#goldTrim)" stroke-width="2" stroke-dasharray="10 8" stroke-opacity="0.72"/>

  <!-- Outer dark fantasy filigree border -->
  <rect x="18" y="48" width="484" height="684" rx="16" fill="none" stroke="url(#goldTrim)" stroke-width="3" stroke-opacity="0.72"/>
  <rect x="28" y="58" width="464" height="664" rx="12" fill="none" stroke="#dc2626" stroke-width="1.5" stroke-opacity="0.7"/>

  <!-- Corner diamond ornaments -->
  <polygon points="34,76 46,64 58,76 46,88" fill="url(#goldTrim)"/>
  <polygon points="462,76 474,64 486,76 474,88" fill="url(#goldTrim)"/>
  <polygon points="34,704 46,692 58,704 46,716" fill="url(#goldTrim)"/>
  <polygon points="462,704 474,692 486,704 474,716" fill="url(#goldTrim)"/>

  <!-- Top Bureau Header -->
  <text x="260" y="106" text-anchor="middle" font-family="Cinzel, Georgia, serif" font-size="16" font-weight="700" letter-spacing="6" fill="#fca5a5">DOKKAEBI ARCHIVE</text>
  <text x="260" y="132" text-anchor="middle" font-family="monospace" font-size="13" font-weight="700" letter-spacing="4" fill="#fbbf24">SLICE SEAL ABOVE</text>

  <!-- Central Ritual Sigil Crest -->
  <circle cx="260" cy="368" r="138" fill="#09050e" fill-opacity="0.88" stroke="url(#goldTrim)" stroke-width="3.5"/>
  <circle cx="260" cy="368" r="118" fill="none" stroke="#dc2626" stroke-width="2" stroke-dasharray="8 6"/>
  <polygon points="260,248 282,346 380,368 282,390 260,488 238,390 140,368 238,346" fill="url(#goldTrim)" fill-opacity="0.92"/>
  <circle cx="260" cy="368" r="34" fill="#7f1d1d" stroke="#fef08a" stroke-width="3"/>
  <polygon points="260,342 276,368 260,394 244,368" fill="#fef08a"/>

  <!-- Title Plate -->
  <text x="260" y="566" text-anchor="middle" font-family="Cinzel, Georgia, serif" font-size="44" font-weight="900" letter-spacing="5" fill="url(#goldTrim)">THE TIDE</text>
  <text x="260" y="604" text-anchor="middle" font-family="Cinzel, Georgia, serif" font-size="19" font-weight="700" letter-spacing="6" fill="#fecaca">ABYSSAL FOIL PACK</text>
  <rect x="130" y="632" width="260" height="36" rx="18" fill="#160711" stroke="url(#goldTrim)" stroke-width="1.5"/>
  <text x="260" y="655" text-anchor="middle" font-family="monospace" font-size="14" font-weight="700" letter-spacing="3" fill="#fde68a">3 TACTICAL SKILLS</text>
</svg>`;
  return encodeSvgDataUrl(svg);
}

/**
 * Generates dark fantasy SVG card artwork carrying the revealed SkillCardData
 * fields so pack-opener-js displays the actual pulled relic face.
 */
export function buildRevealedCardArtworkUrl(card: SkillCardData): string {
  const meta = getTcgSkillMetadata(card);
  const tier = normalizeRarity(card.rarity);
  const isCursed = Boolean(card.isCursed);
  const accentPrimary = isCursed
    ? '#f43f5e'
    : tier === 'Mythic'
      ? '#fbbf24'
      : tier === 'Epic'
        ? '#e879f9'
        : tier === 'Rare'
          ? '#38bdf8'
          : '#d97706';
  const accentSecondary = isCursed ? '#881337' : '#991b1b';
  const badgeText = isCursed ? 'CURSED HEX' : `${tier.toUpperCase()} · LV.${card.level ?? 1}`;
  const effectLines = wrapTextLines(card.effect, 28, 3);
  const safeName = escapeXml(card.name);
  const safeType = escapeXml(`${meta.typeLabel} · ${meta.collectorNumber}`);
  const safeMove = escapeXml(meta.moveLabel);
  const safeStat = escapeXml(meta.impactStat);
  const safeCost = escapeXml(String(card.cost ?? 1));

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="728" viewBox="0 0 520 728">
  <defs>
    <linearGradient id="obsidianBg" x1="0" y1="0" x2="0.8" y2="1">
      <stop offset="0%" stop-color="#1b0711"/>
      <stop offset="46%" stop-color="#0b0710"/>
      <stop offset="100%" stop-color="#040206"/>
    </linearGradient>
    <radialGradient id="sigilHalo" cx="50%" cy="40%" r="48%">
      <stop offset="0%" stop-color="${accentPrimary}" stop-opacity="0.48"/>
      <stop offset="60%" stop-color="${accentSecondary}" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#050308" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="goldBorder" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#fef08a"/>
      <stop offset="45%" stop-color="${accentPrimary}"/>
      <stop offset="100%" stop-color="#b45309"/>
    </linearGradient>
  </defs>

  <rect width="520" height="728" rx="26" fill="url(#obsidianBg)"/>
  <rect width="520" height="728" rx="26" fill="url(#sigilHalo)"/>
  <rect x="14" y="14" width="492" height="700" rx="20" fill="none" stroke="url(#goldBorder)" stroke-width="5"/>
  <rect x="26" y="26" width="468" height="676" rx="14" fill="none" stroke="#dc2626" stroke-opacity="0.55" stroke-width="1.5"/>

  <!-- Header Plate -->
  <rect x="34" y="34" width="452" height="72" rx="12" fill="#120711" stroke="url(#goldBorder)" stroke-width="1.5"/>
  <text x="52" y="64" font-family="Cinzel, Georgia, serif" font-size="22" font-weight="900" fill="#fef3c7">${safeName}</text>
  <text x="52" y="88" font-family="monospace" font-size="13" font-weight="700" letter-spacing="2" fill="#fca5a5">${safeType}</text>

  <!-- Gold Cost Crystal -->
  <polygon points="444,44 470,70 444,96 418,70" fill="#991b1b" stroke="#fde047" stroke-width="2.5"/>
  <text x="444" y="77" text-anchor="middle" font-family="Cinzel, Georgia, serif" font-size="22" font-weight="900" fill="#fef08a">${safeCost}</text>

  <!-- Central Dark Fantasy Sigil Frame -->
  <rect x="34" y="122" width="452" height="310" rx="16" fill="#07040b" stroke="url(#goldBorder)" stroke-width="2"/>
  <circle cx="260" cy="277" r="108" fill="none" stroke="${accentPrimary}" stroke-opacity="0.6" stroke-width="2" stroke-dasharray="8 6"/>
  <circle cx="260" cy="277" r="78" fill="#180814" stroke="#fbbf24" stroke-width="2.5"/>
  <polygon points="260,185 280,257 352,277 280,297 260,369 240,297 168,277 240,257" fill="${accentPrimary}" fill-opacity="0.88"/>
  <circle cx="260" cy="277" r="22" fill="#09040b" stroke="#fef08a" stroke-width="2.5"/>

  <!-- Rarity Plaque -->
  <rect x="130" y="408" width="260" height="32" rx="16" fill="#190811" stroke="#fbbf24" stroke-width="1.5"/>
  <text x="260" y="429" text-anchor="middle" font-family="monospace" font-size="14" font-weight="800" letter-spacing="3" fill="#fde68a">${escapeXml(badgeText)}</text>

  <!-- Rules / Effect Box -->
  <rect x="34" y="458" width="452" height="196" rx="14" fill="#100813" stroke="rgba(251,191,36,0.45)" stroke-width="1.5"/>
  <text x="54" y="496" font-family="Cinzel, Georgia, serif" font-size="20" font-weight="800" fill="#fbbf24">${safeMove}</text>
  <text x="466" y="498" text-anchor="end" font-family="Cinzel, Georgia, serif" font-size="26" font-weight="900" fill="#ffffff">${safeStat}</text>
  <line x1="54" y1="514" x2="466" y2="514" stroke="rgba(255,255,255,0.16)" stroke-width="1.5"/>
  ${effectLines
    .map(
      (line, idx) =>
        `<text x="54" y="${548 + idx * 32}" font-family="sans-serif" font-size="20" font-weight="600" fill="#f4f4f5">${escapeXml(line)}</text>`
    )
    .join('\n  ')}

  <!-- Footer -->
  <text x="40" y="684" font-family="monospace" font-size="13" font-weight="700" fill="#fca5a5">${escapeXml(meta.collectorNumber)}</text>
  <text x="480" y="684" text-anchor="end" font-family="Cinzel, Georgia, serif" font-size="14" font-weight="800" fill="#fde68a">STAR STREAM RELIC</text>
</svg>`;
  return encodeSvgDataUrl(svg);
}

/**
 * Selects the highest-impact showcase card from the pack pull (preferring Mythic / Cursed / Epic / Rare).
 */
export function selectFeaturedPackCard(cards: SkillCardData[]): SkillCardData | null {
  if (cards.length === 0) return null;
  const score = (c: SkillCardData): number => {
    const tierScore: Record<RarityTier, number> = {
      Common: 1,
      Rare: 2,
      Epic: 3,
      Mythic: 4,
    };
    return (c.isCursed ? 5 : 0) + tierScore[normalizeRarity(c.rarity)];
  };
  return cards.reduce((best, cur) => (score(cur) > score(best) ? cur : best), cards[0]);
}

/**
 * Obsidian (#05030b), Crimson (#dc2626), and Gold (#fbbf24) dark fantasy theme
 * for pack-opener-js `slice` variant.
 */
export function buildDarkFantasySliceTheme(rarity?: string): ThemeOptions {
  const fx = getRarityFXProfile(rarity);
  const useRarityGlow = rarity ? fx.primaryColor : '#dc2626';

  return {
    background: '#05030b',
    glow: useRarityGlow,
    rim: '#fbbf24',
    bloom: '#7f1d1d',
    beam: '#fbbf24',
    spark: '#fef08a',
    seam: '#dc2626',
    hint: '#fbbf24',
    cardBack: {
      top: '#1b0711',
      mid: '#0c050d',
      bottom: '#050308',
      sheen: 'rgba(251, 191, 36, 0.35)',
      line: 'rgba(220, 38, 38, 0.45)',
      emblem: '#fbbf24',
    },
    cornerRadius: 14,
    badgeFont: "'Cinzel', Georgia, serif",
  };
}
