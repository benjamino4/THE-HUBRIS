export type SoundEffectType = 'whoosh' | 'clang' | 'chime';

export interface SoundCueSpec {
  type: SoundEffectType;
  durationSec: number;
  baseFreqHz: number;
  endFreqHz: number;
  gainPeak: number;
}

const SOUND_SPECS: Record<SoundEffectType, SoundCueSpec> = {
  whoosh: {
    type: 'whoosh',
    durationSec: 0.22,
    baseFreqHz: 240,
    endFreqHz: 980,
    gainPeak: 0.16,
  },
  clang: {
    type: 'clang',
    durationSec: 0.34,
    baseFreqHz: 440,
    endFreqHz: 1180,
    gainPeak: 0.22,
  },
  chime: {
    type: 'chime',
    durationSec: 0.48,
    baseFreqHz: 880,
    endFreqHz: 1760,
    gainPeak: 0.18,
  },
};

export function getSoundCueSpec(type: SoundEffectType): SoundCueSpec {
  return SOUND_SPECS[type];
}

let sharedAudioCtx: AudioContext | null = null;
let isMutedState = false;
const playedSoundLog: SoundEffectType[] = [];

export function setAudioMuted(muted: boolean): void {
  isMutedState = muted;
}

export function isAudioMuted(): boolean {
  return isMutedState;
}

export function getPlayedSoundLog(): readonly SoundEffectType[] {
  return playedSoundLog;
}

export function clearPlayedSoundLog(): void {
  playedSoundLog.length = 0;
}

function getOrCreateAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function unlockAudioEngine(): boolean {
  const ctx = getOrCreateAudioContext();
  return Boolean(ctx);
}

/**
 * Plays synthesized AAA game SFX ('whoosh' for card swipes, 'clang' for attacks,
 * 'chime' for Stigma activations) using Web Audio API with zero external audio bloat.
 */
export function playSoundEffect(type: SoundEffectType): boolean {
  playedSoundLog.push(type);
  if (typeof window !== 'undefined') {
    const win = window as unknown as { __sfxLog?: SoundEffectType[] };
    if (!Array.isArray(win.__sfxLog)) {
      win.__sfxLog = [];
    }
    win.__sfxLog.push(type);
  }

  if (isMutedState) return false;

  const ctx = getOrCreateAudioContext();
  if (!ctx) return false;

  try {
    const now = ctx.currentTime;
    const spec = getSoundCueSpec(type);

    if (type === 'whoosh') {
      // Filtered white-noise air sweep for crisp card swipe
      const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * spec.durationSec));
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.setValueAtTime(1.8, now);
      filter.frequency.setValueAtTime(spec.baseFreqHz, now);
      filter.frequency.exponentialRampToValueAtTime(spec.endFreqHz, now + spec.durationSec * 0.75);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(spec.gainPeak, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + spec.durationSec);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + spec.durationSec);
      return true;
    }

    if (type === 'clang') {
      // Dual inharmonic metallic oscillators + sharp transient ring for sword/attack impact
      const ratios = [1, 1.48, 2.31];
      ratios.forEach((ratio, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx === 0 ? 'triangle' : 'sine';
        const freq = spec.baseFreqHz * ratio;
        osc.frequency.setValueAtTime(freq * 1.15, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.85, now + spec.durationSec);

        const peak = spec.gainPeak / (idx + 1);
        gain.gain.setValueAtTime(peak, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + spec.durationSec);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + spec.durationSec);
      });
      return true;
    }

    // 'chime': Star Stream crystalline harmonic triad (A5 -> C#6 -> E6)
    const freqs = [880, 1108.73, 1318.51];
    freqs.forEach((freq, idx) => {
      const start = now + idx * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(spec.gainPeak * 0.85, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.36);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.38);
    });
    return true;
  } catch {
    return false;
  }
}

let lastDigitalTickMs = 0;

/**
 * Plays a short, ultra-crisp holographic telemetry pulse during dialogue typing.
 */
export function playDigitalGlyphTick(): boolean {
  if (isMutedState || typeof window === 'undefined') return false;
  const nowMs = Date.now();
  if (nowMs - lastDigitalTickMs < 62) return false;
  lastDigitalTickMs = nowMs;

  const ctx = getOrCreateAudioContext();
  if (!ctx || ctx.state !== 'running') return false;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(920 + Math.random() * 440, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.028);

    gain.gain.setValueAtTime(0.025, now);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.032);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.034);
    return true;
  } catch {
    return false;
  }
}

/**
 * Hard audio cutout for chapter cliffhanger endings before [MAIN SCENARIO CLEARED].
 */
export function triggerCliffhangerAudioCut(): void {
  if (typeof window === 'undefined') return;
  try {
    if (sharedAudioCtx && sharedAudioCtx.state === 'running') {
      sharedAudioCtx.suspend().catch(() => {});
    }
    const win = window as unknown as { __audioCutTriggered?: number };
    win.__audioCutTriggered = (win.__audioCutTriggered || 0) + 1;
  } catch {
    // Ignore audio context errors cleanly
  }
}

