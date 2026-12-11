import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clearPlayedSoundLog,
  getPlayedSoundLog,
  getSoundCueSpec,
  playSoundEffect,
} from './audioEngine';

test('getSoundCueSpec returns distinct specs for whoosh, clang, and chime', () => {
  const whoosh = getSoundCueSpec('whoosh');
  const clang = getSoundCueSpec('clang');
  const chime = getSoundCueSpec('chime');

  assert.equal(whoosh.type, 'whoosh');
  assert.equal(clang.type, 'clang');
  assert.equal(chime.type, 'chime');
  assert.ok(chime.baseFreqHz > clang.baseFreqHz);
});

test('playSoundEffect records cue safely even without browser AudioContext', () => {
  clearPlayedSoundLog();
  playSoundEffect('whoosh');
  playSoundEffect('clang');
  playSoundEffect('chime');
  assert.deepEqual([...getPlayedSoundLog()], ['whoosh', 'clang', 'chime']);
});
