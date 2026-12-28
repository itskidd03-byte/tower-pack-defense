type SfxName = 'click' | 'panel' | 'buy' | 'error' | 'toss' | 'land' | 'open' | 'openRare' | 'openLegendary' | 'hit' | 'arrow' | 'boss' | 'slam' | 'townHit' | 'enemyDeath' | 'waveClear' | 'victory' | 'defeat' | 'mission' | 'prestige' | 'prestigeReveal' | 'equip' | 'heal';

class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private soundEnabled = true;
  private musicEnabled = true;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private lastSfx: Record<string, number> = {};

  setSettings(sound: boolean, music: boolean): void {
    this.soundEnabled = sound;
    this.musicEnabled = music;
    if (this.ctx && this.sfxGain && this.musicGain) {
      const now = this.ctx.currentTime;
      this.sfxGain.gain.setTargetAtTime(sound ? 0.55 : 0, now, 0.05);
      this.musicGain.gain.setTargetAtTime(music ? 0.19 : 0, now, 0.08);
    }
  }

  unlock(): void {
    this.ensure();
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
  }

  private ensure(): boolean {
    if (this.ctx) return true;
    try {
      const Ctor: typeof AudioContext | undefined =
        window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return false;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = 1;
      this.master.connect(this.ctx.destination);
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.soundEnabled ? 0.55 : 0;
      this.sfxGain.connect(this.master);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicEnabled ? 0.19 : 0;
      this.musicGain.connect(this.master);
      this.startMusic();
      return true;
    } catch {
      this.ctx = null;
      return false;
    }
  }

  private canPlay(name: string, minGap = 0): boolean {
    if (!this.soundEnabled) return false;
    if (!this.ensure() || !this.ctx || !this.sfxGain) return false;
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    if (minGap > 0) {
      const now = performance.now();
      if (now - (this.lastSfx[name] ?? 0) < minGap) return false;
      this.lastSfx[name] = now;
    }
    return true;
  }

  private tone(opts: {
    freq: number; freqEnd?: number; type?: OscillatorType; dur: number; vol?: number; delay?: number;
    attack?: number; gain?: GainNode | null;
  }): void {
    if (!this.ctx || !this.sfxGain) return;
    const ctx = this.ctx;
    const gainTarget = opts.gain ?? this.sfxGain;
    const t0 = ctx.currentTime + (opts.delay ?? 0);
    const osc = ctx.createOscillator();
    osc.type = opts.type ?? 'sine';
    osc.frequency.setValueAtTime(opts.freq, t0);
    if (opts.freqEnd && opts.freqEnd !== opts.freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.freqEnd), t0 + opts.dur);
    }
    const g = ctx.createGain();
    const vol = opts.vol ?? 0.18;
    const attack = opts.attack ?? 0.012;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + opts.dur);
    osc.connect(g);
    g.connect(gainTarget);
    osc.start(t0);
    osc.stop(t0 + opts.dur + 0.05);
  }

  private noise(opts: { dur: number; vol?: number; delay?: number; highpass?: number; lowpass?: number; gain?: GainNode | null }): void {
    if (!this.ctx || !this.sfxGain) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + (opts.delay ?? 0);
    const frames = Math.floor(ctx.sampleRate * opts.dur);
    const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    let node: AudioNode = src;
    if (opts.highpass) {
      const f = ctx.createBiquadFilter();
      f.type = 'highpass';
      f.frequency.value = opts.highpass;
      node.connect(f);
      node = f;
    }
    if (opts.lowpass) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = opts.lowpass;
      node.connect(f);
      node = f;
    }
    const g = ctx.createGain();
    g.gain.setValueAtTime(opts.vol ?? 0.12, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + opts.dur);
    node.connect(g);
    g.connect(opts.gain ?? this.sfxGain);
    src.start(t0);
  }

  private startMusic(): void {
    if (this.musicTimer !== null) return;
    const chords = [
      [146.83, 220.0, 293.66, 349.23], // Dm
      [130.81, 196.0, 261.63, 329.63], // C
      [116.54, 174.61, 233.08, 293.66], // Bb
      [110.0, 164.81, 220.0, 329.63], // Am
    ];
    const plucks = [587.33, 659.25, 783.99, 880.0, 698.46, 587.33, 523.25, 440.0];
    const playBar = (): void => {
      if (!this.ctx || !this.musicGain) return;
      if (!this.musicEnabled || this.ctx.state !== 'running') return;
      const chord = chords[this.musicStep % chords.length];
      const t = this.ctx.currentTime;
      chord.forEach((f, i) => {
        if (!this.ctx || !this.musicGain) return;
        const osc = this.ctx.createOscillator();
        osc.type = i === 0 ? 'sine' : 'triangle';
        osc.frequency.value = f;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(i === 0 ? 0.16 : 0.075, t + 1.2);
        g.gain.linearRampToValueAtTime(0.0001, t + 4.8);
        osc.connect(g);
        g.connect(this.musicGain);
        osc.start(t);
        osc.stop(t + 5.0);
      });
      // A sparse, lute-like pentatonic phrase.
      for (let i = 0; i < 3; i++) {
        const idx = (this.musicStep * 3 + i * 2) % plucks.length;
        const f = plucks[idx];
        if (!this.ctx || !this.musicGain) return;
        const osc = this.ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.value = f;
        const g = this.ctx.createGain();
        const start = t + 0.7 + i * 1.15;
        g.gain.setValueAtTime(0.0001, start);
        g.gain.linearRampToValueAtTime(0.085, start + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, start + 1.2);
        osc.connect(g);
        g.connect(this.musicGain);
        osc.start(start);
        osc.stop(start + 1.3);
      }
      this.musicStep++;
    };
    playBar();
    this.musicTimer = window.setInterval(playBar, 4800);
  }

  private arpeggio(notes: number[], opts: { type?: OscillatorType; step?: number; dur?: number; vol?: number; delay?: number } = {}): void {
    notes.forEach((f, i) => {
      this.tone({
        freq: f,
        type: opts.type ?? 'triangle',
        dur: opts.dur ?? 0.45,
        vol: opts.vol ?? 0.16,
        delay: (opts.delay ?? 0) + i * (opts.step ?? 0.09),
      });
    });
  }

  play(name: SfxName): void {
    if (!this.canPlay(name, name === 'hit' ? 65 : name === 'arrow' ? 90 : name === 'enemyDeath' ? 80 : name === 'townHit' ? 200 : 0)) return;
    switch (name) {
      case 'click':
        this.tone({ freq: 540, freqEnd: 440, type: 'triangle', dur: 0.08, vol: 0.1 });
        break;
      case 'panel':
        this.tone({ freq: 320, freqEnd: 480, type: 'sine', dur: 0.18, vol: 0.1 });
        this.tone({ freq: 640, type: 'triangle', dur: 0.15, vol: 0.05, delay: 0.05 });
        break;
      case 'buy':
        this.tone({ freq: 880, type: 'triangle', dur: 0.11, vol: 0.12 });
        this.tone({ freq: 1174.66, type: 'triangle', dur: 0.18, vol: 0.12, delay: 0.08 });
        this.noise({ dur: 0.12, vol: 0.04, highpass: 4000, delay: 0.02 });
        break;
      case 'error':
        this.tone({ freq: 170, freqEnd: 120, type: 'sawtooth', dur: 0.18, vol: 0.08 });
        break;
      case 'toss':
        this.noise({ dur: 0.3, vol: 0.09, highpass: 700, lowpass: 3000 });
        this.tone({ freq: 240, freqEnd: 520, type: 'sine', dur: 0.32, vol: 0.08 });
        break;
      case 'land':
        this.tone({ freq: 150, freqEnd: 70, type: 'sine', dur: 0.22, vol: 0.22 });
        this.noise({ dur: 0.15, vol: 0.08, lowpass: 900 });
        this.tone({ freq: 1046, type: 'sine', dur: 0.35, vol: 0.06, delay: 0.06 });
        break;
      case 'open':
        this.noise({ dur: 0.35, vol: 0.1, highpass: 900 });
        this.arpeggio([392, 523.25], { step: 0.07, dur: 0.3, vol: 0.12 });
        break;
      case 'openRare':
        this.noise({ dur: 0.45, vol: 0.11, highpass: 800 });
        this.arpeggio([392, 523.25, 659.25, 783.99], { step: 0.075, dur: 0.55, vol: 0.14 });
        this.tone({ freq: 1046.5, type: 'sine', dur: 0.9, vol: 0.07, delay: 0.36 });
        break;
      case 'openLegendary':
        this.noise({ dur: 0.6, vol: 0.14, highpass: 500 });
        this.tone({ freq: 196, freqEnd: 293, type: 'sawtooth', dur: 0.6, vol: 0.07 });
        this.arpeggio([392, 523.25, 659.25, 783.99, 1046.5, 1318.5], { step: 0.085, dur: 0.85, vol: 0.15, delay: 0.08 });
        this.tone({ freq: 1567.98, type: 'sine', dur: 1.3, vol: 0.08, delay: 0.64 });
        break;
      case 'hit':
        this.noise({ dur: 0.06, vol: 0.065, highpass: 1400, lowpass: 4200 });
        break;
      case 'arrow':
        this.noise({ dur: 0.08, vol: 0.035, highpass: 2000 });
        break;
      case 'boss':
        this.tone({ freq: 98, freqEnd: 58, type: 'sawtooth', dur: 1.25, vol: 0.24 });
        this.tone({ freq: 146.83, freqEnd: 87, type: 'sawtooth', dur: 1.1, vol: 0.1, delay: 0.1 });
        this.noise({ dur: 0.9, vol: 0.07, lowpass: 400, delay: 0.05 });
        break;
      case 'slam':
        this.tone({ freq: 88, freqEnd: 36, type: 'sine', dur: 0.5, vol: 0.32 });
        this.noise({ dur: 0.4, vol: 0.16, lowpass: 450 });
        break;
      case 'townHit':
        this.tone({ freq: 110, freqEnd: 55, type: 'triangle', dur: 0.24, vol: 0.13 });
        this.noise({ dur: 0.18, vol: 0.09, lowpass: 700 });
        break;
      case 'enemyDeath':
        this.noise({ dur: 0.12, vol: 0.055, lowpass: 1300 });
        this.tone({ freq: 260, freqEnd: 120, type: 'triangle', dur: 0.15, vol: 0.05 });
        break;
      case 'waveClear':
        this.arpeggio([293.66, 369.99, 440, 587.33, 739.99], { step: 0.11, dur: 0.55, vol: 0.15 });
        this.tone({ freq: 146.83, type: 'triangle', dur: 1.2, vol: 0.1 });
        break;
      case 'victory':
        this.arpeggio([261.63, 329.63, 392, 523.25, 659.25, 783.99], { step: 0.13, dur: 0.8, vol: 0.17 });
        this.tone({ freq: 130.81, type: 'triangle', dur: 2.0, vol: 0.13 });
        this.tone({ freq: 1046.5, type: 'sine', dur: 1.6, vol: 0.08, delay: 0.85 });
        break;
      case 'defeat':
        this.tone({ freq: 220, freqEnd: 110, type: 'sawtooth', dur: 1.6, vol: 0.12 });
        this.arpeggio([293.66, 261.63, 220, 174.61], { step: 0.24, dur: 0.8, vol: 0.11, delay: 0.25 });
        break;
      case 'mission':
        this.arpeggio([523.25, 659.25, 783.99, 1046.5], { step: 0.09, dur: 0.65, vol: 0.14 });
        this.tone({ freq: 523.25, type: 'triangle', dur: 1.1, vol: 0.08, delay: 0.35 });
        break;
      case 'prestige':
        this.tone({ freq: 73.42, type: 'sawtooth', dur: 2.6, vol: 0.12 });
        this.arpeggio([293.66, 440, 587.33, 739.99, 880], { step: 0.16, dur: 1.3, vol: 0.16, delay: 0.2 });
        this.noise({ dur: 1.4, vol: 0.06, highpass: 1200, delay: 0.1 });
        break;
      case 'prestigeReveal':
        this.arpeggio([293.66, 369.99, 440, 587.33, 739.99, 880, 1174.66], { step: 0.15, dur: 1.2, vol: 0.17 });
        this.tone({ freq: 73.42, type: 'sine', dur: 3.2, vol: 0.18 });
        break;
      case 'equip':
        this.tone({ freq: 660, freqEnd: 880, type: 'triangle', dur: 0.18, vol: 0.11 });
        this.noise({ dur: 0.12, vol: 0.04, highpass: 3000 });
        break;
      case 'heal':
        this.arpeggio([783.99, 1046.5], { step: 0.08, dur: 0.4, vol: 0.055 });
        break;
    }
  }
}

export const audio = new AudioEngine();
