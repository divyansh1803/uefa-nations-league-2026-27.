import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Activity,
  Award,
  Calendar,
  Crosshair,
  Flame,
  GitCompare,
  History as HistoryIcon,
  Play,
  Search,
  Sparkles,
  Swords,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  CycleTacticalAxis,
  HistoricalPerformanceCycle,
  LeagueId,
  NationalTeam,
} from '../../types/competition';
import { buildBaselineHistoricalPerformanceCycles } from '../../data/historicalCycleArchives';
import { NationalFlag } from '../shared/NationalFlag';
import { LeagueDiamondBadge } from '../shared/NationsBrand';
import { useDisplayPreferences } from '../../context/DisplayPreferencesContext';

interface HistoricalPerformanceWidgetProps {
  teams: NationalTeam[];
  simulatedCycles: HistoricalPerformanceCycle[];
  onSelectNation: (teamId: string) => void;
  onSimulateKnockouts?: () => void;
  isSimulating?: boolean;
}

function buildRadarPolygonPoints(
  axes: CycleTacticalAxis[],
  key: 'champion' | 'runnerUp' | 'fieldAvg',
  cx: number,
  cy: number,
  maxRadius: number
): string {
  return axes
    .map((axis, idx) => {
      const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / axes.length;
      const ratio = Math.max(0.15, Math.min(1, axis[key] / 100));
      const r = maxRadius * ratio;
      const x = cx + r * Math.cos(angle);
      const y = cy + r * Math.sin(angle);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

export const HistoricalPerformanceWidget: React.FC<HistoricalPerformanceWidgetProps> = ({
  teams,
  simulatedCycles,
  onSelectNation,
  onSimulateKnockouts,
  isSimulating = false,
}) => {
  const { showLogos } = useDisplayPreferences();

  const baselineCycles = useMemo(
    () => buildBaselineHistoricalPerformanceCycles(teams),
    [teams]
  );

  // Newest user-simulated cycles first, followed by archived historical editions
  const allCycles = useMemo(
    () => [...[...simulatedCycles].reverse(), ...baselineCycles],
    [simulatedCycles, baselineCycles]
  );

  const [selectedCycleId, setSelectedCycleId] = useState<string>(
    () => allCycles[0]?.id ?? 'hist-2024–25'
  );
  const [compareCycleId, setCompareCycleId] = useState<string>(
    () => allCycles[1]?.id ?? allCycles[0]?.id ?? 'hist-2022–23'
  );
  const [hoveredMdIdx, setHoveredMdIdx] = useState<number | null>(null);
  const [shotReplayKey, setShotReplayKey] = useState<number>(0);
  const [hoveredShotIdx, setHoveredShotIdx] = useState<number | null>(null);
  const [matchFilter, setMatchFilter] = useState<'all' | 'knockout' | 'group'>('all');
  const [rankingLeague, setRankingLeague] = useState<'ALL' | LeagueId>('ALL');
  const [rankingSearch, setRankingSearch] = useState('');

  const prevSimCountRef = useRef(simulatedCycles.length);

  // Auto-focus newly generated simulated cycle only when simulatedCycles grows
  useEffect(() => {
    if (simulatedCycles.length > prevSimCountRef.current) {
      const latest = simulatedCycles[simulatedCycles.length - 1];
      setSelectedCycleId(latest.id);
      if (allCycles.length > 1) {
        const alt = allCycles.find((c) => c.id !== latest.id);
        if (alt) setCompareCycleId(alt.id);
      }
    }
    prevSimCountRef.current = simulatedCycles.length;
  }, [simulatedCycles, allCycles]);

  const activeCycle =
    allCycles.find((c) => c.id === selectedCycleId) ?? allCycles[0];
  const compareCycle =
    allCycles.find((c) => c.id === compareCycleId && c.id !== activeCycle?.id) ??
    allCycles.find((c) => c.id !== activeCycle?.id) ??
    activeCycle;

  const filteredMatches = useMemo(() => {
    if (!activeCycle) return [];
    return activeCycle.matchRecords.filter((m) => {
      if (matchFilter === 'knockout') return m.isKnockout;
      if (matchFilter === 'group') return !m.isKnockout;
      return true;
    });
  }, [activeCycle, matchFilter]);

  const filteredRankings = useMemo(() => {
    if (!activeCycle) return [];
    const q = rankingSearch.trim().toLowerCase();
    return activeCycle.teamRankings.filter((r) => {
      if (rankingLeague !== 'ALL' && r.league !== rankingLeague) return false;
      if (!q) return true;
      return (
        r.teamName.toLowerCase().includes(q) ||
        r.teamCode.toLowerCase().includes(q) ||
        r.group.toLowerCase().includes(q) ||
        r.statusLabel.toLowerCase().includes(q)
      );
    });
  }, [activeCycle, rankingLeague, rankingSearch]);

  if (!activeCycle) return null;

  const topPointsLeader = activeCycle.teamRankings.reduce(
    (best, row) => (row.points > (best?.points ?? -1) ? row : best),
    activeCycle.teamRankings[0]
  );

  // Delta calculations vs comparison cycle
  const goalsPerMatchDelta = Number(
    (activeCycle.avgGoalsPerMatch - (compareCycle?.avgGoalsPerMatch ?? activeCycle.avgGoalsPerMatch)).toFixed(2)
  );
  const cleanSheetDelta =
    activeCycle.analytics.cleanSheetRatePct -
    (compareCycle?.analytics.cleanSheetRatePct ?? activeCycle.analytics.cleanSheetRatePct);
  const eloDelta =
    activeCycle.analytics.championElo -
    (compareCycle?.analytics.championElo ?? activeCycle.analytics.championElo);

  // Matchday Wave Chart geometry
  const wave = activeCycle.analytics.matchdayWave;
  const maxWaveVal = Math.max(20, ...wave.map((w) => Math.max(w.goals, w.xg)));
  const waveW = 320;
  const waveH = 122;
  const padX = 24;
  const padY = 18;
  const plotW = waveW - padX * 2;
  const plotH = waveH - padY * 2;

  const goalCoords = wave.map((w, idx) => ({
    x: padX + (idx / Math.max(1, wave.length - 1)) * plotW,
    y: padY + plotH - (w.goals / maxWaveVal) * plotH,
    ...w,
  }));
  const xgCoords = wave.map((w, idx) => ({
    x: padX + (idx / Math.max(1, wave.length - 1)) * plotW,
    y: padY + plotH - (w.xg / maxWaveVal) * plotH,
    ...w,
  }));

  const goalPathD = goalCoords
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');
  const goalAreaD = `${goalPathD} L ${goalCoords[goalCoords.length - 1]?.x.toFixed(1) ?? padX} ${(
    padY + plotH
  ).toFixed(1)} L ${goalCoords[0]?.x.toFixed(1) ?? padX} ${(padY + plotH).toFixed(1)} Z`;
  const xgPathD = xgCoords
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');

  // Radar geometry
  const radarCx = 115;
  const radarCy = 104;
  const radarR = 72;
  const axes = activeCycle.analytics.tacticalDna;
  const champPoly = buildRadarPolygonPoints(axes, 'champion', radarCx, radarCy, radarR);
  const runnerPoly = buildRadarPolygonPoints(axes, 'runnerUp', radarCx, radarCy, radarR);
  const avgPoly = buildRadarPolygonPoints(axes, 'fieldAvg', radarCx, radarCy, radarR);

  return (
    <section
      data-testid="historical-performance-widget"
      className="unl-glass w-full min-w-0 rounded-2xl border border-slate-200 dark:border-sky-400/25 p-4 sm:p-5 space-y-4 overflow-hidden"
    >
      {/* Header + Year/Cycle Selector */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-200 dark:border-white/10 pb-4">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.16em] text-blue-700 dark:text-sky-300 font-bold">
            <HistoryIcon className="w-4 h-4 shrink-0" />
            <span>Historical Performance · Multi-Cycle Telemetry &amp; Standings</span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
            Historical Performance
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            Select previous simulated tournament years or official cycles to explore match records, xG momentum, tactical DNA, and rankings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <Calendar className="w-3.5 h-3.5 text-blue-600 dark:text-sky-300" />
            <span className="font-semibold">Cycle Year:</span>
            <select
              aria-label="Select tournament cycle year"
              data-testid="historical-performance-year-select"
              value={activeCycle.id}
              onChange={(e) => setSelectedCycleId(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#0a1024] border border-slate-300 dark:border-white/15 text-xs font-semibold text-slate-900 dark:text-white cursor-pointer"
            >
              {allCycles.map((cycle) => (
                <option key={cycle.id} value={cycle.id}>
                  {cycle.yearLabel} · {cycle.championCode} ({cycle.cycleType === 'simulated' ? 'Simulated' : 'Archive'})
                </option>
              ))}
            </select>
          </label>

          {onSimulateKnockouts && (
            <button
              type="button"
              onClick={onSimulateKnockouts}
              disabled={isSimulating}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2B8CE5] hover:bg-[#3B9DF5] disabled:opacity-60 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isSimulating ? 'Simulating...' : 'Simulate New Cycle'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Quick-Select Cycle Pills + Cycle-vs-Cycle Comparator */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {allCycles.map((cycle) => {
            const isSelected = cycle.id === activeCycle.id;
            const isSim = cycle.cycleType === 'simulated';
            return (
              <button
                key={cycle.id}
                type="button"
                onClick={() => setSelectedCycleId(cycle.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                  isSelected
                    ? 'unl-active-tab text-white border-transparent shadow-sm'
                    : 'bg-slate-50 dark:bg-[#0a1024] border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-300 hover:border-blue-400'
                }`}
              >
                {showLogos && <NationalFlag code={cycle.championCode} shape="diamond" size="xs" />}
                <span>{cycle.yearLabel}</span>
                <span
                  className={`px-1.5 py-0.5 rounded font-mono text-[9px] font-bold uppercase ${
                    isSelected
                      ? 'bg-white/20 text-white'
                      : isSim
                      ? 'bg-amber-500/15 text-amber-700 dark:text-[#F5B800]'
                      : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  }`}
                >
                  {isSim ? 'SIM' : 'HIST'}
                </span>
              </button>
            );
          })}
        </div>

        {/* Cycle-vs-Cycle Delta Comparator Strip */}
        {compareCycle && compareCycle.id !== activeCycle.id && (
          <div className="inline-flex flex-wrap items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-[11px]">
            <span className="inline-flex items-center gap-1 font-mono font-bold text-slate-600 dark:text-sky-300">
              <GitCompare className="w-3.5 h-3.5" />
              <span>Delta vs</span>
            </span>
            <select
              aria-label="Compare against tournament cycle"
              value={compareCycle.id}
              onChange={(e) => setCompareCycleId(e.target.value)}
              className="px-2 py-0.5 rounded bg-white dark:bg-[#101835] border border-slate-300 dark:border-white/15 font-mono text-[11px] font-semibold text-slate-900 dark:text-white cursor-pointer"
            >
              {allCycles
                .filter((c) => c.id !== activeCycle.id)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.yearLabel}
                  </option>
                ))}
            </select>
            <span
              className={`font-mono font-bold px-1.5 py-0.5 rounded ${
                goalsPerMatchDelta >= 0
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-[#2FC85D]'
                  : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
              }`}
            >
              {goalsPerMatchDelta >= 0 ? `+${goalsPerMatchDelta}` : goalsPerMatchDelta} G/M
            </span>
            <span
              className={`font-mono font-bold px-1.5 py-0.5 rounded ${
                cleanSheetDelta >= 0
                  ? 'bg-sky-500/15 text-blue-700 dark:text-sky-300'
                  : 'bg-amber-500/15 text-amber-700 dark:text-[#F5B800]'
              }`}
            >
              {cleanSheetDelta >= 0 ? `+${cleanSheetDelta}` : cleanSheetDelta}% CS
            </span>
            <span className="font-mono font-bold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-[#F5B800]">
              {eloDelta >= 0 ? `+${eloDelta}` : eloDelta} Champ Elo
            </span>
          </div>
        )}
      </div>

      {/* Selected Cycle Content */}
      <motion.div
        key={activeCycle.id}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="space-y-4"
      >
        {/* 4 Summary KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() => onSelectNation(activeCycle.championId)}
            className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 hover:border-amber-400/60 p-3.5 text-left transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-amber-600 dark:text-[#F5B800] font-bold">
              <span>Cycle Champion</span>
              <Trophy className="w-3.5 h-3.5" />
            </div>
            <div className="flex items-center gap-2 mt-1.5">
              {showLogos && (
                <NationalFlag code={activeCycle.championCode} shape="diamond" size="sm" />
              )}
              <span className="font-display text-lg font-bold text-slate-900 dark:text-white truncate">
                {activeCycle.championName}
              </span>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 truncate">
              Host: {activeCycle.finalsHost} · POTF: {activeCycle.analytics.potfWinner}
            </div>
          </button>

          <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3.5">
            <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-blue-600 dark:text-sky-300 font-bold">
              <span>Showpiece &amp; Golden Boot</span>
              <Swords className="w-3.5 h-3.5" />
            </div>
            <div className="font-display text-lg font-bold text-slate-900 dark:text-white mt-1.5 truncate">
              {activeCycle.finalScoreline}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 truncate">
              Top Scorer: {activeCycle.analytics.topScorerLabel}
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3.5">
            <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-emerald-700 dark:text-[#2FC85D] font-bold">
              <span>Matches &amp; Scoring Rate</span>
              <Flame className="w-3.5 h-3.5" />
            </div>
            <div className="font-mono text-lg font-extrabold text-slate-900 dark:text-white mt-1.5 tabular-nums">
              {activeCycle.totalGoals} Goals · {activeCycle.totalMatches} Matches
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-mono tabular-nums">
              {activeCycle.avgGoalsPerMatch} G/M · CS {activeCycle.analytics.cleanSheetRatePct}% · 75&apos;+ {activeCycle.analytics.lateGoalsSharePct}%
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3.5">
            <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-rose-600 dark:text-rose-300 font-bold">
              <span>Giant-Killer &amp; Points Leader</span>
              <Zap className="w-3.5 h-3.5" />
            </div>
            <div className="font-display text-base font-bold text-slate-900 dark:text-white mt-1.5 truncate">
              {activeCycle.analytics.giantKillerLabel}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 truncate">
              Leader: {topPointsLeader ? `${topPointsLeader.teamName} (${topPointsLeader.points} pts)` : '—'}
            </div>
          </div>
        </div>

        {/* 3 Animated Visualizations Row: Tactical DNA Radar + Matchday xG Wave + Final Territory Pitch */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch min-w-0">
          {/* Viz 1: Animated SVG Tactical DNA Radar (4 Cols) */}
          <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/90 dark:bg-[#0a1024] p-3.5 flex flex-col justify-between min-w-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-blue-600 dark:text-sky-300" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                  Tactical DNA Radar
                </h3>
              </div>
              <span className="font-mono text-[10px] text-amber-600 dark:text-[#F5B800] font-bold">
                {activeCycle.championCode} vs {activeCycle.runnerUpCode}
              </span>
            </div>

            <div className="flex items-center justify-center py-1">
              <svg viewBox="0 0 230 208" className="w-full max-w-[245px] h-auto overflow-visible">
                {[0.35, 0.65, 1].map((ring) => (
                  <polygon
                    key={ring}
                    points={axes
                      .map((_, idx) => {
                        const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / axes.length;
                        const r = radarR * ring;
                        return `${(radarCx + r * Math.cos(angle)).toFixed(1)},${(
                          radarCy +
                          r * Math.sin(angle)
                        ).toFixed(1)}`;
                      })
                      .join(' ')}
                    fill="none"
                    stroke="var(--unl-svg-grid)"
                    strokeWidth="1"
                  />
                ))}
                {axes.map((axis, idx) => {
                  const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / axes.length;
                  const lx = radarCx + (radarR + 17) * Math.cos(angle);
                  const ly = radarCy + (radarR + 14) * Math.sin(angle);
                  const ex = radarCx + radarR * Math.cos(angle);
                  const ey = radarCy + radarR * Math.sin(angle);
                  return (
                    <g key={axis.label}>
                      <line
                        x1={radarCx}
                        y1={radarCy}
                        x2={ex}
                        y2={ey}
                        stroke="var(--unl-svg-grid)"
                        strokeWidth="1"
                      />
                      <text
                        x={lx}
                        y={ly}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fill="var(--unl-svg-muted)"
                        className="text-[9px] font-mono font-semibold"
                      >
                        {axis.label}
                      </text>
                    </g>
                  );
                })}

                {/* Field Avg baseline */}
                <polygon
                  points={avgPoly}
                  fill="rgba(148, 163, 184, 0.14)"
                  stroke="rgba(148, 163, 184, 0.5)"
                  strokeWidth="1"
                  strokeDasharray="3 2"
                />

                {/* Animated Runner-up Polygon */}
                <motion.polygon
                  initial={false}
                  animate={{ points: runnerPoly }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  fill="rgba(56, 189, 248, 0.18)"
                  stroke="#38BDF8"
                  strokeWidth="1.6"
                />

                {/* Animated Champion Polygon */}
                <motion.polygon
                  initial={false}
                  animate={{ points: champPoly }}
                  transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                  fill="rgba(245, 184, 0, 0.24)"
                  stroke="#F5B800"
                  strokeWidth="2.1"
                />
              </svg>
            </div>

            <div className="flex items-center justify-center gap-4 text-[10px] font-mono text-slate-600 dark:text-slate-300">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-[#F5B800]" />
                {activeCycle.championCode}
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-[#38BDF8]" />
                {activeCycle.runnerUpCode}
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-400" />
                Avg
              </span>
            </div>
          </div>

          {/* Viz 2: Animated Matchday Scoring & xG Wave + League Tiers (4 Cols) */}
          <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/90 dark:bg-[#0a1024] p-3.5 flex flex-col justify-between gap-2.5 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-emerald-600 dark:text-[#2FC85D]" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                  MD1–MD6 Goals vs xG Wave
                </h3>
              </div>
              <span className="font-mono text-[10px] text-emerald-700 dark:text-[#2FC85D] font-bold tabular-nums">
                {hoveredMdIdx !== null && wave[hoveredMdIdx]
                  ? `${wave[hoveredMdIdx].matchday}: ${wave[hoveredMdIdx].goals}G / ${wave[hoveredMdIdx].xg} xG`
                  : `Poss: ${activeCycle.analytics.championPossessionPct}%`}
              </span>
            </div>

            <svg viewBox={`0 0 ${waveW} ${waveH}`} className="w-full h-28 overflow-visible">
              <defs>
                <linearGradient id={`wave-fill-${activeCycle.id}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2FC85D" stopOpacity="0.34" />
                  <stop offset="100%" stopColor="#2FC85D" stopOpacity="0.02" />
                </linearGradient>
              </defs>
              {[0.25, 0.5, 0.75, 1].map((g) => {
                const y = padY + plotH * (1 - g);
                return (
                  <line
                    key={g}
                    x1={padX}
                    y1={y}
                    x2={waveW - padX}
                    y2={y}
                    stroke="var(--unl-svg-grid)"
                    strokeWidth="1"
                  />
                );
              })}

              <path d={goalAreaD} fill={`url(#wave-fill-${activeCycle.id})`} />

              <motion.path
                d={xgPathD}
                fill="none"
                stroke="#38BDF8"
                strokeWidth="1.8"
                strokeDasharray="4 3"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.65, ease: 'easeOut' }}
              />

              <motion.path
                d={goalPathD}
                fill="none"
                stroke="#2FC85D"
                strokeWidth="2.4"
                strokeLinecap="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.7, ease: 'easeOut' }}
              />

              {goalCoords.map((pt, idx) => (
                <g
                  key={pt.matchday}
                  onMouseEnter={() => setHoveredMdIdx(idx)}
                  onMouseLeave={() => setHoveredMdIdx(null)}
                  className="cursor-pointer"
                >
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={hoveredMdIdx === idx ? 5 : 3.4}
                    fill="#2FC85D"
                    stroke="#070D1F"
                    strokeWidth="1.5"
                  />
                  <text
                    x={pt.x}
                    y={waveH - 2}
                    textAnchor="middle"
                    fill="var(--unl-svg-muted)"
                    className="text-[9px] font-mono"
                  >
                    {pt.matchday}
                  </text>
                </g>
              ))}
            </svg>

            {/* Animated League A-D Scoring Intensity Bars */}
            <div className="space-y-1.5">
              {activeCycle.analytics.leagueBreakdown.map((lb) => {
                const widthPct = Math.min(100, Math.round((lb.avgGoals / 4) * 100));
                return (
                  <div key={lb.league} className="space-y-0.5 text-[10px] font-mono">
                    <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                      <span className="font-bold">League {lb.league}</span>
                      <span className="tabular-nums">
                        {lb.avgGoals} G/M · H {lb.homeWinPct}% / D {lb.drawPct}% / A {lb.awayWinPct}%
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${widthPct}%` }}
                        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                        className="h-full rounded-full bg-gradient-to-r from-[#1D63EB] via-[#38BDF8] to-[#2FC85D]"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Viz 3: Animated Final Territory & Shotmap Replay Mini-Pitch (4 Cols) */}
          <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/90 dark:bg-[#0a1024] p-3.5 flex flex-col justify-between gap-2.5 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <Crosshair className="w-4 h-4 text-amber-500 dark:text-[#F5B800] shrink-0" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white truncate">
                  Finals Shotmap Replay
                </h3>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="font-mono text-[10px] text-slate-500 dark:text-slate-300">
                  {activeCycle.analytics.pitchTerritory.shotsOnTarget} SOT · {activeCycle.analytics.pitchTerritory.bigChances} BC
                </span>
                <button
                  type="button"
                  data-testid="historical-shotmap-replay-btn"
                  onClick={() => setShotReplayKey((k) => k + 1)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-[#F5B800] font-mono text-[10px] font-bold cursor-pointer transition-colors"
                >
                  <Play className="w-2.5 h-2.5" />
                  <span>Replay</span>
                </button>
              </div>
            </div>

            {/* Animated Tactical Shotmap Pitch */}
            <div
              className="relative h-32 rounded-xl overflow-hidden border border-emerald-500/35 shadow-inner"
              style={{
                background:
                  'repeating-linear-gradient(90deg, #0b3a24 0%, #0b3a24 12.5%, #0f472d 12.5%, #0f472d 25%)',
              }}
            >
              <svg
                key={`${activeCycle.id}-shots-${shotReplayKey}`}
                viewBox="0 0 100 60"
                preserveAspectRatio="none"
                className="absolute inset-0 w-full h-full"
              >
                <rect x="3" y="3" width="94" height="54" fill="none" stroke="rgba(255,255,255,0.38)" strokeWidth="0.6" />
                <line x1="50" y1="3" x2="50" y2="57" stroke="rgba(255,255,255,0.34)" strokeWidth="0.6" />
                <circle cx="50" cy="30" r="8" fill="none" stroke="rgba(255,255,255,0.34)" strokeWidth="0.6" />
                <rect x="3" y="16" width="12" height="28" fill="none" stroke="rgba(255,255,255,0.34)" strokeWidth="0.6" />
                <rect x="85" y="16" width="12" height="28" fill="none" stroke="rgba(255,255,255,0.34)" strokeWidth="0.6" />

                {/* Animated Shot Trajectories & Goal Pulse Rings */}
                {activeCycle.analytics.pitchTerritory.shotDots.map((dot, idx) => {
                  const cy = (dot.y / 100) * 60;
                  const targetX = dot.side === 'champ' ? 97 : 3;
                  const spreadY = 27 + ((idx * 3) % 7);
                  const pathD = `M ${dot.x} ${cy.toFixed(1)} L ${targetX} ${spreadY}`;
                  const strokeColor = dot.isGoal
                    ? '#F5B800'
                    : dot.side === 'champ'
                    ? '#34D399'
                    : '#38BDF8';

                  return (
                    <g
                      key={`traj-${idx}`}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredShotIdx(idx)}
                      onMouseLeave={() => setHoveredShotIdx(null)}
                    >
                      <motion.path
                        d={pathD}
                        fill="none"
                        stroke={strokeColor}
                        strokeWidth={dot.isGoal ? 0.95 : 0.55}
                        strokeDasharray={dot.isGoal ? undefined : '1.4 1.1'}
                        strokeLinecap="round"
                        initial={{ pathLength: 0, opacity: 0 }}
                        animate={{
                          pathLength: 1,
                          opacity: hoveredShotIdx === idx ? 1 : dot.isGoal ? 0.92 : 0.45,
                        }}
                        transition={{ delay: idx * 0.08, duration: 0.42, ease: 'easeOut' }}
                      />

                      {dot.isGoal && (
                        <motion.circle
                          cx={dot.x}
                          cy={cy}
                          r={2.2}
                          fill="none"
                          stroke="#F5B800"
                          strokeWidth="0.55"
                          initial={{ r: 1.4, opacity: 0.9 }}
                          animate={{ r: [1.4, 5.2], opacity: [0.9, 0] }}
                          transition={{
                            delay: idx * 0.08 + 0.25,
                            duration: 1.5,
                            repeat: Infinity,
                            ease: 'easeOut',
                          }}
                        />
                      )}

                      <motion.circle
                        cx={dot.x}
                        cy={cy}
                        r={dot.isGoal ? 2.1 : hoveredShotIdx === idx ? 1.9 : 1.35}
                        fill={strokeColor}
                        stroke="#ffffff"
                        strokeWidth={dot.isGoal ? 0.65 : 0.4}
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ delay: idx * 0.08, duration: 0.22 }}
                      />
                    </g>
                  );
                })}
              </svg>

              {hoveredShotIdx !== null && activeCycle.analytics.pitchTerritory.shotDots[hoveredShotIdx] && (
                <div className="absolute bottom-1.5 left-2 bg-black/80 backdrop-blur-sm border border-white/15 rounded px-2 py-0.5 text-[10px] font-mono text-white pointer-events-none">
                  {activeCycle.analytics.pitchTerritory.shotDots[hoveredShotIdx].side === 'champ'
                    ? activeCycle.championCode
                    : activeCycle.runnerUpCode}{' '}
                  ·{' '}
                  {activeCycle.analytics.pitchTerritory.shotDots[hoveredShotIdx].isGoal
                    ? 'GOAL ★'
                    : 'Attempt'}{' '}
                  · {(0.09 + ((hoveredShotIdx * 7) % 28) / 100).toFixed(2)} xG
                </div>
              )}
            </div>

            {/* Attacking Channel Bars */}
            <div className="space-y-1.5 text-[10px] font-mono">
              <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                <span>Left {activeCycle.analytics.pitchTerritory.leftPct}%</span>
                <span>Zone 14 {activeCycle.analytics.pitchTerritory.centerPct}%</span>
                <span>Right {activeCycle.analytics.pitchTerritory.rightPct}%</span>
              </div>
              <div className="h-2 rounded-full overflow-hidden flex bg-slate-200 dark:bg-slate-800">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${activeCycle.analytics.pitchTerritory.leftPct}%` }}
                  transition={{ duration: 0.45 }}
                  className="bg-blue-500"
                />
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${activeCycle.analytics.pitchTerritory.centerPct}%` }}
                  transition={{ duration: 0.45 }}
                  className="bg-[#F5B800]"
                />
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${activeCycle.analytics.pitchTerritory.rightPct}%` }}
                  transition={{ duration: 0.45 }}
                  className="bg-[#2FC85D]"
                />
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 pt-0.5">
                <span className="inline-flex items-center gap-1">
                  <Award className="w-3 h-3 text-amber-500" />
                  <span>Shootouts: {activeCycle.analytics.penaltyShootouts}</span>
                </span>
                <span>Champ Elo: {activeCycle.analytics.championElo}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Dual Column: Match Records Summary (5 Cols) + Team Rankings Table (7 Cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch min-w-0">
          {/* Match Records Summary */}
          <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#0a1024] p-3.5 sm:p-4 flex flex-col gap-3 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Match Records ({activeCycle.yearLabel})
              </h3>
              <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 text-[11px]">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'knockout', label: 'Knockouts' },
                    { id: 'group', label: 'Groups' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setMatchFilter(tab.id)}
                    className={`px-2 py-1 rounded-md font-semibold cursor-pointer transition-colors ${
                      matchFilter === tab.id
                        ? 'unl-active-tab text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
              {filteredMatches.map((m) => (
                <div
                  key={m.id}
                  className={`rounded-xl border p-2.5 text-xs space-y-1.5 ${
                    m.isKnockout
                      ? 'bg-white dark:bg-[#111938] border-amber-400/35'
                      : 'bg-white dark:bg-[#101835] border-slate-200 dark:border-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-slate-500 dark:text-slate-400">
                    <span
                      className={`font-bold uppercase ${
                        m.isKnockout
                          ? 'text-amber-600 dark:text-[#F5B800]'
                          : 'text-blue-600 dark:text-sky-300'
                      }`}
                    >
                      {m.stageLabel}
                    </span>
                    <span>{m.dateLabel}</span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectNation(m.homeTeamId)}
                      className="flex items-center gap-1.5 min-w-0 flex-1 text-left font-semibold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-sky-300 cursor-pointer"
                    >
                      {showLogos && <NationalFlag code={m.homeCode} shape="diamond" size="xs" />}
                      <span className="truncate">{m.homeName}</span>
                    </button>

                    <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-[#080f24] border border-slate-200 dark:border-white/15 font-mono font-extrabold text-slate-900 dark:text-white shrink-0 tabular-nums">
                      {m.scoreDisplay}
                    </span>

                    <button
                      type="button"
                      onClick={() => onSelectNation(m.awayTeamId)}
                      className="flex items-center justify-end gap-1.5 min-w-0 flex-1 text-right font-semibold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-sky-300 cursor-pointer"
                    >
                      <span className="truncate">{m.awayName}</span>
                      {showLogos && <NationalFlag code={m.awayCode} shape="diamond" size="xs" />}
                    </button>
                  </div>

                  {m.outcomeNote && (
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                      {m.outcomeNote}
                    </div>
                  )}
                </div>
              ))}
              {filteredMatches.length === 0 && (
                <div className="text-center py-6 text-xs text-slate-500 dark:text-slate-400">
                  No match records match the selected stage filter.
                </div>
              )}
            </div>
          </div>

          {/* Team Rankings Table from Selected Cycle */}
          <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#0a1024] p-3.5 sm:p-4 flex flex-col gap-3 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Team Rankings ({activeCycle.yearLabel})
              </h3>

              <div className="flex flex-wrap items-center gap-1.5">
                <div className="relative">
                  <Search className="w-3 h-3 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={rankingSearch}
                    onChange={(e) => setRankingSearch(e.target.value)}
                    placeholder="Filter nation..."
                    aria-label="Filter cycle rankings by nation"
                    className="pl-7 pr-2 py-1 rounded-lg bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/15 text-[11px] text-slate-900 dark:text-white w-32 focus:outline-none focus:ring-2 focus:ring-sky-400/50"
                  />
                </div>
                {(['ALL', 'A', 'B', 'C', 'D'] as const).map((lg) => (
                  <button
                    key={lg}
                    type="button"
                    onClick={() => setRankingLeague(lg)}
                    className={`px-2 py-1 rounded-md text-[10px] font-mono font-bold border cursor-pointer transition-colors ${
                      rankingLeague === lg
                        ? 'unl-active-tab text-white border-transparent'
                        : 'bg-white dark:bg-[#101835] border-slate-200 dark:border-white/12 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {lg === 'ALL' ? 'All' : `Lg ${lg}`}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto max-h-[340px] overflow-y-auto rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c142e]">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 z-10 bg-slate-100 dark:bg-[#101a3a] text-[10px] font-mono uppercase text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-white/10">
                  <tr>
                    <th className="py-2 pl-3 pr-2">#</th>
                    <th className="py-2 px-2">Nation</th>
                    <th className="py-2 px-2">Lg / Grp</th>
                    <th className="py-2 px-2 text-right">W-D-L</th>
                    <th className="py-2 px-2 text-right">GF:GA</th>
                    <th className="py-2 px-2 text-right">xGD</th>
                    <th className="py-2 px-2 text-right">Pts</th>
                    <th className="py-2 pl-2 pr-3">Cycle Outcome</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80 dark:divide-white/8 font-mono tabular-nums">
                  {filteredRankings.map((row) => (
                    <tr
                      key={`${activeCycle.id}-${row.teamId}`}
                      className="hover:bg-slate-50 dark:hover:bg-white/[0.04]"
                    >
                      <td className="py-2 pl-3 pr-2 font-bold text-slate-700 dark:text-slate-300">
                        #{row.rank}
                      </td>
                      <td className="py-2 px-2 font-sans">
                        <button
                          type="button"
                          onClick={() => onSelectNation(row.teamId)}
                          className="inline-flex items-center gap-2 font-semibold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-sky-300 cursor-pointer"
                        >
                          {showLogos && (
                            <NationalFlag code={row.teamCode} shape="diamond" size="xs" />
                          )}
                          <span>{row.teamName}</span>
                        </button>
                      </td>
                      <td className="py-2 px-2">
                        <span className="inline-flex items-center gap-1.5">
                          <LeagueDiamondBadge league={row.league} size="sm" />
                          <span className="text-[11px] text-slate-600 dark:text-slate-300">
                            {row.group}
                          </span>
                        </span>
                      </td>
                      <td className="py-2 px-2 text-right text-slate-600 dark:text-slate-300">
                        {row.won}-{row.drawn}-{row.lost}
                      </td>
                      <td className="py-2 px-2 text-right text-slate-800 dark:text-slate-200">
                        {row.goalsFor}:{row.goalsAgainst}
                      </td>
                      <td
                        className={`py-2 px-2 text-right font-semibold ${
                          row.xgDiff >= 0
                            ? 'text-emerald-700 dark:text-[#2FC85D]'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {row.xgDiff >= 0 ? `+${row.xgDiff}` : row.xgDiff}
                      </td>
                      <td className="py-2 px-2 text-right font-bold text-slate-900 dark:text-white">
                        {row.points}
                      </td>
                      <td className="py-2 pl-2 pr-3 font-sans text-[11px] text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {row.statusLabel}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 pt-1">
          <span>{activeCycle.dataDisclaimer}</span>
          <span className="font-mono">
            {simulatedCycles.length} simulated cycle{simulatedCycles.length === 1 ? '' : 's'} archived this session
          </span>
        </div>
      </motion.div>
    </section>
  );
};
