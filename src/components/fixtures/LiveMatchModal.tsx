import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  AlertTriangle,
  ArrowLeftRight,
  Award,
  Clock,
  Flame,
  GitBranch,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Target,
  Trophy,
  X,
} from 'lucide-react';
import { FixtureMatch, GoalEvent, NationalTeam } from '../../types/competition';
import { generateMatchGoalEvents } from '../../data/matchGoalEvents';
import { computeFixturePotm } from '../../data/potmAwardsData';
import { TEAM_BY_ID } from '../../data/nationalTeams';
import { POTM_TROPHY_IMAGE } from '../../data/teamPhotos';
import { STADIUM_BY_ID } from '../../data/stadiums';
import { getFixtureVenueInfo } from '../../data/matchVenues';
import { getNationalTeamColors } from '../../data/nationalTeamColors';
import { getStartingLineup } from '../../data/startingLineups';
import { INTERNATIONAL_PLAYERS } from '../../data/players';
import { NationalFlag } from '../shared/NationalFlag';
import { PersonPortrait } from '../shared/PersonPortrait';
import { BroadcastLiveClockBar, BroadcastMatchdayRibbon } from '../shared/BroadcastGraphics';
import { UefaPlayerOfTheMatchCard, UefaSubstitutionBar } from '../shared/UefaBroadcastSuite';
import { PitchZoneHeatmapPanel } from '../shared/PitchHeatmapOverlay';
import { PenaltyShootoutArena } from '../shared/PenaltyShootoutArena';
import { D3GoalChainAnimator } from '../shared/D3GoalChainAnimator';

interface LiveMatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  fixture: FixtureMatch | null;
  homeTeam: NationalTeam | undefined;
  awayTeam: NationalTeam | undefined;
}

export interface TimelineMatchEvent {
  id: string;
  minute: number;
  minuteLabel: string;
  type: 'goal' | 'yellow_card' | 'red_card' | 'substitution' | 'var_overturned';
  teamSide: 'home' | 'away';
  playerName: string;
  detail?: string;
}

interface VarReviewState {
  active: boolean;
  reason: 'POSSIBLE PENALTY' | 'POSSIBLE OFFSIDE';
  teamSide: 'home' | 'away';
  minute: number;
  progressPct: number;
  verdict: string | null;
}

function getTeamPlayerName(teamId: string, idx: number, fallback: string): string {
  const xi = getStartingLineup(teamId)?.xi;
  if (xi && xi.length > 0) {
    return xi[idx % xi.length].split('/')[0].trim();
  }
  const pool = INTERNATIONAL_PLAYERS.filter((p) => p.teamId === teamId);
  if (pool.length > 0) {
    return pool[idx % pool.length].name;
  }
  return fallback;
}

export const LiveMatchModal: React.FC<LiveMatchModalProps> = ({
  isOpen,
  onClose,
  fixture,
  homeTeam,
  awayTeam,
}) => {
  const [liveMinute, setLiveMinute] = useState<number>(64);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [speedMultiplier, setSpeedMultiplier] = useState<1 | 2>(1);
  const [simHomeScore, setSimHomeScore] = useState<number>(1);
  const [simAwayScore, setSimAwayScore] = useState<number>(1);
  const [extraVarEvents, setExtraVarEvents] = useState<TimelineMatchEvent[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [modalTab, setModalTab] = useState<'timeline' | 'goalchain' | 'heatmaps' | 'shootout'>('timeline');
  const [varState, setVarState] = useState<VarReviewState>({
    active: false,
    reason: 'POSSIBLE PENALTY',
    teamSide: 'home',
    minute: 64,
    progressPct: 0,
    verdict: null,
  });

  const varTimeoutRef = useRef<number | null>(null);
  const varIntervalRef = useRef<number | null>(null);

  // Reset modal simulation whenever a new fixture is opened
  useEffect(() => {
    if (!fixture) return;
    const isFinished = fixture.status === 'finished';
    setLiveMinute(isFinished ? 90 : 38);
    setIsRunning(false);
    setSimHomeScore(fixture.homeScore ?? 1);
    setSimAwayScore(fixture.awayScore ?? 1);
    setExtraVarEvents([]);
    setSelectedEventId(null);
    setModalTab('timeline');
    setVarState({
      active: false,
      reason: 'POSSIBLE PENALTY',
      teamSide: 'home',
      minute: isFinished ? 90 : 38,
      progressPct: 0,
      verdict: null,
    });
  }, [fixture?.id, isOpen]);

  useEffect(() => {
    return () => {
      if (varTimeoutRef.current !== null) window.clearTimeout(varTimeoutRef.current);
      if (varIntervalRef.current !== null) window.clearInterval(varIntervalRef.current);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const triggerVarReview = (forcedReason?: 'POSSIBLE PENALTY' | 'POSSIBLE OFFSIDE') => {
    if (!homeTeam || !awayTeam || varState.active) return;
    if (varTimeoutRef.current !== null) window.clearTimeout(varTimeoutRef.current);
    if (varIntervalRef.current !== null) window.clearInterval(varIntervalRef.current);

    const checkMinute = Math.max(12, Math.min(90, liveMinute));
    const reason =
      forcedReason ??
      ((checkMinute + extraVarEvents.length) % 2 === 0
        ? 'POSSIBLE PENALTY'
        : 'POSSIBLE OFFSIDE');
    const side: 'home' | 'away' = (checkMinute + simHomeScore) % 2 === 0 ? 'home' : 'away';

    setIsRunning(false);
    setVarState({
      active: true,
      reason,
      teamSide: side,
      minute: checkMinute,
      progressPct: 8,
      verdict: null,
    });

    const start = Date.now();
    varIntervalRef.current = window.setInterval(() => {
      const elapsed = Date.now() - start;
      const pct = Math.min(100, Math.round((elapsed / 3000) * 100));
      setVarState((prev) => ({ ...prev, progressPct: pct }));
    }, 100);

    varTimeoutRef.current = window.setTimeout(() => {
      if (varIntervalRef.current !== null) {
        window.clearInterval(varIntervalRef.current);
        varIntervalRef.current = null;
      }

      const attackingTeam = side === 'home' ? homeTeam : awayTeam;
      const defendingTeam = side === 'home' ? awayTeam : homeTeam;
      const striker = getTeamPlayerName(attackingTeam.id, 9, `${attackingTeam.code} Forward`);
      const defender = getTeamPlayerName(defendingTeam.id, 3, `${defendingTeam.code} Defender`);

      if (reason === 'POSSIBLE PENALTY') {
        const awarded = (checkMinute + extraVarEvents.length) % 3 !== 0;
        if (awarded) {
          if (side === 'home') setSimHomeScore((s) => s + 1);
          else setSimAwayScore((s) => s + 1);

          setExtraVarEvents((prev) => [
            ...prev,
            {
              id: `var-pen-${Date.now()}`,
              minute: checkMinute,
              minuteLabel: `${checkMinute}'`,
              type: 'goal',
              teamSide: side,
              playerName: striker,
              detail: `VAR Penalty Awarded & Converted (${attackingTeam.code})`,
            },
            {
              id: `var-yc-${Date.now() + 1}`,
              minute: checkMinute,
              minuteLabel: `${checkMinute}'`,
              type: 'yellow_card',
              teamSide: side === 'home' ? 'away' : 'home',
              playerName: defender,
              detail: 'Yellow Card after VAR handball/foul check',
            },
          ]);
          setVarState((prev) => ({
            ...prev,
            active: false,
            progressPct: 100,
            verdict: `DECISION: PENALTY AWARDED & CONVERTED (${attackingTeam.code} · ${striker})`,
          }));
        } else {
          setVarState((prev) => ({
            ...prev,
            active: false,
            progressPct: 100,
            verdict: `DECISION: NO PENALTY — PLAY CONTINUES (${defendingTeam.code} cleared)`,
          }));
        }
      } else {
        const goalStands = checkMinute % 2 === 1;
        if (goalStands) {
          if (side === 'home') setSimHomeScore((s) => s + 1);
          else setSimAwayScore((s) => s + 1);
          setExtraVarEvents((prev) => [
            ...prev,
            {
              id: `var-onside-${Date.now()}`,
              minute: checkMinute,
              minuteLabel: `${checkMinute}'`,
              type: 'goal',
              teamSide: side,
              playerName: striker,
              detail: `VAR Check Complete — Goal Stands (Onside)`,
            },
          ]);
          setVarState((prev) => ({
            ...prev,
            active: false,
            progressPct: 100,
            verdict: `DECISION: GOAL AWARDED — SEMI-AUTOMATED ONSIDE (${striker})`,
          }));
        } else {
          setExtraVarEvents((prev) => [
            ...prev,
            {
              id: `var-offside-${Date.now()}`,
              minute: checkMinute,
              minuteLabel: `${checkMinute}'`,
              type: 'var_overturned',
              teamSide: side,
              playerName: striker,
              detail: `Goal Disallowed — Offside by 14 cm (Simulated VAR)`,
            },
          ]);
          setVarState((prev) => ({
            ...prev,
            active: false,
            progressPct: 100,
            verdict: `DECISION: NO GOAL — OFFSIDE CONFIRMED (${attackingTeam.code})`,
          }));
        }
      }
    }, 3000);
  };

  // Live minute ticker with occasional automatic VAR Review simulation
  useEffect(() => {
    if (!isOpen || !isRunning || varState.active) return;

    const timer = window.setInterval(() => {
      setLiveMinute((prev) => {
        if (prev >= 90) {
          setIsRunning(false);
          return 90;
        }
        const next = prev + 1;
        // Randomly trigger VAR review around key attacking minutes (deterministic probability ~6% per tick in 2nd half)
        if ((next === 57 || next === 79) && extraVarEvents.length === 0) {
          triggerVarReview(next === 57 ? 'POSSIBLE PENALTY' : 'POSSIBLE OFFSIDE');
        }
        return next;
      });
    }, speedMultiplier === 2 ? 220 : 450);

    return () => window.clearInterval(timer);
  }, [isOpen, isRunning, speedMultiplier, varState.active, extraVarEvents.length]);

  const baseEvents = useMemo<TimelineMatchEvent[]>(() => {
    if (!fixture || !homeTeam || !awayTeam) return [];
    const goals = generateMatchGoalEvents(
      fixture.id,
      fixture.homeTeamId,
      fixture.awayTeamId,
      simHomeScore,
      simAwayScore
    ).map((g, idx) => ({
      id: `g-${idx}-${g.minuteSort}`,
      minute: Math.max(1, Math.min(90, g.minuteSort)),
      minuteLabel: g.minute === 'TBC' ? `${22 + idx * 19}'` : g.minute,
      type: 'goal' as const,
      teamSide: g.teamSide,
      playerName: g.playerName,
      detail: g.goalType === 'pen' ? 'Penalty Kick' : g.goalType === 'og' ? 'Own Goal' : 'Open Play Goal',
    }));

    const cardsAndSubs: TimelineMatchEvent[] = [
      {
        id: 'yc-1',
        minute: 29,
        minuteLabel: "29'",
        type: 'yellow_card',
        teamSide: 'away',
        playerName: getTeamPlayerName(awayTeam.id, 5, `${awayTeam.code} Midfielder`),
        detail: 'Tactical foul stopping counter-attack',
      },
      {
        id: 'yc-2',
        minute: 52,
        minuteLabel: "52'",
        type: 'yellow_card',
        teamSide: 'home',
        playerName: getTeamPlayerName(homeTeam.id, 3, `${homeTeam.code} Defender`),
        detail: 'Late challenge in half-space',
      },
      {
        id: 'sub-1',
        minute: 62,
        minuteLabel: "62'",
        type: 'substitution',
        teamSide: 'home',
        playerName: getTeamPlayerName(homeTeam.id, 10, `${homeTeam.code} Winger`),
        detail: `Fresh legs introduced for final half-hour`,
      },
      {
        id: 'sub-2',
        minute: 74,
        minuteLabel: "74'",
        type: 'substitution',
        teamSide: 'away',
        playerName: getTeamPlayerName(awayTeam.id, 8, `${awayTeam.code} Forward`),
        detail: `Double attacking switch by ${awayTeam.manager}`,
      },
      ...(fixture.stats && fixture.stats.awayRedCards > 0
        ? [
            {
              id: 'rc-1',
              minute: 84,
              minuteLabel: "84'",
              type: 'red_card' as const,
              teamSide: 'away' as const,
              playerName: getTeamPlayerName(awayTeam.id, 4, `${awayTeam.code} Full-back`),
              detail: 'Second caution · Dismissed',
            },
          ]
        : []),
    ];

    return [...goals, ...cardsAndSubs, ...extraVarEvents].sort((a, b) => a.minute - b.minute);
  }, [fixture, homeTeam, awayTeam, simHomeScore, simAwayScore, extraVarEvents]);

  const liveFixtureSnapshot = useMemo<FixtureMatch | null>(() => {
    if (!fixture) return null;
    return {
      ...fixture,
      status: 'finished',
      homeScore: simHomeScore,
      awayScore: simAwayScore,
      stats: fixture.stats
        ? {
            ...fixture.stats,
            homeXg: Number(
              Math.max(0.25, fixture.stats.homeXg + (simHomeScore - (fixture.homeScore ?? 0)) * 0.45).toFixed(2)
            ),
            awayXg: Number(
              Math.max(0.25, fixture.stats.awayXg + (simAwayScore - (fixture.awayScore ?? 0)) * 0.45).toFixed(2)
            ),
          }
        : undefined,
    };
  }, [fixture, simHomeScore, simAwayScore]);

  const goalEventsForReport = useMemo<GoalEvent[]>(() => {
    return baseEvents
      .filter((e) => e.type === 'goal')
      .map((e) => ({
        playerName: e.playerName,
        minute: e.minuteLabel,
        minuteSort: e.minute,
        teamSide: e.teamSide,
        goalType: e.detail?.toLowerCase().includes('penalty')
          ? 'pen'
          : e.detail?.toLowerCase().includes('own')
          ? 'og'
          : 'regular',
      }));
  }, [baseEvents]);

  const activePotm = useMemo(() => {
    if (!liveFixtureSnapshot) return null;
    return computeFixturePotm(liveFixtureSnapshot, INTERNATIONAL_PLAYERS, goalEventsForReport);
  }, [liveFixtureSnapshot, goalEventsForReport]);

  const potmTeam = useMemo(() => {
    if (!activePotm) return homeTeam;
    return TEAM_BY_ID.get(activePotm.winnerTeamId) ?? homeTeam;
  }, [activePotm, homeTeam]);

  if (!isOpen || !fixture || !homeTeam || !awayTeam) return null;

  const stadium = STADIUM_BY_ID.get(fixture.stadiumId);
  const homeColors = getNationalTeamColors(homeTeam.id);
  const awayColors = getNationalTeamColors(awayTeam.id);
  const selectedEvent = baseEvents.find((e) => e.id === selectedEventId) ?? baseEvents[baseEvents.length - 1];

  return (
    <AnimatePresence>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${homeTeam.name} vs ${awayTeam.name} Match Report, D3 Heatmaps, Live VAR & Shootout`}
        data-testid="live-match-modal"
        className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          transition={{ duration: 0.2 }}
          className="relative w-full max-w-5xl max-h-[92vh] rounded-2xl border border-slate-300 dark:border-sky-400/30 bg-white dark:bg-[#0b132b] shadow-2xl overflow-hidden flex flex-col my-auto"
        >
          {/* Top Accent Gradient Bar */}
          <div
            className="h-1.5 w-full shrink-0"
            style={{
              background: `linear-gradient(90deg, ${homeColors.accent} 0%, #2B8CE5 50%, ${awayColors.accent} 100%)`,
            }}
          />

          {/* Modal Header */}
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <BroadcastLiveClockBar
                clockText={`${liveMinute}:00`}
                homeCode={homeTeam.code}
                awayCode={awayTeam.code}
                homeScore={simHomeScore}
                awayScore={simAwayScore}
                label={`GROUP ${fixture.group} · MD${fixture.matchday}`}
              />
              <span className="hidden sm:inline-block text-[11px] font-mono font-semibold text-amber-700 dark:text-[#F5B800]">
                Match Report · Live VAR &amp; D3
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div
                role="tablist"
                aria-label="Match report views"
                data-testid="live-modal-tabs"
                className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#070d20] border border-slate-200 dark:border-white/12"
              >
                <button
                  type="button"
                  role="tab"
                  data-testid="live-modal-tab-timeline"
                  aria-selected={modalTab === 'timeline'}
                  onClick={() => setModalTab('timeline')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
                    modalTab === 'timeline'
                      ? 'unl-active-tab text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Clock className="w-3 h-3" />
                  <span>Timeline &amp; VAR</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  data-testid="live-modal-tab-goalchain"
                  aria-selected={modalTab === 'goalchain'}
                  onClick={() => setModalTab('goalchain')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
                    modalTab === 'goalchain'
                      ? 'unl-active-tab text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <GitBranch className="w-3 h-3" />
                  <span>Goal-Chain (D3)</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  data-testid="live-modal-tab-heatmaps"
                  aria-selected={modalTab === 'heatmaps'}
                  onClick={() => setModalTab('heatmaps')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
                    modalTab === 'heatmaps'
                      ? 'unl-active-tab text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Flame className="w-3 h-3" />
                  <span>Heatmaps (D3)</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  data-testid="live-modal-tab-shootout"
                  aria-selected={modalTab === 'shootout'}
                  onClick={() => setModalTab('shootout')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
                    modalTab === 'shootout'
                      ? 'unl-active-tab text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Target className="w-3 h-3" />
                  <span>Shootout</span>
                </button>
              </div>

              {modalTab === 'timeline' && (
                <>
                  <button
                    type="button"
                    onClick={() => setIsRunning((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2B8CE5] hover:bg-[#3B9DF5] text-white text-xs font-semibold cursor-pointer"
                  >
                    {isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{isRunning ? 'Pause Clock' : liveMinute >= 90 ? 'Replay Clock' : 'Run Live Clock'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSpeedMultiplier((s) => (s === 1 ? 2 : 1))}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-white/15 bg-slate-100 dark:bg-white/5 text-xs font-mono font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    {speedMultiplier}x
                  </button>
                </>
              )}

              <button
                type="button"
                data-testid="close-live-modal-btn"
                onClick={onClose}
                aria-label="Close live match modal"
                className="p-1.5 rounded-lg bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/20 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="px-5 sm:px-6 pb-6 pt-3 space-y-5 relative overflow-y-auto flex-1">
            {/* Sticky POTM Spotlight Header (pinned while scrolling match details) */}
            {activePotm && potmTeam && (
              <div
                data-testid="sticky-potm-spotlight"
                className="sticky top-0 z-20 -mx-5 sm:-mx-6 px-5 sm:px-6 py-2.5 bg-slate-950/92 backdrop-blur-xl border-b border-amber-400/30 shadow-lg flex flex-wrap items-center justify-between gap-3 text-white"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative shrink-0">
                    <PersonPortrait
                      name={activePotm.playerName}
                      teamId={potmTeam.id}
                      size="xs"
                      shape="circle"
                      roleLabel="POTM"
                    />
                    <div className="absolute -bottom-1 -right-1">
                      <NationalFlag code={potmTeam.code} shape="rect" size="xs" />
                    </div>
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold uppercase tracking-wider text-[#F5B800]">
                        <Award className="w-3 h-3" />
                        <span>POTM Spotlight</span>
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono text-sky-300">
                        <NationalFlag code={potmTeam.code} shape="diamond" size="xs" />
                        <span>{potmTeam.name}</span>
                      </span>
                    </div>
                    <div className="text-xs sm:text-sm font-extrabold truncate">
                      {activePotm.playerName}
                      <span className="ml-2 font-mono text-[11px] font-normal text-slate-300">
                        {activePotm.highlightNote}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="hidden md:flex items-center gap-2 text-[11px] font-mono tabular-nums">
                    <span className="px-2 py-0.5 rounded bg-amber-400/15 border border-amber-400/35 text-[#F5B800] font-bold">
                      {activePotm.rating} RTG
                    </span>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 font-bold">
                      {activePotm.goalsInMatch}G · {activePotm.assistsInMatch}A
                    </span>
                    <span className="text-slate-300">{activePotm.keyPasses} KP</span>
                  </div>
                  <div
                    className="w-8 h-10 rounded-md overflow-hidden border border-amber-300/45 bg-[#0b132b] shrink-0"
                    title="UEFA Nations League Player of the Match Trophy"
                  >
                    <img
                      src={POTM_TROPHY_IMAGE}
                      alt="Player of the Match Trophy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-center"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Animated 3-Second Simulated VAR Review Overlay */}
            <AnimatePresence>
              {varState.active && (
                <motion.div
                  data-testid="var-review-overlay"
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.94 }}
                  className="absolute inset-4 z-30 rounded-2xl bg-[#070d22]/96 border-2 border-amber-400/80 shadow-[0_0_50px_rgba(245,184,0,0.35)] flex flex-col items-center justify-center p-6 text-center space-y-4"
                >
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-300 text-xs font-mono font-bold tracking-widest uppercase">
                    <ShieldAlert className="w-4 h-4 animate-pulse" />
                    <span>SIMULATED VAR REVIEW · {varState.minute}&rsquo;</span>
                  </div>

                  <div className="font-display text-3xl sm:text-4xl font-extrabold text-white tracking-wider uppercase">
                    {varState.reason}
                  </div>
                  <p className="text-xs sm:text-sm text-slate-300 max-w-md">
                    Match official {fixture.referee} is reviewing multi-angle broadcast telemetry for{' '}
                    <strong className="text-white">
                      {varState.teamSide === 'home' ? homeTeam.name : awayTeam.name}
                    </strong>{' '}
                    (3-second simulation check)…
                  </p>

                  <div className="w-full max-w-sm h-2.5 rounded-full bg-slate-800 overflow-hidden border border-white/15">
                    <motion.div
                      className="h-full bg-gradient-to-r from-amber-400 via-sky-400 to-emerald-400"
                      style={{ width: `${varState.progressPct}%` }}
                    />
                  </div>
                  <div className="font-mono text-xs text-sky-300">
                    Calibrating semi-automated offside &amp; contact frame ({varState.progressPct}%)
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {modalTab === 'goalchain' && liveFixtureSnapshot ? (
              <div data-testid="live-modal-goalchain-view" className="space-y-4">
                <D3GoalChainAnimator
                  fixture={liveFixtureSnapshot}
                  homeTeam={homeTeam}
                  awayTeam={awayTeam}
                  goalEvents={goalEventsForReport}
                />
              </div>
            ) : modalTab === 'heatmaps' ? (
              <div data-testid="live-modal-heatmaps-view" className="space-y-4">
                <PitchZoneHeatmapPanel
                  team={homeTeam}
                  opponentTeam={awayTeam}
                  fixture={liveFixtureSnapshot}
                  titleOverride={`${homeTeam.name} vs ${awayTeam.name} · D3 Match Heatmap`}
                />
              </div>
            ) : modalTab === 'shootout' ? (
              <div data-testid="live-modal-shootout-view" className="space-y-4">
                <PenaltyShootoutArena
                  homeTeam={homeTeam}
                  awayTeam={awayTeam}
                  players={INTERNATIONAL_PLAYERS}
                  fixtureId={fixture.id}
                  initialPreloadedDraw={simHomeScore === simAwayScore}
                  title={`${homeTeam.code} VS ${awayTeam.code} · MATCH REPORT SHOOTOUT`}
                />
              </div>
            ) : (
              <>
            {/* Broadcast Scoreboard Ribbon */}
            <div className="rounded-2xl bg-slate-900 dark:bg-[#070d20] border border-slate-700/60 dark:border-white/12 p-4 sm:p-5">
              <BroadcastMatchdayRibbon
                homeTeam={homeTeam}
                awayTeam={awayTeam}
                homeScore={simHomeScore}
                awayScore={simAwayScore}
                statusText={liveMinute >= 90 ? 'FULL TIME' : `LIVE · ${liveMinute}'`}
                goalEvents={baseEvents
                  .filter((e) => e.type === 'goal')
                  .map((e) => ({
                    playerName: e.playerName,
                    minute: e.minuteLabel,
                    minuteSort: e.minute,
                    teamSide: e.teamSide,
                  }))}
                caption={`${getFixtureVenueInfo(fixture, stadium).shortLabel} · Ref: ${fixture.referee}`}
              />
            </div>

            {/* VAR Controls & Latest Verdict Banner */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl bg-slate-100 dark:bg-[#101836] border border-slate-200 dark:border-white/10 px-4 py-3">
              <div className="space-y-0.5 text-xs">
                <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-amber-500 dark:text-[#F5B800]" />
                  <span>Interactive VAR Simulation Engine</span>
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-300 font-mono">
                  {varState.verdict
                    ? varState.verdict
                    : 'Trigger a 3-second simulated Penalty or Offside VAR check at current match minute'}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  data-testid="trigger-var-btn"
                  disabled={varState.active}
                  onClick={() => triggerVarReview('POSSIBLE PENALTY')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer disabled:opacity-50"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>VAR Penalty Check</span>
                </button>
                <button
                  type="button"
                  disabled={varState.active}
                  onClick={() => triggerVarReview('POSSIBLE OFFSIDE')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5 text-sky-300" />
                  <span>VAR Offside Check</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLiveMinute(0);
                    setIsRunning(true);
                    setExtraVarEvents([]);
                    setVarState((p) => ({ ...p, verdict: null }));
                  }}
                  title="Restart 90-minute clock simulation"
                  className="p-1.5 rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0a1024] text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* 90-Minute Scaled Horizontal Visual Timeline (0' – 45' – 90') */}
            <section
              data-testid="visual-90min-timeline"
              className="rounded-2xl border border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-[#0a1024] p-4 sm:p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                  <Clock className="w-4 h-4 text-blue-600 dark:text-sky-300" />
                  <span>90-Minute Scaled Event Timeline (Goals, Cards &amp; Substitutions)</span>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-[10px] font-mono text-slate-600 dark:text-slate-300">
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Goal
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-[2px] bg-amber-400" /> Yellow
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-[2px] bg-rose-600" /> Red / VAR
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-sky-500" /> Sub
                  </span>
                </div>
              </div>

              {/* Dual-Track 0'-90' Pitch Axis */}
              <div className="space-y-2 pt-2">
                {/* Home Team Label Track */}
                <div className="flex items-center justify-between text-[11px] font-semibold">
                  <span className="inline-flex items-center gap-1.5 text-slate-900 dark:text-white">
                    <NationalFlag code={homeTeam.code} size="xs" />
                    <span>{homeTeam.name} (Top Track)</span>
                  </span>
                  <span className="font-mono text-slate-500 dark:text-slate-400">0&rsquo; — HT 45&rsquo; — FT 90&rsquo;</span>
                </div>

                {/* Scaled Axis Box */}
                <div className="relative h-32 rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 px-4 py-3">
                  {/* Quarter & Halftime vertical gridlines */}
                  {[0, 25, 50, 75, 100].map((pct) => (
                    <div
                      key={pct}
                      style={{ left: `${pct}%` }}
                      className="absolute top-2 bottom-2 w-px bg-slate-200 dark:bg-white/10"
                    />
                  ))}

                  {/* Progress fill & central axis line */}
                  <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-1.5 bg-slate-200 dark:bg-[#070d20]">
                    <div
                      className="h-full bg-gradient-to-r from-[#2B8CE5] to-emerald-400 transition-all duration-200"
                      style={{ width: `${Math.min(100, (liveMinute / 90) * 100)}%` }}
                    />
                  </div>

                  {/* Plotted Event Pins along 0'-90' scale */}
                  {baseEvents.map((ev) => {
                    const leftPct = Math.max(3, Math.min(97, (ev.minute / 90) * 100));
                    const isHome = ev.teamSide === 'home';
                    const topPos = isHome ? 'top-3' : 'bottom-3';
                    const isSelected = selectedEvent?.id === ev.id;

                    const badgeColor =
                      ev.type === 'goal'
                        ? 'bg-emerald-500 text-white border-emerald-200'
                        : ev.type === 'yellow_card'
                        ? 'bg-amber-400 text-slate-950 border-amber-200'
                        : ev.type === 'red_card' || ev.type === 'var_overturned'
                        ? 'bg-rose-600 text-white border-rose-300'
                        : 'bg-sky-500 text-white border-sky-200';

                    return (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => setSelectedEventId(ev.id)}
                        style={{ left: `${leftPct}%` }}
                        title={`${ev.minuteLabel} ${ev.playerName} — ${ev.detail ?? ev.type}`}
                        className={`absolute -translate-x-1/2 ${topPos} z-10 w-7 h-7 rounded-full border-2 shadow-md flex items-center justify-center text-[10px] font-bold transition-transform cursor-pointer ${badgeColor} ${
                          isSelected ? 'scale-125 ring-2 ring-blue-500 dark:ring-white' : 'hover:scale-115'
                        }`}
                      >
                        {ev.type === 'goal' ? (
                          '⚽'
                        ) : ev.type === 'yellow_card' ? (
                          <span className="w-2.5 h-3.5 bg-slate-900/20 rounded-[1px] border border-slate-900/60" />
                        ) : ev.type === 'red_card' || ev.type === 'var_overturned' ? (
                          '✕'
                        ) : (
                          <ArrowLeftRight className="w-3 h-3" />
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between text-[11px] font-semibold">
                  <span className="inline-flex items-center gap-1.5 text-slate-900 dark:text-white">
                    <NationalFlag code={awayTeam.code} size="xs" />
                    <span>{awayTeam.name} (Bottom Track)</span>
                  </span>
                  <div className="flex items-center gap-6 font-mono text-[10px] text-slate-500 dark:text-slate-400">
                    <span>0&rsquo;</span>
                    <span>22&rsquo;</span>
                    <span className="font-bold text-blue-600 dark:text-sky-300">45&rsquo; HT</span>
                    <span>68&rsquo;</span>
                    <span>90&rsquo;+</span>
                  </div>
                </div>
              </div>

              {/* Event Detail Inspector & Scrollable Event Log */}
              {selectedEvent && (
                <div className="rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono font-bold px-2 py-0.5 rounded bg-blue-500/15 text-blue-700 dark:text-sky-300">
                      {selectedEvent.minuteLabel}
                    </span>
                    <NationalFlag
                      code={selectedEvent.teamSide === 'home' ? homeTeam.code : awayTeam.code}
                      size="xs"
                    />
                    <span className="font-bold text-slate-900 dark:text-white">
                      {selectedEvent.playerName}
                    </span>
                    <span className="text-slate-600 dark:text-slate-300">· {selectedEvent.detail}</span>
                  </div>
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-500 dark:text-slate-400">
                    <Activity className="w-3 h-3 text-emerald-500" />
                    <span>90&rsquo; Event Focus</span>
                  </span>
                </div>
              )}

              {/* UEFA Substitution Lower-Third Graphic */}
              <UefaSubstitutionBar
                team={selectedEvent?.teamSide === 'away' ? awayTeam : homeTeam}
                minute={selectedEvent?.type === 'substitution' ? selectedEvent.minuteLabel : "62'"}
                subIndex={liveMinute % 3}
              />
            </section>

            {/* Interactive D3 Goal-Chain Preview & Horizontal Official UEFA NATIONS LEAGUE POTM Broadcast Card */}
            {liveFixtureSnapshot && (
              <D3GoalChainAnimator
                fixture={liveFixtureSnapshot}
                homeTeam={homeTeam}
                awayTeam={awayTeam}
                goalEvents={goalEventsForReport}
              />
            )}

            {activePotm && potmTeam && (
              <UefaPlayerOfTheMatchCard
                playerName={activePotm.playerName}
                team={potmTeam}
                opponentName={
                  potmTeam.id === homeTeam.id ? awayTeam.name : homeTeam.name
                }
                scoreLine={`${simHomeScore}–${simAwayScore}`}
                goalsCount={activePotm.goalsInMatch}
                assistsCount={activePotm.assistsInMatch}
                matchRating={activePotm.rating}
                keyPasses={activePotm.keyPasses}
                shotsOnTarget={activePotm.shotsOnTarget}
                distanceKm={activePotm.distanceKm}
                passAccPct={activePotm.passAccPct}
                highlightNote={activePotm.highlightNote}
              />
            )}
              </>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
