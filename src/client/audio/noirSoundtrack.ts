/**
 * Always-On Procedural Neo-Noir Detective Background Soundtrack & Game SFX.
 *
 * 100% local, zero external URLs, Devvit CSP-safe, and SSR-safe.
 * Starts automatically on load and seamlessly resumes the Web Audio context on
 * the very first pointer move, scroll, touch, click, or keypress if the browser
 * initially suspends autoplay.
 */

const CHORD_PROGRESSION: readonly {
  bass: number;
  chord: readonly number[];
  motif: readonly (number | null)[];
}[] = [
  {
    bass: 73.42, // D2
    chord: [146.83, 174.61, 220.0, 261.63, 329.63], // Dm9
    motif: [587.33, null, 659.25, 523.25],
  },
  {
    bass: 58.27, // Bb1
    chord: [116.54, 174.61, 220.0, 293.66], // Bbmaj7
    motif: [440.0, null, 587.33, null],
  },
  {
    bass: 98.0, // G2
    chord: [196.0, 233.08, 293.66, 349.23], // Gm7
    motif: [523.25, 466.16, null, 440.0],
  },
  {
    bass: 55.0, // A1
    chord: [110.0, 164.81, 196.0, 277.18], // A7
    motif: [554.37, null, 493.88, 440.0],
  },
];

type AudioListener = (playing: boolean) => void;

class NoirSoundtrackEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private delayNode: DelayNode | null = null;
  private rainSource: AudioBufferSourceNode | null = null;
  private schedulerId: number | null = null;
  private step = 0;
  private isPlaying = false;
  private listeners = new Set<AudioListener>();
  private unlockListenersBound = false;

  public getIsPlaying(): boolean {
    return this.isPlaying;
  }

  public subscribe(listener: AudioListener): () => void {
    this.listeners.add(listener);
    listener(this.isPlaying);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    for (const listener of this.listeners) {
      listener(this.isPlaying);
    }
  }

  /**
   * Starts the soundtrack immediately and binds lightweight unlock listeners so
   * if the browser suspends AudioContext before a user gesture, the very first
   * pointer, wheel, touch, or key interaction resumes playback seamlessly.
   */
  public armAutoStart(): void {
    if (typeof window === 'undefined') {
      return;
    }

    try {
      window.localStorage.removeItem('case24:music-muted');
    } catch {
      // Ignore storage errors in sandboxed frames.
    }

    if (!this.isPlaying) {
      this.start();
    } else if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    if (this.unlockListenersBound) {
      return;
    }
    this.unlockListenersBound = true;

    const resumeIfNeeded = () => {
      if (!this.isPlaying) {
        this.start();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
    };

    const events = [
      'pointerdown',
      'pointermove',
      'wheel',
      'touchstart',
      'keydown',
      'click',
    ] as const;

    for (const evt of events) {
      window.addEventListener(evt, resumeIfNeeded, { passive: true });
    }

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        resumeIfNeeded();
      }
    });
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') {
      return null;
    }
    if (this.ctx) {
      return this.ctx;
    }
    const AudioCtx =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) {
      return null;
    }

    const ctx = new AudioCtx();
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.connect(ctx.destination);

    const delay = ctx.createDelay(1.0);
    delay.delayTime.setValueAtTime(0.42, ctx.currentTime);
    const delayFilter = ctx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.setValueAtTime(1250, ctx.currentTime);
    const feedback = ctx.createGain();
    feedback.gain.setValueAtTime(0.32, ctx.currentTime);
    const delayWet = ctx.createGain();
    delayWet.gain.setValueAtTime(0.28, ctx.currentTime);

    delay.connect(delayFilter);
    delayFilter.connect(feedback);
    feedback.connect(delay);
    delayFilter.connect(delayWet);
    delayWet.connect(master);

    this.ctx = ctx;
    this.masterGain = master;
    this.delayNode = delay;
    return ctx;
  }

  private startRainAmbience(ctx: AudioContext): void {
    if (this.rainSource || !this.masterGain) {
      return;
    }
    const bufferSize = ctx.sampleRate * 4;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.015) * 0.45;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(620, ctx.currentTime);
    filter.Q.setValueAtTime(0.7, ctx.currentTime);

    const rainGain = ctx.createGain();
    rainGain.gain.setValueAtTime(0.055, ctx.currentTime);

    source.connect(filter);
    filter.connect(rainGain);
    rainGain.connect(this.masterGain);
    source.start();

    this.rainSource = source;
  }

  private playFeltTone(
    ctx: AudioContext,
    freq: number,
    startTime: number,
    duration: number,
    volume: number,
    wave: OscillatorType = 'triangle',
    cutoffHz = 950
  ): void {
    if (!this.masterGain || !this.delayNode) {
      return;
    }

    const osc = ctx.createOscillator();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, startTime);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoffHz, startTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    gain.connect(this.delayNode);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
  }

  private scheduleBeat(): void {
    const ctx = this.ctx;
    if (!ctx || !this.isPlaying || ctx.state !== 'running') {
      return;
    }

    const now = ctx.currentTime + 0.04;
    const barIndex = Math.floor(this.step / 4) % CHORD_PROGRESSION.length;
    const beatInBar = this.step % 4;
    const bar = CHORD_PROGRESSION[barIndex];

    if (bar) {
      if (beatInBar === 0) {
        this.playFeltTone(ctx, bar.bass, now, 3.6, 0.19, 'sine', 260);
        bar.chord.forEach((note, idx) => {
          this.playFeltTone(
            ctx,
            note,
            now + idx * 0.045,
            3.5,
            0.038,
            'triangle',
            780
          );
        });
      }

      if (beatInBar === 2) {
        this.playFeltTone(ctx, bar.bass * 1.5, now, 1.8, 0.09, 'sine', 300);
      }

      const motifFreq = bar.motif[beatInBar];
      if (typeof motifFreq === 'number') {
        this.playFeltTone(ctx, motifFreq, now, 2.2, 0.032, 'sine', 1600);
      }
    }

    this.step += 1;
  }

  public start(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) {
      return;
    }

    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    this.startRainAmbience(ctx);

    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(0.68, now, 0.35);

    if (!this.isPlaying) {
      this.isPlaying = true;
      this.scheduleBeat();
      if (this.schedulerId === null) {
        this.schedulerId = window.setInterval(() => {
          this.scheduleBeat();
        }, 937);
      }
      this.emit();
    }
  }

  public playSfx(kind: 'click' | 'paper' | 'stamp' | 'reveal'): void {
    if (typeof window === 'undefined') {
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) {
      return;
    }
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const now = ctx.currentTime;
    const out = ctx.createGain();
    out.connect(ctx.destination);

    if (kind === 'click') {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.045);
      out.gain.setValueAtTime(0.06, now);
      out.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
      osc.connect(out);
      osc.start(now);
      osc.stop(now + 0.055);
      return;
    }

    if (kind === 'paper') {
      const len = Math.floor(ctx.sampleRate * 0.09);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1400, now);
      bp.Q.setValueAtTime(1.2, now);
      out.gain.setValueAtTime(0.08, now);
      out.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
      src.connect(bp);
      bp.connect(out);
      src.start(now);
      return;
    }

    if (kind === 'stamp') {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.16);
      out.gain.setValueAtTime(0.18, now);
      out.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      osc.connect(out);
      osc.start(now);
      osc.stop(now + 0.19);
      return;
    }

    [440, 554.37, 659.25].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.055);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.05, now + idx * 0.055);
      g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.055 + 0.45);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + idx * 0.055);
      osc.stop(now + idx * 0.055 + 0.48);
    });
  }
}

export const noirSoundtrack = new NoirSoundtrackEngine();
