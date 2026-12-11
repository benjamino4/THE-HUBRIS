import test from 'node:test';
import assert from 'node:assert/strict';
import { STARTER_INVENTORY } from '../data/skills';
import { triggerPackSliceHaptic } from './haptics';
import {
  buildDarkFantasyPackArtworkUrl,
  buildDarkFantasySliceTheme,
  buildRevealedCardArtworkUrl,
  selectFeaturedPackCard,
} from './packArtwork';

test('buildDarkFantasyPackArtworkUrl emits pure SVG data URI styled in obsidian, crimson, and gold', () => {
  const url = buildDarkFantasyPackArtworkUrl();
  assert.ok(url.startsWith('data:image/svg+xml;charset=utf-8,'));
  const decoded = decodeURIComponent(url.replace('data:image/svg+xml;charset=utf-8,', ''));
  assert.match(decoded, /#050308|#09050d/i);
  assert.match(decoded, /#dc2626|#7f1d1d/i);
  assert.match(decoded, /#fbbf24|#fef08a/i);
  assert.match(decoded, /THE TIDE/);
});

test('buildRevealedCardArtworkUrl embeds revealed card name, effect, and cost cleanly', () => {
  const sample = STARTER_INVENTORY[0];
  const url = buildRevealedCardArtworkUrl(sample);
  assert.ok(url.startsWith('data:image/svg+xml;charset=utf-8,'));
  const decoded = decodeURIComponent(url.replace('data:image/svg+xml;charset=utf-8,', ''));
  assert.ok(decoded.includes(sample.name));
  assert.ok(decoded.includes('STAR STREAM RELIC'));
});

test('buildDarkFantasySliceTheme configures obsidian, crimson, and gold palette tokens', () => {
  const theme = buildDarkFantasySliceTheme('Mythic');
  assert.equal(theme.background, '#05030b');
  assert.equal(theme.seam, '#dc2626');
  assert.equal(theme.rim, '#fbbf24');
  assert.equal(theme.hint, '#fbbf24');
  assert.equal(theme.cardBack?.emblem, '#fbbf24');
  assert.equal(theme.cornerRadius, 14);
});

test('selectFeaturedPackCard prefers highest rarity or cursed card', () => {
  const featured = selectFeaturedPackCard(STARTER_INVENTORY);
  assert.ok(featured);
  assert.equal(featured?.isCursed || featured?.rarity === 'Mythic', true);
});

test('triggerPackSliceHaptic invokes Telegram.WebApp.HapticFeedback across slice stages', () => {
  const impacts: string[] = [];
  const notifications: string[] = [];
  const mockWin = {
    Telegram: {
      WebApp: {
        HapticFeedback: {
          impactOccurred: (s: string) => impacts.push(s),
          notificationOccurred: (n: string) => notifications.push(n),
        },
      },
    },
  };

  assert.equal(triggerPackSliceHaptic('tick', mockWin), true);
  assert.equal(triggerPackSliceHaptic('slice', mockWin), true);
  assert.equal(triggerPackSliceHaptic('reveal', mockWin), true);
  assert.deepEqual(impacts, ['light', 'heavy', 'medium']);
  assert.deepEqual(notifications, ['success', 'success']);
});
