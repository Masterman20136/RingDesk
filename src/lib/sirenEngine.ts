import type { AlarmProfile } from '../types';

/**
 * Web Audio API Acoustic Siren Maximizer.
 * Synthesizes loud, clipping-protected locator alarms with zero external MP3 dependencies.
 */
class SirenEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private shaper: WaveShaperNode | null = null;
  private activeNodes: AudioNode[] = [];
  private activeTimers: number[] = [];
  private previewTimeout: number | null = null;
  private keepAliveNode: ConstantSourceNode | null = null;
  private keepAliveGain: GainNode | null = null;
  private keepAliveActive = false;
  private playing = false;
  private currentProfile: AlarmProfile = 'siren';
  private currentVolume = 1.0;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();

      // Build loudness maximizer chain: shaper -> limiter compressor -> master gain -> output
      this.shaper = this.ctx.createWaveShaper();
      this.shaper.curve = this.makeSoftClipCurve(2.2);
      this.shaper.oversample = '2x';

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.setValueAtTime(-10, this.ctx.currentTime);
      this.compressor.knee.setValueAtTime(6, this.ctx.currentTime);
      this.compressor.ratio.setValueAtTime(14, this.ctx.currentTime);
      this.compressor.attack.setValueAtTime(0.002, this.ctx.currentTime);
      this.compressor.release.setValueAtTime(0.12, this.ctx.currentTime);

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.currentVolume, this.ctx.currentTime);

      this.shaper.connect(this.compressor);
      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  private makeSoftClipCurve(amount: number): Float32Array<ArrayBuffer> {
    const samples = 4096;
    const buffer = new ArrayBuffer(samples * 4);
    const curve = new Float32Array(buffer);
    const k = amount * 10;
    const norm = Math.tanh(k * 0.5);
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = Math.tanh(k * x * 0.5) / norm;
    }
    return curve;
  }

  public isUnlocked(): boolean {
    return this.ctx !== null && this.ctx.state === 'running';
  }

  public isPlaying(): boolean {
    return this.playing;
  }

  public isKeepAliveActive(): boolean {
    return this.keepAliveActive;
  }

  /**
   * Starts a zero-gain silent audio node so Chromium/Edge keeps the tab's AudioContext
   * alive and avoids discarding/freezing the listener while minimized.
   */
  public async startKeepAlive(): Promise<boolean> {
    try {
      const ctx = this.ensureContext();
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      if (ctx.state !== 'running') return false;
      if (this.keepAliveNode) {
        this.keepAliveActive = true;
        return true;
      }
      const source = ctx.createConstantSource();
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.00001, ctx.currentTime);
      source.connect(gain);
      gain.connect(ctx.destination);
      source.start();
      this.keepAliveNode = source;
      this.keepAliveGain = gain;
      this.keepAliveActive = true;
      return true;
    } catch {
      return false;
    }
  }

  public stopKeepAlive(): void {
    if (this.keepAliveNode) {
      try {
        this.keepAliveNode.stop();
        this.keepAliveNode.disconnect();
      } catch {
        // Ignore already stopped source
      }
      this.keepAliveNode = null;
    }
    if (this.keepAliveGain) {
      try {
        this.keepAliveGain.disconnect();
      } catch {
        // Ignore
      }
      this.keepAliveGain = null;
    }
    this.keepAliveActive = false;
  }

  /**
   * Unlocks the browser AudioContext with a short, pleasant arming chime.
   */
  public async unlock(playChirp = true): Promise<boolean> {
    try {
      const ctx = this.ensureContext();
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      if (playChirp && ctx.state === 'running') {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(660, now);
        osc.frequency.exponentialRampToValueAtTime(990, now + 0.08);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.16, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.2);
      }
      return ctx.state === 'running';
    } catch {
      return false;
    }
  }

  public setVolume(volume: number): void {
    this.currentVolume = Math.max(0.25, Math.min(1.0, volume));
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.currentVolume, this.ctx.currentTime, 0.02);
    }
  }

  public async start(profile: AlarmProfile, volume = 1.0): Promise<boolean> {
    this.stop();
    this.currentProfile = profile;
    this.currentVolume = Math.max(0.25, Math.min(1.0, volume));

    const ctx = this.ensureContext();
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        // Autoplay blocked; UI will surface prominent click-to-unmute overlay
      }
    }
    if (!this.shaper || !this.masterGain) return false;
    this.masterGain.gain.setValueAtTime(this.currentVolume, ctx.currentTime);
    this.playing = true;

    switch (profile) {
      case 'siren':
        this.runAirHornSiren(ctx, this.shaper);
        break;
      case 'klaxon':
        this.runKlaxon(ctx, this.shaper);
        break;
      case 'sonar':
        this.runSonarPiercer(ctx, this.shaper);
        break;
      case 'escalating':
        this.runEscalatingAlarm(ctx, this.shaper);
        break;
    }

    return ctx.state === 'running';
  }

  public async preview(
    profile: AlarmProfile,
    volume: number,
    durationMs = 2000
  ): Promise<boolean> {
    const started = await this.start(profile, volume);
    this.previewTimeout = window.setTimeout(() => {
      this.stop();
    }, durationMs);
    return started;
  }

  public stop(): void {
    if (this.previewTimeout !== null) {
      window.clearTimeout(this.previewTimeout);
      this.previewTimeout = null;
    }
    for (const timer of this.activeTimers) {
      window.clearInterval(timer);
    }
    this.activeTimers = [];

    for (const node of this.activeNodes) {
      try {
        if (node instanceof OscillatorNode) {
          node.stop();
        }
        node.disconnect();
      } catch {
        // Node may already be stopped
      }
    }
    this.activeNodes = [];
    this.playing = false;
  }

  public getProfile(): AlarmProfile {
    return this.currentProfile;
  }

  private runAirHornSiren(ctx: AudioContext, dest: AudioNode): void {
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const mix = ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(1150, ctx.currentTime);
    osc2.frequency.setValueAtTime(1156, ctx.currentTime);

    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(1.55, ctx.currentTime);
    lfoGain.gain.setValueAtTime(620, ctx.currentTime);

    mix.gain.setValueAtTime(0.75, ctx.currentTime);

    lfo.connect(lfoGain);
    lfoGain.connect(osc1.frequency);
    lfoGain.connect(osc2.frequency);

    osc1.connect(mix);
    osc2.connect(mix);
    mix.connect(dest);

    osc1.start();
    osc2.start();
    lfo.start();

    this.activeNodes.push(osc1, osc2, lfo, lfoGain, mix);
  }

  private runKlaxon(ctx: AudioContext, dest: AudioNode): void {
    const triggerBlast = () => {
      if (!this.playing) return;
      const now = ctx.currentTime;
      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      const env = ctx.createGain();

      oscA.type = 'sawtooth';
      oscB.type = 'square';
      oscA.frequency.setValueAtTime(520, now);
      oscB.frequency.setValueAtTime(740, now);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.85, now + 0.02);
      env.gain.setValueAtTime(0.85, now + 0.34);
      env.gain.linearRampToValueAtTime(0.0001, now + 0.42);

      oscA.connect(env);
      oscB.connect(env);
      env.connect(dest);

      oscA.start(now);
      oscB.start(now);
      oscA.stop(now + 0.44);
      oscB.stop(now + 0.44);
    };

    triggerBlast();
    const id = window.setInterval(triggerBlast, 560);
    this.activeTimers.push(id);
  }

  private runSonarPiercer(ctx: AudioContext, dest: AudioNode): void {
    let step = 0;
    const ping = () => {
      if (!this.playing) return;
      const now = ctx.currentTime;
      const freq = step % 2 === 0 ? 2780 : 3120;
      step += 1;

      const osc = ctx.createOscillator();
      const harm = ctx.createOscillator();
      const env = ctx.createGain();

      osc.type = 'sine';
      harm.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.88, now + 0.24);
      harm.frequency.setValueAtTime(freq * 0.5, now);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.exponentialRampToValueAtTime(0.95, now + 0.01);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);

      osc.connect(env);
      harm.connect(env);
      env.connect(dest);

      osc.start(now);
      harm.start(now);
      osc.stop(now + 0.28);
      harm.stop(now + 0.28);
    };

    ping();
    const id = window.setInterval(ping, 340);
    this.activeTimers.push(id);
  }

  private runEscalatingAlarm(ctx: AudioContext, dest: AudioNode): void {
    const notes = [880, 1175, 1568, 2093, 2489];
    let step = 0;
    const pulse = () => {
      if (!this.playing) return;
      const now = ctx.currentTime;
      const freq = notes[step % notes.length];
      step += 1;

      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, now);

      const amp = Math.min(0.95, 0.55 + Math.floor(step / notes.length) * 0.08);
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(amp, now + 0.01);
      env.gain.setValueAtTime(amp, now + 0.11);
      env.gain.linearRampToValueAtTime(0.0001, now + 0.16);

      osc.connect(env);
      env.connect(dest);
      osc.start(now);
      osc.stop(now + 0.18);
    };

    pulse();
    const id = window.setInterval(pulse, 185);
    this.activeTimers.push(id);
  }
}

export const sirenEngine = new SirenEngine();
