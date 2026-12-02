/**
 * Tactile Sci-Fi Audio & Deep-Space Ambience Engine (WebAudio API).
 * Synthesizes layered aerospace mechanical switches, weapon impacts, drydock hydraulics,
 * thruster ignition, warp jumps, radio comm squelches, and bridge hull ambience.
 */

class SciFiSfxEngine {
  private ctx: AudioContext | null = null;
  private sfxEnabled = true;
  private ambienceEnabled = false;
  private volume = 0.48;
  private whiteNoiseBuf: AudioBuffer | null = null;
  private brownNoiseBuf: AudioBuffer | null = null;
  private ambienceGain: GainNode | null = null;
  private ambienceNodes: AudioNode[] = [];

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getWhiteNoise(ctx: AudioContext): AudioBuffer {
    if (this.whiteNoiseBuf && this.whiteNoiseBuf.sampleRate === ctx.sampleRate) {
      return this.whiteNoiseBuf;
    }
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.whiteNoiseBuf = buf;
    return buf;
  }

  private getBrownNoise(ctx: AudioContext): AudioBuffer {
    if (this.brownNoiseBuf && this.brownNoiseBuf.sampleRate === ctx.sampleRate) {
      return this.brownNoiseBuf;
    }
    const len = ctx.sampleRate * 3;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.025 * white) / 1.025;
      data[i] = Math.max(-1, Math.min(1, last * 2.8));
    }
    this.brownNoiseBuf = buf;
    return buf;
  }

  public setConfig(sfxEnabled: boolean, ambienceEnabled: boolean, volume: number) {
    this.sfxEnabled = sfxEnabled;
    this.volume = Math.max(0, Math.min(1, volume));
    if (ambienceEnabled !== this.ambienceEnabled) {
      this.ambienceEnabled = ambienceEnabled;
      if (ambienceEnabled) this.startAmbience();
      else this.stopAmbience();
    } else if (this.ambienceGain && this.ctx) {
      this.ambienceGain.gain.setTargetAtTime(0.068 * this.volume, this.ctx.currentTime, 0.16);
    }
  }

  private startAmbience() {
    const ctx = this.ensureContext();
    if (!ctx || this.ambienceNodes.length > 0) return;

    const master = ctx.createGain();
    master.gain.value = 0.068 * this.volume;
    master.connect(ctx.destination);

    // Layer 1: Deep hull reactor rumble (low-passed brown noise)
    const hullSrc = ctx.createBufferSource();
    hullSrc.buffer = this.getBrownNoise(ctx);
    hullSrc.loop = true;
    const hullFilter = ctx.createBiquadFilter();
    hullFilter.type = 'lowpass';
    hullFilter.frequency.value = 98;
    hullFilter.Q.value = 1.2;

    // Layer 2: Subtle bridge ventilation / thermal airflow hiss
    const airSrc = ctx.createBufferSource();
    airSrc.buffer = this.getWhiteNoise(ctx);
    airSrc.loop = true;
    const airFilter = ctx.createBiquadFilter();
    airFilter.type = 'bandpass';
    airFilter.frequency.value = 340;
    airFilter.Q.value = 2.4;
    const airGain = ctx.createGain();
    airGain.gain.value = 0.11;

    // Slow pressure modulation so the ship feels alive
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.14;
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 16;
    lfo.connect(lfoDepth);
    lfoDepth.connect(hullFilter.frequency);

    hullSrc.connect(hullFilter);
    hullFilter.connect(master);
    airSrc.connect(airFilter);
    airFilter.connect(airGain);
    airGain.connect(master);

    hullSrc.start();
    airSrc.start();
    lfo.start();

    this.ambienceGain = master;
    this.ambienceNodes = [hullSrc, airSrc, lfo, hullFilter, airFilter, airGain, lfoDepth, master];
  }

  private stopAmbience() {
    for (const node of this.ambienceNodes) {
      try {
        if ('stop' in node && typeof (node as AudioScheduledSourceNode).stop === 'function') {
          (node as AudioScheduledSourceNode).stop();
        }
        node.disconnect();
      } catch {
        // ignore
      }
    }
    this.ambienceNodes = [];
    this.ambienceGain = null;
  }

  /** Crisp two-layer mechanical cockpit switch detent. */
  public playClick() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Layer 1: Micro-switch metallic snap
    const snap = ctx.createBufferSource();
    snap.buffer = this.getWhiteNoise(ctx);
    const snapFilter = ctx.createBiquadFilter();
    snapFilter.type = 'bandpass';
    snapFilter.frequency.setValueAtTime(2600, now);
    snapFilter.Q.value = 3.2;
    const snapGain = ctx.createGain();
    snapGain.gain.setValueAtTime(0.16 * this.volume, now);
    snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.018);
    snap.connect(snapFilter);
    snapFilter.connect(snapGain);
    snapGain.connect(ctx.destination);
    snap.start(now);
    snap.stop(now + 0.022);

    // Layer 2: Solid console button thump
    const body = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(310, now);
    body.frequency.exponentialRampToValueAtTime(115, now + 0.038);
    bodyGain.gain.setValueAtTime(0.14 * this.volume, now);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, now + 0.042);
    body.connect(bodyGain);
    bodyGain.connect(ctx.destination);
    body.start(now);
    body.stop(now + 0.045);
  }

  /** Heavy hydraulic clamp + brief plasma weld spark for drydock assembly & loadout changes. */
  public playDrydockLock() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Hydraulic pneumatic hiss
    const air = ctx.createBufferSource();
    air.buffer = this.getWhiteNoise(ctx);
    const airFilter = ctx.createBiquadFilter();
    airFilter.type = 'bandpass';
    airFilter.frequency.setValueAtTime(1100, now);
    airFilter.frequency.exponentialRampToValueAtTime(420, now + 0.14);
    airFilter.Q.value = 2.2;
    const airGain = ctx.createGain();
    airGain.gain.setValueAtTime(0.13 * this.volume, now);
    airGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    air.connect(airFilter);
    airFilter.connect(airGain);
    airGain.connect(ctx.destination);
    air.start(now);
    air.stop(now + 0.16);

    // Heavy metallic bulkhead lock thud
    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(135, now + 0.03);
    thud.frequency.exponentialRampToValueAtTime(38, now + 0.17);
    thudGain.gain.setValueAtTime(0.28 * this.volume, now + 0.03);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    thud.connect(thudGain);
    thudGain.connect(ctx.destination);
    thud.start(now + 0.03);
    thud.stop(now + 0.2);

    // Crisp magnetic latch click
    const latch = ctx.createOscillator();
    const latchGain = ctx.createGain();
    latch.type = 'triangle';
    latch.frequency.setValueAtTime(760, now + 0.045);
    latch.frequency.exponentialRampToValueAtTime(290, now + 0.085);
    latchGain.gain.setValueAtTime(0.11 * this.volume, now + 0.045);
    latchGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    latch.connect(latchGain);
    latchGain.connect(ctx.destination);
    latch.start(now + 0.045);
    latch.stop(now + 0.095);
  }

  /** Authentic radio comm squelch & telemetry chirp for briefings & scene changes. */
  public playRadioStatic() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const staticSrc = ctx.createBufferSource();
    staticSrc.buffer = this.getWhiteNoise(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2150, now);
    bp.Q.value = 3.5;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.12 * this.volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    staticSrc.connect(bp);
    bp.connect(gain);
    gain.connect(ctx.destination);
    staticSrc.start(now);
    staticSrc.stop(now + 0.105);

    // Short encrypted carrier pulse
    const pulse = ctx.createOscillator();
    const pGain = ctx.createGain();
    pulse.type = 'sine';
    pulse.frequency.setValueAtTime(1280, now + 0.02);
    pulse.frequency.exponentialRampToValueAtTime(920, now + 0.065);
    pGain.gain.setValueAtTime(0.065 * this.volume, now + 0.02);
    pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    pulse.connect(pGain);
    pGain.connect(ctx.destination);
    pulse.start(now + 0.02);
    pulse.stop(now + 0.075);
  }

  public playComplete(kind: 'mining' | 'forge' | 'scan' | 'generic' = 'generic') {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (kind === 'mining') {
      // Laser ore fracture crunch + cargo hopper thud
      const crunch = ctx.createBufferSource();
      crunch.buffer = this.getWhiteNoise(ctx);
      const filt = ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(920, now);
      filt.frequency.exponentialRampToValueAtTime(260, now + 0.11);
      filt.Q.value = 1.8;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.16 * this.volume, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      crunch.connect(filt);
      filt.connect(g);
      g.connect(ctx.destination);
      crunch.start(now);
      crunch.stop(now + 0.13);

      const thump = ctx.createOscillator();
      const tg = ctx.createGain();
      thump.type = 'triangle';
      thump.frequency.setValueAtTime(160, now);
      thump.frequency.exponentialRampToValueAtTime(55, now + 0.1);
      tg.gain.setValueAtTime(0.14 * this.volume, now);
      tg.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      thump.connect(tg);
      tg.connect(ctx.destination);
      thump.start(now);
      thump.stop(now + 0.12);
      return;
    }

    if (kind === 'forge') {
      // Pressurized forge quench hiss + metallic stamp
      const hiss = ctx.createBufferSource();
      hiss.buffer = this.getWhiteNoise(ctx);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 1600;
      const hg = ctx.createGain();
      hg.gain.setValueAtTime(0.11 * this.volume, now);
      hg.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      hiss.connect(hp);
      hp.connect(hg);
      hg.connect(ctx.destination);
      hiss.start(now);
      hiss.stop(now + 0.14);

      const stamp = ctx.createOscillator();
      const sg = ctx.createGain();
      stamp.type = 'sawtooth';
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 950;
      stamp.frequency.setValueAtTime(240, now);
      stamp.frequency.exponentialRampToValueAtTime(72, now + 0.11);
      sg.gain.setValueAtTime(0.16 * this.volume, now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      stamp.connect(lp);
      lp.connect(sg);
      sg.connect(ctx.destination);
      stamp.start(now);
      stamp.stop(now + 0.13);
      return;
    }

    // Precision telemetry / scan lock
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1900;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(kind === 'scan' ? 620 : 480, now);
    osc.frequency.exponentialRampToValueAtTime(kind === 'scan' ? 980 : 760, now + 0.085);
    gain.gain.setValueAtTime(0.12 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  /** Layered kinetic railgun / plasma salvo with tactile sub-recoil and sharp muzzle crack. */
  public playWeaponFire(isCrit = false) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Sub-bass breech recoil kick
    const kick = ctx.createOscillator();
    const kickGain = ctx.createGain();
    kick.type = 'sine';
    kick.frequency.setValueAtTime(isCrit ? 195 : 155, now);
    kick.frequency.exponentialRampToValueAtTime(34, now + (isCrit ? 0.17 : 0.11));
    kickGain.gain.setValueAtTime((isCrit ? 0.30 : 0.21) * this.volume, now);
    kickGain.gain.exponentialRampToValueAtTime(0.001, now + (isCrit ? 0.18 : 0.12));
    kick.connect(kickGain);
    kickGain.connect(ctx.destination);
    kick.start(now);
    kick.stop(now + 0.19);

    // 2. High-energy barrel transient crack
    const crack = ctx.createBufferSource();
    crack.buffer = this.getWhiteNoise(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(isCrit ? 2200 : 1450, now);
    bp.frequency.exponentialRampToValueAtTime(340, now + (isCrit ? 0.14 : 0.085));
    bp.Q.value = 1.6;
    const crackGain = ctx.createGain();
    crackGain.gain.setValueAtTime((isCrit ? 0.24 : 0.16) * this.volume, now);
    crackGain.gain.exponentialRampToValueAtTime(0.001, now + (isCrit ? 0.15 : 0.095));
    crack.connect(bp);
    bp.connect(crackGain);
    crackGain.connect(ctx.destination);
    crack.start(now);
    crack.stop(now + 0.16);

    // 3. Capacitor discharge whip
    const whip = ctx.createOscillator();
    const whipGain = ctx.createGain();
    const whipLp = ctx.createBiquadFilter();
    whipLp.type = 'lowpass';
    whipLp.frequency.value = 2400;
    whip.type = isCrit ? 'sawtooth' : 'triangle';
    whip.frequency.setValueAtTime(isCrit ? 1120 : 680, now);
    whip.frequency.exponentialRampToValueAtTime(110, now + (isCrit ? 0.14 : 0.09));
    whipGain.gain.setValueAtTime((isCrit ? 0.14 : 0.09) * this.volume, now);
    whipGain.gain.exponentialRampToValueAtTime(0.001, now + (isCrit ? 0.15 : 0.1));
    whip.connect(whipLp);
    whipLp.connect(whipGain);
    whipGain.connect(ctx.destination);
    whip.start(now);
    whip.stop(now + 0.16);
  }

  /** Heavy metallic armor impact + shield deflector shimmer. */
  public playEnemyHit() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Deep hull thud
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.14);
    gain.gain.setValueAtTime(0.24 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);

    // Metallic crunch
    const crunch = ctx.createBufferSource();
    crunch.buffer = this.getWhiteNoise(ctx);
    const filt = ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(760, now);
    filt.frequency.exponentialRampToValueAtTime(220, now + 0.1);
    filt.Q.value = 2.0;
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.15 * this.volume, now);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    crunch.connect(filt);
    filt.connect(cg);
    cg.connect(ctx.destination);
    crunch.start(now);
    crunch.stop(now + 0.12);
  }

  /** Multi-stage deep-space hull detonation: shock crack + sub-boom + decaying debris roar. */
  public playExplosion() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Sub-bass shockwave boom
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(92, now);
    sub.frequency.exponentialRampToValueAtTime(24, now + 0.36);
    subGain.gain.setValueAtTime(0.36 * this.volume, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    sub.connect(subGain);
    subGain.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.4);

    // Debris explosion roar
    const dur = 0.44;
    const noise = ctx.createBufferSource();
    noise.buffer = this.getWhiteNoise(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(980, now);
    filter.frequency.exponentialRampToValueAtTime(55, now + dur);
    filter.Q.value = 1.4;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.32 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + dur + 0.02);
  }

  /** Drydock hydraulic assembly lock + capacitor charge confirmation. */
  public playUpgrade() {
    if (!this.sfxEnabled) return;
    this.playDrydockLock();
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [340, 620].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t0 = now + 0.06 + idx * 0.065;
      osc.frequency.setValueAtTime(freq, t0);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.38, t0 + 0.13);
      gain.gain.setValueAtTime(0.11 * this.volume, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.16);
    });
  }

  /** Pressurized nanite patch hiss + hull shield recharge sweep. */
  public playRepair() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const hiss = ctx.createBufferSource();
    hiss.buffer = this.getWhiteNoise(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1600, now);
    bp.frequency.exponentialRampToValueAtTime(3200, now + 0.16);
    bp.Q.value = 3.0;
    const hg = ctx.createGain();
    hg.gain.setValueAtTime(0.10 * this.volume, now);
    hg.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    hiss.connect(bp);
    bp.connect(hg);
    hg.connect(ctx.destination);
    hiss.start(now);
    hiss.stop(now + 0.18);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(360, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.16);
    gain.gain.setValueAtTime(0.12 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  /** Crisp cargo-bay latch telemetry confirmation. */
  public playLootPop() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(720, now);
    osc.frequency.exponentialRampToValueAtTime(1080, now + 0.055);
    gain.gain.setValueAtTime(0.08 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  /** High-priority rare recovery radar cascade + deep confirmation thump. */
  public playRareDrop() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const thump = ctx.createOscillator();
    const tg = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(120, now);
    thump.frequency.exponentialRampToValueAtTime(42, now + 0.22);
    tg.gain.setValueAtTime(0.22 * this.volume, now);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    thump.connect(tg);
    tg.connect(ctx.destination);
    thump.start(now);
    thump.stop(now + 0.25);

    [460, 720, 1080].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t0 = now + i * 0.065;
      osc.frequency.setValueAtTime(freq, t0);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.22, t0 + 0.2);
      gain.gain.setValueAtTime(0.13 * this.volume, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.26);
    });
  }

  /** Precision telemetry ping for comms, console focus, and HUD locks. */
  public playTelemetryBlip(high = false) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(high ? 1160 : 780, now);
    osc.frequency.exponentialRampToValueAtTime(high ? 820 : 540, now + 0.045);
    gain.gain.setValueAtTime(0.075 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.052);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.058);
  }

  /** Cinematic sub-bass thruster ignition + plasma warp aperture whoosh. */
  public playWarpEngage() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = 0.85;

    // Layer 1: Deep sub-bass ion thruster spool-up & drop
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(42, now);
    sub.frequency.exponentialRampToValueAtTime(118, now + 0.52);
    sub.frequency.exponentialRampToValueAtTime(36, now + dur);
    subGain.gain.setValueAtTime(0.01, now);
    subGain.gain.linearRampToValueAtTime(0.32 * this.volume, now + 0.45);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    sub.connect(subGain);
    subGain.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + dur + 0.03);

    // Layer 2: Filtered plasma wind sweep
    const noise = ctx.createBufferSource();
    noise.buffer = this.getWhiteNoise(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 3.0;
    filter.frequency.setValueAtTime(130, now);
    filter.frequency.exponentialRampToValueAtTime(2200, now + 0.54);
    filter.frequency.exponentialRampToValueAtTime(190, now + dur);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.01, now);
    nGain.gain.linearRampToValueAtTime(0.26 * this.volume, now + 0.48);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + dur + 0.03);

    // Layer 3: Warp jump-aperture pressure snap at peak
    const snap = ctx.createBufferSource();
    snap.buffer = this.getBrownNoise(ctx);
    const snapLp = ctx.createBiquadFilter();
    snapLp.type = 'lowpass';
    snapLp.frequency.setValueAtTime(680, now + 0.5);
    snapLp.frequency.exponentialRampToValueAtTime(90, now + 0.78);
    const snapGain = ctx.createGain();
    snapGain.gain.setValueAtTime(0.26 * this.volume, now + 0.5);
    snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
    snap.connect(snapLp);
    snapLp.connect(snapGain);
    snapGain.connect(ctx.destination);
    snap.start(now + 0.5);
    snap.stop(now + 0.82);
  }
}

export const sfxEngine = new SciFiSfxEngine();
