class RetroSoundEngine {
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
    type: OscillatorType = 'square',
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
    gain.gain.linearRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  public playTurn() {
    this.playTone(220, 0.035, 'triangle', 0.035, 0, 260);
  }

  public playEat(isPlayerTwo = false) {
    const base = isPlayerTwo ? 587.33 : 523.25;
    this.playTone(base, 0.06, 'square', 0.07, 0);
    this.playTone(base * 1.5, 0.09, 'square', 0.07, 0.055);
  }

  public playGoldenEat() {
    this.playTone(587.33, 0.06, 'square', 0.08, 0);
    this.playTone(783.99, 0.06, 'square', 0.08, 0.055);
    this.playTone(1046.5, 0.07, 'square', 0.08, 0.11);
    this.playTone(1318.5, 0.14, 'square', 0.08, 0.17);
  }

  public playCountdownTick(finalGo = false) {
    if (finalGo) {
      this.playTone(880, 0.18, 'square', 0.09, 0);
    } else {
      this.playTone(440, 0.09, 'square', 0.07, 0);
    }
  }

  public playCrash() {
    const ctx = this.getContext();
    if (!ctx) return;

    // Low descending sawtooth + short noise burst for classic arcade crash
    this.playTone(180, 0.28, 'sawtooth', 0.1, 0, 42);

    const bufferSize = Math.floor(ctx.sampleRate * 0.22);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(140, ctx.currentTime + 0.22);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.11, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
  }

  public playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, idx === notes.length - 1 ? 0.25 : 0.08, 'square', 0.08, idx * 0.085);
    });
  }

  public playMenuClick() {
    this.playTone(392, 0.045, 'square', 0.045, 0);
  }
}

export const soundFX = new RetroSoundEngine();
