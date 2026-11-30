// Web Audio API Classy Celebration & Firework Sound Engine for UEFA Nations League Winners.
// Strictly excludes 'fra', 'por', and 'esp' (whose dedicated victory celebrations remain untouched).

import { getNationAnthemMeta } from '../data/nationAnthems';
import { getNationSoundscape, HornRecipe } from '../data/nationSoundscapes';
import { anthemAudio } from './anthemAudio';
import { anthemPulseEngine } from './anthemPulseEngine';
import { stadiumSongPlayer } from './stadiumSongPlayer';

const EXCLUDED_UNTOUCHED_NATIONS = new Set(['fra', 'por', 'esp']);

function isExcludedNation(nationId?: string | null): boolean {
  if (!nationId) return true;
  return EXCLUDED_UNTOUCHED_NATIONS.has(nationId.toLowerCase());
}

function semitoneToHz(rootHz: number, semitones: number): number {
  return rootHz * Math.pow(2, semitones / 12);
}

class CelebrationFireworkAudioController {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private activeNationId: string | null = null;
  private isMuted = false;
  private isActive = false;
  private melodyTimer: number | null = null;
  private stepIdx = 0;
  private lastBurstSoundMs = 0;
  private listeners = new Set<(playing: boolean) => void>();

  subscribe(fn: (playing: boolean) => void): () => void {
    this.listeners.add(fn);
    fn(this.isActive && !this.isMuted);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private emit() {
    const active = this.isActive && !this.isMuted;
    this.listeners.forEach((fn) => fn(active));
  }

  private ensureAudioGraph(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      const ctx = new AudioCtx();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 18;
      comp.ratio.value = 4;
      comp.attack.value = 0.005;
      comp.release.value = 0.2;

      const master = ctx.createGain();
      master.gain.value = this.isMuted ? 0 : 0.78;

      const wetGain = ctx.createGain();
      wetGain.gain.value = 0.36;

      // Lush 2.1s stadium night-sky reverb impulse
      const rate = ctx.sampleRate || 44100;
      const len = Math.floor(rate * 2.1);
      const imp = ctx.createBuffer(2, len, rate);
      for (let ch = 0; ch < 2; ch += 1) {
        const data = imp.getChannelData(ch);
        let lp = 0;
        for (let i = 0; i < len; i += 1) {
          const t = i / len;
          const env = Math.pow(1 - t, 2.3);
          const white = Math.random() * 2 - 1;
          lp = lp * 0.68 + white * 0.32;
          data[i] = lp * env;
        }
      }
      const conv = ctx.createConvolver();
      conv.buffer = imp;

      // Pink-tinted stereo-ready noise buffer for fireworks & crowd applause
      const noiseLen = Math.floor(rate * 2.6);
      const nBuf = ctx.createBuffer(1, noiseLen, rate);
      const nData = nBuf.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < noiseLen; i += 1) {
        const w = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + w * 0.029;
        b1 = 0.985 * b1 + w * 0.032;
        b2 = 0.95 * b2 + w * 0.048;
        nData[i] = (b0 + b1 + b2 + w * 0.16) * 0.45;
      }

      master.connect(comp);
      master.connect(conv);
      conv.connect(wetGain);
      wetGain.connect(comp);
      comp.connect(ctx.destination);

      this.ctx = ctx;
      this.masterGain = master;
      this.reverbNode = conv;
      this.noiseBuffer = nBuf;
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playHornSalute(recipe: HornRecipe, rootHz: number, startTime: number) {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master) return;

    const chordOffsets =
      recipe === 'balkan-zurna-horn'
        ? [0, 7, 12]
        : recipe === 'operatic-fanfare' || recipe === 'pasodoble-brass'
        ? [0, 4, 7, 12]
        : [0, 7, 12];

    chordOffsets.forEach((semi, idx) => {
      const freq = semitoneToHz(rootHz, semi);
      const osc = ctx.createOscillator();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();

      osc.type = recipe === 'alpine-sub-horn' || recipe === 'foghorn-nordic' ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(freq * 0.992, startTime);
      osc.frequency.exponentialRampToValueAtTime(freq, startTime + 0.07);

      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(900 + idx * 350, startTime);
      flt.frequency.linearRampToValueAtTime(2200 + idx * 380, startTime + 0.25);

      const peak = idx === 0 ? 0.11 : 0.065;
      g.gain.setValueAtTime(0.0001, startTime);
      g.gain.linearRampToValueAtTime(peak, startTime + 0.06);
      g.gain.setValueAtTime(peak * 0.85, startTime + 0.45);
      g.gain.exponentialRampToValueAtTime(0.0001, startTime + 1.05);

      osc.connect(flt);
      flt.connect(g);
      g.connect(master);
      osc.start(startTime);
      osc.stop(startTime + 1.08);
    });
  }

  private playCrowdApplauseWash(durationSec = 1.9, pitchBias = 1, gainPeak = 0.14) {
    const ctx = this.ctx;
    const master = this.masterGain;
    const noise = this.noiseBuffer;
    if (!ctx || !master || !noise || this.isMuted) return;

    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noise;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(960 * pitchBias, now);
    bp.Q.value = 0.72;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainPeak, now + 0.22);
    g.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    src.connect(bp);
    bp.connect(g);
    g.connect(master);
    src.start(now);
    src.stop(now + durationSec + 0.04);
  }

  playFireworkLaunch(nationId: string) {
    if (isExcludedNation(nationId) || this.isMuted || !this.isActive) return;
    const ctx = this.ensureAudioGraph();
    const master = this.masterGain;
    const noise = this.noiseBuffer;
    if (!ctx || !master || !noise) return;

    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noise;

    const flt = ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.Q.value = 4.5;
    flt.frequency.setValueAtTime(750, now);
    flt.frequency.exponentialRampToValueAtTime(2400, now + 0.42);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.045, now + 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);

    src.connect(flt);
    flt.connect(g);
    g.connect(master);
    src.start(now);
    src.stop(now + 0.52);
  }

  playFireworkBurst(nationId: string, intensity: 'soft' | 'grand' = 'soft') {
    if (isExcludedNation(nationId) || this.isMuted || !this.isActive) return;
    const nowPerf = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (intensity === 'soft' && nowPerf - this.lastBurstSoundMs < 280) return;
    this.lastBurstSoundMs = nowPerf;

    const ctx = this.ensureAudioGraph();
    const master = this.masterGain;
    const noise = this.noiseBuffer;
    if (!ctx || !master || !noise) return;

    const soundscape = getNationSoundscape(nationId);
    const now = ctx.currentTime;
    const scale = intensity === 'grand' ? 1.28 : 0.85;

    // 1. Warm distant pyrotechnic bass thump
    const thump = ctx.createOscillator();
    const thumpGain = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(intensity === 'grand' ? 105 : 88, now);
    thump.frequency.exponentialRampToValueAtTime(32, now + 0.28);
    thumpGain.gain.setValueAtTime(0.0001, now);
    thumpGain.gain.linearRampToValueAtTime(0.22 * scale, now + 0.012);
    thumpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
    thump.connect(thumpGain);
    thumpGain.connect(master);
    thump.start(now);
    thump.stop(now + 0.36);

    // 2. Crisp pyrotechnic crackle/bloom tail
    const bloomSrc = ctx.createBufferSource();
    bloomSrc.buffer = noise;
    const bloomFlt = ctx.createBiquadFilter();
    bloomFlt.type = 'lowpass';
    bloomFlt.frequency.setValueAtTime(intensity === 'grand' ? 3600 : 2600, now);
    bloomFlt.frequency.exponentialRampToValueAtTime(420, now + 0.85);
    const bloomGain = ctx.createGain();
    bloomGain.gain.setValueAtTime(0.0001, now);
    bloomGain.gain.linearRampToValueAtTime(0.14 * scale, now + 0.02);
    bloomGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.92);
    bloomSrc.connect(bloomFlt);
    bloomFlt.connect(bloomGain);
    bloomGain.connect(master);
    bloomSrc.start(now);
    bloomSrc.stop(now + 0.96);

    // 3. Harmonic sparkle chime tuned to nation root key
    const chimeNote =
      soundscape.cheerMelody[Math.floor(Math.random() * soundscape.cheerMelody.length)]?.semitone ?? 7;
    const chimeHz = semitoneToHz(soundscape.rootHz * 2, chimeNote);
    const chimeOsc = ctx.createOscillator();
    const chimeGain = ctx.createGain();
    chimeOsc.type = 'triangle';
    chimeOsc.frequency.setValueAtTime(chimeHz, now + 0.03);
    chimeGain.gain.setValueAtTime(0.0001, now + 0.03);
    chimeGain.gain.linearRampToValueAtTime(0.045 * scale, now + 0.055);
    chimeGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
    chimeOsc.connect(chimeGain);
    chimeGain.connect(master);
    chimeOsc.start(now + 0.03);
    chimeOsc.stop(now + 0.68);
  }

  triggerGrandSalvo(nationId: string) {
    if (isExcludedNation(nationId)) return;
    if (this.isMuted) return;
    const ctx = this.ensureAudioGraph();
    if (!ctx) return;

    this.isActive = true;
    const soundscape = getNationSoundscape(nationId);
    const now = ctx.currentTime;

    this.playFireworkBurst(nationId, 'grand');
    this.playHornSalute(soundscape.hornRecipe, soundscape.rootHz, now + 0.05);
    this.playCrowdApplauseWash(2.1, soundscape.crowdPitchBias ?? 1, 0.16);
    this.emit();
  }

  startPyrotechnicCompanion(nationId: string, playIntroSalute = true) {
    if (isExcludedNation(nationId)) {
      this.stop();
      return;
    }

    this.stopTimersOnly();
    this.activeNationId = nationId;
    this.isActive = true;
    this.stepIdx = 0;

    const ctx = this.ensureAudioGraph();
    const master = this.masterGain;
    if (!ctx || !master) return;

    master.gain.setTargetAtTime(this.isMuted ? 0 : 0.72, ctx.currentTime, 0.04);

    if (!this.isMuted && playIntroSalute) {
      const soundscape = getNationSoundscape(nationId);
      this.playHornSalute(soundscape.hornRecipe, soundscape.rootHz, ctx.currentTime + 0.05);
      this.playCrowdApplauseWash(2.3, soundscape.crowdPitchBias ?? 1, 0.14);
    }

    this.emit();
  }

  startNationCelebration(nationId: string) {
    if (isExcludedNation(nationId)) {
      this.stop();
      return;
    }

    // Pause other global players so trophy celebration sound plays cleanly
    anthemAudio.stop();
    stadiumSongPlayer.stop();
    anthemPulseEngine.pause();

    this.stopTimersOnly();
    this.activeNationId = nationId;
    this.isActive = true;
    this.stepIdx = 0;

    const ctx = this.ensureAudioGraph();
    const master = this.masterGain;
    if (!ctx || !master) return;

    master.gain.setTargetAtTime(this.isMuted ? 0 : 0.78, ctx.currentTime, 0.04);

    const soundscape = getNationSoundscape(nationId);
    const anthemMeta = getNationAnthemMeta(nationId);
    const bpm = anthemMeta?.tempoBpm ?? 108;
    const stepMs = Math.max(260, Math.round((60 / bpm) * 520));

    if (!this.isMuted) {
      this.playHornSalute(soundscape.hornRecipe, soundscape.rootHz, ctx.currentTime + 0.04);
      this.playCrowdApplauseWash(2.2, soundscape.crowdPitchBias ?? 1, 0.15);
    }

    this.melodyTimer = window.setInterval(() => {
      if (!this.isActive || this.isMuted || !this.ctx || !this.masterGain) return;
      const c = this.ctx;
      const m = this.masterGain;
      const now = c.currentTime;
      const melody = soundscape.cheerMelody;
      const note = melody[this.stepIdx % melody.length];
      const phrasePos = this.stepIdx % 16;

      // Subtle stadium chord pad every 8 steps
      if (phrasePos === 0 || phrasePos === 8) {
        const rootHz = soundscape.rootHz * 0.5;
        [0, 7].forEach((semi) => {
          const pad = c.createOscillator();
          const padGain = c.createGain();
          pad.type = soundscape.hasBagpipeDrone ? 'sawtooth' : 'triangle';
          const flt = c.createBiquadFilter();
          flt.type = 'lowpass';
          flt.frequency.value = 950;
          pad.frequency.setValueAtTime(semitoneToHz(rootHz, semi), now);
          padGain.gain.setValueAtTime(0.0001, now);
          padGain.gain.linearRampToValueAtTime(0.045, now + 0.12);
          padGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.6);
          pad.connect(flt);
          flt.connect(padGain);
          padGain.connect(m);
          pad.start(now);
          pad.stop(now + 1.65);
        });
      }

      // Melodic brass/strings celebrating the nation's motif
      if (note && (this.stepIdx % 2 === 0 || phrasePos === 3 || phrasePos === 11)) {
        const hz = semitoneToHz(soundscape.rootHz, note.semitone);
        const dur = Math.max(0.28, (stepMs / 1000) * 1.45);
        const osc1 = c.createOscillator();
        const osc2 = c.createOscillator();
        const flt = c.createBiquadFilter();
        const g = c.createGain();

        osc1.type = 'sawtooth';
        osc2.type = 'triangle';
        osc1.frequency.setValueAtTime(hz, now);
        osc2.frequency.setValueAtTime(hz * 1.003, now);
        flt.type = 'lowpass';
        flt.frequency.setValueAtTime(1750, now);

        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.075, now + 0.04);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        osc1.connect(flt);
        osc2.connect(flt);
        flt.connect(g);
        g.connect(m);
        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + dur + 0.05);
        osc2.stop(now + dur + 0.05);
      }

      // Periodic stadium clap accent
      if (phrasePos % 4 === 2 && this.noiseBuffer) {
        const clapSrc = c.createBufferSource();
        clapSrc.buffer = this.noiseBuffer;
        const bp = c.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1650;
        bp.Q.value = 1.4;
        const cg = c.createGain();
        cg.gain.setValueAtTime(0.0001, now);
        cg.gain.linearRampToValueAtTime(0.06, now + 0.01);
        cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
        clapSrc.connect(bp);
        bp.connect(cg);
        cg.connect(m);
        clapSrc.start(now);
        clapSrc.stop(now + 0.12);
      }

      this.stepIdx += 1;
    }, stepMs);

    this.emit();
  }

  setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, this.ctx.currentTime, 0.04);
    }
    if (!muted && this.activeNationId && !isExcludedNation(this.activeNationId)) {
      if (this.ctx?.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
    }
    this.emit();
  }

  getMuted(): boolean {
    return this.isMuted;
  }

  private stopTimersOnly() {
    if (typeof window !== 'undefined' && this.melodyTimer !== null) {
      window.clearInterval(this.melodyTimer);
      this.melodyTimer = null;
    }
  }

  stop() {
    this.stopTimersOnly();
    this.isActive = false;
    this.activeNationId = null;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.05);
    }
    this.emit();
  }
}

export const celebrationFireworkAudio = new CelebrationFireworkAudioController();
