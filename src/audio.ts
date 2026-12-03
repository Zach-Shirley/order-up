/**
 * All sound is synthesised with the Web Audio API at runtime: no audio files.
 * The music is an original loop: a lazy jazzy deli shuffle over
 * Cmaj7 / Am7 / Dm7 / G7 with walking bass, off-beat keys, a marimba hook
 * and a brushed snare.
 */

type Ctx = AudioContext;

const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

export type Track = 'shift' | 'menu';
// Two passes through the progression; the second varies the melody.
const CHORDS: number[][] = [
  [48, 52, 55, 59], // Cmaj7
  [45, 48, 52, 55], // Am7
  [50, 53, 57, 60], // Dm7
  [43, 47, 50, 53], // G7
];
const BASS: number[][] = [
  [36, 40, 43, 45],
  [33, 36, 40, 41],
  [38, 41, 45, 44],
  [31, 35, 38, 37],
];
// Marimba hook, one array per bar of 8 eighth notes (0 = rest).
const HOOK_A: number[][] = [
  [76, 0, 79, 0, 76, 74, 72, 0],
  [72, 0, 0, 76, 0, 74, 72, 69],
  [74, 0, 77, 0, 81, 0, 79, 77],
  [74, 0, 0, 71, 0, 72, 74, 0],
];
const HOOK_B: number[][] = [
  [79, 0, 76, 79, 0, 81, 79, 76],
  [76, 0, 72, 0, 74, 0, 0, 0],
  [77, 0, 74, 77, 0, 81, 0, 77],
  [79, 0, 77, 0, 74, 71, 72, 0],
];

export interface Levels {
  muted: boolean;
  music: number;
  sfx: number;
}

export class Sound {
  private ctx: Ctx | null = null;
  private master!: GainNode;
  private musicBus!: GainNode;
  private sfxBus!: GainNode;
  private noise!: AudioBuffer;
  private timer: number | null = null;
  private nextTime = 0;
  private step = 0;
  private track: Track = 'shift';
  private beat = 0.6;
  muted: boolean;
  private music: number;
  private sfx: number;

  constructor(levels: Levels) {
    this.muted = levels.muted;
    this.music = levels.music;
    this.sfx = levels.sfx;
  }

  get playing(): boolean {
    return this.timer !== null && !this.muted && this.music > 0;
  }

  /** Must be called from a user gesture. */
  unlock(): void {
    if (!this.ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 1;
      this.master.connect(this.ctx.destination);
      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = 0.42 * this.music;
      this.musicBus.connect(this.master);
      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = 0.7 * this.sfx;
      this.sfxBus.connect(this.master);
      const len = this.ctx.sampleRate;
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (!this.ctx) return;
    this.master.gain.setTargetAtTime(muted ? 0 : 1, this.ctx.currentTime, 0.03);
  }

  setLevels(music: number, sfx: number): void {
    this.music = music;
    this.sfx = sfx;
    if (!this.ctx) return;
    this.musicBus.gain.setTargetAtTime(0.42 * music, this.ctx.currentTime, 0.03);
    this.sfxBus.gain.setTargetAtTime(0.7 * sfx, this.ctx.currentTime, 0.03);
  }

  /** Start (or switch to) a tune. The shift tune speeds up a touch on later days. */
  startMusic(track: Track = 'shift', bpm = 100): void {
    if (!this.ctx) return;
    const beat = 60 / bpm;
    if (this.timer !== null && this.track === track) {
      this.beat = beat;
      return;
    }
    this.track = track;
    this.beat = beat;
    this.step = 0;
    this.nextTime = this.ctx.currentTime + 0.12;
    if (this.timer === null) this.timer = window.setInterval(() => this.schedule(), 40);
  }

  stopMusic(): void {
    if (this.timer !== null) window.clearInterval(this.timer);
    this.timer = null;
  }

  private schedule(): void {
    const ctx = this.ctx!;
    // Don't pile up notes while the tab was throttled in the background.
    if (this.nextTime < ctx.currentTime - 0.2) this.nextTime = ctx.currentTime + 0.05;
    while (this.nextTime < ctx.currentTime + 0.25) {
      this.playStep(this.step, this.nextTime);
      // Swung eighths: long-short.
      const swing = this.step % 2 === 0 ? 0.6 : 0.4;
      this.nextTime += this.beat * swing;
      this.step = (this.step + 1) % 64;
    }
  }

  private playStep(step: number, t: number): void {
    const BEAT = this.beat;
    const bar = Math.floor(step / 8) % 4;
    const pass = Math.floor(step / 32);
    const eighth = step % 8;
    const chord = CHORDS[bar];
    if (this.track === 'menu') {
      // After hours: just bass on 1 and 3, soft held chords and a sparse hook.
      if (eighth === 0 || eighth === 4) this.tone(midi(BASS[bar][0] + (eighth === 4 ? 7 : 0)), t, BEAT * 1.8, 'triangle', 0.4, this.musicBus, 700);
      if (eighth === 0) for (const n of chord) this.tone(midi(n + 12), t, BEAT * 3.6, 'triangle', 0.06, this.musicBus, 1400);
      const hook = HOOK_A[bar][eighth];
      if (hook && pass === 0 && eighth % 2 === 0) this.marimba(midi(hook - 12), t, 0.1);
      if (eighth === 2 || eighth === 6) this.brush(t, 0.05);
      return;
    }
    if (eighth % 2 === 0) {
      this.tone(midi(BASS[bar][eighth / 2]), t, BEAT * 0.9, 'triangle', 0.5, this.musicBus, 900);
    }
    // Keys comp on the "and" of 2 and 4, plus a push into the next bar.
    if (eighth === 3 || eighth === 7 || (eighth === 0 && bar === 0)) {
      for (const n of chord) this.tone(midi(n + 12), t, BEAT * 0.55, 'triangle', 0.09, this.musicBus, 1800);
    }
    const hook = (pass === 0 ? HOOK_A : HOOK_B)[bar][eighth];
    if (hook) this.marimba(midi(hook), t, 0.16);
    // Brushes: soft on every beat, a bit more on 2 and 4.
    if (eighth % 2 === 0) this.brush(t, eighth === 2 || eighth === 6 ? 0.12 : 0.05);
  }

  private tone(freq: number, t: number, dur: number, type: OscillatorType, vol: number, bus: AudioNode, cutoff = 4000): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    osc.type = type;
    osc.frequency.value = freq;
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    osc.connect(filter).connect(gain).connect(bus);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  private marimba(freq: number, t: number, vol: number): void {
    this.tone(freq, t, 0.35, 'sine', vol, this.musicBus);
    this.tone(freq * 4, t, 0.06, 'sine', vol * 0.25, this.musicBus);
  }

  private brush(t: number, vol: number, bus: AudioNode = this.musicBus, dur = 0.09, freq = 5000): void {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = 0.8;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    src.connect(filter).connect(gain).connect(bus);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.02);
  }

  private get now(): number {
    return this.ctx ? this.ctx.currentTime : 0;
  }

  // ----- Sound effects -----

  bell(): void {
    if (!this.ctx) return;
    const t = this.now;
    this.tone(1318, t, 0.9, 'sine', 0.25, this.sfxBus);
    this.tone(2637, t, 0.5, 'sine', 0.08, this.sfxBus);
    this.tone(1760, t + 0.12, 0.9, 'sine', 0.2, this.sfxBus);
  }

  pop(pitch = 1): void {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t = this.now;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(700 * pitch, t);
    osc.frequency.exponentialRampToValueAtTime(260 * pitch, t + 0.08);
    gain.gain.setValueAtTime(0.35, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    osc.connect(gain).connect(this.sfxBus);
    osc.start(t);
    osc.stop(t + 0.12);
  }

  whoosh(): void {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t = this.now;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.2;
    filter.frequency.setValueAtTime(400, t);
    filter.frequency.exponentialRampToValueAtTime(2400, t + 0.3);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.25, t + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    src.connect(filter).connect(gain).connect(this.sfxBus);
    src.start(t);
    src.stop(t + 0.4);
  }

  success(): void {
    if (!this.ctx) return;
    const t = this.now;
    [72, 76, 79, 84].forEach((n, i) => this.marimbaSfx(midi(n), t + i * 0.08));
    this.tone(midi(88), t + 0.32, 0.7, 'sine', 0.12, this.sfxBus);
  }

  private marimbaSfx(freq: number, t: number): void {
    this.tone(freq, t, 0.4, 'sine', 0.3, this.sfxBus);
    this.tone(freq * 4, t, 0.05, 'sine', 0.06, this.sfxBus);
  }

  meh(): void {
    if (!this.ctx) return;
    const t = this.now;
    this.tone(midi(67), t, 0.25, 'triangle', 0.25, this.sfxBus, 1500);
    this.tone(midi(66), t + 0.18, 0.4, 'triangle', 0.25, this.sfxBus, 1500);
  }

  /** Descending "wah-wah" horn; harder fails go lower and longer. */
  fail(level: 1 | 2 | 3): void {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t = this.now;
    const notes = level === 1 ? [62, 61] : level === 2 ? [62, 61, 60, 59] : [60, 59, 58, 55];
    notes.forEach((n, i) => {
      const start = t + i * 0.28;
      const last = i === notes.length - 1;
      const dur = last ? 0.8 : 0.26;
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = midi(n - 12);
      lfo.frequency.value = last ? 7 : 0;
      lfoGain.gain.value = last ? 6 : 0;
      lfo.connect(lfoGain).connect(osc.frequency);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(500, start);
      filter.frequency.linearRampToValueAtTime(1400, start + 0.08);
      filter.frequency.linearRampToValueAtTime(600, start + dur);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.22, start + 0.03);
      gain.gain.setValueAtTime(0.22, start + dur - 0.08);
      gain.gain.linearRampToValueAtTime(0, start + dur);
      osc.connect(filter).connect(gain).connect(this.sfxBus);
      osc.start(start);
      lfo.start(start);
      osc.stop(start + dur + 0.05);
      lfo.stop(start + dur + 0.05);
    });
    if (level === 3) this.kettle(t + 0.2);
  }

  /** Steam whistle for meltdowns. */
  private kettle(t: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1400, t);
    osc.frequency.exponentialRampToValueAtTime(2600, t + 0.6);
    osc.frequency.setValueAtTime(2600, t + 1.3);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.07, t + 0.3);
    gain.gain.linearRampToValueAtTime(0, t + 1.4);
    osc.connect(gain).connect(this.sfxBus);
    osc.start(t);
    osc.stop(t + 1.5);
    this.brush(t, 0.25, this.sfxBus, 1.3, 3000);
  }

  thud(): void {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t = this.now;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(45, t + 0.25);
    gain.gain.setValueAtTime(0.5, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    osc.connect(gain).connect(this.sfxBus);
    osc.start(t);
    osc.stop(t + 0.32);
  }

  fanfare(): void {
    if (!this.ctx) return;
    const t = this.now;
    [[60, 64, 67], [62, 65, 69], [64, 67, 72]].forEach((chord, i) =>
      chord.forEach((n) => this.tone(midi(n + 12), t + i * 0.16, i === 2 ? 0.9 : 0.18, 'triangle', 0.12, this.sfxBus, 3000)),
    );
  }

  /** One syllable of customer mumble. `pitch` is the customer's own voice (roughly 0.7 to 1.5). */
  blip(pitch: number, shout = false): void {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t = this.now;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const base = 230 * pitch * (shout ? 1.25 : 1) * (0.94 + Math.random() * 0.14);
    osc.type = shout ? 'sawtooth' : 'square';
    osc.frequency.setValueAtTime(base, t);
    osc.frequency.linearRampToValueAtTime(base * (Math.random() < 0.5 ? 1.12 : 0.9), t + 0.05);
    filter.type = 'lowpass';
    filter.frequency.value = shout ? 2200 : 1300;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(shout ? 0.13 : 0.08, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    osc.connect(filter).connect(gain).connect(this.sfxBus);
    osc.start(t);
    osc.stop(t + 0.08);
  }

  click(): void {
    if (!this.ctx) return;
    this.tone(880, this.now, 0.05, 'triangle', 0.14, this.sfxBus, 3000);
  }

  coin(count = 1): void {
    if (!this.ctx) return;
    const t = this.now;
    for (let i = 0; i < Math.min(count, 6); i++) {
      this.tone(midi(88 + (i % 2) * 5), t + i * 0.07, 0.25, 'square', 0.05, this.sfxBus, 6000);
      this.tone(midi(95 + (i % 2) * 5), t + i * 0.07 + 0.03, 0.3, 'sine', 0.1, this.sfxBus);
    }
  }

  /** Cash register: for buying a perk. */
  register(): void {
    if (!this.ctx) return;
    const t = this.now;
    this.brush(t, 0.3, this.sfxBus, 0.05, 2500);
    this.tone(midi(84), t + 0.05, 0.5, 'sine', 0.2, this.sfxBus);
    this.tone(midi(91), t + 0.12, 0.7, 'sine', 0.2, this.sfxBus);
  }

  /** Rubber stamp on the end-of-day receipt. */
  stamp(): void {
    if (!this.ctx) return;
    const t = this.now;
    this.brush(t, 0.35, this.sfxBus, 0.06, 900);
    this.tone(90, t, 0.12, 'sine', 0.4, this.sfxBus);
  }

  /** Patience running low. */
  tick(): void {
    if (!this.ctx) return;
    this.tone(1500, this.now, 0.04, 'square', 0.06, this.sfxBus, 4000);
  }

  nope(): void {
    if (!this.ctx) return;
    const t = this.now;
    this.tone(160, t, 0.12, 'square', 0.1, this.sfxBus, 900);
    this.tone(120, t + 0.1, 0.16, 'square', 0.1, this.sfxBus, 900);
  }

  trophy(): void {
    if (!this.ctx) return;
    const t = this.now;
    [76, 79, 84, 88, 91].forEach((n, i) => this.tone(midi(n), t + i * 0.07, 0.5, 'triangle', 0.14, this.sfxBus, 5000));
  }

  /** A soft page-turn for peeking at a ticket. */
  paper(): void {
    if (!this.ctx) return;
    this.brush(this.now, 0.2, this.sfxBus, 0.18, 3500);
  }
}
