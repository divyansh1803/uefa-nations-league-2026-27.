// Web Audio Lookahead Sequencer for 1–2 Minute Nation-Specific & Tournament Stadium Songs.
// Generates multi-section stadium arrangements (78s–96s) with Play, Pause, Stop, Seek, and zero asset dependencies.

import { getNationSoundscape, NationSoundscape } from '../data/nationSoundscapes';
import { SoundEdition } from './matchdaySfx';

export type StadiumSongId = 'nation-anthem' | 'fifa26-walkout' | 'unl-ceremonial' | 'trophy-groove';

export interface StadiumSongPreset {
  id: StadiumSongId;
  title: string;
  subtitle: string;
  durationSeconds: number; // Strictly 1–2 minutes (78–96s)
  bpm: number;
  editionBadge: string;
}

export const STADIUM_SONG_PRESETS: StadiumSongPreset[] = [
  {
    id: 'nation-anthem',
    title: 'Nation Terrace Anthem',
    subtitle: 'Full multi-verse supporter song with signature instruments & crowd chorus',
    durationSeconds: 92,
    bpm: 122,
    editionBadge: 'NATION MIX',
  },
  {
    id: 'fifa26-walkout',
    title: 'FIFA 26 Walkout & Goal Mix',
    subtitle: '85k-seat bowl sub-drops, Sirius-style pulse & nation goal chorus',
    durationSeconds: 84,
    bpm: 126,
    editionBadge: 'FIFA 26',
  },
  {
    id: 'unl-ceremonial',
    title: 'UEFA Nations Ceremonial Suite',
    subtitle: 'Grand matchday choir, brass fanfare & stadium percussion crescendo',
    durationSeconds: 96,
    bpm: 114,
    editionBadge: 'UNL 26–27',
  },
  {
    id: 'trophy-groove',
    title: 'Trophy Celebration Groove',
    subtitle: 'Clap-along percussion cadence, brass stabs & victory singalong',
    durationSeconds: 78,
    bpm: 124,
    editionBadge: 'FINALS',
  },
];

export type SongSectionLabel =
  | 'Stadium Intro'
  | 'Walkout Pulse'
  | 'Terrace Verse'
  | 'Crescendo Build'
  | 'Chorus & Goal Drop'
  | 'Trophy Singalong';

export interface StadiumSongState {
  isPlaying: boolean;
  songId: StadiumSongId;
  teamId: string;
  currentTime: number;
  duration: number;
  sectionLabel: SongSectionLabel;
}

type Listener = (state: StadiumSongState) => void;

function semitoneToHz(rootHz: number, semitones: number): number {
  return rootHz * Math.pow(2, semitones / 12);
}

export function getSongSectionLabel(progressRatio: number): SongSectionLabel {
  if (progressRatio < 0.14) return 'Stadium Intro';
  if (progressRatio < 0.3) return 'Walkout Pulse';
  if (progressRatio < 0.52) return 'Terrace Verse';
  if (progressRatio < 0.64) return 'Crescendo Build';
  if (progressRatio < 0.86) return 'Chorus & Goal Drop';
  return 'Trophy Singalong';
}

class StadiumSongSequencer {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private isPlaying = false;
  private songId: StadiumSongId = 'fifa26-walkout';
  private teamId = 'esp';
  private currentTimeSec = 0;
  private nextStepTimeCtx = 0;
  private stepIndex = 0;
  private schedulerTimer: number | null = null;
  private uiTimer: number | null = null;
  private lastTickPerfMs = 0;
  private listeners = new Set<Listener>();

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    fn(this.getState());
    return () => {
      this.listeners.delete(fn);
    };
  }

  getState(): StadiumSongState {
    const preset = this.getActivePreset();
    const ratio = preset.durationSeconds > 0 ? this.currentTimeSec / preset.durationSeconds : 0;
    return {
      isPlaying: this.isPlaying,
      songId: this.songId,
      teamId: this.teamId,
      currentTime: this.currentTimeSec,
      duration: preset.durationSeconds,
      sectionLabel: getSongSectionLabel(ratio),
    };
  }

  private emit(): void {
    const snap = this.getState();
    this.listeners.forEach((fn) => fn(snap));
  }

  private getActivePreset(): StadiumSongPreset {
    return STADIUM_SONG_PRESETS.find((p) => p.id === this.songId) ?? STADIUM_SONG_PRESETS[0];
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
      comp.release.value = 0.18;

      const master = ctx.createGain();
      master.gain.value = 0.78;

      const wetGain = ctx.createGain();
      wetGain.gain.value = 0.3;

      const conv = ctx.createConvolver();
      const rate = ctx.sampleRate || 44100;
      const len = Math.floor(rate * 1.75);
      const imp = ctx.createBuffer(2, len, rate);
      for (let ch = 0; ch < 2; ch += 1) {
        const d = imp.getChannelData(ch);
        let lp = 0;
        for (let i = 0; i < len; i += 1) {
          const w = Math.random() * 2 - 1;
          lp = lp * 0.68 + w * 0.32;
          d[i] = lp * Math.pow(1 - i / len, 2.35);
        }
      }
      conv.buffer = imp;
      conv.connect(wetGain);
      wetGain.connect(comp);
      master.connect(comp);
      comp.connect(ctx.destination);

      // Reusable 0.5s pink noise buffer for drums/crowd textures
      const nLen = Math.floor(rate * 0.5);
      const nBuf = ctx.createBuffer(1, nLen, rate);
      const nData = nBuf.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      for (let i = 0; i < nLen; i += 1) {
        const w = Math.random() * 2 - 1;
        b0 = 0.992 * b0 + w * 0.05;
        b1 = 0.95 * b1 + w * 0.08;
        nData[i] = (b0 + b1 + w * 0.35) * 0.6;
      }

      this.ctx = ctx;
      this.masterGain = master;
      this.reverbNode = conv;
      this.noiseBuffer = nBuf;
    }
    return this.ctx;
  }

  play(songId?: StadiumSongId, teamId?: string, edition?: SoundEdition): void {
    const switchingTrack = (songId && songId !== this.songId) || (teamId && teamId !== this.teamId);
    if (songId) this.songId = songId;
    if (teamId) this.teamId = teamId;
    if (!songId && edition === 'unl' && this.songId === 'fifa26-walkout') {
      this.songId = 'unl-ceremonial';
    }

    if (switchingTrack) {
      this.currentTimeSec = 0;
      this.stepIndex = 0;
    }

    const ctx = this.ensureAudioGraph();
    if (!ctx) return;

    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(0.78, ctx.currentTime, 0.04);
    }

    const startScheduler = () => {
      this.clearTimers();
      this.isPlaying = true;
      this.lastTickPerfMs = performance.now();
      this.nextStepTimeCtx = ctx.currentTime + 0.05;

      const preset = this.getActivePreset();
      const stepDur = 60 / preset.bpm / 2; // eighth-note grid
      this.stepIndex = Math.floor(this.currentTimeSec / stepDur);

      this.schedulerTimer = window.setInterval(() => this.scheduleAhead(), 90);
      this.uiTimer = window.setInterval(() => this.tickProgress(), 200);
      this.emit();
    };

    if (ctx.state === 'suspended') {
      ctx.resume().then(startScheduler).catch(() => {});
    } else {
      startScheduler();
    }
  }

  pause(): void {
    if (!this.isPlaying) return;
    this.isPlaying = false;
    this.clearTimers();
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.04);
    }
    this.emit();
  }

  stop(): void {
    this.isPlaying = false;
    this.currentTimeSec = 0;
    this.stepIndex = 0;
    this.clearTimers();
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.03);
    }
    this.emit();
  }

  seek(seconds: number): void {
    const preset = this.getActivePreset();
    const clamped = Math.max(0, Math.min(preset.durationSeconds - 0.5, seconds));
    this.currentTimeSec = clamped;
    const stepDur = 60 / preset.bpm / 2;
    this.stepIndex = Math.floor(clamped / stepDur);
    if (this.ctx) {
      this.nextStepTimeCtx = this.ctx.currentTime + 0.05;
    }
    this.emit();
  }

  setNation(teamId: string): void {
    const changed = teamId !== this.teamId;
    this.teamId = teamId;
    if (changed) {
      this.emit();
    }
  }

  setTrack(songId: StadiumSongId): void {
    const wasPlaying = this.isPlaying;
    this.songId = songId;
    this.currentTimeSec = 0;
    this.stepIndex = 0;
    if (wasPlaying) {
      this.play(songId, this.teamId);
    } else {
      this.emit();
    }
  }

  private clearTimers(): void {
    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    if (this.uiTimer !== null) {
      window.clearInterval(this.uiTimer);
      this.uiTimer = null;
    }
  }

  private tickProgress(): void {
    if (!this.isPlaying) return;
    const nowPerf = performance.now();
    const dt = Math.max(0, (nowPerf - this.lastTickPerfMs) / 1000);
    this.lastTickPerfMs = nowPerf;
    const preset = this.getActivePreset();
    this.currentTimeSec = Math.min(preset.durationSeconds, this.currentTimeSec + dt);
    if (this.currentTimeSec >= preset.durationSeconds) {
      this.stop();
      return;
    }
    this.emit();
  }

  private scheduleAhead(): void {
    if (!this.isPlaying || !this.ctx) return;
    const preset = this.getActivePreset();
    const stepDur = 60 / preset.bpm / 2; // 8th note
    const horizon = this.ctx.currentTime + 0.28;
    const nation = getNationSoundscape(this.teamId);

    while (this.nextStepTimeCtx < horizon) {
      const songPosSec = this.stepIndex * stepDur;
      if (songPosSec >= preset.durationSeconds) {
        break;
      }
      this.renderStep(
        this.ctx,
        this.nextStepTimeCtx,
        this.stepIndex,
        stepDur,
        songPosSec / preset.durationSeconds,
        nation,
        preset
      );
      this.nextStepTimeCtx += stepDur;
      this.stepIndex += 1;
    }
  }

  private renderStep(
    ctx: AudioContext,
    time: number,
    step: number,
    stepDur: number,
    progress: number,
    nation: NationSoundscape,
    preset: StadiumSongPreset
  ): void {
    const dry = this.masterGain;
    const wet = this.reverbNode;
    if (!dry) return;

    const bar = Math.floor(step / 8);
    const beatInBar = step % 8; // 0..7 eighth notes per bar
    const section = getSongSectionLabel(progress);
    const root = nation.rootHz;

    // Chord progression in semitones tailored to the nation's modal character
    const isMinorModal =
      nation.hornRecipe === 'balkan-zurna-horn' ||
      nation.hornRecipe === 'foghorn-nordic' ||
      nation.cheerMelody.some((m) => m.semitone === 1 || m.semitone === 3);

    const progression = isMinorModal ? [0, -2, -4, -5] : [0, 7, 9, 5];
    const chordRootShift = progression[bar % progression.length];
    const chordThird = isMinorModal ? 3 : 4;

    const connectVoice = (node: AudioNode, wetSend = 0.45) => {
      node.connect(dry);
      if (wet && wetSend > 0) {
        const g = ctx.createGain();
        g.gain.value = wetSend;
        node.connect(g);
        g.connect(wet);
      }
    };

    const playTone = (
      freq: number,
      dur: number,
      oscType: OscillatorType,
      gainPeak: number,
      cutoffHz = 2200,
      wetSend = 0.42,
      endFreq?: number
    ) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = oscType;
      osc.frequency.setValueAtTime(Math.max(28, freq), time);
      if (endFreq !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(28, endFreq), time + dur);
      }
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(cutoffHz, time);

      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(gainPeak, time + Math.min(0.025, dur * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, time + dur);

      osc.connect(filter);
      filter.connect(g);
      connectVoice(g, wetSend);
      osc.start(time);
      osc.stop(time + dur + 0.03);
    };

    const playNoiseHit = (
      dur: number,
      freq: number,
      type: BiquadFilterType,
      q: number,
      gainPeak: number,
      wetSend = 0.4
    ) => {
      if (!this.noiseBuffer) return;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const flt = ctx.createBiquadFilter();
      flt.type = type;
      flt.frequency.setValueAtTime(freq, time);
      flt.Q.value = q;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(gainPeak, time + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, time + dur);

      src.connect(flt);
      flt.connect(g);
      connectVoice(g, wetSend);
      src.start(time);
      src.stop(time + dur + 0.02);
    };

    // 1. Stadium Crowd Bed (every 2 bars to sustain lush stadium ambience)
    if (beatInBar === 0 && bar % 2 === 0) {
      const crowdLevel =
        section === 'Chorus & Goal Drop' || section === 'Trophy Singalong' ? 0.14 : 0.085;
      playNoiseHit(stepDur * 15.5, 680 * (nation.crowdPitchBias ?? 1), 'bandpass', 0.9, crowdLevel, 0.55);
    }

    // 2. Bagpipe or Warm Pad Drone on downbeats
    if (beatInBar === 0) {
      if (nation.hasBagpipeDrone && section !== 'Stadium Intro') {
        playTone(root * 0.5, stepDur * 7.6, 'sawtooth', 0.038, 1100, 0.55);
      } else if (section !== 'Stadium Intro') {
        playTone(semitoneToHz(root * 0.5, chordRootShift), stepDur * 7.4, 'triangle', 0.055, 850, 0.5);
        playTone(semitoneToHz(root * 0.5, chordRootShift + 7), stepDur * 7.4, 'triangle', 0.04, 950, 0.5);
      }
    }

    // 3. Kick / Bass Drum & Snare / Terrace Clap Grooves
    const isDrop = section === 'Chorus & Goal Drop' || section === 'Trophy Singalong';
    const isBuild = section === 'Crescendo Build';
    const isVerse = section === 'Terrace Verse' || section === 'Walkout Pulse';

    if (section === 'Stadium Intro') {
      if (beatInBar === 0 || beatInBar === 4) {
        playTone(112, 0.22, 'sine', 0.22, 420, 0.35, 42);
      }
    } else if (isBuild) {
      // Accelerating stadium snare build
      playNoiseHit(0.09, 1750, 'bandpass', 1.3, 0.12 + (beatInBar / 8) * 0.08, 0.45);
      if (beatInBar % 2 === 0) {
        playTone(118, 0.18, 'sine', 0.24, 480, 0.3, 44);
      }
    } else if (isVerse || isDrop) {
      if (beatInBar === 0 || beatInBar === 4) {
        playTone(124, 0.24, 'sine', isDrop ? 0.3 : 0.24, 460, 0.35, 42);
      }
      if (beatInBar === 2 || beatInBar === 6) {
        playNoiseHit(0.085, 1650, 'bandpass', 1.35, isDrop ? 0.19 : 0.13, 0.5);
      }
      // Nation syncopated clap ghost hits in Chorus/Groove
      if ((isDrop || preset.id === 'trophy-groove') && (beatInBar === 3 || beatInBar === 7)) {
        playNoiseHit(0.06, 1950, 'bandpass', 1.5, 0.1, 0.45);
      }
    }

    // 4. Driving Bassline Pulse (Walkout / Verse / Chorus)
    if (section === 'Walkout Pulse' || isVerse || isDrop) {
      const bassHz = semitoneToHz(root * 0.25, chordRootShift);
      const bassGain = isDrop ? 0.16 : 0.11;
      if (preset.id === 'fifa26-walkout' || isDrop) {
        // 8th-note driving tournament bass pulse
        playTone(bassHz, stepDur * 0.88, 'sawtooth', bassGain, 540, 0.18);
      } else if (beatInBar % 2 === 0) {
        playTone(bassHz, stepDur * 1.4, 'triangle', bassGain, 480, 0.2);
      }
    }

    // 5. FIFA 26 Sirius-style Walkout Arpeggio / Nation Scale Riff
    if (section === 'Walkout Pulse' || section === 'Terrace Verse' || isDrop) {
      const arpPattern =
        preset.id === 'fifa26-walkout'
          ? [0, 7, 12, 7, chordThird, 7, 12, 7]
          : [0, chordThird, 7, 12, 7, chordThird, 7, 0];
      const arpSemi = chordRootShift + arpPattern[beatInBar];
      const arpGain = section === 'Walkout Pulse' ? 0.085 : isDrop ? 0.065 : 0.055;
      playTone(
        semitoneToHz(root, arpSemi),
        stepDur * 0.85,
        preset.id === 'unl-ceremonial' ? 'triangle' : 'sawtooth',
        arpGain,
        2400,
        0.52
      );
    }

    // 6. Lead Stadium Brass / Choir Playing the Nation's Chant Melody!
    if (isVerse || isDrop) {
      const melody = nation.cheerMelody;
      const motifNote = melody[beatInBar % melody.length];
      // Play expressive rhythmic phrase on alternating beats & strong chorus hits
      const shouldSing = isDrop
        ? beatInBar === 0 || beatInBar === 2 || beatInBar === 3 || beatInBar === 4 || beatInBar === 6
        : beatInBar === 0 || beatInBar === 3 || beatInBar === 4;

      if (shouldSing && motifNote) {
        const leadHz = semitoneToHz(root, chordRootShift + motifNote.semitone);
        const leadDur = beatInBar === 6 ? stepDur * 1.9 : stepDur * 1.35;
        const leadGain = isDrop ? 0.11 : 0.075;
        // Detuned stadium brass/choir pair
        playTone(leadHz, leadDur, 'sawtooth', leadGain, isDrop ? 2300 : 1550, 0.65);
        playTone(leadHz * 1.005, leadDur, 'triangle', leadGain * 0.85, 1900, 0.65);
        if (isDrop && beatInBar === 0 && bar % 2 === 0) {
          // Octave stadium brass fanfare boost on Chorus bar downbeats
          playTone(leadHz * 2, stepDur * 2.2, 'sawtooth', 0.055, 2600, 0.7);
        }
      }
    }
  }
}

export const stadiumSongPlayer = new StadiumSongSequencer();
