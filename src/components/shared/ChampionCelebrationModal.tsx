import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeftRight, AudioLines, Crown, Flame, Music, Pause, Play, Sparkles, Volume2, VolumeX, X } from 'lucide-react';
import { KnockoutTie, NationalTeam } from '../../types/competition';
import { TEAM_BY_ID } from '../../data/nationalTeams';
import { getAccessibleTextOn, getNationalTeamColors } from '../../data/nationalTeamColors';
import { NationalFlag } from './NationalFlag';
import { NationCrest } from './NationCrest';
import { MosaicRibbonBar, NationsLeagueLogo } from './NationsBrand';
import { buildPenaltyShootoutData } from './BroadcastGraphics';
import { CELEBRATION_TROPHY_IMAGE } from '../../data/teamPhotos';
import { getNationSoundscape } from '../../data/nationSoundscapes';
import { getNationAnthemMeta } from '../../data/nationAnthems';
import { celebrationFireworkAudio } from '../../services/celebrationFireworkAudio';
import { NationClassyFireworksCanvas } from './NationClassyFireworksCanvas';
import { anthemPulseEngine, AnthemPulseState, formatPulseClock, MAX_ANTHEM_PULSE_SECONDS } from '../../services/anthemPulseEngine';
import { getCachedNationRecording, searchNationAnthemRecording } from '../../services/anthemRecordingSearchService';
import { stadiumSongPlayer, StadiumSongState } from '../../services/stadiumSongPlayer';
import { matchdaySfx } from '../../services/matchdaySfx';

export type CelebratedNationId = 'esp' | 'fra' | 'por';

interface CelebrationNationProfile {
  id: CelebratedNationId;
  imageSrc: string;
  imageAlt: string;
  posterSrc: string;
  posterAlt: string;
  anthemSrc: string;
  anthemLabel: string;
  imageFocusClass: string;
  chant: string;
  nickname: string;
  subtitle: string;
  palette: string[];
  accentHex: string;
  secondaryHex: string;
  glowRgba: string;
  secondaryGlowRgba: string;
  backdropWash: string;
  modalSurfaceBg: string;
  modalBorderColor: string;
  headerBg: string;
  headerGlow: string;
  panelBg: string;
  resultCardBg: string;
  footerBg: string;
  scrimColor: string;
  titleGradient: string;
  nicknameColor: string;
  winnerTagGradient: string;
  winnerTagText: string;
  winnerTagBorder: string;
  ctaGradient: string;
  hairlineGradient: string;
}

export const CELEBRATION_NATION_PROFILES: Record<
  CelebratedNationId,
  CelebrationNationProfile
> = {
  esp: {
    id: 'esp',
    imageSrc: '/assets/aistudio/Spain_353be538.jpg',
    imageAlt: 'Spain national team lifting the UEFA Nations League trophy with fireworks and confetti',
    posterSrc: '/assets/aistudio/image_01a19bbf.png',
    posterAlt: 'Spain champions trio poster featuring Asensio, Gavi, and Ansu Fati',
    anthemSrc: '/assets/aistudio/SPAIN_WINNER_3c19be3c.mp3',
    anthemLabel: 'Spain Victory Song',
    imageFocusClass: 'object-center',
    chant: '¡CAMPEONES DE EUROPA!',
    nickname: 'La Roja',
    subtitle: 'Spain conquer the UEFA Nations League Finals and hoist the silver trophy aloft.',
    palette: ['#C60B1E', '#FFC400', '#FF3B30', '#FFD700', '#FFFFFF'],
    accentHex: '#FACC15',
    secondaryHex: '#EF4444',
    glowRgba: 'rgba(198, 11, 30, 0.56)',
    secondaryGlowRgba: 'rgba(255, 196, 0, 0.45)',
    backdropWash:
      'radial-gradient(circle at 22% 24%, rgba(198, 11, 30, 0.32), transparent 52%), radial-gradient(circle at 78% 72%, rgba(255, 196, 0, 0.24), transparent 50%), rgba(12, 3, 7, 0.88)',
    modalSurfaceBg: 'linear-gradient(160deg, #24060d 0%, #14040a 52%, #1d080a 100%)',
    modalBorderColor: 'rgba(250, 204, 21, 0.62)',
    headerBg: 'linear-gradient(95deg, #2a060e 0%, #5c0c1c 46%, #3f1808 78%, #21050b 100%)',
    headerGlow:
      'radial-gradient(circle at 14% 50%, rgba(239, 68, 68, 0.42), transparent 36%), radial-gradient(circle at 52% 50%, rgba(250, 204, 21, 0.28), transparent 44%), radial-gradient(circle at 88% 50%, rgba(198, 11, 30, 0.36), transparent 36%)',
    panelBg: 'linear-gradient(180deg, #28070f 0%, #160409 55%, #120507 100%)',
    resultCardBg: 'linear-gradient(135deg, rgba(69, 10, 22, 0.92) 0%, rgba(36, 7, 14, 0.96) 100%)',
    footerBg: 'linear-gradient(90deg, #1b050a 0%, #2a0810 50%, #170408 100%)',
    scrimColor: '#160409',
    titleGradient: 'linear-gradient(95deg, #FEF08A 0%, #FACC15 36%, #FF7849 74%, #FDE047 100%)',
    nicknameColor: '#FDE68A',
    winnerTagGradient: 'linear-gradient(135deg, #FDE047 0%, #F59E0B 55%, #FACC15 100%)',
    winnerTagText: '#1A0508',
    winnerTagBorder: 'rgba(254, 240, 138, 0.75)',
    ctaGradient: 'linear-gradient(135deg, #C60B1E 0%, #E11D48 52%, #D97706 100%)',
    hairlineGradient: 'linear-gradient(90deg, #AA151B 0%, #FACC15 35%, #AA151B 70%, #F59E0B 100%)',
  },
  fra: {
    id: 'fra',
    imageSrc: '/assets/aistudio/France_733b8f67.webp',
    imageAlt: 'France national team celebrating UEFA Nations League victory under golden fireworks',
    posterSrc: '/assets/aistudio/image_c7055284.png',
    posterAlt: 'France champions trio poster featuring Mbappé, Pogba, and Benzema',
    anthemSrc: '/assets/aistudio/France_winner_a4c7e7fe.mp3',
    anthemLabel: 'France Victory Song',
    imageFocusClass: 'object-center',
    chant: "CHAMPIONS D'EUROPE !",
    nickname: 'Les Bleus',
    subtitle: 'France ignite the podium under golden pyrotechnics as UEFA Nations League champions.',
    palette: ['#0055A4', '#FFFFFF', '#EF4135', '#FACC15', '#38BDF8'],
    accentHex: '#38BDF8',
    secondaryHex: '#EF4135',
    glowRgba: 'rgba(0, 85, 164, 0.58)',
    secondaryGlowRgba: 'rgba(239, 65, 53, 0.4)',
    backdropWash:
      'radial-gradient(circle at 20% 25%, rgba(0, 85, 164, 0.38), transparent 52%), radial-gradient(circle at 80% 72%, rgba(239, 65, 53, 0.24), transparent 50%), rgba(3, 8, 24, 0.88)',
    modalSurfaceBg: 'linear-gradient(160deg, #071436 0%, #050b20 55%, #0c1433 100%)',
    modalBorderColor: 'rgba(56, 189, 248, 0.58)',
    headerBg: 'linear-gradient(95deg, #071436 0%, #0d2a6e 48%, #2a1438 80%, #06102c 100%)',
    headerGlow:
      'radial-gradient(circle at 14% 50%, rgba(0, 85, 164, 0.5), transparent 38%), radial-gradient(circle at 52% 50%, rgba(255, 255, 255, 0.16), transparent 42%), radial-gradient(circle at 88% 50%, rgba(239, 65, 53, 0.4), transparent 36%)',
    panelBg: 'linear-gradient(180deg, #091842 0%, #060f2b 58%, #04091b 100%)',
    resultCardBg: 'linear-gradient(135deg, rgba(13, 35, 89, 0.92) 0%, rgba(7, 17, 46, 0.96) 100%)',
    footerBg: 'linear-gradient(90deg, #050d26 0%, #0a1a47 50%, #050b21 100%)',
    scrimColor: '#050b20',
    titleGradient: 'linear-gradient(95deg, #FFFFFF 0%, #93C5FD 35%, #38BDF8 68%, #FDE047 100%)',
    nicknameColor: '#BAE6FD',
    winnerTagGradient: 'linear-gradient(135deg, #0055A4 0%, #2563EB 52%, #EF4135 100%)',
    winnerTagText: '#FFFFFF',
    winnerTagBorder: 'rgba(147, 197, 253, 0.72)',
    ctaGradient: 'linear-gradient(135deg, #0055A4 0%, #2563EB 58%, #EF4135 100%)',
    hairlineGradient: 'linear-gradient(90deg, #0055A4 0%, #FFFFFF 36%, #EF4135 72%, #38BDF8 100%)',
  },
  por: {
    id: 'por',
    imageSrc: '/assets/aistudio/Portugal_cfd27178.jpg',
    imageAlt: 'Portugal national team lifting the UEFA Nations League trophy amid golden confetti',
    posterSrc: '/assets/aistudio/image_d442231e.png',
    posterAlt: 'Portugal champions trio poster featuring Cristiano Ronaldo, Bruno Fernandes, and Vitinha',
    anthemSrc: '/assets/aistudio/pORTUGAL_SONG_ebff8e45.mp3',
    anthemLabel: 'Portugal Victory Song',
    imageFocusClass: 'object-center',
    chant: 'CAMPEÕES DA EUROPA!',
    nickname: 'A Seleção das Quinas',
    subtitle: 'Portugal triumph on the grandest stage and celebrate with the Nations League crown.',
    palette: ['#D21034', '#006600', '#F5B800', '#22C55E', '#FFFFFF'],
    accentHex: '#22C55E',
    secondaryHex: '#D21034',
    glowRgba: 'rgba(0, 102, 0, 0.54)',
    secondaryGlowRgba: 'rgba(210, 16, 52, 0.44)',
    backdropWash:
      'radial-gradient(circle at 20% 24%, rgba(0, 130, 60, 0.32), transparent 52%), radial-gradient(circle at 80% 72%, rgba(210, 16, 52, 0.3), transparent 50%), rgba(4, 15, 11, 0.88)',
    modalSurfaceBg: 'linear-gradient(160deg, #061c14 0%, #0a1014 52%, #1d070e 100%)',
    modalBorderColor: 'rgba(52, 211, 153, 0.58)',
    headerBg: 'linear-gradient(95deg, #052216 0%, #093b25 42%, #4a0a1a 78%, #1e060e 100%)',
    headerGlow:
      'radial-gradient(circle at 14% 50%, rgba(16, 185, 129, 0.44), transparent 38%), radial-gradient(circle at 52% 50%, rgba(245, 184, 0, 0.24), transparent 44%), radial-gradient(circle at 88% 50%, rgba(210, 16, 52, 0.44), transparent 36%)',
    panelBg: 'linear-gradient(180deg, #082319 0%, #091314 56%, #16060b 100%)',
    resultCardBg: 'linear-gradient(135deg, rgba(6, 48, 32, 0.92) 0%, rgba(42, 7, 17, 0.92) 100%)',
    footerBg: 'linear-gradient(90deg, #051811 0%, #141216 50%, #1a060c 100%)',
    scrimColor: '#071410',
    titleGradient: 'linear-gradient(95deg, #FDE047 0%, #F5B800 34%, #4ADE80 70%, #FB7185 100%)',
    nicknameColor: '#A7F3D0',
    winnerTagGradient: 'linear-gradient(135deg, #059669 0%, #D21034 64%, #F59E0B 100%)',
    winnerTagText: '#FFFFFF',
    winnerTagBorder: 'rgba(110, 231, 183, 0.72)',
    ctaGradient: 'linear-gradient(135deg, #006600 0%, #059669 45%, #D21034 100%)',
    hairlineGradient: 'linear-gradient(90deg, #006600 0%, #22C55E 32%, #F5B800 58%, #D21034 100%)',
  },
};

export function isCelebratedChampionId(id?: string | null): id is CelebratedNationId {
  return id === 'esp' || id === 'fra' || id === 'por';
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  decay: number;
  gravity: number;
  drag: number;
  kind: 'confetti' | 'spark' | 'star';
  rotation: number;
  vRot: number;
  tiltPhase: number;
  tiltSpeed: number;
}

interface Rocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  color: string;
}

interface ChampionCelebrationModalProps {
  isOpen: boolean;
  championId: string | null;
  celebrationNonce: number;
  finalTie: KnockoutTie | null;
  semiFinals: KnockoutTie[];
  quarterFinals: KnockoutTie[];
  onClose: () => void;
  onSimulateAgain: () => void;
}

function formatTieSummary(tie: KnockoutTie | null | undefined, championId: string): string | null {
  if (!tie || !tie.homeTeamId || !tie.awayTeamId || tie.winnerId !== championId) return null;
  const home = TEAM_BY_ID.get(tie.homeTeamId);
  const away = TEAM_BY_ID.get(tie.awayTeamId);
  if (!home || !away) return null;

  const isTwoLeg = tie.leg2HomeGoals !== null && tie.leg2AwayGoals !== null;
  const homeGoals = isTwoLeg
    ? (tie.leg1HomeGoals ?? 0) + (tie.leg2AwayGoals ?? 0)
    : tie.leg1HomeGoals ?? 0;
  const awayGoals = isTwoLeg
    ? (tie.leg1AwayGoals ?? 0) + (tie.leg2HomeGoals ?? 0)
    : tie.leg1AwayGoals ?? 0;

  const champIsHome = tie.homeTeamId === championId;
  const opp = champIsHome ? away : home;
  const cGoals = champIsHome ? homeGoals : awayGoals;
  const oGoals = champIsHome ? awayGoals : homeGoals;

  if (tie.decidedBy === 'penalties') {
    const pens = buildPenaltyShootoutData(tie.id, tie.homeTeamId, tie.awayTeamId, championId, TEAM_BY_ID.get(championId)?.name ?? '');
    const cPen = champIsHome ? pens.teamAScore : pens.teamBScore;
    const oPen = champIsHome ? pens.teamBScore : pens.teamAScore;
    return `${cGoals}–${oGoals} vs ${opp.code} (${cPen}–${oPen} pens)`;
  }
  if (tie.decidedBy === 'extra_time') {
    return `${cGoals}–${oGoals} vs ${opp.code} (AET)`;
  }
  return `${cGoals}–${oGoals} vs ${opp.code}`;
}

export const ChampionCelebrationModal: React.FC<ChampionCelebrationModalProps> = ({
  isOpen,
  championId,
  celebrationNonce,
  finalTie,
  semiFinals,
  quarterFinals,
  onClose,
  onSimulateAgain,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const burstFnRef = useRef<(() => void) | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const [posterFailed, setPosterFailed] = useState(false);
  const [spotlightMode, setSpotlightMode] = useState<'trophy' | 'poster'>('trophy');
  const [introPhase, setIntroPhase] = useState<'rising' | 'celebrating'>('rising');
  const [isMuted, setIsMuted] = useState(false);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [standardSalvoNonce, setStandardSalvoNonce] = useState(0);
  const [standardSoundMuted, setStandardSoundMuted] = useState(false);
  const [standardSongMode, setStandardSongMode] = useState<'anthem' | 'terrace'>('anthem');
  const [pulseState, setPulseState] = useState<AnthemPulseState>(() => anthemPulseEngine.getState());
  const [terraceSongState, setTerraceSongState] = useState<StadiumSongState>(() => stadiumSongPlayer.getState());
  const standardAudioOwnedRef = useRef(false);

  const isGrandCelebration = isCelebratedChampionId(championId);
  const profile = isGrandCelebration ? CELEBRATION_NATION_PROFILES[championId] : null;
  const team: NationalTeam | undefined = championId ? TEAM_BY_ID.get(championId) : undefined;
  const teamColors = championId ? getNationalTeamColors(championId) : null;
  const standardSoundscape =
    championId && !isGrandCelebration ? getNationSoundscape(championId) : null;
  const standardAnthemMeta =
    championId && !isGrandCelebration ? getNationAnthemMeta(championId) : null;

  useEffect(() => {
    const unsubPulse = anthemPulseEngine.subscribe(setPulseState);
    const unsubSong = stadiumSongPlayer.subscribe(setTerraceSongState);
    return () => {
      unsubPulse();
      unsubSong();
    };
  }, []);

  const stopStandardNationAudio = useCallback(() => {
    celebrationFireworkAudio.stop();
    if (standardAudioOwnedRef.current) {
      anthemPulseEngine.stop();
      stadiumSongPlayer.stop();
      standardAudioOwnedRef.current = false;
    }
  }, []);

  const stopCeremonyAudio = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
      audio.src = '';
      audioRef.current = null;
    }
    setIsAudioPlaying(false);
  }, []);

  const handleCloseCeremony = useCallback(() => {
    stopCeremonyAudio();
    stopStandardNationAudio();
    onClose();
  }, [stopCeremonyAudio, stopStandardNationAudio, onClose]);

  const startStandardSongTrack = useCallback(
    async (nationId: string, mode: 'anthem' | 'terrace') => {
      standardAudioOwnedRef.current = true;
      if (mode === 'terrace') {
        anthemPulseEngine.stop();
        stadiumSongPlayer.play('nation-anthem', nationId, 'fifa26');
        return;
      }
      stadiumSongPlayer.stop();
      anthemPulseEngine.setIntensity(96);
      let lookup = getCachedNationRecording(nationId);
      if (!lookup || lookup.status === 'idle') {
        const t = TEAM_BY_ID.get(nationId);
        lookup = await searchNationAnthemRecording(nationId, { countryName: t?.name });
      }
      if (!standardAudioOwnedRef.current) return;
      await anthemPulseEngine.playNation(nationId, lookup?.selected ?? null);
    },
    []
  );

  useEffect(() => {
    if (!isOpen || !championId || isGrandCelebration) {
      stopStandardNationAudio();
      return;
    }

    let cancelled = false;
    setStandardSoundMuted(false);
    setStandardSongMode('anthem');
    setStandardSalvoNonce((n) => n + 1);
    celebrationFireworkAudio.setMuted(false);
    celebrationFireworkAudio.startPyrotechnicCompanion(championId, true);

    void (async () => {
      if (cancelled) return;
      await startStandardSongTrack(championId, 'anthem');
    })();

    return () => {
      cancelled = true;
      stopStandardNationAudio();
    };
  }, [isOpen, championId, isGrandCelebration, celebrationNonce, startStandardSongTrack, stopStandardNationAudio]);

  const handleSwitchStandardSongMode = useCallback(
    (nextMode: 'anthem' | 'terrace') => {
      if (!championId || isCelebratedChampionId(championId)) return;
      setStandardSongMode(nextMode);
      if (!standardSoundMuted) {
        void startStandardSongTrack(championId, nextMode);
      }
    },
    [championId, standardSoundMuted, startStandardSongTrack]
  );

  const handleToggleStandardSound = useCallback(() => {
    if (!championId || isCelebratedChampionId(championId)) return;
    setStandardSoundMuted((prev) => {
      const nextMuted = !prev;
      celebrationFireworkAudio.setMuted(nextMuted);
      if (nextMuted) {
        anthemPulseEngine.pause();
        stadiumSongPlayer.pause();
      } else {
        void startStandardSongTrack(championId, standardSongMode);
      }
      return nextMuted;
    });
  }, [championId, standardSongMode, startStandardSongTrack]);

  const handleStandardMoreFireworks = useCallback(() => {
    if (!championId || isCelebratedChampionId(championId)) return;
    setStandardSalvoNonce((n) => n + 1);
    if (!standardSoundMuted) {
      celebrationFireworkAudio.triggerGrandSalvo(championId);
    }
  }, [championId, standardSoundMuted]);

  useEffect(() => {
    setImgFailed(false);
    setPosterFailed(false);
    setSpotlightMode('trophy');
    setIsMuted(false);
    if (!isOpen || !isCelebratedChampionId(championId)) {
      setIntroPhase('celebrating');
      return;
    }
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      setIntroPhase('celebrating');
      return;
    }
    setIntroPhase('rising');
    const phaseTimer = window.setTimeout(() => {
      setIntroPhase('celebrating');
    }, 1250);
    return () => window.clearTimeout(phaseTimer);
  }, [isOpen, championId, celebrationNonce]);

  useEffect(() => {
    if (!isOpen || !isGrandCelebration || !profile) {
      stopCeremonyAudio();
      return;
    }

    const audio = new Audio(profile.anthemSrc);
    audio.loop = true;
    audio.volume = 0.8;
    audioRef.current = audio;

    const onPlay = () => setIsAudioPlaying(true);
    const onPause = () => setIsAudioPlaying(false);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);

    audio.play().catch(() => {
      setIsAudioPlaying(false);
    });

    return () => {
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.pause();
      audio.currentTime = 0;
      audio.src = '';
      if (audioRef.current === audio) {
        audioRef.current = null;
      }
      setIsAudioPlaying(false);
    };
  }, [isOpen, isGrandCelebration, profile, celebrationNonce, stopCeremonyAudio]);

  const handleToggleAudio = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isMuted || audio.paused) {
      audio.muted = false;
      setIsMuted(false);
      audio.play().catch(() => {
        setIsAudioPlaying(false);
      });
    } else {
      audio.muted = true;
      setIsMuted(true);
    }
  }, [isMuted]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleCloseCeremony();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, handleCloseCeremony]);

  useEffect(() => {
    if (!isOpen || !profile || introPhase !== 'celebrating') return;
    if (typeof window === 'undefined') return;
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const particles: Particle[] = [];
    const rockets: Rocket[] = [];
    const colors = profile.palette;
    const pickColor = () => colors[Math.floor(Math.random() * colors.length)];

    const spawnConfettiCannon = (originX: number, originY: number, angleDeg: number, count: number) => {
      const baseAngle = (angleDeg * Math.PI) / 180;
      for (let i = 0; i < count; i++) {
        const spread = (Math.random() - 0.5) * 0.9;
        const speed = 9 + Math.random() * 14;
        particles.push({
          x: originX,
          y: originY,
          vx: Math.cos(baseAngle + spread) * speed,
          vy: Math.sin(baseAngle + spread) * speed,
          size: 6 + Math.random() * 7,
          color: pickColor(),
          alpha: 1,
          decay: 0.0045 + Math.random() * 0.004,
          gravity: 0.19,
          drag: 0.985,
          kind: Math.random() < 0.25 ? 'spark' : 'confetti',
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.26,
          tiltPhase: Math.random() * Math.PI * 2,
          tiltSpeed: 0.12 + Math.random() * 0.18,
        });
      }
    };

    const spawnFireworkExplosion = (cx: number, cy: number, radiusScale = 1) => {
      const baseColor = pickColor();
      const altColor = pickColor();
      const count = 64;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.18;
        const speed = (2.8 + Math.random() * 6.5) * radiusScale;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 2.5 + Math.random() * 3.5,
          color: i % 3 === 0 ? '#FFD700' : i % 2 === 0 ? baseColor : altColor,
          alpha: 1,
          decay: 0.013 + Math.random() * 0.01,
          gravity: 0.075,
          drag: 0.96,
          kind: i % 5 === 0 ? 'star' : 'spark',
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.2,
          tiltPhase: 0,
          tiltSpeed: 0.1,
        });
      }
    };

    const launchGrandSalvo = () => {
      spawnConfettiCannon(width * 0.06, height * 0.94, -62, 65);
      spawnConfettiCannon(width * 0.94, height * 0.94, -118, 65);
      spawnConfettiCannon(width * 0.5, height * 0.98, -90, 45);
      spawnFireworkExplosion(width * 0.18, height * 0.24, 1.15);
      spawnFireworkExplosion(width * 0.82, height * 0.22, 1.15);
      spawnFireworkExplosion(width * 0.5, height * 0.16, 1.25);
    };

    burstFnRef.current = launchGrandSalvo;
    launchGrandSalvo();

    const secondWaveTimer = window.setTimeout(() => {
      spawnFireworkExplosion(width * 0.28, height * 0.18, 1.1);
      spawnFireworkExplosion(width * 0.72, height * 0.26, 1.1);
    }, 420);

    const rocketInterval = window.setInterval(() => {
      if (particles.length > 650) return;
      rockets.push({
        x: width * (0.12 + Math.random() * 0.76),
        y: height + 10,
        vx: (Math.random() - 0.5) * 2.4,
        vy: -(11 + Math.random() * 5),
        targetY: height * (0.14 + Math.random() * 0.3),
        color: pickColor(),
      });
    }, 620);

    let rafId = 0;
    const renderFrame = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'lighter';

      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.x += r.vx;
        r.y += r.vy;
        r.vy += 0.12;

        ctx.globalAlpha = 0.35;
        ctx.fillStyle = r.color;
        ctx.beginPath();
        ctx.arc(r.x, r.y, 7, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(r.x, r.y, 3, 0, Math.PI * 2);
        ctx.fill();

        if (r.y <= r.targetY || r.vy >= -1.5) {
          spawnFireworkExplosion(r.x, r.y, 0.95);
          rockets.splice(i, 1);
        }
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.vx *= p.drag;
        p.vy *= p.drag;
        p.vy += p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.vRot;
        p.tiltPhase += p.tiltSpeed;
        p.alpha -= p.decay;

        if (p.alpha <= 0 || p.y > height + 40) {
          particles.splice(i, 1);
          continue;
        }

        const alpha = Math.max(0, Math.min(1, p.alpha));
        ctx.fillStyle = p.color;

        if (p.kind === 'confetti') {
          ctx.save();
          ctx.globalCompositeOperation = 'source-over';
          ctx.globalAlpha = alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          const tiltScale = Math.cos(p.tiltPhase);
          ctx.fillRect(
            -p.size / 2,
            (-p.size * 0.45 * tiltScale) / 2,
            p.size,
            Math.max(2, Math.abs(p.size * 0.48 * tiltScale))
          );
          ctx.restore();
        } else if (p.kind === 'star') {
          ctx.save();
          ctx.globalAlpha = alpha * 0.3;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 1.9, 0, Math.PI * 2);
          ctx.fill();

          ctx.globalAlpha = alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.beginPath();
          for (let s = 0; s < 5; s++) {
            const outerA = (s * Math.PI * 2) / 5 - Math.PI / 2;
            const innerA = outerA + Math.PI / 5;
            if (s === 0) ctx.moveTo(Math.cos(outerA) * p.size * 1.4, Math.sin(outerA) * p.size * 1.4);
            else ctx.lineTo(Math.cos(outerA) * p.size * 1.4, Math.sin(outerA) * p.size * 1.4);
            ctx.lineTo(Math.cos(innerA) * p.size * 0.6, Math.sin(innerA) * p.size * 0.6);
          }
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        } else {
          ctx.globalAlpha = alpha * 0.28;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 1.35, 0, Math.PI * 2);
          ctx.fill();

          ctx.globalAlpha = alpha;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 0.55, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(secondWaveTimer);
      window.clearInterval(rocketInterval);
      window.removeEventListener('resize', resize);
      burstFnRef.current = null;
    };
  }, [isOpen, profile, celebrationNonce, introPhase]);

  const handleExtraFireworks = useCallback(() => {
    burstFnRef.current?.();
  }, []);

  const finalOpponent =
    finalTie && championId
      ? TEAM_BY_ID.get(
          finalTie.homeTeamId === championId
            ? finalTie.awayTeamId ?? ''
            : finalTie.homeTeamId ?? ''
        )
      : undefined;

  const finalScoreLabel =
    finalTie && championId
      ? formatTieSummary(finalTie, championId)
      : null;

  const qfWinLabel = championId
    ? quarterFinals.map((q) => formatTieSummary(q, championId)).find(Boolean)
    : null;
  const sfWinLabel = championId
    ? semiFinals.map((s) => formatTieSummary(s, championId)).find(Boolean)
    : null;

  const penaltyBanner =
    finalTie && championId && finalTie.decidedBy === 'penalties'
      ? buildPenaltyShootoutData(
          finalTie.id,
          finalTie.homeTeamId ?? championId,
          finalTie.awayTeamId ?? finalOpponent?.id ?? championId,
          championId,
          team?.name ?? ''
        ).winnerBannerText
      : null;

  return (
    <AnimatePresence>
      {isOpen && team && !isGrandCelebration && (
        <motion.div
          key={`winner-popup-${championId}-${celebrationNonce}`}
          role="dialog"
          aria-modal="true"
          aria-labelledby="standard-winner-heading"
          data-testid="standard-winner-trophy-popup"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={handleCloseCeremony}
          style={{
            background: `radial-gradient(circle at 20% 22%, ${teamColors?.primary ?? '#1d4ed8'}52, transparent 52%), radial-gradient(circle at 80% 74%, ${teamColors?.accent ?? '#38bdf8'}42, transparent 50%), rgba(3, 7, 20, 0.88)`,
          }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 backdrop-blur-md overflow-y-auto"
        >
          {/* Nation Color-Coded Classy Fireworks */}
          <NationClassyFireworksCanvas
            isOpen={isOpen}
            championId={championId}
            salvoNonce={standardSalvoNonce}
            onShellLaunch={() => {
              if (championId) celebrationFireworkAudio.playFireworkLaunch(championId);
            }}
            onShellBurst={(isGrand) => {
              if (championId) {
                celebrationFireworkAudio.playFireworkBurst(
                  championId,
                  isGrand ? 'grand' : 'soft'
                );
              }
            }}
          />

          {/* Subtle Nation Color Stadium Beams & Shockwave */}
          <div aria-hidden="true" className="fixed inset-0 pointer-events-none overflow-hidden z-0">
            <motion.div
              animate={{ rotate: [-14, 10, -14], opacity: [0.2, 0.42, 0.2] }}
              transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut' }}
              style={{
                background: `linear-gradient(180deg, ${teamColors?.primary ?? '#38BDF8'}66, transparent 74%)`,
                transformOrigin: '50% 0%',
              }}
              className="absolute -top-20 left-[18%] w-56 h-[115vh] blur-2xl will-change-transform"
            />
            <motion.div
              animate={{ rotate: [14, -10, 14], opacity: [0.2, 0.42, 0.2] }}
              transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
              style={{
                background: `linear-gradient(180deg, ${teamColors?.accent ?? '#F5B800'}55, transparent 74%)`,
                transformOrigin: '50% 0%',
              }}
              className="absolute -top-20 right-[18%] w-56 h-[115vh] blur-2xl will-change-transform"
            />
            <motion.div
              initial={{ scale: 0.35, opacity: 0.8 }}
              animate={{ scale: 2.0, opacity: 0 }}
              transition={{ duration: 1.25, ease: 'easeOut' }}
              style={{ borderColor: teamColors?.accent ?? '#F5B800' }}
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full border-2"
            />
          </div>

          <motion.div
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.9, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 10 }}
            transition={{ type: 'spring', stiffness: 260, damping: 22 }}
            style={{
              borderColor: teamColors?.accent ?? 'rgba(56, 189, 248, 0.5)',
              boxShadow: `0 0 80px -12px ${teamColors?.primary ?? '#38BDF8'}bb, 0 0 40px -14px ${teamColors?.accent ?? '#F5B800'}66, 0 28px 70px -18px rgba(0, 0, 0, 0.95)`,
            }}
            className="relative z-20 w-full max-w-4xl rounded-3xl overflow-hidden border-2 bg-gradient-to-b from-[#0b1536] via-[#070f28] to-[#050918] text-white"
          >
            {/* Nation Color-Coded Flag Gradient Strip */}
            <div
              aria-hidden="true"
              className="h-1.5 w-full"
              style={{
                background:
                  teamColors && teamColors.flagColors.length >= 2
                    ? `linear-gradient(90deg, ${teamColors.flagColors.join(', ')})`
                    : teamColors?.gradient ?? 'linear-gradient(90deg, #38BDF8, #F5B800)',
              }}
            />
            <MosaicRibbonBar heightClass="h-1" />

            {/* Classy Gala Top Header */}
            <div
              className="relative overflow-hidden px-5 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 border-b border-white/10"
              style={{
                background: `linear-gradient(95deg, #07102a 0%, ${teamColors?.primary ?? '#1e3a8a'}66 48%, #070e24 100%)`,
              }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <NationalFlag
                  code={team.code}
                  name={team.name}
                  shape="diamond"
                  size="sm"
                  neonColor={teamColors?.accent}
                />
                <div
                  style={{ borderColor: teamColors?.accent ?? 'rgba(255,255,255,0.2)' }}
                  className="w-9 h-9 rounded-xl bg-[#060c1f]/90 border flex items-center justify-center p-1 shrink-0"
                >
                  <NationCrest
                    code={team.code}
                    name={team.name}
                    size="xs"
                    neonColor={teamColors?.accent}
                    neonIntensity="vivid"
                    eager
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-400 text-slate-950 font-display text-[10px] font-black uppercase tracking-[0.16em]">
                      <Crown className="w-3 h-3" />
                      <span>CHAMPIONS</span>
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-widest text-slate-300">
                      UEFA Nations League 2026/27
                    </span>
                  </div>
                  <h2
                    id="standard-winner-heading"
                    className="font-display text-xl sm:text-2xl font-black uppercase tracking-wide text-white truncate mt-0.5"
                  >
                    {team.name}
                  </h2>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <div className="hidden sm:flex items-center px-2.5 py-1 rounded-xl bg-[#060c1f]/75 border border-white/15">
                  <NationsLeagueLogo compact inverted />
                </div>
                <button
                  type="button"
                  data-testid="standard-winner-sound-toggle"
                  onClick={handleToggleStandardSound}
                  aria-label={standardSoundMuted ? 'Unmute nation songs and sounds' : 'Mute nation songs and sounds'}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  {standardSoundMuted ? (
                    <VolumeX className="w-3.5 h-3.5 text-slate-300" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5" style={{ color: teamColors?.accent ?? '#38BDF8' }} />
                  )}
                  <span>{standardSoundMuted ? 'Muted' : 'Audio On'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleCloseCeremony}
                  aria-label="Close winner pop-up"
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-slate-200 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* 2-Column Classy Gala Stage */}
            <div className="grid grid-cols-1 lg:grid-cols-[1.08fr_1fr]">
              {/* Left Stage: Trophy Pedestal + Nation Chant & Crest */}
              <div
                className="relative p-6 sm:p-8 flex flex-col items-center justify-center text-center overflow-hidden"
                style={{
                  background: `radial-gradient(circle at 50% 38%, ${teamColors?.primary ?? '#1d4ed8'}40 0%, rgba(7, 14, 38, 0.96) 70%)`,
                }}
              >
                {/* Shimmer Sweep */}
                <motion.div
                  aria-hidden="true"
                  initial={{ x: '-120%' }}
                  animate={{ x: '200%' }}
                  transition={{ duration: 1.5, delay: 0.2, ease: 'easeInOut' }}
                  className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/15 to-transparent skew-x-[-20deg]"
                />

                <motion.div
                  initial={{ y: 20, scale: 0.88, opacity: 0 }}
                  animate={{ y: 0, scale: 1, opacity: 1 }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  style={{
                    borderColor: teamColors?.accent ?? 'rgba(252, 211, 77, 0.7)',
                    boxShadow: `0 18px 46px -8px ${teamColors?.primary ?? '#38BDF8'}aa, 0 0 32px -6px ${teamColors?.accent ?? '#F5B800'}88`,
                  }}
                  className="relative w-40 h-52 sm:w-44 sm:h-56 rounded-3xl overflow-hidden border-2 bg-[#050918]"
                >
                  <img
                    src={CELEBRATION_TROPHY_IMAGE}
                    alt={`${team.name} UEFA Nations League Victory Trophy`}
                    className="w-full h-full object-cover object-center"
                  />
                </motion.div>

                <div className="flex items-center justify-center gap-1.5 mt-5 mb-2">
                  {teamColors?.flagColors.map((hex, idx) => (
                    <span
                      key={`${hex}-${idx}`}
                      aria-hidden="true"
                      className="h-1.5 w-7 rounded-full shadow-sm"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>

                <div className="font-display text-2xl sm:text-3xl font-black uppercase tracking-wide text-white">
                  {standardSoundscape?.chantPhrase ?? `${team.name} Champions!`}
                </div>
                <p className="text-xs text-slate-300 mt-1 max-w-sm">
                  {team.name} hoist the UEFA Nations League crown under {team.name} color-coded fireworks.
                </p>
              </div>

              {/* Right Panel: Nation Songs, Nation Stadium Sounds & Final Result */}
              <div className="p-5 sm:p-6 flex flex-col justify-between gap-4 border-t lg:border-t-0 lg:border-l border-white/10 bg-[#070e25]/90">
                {/* Nation Song & Audio Deck */}
                <div
                  className="rounded-2xl border p-4 space-y-3 bg-[#0b1536]/85"
                  style={{ borderColor: `${teamColors?.accent ?? '#38BDF8'}55` }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <AudioLines className="w-4 h-4 shrink-0" style={{ color: teamColors?.accent ?? '#38BDF8' }} />
                      <span className="text-xs font-bold text-white truncate">
                        {team.name} Victory Song &amp; Sounds
                      </span>
                    </div>

                    <div className="inline-flex rounded-lg bg-[#050918] p-0.5 text-[10px] border border-white/10 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleSwitchStandardSongMode('anthem')}
                        className={`px-2 py-1 rounded-md font-semibold cursor-pointer whitespace-nowrap ${
                          standardSongMode === 'anthem'
                            ? 'bg-white/15 text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        Anthem
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSwitchStandardSongMode('terrace')}
                        className={`px-2 py-1 rounded-md font-semibold cursor-pointer whitespace-nowrap ${
                          standardSongMode === 'terrace'
                            ? 'bg-white/15 text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        Trophy Song
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white truncate">
                        {standardSongMode === 'anthem'
                          ? standardAnthemMeta?.anthemTitle ?? `${team.name} National Anthem`
                          : `${team.name} Terrace Trophy Mix`}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {standardSongMode === 'anthem'
                          ? pulseState.activeRecording?.displayTitle ??
                            `${standardAnthemMeta?.nativeTitle ?? ''} · 60s Finals Sync`
                          : `${standardSoundscape?.signatureInstrument ?? 'Stadium Brass'} · ${standardSoundscape?.supporterGroup ?? 'Supporters'}`}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleToggleStandardSound}
                      style={{
                        background: teamColors?.gradient,
                        color: teamColors ? getAccessibleTextOn(teamColors.primary) : '#FFFFFF',
                      }}
                      className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow cursor-pointer"
                      aria-label={standardSoundMuted ? 'Play nation song' : 'Pause nation song'}
                    >
                      {standardSoundMuted ||
                      (standardSongMode === 'anthem'
                        ? !pulseState.isPlaying
                        : !terraceSongState.isPlaying) ? (
                        <Play className="w-4 h-4 fill-current ml-0.5" />
                      ) : (
                        <Pause className="w-4 h-4 fill-current" />
                      )}
                    </button>
                  </div>

                  {/* Playback Progress Bar */}
                  <div className="space-y-1">
                    <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-150"
                        style={{
                          width: `${
                            standardSongMode === 'anthem'
                              ? Math.min(100, (pulseState.currentTime / MAX_ANTHEM_PULSE_SECONDS) * 100)
                              : terraceSongState.duration > 0
                              ? Math.min(100, (terraceSongState.currentTime / terraceSongState.duration) * 100)
                              : 0
                          }%`,
                          background: teamColors?.accent ?? '#38BDF8',
                        }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-slate-400">
                      <span>
                        {standardSongMode === 'anthem'
                          ? formatPulseClock(pulseState.currentTime)
                          : formatPulseClock(terraceSongState.currentTime)}
                      </span>
                      <span>
                        {standardSongMode === 'anthem'
                          ? '1:00 MAX'
                          : formatPulseClock(terraceSongState.duration)}
                      </span>
                    </div>
                  </div>

                  {/* Nation-Specific Stadium Sound FX Triggers */}
                  <div className="pt-2 border-t border-white/10 flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 mr-1">
                      Nation SFX:
                    </span>
                    {(
                      [
                        { kind: 'cheer', label: 'Stadium Cheer' },
                        { kind: 'horn', label: 'Goal Horn' },
                        { kind: 'clap', label: 'Trophy Clap' },
                      ] as const
                    ).map((sfx) => (
                      <button
                        key={sfx.kind}
                        type="button"
                        onClick={() => {
                          if (standardSoundMuted) handleToggleStandardSound();
                          matchdaySfx.play(sfx.kind, team.id);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/[0.07] hover:bg-white/15 border border-white/12 text-[11px] font-semibold text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Music className="w-3 h-3" style={{ color: teamColors?.accent ?? '#F5B800' }} />
                        <span>{sfx.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Final Result & Knockout Summary */}
                {finalScoreLabel && (
                  <div
                    style={{ borderColor: `${teamColors?.accent ?? '#F5B800'}55` }}
                    className="rounded-2xl border bg-white/[0.05] px-4 py-3 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div
                        className="text-[10px] font-mono uppercase tracking-widest font-bold"
                        style={{ color: teamColors?.accent ?? '#FDE047' }}
                      >
                        2027 Final Result
                      </div>
                      <div className="font-display text-xl font-bold text-white tabular-nums">
                        {finalScoreLabel}
                      </div>
                      {penaltyBanner && (
                        <div className="text-[11px] font-semibold text-emerald-300">
                          {penaltyBanner}
                        </div>
                      )}
                    </div>
                    <div className="text-right text-[11px] text-slate-300">
                      <div>Coach: <strong className="text-white">{team.manager}</strong></div>
                      {qfWinLabel && <div className="font-mono text-[10px] text-slate-400">QF: {qfWinLabel}</div>}
                      {sfWinLabel && <div className="font-mono text-[10px] text-slate-400">SF: {sfWinLabel}</div>}
                    </div>
                  </div>
                )}

                {/* Action Controls */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    data-testid="standard-winner-more-fireworks-btn"
                    onClick={handleStandardMoreFireworks}
                    style={{ borderColor: teamColors?.accent ?? 'rgba(255,255,255,0.2)' }}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Flame className="w-3.5 h-3.5" style={{ color: teamColors?.accent ?? '#F5B800' }} />
                    <span>More Fireworks</span>
                  </button>
                  <button
                    type="button"
                    onClick={onSimulateAgain}
                    style={{
                      background: teamColors?.gradient,
                      color: teamColors ? getAccessibleTextOn(teamColors.primary) : '#FFFFFF',
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer shadow-md hover:brightness-110 transition-all whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Simulate Again</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCloseCeremony}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>View Bracket</span>
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}

      {isOpen && isGrandCelebration && profile && team && (
        <motion.div
          key={`celebration-${championId}-${celebrationNonce}`}
          role="dialog"
          aria-modal="true"
          aria-labelledby="champion-celebration-heading"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onClick={handleCloseCeremony}
          style={{ background: profile.backdropWash }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 backdrop-blur-md overflow-y-auto"
        >
          {/* Fullscreen Pyro Fireworks & Confetti Canvas */}
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="fixed inset-0 pointer-events-none z-10"
          />

          {/* Stadium Sweeping Searchlight Beams */}
          <div aria-hidden="true" className="fixed inset-0 pointer-events-none overflow-hidden z-0">
            <motion.div
              animate={{ rotate: [-18, 12, -18], opacity: [0.24, 0.46, 0.24] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
              style={{
                background: `linear-gradient(180deg, ${profile.glowRgba}, transparent 75%)`,
                transformOrigin: '50% 0%',
              }}
              className="absolute -top-20 left-[18%] w-56 h-[120vh] blur-xl will-change-transform"
            />
            <motion.div
              animate={{ rotate: [18, -12, 18], opacity: [0.24, 0.46, 0.24] }}
              transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut' }}
              style={{
                background: `linear-gradient(180deg, ${profile.secondaryGlowRgba}, transparent 75%)`,
                transformOrigin: '50% 0%',
              }}
              className="absolute -top-20 right-[18%] w-56 h-[120vh] blur-xl will-change-transform"
            />
            {/* Expanding Championship Shockwave Rings (erupts with fireworks after trophy rise) */}
            {introPhase === 'celebrating' && (
              <>
                <motion.div
                  initial={{ scale: 0.35, opacity: 0.85 }}
                  animate={{ scale: 1.9, opacity: 0 }}
                  transition={{ duration: 1.15, ease: 'easeOut' }}
                  style={{ borderColor: profile.accentHex }}
                  className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full border-4"
                />
                <motion.div
                  initial={{ scale: 0.3, opacity: 0.75 }}
                  animate={{ scale: 2.25, opacity: 0 }}
                  transition={{ duration: 1.4, delay: 0.14, ease: 'easeOut' }}
                  style={{ borderColor: profile.secondaryHex }}
                  className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full border-2"
                />
              </>
            )}
          </div>

          {/* Stage 1: Custom Framer Motion Trophy Rise (Bottom -> Center of Screen) */}
          <AnimatePresence>
            {introPhase === 'rising' && (
              <motion.div
                key={`trophy-entrance-${championId}-${celebrationNonce}`}
                data-testid="champion-trophy-rise-stage"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, scale: 1.16, y: -24, transition: { duration: 0.32, ease: 'easeIn' } }}
                className="fixed inset-0 z-30 flex flex-col items-center justify-center pointer-events-none px-4"
              >
                <motion.div
                  initial={{ y: '55vh', opacity: 0, scale: 0.62 }}
                  animate={{ y: 0, opacity: 1, scale: [0.62, 1.08, 1] }}
                  transition={{ duration: 1.05, ease: [0.16, 1, 0.3, 1] }}
                  className="relative flex flex-col items-center gap-4 will-change-transform"
                >
                  {/* Golden Spotlight Halo */}
                  <div
                    aria-hidden="true"
                    style={{
                      background: `radial-gradient(circle, rgba(245, 184, 0, 0.45) 0%, ${profile.glowRgba} 45%, transparent 72%)`,
                    }}
                    className="absolute -inset-12 blur-2xl rounded-full"
                  />

                  <div
                    className="relative w-44 h-56 sm:w-52 sm:h-64 rounded-3xl overflow-hidden border-2 bg-[#050918]"
                    style={{
                      borderColor: profile.modalBorderColor,
                      boxShadow: `0 0 65px -6px ${profile.secondaryGlowRgba}, 0 0 38px ${profile.glowRgba}`,
                    }}
                  >
                    <img
                      src={CELEBRATION_TROPHY_IMAGE}
                      alt="UEFA Nations League Silver Spiral Trophy"
                      className="w-full h-full object-cover object-center"
                    />
                    <motion.div
                      aria-hidden="true"
                      initial={{ y: '100%' }}
                      animate={{ y: '-120%' }}
                      transition={{ duration: 1.0, delay: 0.18, ease: 'easeInOut' }}
                      className="absolute inset-x-0 h-1/2 bg-gradient-to-b from-transparent via-amber-200/40 to-transparent pointer-events-none"
                    />
                  </div>

                  <motion.div
                    initial={{ opacity: 0, scale: 0.78, y: 16 }}
                    animate={{ opacity: 1, scale: [0.78, 1.06, 1], y: 0 }}
                    transition={{ duration: 0.45, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
                    className="relative flex flex-col items-center text-center gap-2"
                  >
                    <div
                      className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-2xl border shadow-[0_10px_30px_rgba(0,0,0,0.65)]"
                      style={{
                        background: profile.headerBg,
                        borderColor: profile.modalBorderColor,
                      }}
                    >
                      <NationalFlag code={team.code} name={team.name} shape="diamond" size="sm" />
                      <NationCrest
                        code={team.code}
                        name={team.name}
                        size="xs"
                        neonColor={profile.accentHex}
                        neonIntensity="vivid"
                        eager
                      />
                      <span
                        className="px-2 py-0.5 rounded font-display text-[11px] font-black uppercase tracking-widest border"
                        style={{
                          background: profile.winnerTagGradient,
                          color: profile.winnerTagText,
                          borderColor: profile.winnerTagBorder,
                        }}
                      >
                        WINNER
                      </span>
                      <span className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-white">
                        {team.name}
                      </span>
                    </div>
                    <div
                      className="font-display text-2xl sm:text-3xl font-black tracking-wide text-transparent bg-clip-text drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]"
                      style={{ backgroundImage: profile.titleGradient }}
                    >
                      {profile.chant}
                    </div>
                  </motion.div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Stage 2: Main Celebration Modal Card (revealed as fireworks burst) */}
          {introPhase === 'celebrating' && (
          <motion.div
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.86, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: 'spring', stiffness: 250, damping: 20 }}
            style={{
              background: profile.modalSurfaceBg,
              borderColor: profile.modalBorderColor,
              boxShadow: `0 0 80px -10px ${profile.glowRgba}, 0 0 42px -12px ${profile.secondaryGlowRgba}, 0 28px 80px -20px rgba(0, 0, 0, 0.95)`,
            }}
            className="relative z-20 w-full max-w-5xl rounded-3xl overflow-hidden border-2 text-white"
          >
            <MosaicRibbonBar heightClass="h-1.5" />

            {/* UEFA Nations League Theme Winner Tag Text Pop-Up */}
            <motion.div
              data-testid="uefa-winner-tag-popup"
              initial={{ opacity: 0, scale: 0.84, y: -14 }}
              animate={{ opacity: 1, scale: [0.84, 1.03, 1], y: 0 }}
              transition={{ duration: 0.46, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
              style={{
                background: profile.headerBg,
                borderColor: profile.modalBorderColor,
              }}
              className="relative overflow-hidden border-b"
            >
              {/* Team-branded + UEFA Nations League accent glows */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-75"
                style={{ background: profile.headerGlow }}
              />
              {/* Shimmer sweep across the Winner Tag Pop-Up */}
              <motion.div
                aria-hidden="true"
                initial={{ x: '-120%' }}
                animate={{ x: '220%' }}
                transition={{ duration: 1.35, delay: 0.25, ease: 'easeInOut' }}
                className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent skew-x-[-20deg]"
              />

              <div className="relative z-10 px-4 sm:px-6 py-3 flex flex-col md:flex-row items-center justify-between gap-3">
                {/* Winner Team Flag + Winner Team Logo + Pop-Up Winner Tag */}
                <div className="flex flex-wrap sm:flex-nowrap items-center justify-center md:justify-start gap-3 min-w-0">
                  <div className="flex items-center gap-2 shrink-0">
                    <motion.div
                      initial={{ scale: 0.5, rotate: -14 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{ type: 'spring', stiffness: 320, damping: 18, delay: 0.14 }}
                      className="shrink-0"
                    >
                      <NationalFlag
                        code={team.code}
                        name={team.name}
                        shape="diamond"
                        size="md"
                        neonColor={profile.accentHex}
                      />
                    </motion.div>
                    <motion.div
                      initial={{ scale: 0.5, rotate: 12 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{ type: 'spring', stiffness: 320, damping: 18, delay: 0.18 }}
                      style={{
                        borderColor: profile.modalBorderColor,
                        boxShadow: `0 0 22px ${profile.glowRgba}`,
                      }}
                      className="w-11 h-11 rounded-xl bg-[#070d22]/90 border flex items-center justify-center p-1.5 shrink-0"
                    >
                      <NationCrest
                        code={team.code}
                        name={team.name}
                        size="sm"
                        neonColor={profile.accentHex}
                        neonIntensity="vivid"
                        eager
                      />
                    </motion.div>
                  </div>

                  <div className="min-w-0 text-center sm:text-left">
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                      <motion.span
                        initial={{ scale: 0.6 }}
                        animate={{ scale: [0.6, 1.12, 1] }}
                        transition={{ duration: 0.4, delay: 0.2 }}
                        style={{
                          background: profile.winnerTagGradient,
                          color: profile.winnerTagText,
                          borderColor: profile.winnerTagBorder,
                          boxShadow: `0 0 18px ${profile.secondaryGlowRgba}`,
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md border font-display text-[11px] font-black uppercase tracking-[0.18em]"
                      >
                        <Crown className="w-3 h-3" />
                        <span>WINNER</span>
                      </motion.span>
                      <span
                        className="px-2.5 py-0.5 bg-gradient-to-b from-white via-[#f1f5fa] to-[#dce4ef] text-[#101836] font-display text-[10px] font-black uppercase tracking-[0.14em] shadow-sm"
                        style={{
                          clipPath:
                            'polygon(6px 0%, calc(100% - 6px) 0%, 100% 50%, calc(100% - 6px) 100%, 6px 100%, 0% 50%)',
                        }}
                      >
                        UEFA NATIONS LEAGUE 2026/27
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-baseline justify-center sm:justify-start gap-x-2">
                      <span
                        className="font-display text-lg sm:text-xl font-black uppercase tracking-wide text-transparent bg-clip-text drop-shadow"
                        style={{ backgroundImage: profile.titleGradient }}
                      >
                        {team.name}
                      </span>
                      <span
                        className="font-mono text-[11px] font-bold uppercase tracking-wider"
                        style={{ color: profile.nicknameColor }}
                      >
                        · {profile.nickname}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right: UEFA Nations League Competition Logo + Controls */}
                <div className="flex items-center gap-2.5 shrink-0">
                  <div className="hidden sm:flex items-center px-2.5 py-1 rounded-xl bg-[#070d22]/75 border border-white/15">
                    <NationsLeagueLogo compact inverted />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setSpotlightMode((m) => (m === 'trophy' ? 'poster' : 'trophy'))
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white transition-colors cursor-pointer"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" style={{ color: profile.accentHex }} />
                    <span className="hidden sm:inline">
                      {spotlightMode === 'trophy' ? 'Spotlight Poster' : 'Spotlight Trophy Lift'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleAudio}
                    aria-label={isMuted || !isAudioPlaying ? `Play ${profile.anthemLabel}` : `Mute ${profile.anthemLabel}`}
                    title={isMuted || !isAudioPlaying ? `Play ${profile.anthemLabel}` : `Mute ${profile.anthemLabel}`}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white transition-colors cursor-pointer"
                  >
                    {isMuted || !isAudioPlaying ? (
                      <VolumeX className="w-3.5 h-3.5 text-slate-300" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5" style={{ color: profile.accentHex }} />
                    )}
                    <span className="hidden md:inline">
                      {isMuted ? 'Muted' : isAudioPlaying ? 'Anthem' : 'Play Song'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCloseCeremony}
                    aria-label="Close champion celebration"
                    className="p-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-slate-200 hover:text-white transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Signature nation + UEFA Nations League gradient hairline */}
              <div
                aria-hidden="true"
                className="h-[3px] w-full"
                style={{
                  background: profile.hairlineGradient,
                }}
              />
            </motion.div>

            {/* Dual Celebration Stage: Trophy Lift Panorama + Official Champions Trio Poster */}
            <div className="grid grid-cols-1 lg:grid-cols-[1.48fr_1fr]" style={{ background: profile.scrimColor }}>
              {/* Left Primary Spotlight Stage */}
              <div className="relative min-h-[260px] sm:min-h-[340px] lg:min-h-[420px] overflow-hidden" style={{ background: profile.scrimColor }}>
                {(() => {
                  const isTrophyMain = spotlightMode === 'trophy';
                  const mainSrc = isTrophyMain ? profile.imageSrc : profile.posterSrc;
                  const mainAlt = isTrophyMain ? profile.imageAlt : profile.posterAlt;
                  const mainFailed = isTrophyMain ? imgFailed : posterFailed;

                  if (mainFailed) {
                    return (
                      <div
                        className="w-full h-full flex flex-col items-center justify-center p-8 text-center"
                        style={{ background: teamColors?.gradient ?? profile.modalSurfaceBg }}
                      >
                        <Crown className="w-16 h-16 mb-3" style={{ color: profile.accentHex }} />
                        <div className="font-display text-3xl font-bold text-white">
                          {team.name} Champions
                        </div>
                      </div>
                    );
                  }

                  return (
                    <motion.img
                      key={`${championId}-main-${spotlightMode}`}
                      src={mainSrc}
                      alt={mainAlt}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        isTrophyMain ? setImgFailed(true) : setPosterFailed(true)
                      }
                      initial={{ scale: isTrophyMain ? 1.12 : 0.94, opacity: 0.45 }}
                      animate={{ scale: isTrophyMain ? 1.02 : 1, opacity: 1 }}
                      transition={{ duration: isTrophyMain ? 2.4 : 0.45, ease: [0.16, 1, 0.3, 1] }}
                      className={`w-full h-full ${
                        isTrophyMain
                          ? `object-cover ${profile.imageFocusClass}`
                          : 'object-contain p-2 pb-24'
                      }`}
                    />
                  );
                })()}

                {/* Nation-Branded Ambient Edge Tint */}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 pointer-events-none opacity-45"
                  style={{
                    background: `radial-gradient(circle at 18% 18%, ${profile.glowRgba}, transparent 48%), radial-gradient(circle at 86% 24%, ${profile.secondaryGlowRgba}, transparent 44%)`,
                  }}
                />

                {/* Stadium Camera Flash Flickers */}
                <motion.div
                  aria-hidden="true"
                  animate={{ opacity: [0, 0.44, 0, 0.28, 0] }}
                  transition={{ duration: 1.8, times: [0, 0.1, 0.25, 0.38, 1], repeat: Infinity, repeatDelay: 2.5 }}
                  style={{
                    background:
                      'radial-gradient(circle at 50% 35%, rgba(255, 255, 255, 0.42), transparent 65%)',
                  }}
                  className="absolute inset-0 pointer-events-none"
                />

                {/* Diagonal Shimmer Sweep */}
                <motion.div
                  aria-hidden="true"
                  initial={{ x: '-120%' }}
                  animate={{ x: '160%' }}
                  transition={{ duration: 1.6, delay: 0.25, ease: 'easeInOut' }}
                  className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent skew-x-[-20deg] pointer-events-none"
                />

                {/* Bottom Contrast Scrim & Nation-Branded Typography Overlay */}
                <div
                  className="absolute inset-x-0 bottom-0 pt-24 pb-5 px-5 sm:px-7"
                  style={{
                    background: `linear-gradient(to top, ${profile.scrimColor} 0%, ${profile.scrimColor}e8 48%, transparent 100%)`,
                  }}
                >
                  <motion.div
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, delay: 0.18 }}
                    className="flex items-center gap-3.5"
                  >
                    <motion.div
                      initial={{ scale: 0.4, rotate: -25 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{ type: 'spring', stiffness: 300, damping: 16, delay: 0.2 }}
                      style={{ filter: `drop-shadow(0 0 18px ${profile.glowRgba})` }}
                      className="shrink-0"
                    >
                      <NationalFlag code={team.code} name={team.name} shape="diamond" size="lg" />
                    </motion.div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        {teamColors?.flagColors.map((hex, idx) => (
                          <span
                            key={`${hex}-${idx}`}
                            aria-hidden="true"
                            className="h-1.5 w-6 rounded-full shadow-sm"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                      <h2
                        id="champion-celebration-heading"
                        style={{ backgroundImage: profile.titleGradient }}
                        className="font-display text-3xl sm:text-4xl xl:text-5xl font-black tracking-tight text-transparent bg-clip-text drop-shadow-[0_2px_14px_rgba(0,0,0,0.9)]"
                      >
                        {profile.chant}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-100/90 max-w-lg">
                        {profile.subtitle}
                      </p>
                    </div>
                  </motion.div>
                </div>
              </div>

              {/* Right Panel: Secondary Celebration Showcase Card + Final Result */}
              <div
                style={{
                  background: profile.panelBg,
                  borderColor: profile.modalBorderColor,
                }}
                className="p-4 sm:p-5 flex flex-col justify-between gap-4 border-t lg:border-t-0 lg:border-l"
              >
                <motion.button
                  type="button"
                  onClick={() =>
                    setSpotlightMode((m) => (m === 'trophy' ? 'poster' : 'trophy'))
                  }
                  initial={{ opacity: 0, scale: 0.82, rotate: -2 }}
                  animate={{ opacity: 1, scale: 1, rotate: 0 }}
                  whileHover={{ scale: 1.02 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.22 }}
                  title="Click to swap main celebration view"
                  style={{
                    borderColor: profile.modalBorderColor,
                    boxShadow: `0 12px 36px -10px ${profile.glowRgba}`,
                  }}
                  className="group relative flex-1 min-h-[220px] lg:min-h-[280px] rounded-2xl overflow-hidden border-2 bg-[#040817] cursor-pointer text-left"
                >
                  {(() => {
                    const isPosterSecondary = spotlightMode === 'trophy';
                    const secSrc = isPosterSecondary ? profile.posterSrc : profile.imageSrc;
                    const secAlt = isPosterSecondary ? profile.posterAlt : profile.imageAlt;
                    const secFailed = isPosterSecondary ? posterFailed : imgFailed;

                    if (secFailed) {
                      return (
                        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center">
                          <Crown className="w-10 h-10 mb-2" style={{ color: profile.accentHex }} />
                          <span className="font-display text-xl font-bold text-white">
                            {team.name} Champions Poster
                          </span>
                        </div>
                      );
                    }

                    return (
                      <motion.img
                        key={`${championId}-sec-${spotlightMode}`}
                        src={secSrc}
                        alt={secAlt}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          isPosterSecondary ? setPosterFailed(true) : setImgFailed(true)
                        }
                        initial={{ opacity: 0.4, scale: 0.94 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.45 }}
                        className={`w-full h-full ${
                          isPosterSecondary ? 'object-contain' : 'object-cover'
                        }`}
                      />
                    );
                  })()}

                  {/* Subtle Shimmer Sweep on Poster Card */}
                  <motion.div
                    aria-hidden="true"
                    initial={{ x: '-120%' }}
                    animate={{ x: '160%' }}
                    transition={{ duration: 1.4, delay: 0.65, ease: 'easeInOut' }}
                    className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/20 to-transparent skew-x-[-18deg] pointer-events-none"
                  />

                  <span
                    style={{ borderColor: profile.modalBorderColor, color: profile.nicknameColor }}
                    className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/75 text-[10px] font-semibold border opacity-90 group-hover:opacity-100 transition-opacity"
                  >
                    <ArrowLeftRight className="w-3 h-3" />
                    <span>Swap</span>
                  </span>
                </motion.button>

                {finalScoreLabel && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: 0.08 }}
                    style={{
                      background: profile.resultCardBg,
                      borderColor: profile.modalBorderColor,
                    }}
                    className="rounded-2xl border px-4 py-3 flex items-center justify-between gap-3 shadow-lg"
                  >
                    <div>
                      <div
                        className="text-[10px] font-mono uppercase tracking-widest font-bold"
                        style={{ color: profile.accentHex }}
                      >
                        2027 Final Result
                      </div>
                      <div className="font-display text-xl sm:text-2xl font-bold text-white tabular-nums">
                        {finalScoreLabel}
                      </div>
                      {penaltyBanner && (
                        <div className="text-[11px] font-semibold text-emerald-300">
                          {penaltyBanner}
                        </div>
                      )}
                    </div>
                    <div
                      style={{
                        borderColor: profile.modalBorderColor,
                        boxShadow: `0 0 22px ${profile.secondaryGlowRgba}`,
                      }}
                      className="relative w-12 h-14 sm:w-14 sm:h-16 rounded-xl overflow-hidden border bg-[#050918] shrink-0"
                    >
                      <img
                        src={CELEBRATION_TROPHY_IMAGE}
                        alt="UEFA Nations League Trophy"
                        className="w-full h-full object-cover object-center"
                      />
                    </div>
                  </motion.div>
                )}
              </div>
            </div>

            {/* Knockout Road Strip & Action Bar */}
            <div
              style={{ background: profile.footerBg }}
              className="px-5 sm:px-8 py-4 border-t border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-300">
                <span>
                  <span className="text-slate-400">Coach:</span>{' '}
                  <strong className="text-white">{team.manager}</strong>
                </span>
                {qfWinLabel && (
                  <>
                    <span aria-hidden="true" className="text-slate-600">·</span>
                    <span>
                      <span className="text-slate-400">QF:</span>{' '}
                      <strong className="text-white tabular-nums">{qfWinLabel}</strong>
                    </span>
                  </>
                )}
                {sfWinLabel && (
                  <>
                    <span aria-hidden="true" className="text-slate-600">·</span>
                    <span>
                      <span className="text-slate-400">SF:</span>{' '}
                      <strong className="text-white tabular-nums">{sfWinLabel}</strong>
                    </span>
                  </>
                )}
                {finalOpponent && (
                  <>
                    <span aria-hidden="true" className="text-slate-600">·</span>
                    <span>
                      <span className="text-slate-400">Finalists:</span>{' '}
                      <strong className="text-white">{team.code} &amp; {finalOpponent.code}</strong>
                    </span>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleExtraFireworks}
                  style={{
                    borderColor: profile.modalBorderColor,
                    color: profile.nicknameColor,
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Flame className="w-3.5 h-3.5" style={{ color: profile.accentHex }} />
                  <span>More Fireworks</span>
                </button>
                <button
                  type="button"
                  onClick={onSimulateAgain}
                  style={{ background: profile.ctaGradient }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-xs font-semibold whitespace-nowrap cursor-pointer shadow-md hover:brightness-110 transition-all"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Simulate Again</span>
                </button>
                <button
                  type="button"
                  onClick={handleCloseCeremony}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" style={{ color: profile.accentHex }} />
                  <span>View Bracket</span>
                </button>
              </div>
            </div>

            <MosaicRibbonBar heightClass="h-1" />
          </motion.div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
