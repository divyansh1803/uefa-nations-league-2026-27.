// Web Audio API Stadium Sound Engine for UEFA Nations League 2026-27 & FIFA 26 Bowl Acoustics.
// Synthesizes stereo stadium convolver reverb, formant crowd walls, nation-specific chants,
// brass goal horns, cultural clapping cadences, and panoramic flag waves with zero external assets.

import { getNationSoundscape, HornRecipe, NationSoundscape } from '../data/nationSoundscapes';

export type MatchdaySfxKind =
  | 'click'
  | 'spin'
  | 'whistle'
  | 'goal'
  | 'correct'
  | 'wrong'
  | 'cheer'
  | 'horn'
  | 'clap'
  | 'wave';

export type SoundEdition = 'fifa26' | 'unl';

function semitoneToHz(rootHz: number, semitones: number): number {
  return rootHz * Math.pow(2, semitones / 12);
}

class MatchdaySfxController {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private reverbUnl: ConvolverNode | null = null;
  private reverbFifa26: ConvolverNode | null = null;
  private reverbGain: GainNode | null = null;
  private enabled = true;
  private edition: SoundEdition = 'fifa26';

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('unl_sfx_enabled');
        if (stored === 'false') this.enabled = false;
        const storedEdition = localStorage.getItem('unl_sfx_edition');
        if (storedEdition === 'unl' || storedEdition === 'fifa26') {
          this.edition = storedEdition;
        }
      } catch {
        // ignore storage errors
      }
    }
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  setEnabled(next: boolean): void {
    this.enabled = next;
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('unl_sfx_enabled', String(next));
      } catch {
        // ignore storage errors
      }
    }
  }

  getEdition(): SoundEdition {
    return this.edition;
  }

  setEdition(next: SoundEdition): void {
    this.edition = next;
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('unl_sfx_edition', next);
      } catch {
        // ignore storage errors
      }
    }
  }

  private getOrCreateContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.initAudioGraph(this.ctx);
    }
    return this.ctx;
  }

  private buildImpulseBuffer(ctx: AudioContext, seconds: number, decay: number): AudioBuffer {
    const rate = ctx.sampleRate || 44100;
    const length = Math.max(1, Math.floor(rate * seconds));
    const impulse = ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch += 1) {
      const data = impulse.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i += 1) {
        const t = i / length;
        const env = Math.pow(1 - t, decay);
        // Subtle early stadium slapback + diffused tail
        const slap = i === Math.floor(rate * 0.085) || i === Math.floor(rate * 0.145) ? 0.55 : 0;
        const white = Math.random() * 2 - 1;
        lp = lp * 0.65 + white * 0.35;
        data[i] = (lp * 0.85 + slap) * env;
      }
    }
    return impulse;
  }

  private initAudioGraph(ctx: AudioContext): void {
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -13;
    comp.knee.value = 18;
    comp.ratio.value = 4.5;
    comp.attack.value = 0.004;
    comp.release.value = 0.18;

    const master = ctx.createGain();
    master.gain.value = 0.92;

    const wetGain = ctx.createGain();
    wetGain.gain.value = 0.34;

    const convUnl = ctx.createConvolver();
    convUnl.buffer = this.buildImpulseBuffer(ctx, 1.35, 2.7);
    convUnl.connect(wetGain);

    const convFifa = ctx.createConvolver();
    convFifa.buffer = this.buildImpulseBuffer(ctx, 2.05, 2.2);
    convFifa.connect(wetGain);

    wetGain.connect(comp);
    master.connect(comp);
    comp.connect(ctx.destination);

    this.compressor = comp;
    this.masterGain = master;
    this.reverbGain = wetGain;
    this.reverbUnl = convUnl;
    this.reverbFifa26 = convFifa;
  }

  play(kind: MatchdaySfxKind, teamId?: string, editionOverride?: SoundEdition): void {
    if (!this.enabled) return;
    const ctx = this.getOrCreateContext();
    if (!ctx) return;

    const activeEdition = editionOverride ?? this.edition;

    const trigger = () => {
      try {
        this.renderSound(ctx, kind, teamId, activeEdition);
      } catch {
        // ignore Web Audio rendering errors
      }
    };

    if (ctx.state === 'suspended') {
      ctx.resume().then(trigger).catch(() => {});
    } else {
      trigger();
    }
  }

  private renderSound(
    ctx: AudioContext,
    kind: MatchdaySfxKind,
    teamId: string | undefined,
    edition: SoundEdition
  ): void {
    const now = ctx.currentTime;
    const dryOut = this.masterGain ?? ctx.destination;
    const wetOut =
      (edition === 'fifa26' ? this.reverbFifa26 : this.reverbUnl) ??
      this.masterGain ??
      ctx.destination;
    const nation = getNationSoundscape(teamId);
    const isFifa26 = edition === 'fifa26';

    const connectRoute = (node: AudioNode, wetAmount = 0.55) => {
      node.connect(dryOut);
      if (wetAmount > 0 && wetOut !== dryOut) {
        const send = ctx.createGain();
        send.gain.value = wetAmount;
        node.connect(send);
        send.connect(wetOut);
      }
    };

    const tone = (
      freq: number,
      duration: number,
      type: OscillatorType = 'sine',
      gainVal = 0.14,
      delay = 0,
      endFreq?: number,
      wetAmount = 0.35
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(24, freq), now + delay);
      if (endFreq !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(24, endFreq), now + delay + duration);
      }
      gain.gain.setValueAtTime(0.0001, now + delay);
      gain.gain.linearRampToValueAtTime(gainVal, now + delay + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + duration);
      osc.connect(gain);
      connectRoute(gain, wetAmount);
      osc.start(now + delay);
      osc.stop(now + delay + duration + 0.04);
    };

    const noiseBurst = (
      duration: number,
      filterFreq: number,
      filterType: BiquadFilterType,
      q: number,
      gainVal: number,
      delay = 0,
      endFilterFreq?: number,
      panStart = 0,
      panEnd?: number,
      wetAmount = 0.45
    ) => {
      const sampleRate = ctx.sampleRate || 44100;
      const frameCount = Math.max(1, Math.floor(sampleRate * duration));
      const buffer = ctx.createBuffer(1, frameCount, sampleRate);
      const data = buffer.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < frameCount; i += 1) {
        // Pink-tinted stadium noise for warmer crowd acoustics
        const w = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + w * 0.029;
        b1 = 0.985 * b1 + w * 0.032;
        b2 = 0.95 * b2 + w * 0.048;
        data[i] = (b0 + b1 + b2 + w * 0.35) * 0.65;
      }

      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(Math.max(60, filterFreq), now + delay);
      if (endFilterFreq !== undefined) {
        filter.frequency.exponentialRampToValueAtTime(
          Math.max(60, endFilterFreq),
          now + delay + duration
        );
      }
      filter.Q.value = q;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now + delay);
      gain.gain.linearRampToValueAtTime(gainVal, now + delay + Math.min(0.06, duration * 0.25));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + duration);

      src.connect(filter);
      filter.connect(gain);

      if (typeof ctx.createStereoPanner === 'function' && (panStart !== 0 || panEnd !== undefined)) {
        const panner = ctx.createStereoPanner();
        panner.pan.setValueAtTime(panStart, now + delay);
        if (panEnd !== undefined) {
          panner.pan.linearRampToValueAtTime(panEnd, now + delay + duration);
        }
        gain.connect(panner);
        connectRoute(panner, wetAmount);
      } else {
        connectRoute(gain, wetAmount);
      }

      src.start(now + delay);
      src.stop(now + delay + duration + 0.03);
    };

    // Multi-band stereo stadium crowd roar (low rumble + vocal formant swell + high crowd air)
    const crowdWall = (
      delay: number,
      duration: number,
      pitchBias = 1,
      level = 0.24,
      panStart = 0,
      panEnd?: number
    ) => {
      noiseBurst(
        duration,
        240 * pitchBias,
        'lowpass',
        0.7,
        level * 0.72,
        delay,
        360 * pitchBias,
        panStart,
        panEnd,
        0.5
      );
      noiseBurst(
        duration,
        680 * pitchBias,
        'bandpass',
        1.1,
        level,
        delay,
        980 * pitchBias,
        panStart,
        panEnd,
        0.65
      );
      noiseBurst(
        duration,
        1900 * pitchBias,
        'bandpass',
        0.9,
        level * 0.42,
        delay + 0.04,
        2550 * pitchBias,
        -panStart,
        panEnd !== undefined ? -panEnd : undefined,
        0.55
      );
    };

    // Detuned triple-oscillator stadium choir / brass melody voice
    const chantVoice = (
      freq: number,
      delay: number,
      dur: number,
      level = 0.12,
      brightHz = 1350
    ) => {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(brightHz * 0.55, now + delay);
      filter.frequency.linearRampToValueAtTime(brightHz, now + delay + Math.min(0.06, dur * 0.35));
      filter.frequency.exponentialRampToValueAtTime(brightHz * 0.65, now + delay + dur);
      filter.Q.value = 1.6;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now + delay);
      gain.gain.linearRampToValueAtTime(level, now + delay + 0.025);
      gain.gain.setValueAtTime(level * 0.88, now + delay + dur * 0.72);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);

      filter.connect(gain);
      connectRoute(gain, 0.65);

      const detunes = [-10, 0, 11];
      detunes.forEach((cents, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx === 1 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(Math.max(40, freq), now + delay);
        osc.detune.setValueAtTime(cents, now + delay);
        osc.connect(filter);
        osc.start(now + delay);
        osc.stop(now + delay + dur + 0.04);
      });
    };

    // Rich stadium drum (deep war/davul bass OR crisp pipe snare)
    const stadiumDrum = (delay: number, level: number, drumKind: 'bass' | 'snare') => {
      if (drumKind === 'bass') {
        tone(128, 0.24, 'sine', level * 0.34, delay, 42, 0.45);
        noiseBurst(0.09, 260, 'lowpass', 0.9, level * 0.24, delay, 120, 0, undefined, 0.35);
      } else {
        tone(210, 0.07, 'triangle', level * 0.14, delay, 115, 0.35);
        noiseBurst(0.11, 2900, 'highpass', 0.8, level * 0.19, delay, 2100, 0, undefined, 0.5);
      }
    };

    // Stereo multi-hit crowd applause transient + optional vocal "HÚ!" punch
    const crowdClapHit = (delay: number, level: number, vocalShout = false) => {
      const microOffsets = [0, 0.008, 0.017, 0.025];
      const pans = [-0.55, 0.45, -0.2, 0.65];
      microOffsets.forEach((off, idx) => {
        noiseBurst(
          0.075,
          1450 + idx * 140,
          'bandpass',
          1.35,
          level * (idx === 0 ? 0.22 : 0.15),
          delay + off,
          1100,
          pans[idx],
          undefined,
          0.55
        );
      });
      if (vocalShout) {
        chantVoice(nation.rootHz * 0.5, delay + 0.01, 0.16, 0.085, 880);
        noiseBurst(0.16, 720, 'bandpass', 1.4, level * 0.14, delay + 0.01, 520, 0, undefined, 0.5);
      }
    };

    // Bagpipe drone (Scotland, Ireland, Wales)
    const bagpipeDrone = (rootHz: number, delay: number, dur: number, level = 0.065) => {
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1080, now + delay);
      bp.Q.value = 1.4;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now + delay);
      gain.gain.linearRampToValueAtTime(level, now + delay + 0.12);
      gain.gain.setValueAtTime(level * 0.9, now + delay + dur * 0.78);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);

      bp.connect(gain);
      connectRoute(gain, 0.7);

      [rootHz * 0.5, rootHz * 0.75, rootHz].forEach((f, idx) => {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, now + delay);
        osc.detune.setValueAtTime(idx === 1 ? 6 : -4, now + delay);
        osc.connect(bp);
        osc.start(now + delay);
        osc.stop(now + delay + dur + 0.04);
      });
    };

    // Plucked string / arpeggio shimmer (Greek bouzouki, Ukrainian bandura, FIFA 26 walkout arp)
    const arpeggioPluck = (freq: number, delay: number, dur: number, level = 0.09, pan = 0) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + delay);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(3400, now + delay);
      filter.frequency.exponentialRampToValueAtTime(620, now + delay + dur);

      gain.gain.setValueAtTime(0.0001, now + delay);
      gain.gain.linearRampToValueAtTime(level, now + delay + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);

      osc.connect(filter);
      filter.connect(gain);

      if (typeof ctx.createStereoPanner === 'function') {
        const panner = ctx.createStereoPanner();
        panner.pan.setValueAtTime(pan, now + delay);
        gain.connect(panner);
        connectRoute(panner, 0.65);
      } else {
        connectRoute(gain, 0.65);
      }

      osc.start(now + delay);
      osc.stop(now + delay + dur + 0.03);
    };

    // Layered Stadium Brass Horn Blast tailored to each nation's HornRecipe
    const brassHornBlast = (
      baseHz: number,
      delay: number,
      dur: number,
      recipe: HornRecipe,
      level = 0.14
    ) => {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      const peakCutoff =
        recipe === 'foghorn-nordic'
          ? 1250
          : recipe === 'alpine-sub-horn'
          ? 1450
          : recipe === 'balkan-zurna-horn'
          ? 2950
          : 2350;
      filter.frequency.setValueAtTime(340, now + delay);
      filter.frequency.exponentialRampToValueAtTime(peakCutoff, now + delay + 0.065);
      filter.frequency.exponentialRampToValueAtTime(peakCutoff * 0.62, now + delay + dur);
      filter.Q.value = recipe === 'balkan-zurna-horn' ? 3.1 : 1.7;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now + delay);
      gain.gain.linearRampToValueAtTime(level, now + delay + 0.03);
      gain.gain.setValueAtTime(level * 0.9, now + delay + dur * 0.72);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);

      filter.connect(gain);
      connectRoute(gain, 0.72);

      const ratios =
        recipe === 'foghorn-nordic'
          ? [0.5, 0.75, 1.0]
          : recipe === 'alpine-sub-horn'
          ? [0.5, 1.0, 1.5]
          : recipe === 'carnival-siren'
          ? [1.0, 1.25, 1.5, 2.0]
          : recipe === 'balkan-zurna-horn'
          ? [1.0, 1.06, 1.5]
          : [0.5, 1.0, 1.25, 1.5];

      ratios.forEach((r, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx === 0 && recipe === 'foghorn-nordic' ? 'square' : 'sawtooth';
        const startF = baseHz * r * 0.97;
        const targetF = baseHz * r;
        osc.frequency.setValueAtTime(Math.max(36, startF), now + delay);
        osc.frequency.exponentialRampToValueAtTime(Math.max(36, targetF), now + delay + 0.045);
        osc.detune.setValueAtTime((idx - 1) * 7, now + delay);
        osc.connect(filter);
        osc.start(now + delay);
        osc.stop(now + delay + dur + 0.05);
      });
    };

    // Render nation-specific Stadium Cheer
    const renderNationCheer = (n: NationSoundscape) => {
      const pitchBias = n.crowdPitchBias ?? 1;
      const bowlScale = isFifa26 ? 1.15 : 1.0;

      // Optional FIFA 26 walk-out pulsing synth-arp lead-in
      if (isFifa26) {
        const pulseNotes = [0, 7, 12, 7];
        pulseNotes.forEach((semi, idx) => {
          arpeggioPluck(
            semitoneToHz(n.rootHz, semi),
            idx * 0.085,
            0.16,
            0.09,
            idx % 2 === 0 ? -0.35 : 0.35
          );
        });
        stadiumDrum(0, 1.0, 'bass');
        stadiumDrum(0.17, 0.85, 'bass');
      }

      const melodyOffset = isFifa26 ? 0.34 : 0.04;
      crowdWall(0, 1.75 * bowlScale, pitchBias, isFifa26 ? 0.25 : 0.22, -0.35, 0.35);

      if (n.hasBagpipeDrone) {
        bagpipeDrone(n.rootHz, melodyOffset, 1.45, 0.065);
      }

      n.cheerMelody.forEach((step) => {
        const noteHz = semitoneToHz(n.rootHz, step.semitone);
        chantVoice(
          noteHz,
          melodyOffset + step.delay,
          step.duration,
          0.095 * (step.gain ?? 1),
          n.hornRecipe === 'foghorn-nordic' ? 1050 : 1550
        );
        if (n.hasTremoloStrings) {
          arpeggioPluck(noteHz * 2, melodyOffset + step.delay, step.duration, 0.045, 0.25);
        }
      });

      // Kick accent beneath cheer peak
      stadiumDrum(melodyOffset, 0.85, 'bass');
      stadiumDrum(melodyOffset + 0.56, 0.9, 'bass');
    };

    // Render nation-specific Goal Horn + FIFA 26 PA Drop
    const renderNationHorn = (n: NationSoundscape) => {
      const pitchBias = n.crowdPitchBias ?? 1;

      // FIFA 26 stadium PA sub-bass impact drop
      if (isFifa26) {
        tone(110, 0.55, 'sine', 0.32, 0, 36, 0.5);
        stadiumDrum(0, 1.15, 'bass');
      }

      // Primary signature stadium horn blast
      brassHornBlast(n.rootHz * 0.5, 0.0, 0.44, n.hornRecipe, 0.145);
      brassHornBlast(n.rootHz * 0.5, 0.48, 0.62, n.hornRecipe, 0.155);

      // Massive crowd goal eruption
      crowdWall(0.08, 1.95, pitchBias, isFifa26 ? 0.28 : 0.23, -0.25, 0.25);

      if (n.hasBagpipeDrone) {
        bagpipeDrone(n.rootHz, 0.48, 1.25, 0.07);
      }

      // Nation goal song fanfare hook right after the twin horn blast
      const fanfareStart = 0.72;
      n.cheerMelody.slice(0, 5).forEach((step, idx) => {
        const hz = semitoneToHz(n.rootHz, step.semitone);
        chantVoice(hz, fanfareStart + idx * 0.16, 0.22, 0.095, 1950);
        if (isFifa26 && idx % 2 === 0) {
          stadiumDrum(fanfareStart + idx * 0.16, 0.85, 'bass');
        }
      });
    };

    // Render nation-specific Rhythmic Trophy Clap (Viking Clap, Flamenco Palmas, Üçlü, etc.)
    const renderNationClap = (n: NationSoundscape) => {
      const pitchBias = n.crowdPitchBias ?? 1;
      crowdWall(0.02, 1.85, pitchBias, isFifa26 ? 0.16 : 0.13, -0.15, 0.15);

      if (n.hasBagpipeDrone) {
        bagpipeDrone(n.rootHz, 0.0, 1.45, 0.045);
      }

      n.clapPattern.forEach((beat) => {
        crowdClapHit(beat.delay, beat.gain * (isFifa26 ? 1.12 : 1.0), beat.vocalShout);
        if (beat.bassDrum) {
          stadiumDrum(beat.delay, isFifa26 ? 1.05 : 0.88, 'bass');
        }
        if (beat.snare) {
          stadiumDrum(beat.delay, 0.82, 'snare');
        }
      });

      // Rising triumph chord at final clap crescendo
      const lastDelay = n.clapPattern[n.clapPattern.length - 1]?.delay ?? 1.2;
      chantVoice(n.rootHz, lastDelay, 0.42, 0.095, 1650);
      chantVoice(semitoneToHz(n.rootHz, 7), lastDelay + 0.03, 0.42, 0.085, 1750);
    };

    // Render panoramic stereo Flag Wave + Cultural Shimmer
    const renderNationWave = (n: NationSoundscape) => {
      const pitchBias = n.crowdPitchBias ?? 1;
      const sweepDur = isFifa26 ? 1.75 : 1.45;

      // Stereo Mexican Wave crowd sweep Left -> Right
      crowdWall(0.0, sweepDur, pitchBias, isFifa26 ? 0.23 : 0.19, -0.92, 0.92);

      // Crisp nylon banner flutter ripples
      [0.06, 0.24, 0.46, 0.72].forEach((d, idx) => {
        noiseBurst(
          0.26,
          950 + idx * 240,
          'bandpass',
          2.1,
          0.11,
          d,
          1750 + idx * 180,
          -0.6 + idx * 0.4,
          0.8
        );
      });

      if (n.hasBagpipeDrone) {
        bagpipeDrone(n.rootHz, 0.12, 1.35, 0.05);
      }

      // Cultural harmonic chord / shimmer arpeggio in the nation's scale
      n.waveChordSemitones.forEach((semi, idx) => {
        const hz = semitoneToHz(n.rootHz, semi);
        const pan = -0.65 + (idx / Math.max(1, n.waveChordSemitones.length - 1)) * 1.3;
        arpeggioPluck(hz, 0.14 + idx * 0.11, 0.55, isFifa26 ? 0.11 : 0.095, pan);
        if (isFifa26 && idx === n.waveChordSemitones.length - 1) {
          arpeggioPluck(hz * 2, 0.14 + idx * 0.11 + 0.06, 0.65, 0.08, 0);
        }
      });

      if (isFifa26) {
        tone(n.rootHz * 0.5, 0.75, 'sine', 0.14, 0.15, n.rootHz * 0.5, 0.5);
      }
    };

    switch (kind) {
      case 'click':
        tone(560, 0.055, 'triangle', 0.09, 0, 740, 0.15);
        break;
      case 'spin':
        tone(340, 0.065, 'sine', 0.085, 0, 560, 0.2);
        break;
      case 'whistle':
        tone(2680, 0.14, 'sine', 0.11, 0, 2840, 0.45);
        tone(2740, 0.24, 'sine', 0.1, 0.16, 2590, 0.45);
        break;
      case 'goal':
        renderNationHorn(nation);
        break;
      case 'correct':
        tone(587.33, 0.12, 'sine', 0.12, 0, undefined, 0.3);
        tone(880, 0.24, 'sine', 0.14, 0.09, undefined, 0.35);
        break;
      case 'wrong':
        tone(240, 0.14, 'sawtooth', 0.08, 0, 175, 0.2);
        tone(185, 0.22, 'sawtooth', 0.075, 0.12, 130, 0.2);
        break;
      case 'cheer':
        renderNationCheer(nation);
        break;
      case 'horn':
        renderNationHorn(nation);
        break;
      case 'clap':
        renderNationClap(nation);
        break;
      case 'wave':
        renderNationWave(nation);
        break;
    }
  }
}

export const matchdaySfx = new MatchdaySfxController();
