import { getNationAnthemMeta, NationAnthemMeta } from '../data/nationAnthems';
import { getNationSoundscape } from '../data/nationSoundscapes';
import { anthemAudio } from './anthemAudio';
import { AnthemRecordingResult } from './anthemRecordingSearchService';
import { stadiumSongPlayer } from './stadiumSongPlayer';

export const MAX_ANTHEM_PULSE_SECONDS = 60;

export type AnthemPulseSourceMode = 'authentic-recording' | 'ceremonial-synth';

export type MatchIntensityTier =
  | 'Walkout Calm'
  | 'Opening Tempo'
  | 'Mid-Match Surge'
  | 'Derby Heat'
  | 'Finals Climax';

export interface AnthemPulseState {
  isPlaying: boolean;
  isLoading: boolean;
  activeNationId: string | null;
  activeRecording: AnthemRecordingResult | null;
  sourceMode: AnthemPulseSourceMode;
  currentTime: number;
  maxDuration: number;
  intensity: number; // 0..100
  intensityTier: MatchIntensityTier;
  playbackRate: number;
  pulseLevels: number[]; // 16 live visual bars 0..1
  statusMessage: string;
}

type Listener = (state: AnthemPulseState) => void;

export function getIntensityTierLabel(intensity: number): MatchIntensityTier {
  if (intensity >= 88) return 'Finals Climax';
  if (intensity >= 70) return 'Derby Heat';
  if (intensity >= 48) return 'Mid-Match Surge';
  if (intensity >= 26) return 'Opening Tempo';
  return 'Walkout Calm';
}

function semitoneToHz(rootHz: number, semitones: number): number {
  return rootHz * Math.pow(2, semitones / 12);
}

class AnthemPulseController {
  private audioEl: HTMLAudioElement | null = null;
  private ctx: AudioContext | null = null;
  private mediaSource: MediaElementAudioSourceNode | null = null;
  private mediaFilter: BiquadFilterNode | null = null;
  private mediaGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private freqBins: Uint8Array<ArrayBuffer> | null = null;

  private pulseMasterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private pulseStepTimer: number | null = null;
  private pulseTickTimer: number | null = null;
  private synthTimeStartMs = 0;
  private synthPausedOffsetSec = 0;
  private pulseStepIndex = 0;
  private sessionToken = 0;
  private surgeBoost = 0;
  private surgeTimer: number | null = null;

  private listeners = new Set<Listener>();
  private state: AnthemPulseState = {
    isPlaying: false,
    isLoading: false,
    activeNationId: null,
    activeRecording: null,
    sourceMode: 'authentic-recording',
    currentTime: 0,
    maxDuration: MAX_ANTHEM_PULSE_SECONDS,
    intensity: 58,
    intensityTier: getIntensityTierLabel(58),
    playbackRate: 1.02,
    pulseLevels: Array.from({ length: 16 }, () => 0.12),
    statusMessage: 'Select a nation and tap Play for a 60s intensity-synced anthem pulse.',
  };

  private otherAudioSynced = false;

  private ensureMutualExclusionListeners() {
    if (this.otherAudioSynced) return;
    this.otherAudioSynced = true;
    anthemAudio.subscribe((st) => {
      if (st.isPlaying && this.state.isPlaying) {
        this.pause();
      }
    });
    stadiumSongPlayer.subscribe((st) => {
      if (st.isPlaying && this.state.isPlaying) {
        this.pause();
      }
    });
  }

  subscribe(listener: Listener): () => void {
    this.ensureMutualExclusionListeners();
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  getState(): AnthemPulseState {
    return this.state;
  }

  private emit(partial: Partial<AnthemPulseState>) {
    this.state = { ...this.state, ...partial };
    this.listeners.forEach((fn) => fn(this.state));
  }

  private ensureAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      const ctx = new AudioCtx();
      const pulseMaster = ctx.createGain();
      pulseMaster.gain.value = 0.8;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.72;

      pulseMaster.connect(analyser);
      analyser.connect(ctx.destination);

      const rate = ctx.sampleRate || 44100;
      const noiseLen = Math.floor(rate * 2.2);
      const buf = ctx.createBuffer(1, noiseLen, rate);
      const ch = buf.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < noiseLen; i += 1) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        ch[i] = (b0 + b1 + b2 + white * 0.14) * 0.42;
      }

      this.ctx = ctx;
      this.pulseMasterGain = pulseMaster;
      this.analyser = analyser;
      this.freqBins = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
      this.noiseBuffer = buf;
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private computePlaybackRate(intensity: number): number {
    const effective = Math.min(100, Math.max(0, intensity + this.surgeBoost));
    return Number((0.97 + (effective / 100) * 0.09).toFixed(3));
  }

  private applyIntensityModulation() {
    const effective = Math.min(100, Math.max(0, this.state.intensity + this.surgeBoost));
    const norm = effective / 100;
    const rate = this.computePlaybackRate(this.state.intensity);

    if (this.audioEl) {
      try {
        this.audioEl.playbackRate = rate;
        if ('preservesPitch' in this.audioEl) {
          (this.audioEl as HTMLAudioElement & { preservesPitch: boolean }).preservesPitch = true;
        }
        // Apply 60-second fade-out envelope (57.5s -> 60s)
        const sec = this.state.currentTime;
        const fade = sec >= 57.5 ? Math.max(0.02, (MAX_ANTHEM_PULSE_SECONDS - sec) / 2.5) : 1;
        const baseVol = 0.72 + norm * 0.24;
        if (this.mediaGain && this.mediaFilter && this.ctx) {
          const now = this.ctx.currentTime;
          this.mediaGain.gain.setTargetAtTime(baseVol * fade, now, 0.06);
          this.mediaFilter.frequency.setTargetAtTime(3400 + norm * 12600, now, 0.08);
          this.audioEl.volume = 1;
        } else {
          this.audioEl.volume = Math.min(1, baseVol * fade);
        }
      } catch {
        // Ignore audio element state errors
      }
    }

    if (this.pulseMasterGain && this.ctx) {
      const sec = this.state.currentTime;
      const fade = sec >= 57.5 ? Math.max(0.02, (MAX_ANTHEM_PULSE_SECONDS - sec) / 2.5) : 1;
      this.pulseMasterGain.gain.setTargetAtTime((0.35 + norm * 0.55) * fade, this.ctx.currentTime, 0.06);
    }

    if (this.state.playbackRate !== rate) {
      this.emit({ playbackRate: rate });
    }
  }

  setIntensity(value: number) {
    const clamped = Math.round(Math.min(100, Math.max(0, value)));
    if (clamped === this.state.intensity) return;
    this.emit({
      intensity: clamped,
      intensityTier: getIntensityTierLabel(clamped),
    });
    this.applyIntensityModulation();
  }

  triggerSurgeBurst() {
    if (typeof window === 'undefined') return;
    this.surgeBoost = 22;
    this.applyIntensityModulation();
    this.triggerCrowdAccent(true);
    if (this.surgeTimer !== null) {
      window.clearTimeout(this.surgeTimer);
    }
    this.surgeTimer = window.setTimeout(() => {
      this.surgeBoost = 0;
      this.applyIntensityModulation();
      this.surgeTimer = null;
    }, 2400);
  }

  private clearTimers() {
    if (typeof window === 'undefined') return;
    if (this.pulseStepTimer !== null) {
      window.clearInterval(this.pulseStepTimer);
      this.pulseStepTimer = null;
    }
    if (this.pulseTickTimer !== null) {
      window.clearInterval(this.pulseTickTimer);
      this.pulseTickTimer = null;
    }
  }

  private teardownAudioElement() {
    if (this.audioEl) {
      try {
        this.audioEl.pause();
        this.audioEl.src = '';
        this.audioEl.load();
      } catch {
        // Ignore cleanup errors
      }
    }
    if (this.mediaSource) {
      try {
        this.mediaSource.disconnect();
      } catch {
        // ignore
      }
      this.mediaSource = null;
    }
    if (this.mediaFilter) {
      try {
        this.mediaFilter.disconnect();
      } catch {
        // ignore
      }
      this.mediaFilter = null;
    }
    if (this.mediaGain) {
      try {
        this.mediaGain.disconnect();
      } catch {
        // ignore
      }
      this.mediaGain = null;
    }
    this.audioEl = null;
  }

  private triggerCrowdAccent(forceStrong = false) {
    const ctx = this.ctx;
    const master = this.pulseMasterGain;
    const noise = this.noiseBuffer;
    if (!ctx || !master || !noise || !this.state.isPlaying) return;

    const effective = Math.min(100, Math.max(0, this.state.intensity + this.surgeBoost));
    if (!forceStrong && effective < 32 && this.state.sourceMode === 'authentic-recording') {
      return;
    }

    const nationId = this.state.activeNationId ?? 'esp';
    const soundscape = getNationSoundscape(nationId);
    const meta = getNationAnthemMeta(nationId);
    const norm = effective / 100;
    const now = ctx.currentTime;
    const step = this.pulseStepIndex;
    this.pulseStepIndex += 1;

    // Subtle stadium crowd bed & percussive heartbeat pulse synced to simulation intensity
    const isStrongBeat = step % 4 === 0 || forceStrong;
    if (isStrongBeat && (norm >= 0.42 || forceStrong)) {
      // Sub stadium bass drum thump
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(118, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.17);
      const kickGain = (this.state.sourceMode === 'ceremonial-synth' ? 0.24 : 0.08 + norm * 0.14) * (forceStrong ? 1.25 : 1);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(kickGain, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      osc.connect(g);
      g.connect(master);
      osc.start(now);
      osc.stop(now + 0.24);
    }

    // Crowd clap & stadium roar burst on high intensity
    if ((norm >= 0.55 && step % 2 === 1) || forceStrong) {
      const src = ctx.createBufferSource();
      src.buffer = noise;
      const flt = ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(
        forceStrong ? 950 : 1450 * (soundscape.crowdPitchBias ?? 1),
        now
      );
      flt.Q.value = forceStrong ? 0.85 : 1.4;
      const g = ctx.createGain();
      const dur = forceStrong ? 1.15 : 0.11;
      const gain =
        this.state.sourceMode === 'authentic-recording'
          ? (0.025 + norm * 0.075) * (forceStrong ? 1.8 : 1)
          : (0.05 + norm * 0.09) * (forceStrong ? 1.5 : 1);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(gain, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(flt);
      flt.connect(g);
      g.connect(master);
      src.start(now);
      src.stop(now + dur + 0.03);
    }

    // Ceremonial anthem brass/strings synthesizer fallback (only when authentic audio stream cannot play)
    if (this.state.sourceMode === 'ceremonial-synth') {
      const melody = soundscape.cheerMelody;
      const note = melody[step % melody.length];
      if (note) {
        const rootHz = soundscape.rootHz || 220;
        const hz = semitoneToHz(rootHz, note.semitone);
        const bpm = meta?.tempoBpm ?? 108;
        const noteDur = Math.max(0.24, (60 / bpm) * 0.9);
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const flt = ctx.createBiquadFilter();
        const g = ctx.createGain();

        osc1.type = 'sawtooth';
        osc2.type = 'triangle';
        osc1.frequency.setValueAtTime(hz, now);
        osc2.frequency.setValueAtTime(hz * 1.004, now);
        flt.type = 'lowpass';
        flt.frequency.setValueAtTime(1400 + norm * 1600, now);

        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.11 + norm * 0.07, now + 0.035);
        g.gain.exponentialRampToValueAtTime(0.0001, now + noteDur);

        osc1.connect(flt);
        osc2.connect(flt);
        flt.connect(g);
        g.connect(master);
        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + noteDur + 0.04);
        osc2.stop(now + noteDur + 0.04);
      }
    }
  }

  private startLoops(meta?: NationAnthemMeta) {
    if (typeof window === 'undefined') return;
    this.clearTimers();

    const baseBpm = meta?.tempoBpm ?? 108;
    const stepMs = Math.max(240, Math.round((60 / baseBpm) * 500));

    this.pulseStepTimer = window.setInterval(() => {
      if (!this.state.isPlaying) return;
      this.triggerCrowdAccent(false);
    }, stepMs);

    this.pulseTickTimer = window.setInterval(() => {
      if (!this.state.isPlaying) return;

      let sec = this.state.currentTime;
      if (this.state.sourceMode === 'authentic-recording' && this.audioEl) {
        sec = this.audioEl.currentTime || 0;
      } else {
        const rate = this.state.playbackRate || 1;
        sec = this.synthPausedOffsetSec + ((performance.now() - this.synthTimeStartMs) / 1000) * rate;
      }

      if (sec >= MAX_ANTHEM_PULSE_SECONDS) {
        this.completeAtLimit();
        return;
      }

      const norm = Math.min(1, Math.max(0.1, (this.state.intensity + this.surgeBoost) / 100));
      let bars: number[];
      if (this.analyser && this.freqBins && this.state.isPlaying) {
        this.analyser.getByteFrequencyData(this.freqBins);
        const hasSignal = this.freqBins.some((v) => v > 4);
        if (hasSignal) {
          bars = Array.from({ length: 16 }, (_, idx) => {
            const raw = this.freqBins![idx % this.freqBins!.length] / 255;
            return Math.min(1, Math.max(0.12, raw * (0.65 + norm * 0.55)));
          });
        } else {
          const t = sec * 5.2;
          bars = Array.from({ length: 16 }, (_, idx) => {
            const wave = Math.abs(Math.sin(t + idx * 0.42)) * 0.65 + Math.abs(Math.cos(t * 0.7 - idx * 0.25)) * 0.35;
            return Math.min(1, Math.max(0.14, wave * (0.45 + norm * 0.58)));
          });
        }
      } else {
        const t = sec * 5.2;
        bars = Array.from({ length: 16 }, (_, idx) => {
          const wave = Math.abs(Math.sin(t + idx * 0.42)) * 0.65 + Math.abs(Math.cos(t * 0.7 - idx * 0.25)) * 0.35;
          return Math.min(1, Math.max(0.14, wave * (0.45 + norm * 0.58)));
        });
      }

      this.emit({
        currentTime: sec,
        pulseLevels: bars,
      });
      this.applyIntensityModulation();
    }, 65);
  }

  private completeAtLimit() {
    this.clearTimers();
    if (this.audioEl) {
      try {
        this.audioEl.pause();
        this.audioEl.currentTime = 0;
      } catch {
        // ignore
      }
    }
    this.synthPausedOffsetSec = 0;
    this.emit({
      isPlaying: false,
      isLoading: false,
      currentTime: 0,
      pulseLevels: Array.from({ length: 16 }, () => 0.12),
      statusMessage: 'Completed 60-second Anthem & Fan Pulse cycle. Tap Play to replay.',
    });
  }

  private startCeremonialSynthFallback(nationId: string, recording: AnthemRecordingResult | null, reason: string) {
    const meta = getNationAnthemMeta(nationId);
    this.teardownAudioElement();
    this.ensureAudioContext();
    this.synthPausedOffsetSec = 0;
    this.synthTimeStartMs = performance.now();
    this.pulseStepIndex = 0;

    this.emit({
      isPlaying: true,
      isLoading: false,
      activeNationId: nationId,
      activeRecording: recording,
      sourceMode: 'ceremonial-synth',
      currentTime: 0,
      playbackRate: this.computePlaybackRate(this.state.intensity),
      statusMessage: reason,
    });
    this.applyIntensityModulation();
    this.triggerCrowdAccent(true);
    this.startLoops(meta);
  }

  async playNation(
    nationId: string,
    recording: AnthemRecordingResult | null
  ): Promise<boolean> {
    this.ensureMutualExclusionListeners();
    anthemAudio.stop();
    stadiumSongPlayer.stop();

    const token = ++this.sessionToken;
    const meta = getNationAnthemMeta(nationId);

    this.clearTimers();
    this.teardownAudioElement();
    this.synthPausedOffsetSec = 0;
    this.pulseStepIndex = 0;

    const ctx = this.ensureAudioContext();

    if (!recording || !recording.audioUrl || !recording.playableInBrowser || typeof Audio === 'undefined') {
      const reason =
        recording && !recording.playableInBrowser
          ? `Ceremonial synth active (${recording.mime || 'audio'} codec unsupported in this browser) · 60s pulse`
          : 'Ceremonial stadium synthesis active · 60s intensity-synced pulse';
      this.startCeremonialSynthFallback(nationId, recording, reason);
      return true;
    }

    this.emit({
      isPlaying: true,
      isLoading: true,
      activeNationId: nationId,
      activeRecording: recording,
      sourceMode: 'authentic-recording',
      currentTime: 0,
      playbackRate: this.computePlaybackRate(this.state.intensity),
      statusMessage: `Streaming "${recording.displayTitle}" (60s cap · ${this.state.intensityTier})`,
    });

    const tryStartAudio = async (useCors: boolean): Promise<boolean> => {
      if (token !== this.sessionToken) return false;
      const el = new Audio();
      if (useCors) {
        el.crossOrigin = 'anonymous';
      }
      el.preload = 'auto';
      el.src = recording.audioUrl;
      this.audioEl = el;

      if (useCors && ctx && this.analyser) {
        try {
          const mediaSrc = ctx.createMediaElementSource(el);
          const filter = ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.value = 12000;
          const gain = ctx.createGain();
          gain.gain.value = 0.85;
          mediaSrc.connect(filter);
          filter.connect(gain);
          gain.connect(this.analyser);
          this.mediaSource = mediaSrc;
          this.mediaFilter = filter;
          this.mediaGain = gain;
        } catch {
          // Fallback to unrouted HTMLAudioElement volume control
        }
      }

      el.addEventListener('ended', () => {
        if (token !== this.sessionToken) return;
        this.completeAtLimit();
      });

      this.applyIntensityModulation();

      try {
        await el.play();
        if (token !== this.sessionToken) {
          el.pause();
          return false;
        }
        this.emit({
          isPlaying: true,
          isLoading: false,
          sourceMode: 'authentic-recording',
          statusMessage: `Playing Wikimedia recording (${recording.license}) · 60s limit`,
        });
        this.startLoops(meta);
        return true;
      } catch {
        return false;
      }
    };

    const corsWorked = await tryStartAudio(true);
    if (corsWorked) return true;
    if (token !== this.sessionToken) return false;

    this.teardownAudioElement();
    const directWorked = await tryStartAudio(false);
    if (directWorked) return true;
    if (token !== this.sessionToken) return false;

    this.startCeremonialSynthFallback(
      nationId,
      recording,
      'Recording stream blocked or offline — playing 60s ceremonial nation synthesis.'
    );
    return true;
  }

  pause() {
    if (!this.state.isPlaying) return;
    this.clearTimers();
    if (this.state.sourceMode === 'authentic-recording' && this.audioEl) {
      try {
        this.audioEl.pause();
      } catch {
        // ignore
      }
    } else {
      this.synthPausedOffsetSec = this.state.currentTime;
    }
    this.emit({
      isPlaying: false,
      isLoading: false,
      pulseLevels: Array.from({ length: 16 }, () => 0.12),
      statusMessage: 'Paused — tap Play to resume within 60s window.',
    });
  }

  async resume(): Promise<boolean> {
    if (this.state.isPlaying || !this.state.activeNationId) return false;
    this.ensureMutualExclusionListeners();
    anthemAudio.stop();
    stadiumSongPlayer.stop();
    this.ensureAudioContext();

    const meta = getNationAnthemMeta(this.state.activeNationId);
    if (this.state.sourceMode === 'authentic-recording' && this.audioEl) {
      try {
        await this.audioEl.play();
        this.emit({
          isPlaying: true,
          statusMessage: `Playing ${this.state.activeRecording?.displayTitle ?? 'Anthem'} · 60s limit`,
        });
        this.startLoops(meta);
        return true;
      } catch {
        return false;
      }
    }

    this.synthPausedOffsetSec = this.state.currentTime;
    this.synthTimeStartMs = performance.now();
    this.emit({
      isPlaying: true,
      statusMessage: 'Resumed 60s ceremonial stadium pulse.',
    });
    this.startLoops(meta);
    return true;
  }

  stop() {
    this.sessionToken += 1;
    this.clearTimers();
    this.teardownAudioElement();
    this.synthPausedOffsetSec = 0;
    this.emit({
      isPlaying: false,
      isLoading: false,
      currentTime: 0,
      pulseLevels: Array.from({ length: 16 }, () => 0.12),
      statusMessage: 'Stopped. Tap Play on any nation for a 60s anthem pulse.',
    });
  }

  seek(seconds: number) {
    const clamped = Math.max(0, Math.min(MAX_ANTHEM_PULSE_SECONDS - 0.5, seconds));
    if (this.state.sourceMode === 'authentic-recording' && this.audioEl) {
      try {
        const dur = Number.isFinite(this.audioEl.duration) && this.audioEl.duration > 0
          ? Math.min(MAX_ANTHEM_PULSE_SECONDS - 0.5, this.audioEl.duration - 0.3)
          : MAX_ANTHEM_PULSE_SECONDS - 0.5;
        this.audioEl.currentTime = Math.min(clamped, Math.max(0, dur));
      } catch {
        // ignore seek error if metadata not ready
      }
    } else {
      this.synthPausedOffsetSec = clamped;
      this.synthTimeStartMs = performance.now();
    }
    this.emit({ currentTime: clamped });
  }
}

export const anthemPulseEngine = new AnthemPulseController();

export function formatPulseClock(sec: number): string {
  const s = Math.max(0, Math.min(MAX_ANTHEM_PULSE_SECONDS, Math.floor(sec)));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem < 10 ? '0' : ''}${rem}`;
}
