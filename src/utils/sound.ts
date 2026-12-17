class ModernSoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;

  public setMuted(muted: boolean) {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume: number = 0.08,
    delay: number = 0,
    slideToFreq?: number
  ) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, slideToFreq),
        now + duration
      );
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.015);
  }

  public playTurn() {
    this.playTone(300, 0.032, 'triangle', 0.022, 0, 390);
  }

  public playEat(isPlayerTwo = false, combo = 1) {
    const pitchBoost = 1 + Math.min(6, Math.max(0, combo - 1)) * 0.075;
    const base = (isPlayerTwo ? 587.33 : 523.25) * pitchBoost;
    this.playTone(base, 0.08, 'triangle', 0.075, 0);
    this.playTone(base * 1.25, 0.09, 'sine', 0.055, 0.025);
    this.playTone(base * 1.5, 0.13, 'sine', 0.07, 0.05);
  }

  public playGoldenEat() {
    this.playTone(587.33, 0.08, 'triangle', 0.08, 0);
    this.playTone(783.99, 0.08, 'triangle', 0.08, 0.045);
    this.playTone(1046.5, 0.11, 'sine', 0.08, 0.09);
    this.playTone(1318.5, 0.18, 'sine', 0.075, 0.135);
    this.playTone(1567.98, 0.22, 'sine', 0.05, 0.175);
  }

  public playPowerUp() {
    this.playTone(440, 0.07, 'triangle', 0.07, 0);
    this.playTone(659.25, 0.08, 'triangle', 0.07, 0.045);
    this.playTone(880, 0.12, 'sine', 0.08, 0.09);
    this.playTone(1174.66, 0.18, 'sine', 0.075, 0.14);
    this.playTone(1760, 0.2, 'sine', 0.04, 0.18);
  }

  public playShieldBreak() {
    this.playTone(740, 0.12, 'sawtooth', 0.06, 0, 260);
    this.playTone(520, 0.16, 'triangle', 0.07, 0.05, 920);
  }

  public playPortalWarp() {
    this.playTone(340, 0.15, 'sine', 0.07, 0, 960);
    this.playTone(680, 0.15, 'triangle', 0.055, 0.035, 1320);
  }

  public playCountdownTick(finalGo = false) {
    if (finalGo) {
      this.playTone(659.25, 0.14, 'triangle', 0.08, 0);
      this.playTone(987.77, 0.24, 'sine', 0.08, 0.035);
      this.playTone(1318.51, 0.26, 'sine', 0.05, 0.065);
    } else {
      this.playTone(440, 0.1, 'sine', 0.06, 0);
    }
  }

  public playCrash() {
    const ctx = this.getContext();
    if (!ctx) return;

    this.playTone(165, 0.34, 'sawtooth', 0.085, 0, 34);
    this.playTone(110, 0.32, 'triangle', 0.11, 0, 28);

    const bufferSize = Math.floor(ctx.sampleRate * 0.22);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.7);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(780, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(95, ctx.currentTime + 0.22);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
  }

  public playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((n, idx) => {
      this.playTone(
        n,
        idx === notes.length - 1 ? 0.36 : 0.11,
        idx >= 3 ? 'sine' : 'triangle',
        0.075,
        idx * 0.07
      );
    });
  }

  public playMenuClick() {
    this.playTone(460, 0.04, 'triangle', 0.042, 0, 540);
  }
}

export const soundFX = new ModernSoundEngine();
