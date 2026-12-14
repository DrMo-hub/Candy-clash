import { AudioSettings } from '../types/game';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private musicAudio: HTMLAudioElement | null = null;
  private musicTheme: 'exploration' | 'boss' = 'exploration';
  private settings: AudioSettings = {
    musicVolume: 0.3,
    sfxVolume: 0.65,
    muted: false,
    reducedMotion: false,
  };

  public updateSettings(next: AudioSettings) {
    this.settings = next;
    if (!this.musicAudio) return;
    this.musicAudio.volume = Math.max(0, Math.min(1, next.musicVolume));
    if (next.muted || next.musicVolume <= 0.01) {
      this.musicAudio.pause();
    } else if (this.musicAudio.paused) {
      void this.musicAudio.play().catch(() => {});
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

  public startMusic(theme: 'exploration' | 'boss' = 'exploration') {
    if (this.settings.muted || this.settings.musicVolume <= 0.01) return;
    if (this.musicAudio && this.musicTheme !== theme) this.stopMusic();
    if (!this.musicAudio) {
      this.musicTheme = theme;
      const track = theme === 'boss'
        ? 'https://static.3dvalley.com/nx/nx-free-audio-collection.Boss_Battle_Sequence/Boss_Battle_Sequence.mp3'
        : 'https://static.3dvalley.com/bl/bl-melodic-autumn.1_1_Firefly_Stream_-_Loop1_-_Blue_Lava/1_1_Firefly_Stream_-_Loop1_-_Blue_Lava.mp3';
      this.musicAudio = new Audio(track);
      this.musicAudio.preload = 'auto';
      this.musicAudio.loop = true;
      this.musicAudio.volume = Math.max(0, Math.min(1, this.settings.musicVolume));
    }
    if (this.musicAudio.paused) {
      void this.musicAudio.play().catch(() => {
        // Browsers may block remote audio until a user gesture; the next Start action retries.
      });
    }
  }

  public stopMusic() {
    if (this.musicAudio) {
      this.musicAudio.pause();
      this.musicAudio.currentTime = 0;
      this.musicAudio = null;
    }
  }
}

export const soundEngine = new SoundEngine();
