import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateMaxWil,
  CHARACTER_CATALOG,
  CHARACTER_STORE_PRICE,
  CUSTOM_CHARACTER_PRICE,
  CUSTOM_CHARACTER_STAT_POOL,
  DEFAULT_REGULAR_STATS,
  STARTER_CHARACTER_ID,
  STAT_POINTS_PER_LEVEL,
} from '../data/characters';
import {
  allocateCharacterStatPoint,
  applyCharacterXpGain,
  createCustomCharacterCard,
  createInitialCharacterProgress,
  getAllOwnedCharacters,
  normalizeLegacyStats,
  pickArenaOpponent,
  purchaseCatalogCharacter,
  resolveActiveCharacter,
  sumPlayerStats,
} from './characterStore';

test('starter character defaults to Level 1 with all 4 stats at 10, while store cards start Lv. 1 with unique stats', () => {
  assert.equal(CHARACTER_CATALOG.length, 9);
  const starter = CHARACTER_CATALOG.find((c) => c.id === STARTER_CHARACTER_ID)!;
  assert.equal(starter.level, 1);
  assert.deepEqual(starter.stats, DEFAULT_REGULAR_STATS);
  const starterTotal = sumPlayerStats(starter.stats);
  assert.equal(starterTotal, 40);

  const purchasable = CHARACTER_CATALOG.filter((c) => c.id !== STARTER_CHARACTER_ID);
  assert.equal(purchasable.length, 8);
  const statSignatures = new Set<string>();
  for (const char of purchasable) {
    assert.equal(char.level, 1);
    assert.equal(char.price, CHARACTER_STORE_PRICE);
    assert.equal(char.price, 10);
    assert.equal(char.imageUrl, '');
    assert.ok(char.lore && char.lore.length > 0);
    const total = sumPlayerStats(char.stats);
    assert.ok(
      total > starterTotal && total <= CUSTOM_CHARACTER_STAT_POOL,
      `${char.name} total ${total} should exceed ${starterTotal} and fit within ${CUSTOM_CHARACTER_STAT_POOL}`
    );
    statSignatures.add(JSON.stringify(char.stats));
  }
  assert.equal(statSignatures.size, purchasable.length);
});

test('purchaseCatalogCharacter deducts 10 coins, unlocks character, and rejects duplicates or insufficient coins', () => {
  const res = purchaseCatalogCharacter({
    coins: 120,
    ownedIds: [STARTER_CHARACTER_ID],
    characterId: 'char-astral-oracle',
  });
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.nextCoins, 110);
    assert.equal(res.character.name, 'Astral Oracle');
    assert.ok(res.nextOwnedIds.includes('char-astral-oracle'));
  }

  const dup = purchaseCatalogCharacter({
    coins: 110,
    ownedIds: [STARTER_CHARACTER_ID, 'char-astral-oracle'],
    characterId: 'char-astral-oracle',
  });
  assert.equal(dup.ok, false);

  const broke = purchaseCatalogCharacter({
    coins: 5,
    ownedIds: [STARTER_CHARACTER_ID],
    characterId: 'char-solar-sovereign',
  });
  assert.equal(broke.ok, false);
});

test('createCustomCharacterCard starts from 0 stats, enforces 52-point pool across PWR/SHD/GUI/WIL', () => {
  const zeroStats = createCustomCharacterCard({
    coins: 50,
    level: 1,
    input: {
      name: 'Empty Stats Hero',
      imageUrl: 'data:image/jpeg;base64,abc',
      primaryType: 'PWR',
      variant: 'crimson',
      stats: { pwr: 0, shd: 0, gui: 0, wil: 0 },
    },
  });
  assert.equal(zeroStats.ok, false);

  const overPool = createCustomCharacterCard({
    coins: 50,
    level: 1,
    input: {
      name: 'Over Budget Hero',
      imageUrl: 'data:image/jpeg;base64,abc',
      primaryType: 'PWR',
      variant: 'crimson',
      stats: { pwr: 30, shd: 15, gui: 10, wil: 10 },
    },
  });
  assert.equal(overPool.ok, false);

  const created = createCustomCharacterCard({
    coins: 50,
    level: 1,
    idOverride: 'custom-hero-1',
    input: {
      name: 'Solar Nomad',
      title: 'Wandering Eclipse',
      imageUrl: 'https://example.com/nomad.png',
      primaryType: 'SHD',
      variant: 'solar',
      stats: { pwr: 12, shd: 18, gui: 10, wil: 12 },
    },
  });
  assert.equal(created.ok, true);
  if (created.ok) {
    assert.equal(created.nextCoins, 50 - CUSTOM_CHARACTER_PRICE);
    assert.equal(created.character.id, 'custom-hero-1');
    assert.equal(created.character.isCustom, true);
    assert.equal(created.character.level, 1);
    assert.equal(sumPlayerStats(created.character.stats), CUSTOM_CHARACTER_STAT_POOL);
    assert.equal(created.unspentCustomPoints, 0);
    assert.equal(created.character.maxWil, calculateMaxWil(12));
  }
});

test('level up awards stat points, allocates to PWR/WIL, and normalizes legacy 6-stat saves', () => {
  const migrated = normalizeLegacyStats({ str: 20, agi: 12, wis: 10, vit: 14, cha: 10, luk: 12 });
  assert.equal(migrated.wil, 14);
  assert.ok(migrated.pwr > 0 && migrated.shd > 0 && migrated.gui > 0);

  const initial = createInitialCharacterProgress(1);
  assert.equal(initial.level, 1);
  assert.equal(initial.unspentStatPoints, 0);

  const leveled = applyCharacterXpGain(initial, 120);
  assert.equal(leveled.levelsGained, 1);
  assert.equal(leveled.nextProgress.level, 2);
  assert.equal(leveled.nextProgress.xp, 20);
  assert.equal(leveled.nextProgress.unspentStatPoints, STAT_POINTS_PER_LEVEL);

  const up1 = allocateCharacterStatPoint({
    progress: leveled.nextProgress,
    statKey: 'pwr',
    amount: 2,
  });
  assert.equal(up1.ok, true);
  if (!up1.ok) return;

  const up2 = allocateCharacterStatPoint({
    progress: up1.nextProgress,
    statKey: 'wil',
    amount: 2,
  });
  assert.equal(up2.ok, true);
  if (!up2.ok) return;
  assert.equal(up2.nextProgress.unspentStatPoints, 0);

  const resolved = resolveActiveCharacter({
    activeCharacterId: STARTER_CHARACTER_ID,
    ownedIds: [STARTER_CHARACTER_ID],
    customCharacters: [],
    progressByCharacter: {
      [STARTER_CHARACTER_ID]: up2.nextProgress,
    },
  });
  assert.equal(resolved.level, 2);
  assert.equal(resolved.stats.pwr, 12);
  assert.equal(resolved.stats.wil, 12);
  assert.equal(resolved.maxWil, calculateMaxWil(12));
});

test('resolveActiveCharacter and pickArenaOpponent resolve custom cards and avoid mirror matches', () => {
  const custom = createCustomCharacterCard({
    coins: 100,
    level: 1,
    idOverride: 'custom-1',
    input: {
      name: 'Prism Mage',
      imageUrl: 'data:image/png;base64,xyz',
      primaryType: 'GUI',
      variant: 'prismatic',
      stats: { pwr: 10, shd: 10, gui: 20, wil: 12 },
    },
  });
  assert.equal(custom.ok, true);
  if (!custom.ok) return;

  const owned = getAllOwnedCharacters({
    ownedIds: [STARTER_CHARACTER_ID, 'char-shadow-shinobi'],
    customCharacters: [custom.character],
  });
  assert.equal(owned.length, 3);

  const active = resolveActiveCharacter({
    activeCharacterId: 'custom-1',
    ownedIds: [STARTER_CHARACTER_ID, 'char-shadow-shinobi'],
    customCharacters: [custom.character],
    progressByCharacter: {
      'custom-1': {
        level: 3,
        xp: 40,
        unspentStatPoints: 4,
        statUpgrades: { pwr: 0, shd: 1, gui: 5, wil: 0 },
      },
    },
  });
  assert.equal(active.name, 'Prism Mage');
  assert.equal(active.level, 3);
  assert.equal(active.stats.gui, 25);

  const shinobi = CHARACTER_CATALOG.find((c) => c.id === 'char-shadow-shinobi')!;
  const opponentVsShinobi = pickArenaOpponent(shinobi);
  assert.notEqual(opponentVsShinobi.id, shinobi.id);
});
