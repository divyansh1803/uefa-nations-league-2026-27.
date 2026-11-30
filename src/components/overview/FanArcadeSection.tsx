import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Award,
  CheckCircle2,
  Clock,
  Dices,
  Disc3,
  Flame,
  Gamepad2,
  Megaphone,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Square,
  Trophy,
  Volume2,
  VolumeX,
  XCircle,
  Zap,
} from 'lucide-react';
import { FixtureMatch, NationalTeam } from '../../types/competition';
import { TEAM_BY_ID } from '../../data/nationalTeams';
import { STADIUM_BY_ID } from '../../data/stadiums';
import { getNationalCaptain } from '../../data/nationalCaptains';
import { getNationalTeamColors } from '../../data/nationalTeamColors';
import { HISTORICAL_EDITIONS, INTERNATIONAL_RIVALRIES } from '../../data/history';
import { generateMatchGoalEvents } from '../../data/matchGoalEvents';
import { computeMatchProbabilities, createSeededRng } from '../../engine/simulationEngine';
import { NationalFlag } from '../shared/NationalFlag';
import { getNationSoundscape } from '../../data/nationSoundscapes';
import { MatchdaySfxKind, SoundEdition, matchdaySfx } from '../../services/matchdaySfx';
import {
  STADIUM_SONG_PRESETS,
  StadiumSongId,
  StadiumSongState,
  stadiumSongPlayer,
} from '../../services/stadiumSongPlayer';

function formatSongClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

interface FanArcadeSectionProps {
  teams: NationalTeam[];
  fixtures: FixtureMatch[];
  onSelectNation: (teamId: string) => void;
}

type ArcadeTab = 'spinner' | 'trivia' | 'pulse';
type PredictionPick = 'HOME' | 'DRAW' | 'AWAY';

interface FanArcadeProgress {
  backedTeamId: string;
  xp: number;
  predictionStreak: number;
  bestPredictionStreak: number;
  quizBestScore: number;
  quizBestStreak: number;
  cheersSent: number;
  votesByFixture: Record<string, PredictionPick>;
}

const STORAGE_KEY = 'unl_fan_arcade_v1';

const DEFAULT_PROGRESS: FanArcadeProgress = {
  backedTeamId: 'esp',
  xp: 0,
  predictionStreak: 0,
  bestPredictionStreak: 0,
  quizBestScore: 0,
  quizBestStreak: 0,
  cheersSent: 0,
  votesByFixture: {},
};

function loadProgress(): FanArcadeProgress {
  if (typeof window === 'undefined') return DEFAULT_PROGRESS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<FanArcadeProgress>;
    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      votesByFixture: parsed.votesByFixture ?? {},
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

interface HighlightStep {
  minute: number;
  text: string;
  kind: 'kickoff' | 'chance' | 'card' | 'goal' | 'fulltime';
  side?: 'home' | 'away';
}

interface TriviaQuestion {
  id: string;
  category: string;
  prompt: string;
  flagCode?: string;
  flagName?: string;
  options: string[];
  correctAnswer: string;
  fact: string;
}

interface RoarBurst {
  id: number;
  label: string;
  xPct: number;
  color: string;
}

function samplePoissonGoals(lambda: number, rng: () => number): number {
  const L = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k += 1;
    p *= rng();
  } while (p > L && k < 7);
  return Math.max(0, k - 1);
}

function shuffleArray<T>(items: T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildTriviaQuestion(teams: NationalTeam[], seedNum: number): TriviaQuestion {
  const rng = createSeededRng(seedNum);
  const kindIdx = Math.floor(rng() * 5);

  if (kindIdx === 0) {
    // Crest & Flag recognition
    const pool = teams.filter((t) => t.league === 'A' || t.league === 'B');
    const target = pool[Math.floor(rng() * pool.length)] ?? teams[0];
    const distractors = shuffleArray(
      teams.filter((t) => t.id !== target.id && t.league === target.league),
      rng
    )
      .slice(0, 3)
      .map((t) => t.name);

    return {
      id: `flag-${target.id}-${seedNum}`,
      category: 'Crest & Flag ID',
      prompt: `Identify this UEFA nation (${target.group} · FIFA #${target.fifaRank}):`,
      flagCode: target.code,
      flagName: target.name,
      options: shuffleArray([target.name, ...distractors], rng),
      correctAnswer: target.name,
      fact: `${target.name} (${target.code}) competes in Group ${target.group} under ${target.manager}.`,
    };
  }

  if (kindIdx === 1) {
    // Head coach match
    const pool = teams.filter((t) => t.league === 'A' || t.league === 'B');
    const target = pool[Math.floor(rng() * pool.length)] ?? teams[0];
    const distractors = shuffleArray(
      teams.filter((t) => t.id !== target.id),
      rng
    )
      .slice(0, 3)
      .map((t) => t.name);

    return {
      id: `coach-${target.id}-${seedNum}`,
      category: 'Head Coach Desk',
      prompt: `Which UEFA national team is managed by ${target.manager}?`,
      options: shuffleArray([target.name, ...distractors], rng),
      correctAnswer: target.name,
      fact: `${target.manager} leads ${target.name} (${target.playingStyle}) with a ${target.managerWinPct}% win rate.`,
    };
  }

  if (kindIdx === 2) {
    // Stadium host
    const withStadium = teams
      .map((t) => ({ team: t, stadium: STADIUM_BY_ID.get(t.homeStadiumId) }))
      .filter((x): x is { team: NationalTeam; stadium: NonNullable<ReturnType<typeof STADIUM_BY_ID.get>> } => Boolean(x.stadium));
    const picked = withStadium[Math.floor(rng() * withStadium.length)] ?? withStadium[0];
    const distractors = shuffleArray(
      teams.filter((t) => t.id !== picked.team.id),
      rng
    )
      .slice(0, 3)
      .map((t) => t.name);

    return {
      id: `stadium-${picked.team.id}-${seedNum}`,
      category: 'Host Stadiums',
      prompt: `Which nation plays home Nations League matches at ${picked.stadium.name} (${picked.stadium.city})?`,
      options: shuffleArray([picked.team.name, ...distractors], rng),
      correctAnswer: picked.team.name,
      fact: `${picked.stadium.name} in ${picked.stadium.city} seats ${picked.stadium.capacity.toLocaleString()} supporters.`,
    };
  }

  if (kindIdx === 3) {
    // Historical Champions Vault
    const completed = HISTORICAL_EDITIONS.filter((e) => e.status === 'completed');
    const ed = completed[Math.floor(rng() * completed.length)] ?? completed[0];
    const champPool = ['Portugal', 'France', 'Spain', 'Netherlands', 'Croatia', 'Italy', 'England'];
    const distractors = shuffleArray(
      champPool.filter((n) => n !== ed.champion),
      rng
    ).slice(0, 3);

    return {
      id: `history-${ed.edition}-${seedNum}`,
      category: 'Trophy Vault',
      prompt: `Which nation lifted the UEFA Nations League trophy in the ${ed.edition} edition?`,
      options: shuffleArray([ed.champion, ...distractors], rng),
      correctAnswer: ed.champion,
      fact: `${ed.champion} defeated ${ed.runnerUp} (${ed.finalScore}) at ${ed.finalVenue}.`,
    };
  }

  // Captaincy Check
  const captainedTeams = teams
    .map((t) => ({ team: t, cap: getNationalCaptain(t.id) }))
    .filter((x) => Boolean(x.cap?.captain && x.cap.captaincyStatus === 'verified'));
  const chosen = captainedTeams[Math.floor(rng() * captainedTeams.length)] ?? captainedTeams[0];
  const captainName = chosen.cap?.captain ?? chosen.team.captain;
  const distractorCaps = shuffleArray(
    captainedTeams.filter((x) => x.team.id !== chosen.team.id),
    rng
  )
    .slice(0, 3)
    .map((x) => x.cap?.captain ?? x.team.captain);

  return {
    id: `cap-${chosen.team.id}-${seedNum}`,
    category: 'Captains Corner',
    prompt: `Who wears the captain's armband for ${chosen.team.name} in the 2026–27 cycle?`,
    flagCode: chosen.team.code,
    flagName: chosen.team.name,
    options: shuffleArray([captainName, ...distractorCaps], rng),
    correctAnswer: captainName,
    fact: `${captainName} leads ${chosen.team.name} in Group ${chosen.team.group}.`,
  };
}

export const FanArcadeSection: React.FC<FanArcadeSectionProps> = ({
  teams,
  fixtures,
  onSelectNation,
}) => {
  const [activeTab, setActiveTab] = useState<ArcadeTab>('spinner');
  const [progress, setProgress] = useState<FanArcadeProgress>(() => loadProgress());
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(() => matchdaySfx.isEnabled());
  const [soundEdition, setSoundEdition] = useState<SoundEdition>(() => matchdaySfx.getEdition());
  const [activePadSfx, setActivePadSfx] = useState<MatchdaySfxKind | null>(null);
  const [songState, setSongState] = useState<StadiumSongState>(() => stadiumSongPlayer.getState());
  const padTimerRef = useRef<number | null>(null);

  // Tab 1: Matchup Spinner & Highlight Sim state
  const [homeId, setHomeId] = useState<string>('esp');
  const [awayId, setAwayId] = useState<string>('fra');
  const [isSpinning, setIsSpinning] = useState(false);
  const [userPick, setUserPick] = useState<PredictionPick | null>(null);
  const [simRunning, setSimRunning] = useState(false);
  const [simMinute, setSimMinute] = useState(0);
  const [simHighlights, setSimHighlights] = useState<HighlightStep[]>([]);
  const [simOutcome, setSimOutcome] = useState<{
    homeGoals: number;
    awayGoals: number;
    predictionMatched: boolean | null;
  } | null>(null);

  // Tab 2: Trivia Blitz state
  const [blitzTimed, setBlitzTimed] = useState<boolean>(true);
  const [blitzSecondsLeft, setBlitzSecondsLeft] = useState<number>(60);
  const [blitzRunning, setBlitzRunning] = useState<boolean>(false);
  const [quizSeed, setQuizSeed] = useState<number>(() => 9012);
  const [quizScore, setQuizScore] = useState<number>(0);
  const [quizStreak, setQuizStreak] = useState<number>(0);
  const [quizAnswered, setQuizAnswered] = useState<number>(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);

  // Tab 3: Fan Pulse & Stadium Roar state
  const [decibels, setDecibels] = useState<number>(78);
  const [roarBursts, setRoarBursts] = useState<RoarBurst[]>([]);
  const burstCounterRef = useRef<number>(0);
  const spinIntervalRef = useRef<number | null>(null);
  const simIntervalRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // ignore storage errors
    }
  }, [progress]);

  useEffect(() => {
    const unsub = stadiumSongPlayer.subscribe(setSongState);
    return () => {
      unsub();
      stadiumSongPlayer.stop();
      if (spinIntervalRef.current) window.clearInterval(spinIntervalRef.current);
      if (simIntervalRef.current) window.clearInterval(simIntervalRef.current);
      if (padTimerRef.current) window.clearTimeout(padTimerRef.current);
    };
  }, []);

  // Decibel gradual cooldown + Blitz countdown
  useEffect(() => {
    const t = window.setInterval(() => {
      setDecibels((prev) => (prev > 76 ? Math.max(76, prev - 2) : prev));
    }, 850);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    if (!blitzTimed || !blitzRunning) return;
    if (blitzSecondsLeft <= 0) {
      setBlitzRunning(false);
      matchdaySfx.play('whistle');
      return;
    }
    const timer = window.setTimeout(() => {
      setBlitzSecondsLeft((s) => s - 1);
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [blitzTimed, blitzRunning, blitzSecondsLeft]);

  const homeTeam = TEAM_BY_ID.get(homeId) ?? teams[0];
  const awayTeam =
    TEAM_BY_ID.get(awayId) ?? teams.find((t) => t.id !== homeTeam.id) ?? teams[1];
  const clashStadium = STADIUM_BY_ID.get(homeTeam.homeStadiumId);
  const clashOdds = useMemo(
    () => computeMatchProbabilities(homeTeam, awayTeam),
    [homeTeam, awayTeam]
  );

  const currentQuestion = useMemo(
    () => buildTriviaQuestion(teams, quizSeed),
    [teams, quizSeed]
  );

  const featuredPollFixtures = useMemo(() => {
    const scheduled = fixtures.filter((f) => f.league === 'A' && f.status === 'scheduled');
    if (scheduled.length >= 3) return scheduled.slice(0, 3);
    return fixtures.filter((f) => f.league === 'A').slice(0, 3);
  }, [fixtures]);

  const backedTeam = TEAM_BY_ID.get(progress.backedTeamId) ?? teams[0];
  const backedColors = getNationalTeamColors(backedTeam.id);
  const backedSoundscape = useMemo(() => getNationSoundscape(backedTeam.id), [backedTeam.id]);

  useEffect(() => {
    stadiumSongPlayer.setNation(backedTeam.id);
  }, [backedTeam.id]);

  const toggleSfx = () => {
    const next = !sfxEnabled;
    setSfxEnabled(next);
    matchdaySfx.setEnabled(next);
    if (!next) {
      stadiumSongPlayer.stop();
    } else {
      matchdaySfx.play('click');
    }
  };

  const handleSelectEdition = (nextEdition: SoundEdition) => {
    setSoundEdition(nextEdition);
    matchdaySfx.setEdition(nextEdition);
    matchdaySfx.play('click');
  };

  const handleToggleSong = (targetId?: StadiumSongId) => {
    const songIdToUse = targetId ?? songState.songId;
    if (!sfxEnabled) {
      setSfxEnabled(true);
      matchdaySfx.setEnabled(true);
    }
    if (songState.isPlaying && (!targetId || targetId === songState.songId)) {
      stadiumSongPlayer.pause();
    } else {
      stadiumSongPlayer.play(songIdToUse, backedTeam.id, soundEdition);
      setDecibels((d) => Math.min(118, Math.max(d, 94)));
    }
  };

  const resetClashOutput = () => {
    if (simIntervalRef.current) {
      window.clearInterval(simIntervalRef.current);
      simIntervalRef.current = null;
    }
    setSimRunning(false);
    setSimMinute(0);
    setSimHighlights([]);
    setSimOutcome(null);
  };

  const spinClash = (mode: 'random' | 'rivalry' | 'leagueA' | 'upset') => {
    if (isSpinning || simRunning) return;
    resetClashOutput();
    setUserPick(null);
    setIsSpinning(true);

    let targetHome = teams[0].id;
    let targetAway = teams[1].id;

    if (mode === 'rivalry' && INTERNATIONAL_RIVALRIES.length > 0) {
      const riv =
        INTERNATIONAL_RIVALRIES[Math.floor(Math.random() * INTERNATIONAL_RIVALRIES.length)];
      targetHome = riv.teamAId;
      targetAway = riv.teamBId;
    } else if (mode === 'leagueA') {
      const leagueATeams = teams.filter((t) => t.league === 'A');
      const a = leagueATeams[Math.floor(Math.random() * leagueATeams.length)];
      const others = leagueATeams.filter((t) => t.id !== a.id);
      const b = others[Math.floor(Math.random() * others.length)];
      targetHome = a.id;
      targetAway = b.id;
    } else if (mode === 'upset') {
      const giants = teams.filter((t) => t.league === 'A');
      const underdogs = teams.filter((t) => t.league === 'C' || t.league === 'D');
      targetHome = giants[Math.floor(Math.random() * giants.length)]?.id ?? 'esp';
      targetAway = underdogs[Math.floor(Math.random() * underdogs.length)]?.id ?? 'geo';
    } else {
      const a = teams[Math.floor(Math.random() * teams.length)];
      const others = teams.filter((t) => t.id !== a.id);
      const b = others[Math.floor(Math.random() * others.length)];
      targetHome = a.id;
      targetAway = b.id;
    }

    let ticks = 0;
    spinIntervalRef.current = window.setInterval(() => {
      ticks += 1;
      matchdaySfx.play('spin');
      if (ticks < 8) {
        const r1 = teams[Math.floor(Math.random() * teams.length)];
        const r2 = teams[Math.floor(Math.random() * teams.length)];
        setHomeId(r1.id);
        setAwayId(r2.id === r1.id ? teams[(teams.indexOf(r1) + 1) % teams.length].id : r2.id);
      } else {
        if (spinIntervalRef.current) {
          window.clearInterval(spinIntervalRef.current);
          spinIntervalRef.current = null;
        }
        setHomeId(targetHome);
        setAwayId(targetAway);
        setIsSpinning(false);
        matchdaySfx.play('click');
      }
    }, 75);
  };

  const runInstantHighlightClash = () => {
    if (simRunning || isSpinning) return;
    resetClashOutput();
    setSimRunning(true);
    matchdaySfx.play('whistle');

    const seed = Math.floor(Date.now() % 100000) + homeTeam.eloRating + awayTeam.eloRating;
    const rng = createSeededRng(seed);
    const hg = samplePoissonGoals(clashOdds.expectedHomeGoals, rng);
    const ag = samplePoissonGoals(clashOdds.expectedAwayGoals, rng);

    const goals = generateMatchGoalEvents(
      `arcade-${homeTeam.id}-${awayTeam.id}-${seed}`,
      homeTeam.id,
      awayTeam.id,
      hg,
      ag
    );

    const steps: HighlightStep[] = [
      {
        minute: 1,
        text: `Kick-off at ${clashStadium?.name ?? `${homeTeam.name} National Arena`}!`,
        kind: 'kickoff',
      },
    ];

    const chanceMin1 = 14 + Math.floor(rng() * 14);
    const chanceMin2 = 52 + Math.floor(rng() * 16);
    const cardMin = 36 + Math.floor(rng() * 34);

    steps.push({
      minute: chanceMin1,
      text: `${homeTeam.name} test the crossbar from 20 yards out!`,
      kind: 'chance',
      side: 'home',
    });

    steps.push({
      minute: cardMin,
      text: `Tactical yellow card shown as ${awayTeam.name} break up a counter-attack.`,
      kind: 'card',
      side: 'away',
    });

    steps.push({
      minute: chanceMin2,
      text: `Sharp diving save denies ${awayTeam.name} on the break.`,
      kind: 'chance',
      side: 'away',
    });

    for (const g of goals) {
      const scoringTeam = g.teamSide === 'home' ? homeTeam.name : awayTeam.name;
      const suffix = g.goalType === 'pen' ? ' (pen)' : '';
      steps.push({
        minute: Math.min(90, Math.max(2, Math.round(g.minuteSort))),
        text: `GOAL ${scoringTeam}! ${g.playerName}${suffix} finds the net (${g.minute})`,
        kind: 'goal',
        side: g.teamSide,
      });
    }

    steps.push({
      minute: 90,
      text: `Full-time whistle! Final score: ${homeTeam.name} ${hg} – ${ag} ${awayTeam.name}.`,
      kind: 'fulltime',
    });

    const sortedSteps = steps.sort((a, b) => a.minute - b.minute);
    let idx = 0;

    simIntervalRef.current = window.setInterval(() => {
      if (idx >= sortedSteps.length) {
        if (simIntervalRef.current) {
          window.clearInterval(simIntervalRef.current);
          simIntervalRef.current = null;
        }
        setSimRunning(false);
        const actualOutcome: PredictionPick = hg > ag ? 'HOME' : hg < ag ? 'AWAY' : 'DRAW';
        const matched = userPick ? userPick === actualOutcome : null;

        if (matched === true) {
          matchdaySfx.play('goal', actualOutcome === 'AWAY' ? awayTeam.id : homeTeam.id, soundEdition);
        } else {
          matchdaySfx.play('whistle');
        }

        setSimOutcome({
          homeGoals: hg,
          awayGoals: ag,
          predictionMatched: matched,
        });

        setProgress((prev) => {
          const nextStreak =
            matched === true
              ? prev.predictionStreak + 1
              : matched === false
              ? 0
              : prev.predictionStreak;
          return {
            ...prev,
            xp: prev.xp + (matched === true ? 35 : 10),
            predictionStreak: nextStreak,
            bestPredictionStreak: Math.max(prev.bestPredictionStreak, nextStreak),
          };
        });
        return;
      }

      const step = sortedSteps[idx];
      idx += 1;
      setSimMinute(step.minute);
      setSimHighlights((prev) => [...prev, step]);
      if (step.kind === 'goal') {
        matchdaySfx.play('goal', step.side === 'away' ? awayTeam.id : homeTeam.id, soundEdition);
      }
    }, 340);
  };

  const handleAnswerQuiz = (option: string) => {
    if (selectedAnswer !== null) return;
    if (blitzTimed && !blitzRunning && blitzSecondsLeft <= 0) return;

    if (blitzTimed && !blitzRunning) {
      setBlitzRunning(true);
    }

    setSelectedAnswer(option);
    const isCorrect = option === currentQuestion.correctAnswer;
    setQuizAnswered((n) => n + 1);

    if (isCorrect) {
      matchdaySfx.play('correct');
      const nextStreak = quizStreak + 1;
      const multiplier = Math.min(4, 1 + Math.floor(nextStreak / 2));
      const pts = 10 * multiplier;
      const nextScore = quizScore + pts;
      setQuizStreak(nextStreak);
      setQuizScore(nextScore);
      setProgress((prev) => ({
        ...prev,
        xp: prev.xp + pts,
        quizBestScore: Math.max(prev.quizBestScore, nextScore),
        quizBestStreak: Math.max(prev.quizBestStreak, nextStreak),
      }));
    } else {
      matchdaySfx.play('wrong');
      setQuizStreak(0);
    }
  };

  const handleNextQuestion = () => {
    setSelectedAnswer(null);
    setQuizSeed((s) => s + 173 + Math.floor(Math.random() * 97));
  };

  const handleResetQuizSession = () => {
    setQuizScore(0);
    setQuizStreak(0);
    setQuizAnswered(0);
    setSelectedAnswer(null);
    setBlitzSecondsLeft(60);
    setBlitzRunning(blitzTimed);
    setQuizSeed((s) => s + 311);
    matchdaySfx.play('whistle');
  };

  const handleSendCheer = (
    label: string,
    boostDb: number,
    sfxKind: MatchdaySfxKind = 'cheer'
  ) => {
    if (!sfxEnabled) {
      setSfxEnabled(true);
      matchdaySfx.setEnabled(true);
    }
    matchdaySfx.play(sfxKind, backedTeam.id, soundEdition);
    setActivePadSfx(sfxKind);
    if (padTimerRef.current) window.clearTimeout(padTimerRef.current);
    padTimerRef.current = window.setTimeout(() => setActivePadSfx(null), 1550);

    setDecibels((d) => Math.min(118, d + boostDb));
    burstCounterRef.current += 1;
    const id = burstCounterRef.current;
    const xPct = 14 + Math.floor(Math.random() * 72);
    const color = backedColors.accent;
    setRoarBursts((prev) => [
      ...prev.slice(-9),
      { id, label: `${backedTeam.code} · ${label}`, xPct, color },
    ]);
    setProgress((prev) => ({
      ...prev,
      xp: prev.xp + 2,
      cheersSent: prev.cheersSent + 1,
    }));
  };

  const handleVoteFixture = (fixtureId: string, pick: PredictionPick) => {
    matchdaySfx.play('click');
    setProgress((prev) => ({
      ...prev,
      xp: prev.votesByFixture[fixtureId] ? prev.xp : prev.xp + 10,
      votesByFixture: {
        ...prev.votesByFixture,
        [fixtureId]: pick,
      },
    }));
  };

  const roarStageLabel =
    decibels >= 110
      ? 'Deafening Finals Roar'
      : decibels >= 96
      ? 'Electric Stadium Wave'
      : decibels >= 84
      ? 'Rising Crowd Chant'
      : 'Pre-Match Atmosphere';

  return (
    <section
      data-testid="fan-arcade-section"
      aria-label="Interactive Matchday Fan Arcade"
      className="unl-glass rounded-2xl border border-slate-200 dark:border-sky-400/25 overflow-hidden"
    >
      {/* Header Bar */}
      <div className="px-5 py-4 border-b border-slate-200 dark:border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Gamepad2 className="w-5 h-5 text-blue-600 dark:text-sky-300" />
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-wide">
              Matchday Fan Arcade &amp; Interactive Arena
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            <span>Backing:</span>
            <button
              type="button"
              onClick={() => onSelectNation(backedTeam.id)}
              className="inline-flex items-center gap-1.5 font-semibold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-sky-300 cursor-pointer"
            >
              <NationalFlag code={backedTeam.code} shape="diamond" size="xs" />
              <span>{backedTeam.name}</span>
            </button>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-amber-600 dark:text-[#F5B800] font-semibold">
              {progress.xp} Fan XP
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              Best Clash Streak {progress.bestPredictionStreak}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              Quiz Record {progress.quizBestScore}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Fan Arcade Modes"
            className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 gap-1"
          >
            {[
              { id: 'spinner' as const, label: 'Matchup Spinner', icon: Dices },
              { id: 'trivia' as const, label: 'Trivia Blitz', icon: Sparkles },
              { id: 'pulse' as const, label: 'Fan Pulse & Roar', icon: Megaphone },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`fan-arcade-tab-${tab.id}`}
                  onClick={() => {
                    setActiveTab(tab.id);
                    matchdaySfx.play('click');
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'unl-active-tab text-white'
                      : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={toggleSfx}
            aria-pressed={sfxEnabled}
            title={sfxEnabled ? 'Mute matchday sound effects' : 'Enable matchday sound effects'}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-white/12 bg-slate-100 dark:bg-[#0a1024] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 dark:hover:border-sky-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {sfxEnabled ? (
              <Volume2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 text-slate-400" />
            )}
            <span>{sfxEnabled ? 'SFX On' : 'SFX Muted'}</span>
          </button>
        </div>
      </div>

      {/* Mode Content */}
      <div className="p-5">
        <AnimatePresence mode="wait">
          {activeTab === 'spinner' && (
            <motion.div
              key="arcade-spinner"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start"
            >
              {/* Left: Spin Reels + Matchup Controls */}
              <div className="xl:col-span-7 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      data-testid="spin-random-clash-btn"
                      onClick={() => spinClash('random')}
                      disabled={isSpinning || simRunning}
                      className="unl-active-tab inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
                    >
                      <Dices className={`w-4 h-4 ${isSpinning ? 'animate-spin' : ''}`} />
                      <span>{isSpinning ? 'Spinning Nations...' : 'Spin Random Clash'}</span>
                    </button>
                    {[
                      { id: 'rivalry' as const, label: 'Derby Rivalry' },
                      { id: 'leagueA' as const, label: 'League A Giants' },
                      { id: 'upset' as const, label: 'David vs Goliath' },
                    ].map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => spinClash(preset.id)}
                        disabled={isSpinning || simRunning}
                        className="px-3 py-2 rounded-xl border border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-[#0a1024] text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-blue-500 dark:hover:border-sky-400 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                  <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    Streak: <strong className="text-amber-600 dark:text-[#F5B800]">{progress.predictionStreak}</strong>
                  </span>
                </div>

                {/* Matchup Faceoff Stage */}
                <div className="rounded-xl bg-slate-50 dark:bg-[#081026] border border-slate-200 dark:border-white/10 p-5 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-11 gap-4 items-center">
                    {/* Home Reel */}
                    <button
                      type="button"
                      onClick={() => onSelectNation(homeTeam.id)}
                      className="sm:col-span-4 flex flex-col items-center text-center gap-2 p-3 rounded-xl hover:bg-white dark:hover:bg-white/[0.04] transition-colors cursor-pointer"
                    >
                      <motion.div
                        key={homeTeam.id}
                        initial={{ scale: 0.88, opacity: 0.5 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ duration: 0.14 }}
                      >
                        <NationalFlag code={homeTeam.code} name={homeTeam.name} shape="diamond" size="lg" />
                      </motion.div>
                      <div className="font-display text-xl font-bold text-slate-900 dark:text-white leading-tight">
                        {homeTeam.name}
                      </div>
                      <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        {homeTeam.group} · Elo {homeTeam.eloRating}
                      </div>
                    </button>

                    {/* Score / VS Centerpiece */}
                    <div className="sm:col-span-3 flex flex-col items-center justify-center text-center gap-1.5">
                      <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        {simRunning ? `Live ${simMinute}'` : simOutcome ? 'Full Time (Sim)' : 'Match Preview'}
                      </div>
                      {simOutcome ? (
                        <motion.div
                          initial={{ scale: 0.85, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          className="font-mono tabular-nums text-3xl font-extrabold text-slate-900 dark:text-white"
                        >
                          {simOutcome.homeGoals} – {simOutcome.awayGoals}
                        </motion.div>
                      ) : (
                        <div className="font-display text-3xl font-bold text-blue-600 dark:text-sky-300">
                          VS
                        </div>
                      )}
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-full">
                        {clashStadium ? `${clashStadium.name}` : homeTeam.name}
                      </div>
                    </div>

                    {/* Away Reel */}
                    <button
                      type="button"
                      onClick={() => onSelectNation(awayTeam.id)}
                      className="sm:col-span-4 flex flex-col items-center text-center gap-2 p-3 rounded-xl hover:bg-white dark:hover:bg-white/[0.04] transition-colors cursor-pointer"
                    >
                      <motion.div
                        key={awayTeam.id}
                        initial={{ scale: 0.88, opacity: 0.5 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ duration: 0.14 }}
                      >
                        <NationalFlag code={awayTeam.code} name={awayTeam.name} shape="diamond" size="lg" />
                      </motion.div>
                      <div className="font-display text-xl font-bold text-slate-900 dark:text-white leading-tight">
                        {awayTeam.name}
                      </div>
                      <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        {awayTeam.group} · Elo {awayTeam.eloRating}
                      </div>
                    </button>
                  </div>

                  {/* Win Probability Strip */}
                  <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-white/10">
                    <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-300">
                      <span>{homeTeam.code} {clashOdds.homeWinPct}%</span>
                      <span>Draw {clashOdds.drawPct}%</span>
                      <span>{awayTeam.code} {clashOdds.awayWinPct}%</span>
                    </div>
                    <div className="h-2 rounded-full overflow-hidden flex bg-slate-200 dark:bg-slate-800">
                      <div
                        className="h-full transition-all duration-300"
                        style={{
                          width: `${clashOdds.homeWinPct}%`,
                          backgroundColor: getNationalTeamColors(homeTeam.id).accent,
                        }}
                      />
                      <div
                        className="h-full bg-slate-400 dark:bg-slate-600 transition-all duration-300"
                        style={{ width: `${clashOdds.drawPct}%` }}
                      />
                      <div
                        className="h-full transition-all duration-300"
                        style={{
                          width: `${clashOdds.awayWinPct}%`,
                          backgroundColor: getNationalTeamColors(awayTeam.id).accent,
                        }}
                      />
                    </div>
                  </div>

                  {/* Prediction Pick + Kick Off */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-white/10">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-medium text-slate-600 dark:text-slate-300 mr-1">
                        Your Call:
                      </span>
                      {(
                        [
                          { id: 'HOME', label: `${homeTeam.code} Win` },
                          { id: 'DRAW', label: 'Draw' },
                          { id: 'AWAY', label: `${awayTeam.code} Win` },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={simRunning}
                          onClick={() => {
                            setUserPick(opt.id);
                            matchdaySfx.play('click');
                          }}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                            userPick === opt.id
                              ? 'bg-[#F5B800] text-[#091026]'
                              : 'bg-white dark:bg-[#101938] border border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-200 hover:border-blue-500'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      data-testid="kickoff-instant-clash-btn"
                      onClick={runInstantHighlightClash}
                      disabled={isSpinning || simRunning}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>{simRunning ? 'Match in Progress...' : 'Kick Off 90-Min Highlights'}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Right: Live Highlight Feed */}
              <div className="xl:col-span-5 rounded-xl bg-slate-50 dark:bg-[#081026] border border-slate-200 dark:border-white/10 p-4 space-y-3 min-h-[270px] flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-2.5">
                    <span className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Zap className="w-4 h-4 text-amber-500" />
                      Simulated Match Highlights
                    </span>
                    <span className="font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
                      {simMinute}&apos; / 90&apos;
                    </span>
                  </div>

                  {simHighlights.length === 0 ? (
                    <div className="py-10 text-center space-y-2">
                      <p className="text-xs text-slate-600 dark:text-slate-300 max-w-xs mx-auto">
                        Pick your winner above and hit <strong>Kick Off 90-Min Highlights</strong> for a rapid simulated play-by-play.
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Correct calls award +35 Fan XP and build your prediction streak.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                      {simHighlights.map((item, idx) => (
                        <motion.div
                          key={`${item.minute}-${idx}`}
                          initial={{ opacity: 0, x: -6 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ duration: 0.16 }}
                          className={`flex items-start gap-2.5 text-xs py-1.5 px-2.5 rounded-lg ${
                            item.kind === 'goal'
                              ? 'bg-emerald-500/12 text-emerald-900 dark:text-emerald-200 font-semibold'
                              : item.kind === 'fulltime'
                              ? 'bg-blue-500/12 text-blue-900 dark:text-sky-200 font-semibold'
                              : 'text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          <span className="font-mono tabular-nums font-bold w-8 shrink-0">
                            {item.minute}&apos;
                          </span>
                          <span>{item.text}</span>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </div>

                {simOutcome && (
                  <div
                    className={`mt-2 px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-between gap-2 ${
                      simOutcome.predictionMatched === true
                        ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
                        : simOutcome.predictionMatched === false
                        ? 'bg-rose-500/15 text-rose-800 dark:text-rose-300'
                        : 'bg-slate-200/70 dark:bg-white/10 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <span>
                      {simOutcome.predictionMatched === true
                        ? 'Spot-on prediction! +35 Fan XP earned'
                        : simOutcome.predictionMatched === false
                        ? 'Missed the call — +10 Fan XP for playing'
                        : 'Simulated full-time! +10 Fan XP earned'}
                    </span>
                    <button
                      type="button"
                      onClick={() => spinClash('random')}
                      className="underline cursor-pointer shrink-0"
                    >
                      Spin Next
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {activeTab === 'trivia' && (
            <motion.div
              key="arcade-trivia"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start"
            >
              {/* Left: Question Stage */}
              <div className="xl:col-span-8 rounded-xl bg-slate-50 dark:bg-[#081026] border border-slate-200 dark:border-white/10 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-white/10">
                  <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                    <span className="font-semibold text-blue-700 dark:text-sky-300">
                      {currentQuestion.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      Answered {quizAnswered}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums text-amber-600 dark:text-[#F5B800] font-semibold">
                      Combo ×{Math.min(4, 1 + Math.floor(quizStreak / 2))}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const next = !blitzTimed;
                        setBlitzTimed(next);
                        setBlitzSecondsLeft(60);
                        setBlitzRunning(false);
                      }}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-white/12 bg-white dark:bg-[#101938] text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Clock className="w-3.5 h-3.5 text-sky-500" />
                      <span>{blitzTimed ? `60s Blitz (${blitzSecondsLeft}s)` : 'Untimed Mode'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleResetQuizSession}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-white/12 bg-white dark:bg-[#101938] text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Restart</span>
                    </button>
                  </div>
                </div>

                {blitzTimed && blitzSecondsLeft <= 0 ? (
                  <div className="py-8 text-center space-y-3">
                    <Trophy className="w-10 h-10 text-[#F5B800] mx-auto" />
                    <div className="font-display text-3xl font-bold text-slate-900 dark:text-white">
                      Full-Time Whistle! Score: <span className="font-mono tabular-nums">{quizScore}</span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      You answered {quizAnswered} questions in 60 seconds. Personal best: {progress.quizBestScore}.
                    </p>
                    <button
                      type="button"
                      onClick={handleResetQuizSession}
                      className="unl-active-tab px-5 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer"
                    >
                      Play Another 60s Blitz
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                      {currentQuestion.flagCode && (
                        <div className="shrink-0 p-3 rounded-xl bg-white dark:bg-[#101938] border border-slate-200 dark:border-white/12 inline-flex items-center justify-center self-start">
                          <NationalFlag
                            code={currentQuestion.flagCode}
                            name={currentQuestion.flagName}
                            shape="diamond"
                            size="lg"
                          />
                        </div>
                      )}
                      <h3 className="font-display text-2xl font-bold text-slate-900 dark:text-white leading-snug">
                        {currentQuestion.prompt}
                      </h3>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {currentQuestion.options.map((opt) => {
                        const isPicked = selectedAnswer === opt;
                        const isRight = opt === currentQuestion.correctAnswer;
                        let styleClass =
                          'bg-white dark:bg-[#101938] border-slate-200 dark:border-white/12 text-slate-900 dark:text-white hover:border-blue-500 dark:hover:border-sky-400';

                        if (selectedAnswer !== null) {
                          if (isRight) {
                            styleClass =
                              'bg-emerald-500/15 border-emerald-500 text-emerald-900 dark:text-emerald-200 font-semibold';
                          } else if (isPicked) {
                            styleClass =
                              'bg-rose-500/15 border-rose-500 text-rose-900 dark:text-rose-200';
                          } else {
                            styleClass =
                              'bg-white/60 dark:bg-[#101938]/50 border-slate-200 dark:border-white/8 text-slate-400';
                          }
                        }

                        return (
                          <button
                            key={opt}
                            type="button"
                            disabled={selectedAnswer !== null}
                            onClick={() => handleAnswerQuiz(opt)}
                            className={`px-4 py-3 rounded-xl border text-left text-sm transition-all flex items-center justify-between gap-2 cursor-pointer disabled:cursor-default ${styleClass}`}
                          >
                            <span>{opt}</span>
                            {selectedAnswer !== null && isRight && (
                              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                            )}
                            {selectedAnswer !== null && isPicked && !isRight && (
                              <XCircle className="w-4 h-4 text-rose-500 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {selectedAnswer !== null && (
                      <motion.div
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="pt-2 border-t border-slate-200 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <p className="text-xs text-slate-700 dark:text-slate-300">
                          {currentQuestion.fact}
                        </p>
                        <button
                          type="button"
                          onClick={handleNextQuestion}
                          className="unl-active-tab px-4 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
                        >
                          Next Question →
                        </button>
                      </motion.div>
                    )}
                  </>
                )}
              </div>

              {/* Right: Live Session Scoreboard */}
              <div className="xl:col-span-4 rounded-xl bg-slate-50 dark:bg-[#081026] border border-slate-200 dark:border-white/10 p-5 space-y-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                  <Award className="w-4 h-4 text-[#F5B800]" />
                  <span>Quiz Session Scoreboard</span>
                </div>

                <div className="grid grid-cols-2 gap-3 font-mono tabular-nums">
                  <div className="p-3 rounded-lg bg-white dark:bg-[#101938] border border-slate-200 dark:border-white/10">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">Run Score</div>
                    <div className="text-2xl font-bold text-slate-900 dark:text-white">{quizScore}</div>
                  </div>
                  <div className="p-3 rounded-lg bg-white dark:bg-[#101938] border border-slate-200 dark:border-white/10">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">Live Streak</div>
                    <div className="text-2xl font-bold text-amber-600 dark:text-[#F5B800]">{quizStreak}</div>
                  </div>
                  <div className="p-3 rounded-lg bg-white dark:bg-[#101938] border border-slate-200 dark:border-white/10">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">Best Score</div>
                    <div className="text-xl font-bold text-emerald-700 dark:text-emerald-400">
                      {progress.quizBestScore}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-white dark:bg-[#101938] border border-slate-200 dark:border-white/10">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">Best Streak</div>
                    <div className="text-xl font-bold text-blue-600 dark:text-sky-300">
                      {progress.quizBestStreak}
                    </div>
                  </div>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Every question is generated from verified 2026–27 UEFA Nations League coaches, host stadiums, captains, flags, and trophy archives.
                </p>
              </div>
            </motion.div>
          )}

          {activeTab === 'pulse' && (
            <motion.div
              key="arcade-pulse"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start"
            >
              {/* Left: Backed Nation & Stadium Roar Meter */}
              <div className="xl:col-span-5 rounded-xl bg-slate-50 dark:bg-[#081026] border border-slate-200 dark:border-white/10 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                    <Shield className="w-4 h-4 text-blue-600 dark:text-sky-300" />
                    <span>Your Backed Nation &amp; Crowd Roar</span>
                  </div>
                  <select
                    aria-label="Choose your backed UEFA nation"
                    value={backedTeam.id}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setProgress((prev) => ({ ...prev, backedTeamId: nextId }));
                      matchdaySfx.play('click');
                    }}
                    className="bg-white dark:bg-[#101938] border border-slate-300 dark:border-white/15 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:text-white"
                  >
                    {[...teams]
                      .sort((a, b) => a.name.localeCompare(b.name))
                      .map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name} ({t.code})
                        </option>
                      ))}
                  </select>
                </div>

                {/* Acoustic Engine Edition Selector: FIFA 26 World Cup Bowl vs UEFA Nations Terrace */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white dark:bg-[#0d1633] border border-slate-200 dark:border-white/10 px-3 py-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-sky-300">
                      Stadium Sound Engine
                    </span>
                    <div
                      className="flex items-end gap-0.5 h-3.5"
                      aria-hidden="true"
                      title="Live Stadium Waveform"
                    >
                      {[0.45, 0.85, 0.65, 1.0, 0.55].map((h, i) => {
                        const isAudioActive = Boolean(activePadSfx) || songState.isPlaying;
                        return (
                          <motion.span
                            key={i}
                            className="w-1 rounded-full"
                            style={{
                              backgroundColor: isAudioActive ? backedColors.accent : '#64748b',
                              height: '100%',
                              transformOrigin: 'bottom',
                            }}
                            animate={
                              isAudioActive
                                ? { scaleY: [0.3, h, 0.45, 1, 0.35] }
                                : { scaleY: 0.28 }
                            }
                            transition={
                              isAudioActive
                                ? { duration: 0.45, repeat: Infinity, delay: i * 0.08 }
                                : { duration: 0.2 }
                            }
                          />
                        );
                      })}
                    </div>
                  </div>
                  <div className="inline-flex items-center rounded-md bg-slate-100 dark:bg-[#070d22] p-0.5 border border-slate-200 dark:border-white/10">
                    {(
                      [
                        { id: 'fifa26', label: 'FIFA 26 Bowl' },
                        { id: 'unl', label: 'UEFA Terrace' },
                      ] as const
                    ).map((ed) => {
                      const active = soundEdition === ed.id;
                      return (
                        <button
                          key={ed.id}
                          type="button"
                          onClick={() => handleSelectEdition(ed.id)}
                          className={`px-2 py-1 rounded text-[10px] font-mono font-bold transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#2B8CE5] text-white shadow-sm'
                              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          {ed.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Live Interactive Stadium Atmosphere Stage */}
                <div
                  className="relative h-48 rounded-xl overflow-hidden border border-slate-300 dark:border-white/15 p-4 flex flex-col justify-between"
                  style={{ background: backedColors.gradient }}
                >
                  <div className="absolute inset-0 bg-[#070d1f]/60" />

                  <AnimatePresence>
                    {roarBursts.map((b) => (
                      <motion.span
                        key={b.id}
                        initial={{ opacity: 0.95, y: 120, scale: 0.85 }}
                        animate={{ opacity: 0, y: 10, scale: 1.15 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 1.05, ease: 'easeOut' }}
                        style={{ left: `${b.xPct}%` }}
                        className="absolute top-0 z-20 -translate-x-1/2 text-xs font-bold text-white bg-black/55 px-2.5 py-1 rounded-lg pointer-events-none whitespace-nowrap"
                      >
                        {b.label}
                      </motion.span>
                    ))}
                  </AnimatePresence>

                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <NationalFlag code={backedTeam.code} shape="diamond" size="md" />
                      <div className="min-w-0">
                        <div className="font-display text-2xl font-bold text-white leading-none truncate">
                          {backedTeam.name}
                        </div>
                        <div className="text-[11px] text-sky-200 font-medium mt-1 truncate">
                          {backedSoundscape.supporterGroup} · {roarStageLabel}
                        </div>
                      </div>
                    </div>
                    <div className="text-right font-mono tabular-nums shrink-0">
                      <div className="text-2xl font-extrabold text-white">{decibels} dB</div>
                      <div className="text-[11px] text-slate-200">{progress.cheersSent} cheers</div>
                    </div>
                  </div>

                  {/* Nation Sound Culture Caption + Decibel Bar */}
                  <div className="relative z-10 space-y-2">
                    <div className="rounded-lg bg-black/40 border border-white/15 px-2.5 py-1.5 text-[11px] text-slate-100 flex flex-col gap-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-amber-300 font-bold truncate">
                          {backedSoundscape.signatureInstrument}
                        </span>
                        <span className="font-mono text-[9px] text-sky-200 uppercase shrink-0">
                          {soundEdition === 'fifa26' ? 'FIFA 26 Arena' : 'UNL Europe'}
                        </span>
                      </div>
                      <span className="text-[11px] text-white/95 truncate">
                        {soundEdition === 'fifa26' && backedSoundscape.fifa26Anthem
                          ? backedSoundscape.fifa26Anthem
                          : backedSoundscape.chantPhrase}
                      </span>
                    </div>

                    <div className="h-2.5 rounded-full bg-black/45 overflow-hidden">
                      <motion.div
                        className="h-full rounded-full bg-gradient-to-r from-sky-400 via-emerald-400 to-amber-400"
                        animate={{ width: `${Math.min(100, Math.max(12, ((decibels - 70) / 48) * 100))}%` }}
                        transition={{ duration: 0.22 }}
                      />
                    </div>
                  </div>
                </div>

                {/* Nation-Specific Cheer Pad Buttons */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    {
                      label: 'Stadium Cheer',
                      sub: backedSoundscape.cheerTag,
                      boost: 7,
                      sfx: 'cheer' as const,
                      icon: Megaphone,
                    },
                    {
                      label: 'Goal Horn',
                      sub: backedSoundscape.hornTag,
                      boost: 10,
                      sfx: 'horn' as const,
                      icon: Flame,
                    },
                    {
                      label: 'Trophy Clap',
                      sub: backedSoundscape.clapTag,
                      boost: 6,
                      sfx: 'clap' as const,
                      icon: Trophy,
                    },
                    {
                      label: 'Flag Wave',
                      sub: backedSoundscape.waveTag,
                      boost: 5,
                      sfx: 'wave' as const,
                      icon: Sparkles,
                    },
                  ].map((btn) => {
                    const Icon = btn.icon;
                    const isPlayingPad = activePadSfx === btn.sfx;
                    return (
                      <motion.button
                        key={btn.label}
                        type="button"
                        whileTap={{ scale: 0.94 }}
                        onClick={() => handleSendCheer(btn.sub, btn.boost, btn.sfx)}
                        className={`flex flex-col items-center justify-center gap-0.5 py-2.5 px-2 rounded-xl border text-xs font-semibold cursor-pointer transition-all ${
                          isPlayingPad
                            ? 'bg-blue-600/15 dark:bg-sky-500/20 border-blue-500 dark:border-sky-400 text-blue-900 dark:text-white shadow-[0_0_16px_-4px_rgba(43,140,229,0.6)]'
                            : 'bg-white dark:bg-[#101938] border-slate-200 dark:border-white/12 hover:border-blue-500 dark:hover:border-sky-400 text-slate-800 dark:text-white'
                        }`}
                      >
                        <Icon
                          className={`w-4 h-4 mb-0.5 ${
                            isPlayingPad ? 'text-sky-400 animate-bounce' : 'text-amber-500'
                          }`}
                        />
                        <span className="whitespace-nowrap">{btn.label}</span>
                        <span className="text-[9px] font-mono text-slate-500 dark:text-sky-300/90 truncate max-w-full">
                          {btn.sub}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>

                {/* 1–2 Minute Nation & Tournament Stadium Songs Jukebox */}
                <div
                  data-testid="stadium-songs-jukebox"
                  className="rounded-xl bg-white dark:bg-[#0d1633] border border-slate-200 dark:border-white/12 p-3.5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Disc3
                        className={`w-4 h-4 text-blue-600 dark:text-sky-300 ${
                          songState.isPlaying ? 'animate-spin' : ''
                        }`}
                      />
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        Stadium Songs (1–2 Min Mixes)
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 font-mono text-[10px]">
                      <span className="px-1.5 py-0.5 rounded bg-blue-500/12 dark:bg-sky-500/15 text-blue-700 dark:text-sky-200 font-semibold">
                        {songState.sectionLabel}
                      </span>
                      <span className="text-slate-600 dark:text-slate-300 tabular-nums font-bold">
                        {formatSongClock(songState.currentTime)} / {formatSongClock(songState.duration)}
                      </span>
                    </div>
                  </div>

                  {/* Track Picker Pills (78s–96s) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {STADIUM_SONG_PRESETS.map((preset) => {
                      const active = songState.songId === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            if (songState.isPlaying) {
                              stadiumSongPlayer.play(preset.id, backedTeam.id, soundEdition);
                            } else {
                              stadiumSongPlayer.setTrack(preset.id);
                            }
                          }}
                          className={`text-left px-2.5 py-2 rounded-lg border transition-colors cursor-pointer ${
                            active
                              ? 'bg-blue-600/10 dark:bg-sky-500/20 border-blue-500 dark:border-sky-400 text-slate-900 dark:text-white'
                              : 'bg-slate-50 dark:bg-[#081026] border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-blue-400'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="text-[11px] font-bold truncate">{preset.title}</span>
                            <span className="text-[9px] font-mono text-amber-600 dark:text-[#F5B800] font-bold shrink-0">
                              {formatSongClock(preset.durationSeconds)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-1 text-[9px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                            <span>{preset.editionBadge}</span>
                            <span>{preset.bpm} BPM</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Playback Transport & Scrub Bar */}
                  <div className="flex items-center gap-2.5 pt-0.5">
                    <button
                      type="button"
                      data-testid="stadium-song-play-btn"
                      onClick={() => handleToggleSong()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg unl-active-tab text-white text-xs font-semibold cursor-pointer shrink-0"
                    >
                      {songState.isPlaying ? (
                        <>
                          <Pause className="w-3.5 h-3.5" />
                          <span>Pause</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5" />
                          <span>Play {backedTeam.code}</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => stadiumSongPlayer.stop()}
                      disabled={!songState.isPlaying && songState.currentTime === 0}
                      title="Stop stadium song"
                      aria-label="Stop stadium song"
                      className="p-1.5 rounded-lg bg-slate-100 dark:bg-[#081026] border border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-200 disabled:opacity-40 hover:border-blue-400 cursor-pointer shrink-0"
                    >
                      <Square className="w-3.5 h-3.5" />
                    </button>

                    <div className="flex-1 min-w-0 space-y-1">
                      <input
                        type="range"
                        aria-label="Seek stadium song progress"
                        min={0}
                        max={songState.duration}
                        step={1}
                        value={Math.floor(songState.currentTime)}
                        onChange={(e) => stadiumSongPlayer.seek(Number(e.target.value))}
                        className="w-full accent-[#2B8CE5] h-1.5 cursor-pointer"
                      />
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        {backedTeam.name} ({backedSoundscape.signatureInstrument})
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right: Matchday Fan Polls */}
              <div className="xl:col-span-7 rounded-xl bg-slate-50 dark:bg-[#081026] border border-slate-200 dark:border-white/10 p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-2.5">
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">
                    Featured Matchday Fan Polls (Simulated Community Consensus)
                  </span>
                  <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    +10 XP per vote
                  </span>
                </div>

                <div className="divide-y divide-slate-200 dark:divide-white/10">
                  {featuredPollFixtures.map((fx) => {
                    const h = TEAM_BY_ID.get(fx.homeTeamId);
                    const a = TEAM_BY_ID.get(fx.awayTeamId);
                    if (!h || !a) return null;
                    const odds = computeMatchProbabilities(h, a);
                    const userVote = progress.votesByFixture[fx.id];

                    const baseVotes = {
                      HOME: odds.homeWinPct * 12,
                      DRAW: odds.drawPct * 12,
                      AWAY: odds.awayWinPct * 12,
                    };
                    const totalVotes =
                      baseVotes.HOME + baseVotes.DRAW + baseVotes.AWAY + (userVote ? 35 : 0);
                    const pctHome = Math.round(
                      ((baseVotes.HOME + (userVote === 'HOME' ? 35 : 0)) / totalVotes) * 100
                    );
                    const pctDraw = Math.round(
                      ((baseVotes.DRAW + (userVote === 'DRAW' ? 35 : 0)) / totalVotes) * 100
                    );
                    const pctAway = Math.max(0, 100 - pctHome - pctDraw);

                    return (
                      <div key={fx.id} className="py-3.5 first:pt-0 last:pb-0 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                            <NationalFlag code={h.code} shape="diamond" size="xs" />
                            <span>{h.name}</span>
                            <span className="text-slate-400 font-mono">vs</span>
                            <NationalFlag code={a.code} shape="diamond" size="xs" />
                            <span>{a.name}</span>
                          </div>
                          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                            {fx.group} · {fx.date}
                          </span>
                        </div>

                        <div className="grid grid-cols-3 gap-2">
                          {(
                            [
                              { id: 'HOME', label: h.code, pct: pctHome },
                              { id: 'DRAW', label: 'Draw', pct: pctDraw },
                              { id: 'AWAY', label: a.code, pct: pctAway },
                            ] as const
                          ).map((choice) => {
                            const voted = userVote === choice.id;
                            return (
                              <button
                                key={choice.id}
                                type="button"
                                onClick={() => handleVoteFixture(fx.id, choice.id)}
                                className={`relative overflow-hidden px-3 py-2 rounded-lg border text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                                  voted
                                    ? 'border-blue-600 dark:border-sky-400 bg-blue-500/12 text-blue-900 dark:text-sky-200'
                                    : 'border-slate-200 dark:border-white/12 bg-white dark:bg-[#101938] text-slate-700 dark:text-slate-200 hover:border-blue-400'
                                }`}
                              >
                                <span>{choice.label}</span>
                                <span className="font-mono tabular-nums">{choice.pct}%</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
};
