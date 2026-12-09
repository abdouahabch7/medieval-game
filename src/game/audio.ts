import type { AttackKind } from './types';

export class DuelAudioEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private masterGain: GainNode | null = null;
  private dryBus: GainNode | null = null;
  private wetBus: GainNode | null = null;
  private muted = false;
  private volume = 0.85;
  private lastStanceTickAt = 0;
  private lastFootstepAt = 0;

  public isMuted(): boolean {
    return this.muted;
  }

  public getVolume(): number {
    return this.volume;
  }

  public setVolume(next: number): void {
    this.volume = Math.max(0, Math.min(1, next));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume,
        this.ctx.currentTime,
        0.02,
      );
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume,
        this.ctx.currentTime,
        0.02,
      );
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public unlock(): void {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        this.ctx = ctx;

        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.value = -14;
        compressor.knee.value = 18;
        compressor.ratio.value = 4;
        compressor.attack.value = 0.004;
        compressor.release.value = 0.18;

        const master = ctx.createGain();
        master.gain.value = this.muted ? 0 : this.volume;
        master.connect(compressor);
        compressor.connect(ctx.destination);
        this.masterGain = master;

        const dry = ctx.createGain();
        dry.gain.value = 1.0;
        dry.connect(master);
        this.dryBus = dry;

        this.createNoiseBuffer(ctx);
        this.createCloisterReverb(ctx, master);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private createNoiseBuffer(ctx: AudioContext): void {
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * 1.2);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  private createCloisterReverb(ctx: AudioContext, destination: AudioNode): void {
    const sampleRate = ctx.sampleRate;
    const duration = 0.9;
    const length = Math.floor(sampleRate * duration);
    const ir = ctx.createBuffer(2, length, sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const data = ir.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const t = i / length;
        const env = Math.pow(1 - t, 2.6);
        data[i] = (Math.random() * 2 - 1) * env * 0.55;
      }
    }

    const convolver = ctx.createConvolver();
    convolver.buffer = ir;

    const stoneFilter = ctx.createBiquadFilter();
    stoneFilter.type = 'lowpass';
    stoneFilter.frequency.value = 2600;

    const wet = ctx.createGain();
    wet.gain.value = 0.24;

    wet.connect(convolver);
    convolver.connect(stoneFilter);
    stoneFilter.connect(destination);
    this.wetBus = wet;
  }

  private ensureReady(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx || !this.dryBus) return null;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private connectOut(node: AudioNode, reverbSend = 0.25): void {
    if (this.dryBus) node.connect(this.dryBus);
    if (this.wetBus && reverbSend > 0) {
      const send = this.ctx!.createGain();
      send.gain.value = reverbSend;
      node.connect(send);
      send.connect(this.wetBus);
    }
  }

  public playUiClick(): void {
    this.unlock();
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(540, now);
    osc.frequency.exponentialRampToValueAtTime(260, now + 0.045);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    this.connectOut(gain, 0.08);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  public playCoinForge(): void {
    this.unlock();
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Anvil strike + shimmering gold Florin chime
    const notes = [1180, 1760, 2350];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.045;
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.99, t + 0.26);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.09 / (idx * 0.4 + 1), t + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.28);

      osc.connect(gain);
      this.connectOut(gain, 0.35);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  public playSalute(): void {
    const ctx = this.ensureReady();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    // Blade draw / crisp steel rasp + subtle harmonic ring
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1800, now);
    filter.frequency.exponentialRampToValueAtTime(4200, now + 0.28);
    filter.Q.value = 3.5;

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.001, now);
    nGain.gain.linearRampToValueAtTime(0.08, now + 0.05);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    src.connect(filter);
    filter.connect(nGain);
    this.connectOut(nGain, 0.35);
    src.start(now);
    src.stop(now + 0.32);

    const ring = ctx.createOscillator();
    ring.type = 'sine';
    ring.frequency.setValueAtTime(1320, now + 0.04);
    const rGain = ctx.createGain();
    rGain.gain.setValueAtTime(0.001, now + 0.04);
    rGain.gain.linearRampToValueAtTime(0.045, now + 0.06);
    rGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.42);
    ring.connect(rGain);
    this.connectOut(rGain, 0.45);
    ring.start(now + 0.04);
    ring.stop(now + 0.44);
  }

  public playStanceSwitch(): void {
    const ctx = this.ensureReady();
    if (!ctx || !this.noiseBuffer) return;
    const nowMs = performance.now();
    if (nowMs - this.lastStanceTickAt < 95) return;
    this.lastStanceTickAt = nowMs;

    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1650, now);
    filter.Q.value = 2.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.032, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

    src.connect(filter);
    filter.connect(gain);
    this.connectOut(gain, 0.08);
    src.start(now);
    src.stop(now + 0.05);
  }

  public playRaiseGuard(): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.055);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

    osc.connect(gain);
    this.connectOut(gain, 0.14);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playSwing(kind: AttackKind | boolean): void {
    const ctx = this.ensureReady();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    const attackKind: AttackKind =
      typeof kind === 'boolean' ? (kind ? 'heavy' : 'slash') : kind;
    const heavy = attackKind === 'heavy';
    const thrust = attackKind === 'thrust';

    // Primary blade air-whoosh
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    const startFreq = heavy ? 290 : thrust ? 880 : 560;
    const endFreq = heavy ? 140 : thrust ? 420 : 250;
    const dur = heavy ? 0.3 : thrust ? 0.14 : 0.18;
    filter.frequency.setValueAtTime(startFreq, now);
    filter.frequency.exponentialRampToValueAtTime(endFreq, now + dur);
    filter.Q.value = thrust ? 2.8 : 1.5;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(heavy ? 0.24 : thrust ? 0.16 : 0.15, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    this.connectOut(gain, 0.18);
    src.start(now);
    src.stop(now + dur + 0.03);

    // Subtle low air-body sweep for heavy swings
    if (heavy) {
      const sub = ctx.createOscillator();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(145, now);
      sub.frequency.exponentialRampToValueAtTime(62, now + 0.26);
      const sGain = ctx.createGain();
      sGain.gain.setValueAtTime(0.001, now);
      sGain.gain.linearRampToValueAtTime(0.11, now + 0.04);
      sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      sub.connect(sGain);
      this.connectOut(sGain, 0.12);
      sub.start(now);
      sub.stop(now + 0.3);
    }
  }

  public playBlock(perfectDirection: boolean): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Initial crisp steel-on-steel spark transient
    if (this.noiseBuffer) {
      const nSrc = ctx.createBufferSource();
      nSrc.buffer = this.noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = perfectDirection ? 2400 : 1200;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(perfectDirection ? 0.15 : 0.11, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      nSrc.connect(hp);
      hp.connect(ng);
      this.connectOut(ng, 0.35);
      nSrc.start(now);
      nSrc.stop(now + 0.05);
    }

    // Ringing steel partials
    const freqs = perfectDirection ? [610, 1185, 1890, 2740] : [360, 625, 980];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.94, now + 0.28);

      const gain = ctx.createGain();
      const peak = (perfectDirection ? 0.11 : 0.08) / (idx * 0.45 + 1);
      gain.gain.setValueAtTime(peak, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + (perfectDirection ? 0.3 : 0.2));

      osc.connect(gain);
      this.connectOut(gain, perfectDirection ? 0.42 : 0.25);
      osc.start(now);
      osc.stop(now + 0.32);
    });
  }

  public playParry(): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Bright crystalline blade clash spark
    if (this.noiseBuffer) {
      const nSrc = ctx.createBufferSource();
      nSrc.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(3600, now);
      bp.Q.value = 1.8;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.18, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
      nSrc.connect(bp);
      bp.connect(ng);
      this.connectOut(ng, 0.5);
      nSrc.start(now);
      nSrc.stop(now + 0.07);
    }

    // Resonant cathedral-steel ring
    const partials = [985, 1492, 2235, 3140, 4220];
    partials.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.985, now + 0.65);

      const gain = ctx.createGain();
      const peak = 0.14 / (idx * 0.55 + 1);
      gain.gain.setValueAtTime(peak, now);
      gain.gain.exponentialRampToValueAtTime(0.0006, now + 0.68);

      osc.connect(gain);
      this.connectOut(gain, 0.6);
      osc.start(now);
      osc.stop(now + 0.7);
    });
  }

  public playGuardBreak(): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Heavy staggering bass punch + metallic stagger ring
    const sub = ctx.createOscillator();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(145, now);
    sub.frequency.exponentialRampToValueAtTime(42, now + 0.34);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 320;

    const sGain = ctx.createGain();
    sGain.gain.setValueAtTime(0.24, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

    sub.connect(lp);
    lp.connect(sGain);
    this.connectOut(sGain, 0.3);
    sub.start(now);
    sub.stop(now + 0.38);

    const clang = ctx.createOscillator();
    clang.type = 'triangle';
    clang.frequency.setValueAtTime(520, now);
    clang.frequency.exponentialRampToValueAtTime(240, now + 0.32);
    const cGain = ctx.createGain();
    cGain.gain.setValueAtTime(0.11, now);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    clang.connect(cGain);
    this.connectOut(cGain, 0.45);
    clang.start(now);
    clang.stop(now + 0.35);
  }

  public playHit(heavy: boolean): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Armor plate thud
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(heavy ? 148 : 190, now);
    osc.frequency.exponentialRampToValueAtTime(44, now + (heavy ? 0.24 : 0.15));

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(heavy ? 0.29 : 0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

    osc.connect(gain);
    this.connectOut(gain, 0.25);
    osc.start(now);
    osc.stop(now + 0.26);

    // Forged plate clank partial
    const plate = ctx.createOscillator();
    plate.type = 'triangle';
    plate.frequency.setValueAtTime(heavy ? 310 : 390, now);
    plate.frequency.exponentialRampToValueAtTime(160, now + 0.12);
    const pGain = ctx.createGain();
    pGain.gain.setValueAtTime(heavy ? 0.1 : 0.07, now);
    pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    plate.connect(pGain);
    this.connectOut(pGain, 0.3);
    plate.start(now);
    plate.stop(now + 0.14);

    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 1350;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(heavy ? 0.13 : 0.09, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      src.connect(filter);
      filter.connect(ng);
      this.connectOut(ng, 0.25);
      src.start(now);
      src.stop(now + 0.1);
    }
  }

  public playDodge(): void {
    const ctx = this.ensureReady();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(480, now);
    filter.frequency.exponentialRampToValueAtTime(190, now + 0.16);
    filter.Q.value = 1.1;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);

    src.connect(filter);
    filter.connect(gain);
    this.connectOut(gain, 0.15);
    src.start(now);
    src.stop(now + 0.18);
  }

  public playFootstep(): void {
    const ctx = this.ensureReady();
    if (!ctx || !this.noiseBuffer) return;
    const nowMs = performance.now();
    if (nowMs - this.lastFootstepAt < 340) return;
    this.lastFootstepAt = nowMs;

    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(320 + Math.random() * 90, now);
    bp.Q.value = 1.8;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.038, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

    src.connect(bp);
    bp.connect(gain);
    this.connectOut(gain, 0.18);
    src.start(now);
    src.stop(now + 0.07);
  }

  public playExhausted(): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(82, now + 0.36);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

    osc.connect(filter);
    filter.connect(gain);
    this.connectOut(gain, 0.22);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  private strikeAbbeyBell(baseFreq: number, startOffset: number, volume: number): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const t = ctx.currentTime + startOffset;
    const overtones = [1, 2.0, 2.42, 3.01];
    overtones.forEach((ratio, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(baseFreq * ratio, t);

      const gain = ctx.createGain();
      const peak = volume / (idx * 0.8 + 1);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(peak, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0005, t + 1.15);

      osc.connect(gain);
      this.connectOut(gain, 0.65);
      osc.start(t);
      osc.stop(t + 1.2);
    });
  }

  public playVictoryBell(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      this.strikeAbbeyBell(freq, i * 0.11, 0.095);
    });
  }

  public playDefeatBell(): void {
    this.strikeAbbeyBell(261.63, 0, 0.1);
    this.strikeAbbeyBell(196.0, 0.24, 0.11);
  }

  public dispose(): void {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
      this.dryBus = null;
      this.wetBus = null;
    }
  }
}
