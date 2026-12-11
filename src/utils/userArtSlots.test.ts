import test from 'node:test';
import assert from 'node:assert/strict';
import {
  KNIGHT_ART_PATH,
  NEBULA_BG_PATH,
  resolveUserUploadedCharacterArt,
  USER_IMAGE_ASSET_MANIFEST,
} from './userArtSlots';
import { STARTER_CHARACTER_ID } from '../data/characters';

test('resolveUserUploadedCharacterArt returns null local path and preserves custom uploads', () => {
  const starter = resolveUserUploadedCharacterArt({
    id: STARTER_CHARACTER_ID,
  });
  assert.equal(starter.customUrl, null);
  assert.equal(starter.localPublicPath, null);

  const custom = resolveUserUploadedCharacterArt({
    id: 'custom-1',
    imageUrl: 'data:image/jpeg;base64,abc',
  });
  assert.equal(custom.customUrl, 'data:image/jpeg;base64,abc');
  assert.equal(custom.localPublicPath, null);
});

test('USER_IMAGE_ASSET_MANIFEST and bundled paths are empty when image assets are removed', () => {
  assert.equal(NEBULA_BG_PATH, '');
  assert.equal(KNIGHT_ART_PATH, '');
  assert.equal(USER_IMAGE_ASSET_MANIFEST.length, 0);
});
