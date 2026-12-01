class RetroSoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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
    volume = 0.08,
    delay = 0,
    endFreq?: number
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playInvite() {
    this.playTone(440, 0.08, 'triangle', 0.09, 0, 560);
    this.playTone(660, 0.09, 'triangle', 0.07, 0.06, 720);
  }

  public playRecruitElderly() {
    this.playTone(392, 0.09, 'triangle', 0.08, 0);
    this.playTone(493.88, 0.09, 'triangle', 0.08, 0.07);
    this.playTone(587.33, 0.14, 'sine', 0.09, 0.14);
  }

  public playRecruitYouth() {
    this.playTone(523.25, 0.07, 'square', 0.06, 0);
    this.playTone(659.25, 0.07, 'square', 0.06, 0.055);
    this.playTone(783.99, 0.08, 'square', 0.065, 0.11);
    this.playTone(1046.5, 0.14, 'triangle', 0.08, 0.165);
  }

  public playZoneCombo() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, i) => {
      this.playTone(n, 0.11, 'square', 0.065, i * 0.06);
    });
  }

  public playSeedCrack() {
    this.playTone(950, 0.025, 'square', 0.025, 0, 320);
  }

  public playMotorcycleStart() {
    // Low revving rumble + heroic pickup chime
    this.playTone(85, 0.18, 'sawtooth', 0.085, 0, 145);
    this.playTone(110, 0.24, 'sawtooth', 0.08, 0.15, 220);
    this.playTone(587.33, 0.1, 'square', 0.07, 0.28);
    this.playTone(880, 0.18, 'square', 0.08, 0.37);
  }

  public playMotoPurr() {
    this.playTone(92 + Math.random() * 18, 0.06, 'sawtooth', 0.022, 0, 118);
  }

  public playDeliver() {
    this.playTone(440, 0.12, 'triangle', 0.09, 0);
    this.playTone(554.37, 0.12, 'triangle', 0.09, 0.08);
    this.playTone(659.25, 0.16, 'triangle', 0.095, 0.16);
    this.playTone(880, 0.26, 'sine', 0.1, 0.24);
  }

  public playDilemmaAlert() {
    this.playTone(620, 0.08, 'square', 0.06, 0);
    this.playTone(480, 0.08, 'square', 0.06, 0.1);
    this.playTone(620, 0.11, 'square', 0.065, 0.2);
  }

  public playPrayerCall() {
    // Gentle Hijaz-inspired serene chime announcing prayer time
    const notes = [329.63, 349.23, 440.0, 493.88, 440.0, 349.23, 329.63];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.24, 'sine', 0.08, idx * 0.17);
    });
  }

  public playJump() {
    this.playTone(260, 0.09, 'square', 0.045, 0, 490);
  }

  public playDayVictory() {
    const chord = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5];
    chord.forEach((n, i) => {
      this.playTone(n, 0.2, 'triangle', 0.085, i * 0.09);
    });
  }
}

export const soundEngine = new RetroSoundEngine();
