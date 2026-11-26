export type LetterTimbre = 'harp' | 'ocarina' | 'rune_marimba';

export interface LetterSoundSpec {
  letter: string;
  index: number;
  frequency: number;
  overtoneRatio: number;
  timbre: LetterTimbre;
  decaySec: number;
}

const VOWELS = new Set(['a', 'e', 'i', 'o', 'u']);
const RESONANTS = new Set(['l', 'm', 'n', 'r', 'w', 'y']);

// C4 = 261.6256 Hz; 26 chromatic steps cover C4 .. C#6 (261.6 Hz .. 1108.7 Hz),
// guaranteeing 26 distinct, crisp, pleasant musical pitches for A-Z.
const BASE_C4_HZ = 261.6256;

const LETTER_SPECS: Record<string, LetterSoundSpec> = {};

for (let i = 0; i < 26; i += 1) {
  const letter = String.fromCharCode(97 + i);
  const frequency = Number((BASE_C4_HZ * Math.pow(2, i / 12)).toFixed(2));
  let timbre: LetterTimbre = 'rune_marimba';
  let overtoneRatio = 2.5;
  let decaySec = 0.22;

  if (VOWELS.has(letter)) {
    timbre = 'harp';
    overtoneRatio = 2.0;
    decaySec = 0.3;
  } else if (RESONANTS.has(letter)) {
    timbre = 'ocarina';
    overtoneRatio = 1.5;
    decaySec = 0.26;
  } else {
    timbre = 'rune_marimba';
    overtoneRatio = 3.0;
    decaySec = 0.19;
  }

  LETTER_SPECS[letter] = {
    letter,
    index: i,
    frequency,
    overtoneRatio,
    timbre,
    decaySec,
  };
}

export function getLetterSoundSpec(rawLetter: string): LetterSoundSpec | null {
  const normalized = rawLetter.trim().toLowerCase();
  if (normalized.length !== 1) return null;
  return LETTER_SPECS[normalized] ?? null;
}

export function getAllLetterSoundSpecs(): LetterSoundSpec[] {
  return Object.values(LETTER_SPECS).sort((a, b) => a.index - b.index);
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private clickNoiseBuffer: AudioBuffer | null = null;

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') {
      return null;
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) {
      return null;
    }
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getClickBuffer(ctx: AudioContext): AudioBuffer {
    if (this.clickNoiseBuffer && this.clickNoiseBuffer.sampleRate === ctx.sampleRate) {
      return this.clickNoiseBuffer;
    }
    const length = Math.floor(ctx.sampleRate * 0.018);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      const env = Math.pow(1 - i / length, 2.2);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    this.clickNoiseBuffer = buffer;
    return buffer;
  }

  /**
   * Plays a unique crisp fantasy harp / ocarina / rune-marimba sound for each letter A-Z.
   */
  public playLetter(rawLetter: string): void {
    const spec = getLetterSoundSpec(rawLetter);
    if (!spec) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.linearRampToValueAtTime(0.24, now + 0.006);
    master.gain.exponentialRampToValueAtTime(0.0008, now + spec.decaySec);
    master.connect(ctx.destination);

    // Primary melodic body
    const bodyOsc = ctx.createOscillator();
    bodyOsc.type = spec.timbre === 'ocarina' ? 'sine' : 'triangle';
    bodyOsc.frequency.setValueAtTime(spec.frequency, now);
    // Tiny expressive upward rune-pluck pitch snap on attack
    bodyOsc.frequency.setValueAtTime(spec.frequency * 0.985, now);
    bodyOsc.frequency.exponentialRampToValueAtTime(spec.frequency, now + 0.016);
    bodyOsc.connect(master);

    // Sparkling harmonic overtone
    const shimmerOsc = ctx.createOscillator();
    const shimmerGain = ctx.createGain();
    shimmerOsc.type = 'sine';
    shimmerOsc.frequency.setValueAtTime(spec.frequency * spec.overtoneRatio, now);
    const shimmerLevel = spec.timbre === 'harp' ? 0.14 : spec.timbre === 'rune_marimba' ? 0.11 : 0.08;
    shimmerGain.gain.setValueAtTime(0.0001, now);
    shimmerGain.gain.linearRampToValueAtTime(shimmerLevel, now + 0.005);
    shimmerGain.gain.exponentialRampToValueAtTime(0.0008, now + spec.decaySec * 0.65);
    shimmerOsc.connect(shimmerGain);
    shimmerGain.connect(ctx.destination);

    // Crisp wooden/stone mallet tap transient
    const noise = ctx.createBufferSource();
    noise.buffer = this.getClickBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(Math.min(4200, spec.frequency * 2.8), now);
    filter.Q.setValueAtTime(2.6, now);
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(spec.timbre === 'rune_marimba' ? 0.12 : 0.06, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.018);
    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);

    bodyOsc.start(now);
    shimmerOsc.start(now);
    noise.start(now);

    bodyOsc.stop(now + spec.decaySec + 0.03);
    shimmerOsc.stop(now + spec.decaySec * 0.7 + 0.02);
    noise.stop(now + 0.02);
  }

  /**
   * Bright Zelda-inspired "Puzzle Solved / Treasure Discovered" ascending chime fanfare.
   */
  public playSuccess(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    // Sparkling G-major-9 ascending motif (distinct arpeggio + warm chord shimmer)
    const notes = [
      { freq: 587.33, offset: 0.0, dur: 0.18, vol: 0.17 }, // D5
      { freq: 739.99, offset: 0.075, dur: 0.18, vol: 0.18 }, // F#5
      { freq: 880.0, offset: 0.15, dur: 0.2, vol: 0.19 }, // A5
      { freq: 1174.66, offset: 0.225, dur: 0.44, vol: 0.22 }, // D6
    ];

    for (const note of notes) {
      const t = now + note.offset;
      const osc = ctx.createOscillator();
      const harm = ctx.createOscillator();
      const gain = ctx.createGain();
      const harmGain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(note.freq, t);

      harm.type = 'sine';
      harm.frequency.setValueAtTime(note.freq * 2, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(note.vol, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + note.dur);

      harmGain.gain.setValueAtTime(0.0001, t);
      harmGain.gain.linearRampToValueAtTime(note.vol * 0.45, t + 0.012);
      harmGain.gain.exponentialRampToValueAtTime(0.0008, t + note.dur * 0.85);

      osc.connect(gain);
      gain.connect(ctx.destination);
      harm.connect(harmGain);
      harmGain.connect(ctx.destination);

      osc.start(t);
      harm.start(t);
      osc.stop(t + note.dur + 0.03);
      harm.stop(t + note.dur + 0.03);
    }

    // Warm shimmer chord tail on final resolution
    const chordStart = now + 0.225;
    for (const chordFreq of [587.33, 880.0, 1479.98]) {
      const pad = ctx.createOscillator();
      const padGain = ctx.createGain();
      pad.type = 'sine';
      pad.frequency.setValueAtTime(chordFreq, chordStart);
      padGain.gain.setValueAtTime(0.0001, chordStart);
      padGain.gain.linearRampToValueAtTime(0.065, chordStart + 0.03);
      padGain.gain.exponentialRampToValueAtTime(0.0008, chordStart + 0.5);
      pad.connect(padGain);
      padGain.connect(ctx.destination);
      pad.start(chordStart);
      pad.stop(chordStart + 0.52);
    }
  }

  /**
   * Playful cartoon "bonk / miss" descending sound, clearly distinct from letters and success.
   */
  public playFailure(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(920, now);
    filter.Q.setValueAtTime(1.4, now);
    filter.connect(ctx.destination);

    // Step 1: soft muted brassy-wood drop
    const osc1 = ctx.createOscillator();
    const g1 = ctx.createGain();
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(277.18, now); // C#4
    osc1.frequency.exponentialRampToValueAtTime(246.94, now + 0.13); // B3
    g1.gain.setValueAtTime(0.0001, now);
    g1.gain.linearRampToValueAtTime(0.14, now + 0.012);
    g1.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc1.connect(g1);
    g1.connect(filter);
    osc1.start(now);
    osc1.stop(now + 0.16);

    // Step 2: lower cartoon sigh bend
    const t2 = now + 0.135;
    const osc2 = ctx.createOscillator();
    const g2 = ctx.createGain();
    osc2.type = 'sawtooth';
    osc2.frequency.setValueAtTime(220.0, t2); // A3
    osc2.frequency.exponentialRampToValueAtTime(164.81, t2 + 0.25); // E3
    g2.gain.setValueAtTime(0.0001, t2);
    g2.gain.linearRampToValueAtTime(0.16, t2 + 0.014);
    g2.gain.exponentialRampToValueAtTime(0.0008, t2 + 0.28);
    osc2.connect(g2);
    g2.connect(filter);
    osc2.start(t2);
    osc2.stop(t2 + 0.3);
  }

  /**
   * Subtle wooden tap when deleting a letter via Backspace.
   */
  public playBackspace(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(125, now + 0.055);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  }
}

export const soundEngine = new SoundEngine();
