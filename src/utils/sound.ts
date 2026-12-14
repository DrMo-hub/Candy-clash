import { AudioSettings } from '../types/game';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private settings: AudioSettings = {
    musicVolume: 0.3,
    sfxVolume: 0.65,
    muted: false,
    reducedMotion: false,
  };

  public updateSettings(next: AudioSettings) {
    this.settings = next;
    if (next.muted || next.musicVolume <= 0.01) {
      this.stopMusic();
    } else if (this.ctx && this.musicTimer === null) {
      this.startMusic();
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.settings.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainVal = 0.15,
    delay = 0,
    slideTo?: number
  ) {
    const ctx = this.ensureContext();
    if (!ctx || this.settings.muted) return;
    const vol = gainVal * this.settings.sfxVolume;
    if (vol <= 0.002) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playSwap() {
    this.playTone(340, 0.08, 'triangle', 0.12, 0, 480);
  }

  public playInvalidSwap() {
    this.playTone(190, 0.12, 'sawtooth', 0.1, 0, 140);
    this.playTone(150, 0.12, 'sawtooth', 0.09, 0.07, 110);
  }

  public playMatch(cascadeDepth: number, count: number) {
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
    const baseIdx = Math.min(scale.length - 1, Math.max(0, cascadeDepth - 1));
    const baseFreq = scale[baseIdx];
    this.playTone(baseFreq, 0.18, 'sine', 0.18, 0, baseFreq * 1.12);
    if (count >= 4) {
      this.playTone(baseFreq * 1.25, 0.22, 'triangle', 0.16, 0.04);
      this.playTone(baseFreq * 1.5, 0.28, 'sine', 0.14, 0.08);
    }
    // Cascades get an ascending arpeggio so each tumble has a distinct reward cue.
    if (cascadeDepth >= 2) {
      const cascadeNotes = [1.5, 1.8, 2.15].map((ratio) => Math.min(1760, baseFreq * ratio));
      cascadeNotes.forEach((freq, index) => {
        this.playTone(freq, 0.16 + Math.min(0.06, cascadeDepth * 0.01), 'triangle', 0.075, 0.035 * index);
      });
    }
  }

  public playSpecialBlast() {
    this.playTone(220, 0.25, 'sawtooth', 0.16, 0, 75);
    this.playTone(660, 0.22, 'triangle', 0.18, 0.02, 1120);
    this.playTone(880, 0.3, 'sine', 0.16, 0.06, 1320);
  }

  public playColorBomb() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.32, 'triangle', 0.15, idx * 0.045);
    });
  }

  public playObstacleHit() {
    this.playTone(165, 0.14, 'square', 0.12, 0, 95);
  }

  public playLevelUp() {
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((freq, i) => {
      this.playTone(freq, 0.42, 'triangle', 0.16, i * 0.07);
    });
  }

  public playLegendaryActivation() {
    this.playTone(130.81, 0.65, 'sawtooth', 0.2, 0, 98);
    const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
    fanfare.forEach((f, idx) => {
      this.playTone(f, 0.55, 'sine', 0.18, 0.06 + idx * 0.06);
    });
  }

  public playRoundWin() {
    const fanfare = [587.33, 739.99, 880, 1174.66];
    fanfare.forEach((f, i) => this.playTone(f, 0.38, 'triangle', 0.18, i * 0.08));
  }

  public playMedalUnlock() {
    const bugle = [440, 554.37, 659.25, 880, 1108.73];
    bugle.forEach((f, i) => this.playTone(f, 0.45, 'triangle', 0.16, i * 0.07));
  }

  public playClick() {
    this.playTone(620, 0.045, 'sine', 0.08, 0, 740);
  }

  public startMusic() {
    if (this.settings.muted || this.settings.musicVolume <= 0.01) return;
    if (this.musicTimer !== null) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    // Original procedural cinematic score: low ostinato, layered string-like pads,
    // rising arpeggios and restrained impact percussion. No third-party recording.
    const progressions = [
      [146.83, 174.61, 220.00, 261.63], // D minor
      [130.81, 155.56, 196.00, 233.08], // C minor colour
      [116.54, 146.83, 174.61, 220.00], // Bb colour
      [98.00, 130.81, 164.81, 196.00],  // G minor colour
      [146.83, 174.61, 220.00, 293.66], // D minor lift
      [164.81, 196.00, 246.94, 293.66], // E-flat lift
      [130.81, 155.56, 196.00, 261.63], // C minor lift
      [146.83, 174.61, 220.00, 261.63],
    ];

    const voice = (
      frequency: number,
      duration: number,
      waveform: OscillatorType,
      level: number,
      delay = 0,
      cutoff = 2200,
      detune = 0
    ) => {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = waveform;
      osc.frequency.setValueAtTime(frequency, now);
      osc.detune.setValueAtTime(detune, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(cutoff, now);
      filter.Q.setValueAtTime(0.55, now);
      const volume = Math.max(0.0001, level * this.settings.musicVolume);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.32, duration * 0.24));
      gain.gain.setValueAtTime(volume, now + duration * 0.68);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.03);
    };

    const impact = (delay: number, strength: number) => {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(105, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.34);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(strength * this.settings.musicVolume, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.45);
    };

    const playBar = () => {
      if (this.settings.muted || this.settings.musicVolume <= 0.01) return;
      const chord = progressions[this.musicStep % progressions.length];
      const bar = this.musicStep;
      this.musicStep += 1;

      // Warm, detuned upper harmonics create a broad string/brass-like pad.
      chord.forEach((frequency, index) => {
        voice(frequency, 1.86, 'sawtooth', 0.012, 0, 780 + index * 190, -5);
        voice(frequency * 2, 1.52, 'triangle', 0.009, 0.035, 1900, 4);
      });

      // A slow bass pulse anchors the harmony.
      voice(chord[0] / 2, 1.72, 'sine', 0.075, 0, 260);
      voice(chord[0], 1.45, 'triangle', 0.018, 0.08, 520);

      // A changing arpeggio adds forward motion without becoming busy.
      const pattern = [0, 2, 1, 3, 2, 1, 3, 2];
      pattern.forEach((note, index) => {
        const octave = index > 3 ? 4 : 2;
        voice(chord[note] * octave, 0.31, 'triangle', 0.018, index * 0.205, 2600);
      });

      // Cinematic low impacts every other bar, with a brighter pulse on the lift.
      if (bar % 2 === 0) impact(0.015, 0.085);
      if (bar % 4 === 3) {
        impact(0.96, 0.045);
        voice(chord[3] * 2, 0.72, 'sine', 0.026, 1.05, 3200);
      }
    };

    playBar();
    this.musicTimer = window.setInterval(playBar, 1920);
  }

  public stopMusic() {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

export const soundEngine = new SoundEngine();
