import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowUpRight, TrendingUp } from 'lucide-react';
import {
  FixtureMatch,
  GroupId,
  GroupStandingRow,
  LeagueId,
  NationalTeam,
} from '../../types/competition';
import { getNationalTeamColors } from '../../data/nationalTeamColors';
import { useDisplayPreferences } from '../../context/DisplayPreferencesContext';
import { NationalFlag } from '../shared/NationalFlag';

interface PerformanceTrendChartProps {
  teams: NationalTeam[];
  fixtures: FixtureMatch[];
  standings: Record<GroupId, GroupStandingRow[]>;
  leagueFilter: 'ALL' | LeagueId;
  onSelectNation: (teamId: string) => void;
}

interface MatchdayPoint {
  mdLabel: string;
  matchday: number;
  points: number | null;
  gd: number | null;
  mdPoints: number | null;
  mdGd: number | null;
  scoreLabel: string;
  venueLabel: 'H' | 'A' | '—';
  opponentId: string | null;
  opponentCode: string;
  opponentName: string;
  result: 'W' | 'D' | 'L' | 'BYE' | 'SCH';
  dateLabel: string;
  isBye: boolean;
  gf: number;
  ga: number;
  hasDataOriginSimulated: boolean;
}

interface TrendTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: MatchdayPoint }>;
}

const CustomTrendTooltip: React.FC<TrendTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0].payload;

  return (
    <div className="rounded-xl border border-slate-200 dark:border-white/15 bg-white/95 dark:bg-[#101835]/95 backdrop-blur-md p-3 shadow-xl text-xs min-w-[210px] space-y-1.5">
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 dark:border-white/10 pb-1">
        <span className="font-mono font-bold text-slate-900 dark:text-white">{point.mdLabel}</span>
        <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
          {point.dateLabel}
        </span>
      </div>

      {point.isBye ? (
        <div className="text-slate-600 dark:text-slate-300">
          Bye matchday (3-team League D group)
        </div>
      ) : point.result === 'SCH' ? (
        <div className="text-slate-600 dark:text-slate-300">
          Scheduled · {point.venueLabel === 'H' ? 'vs' : '@'} {point.opponentName}
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2 text-slate-800 dark:text-slate-200 font-medium">
          <span>
            {point.venueLabel === 'H' ? 'Home vs' : 'Away @'} {point.opponentCode}
          </span>
          <span className="font-mono font-bold">
            {point.scoreLabel} ({point.result})
          </span>
        </div>
      )}

      {point.points !== null && point.gd !== null && (
        <div className="grid grid-cols-2 gap-2 pt-1 font-mono tabular-nums text-[11px]">
          <div className="rounded bg-slate-100 dark:bg-[#0a1024] px-2 py-1">
            <div className="text-[9px] text-slate-500 dark:text-slate-400">Cumul. Pts</div>
            <div className="font-bold text-blue-700 dark:text-sky-300">
              {point.points} pts
              {!point.isBye && point.mdPoints !== null && (
                <span className="text-[10px] opacity-80 ml-1">(+{point.mdPoints})</span>
              )}
            </div>
          </div>
          <div className="rounded bg-slate-100 dark:bg-[#0a1024] px-2 py-1">
            <div className="text-[9px] text-slate-500 dark:text-slate-400">Cumul. GD</div>
            <div className="font-bold text-emerald-700 dark:text-[#2FC85D]">
              {point.gd >= 0 ? `+${point.gd}` : point.gd}
              {!point.isBye && point.mdGd !== null && (
                <span className="text-[10px] opacity-80 ml-1">
                  ({point.mdGd >= 0 ? `+${point.mdGd}` : point.mdGd})
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const PerformanceTrendChart: React.FC<PerformanceTrendChartProps> = ({
  teams,
  fixtures,
  standings,
  leagueFilter,
  onSelectNation,
}) => {
  const { showLogos } = useDisplayPreferences();

  const teamById = useMemo(() => {
    const map = new Map<string, NationalTeam>();
    for (const t of teams) map.set(t.id, t);
    return map;
  }, [teams]);

  const filteredTeams = useMemo(() => {
    return teams
      .filter((t) => (leagueFilter === 'ALL' ? true : t.league === leagueFilter))
      .sort((a, b) => a.group.localeCompare(b.group) || a.unlRank - b.unlRank);
  }, [teams, leagueFilter]);

  const quickPickTeams = useMemo(() => {
    const groups = Object.values(standings)
      .map((rows) => rows[0])
      .filter((r): r is GroupStandingRow => Boolean(r))
      .filter((r) => (leagueFilter === 'ALL' ? true : r.team.league === leagueFilter))
      .sort((a, b) => b.points - a.points || b.goalDifference - a.goalDifference)
      .slice(0, 6)
      .map((r) => r.team);
    return groups;
  }, [standings, leagueFilter]);

  const [selectedTeamId, setSelectedTeamId] = useState<string>('esp');
  const [mdWindow, setMdWindow] = useState<'ALL' | 'MD1_4' | 'MD3_6'>('ALL');

  useEffect(() => {
    if (!filteredTeams.some((t) => t.id === selectedTeamId)) {
      setSelectedTeamId(quickPickTeams[0]?.id ?? filteredTeams[0]?.id ?? 'esp');
    }
  }, [filteredTeams, quickPickTeams, selectedTeamId]);

  const activeTeam =
    teamById.get(selectedTeamId) ?? filteredTeams[0] ?? teams[0];

  const teamColors = getNationalTeamColors(activeTeam.id);

  const trendData = useMemo<MatchdayPoint[]>(() => {
    const teamFixtures = fixtures
      .filter((f) => f.homeTeamId === activeTeam.id || f.awayTeamId === activeTeam.id)
      .sort((a, b) => a.matchday - b.matchday);

    const byMatchday = new Map<number, FixtureMatch>();
    for (const fx of teamFixtures) {
      byMatchday.set(fx.matchday, fx);
    }

    let runningPts = 0;
    let runningGd = 0;
    let runningGf = 0;
    let runningGa = 0;

    return [1, 2, 3, 4, 5, 6].map((md) => {
      const fx = byMatchday.get(md);
      if (!fx) {
        return {
          mdLabel: `MD${md}`,
          matchday: md,
          points: runningPts,
          gd: runningGd,
          mdPoints: null,
          mdGd: null,
          scoreLabel: 'BYE',
          venueLabel: '—',
          opponentId: null,
          opponentCode: 'BYE',
          opponentName: 'Bye Matchday',
          result: 'BYE',
          dateLabel: 'League D Bye',
          isBye: true,
          gf: runningGf,
          ga: runningGa,
          hasDataOriginSimulated: false,
        };
      }

      const isHome = fx.homeTeamId === activeTeam.id;
      const oppId = isHome ? fx.awayTeamId : fx.homeTeamId;
      const opp = teamById.get(oppId);

      if (fx.status !== 'finished' || fx.homeScore === null || fx.awayScore === null) {
        return {
          mdLabel: `MD${md}`,
          matchday: md,
          points: null,
          gd: null,
          mdPoints: null,
          mdGd: null,
          scoreLabel: 'TBD',
          venueLabel: isHome ? 'H' : 'A',
          opponentId: oppId,
          opponentCode: opp?.code ?? oppId.toUpperCase(),
          opponentName: opp?.name ?? oppId,
          result: 'SCH',
          dateLabel: fx.date,
          isBye: false,
          gf: runningGf,
          ga: runningGa,
          hasDataOriginSimulated: false,
        };
      }

      const teamGoals = isHome ? fx.homeScore : fx.awayScore;
      const oppGoals = isHome ? fx.awayScore : fx.homeScore;
      const mdPts = teamGoals > oppGoals ? 3 : teamGoals === oppGoals ? 1 : 0;
      const mdGd = teamGoals - oppGoals;
      const result: 'W' | 'D' | 'L' =
        teamGoals > oppGoals ? 'W' : teamGoals === oppGoals ? 'D' : 'L';

      runningPts += mdPts;
      runningGd += mdGd;
      runningGf += teamGoals;
      runningGa += oppGoals;

      return {
        mdLabel: `MD${md}`,
        matchday: md,
        points: runningPts,
        gd: runningGd,
        mdPoints: mdPts,
        mdGd,
        scoreLabel: `${teamGoals}–${oppGoals}`,
        venueLabel: isHome ? 'H' : 'A',
        opponentId: oppId,
        opponentCode: opp?.code ?? oppId.toUpperCase(),
        opponentName: opp?.name ?? oppId,
        result,
        dateLabel: fx.date,
        isBye: false,
        gf: runningGf,
        ga: runningGa,
        hasDataOriginSimulated: fx.isSimulated || fx.dataOrigin !== 'official',
      };
    });
  }, [fixtures, activeTeam.id, teamById]);

  const summary = useMemo(() => {
    const played = trendData.filter((d) => !d.isBye && d.result !== 'SCH');
    const latest = [...trendData].reverse().find((d) => d.points !== null);
    const bestGain = played.reduce<MatchdayPoint | null>((best, cur) => {
      if (cur.mdGd === null) return best;
      if (!best || (best.mdGd ?? -99) < cur.mdGd) return cur;
      return best;
    }, null);

    const maxPts = activeTeam.league === 'D' ? 12 : 18;
    const finalPts = latest?.points ?? 0;
    const finalGd = latest?.gd ?? 0;
    const finalGf = latest?.gf ?? 0;
    const finalGa = latest?.ga ?? 0;
    const anySimulated = trendData.some((d) => d.hasDataOriginSimulated);

    return {
      finalPts,
      maxPts,
      finalGd,
      finalGf,
      finalGa,
      bestGain,
      anySimulated,
      matchesPlayed: played.length,
    };
  }, [trendData, activeTeam.league]);

  const visibleTrendData = useMemo(() => {
    if (mdWindow === 'MD1_4') return trendData.slice(0, 4);
    if (mdWindow === 'MD3_6') return trendData.slice(2, 6);
    return trendData;
  }, [trendData, mdWindow]);

  const motionSparkPath = useMemo(() => {
    const valid = visibleTrendData
      .map((d, idx) => ({ idx, pts: d.points }))
      .filter((p): p is { idx: number; pts: number } => p.pts !== null);
    if (valid.length === 0) return 'M 8 32 L 232 32';
    const maxP = Math.max(1, summary.maxPts);
    const denom = Math.max(1, visibleTrendData.length - 1);
    return valid
      .map((p, i) => {
        const x = 8 + (p.idx / denom) * 224;
        const y = 34 - (p.pts / maxP) * 28;
        return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  }, [visibleTrendData, summary.maxPts]);

  return (
    <section
      data-testid="performance-trend-section"
      className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-5 space-y-4"
    >
      {/* Header & Nation Selector */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <TrendingUp className="w-4 h-4 text-blue-600 dark:text-sky-300" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Performance Trend · MD1–MD6 Points &amp; Goal Difference Progression
            </h2>
            {summary.anySimulated && (
              <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-[#F5B800]">
                Includes Simulated Scores
              </span>
            )}
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Cumulative league-phase points trajectory and net goal difference across Matchdays 1–6
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 bg-slate-100 dark:bg-[#0a1024] border border-slate-300 dark:border-white/15 rounded-xl px-2.5 py-1.5">
            {showLogos && <NationalFlag code={activeTeam.code} size="sm" />}
            <select
              aria-label="Select nation for performance trend"
              value={activeTeam.id}
              onChange={(e) => setSelectedTeamId(e.target.value)}
              className="bg-transparent text-xs font-semibold text-slate-900 dark:text-white focus:outline-none cursor-pointer"
            >
              {filteredTeams.map((t) => (
                <option key={t.id} value={t.id} className="bg-white dark:bg-[#0a1024]">
                  {t.name} (Group {t.group} · {t.code})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => onSelectNation(activeTeam.id)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0a1024] text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-blue-500 dark:hover:border-sky-400 cursor-pointer"
          >
            <span>Open Dossier</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Group Leader Quick Picks + Summary Strip */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mr-1">
            Group Leaders:
          </span>
          {quickPickTeams.map((t) => {
            const active = t.id === activeTeam.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedTeamId(t.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                  active
                    ? 'unl-active-tab text-white border-transparent'
                    : 'bg-slate-50 dark:bg-[#0a1024] border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {showLogos && <NationalFlag code={t.code} size="sm" />}
                <span>{t.code}</span>
                <span className="font-mono text-[10px] opacity-75">{t.group}</span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono tabular-nums">
          <div className="rounded-lg bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 px-3 py-1.5">
            <div className="text-[10px] font-sans text-slate-500 dark:text-slate-400">Final Points</div>
            <div className="font-bold text-blue-700 dark:text-sky-300">
              {summary.finalPts} / {summary.maxPts} pts
            </div>
          </div>
          <div className="rounded-lg bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 px-3 py-1.5">
            <div className="text-[10px] font-sans text-slate-500 dark:text-slate-400">Net GD</div>
            <div
              className={`font-bold ${
                summary.finalGd >= 0
                  ? 'text-emerald-700 dark:text-[#2FC85D]'
                  : 'text-rose-600 dark:text-[#F04444]'
              }`}
            >
              {summary.finalGd >= 0 ? `+${summary.finalGd}` : summary.finalGd} ({summary.finalGf}–
              {summary.finalGa})
            </div>
          </div>
          <div className="rounded-lg bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 px-3 py-1.5">
            <div className="text-[10px] font-sans text-slate-500 dark:text-slate-400">Matches</div>
            <div className="font-bold text-slate-900 dark:text-white">
              {summary.matchesPlayed} played ({activeTeam.group})
            </div>
          </div>
          <div className="rounded-lg bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 px-3 py-1.5">
            <div className="text-[10px] font-sans text-slate-500 dark:text-slate-400">Best MD Swing</div>
            <div className="font-bold text-amber-600 dark:text-[#F5B800]">
              {summary.bestGain && summary.bestGain.mdGd !== null
                ? `${summary.bestGain.mdGd >= 0 ? '+' : ''}${summary.bestGain.mdGd} (${summary.bestGain.mdLabel})`
                : 'N/A'}
            </div>
          </div>
        </div>
      </div>

      {/* Animated Framer Motion Trajectory Ribbon + MD Window Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 px-3.5 py-2.5">
        <div className="flex items-center gap-3">
          <span className="text-[11px] font-mono font-bold text-slate-600 dark:text-slate-300 uppercase">
            Trajectory Motion
          </span>
          <svg
            width="240"
            height="38"
            viewBox="0 0 240 38"
            className="overflow-visible"
            aria-label="Animated points progression curve"
          >
            <line x1="8" y1="34" x2="232" y2="34" stroke="rgba(148,163,184,0.25)" strokeWidth="1" />
            <motion.path
              key={`${activeTeam.id}-${mdWindow}-${summary.finalPts}`}
              data-testid="performance-trend-motion-path"
              d={motionSparkPath}
              fill="none"
              stroke={teamColors.chart || '#2B8CE5'}
              strokeWidth="2.5"
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0.4 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 0.85, ease: 'easeOut' }}
            />
          </svg>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-[#111938] text-[11px] font-mono max-w-full">
          {(
            [
              { id: 'ALL', label: 'MD1–MD6' },
              { id: 'MD1_4', label: 'Sep–Oct (1–4)' },
              { id: 'MD3_6', label: 'Oct–Nov (3–6)' },
            ] as const
          ).map((w) => (
            <button
              key={w.id}
              type="button"
              onClick={() => setMdWindow(w.id)}
              className={`px-2.5 py-1 rounded font-semibold cursor-pointer transition-colors ${
                mdWindow === w.id
                  ? 'unl-active-tab text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {w.label}
            </button>
          ))}
        </div>
      </div>

      {/* Dual-Axis Recharts LineChart */}
      <div className="h-[290px] w-full rounded-xl bg-slate-50/70 dark:bg-[#0a1024]/70 border border-slate-200 dark:border-white/10 p-3">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={visibleTrendData} margin={{ top: 12, right: 16, left: 4, bottom: 4 }}>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="var(--unl-svg-grid, rgba(148,163,184,0.2))"
              vertical={false}
            />
            <XAxis
              dataKey="mdLabel"
              tick={{ fill: 'var(--unl-svg-muted, #94A3B8)', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
              axisLine={{ stroke: 'var(--unl-svg-stroke, rgba(148,163,184,0.25))' }}
              tickLine={false}
            />
            <YAxis
              yAxisId="pts"
              domain={[0, summary.maxPts]}
              allowDecimals={false}
              tick={{ fill: 'var(--unl-svg-muted, #94A3B8)', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
              axisLine={false}
              tickLine={false}
              width={36}
              label={{
                value: 'Pts',
                angle: -90,
                position: 'insideLeft',
                fill: 'var(--unl-svg-muted, #94A3B8)',
                fontSize: 10,
              }}
            />
            <YAxis
              yAxisId="gd"
              orientation="right"
              allowDecimals={false}
              tick={{ fill: 'var(--unl-svg-muted, #94A3B8)', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
              axisLine={false}
              tickLine={false}
              width={36}
              label={{
                value: 'GD',
                angle: 90,
                position: 'insideRight',
                fill: 'var(--unl-svg-muted, #94A3B8)',
                fontSize: 10,
              }}
            />
            <ReferenceLine
              yAxisId="gd"
              y={0}
              stroke="var(--unl-svg-stroke, rgba(148,163,184,0.35))"
              strokeDasharray="4 4"
            />
            <Tooltip content={<CustomTrendTooltip />} />
            <Legend
              wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }}
            />
            <Line
              yAxisId="pts"
              type="monotone"
              dataKey="points"
              name={`${activeTeam.code} Cumulative Points`}
              stroke={teamColors.chart || '#2B8CE5'}
              strokeWidth={3}
              dot={{ r: 4.5, strokeWidth: 2, fill: 'var(--unl-surface-card, #101528)' }}
              activeDot={{ r: 6 }}
              connectNulls={false}
              animationDuration={450}
            />
            <Line
              yAxisId="gd"
              type="monotone"
              dataKey="gd"
              name={`${activeTeam.code} Goal Difference`}
              stroke="#22B14C"
              strokeWidth={2.5}
              strokeDasharray="5 3"
              dot={{ r: 4, strokeWidth: 2, fill: 'var(--unl-surface-card, #101528)' }}
              activeDot={{ r: 5.5 }}
              connectNulls={false}
              animationDuration={450}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* MD1–MD6 Compact Progression Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-xs">
        {trendData.map((md) => {
          const badgeCls =
            md.result === 'W'
              ? 'bg-emerald-500/15 text-emerald-700 dark:text-[#2FC85D]'
              : md.result === 'L'
              ? 'bg-rose-500/15 text-rose-600 dark:text-[#F04444]'
              : md.result === 'D'
              ? 'bg-amber-500/15 text-amber-700 dark:text-[#F5B800]'
              : 'bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-slate-400';

          return (
            <div
              key={md.matchday}
              className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-2.5 space-y-1.5"
            >
              <div className="flex items-center justify-between font-mono text-[10px]">
                <span className="font-bold text-slate-600 dark:text-slate-300">{md.mdLabel}</span>
                <span className={`px-1.5 py-0.5 rounded font-bold ${badgeCls}`}>{md.result}</span>
              </div>

              {md.isBye ? (
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium truncate">
                  Bye matchday
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => md.opponentId && setSelectedTeamId(md.opponentId)}
                  className="w-full flex items-center justify-between gap-1 text-left hover:text-blue-600 dark:hover:text-sky-300 cursor-pointer"
                  title={`Switch chart to ${md.opponentName}`}
                >
                  <span className="inline-flex items-center gap-1.5 min-w-0 font-semibold text-slate-900 dark:text-white truncate">
                    {showLogos && <NationalFlag code={md.opponentCode} size="sm" />}
                    <span className="text-[11px] truncate">
                      {md.venueLabel === 'H' ? 'vs' : '@'} {md.opponentCode}
                    </span>
                  </span>
                  <span className="font-mono text-[11px] font-bold text-slate-800 dark:text-slate-100 shrink-0">
                    {md.scoreLabel}
                  </span>
                </button>
              )}

              <div className="flex items-center justify-between pt-1 border-t border-slate-200 dark:border-white/8 font-mono tabular-nums text-[10px] text-slate-600 dark:text-slate-400">
                <span>
                  Pts: <strong className="text-slate-900 dark:text-white">{md.points ?? '—'}</strong>
                </span>
                <span>
                  GD:{' '}
                  <strong className="text-slate-900 dark:text-white">
                    {md.gd === null ? '—' : md.gd >= 0 ? `+${md.gd}` : md.gd}
                  </strong>
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
