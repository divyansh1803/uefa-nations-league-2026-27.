// Real uploaded UEFA Nations League ceremonial anthem audio player.
// Streams /assets/aistudio/WhatsApp_Audio_2026-11-19_at_4.06.33_PM_16688ef2.mpeg via HTMLAudioElement
// while preserving the existing state subscription API for immediate Play & STOP header controls.

export interface AnthemPlaybackState {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  movementLabel: string;
}

const ANTHEM_AUDIO_URL = '/assets/aistudio/WhatsApp_Audio_2026-11-19_at_4.06.33_PM_16688ef2.mpeg';
const FALLBACK_DURATION_SEC = 148;

function getMovementLabel(sec: number, duration: number): string {
  const safeDur = duration > 0 ? duration : FALLBACK_DURATION_SEC;
  const pct = sec / safeDur;
  if (pct < 0.12) return 'Prelude · Strings & Piano';
  if (pct < 0.34) return 'Verse I · Omnes Gentes';
  if (pct < 0.5) return 'Chorus · Iunctae Gentes';
  if (pct < 0.58) return 'Fanfare · Nostra Terra';
  if (pct < 0.92) return 'Grand Reprise · Dies Lucis';
  return 'Finale Cadence';
}

class AnthemAudioController {
  private audio: HTMLAudioElement | null = null;
  private listeners = new Set<(state: AnthemPlaybackState) => void>();
  private state: AnthemPlaybackState = {
    isPlaying: false,
    currentTime: 0,
    duration: FALLBACK_DURATION_SEC,
    movementLabel: 'Ready',
  };

  subscribe(listener: (state: AnthemPlaybackState) => void): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  getState(): AnthemPlaybackState {
    return this.state;
  }

  private emit(partial: Partial<AnthemPlaybackState>) {
    this.state = { ...this.state, ...partial };
    this.listeners.forEach((fn) => fn(this.state));
  }

  private ensureAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (this.audio) return this.audio;

    const el = new Audio(ANTHEM_AUDIO_URL);
    el.preload = 'metadata';

    el.addEventListener('loadedmetadata', () => {
      if (Number.isFinite(el.duration) && el.duration > 0) {
        this.emit({ duration: el.duration });
      }
    });

    el.addEventListener('timeupdate', () => {
      const dur = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : this.state.duration;
      this.emit({
        isPlaying: !el.paused && !el.ended,
        currentTime: el.currentTime,
        duration: dur,
        movementLabel: el.paused ? 'Ready' : getMovementLabel(el.currentTime, dur),
      });
    });

    el.addEventListener('ended', () => {
      el.currentTime = 0;
      this.emit({
        isPlaying: false,
        currentTime: 0,
        movementLabel: 'Ready',
      });
    });

    el.addEventListener('error', () => {
      this.emit({
        isPlaying: false,
        currentTime: 0,
        movementLabel: 'Audio Ready',
      });
    });

    this.audio = el;
    return el;
  }

  play(): boolean {
    const el = this.ensureAudio();
    if (!el) return false;

    try {
      el.pause();
      el.currentTime = 0;
      el.volume = 0.85;
      const playPromise = el.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // Handled cleanly if browser autoplay policy rejects outside direct click
          this.emit({
            isPlaying: false,
            currentTime: 0,
            movementLabel: 'Ready',
          });
        });
      }

      const dur = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : this.state.duration;
      this.emit({
        isPlaying: true,
        currentTime: 0,
        duration: dur,
        movementLabel: getMovementLabel(0, dur),
      });
      return true;
    } catch {
      return false;
    }
  }

  stop() {
    if (this.audio) {
      try {
        this.audio.pause();
        this.audio.currentTime = 0;
      } catch {
        // ignore audio reset issues
      }
    }
    this.emit({
      isPlaying: false,
      currentTime: 0,
      movementLabel: 'Ready',
    });
  }
}

export const anthemAudio = new AnthemAudioController();

export function formatAnthemTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem < 10 ? '0' : ''}${rem}`;
}
