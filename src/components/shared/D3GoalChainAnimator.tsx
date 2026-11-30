import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { motion } from 'motion/react';
import { GitBranch, Pause, Play, RotateCcw, Sparkles, Zap } from 'lucide-react';
import { FixtureMatch, GoalEvent, LeagueId, NationalTeam } from '../../types/competition';
import { TEAM_BY_ID } from '../../data/nationalTeams';
import { getNationalTeamColors } from '../../data/nationalTeamColors';
import { generateMatchGoalEvents } from '../../data/matchGoalEvents';
import { getStartingLineup } from '../../data/startingLineups';
import { NationalFlag } from './NationalFlag';

interface PassNode {
  step: number;
  x: number; // 0-100 pitch x (left to right)
  y: number; // 0-64 pitch y (top to bottom)
  player: string;
  action: string;
  passType: 'Buildup' | 'Progressive' | 'Key Assist' | 'Finish';
}

interface GoalChainSequence {
  id: string;
  minuteLabel: string;
  scorerName: string;
  team: NationalTeam;
  opponent: NationalTeam;
  teamSide: 'home' | 'away';
  goalType: 'open' | 'pen' | 'og';
  nodes: PassNode[];
  xgChain: string;
  durationSec: string;
}

interface D3GoalChainAnimatorProps {
  fixture: FixtureMatch;
  homeTeam: NationalTeam;
  awayTeam: NationalTeam;
  goalEvents?: GoalEvent[];
  showLeagueNarrativeControls?: boolean;
  allFixtures?: FixtureMatch[];
  onSelectFixtureId?: (fixtureId: string) => void;
  onSelectNation?: (teamId: string) => void;
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function pickPlayerFromLineup(team: NationalTeam, idx: number, fallback: string): string {
  const xi = getStartingLineup(team.id)?.xi;
  if (xi && xi.length > 0) {
    return xi[idx % xi.length].split('/')[0].trim();
  }
  return fallback;
}

function buildGoalChainsForFixture(
  fixture: FixtureMatch,
  homeTeam: NationalTeam,
  awayTeam: NationalTeam,
  goalEvents?: GoalEvent[]
): GoalChainSequence[] {
  const events =
    goalEvents && goalEvents.length > 0
      ? goalEvents
      : generateMatchGoalEvents(
          fixture.id,
          fixture.homeTeamId,
          fixture.awayTeamId,
          fixture.homeScore,
          fixture.awayScore
        );

  const usableEvents =
    events.length > 0
      ? events
      : [
          {
            playerName: homeTeam.captain,
            minute: "67'",
            minuteSort: 67,
            teamSide: 'home' as const,
            goalType: 'open' as const,
          },
        ];

  return usableEvents.slice(0, 6).map((ev, idx) => {
    const attackingTeam = ev.teamSide === 'home' ? homeTeam : awayTeam;
    const defendingTeam = ev.teamSide === 'home' ? awayTeam : homeTeam;
    const h = hashSeed(`${fixture.id}:${ev.playerName}:${idx}:${ev.minuteSort}`);

    const gkOrCb = pickPlayerFromLineup(attackingTeam, 2 + (h % 2), `${attackingTeam.code} CB`);
    const pivot = pickPlayerFromLineup(attackingTeam, 5 + (h % 2), `${attackingTeam.code} Pivot`);
    const creator = pickPlayerFromLineup(attackingTeam, 7 + (h % 2), `${attackingTeam.code} Creator`);
    const finisher =
      ev.playerName.includes('(TBC)') || ev.playerName.includes('Goalscorer')
        ? attackingTeam.captain
        : ev.playerName;

    const topLane = 14 + (h % 14);
    const midLane = 28 + ((h >>> 3) % 10);
    const halfSpace = h % 2 === 0 ? 19 + (h % 8) : 40 + (h % 8);
    const finishY = 27 + ((h >>> 5) % 10);

    const nodes: PassNode[] =
      ev.goalType === 'pen'
        ? [
            { step: 1, x: 38, y: midLane, player: pivot, action: 'Line-breaking pass into box', passType: 'Buildup' },
            { step: 2, x: 74, y: halfSpace, player: creator, action: 'Penetration dribble draws foul', passType: 'Progressive' },
            { step: 3, x: 86, y: 32, player: finisher, action: 'Penalty spot conversion', passType: 'Key Assist' },
            { step: 4, x: 96, y: 30 + (h % 5), player: finisher, action: `Goal (${ev.minute})`, passType: 'Finish' },
          ]
        : [
            { step: 1, x: 22 + (h % 7), y: midLane, player: gkOrCb, action: 'Vertical switch out of press', passType: 'Buildup' },
            { step: 2, x: 46 + (h % 8), y: topLane, player: pivot, action: 'Progressive half-turn carry', passType: 'Progressive' },
            { step: 3, x: 70 + (h % 7), y: halfSpace, player: creator, action: 'Cutback / through-ball assist', passType: 'Key Assist' },
            { step: 4, x: 88 + (h % 3), y: finishY, player: finisher, action: `One-touch strike (${ev.minute})`, passType: 'Finish' },
            { step: 5, x: 97, y: 32, player: 'NET', action: 'Ball crosses goal line', passType: 'Finish' },
          ];

    return {
      id: `${fixture.id}-gc-${idx}`,
      minuteLabel: ev.minute === 'TBC' ? `${24 + idx * 17}'` : ev.minute,
      scorerName: finisher,
      team: attackingTeam,
      opponent: defendingTeam,
      teamSide: ev.teamSide,
      goalType: ev.goalType === 'pen' ? 'pen' : ev.goalType === 'og' ? 'og' : 'open',
      nodes,
      xgChain: (0.28 + ((h % 45) / 100)).toFixed(2),
      durationSec: (6.4 + (h % 5) * 1.1).toFixed(1),
    };
  });
}

export const D3GoalChainAnimator: React.FC<D3GoalChainAnimatorProps> = ({
  fixture,
  homeTeam,
  awayTeam,
  goalEvents,
  showLeagueNarrativeControls = false,
  allFixtures = [],
  onSelectFixtureId,
  onSelectNation,
}) => {
  const [selectedChainIdx, setSelectedChainIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState<1 | 1.5>(1);
  const [progress, setProgress] = useState(0); // 0 to 1
  const [leagueNarrativeFilter, setLeagueNarrativeFilter] = useState<'ALL' | LeagueId>('ALL');
  const [narrativeMd, setNarrativeMd] = useState<number>(fixture.matchday);

  const hiddenPathRef = useRef<SVGPathElement | null>(null);
  const [ballCoord, setBallCoord] = useState<{ x: number; y: number }>({ x: 22, y: 32 });
  const [pathTotalLen, setPathTotalLen] = useState<number>(200);

  const chains = useMemo(
    () => buildGoalChainsForFixture(fixture, homeTeam, awayTeam, goalEvents),
    [fixture, homeTeam, awayTeam, goalEvents]
  );

  useEffect(() => {
    setSelectedChainIdx(0);
    setProgress(0);
    setIsPlaying(true);
  }, [fixture.id]);

  const activeChain = chains[selectedChainIdx % chains.length] ?? chains[0];
  const teamColors = getNationalTeamColors(activeChain.team.id);

  // D3 Linear scales for 100x64 pitch -> 620x380 viewBox
  const { pathD, projectedNodes } = useMemo(() => {
    const xScale = d3.scaleLinear().domain([0, 100]).range([24, 596]);
    const yScale = d3.scaleLinear().domain([0, 64]).range([22, 358]);

    const pts = activeChain.nodes.map((n) => ({
      ...n,
      px: xScale(n.x),
      py: yScale(n.y),
    }));

    const lineGen = d3
      .line<(typeof pts)[number]>()
      .x((d) => d.px)
      .y((d) => d.py)
      .curve(d3.curveCatmullRom.alpha(0.55));

    return {
      pathD: lineGen(pts) ?? '',
      projectedNodes: pts,
    };
  }, [activeChain]);

  // Measure path length whenever pathD changes
  useEffect(() => {
    const el = hiddenPathRef.current;
    if (!el) return;
    const len = typeof el.getTotalLength === 'function' ? el.getTotalLength() : 260;
    setPathTotalLen(Math.max(1, len));
    if (typeof el.getPointAtLength === 'function') {
      const pt = el.getPointAtLength(len * progress);
      setBallCoord({ x: pt.x, y: pt.y });
    }
  }, [pathD]);

  // Smooth requestAnimationFrame ball motion along D3 SVG path
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      setProgress((prev) => {
        const next = prev + dt * 0.24 * speed;
        return next >= 1 ? 0 : next;
      });
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, speed]);

  // Update moving ball point along D3 path
  useEffect(() => {
    const el = hiddenPathRef.current;
    if (!el || typeof el.getPointAtLength !== 'function') {
      const fallbackIdx = Math.min(
        projectedNodes.length - 1,
        Math.floor(progress * projectedNodes.length)
      );
      const n = projectedNodes[fallbackIdx] ?? projectedNodes[0];
      if (n) setBallCoord({ x: n.px, y: n.py });
      return;
    }
    const len = Math.max(1, el.getTotalLength());
    const pt = el.getPointAtLength(Math.max(0, Math.min(len, progress * len)));
    setBallCoord({ x: pt.x, y: pt.y });
  }, [progress, projectedNodes]);

  const activePassStep = useMemo(() => {
    const idx = Math.min(
      activeChain.nodes.length - 1,
      Math.floor(progress * activeChain.nodes.length)
    );
    return idx;
  }, [progress, activeChain.nodes.length]);

  // Optional League-Wise Narrative Progression for Module 11
  const narrativeFixtures = useMemo(() => {
    if (!showLeagueNarrativeControls || allFixtures.length === 0) return [];
    return allFixtures
      .filter(
        (f) =>
          f.status === 'finished' &&
          f.matchday === narrativeMd &&
          (leagueNarrativeFilter === 'ALL' ? true : f.league === leagueNarrativeFilter)
      )
      .sort((a, b) => (b.homeScore ?? 0) + (b.awayScore ?? 0) - ((a.homeScore ?? 0) + (a.awayScore ?? 0)))
      .slice(0, 8);
  }, [showLeagueNarrativeControls, allFixtures, narrativeMd, leagueNarrativeFilter]);

  const dashOffset = Math.max(0, pathTotalLen * (1 - Math.min(1, progress * 1.05)));

  return (
    <div
      data-testid="d3-goal-chain-animator"
      className="rounded-2xl border border-slate-200 dark:border-sky-400/25 bg-slate-50 dark:bg-[#091024] p-4 sm:p-5 space-y-4"
    >
      {/* League-wise MD1–MD6 Narrative Progression Strip (Module 11) */}
      {showLeagueNarrativeControls && allFixtures.length > 0 && (
        <div className="rounded-xl bg-white dark:bg-[#0f1735] border border-slate-200 dark:border-white/10 p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
              <Sparkles className="w-4 h-4 text-amber-500 dark:text-[#F5B800]" />
              <span>League-Wise Matchday 1–6 Narrative Progression</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {(['ALL', 'A', 'B', 'C', 'D'] as const).map((lg) => (
                <button
                  key={lg}
                  type="button"
                  onClick={() => setLeagueNarrativeFilter(lg)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                    leagueNarrativeFilter === lg
                      ? 'unl-active-tab text-white'
                      : 'bg-slate-100 dark:bg-[#0a1024] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-white/10'
                  }`}
                >
                  {lg === 'ALL' ? 'All 54' : `League ${lg}`}
                </button>
              ))}
              <div className="inline-flex items-center gap-1 ml-1">
                {[1, 2, 3, 4, 5, 6].map((md) => (
                  <button
                    key={md}
                    type="button"
                    onClick={() => setNarrativeMd(md)}
                    className={`px-2 py-1 rounded font-mono text-[10px] font-bold cursor-pointer ${
                      narrativeMd === md
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 dark:bg-[#0a1024] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-white/10'
                    }`}
                  >
                    MD{md}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {narrativeFixtures.map((nf) => {
              const nh = TEAM_BY_ID.get(nf.homeTeamId);
              const na = TEAM_BY_ID.get(nf.awayTeamId);
              const active = nf.id === fixture.id;
              return (
                <button
                  key={nf.id}
                  type="button"
                  onClick={() => onSelectFixtureId?.(nf.id)}
                  className={`rounded-lg px-2.5 py-2 border text-left text-[11px] transition-all cursor-pointer ${
                    active
                      ? 'bg-sky-500/15 border-sky-400 shadow-sm'
                      : 'bg-slate-50 dark:bg-[#091024] border-slate-200 dark:border-white/10 hover:border-sky-400/50'
                  }`}
                >
                  <div className="flex items-center justify-between text-[9px] font-mono text-slate-500 dark:text-slate-400">
                    <span>{nf.group} · MD{nf.matchday}</span>
                    <span>{(nf.homeScore ?? 0) + (nf.awayScore ?? 0)}G</span>
                  </div>
                  <div className="flex items-center justify-between font-bold text-slate-900 dark:text-white mt-0.5 tabular-nums">
                    <span>{nh?.code}</span>
                    <span className="font-mono text-sky-600 dark:text-sky-300">
                      {nf.homeScore}–{nf.awayScore}
                    </span>
                    <span>{na?.code}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <GitBranch className="w-4 h-4 text-emerald-600 dark:text-[#2FC85D]" />
            <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              D3 Interactive Goal-Chain Motion Replay · {homeTeam.code} {fixture.homeScore ?? 0}–
              {fixture.awayScore ?? 0} {awayTeam.code}
            </h4>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold">
              SIMULATED PASS SEQUENCE
            </span>
          </div>
          <p className="text-[11px] text-slate-600 dark:text-slate-400">
            Curved D3 Catmull-Rom passing arc tracing buildup, progression, assist, and finish for{' '}
            <strong className="text-slate-900 dark:text-white">{activeChain.scorerName}</strong> ({activeChain.minuteLabel}).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {chains.map((ch, idx) => (
            <button
              key={ch.id}
              type="button"
              onClick={() => {
                setSelectedChainIdx(idx);
                setProgress(0);
                setIsPlaying(true);
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold cursor-pointer transition-colors ${
                idx === selectedChainIdx
                  ? 'unl-active-tab text-white'
                  : 'bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-300'
              }`}
            >
              <NationalFlag code={ch.team.code} size="xs" />
              <span>{ch.minuteLabel}</span>
            </button>
          ))}

          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            data-testid="goal-chain-play-toggle"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer"
          >
            {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>

          <button
            type="button"
            onClick={() => setSpeed((s) => (s === 1 ? 1.5 : 1))}
            className="px-2 py-1 rounded-lg bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/12 text-[11px] font-mono font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            {speed}x
          </button>

          <button
            type="button"
            onClick={() => {
              setProgress(0);
              setIsPlaying(true);
            }}
            aria-label="Replay goal chain"
            className="p-1.5 rounded-lg bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Interactive D3 Pitch & Sequence Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <div className="lg:col-span-8 rounded-2xl overflow-hidden border-2 border-emerald-950/70 dark:border-emerald-400/25 bg-[#092e1d] shadow-inner relative">
          <svg
            viewBox="0 0 620 380"
            className="w-full h-auto block select-none"
            role="img"
            aria-label={`D3 goal chain animation for ${activeChain.scorerName}`}
          >
            <defs>
              <linearGradient id="gcPitchGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#092d1c" />
                <stop offset="50%" stopColor="#0d3d27" />
                <stop offset="100%" stopColor="#092d1c" />
              </linearGradient>
              <filter id="gcGlow" x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="4" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Pitch Surface & Stripes */}
            <rect x="0" y="0" width="620" height="380" fill="url(#gcPitchGrad)" />
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
              <rect
                key={i}
                x={20 + i * 72.5}
                y="20"
                width="36.25"
                height="340"
                fill="rgba(255,255,255,0.03)"
              />
            ))}

            {/* Pitch Markings */}
            <rect x="20" y="20" width="580" height="340" fill="none" stroke="rgba(255,255,255,0.38)" strokeWidth="1.5" />
            <line x1="310" y1="20" x2="310" y2="360" stroke="rgba(255,255,255,0.34)" strokeWidth="1.4" />
            <circle cx="310" cy="190" r="46" fill="none" stroke="rgba(255,255,255,0.34)" strokeWidth="1.4" />
            <circle cx="310" cy="190" r="2.8" fill="rgba(255,255,255,0.6)" />
            {/* Left Penalty Area */}
            <rect x="20" y="96" width="84" height="188" fill="none" stroke="rgba(255,255,255,0.34)" strokeWidth="1.4" />
            <rect x="20" y="142" width="30" height="96" fill="none" stroke="rgba(255,255,255,0.34)" strokeWidth="1.4" />
            {/* Right Attacking Penalty Area & Goal Net */}
            <rect x="516" y="96" width="84" height="188" fill="none" stroke="rgba(255,255,255,0.44)" strokeWidth="1.6" />
            <rect x="570" y="142" width="30" height="96" fill="none" stroke="rgba(255,255,255,0.44)" strokeWidth="1.6" />
            <rect
              x="599"
              y="162"
              width="12"
              height="56"
              fill={progress > 0.88 ? 'rgba(47,200,93,0.35)' : 'rgba(255,255,255,0.1)'}
              stroke="#FFFFFF"
              strokeWidth="1.6"
            />

            {/* Ghosted Full Pass Path */}
            <path
              ref={hiddenPathRef}
              d={pathD}
              fill="none"
              stroke="rgba(255,255,255,0.22)"
              strokeWidth="2.5"
              strokeDasharray="6 6"
            />

            {/* Animated Progressive Glowing Trajectory */}
            <path
              d={pathD}
              fill="none"
              stroke={teamColors.accent || '#38BDF8'}
              strokeWidth="4.2"
              strokeLinecap="round"
              strokeDasharray={pathTotalLen}
              strokeDashoffset={dashOffset}
              filter="url(#gcGlow)"
            />

            {/* Pass Nodes */}
            {projectedNodes.map((node, i) => {
              const reached = i <= activePassStep;
              const isNet = node.player === 'NET';
              return (
                <g
                  key={`${node.step}-${node.player}`}
                  onClick={() => {
                    setProgress(i / Math.max(1, projectedNodes.length - 1));
                    setIsPlaying(false);
                  }}
                  className="cursor-pointer"
                >
                  {reached && (
                    <circle
                      cx={node.px}
                      cy={node.py}
                      r={isNet ? 15 : 17}
                      fill={teamColors.accent || '#38BDF8'}
                      opacity={0.22}
                    />
                  )}
                  <circle
                    cx={node.px}
                    cy={node.py}
                    r={isNet ? 8 : 11}
                    fill={
                      isNet
                        ? '#22B14C'
                        : reached
                        ? teamColors.primary
                        : '#0f172a'
                    }
                    stroke={reached ? '#FFFFFF' : 'rgba(255,255,255,0.45)'}
                    strokeWidth={reached ? 2.2 : 1.3}
                  />
                  <text
                    x={node.px}
                    y={node.py + 3.5}
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="9.5"
                    fontWeight="800"
                    fontFamily="monospace"
                  >
                    {isNet ? 'G' : node.step}
                  </text>
                  {!isNet && (
                    <g transform={`translate(${node.px}, ${node.py + 21})`}>
                      <rect
                        x="-42"
                        y="-8"
                        width="84"
                        height="15"
                        rx="4"
                        fill="rgba(5, 8, 20, 0.86)"
                        stroke={reached ? teamColors.accent : 'rgba(255,255,255,0.22)'}
                        strokeWidth="0.9"
                      />
                      <text
                        x="0"
                        y="2.5"
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fontSize="8.5"
                        fontWeight="700"
                      >
                        {node.player.split(' ').slice(-1)[0]}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {/* Moving Football Along D3 Path */}
            <g transform={`translate(${ballCoord.x}, ${ballCoord.y})`} filter="url(#gcGlow)">
              <circle r="10.5" fill="#FFFFFF" stroke="#0f172a" strokeWidth="1.6" />
              <polygon points="0,-4.8 4.6,-1.5 2.8,3.8 -2.8,3.8 -4.6,-1.5" fill="#0f172a" />
              <circle r="15" fill="none" stroke="#F5B800" strokeWidth="1.2" opacity={0.7} />
            </g>
          </svg>

          {/* Scrubber Bar */}
          <div className="px-4 py-2 bg-[#061d12] border-t border-emerald-400/20 flex items-center gap-3">
            <span className="text-[10px] font-mono text-emerald-300 font-bold uppercase shrink-0">
              Timeline Scrubber
            </span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(progress * 100)}
              onChange={(e) => {
                setIsPlaying(false);
                setProgress(Number(e.target.value) / 100);
              }}
              aria-label="Scrub goal chain animation"
              className="w-full accent-emerald-400 cursor-pointer"
            />
            <span className="text-[10px] font-mono text-white tabular-nums shrink-0">
              {Math.round(progress * 100)}%
            </span>
          </div>
        </div>

        {/* Right 4 cols: Step-by-Step Pass Cards & Metrics */}
        <div className="lg:col-span-4 space-y-3">
          <div className="rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => onSelectNation?.(activeChain.team.id)}
                className="inline-flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white hover:text-blue-600 cursor-pointer"
              >
                <NationalFlag code={activeChain.team.code} shape="diamond" size="xs" />
                <span>{activeChain.team.name} Goal · {activeChain.minuteLabel}</span>
              </button>
              <span className="font-mono text-[10px] font-bold text-amber-600 dark:text-[#F5B800]">
                xG Chain {activeChain.xgChain}
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
              <span>{activeChain.nodes.length - 1} Pass Actions</span>
              <span>Build Duration: {activeChain.durationSec}s</span>
            </div>
          </div>

          <div className="space-y-1.5">
            {activeChain.nodes.map((node, i) => {
              const isCurrent = i === activePassStep;
              return (
                <motion.button
                  key={`step-${node.step}-${node.player}`}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setProgress(i / Math.max(1, activeChain.nodes.length - 1));
                  }}
                  animate={{ scale: isCurrent ? 1.015 : 1 }}
                  className={`w-full text-left rounded-xl p-2.5 border transition-colors cursor-pointer ${
                    isCurrent
                      ? 'bg-sky-50 dark:bg-sky-500/15 border-blue-500 dark:border-sky-400'
                      : 'bg-white dark:bg-[#101835] border-slate-200 dark:border-white/10 hover:border-blue-400/60'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono">
                    <span className="font-bold text-blue-700 dark:text-sky-300 flex items-center gap-1">
                      <Zap className="w-3 h-3" />
                      <span>STEP 0{node.step} · {node.passType}</span>
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      ({node.x}m, {node.y}m)
                    </span>
                  </div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white mt-0.5">
                    {node.player === 'NET' ? `${activeChain.scorerName} · Goal Confirmed` : node.player}
                  </div>
                  <div className="text-[11px] text-slate-600 dark:text-slate-300">
                    {node.action}
                  </div>
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
