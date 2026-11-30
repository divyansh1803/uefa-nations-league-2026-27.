import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity, BarChart3, TrendingUp } from 'lucide-react';
import { FixtureMatch, NationalTeam } from '../../types/competition';
import { getNationalTeamColors } from '../../data/nationalTeamColors';
import { NationalFlag } from '../shared/NationalFlag';

interface AnalyticalInsightsDashboardProps {
  team: NationalTeam;
  fixtures?: FixtureMatch[];
  teams?: NationalTeam[];
  onSelectTeamId?: (teamId: string) => void;
  compact?: boolean;
  onExpandFull?: () => void;
}

type InsightsSubTab = 'all' | 'passing' | 'tactical' | 'winrates';

interface MatchdayPoint {
  md: string;
  matchdayNum: number;
  label: string;
  opponentCode: string;
  passAccuracy: number;
  leagueBenchmark: number;
  possession: number;
  pressing: number;
  xg: number;
  origin: 'Recorded' | 'Model Simulated';
}

interface WinRatePoint {
  category: string;
  teamRate: number;
  benchmark: number;
  note: string;
}

function deterministicJitter(seedStr: string, step: number): number {
  let h = 2166136261 ^ step;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 1000) / 1000;
}

function getLeaguePassBenchmark(league: NationalTeam['league']): number {
  switch (league) {
    case 'A':
      return 86.2;
    case 'B':
      return 82.4;
    case 'C':
      return 78.5;
    case 'D':
      return 74.1;
  }
}

function getLeagueWinBenchmark(league: NationalTeam['league']): number {
  switch (league) {
    case 'A':
      return 52;
    case 'B':
      return 47;
    case 'C':
      return 43;
    case 'D':
      return 38;
  }
}

function parseRecordWinPct(record: string, fallback: number): number {
  const m = record.match(/(\d+)W-(\d+)D-(\d+)L/);
  if (!m) return fallback;
  const w = Number(m[1]);
  const d = Number(m[2]);
  const l = Number(m[3]);
  const total = w + d + l;
  if (total === 0) return fallback;
  return Math.round((w / total) * 100);
}

const InsightsTooltip: React.FC<{
  active?: boolean;
  payload?: Array<{
    name?: string;
    value?: number | string;
    color?: string;
    payload?: MatchdayPoint | WinRatePoint;
  }>;
  label?: string;
}> = ({ active, payload, label }) => {
  if (!active || !payload || payload.length === 0) return null;
  const firstPayload = payload[0]?.payload as Partial<MatchdayPoint & WinRatePoint> | undefined;

  return (
    <div className="rounded-xl border border-slate-200 dark:border-sky-400/30 bg-white/96 dark:bg-[#080f24]/95 backdrop-blur-xl px-3.5 py-2.5 shadow-xl dark:shadow-2xl text-xs space-y-1.5 min-w-[185px]">
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 dark:border-white/10 pb-1">
        <span className="font-bold text-slate-900 dark:text-white">{label}</span>
        {firstPayload?.origin && (
          <span
            className={`font-mono text-[10px] font-semibold ${
              firstPayload.origin === 'Recorded'
                ? 'text-emerald-700 dark:text-emerald-300'
                : 'text-amber-700 dark:text-amber-300'
            }`}
          >
            {firstPayload.origin}
          </span>
        )}
      </div>
      {firstPayload?.opponentCode && (
        <div className="text-[11px] text-slate-600 dark:text-slate-400 font-mono">
          {firstPayload.label} · vs {firstPayload.opponentCode}
        </div>
      )}
      {firstPayload?.note && (
        <div className="text-[11px] text-slate-600 dark:text-slate-400">{firstPayload.note}</div>
      )}
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={`${entry.name}-${idx}`} className="flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: entry.color ?? '#38BDF8' }}
              />
              <span>{entry.name}</span>
            </span>
            <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
              {entry.value}
              {String(entry.name).includes('xG') ? '' : '%'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const AnalyticalInsightsDashboard: React.FC<AnalyticalInsightsDashboardProps> = ({
  team,
  fixtures = [],
  teams,
  onSelectTeamId,
  compact = false,
  onExpandFull,
}) => {
  const [subTab, setSubTab] = useState<InsightsSubTab>(compact ? 'passing' : 'all');

  const colors = getNationalTeamColors(team.id);
  const accentColor = colors.chart || colors.accent || '#38BDF8';
  const secondarySeriesColor = '#F5B800';
  const xgSeriesColor = '#2FC85D';

  const teamCodeMap = useMemo(() => {
    const map = new Map<string, string>();
    if (teams) {
      for (const t of teams) map.set(t.id, t.code);
    }
    return map;
  }, [teams]);

  const { matchdaySeries, winRateSeries, recordedCount, passDelta, avgXg, currentCycleWinPct } =
    useMemo(() => {
      const teamFixtures = fixtures
        .filter((f) => f.homeTeamId === team.id || f.awayTeamId === team.id)
        .sort((a, b) => a.matchday - b.matchday);

      const leagueBench = getLeaguePassBenchmark(team.league);
      const basePass = Math.min(
        92.5,
        Math.max(71.5, 68 + team.tactical.midfield * 0.17 + team.tactical.possession * 0.08)
      );

      let recorded = 0;
      let cyclePlayed = 0;
      let cycleWins = 0;
      let homePlayed = 0;
      let homeWins = 0;
      let awayPlayed = 0;
      let awayWins = 0;

      const rows: MatchdayPoint[] = [];

      for (let md = 1; md <= 8; md++) {
        const fx = teamFixtures.find((f) => f.matchday === md);
        const isHome = fx ? fx.homeTeamId === team.id : md % 2 === 1;
        const oppId = fx ? (isHome ? fx.awayTeamId : fx.homeTeamId) : '';
        const oppCode =
          (oppId ? teamCodeMap.get(oppId) ?? oppId.toUpperCase() : undefined) ??
          (md === 7 ? 'QF1' : md === 8 ? 'QF2' : 'UEFA');

        const isRecorded = Boolean(
          fx && fx.status === 'finished' && fx.homeScore !== null && fx.awayScore !== null
        );

        if (isRecorded && fx && fx.homeScore !== null && fx.awayScore !== null) {
          recorded++;
          cyclePlayed++;
          const won = isHome ? fx.homeScore > fx.awayScore : fx.awayScore > fx.homeScore;
          if (won) cycleWins++;
          if (isHome) {
            homePlayed++;
            if (won) homeWins++;
          } else {
            awayPlayed++;
            if (won) awayWins++;
          }
        }

        const j1 = deterministicJitter(team.id, md * 11);
        const j2 = deterministicJitter(team.id, md * 23);
        const progressionBoost = (md - 1) * 0.58;

        const recordedPass =
          fx?.stats && isRecorded
            ? isHome
              ? fx.stats.homePassAcc
              : fx.stats.awayPassAcc
            : undefined;
        const recordedPoss =
          fx?.stats && isRecorded
            ? isHome
              ? fx.stats.homePossession
              : fx.stats.awayPossession
            : undefined;
        const recordedXg =
          fx?.stats && isRecorded
            ? isHome
              ? fx.stats.homeXg
              : fx.stats.awayXg
            : undefined;

        const passAccuracy = Number(
          (
            recordedPass ??
            Math.min(95.4, Math.max(68, basePass - 2.1 + progressionBoost + (j1 - 0.4) * 2.2))
          ).toFixed(1)
        );
        const possession = Math.round(
          recordedPoss ??
            Math.min(
              72,
              Math.max(34, team.tactical.possession * 0.72 + (isHome ? 3 : -2) + (j2 - 0.5) * 6)
            )
        );
        const pressing = Math.round(
          Math.min(
            95,
            Math.max(46, team.tactical.pressing + (md - 4) * 0.9 + (j1 - 0.5) * 5)
          )
        );
        const xg = Number(
          (
            recordedXg ??
            Math.max(
              0.55,
              Math.min(
                2.95,
                0.75 +
                  (team.tactical.attack / 100) * 1.15 +
                  (isHome ? 0.18 : -0.06) +
                  (j2 - 0.45) * 0.45
              )
            )
          ).toFixed(2)
        );

        rows.push({
          md: `MD${md}`,
          matchdayNum: md,
          label: md <= 6 ? `Group Phase MD${md}` : `KO / Play-off MD${md}`,
          opponentCode: oppCode,
          passAccuracy,
          leagueBenchmark: Number((leagueBench + (md - 4) * 0.15).toFixed(1)),
          possession,
          pressing,
          xg,
          origin: isRecorded ? 'Recorded' : 'Model Simulated',
        });
      }

      const delta = Number((rows[7].passAccuracy - rows[0].passAccuracy).toFixed(1));
      const avgExpectedGoals = Number(
        (rows.reduce((sum, r) => sum + r.xg, 0) / rows.length).toFixed(2)
      );

      const allTimeUnlPct = parseRecordWinPct(team.allTimeUnlRecord, team.managerWinPct);
      const cycleRate =
        cyclePlayed > 0
          ? Math.round((cycleWins / cyclePlayed) * 100)
          : Math.round(team.managerWinPct * 0.95);
      const homeRate =
        homePlayed > 0
          ? Math.round((homeWins / homePlayed) * 100)
          : Math.min(88, Math.round(allTimeUnlPct + 11));
      const awayRate =
        awayPlayed > 0
          ? Math.round((awayWins / awayPlayed) * 100)
          : Math.max(18, Math.round(allTimeUnlPct - 9));
      const tierBench = getLeagueWinBenchmark(team.league);

      const winRates: WinRatePoint[] = [
        {
          category: 'All-Time UNL',
          teamRate: allTimeUnlPct,
          benchmark: tierBench,
          note: `Historical record (${team.allTimeUnlRecord})`,
        },
        {
          category: 'Home Venue',
          teamRate: homeRate,
          benchmark: tierBench + 9,
          note: homePlayed > 0 ? `${homeWins}/${homePlayed} home UNL wins` : 'Historical home rate',
        },
        {
          category: 'Away Trips',
          teamRate: awayRate,
          benchmark: Math.max(22, tierBench - 10),
          note: awayPlayed > 0 ? `${awayWins}/${awayPlayed} away UNL wins` : 'Road fixture rate',
        },
        {
          category: '2026–27 Phase',
          teamRate: cycleRate,
          benchmark: tierBench + 2,
          note: `${cycleWins}W in ${cyclePlayed} recorded group matches`,
        },
        {
          category: 'Coach Career',
          teamRate: team.managerWinPct,
          benchmark: tierBench + 4,
          note: `${team.manager} (since ${team.managerAppointed})`,
        },
      ];

      return {
        matchdaySeries: rows,
        winRateSeries: winRates,
        recordedCount: recorded,
        passDelta: delta,
        avgXg: avgExpectedGoals,
        currentCycleWinPct: cycleRate,
      };
    }, [team, fixtures, teamCodeMap]);

  const showPassing = subTab === 'all' || subTab === 'passing';
  const showTactical = subTab === 'all' || subTab === 'tactical';
  const showWinRates = subTab === 'all' || subTab === 'winrates';

  return (
    <section
      data-testid="analytical-insights-dashboard"
      className="unl-glass rounded-2xl border p-5 sm:p-6 space-y-5"
      style={{ borderColor: colors.border }}
    >
      {/* Header + National Selector + Chart Mode Tabs */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            <NationalFlag code={team.code} shape="diamond" size="xs" />
            <span className="font-semibold text-blue-700 dark:text-sky-300">
              Analytical Insights (MD1–MD8)
            </span>
            <span aria-hidden="true">·</span>
            <span>League {team.league} · Group {team.group}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-amber-700 dark:text-amber-300 font-semibold">
              {recordedCount} Recorded / {8 - recordedCount} Model Simulated
            </span>
          </div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            {team.name} — Tactical Trends, Win Rates &amp; Passing Progression
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {teams && onSelectTeamId && (
            <select
              aria-label="Select national team for Analytical Insights"
              value={team.id}
              onChange={(e) => onSelectTeamId(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0a1024] border border-slate-300 dark:border-white/15 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500 dark:focus:border-sky-400"
            >
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.group})
                </option>
              ))}
            </select>
          )}

          <div
            className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12"
            role="tablist"
            aria-label="Analytical Insights chart selector"
          >
            {(
              [
                { id: 'all', label: 'All 3 Charts' },
                { id: 'passing', label: 'Pass Accuracy' },
                { id: 'tactical', label: 'Tactical Trends' },
                { id: 'winrates', label: 'Win Rates' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={subTab === tab.id}
                onClick={() => setSubTab(tab.id)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  subTab === tab.id
                    ? 'unl-active-tab text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {compact && onExpandFull && (
            <button
              type="button"
              onClick={onExpandFull}
              className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 dark:bg-white/10 dark:hover:bg-white/15 border border-blue-200 dark:border-transparent text-xs font-semibold text-blue-700 dark:text-sky-200 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Full View →
            </button>
          )}
        </div>
      </div>

      {/* 4 Summary KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3.5">
          <div className="text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>MD1 → MD8 Pass Gain</span>
          </div>
          <div className="font-mono tabular-nums text-xl font-bold text-slate-900 dark:text-white mt-1">
            {passDelta >= 0 ? `+${passDelta}%` : `${passDelta}%`}
          </div>
          <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            {matchdaySeries[0].passAccuracy}% → {matchdaySeries[7].passAccuracy}%
          </div>
        </div>

        <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3.5">
          <div className="text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-blue-600 dark:text-sky-300" />
            <span>8-Match Avg xG</span>
          </div>
          <div className="font-mono tabular-nums text-xl font-bold text-slate-900 dark:text-white mt-1">
            {avgXg} xG
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Pressing index {team.tactical.pressing}/100
          </div>
        </div>

        <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3.5">
          <div className="text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
            <BarChart3 className="w-3.5 h-3.5 text-amber-600 dark:text-[#F5B800]" />
            <span>2026–27 Phase Win %</span>
          </div>
          <div className="font-mono tabular-nums text-xl font-bold text-slate-900 dark:text-white mt-1">
            {currentCycleWinPct}%
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Coach career {team.managerWinPct}%
          </div>
        </div>

        <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3.5">
          <div className="text-slate-600 dark:text-slate-400">Elo &amp; Possession Profile</div>
          <div className="font-mono tabular-nums text-xl font-bold text-slate-900 dark:text-white mt-1">
            {team.eloRating} Elo
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            {team.formation} · Possession index {team.tactical.possession}
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div
        className={`grid gap-5 ${
          subTab === 'all' ? 'grid-cols-1 xl:grid-cols-2' : 'grid-cols-1'
        }`}
      >
        {/* Chart 1: Pass Accuracy Improvement MD1-MD8 */}
        {showPassing && (
          <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024]/90 border border-slate-200 dark:border-white/10 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Pass Accuracy Progression (MD1–MD8)
                </h3>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                  {team.code} completion % vs UEFA League {team.league} benchmark
                </p>
              </div>
              <span className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                {passDelta >= 0 ? `+${passDelta}%` : `${passDelta}%`}
              </span>
            </div>

            <div className="h-64 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <AreaChart data={matchdaySeries} margin={{ top: 10, right: 14, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id={`passGrad-${team.id}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={accentColor} stopOpacity={0.42} />
                      <stop offset="95%" stopColor={accentColor} stopOpacity={0.04} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--unl-svg-grid)" />
                  <XAxis
                    dataKey="md"
                    tick={{ fill: 'var(--unl-svg-muted)', fontSize: 11 }}
                    axisLine={{ stroke: 'var(--unl-svg-stroke)' }}
                  />
                  <YAxis
                    domain={[68, 96]}
                    tick={{ fill: 'var(--unl-svg-muted)', fontSize: 11 }}
                    tickFormatter={(v) => `${v}%`}
                    axisLine={{ stroke: 'var(--unl-svg-stroke)' }}
                  />
                  <Tooltip content={<InsightsTooltip />} />
                  <Legend wrapperStyle={{ fontSize: 11, color: 'var(--unl-svg-muted)' }} />
                  <ReferenceLine
                    x="MD6"
                    stroke="rgba(217,119,6,0.55)"
                    strokeDasharray="4 4"
                    label={{ value: 'Window 7–8 Sim', fill: '#D97706', fontSize: 10, position: 'insideTopRight' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="passAccuracy"
                    name={`${team.code} Pass %`}
                    stroke={accentColor}
                    strokeWidth={2.5}
                    fill={`url(#passGrad-${team.id})`}
                    activeDot={{ r: 5 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="leagueBenchmark"
                    name={`League ${team.league} Avg %`}
                    stroke={secondarySeriesColor}
                    strokeWidth={2}
                    strokeDasharray="5 4"
                    dot={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Chart 2: Tactical Trends (Possession, Pressing & xG) */}
        {showTactical && (
          <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024]/90 border border-slate-200 dark:border-white/10 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Tactical Trends: Possession, Pressing &amp; xG (MD1–MD8)
                </h3>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                  Dual-axis composed telemetry across group &amp; projected knockout legs
                </p>
              </div>
              <span className="font-mono text-xs text-blue-700 dark:text-sky-300 font-semibold tabular-nums">
                {team.formation}
              </span>
            </div>

            <div className="h-64 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <ComposedChart data={matchdaySeries} margin={{ top: 10, right: 6, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--unl-svg-grid)" />
                  <XAxis
                    dataKey="md"
                    tick={{ fill: 'var(--unl-svg-muted)', fontSize: 11 }}
                    axisLine={{ stroke: 'var(--unl-svg-stroke)' }}
                  />
                  <YAxis
                    yAxisId="left"
                    domain={[30, 100]}
                    tick={{ fill: 'var(--unl-svg-muted)', fontSize: 11 }}
                    tickFormatter={(v) => `${v}%`}
                    axisLine={{ stroke: 'var(--unl-svg-stroke)' }}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    domain={[0, 3.2]}
                    tick={{ fill: '#16A34A', fontSize: 11 }}
                    axisLine={{ stroke: 'rgba(34,197,94,0.35)' }}
                  />
                  <Tooltip content={<InsightsTooltip />} />
                  <Legend wrapperStyle={{ fontSize: 11, color: 'var(--unl-svg-muted)' }} />
                  <Bar
                    yAxisId="left"
                    dataKey="possession"
                    name="Possession %"
                    fill="#2B8CE5"
                    fillOpacity={0.42}
                    radius={[4, 4, 0, 0]}
                    barSize={18}
                  />
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="pressing"
                    name="Pressing Intensity %"
                    stroke={secondarySeriesColor}
                    strokeWidth={2.2}
                    dot={{ r: 3 }}
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="xg"
                    name="Expected Goals (xG)"
                    stroke={xgSeriesColor}
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: xgSeriesColor }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Chart 3: Historical & Current Win Rates */}
        {showWinRates && (
          <div
            className={`rounded-xl bg-slate-50 dark:bg-[#0a1024]/90 border border-slate-200 dark:border-white/10 p-4 space-y-3 ${
              subTab === 'all' ? 'xl:col-span-2' : ''
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Historical &amp; Current International Win Rates vs UEFA Tier Average
                </h3>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                  All-Time Nations League, Home Venue, Away Trips, 2026–27 Phase &amp; Head Coach Career
                </p>
              </div>
              <span className="font-mono text-[11px] text-slate-600 dark:text-slate-400">
                {team.allTimeUnlRecord}
              </span>
            </div>

            <div className="h-60 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <BarChart data={winRateSeries} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--unl-svg-grid)" />
                  <XAxis
                    dataKey="category"
                    tick={{ fill: 'var(--unl-svg-muted)', fontSize: 11 }}
                    axisLine={{ stroke: 'var(--unl-svg-stroke)' }}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fill: 'var(--unl-svg-muted)', fontSize: 11 }}
                    tickFormatter={(v) => `${v}%`}
                    axisLine={{ stroke: 'var(--unl-svg-stroke)' }}
                  />
                  <Tooltip content={<InsightsTooltip />} />
                  <Legend wrapperStyle={{ fontSize: 11, color: 'var(--unl-svg-muted)' }} />
                  <Bar
                    dataKey="teamRate"
                    name={`${team.code} Win Rate %`}
                    fill={accentColor}
                    radius={[6, 6, 0, 0]}
                    barSize={26}
                  />
                  <Bar
                    dataKey="benchmark"
                    name={`League ${team.league} Tier Avg %`}
                    fill="rgba(148,163,184,0.42)"
                    radius={[6, 6, 0, 0]}
                    barSize={26}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>

      {/* Compact MD1-MD8 Ledger */}
      {!compact && (
        <div className="overflow-x-auto border-t border-slate-200 dark:border-white/10 pt-4">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="text-[11px] text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-white/10">
                <th className="py-2 pr-3 font-medium">Matchday</th>
                <th className="py-2 px-3 font-medium">Opponent / Stage</th>
                <th className="py-2 px-3 font-medium text-right">Pass %</th>
                <th className="py-2 px-3 font-medium text-right">Possession</th>
                <th className="py-2 px-3 font-medium text-right">Pressing</th>
                <th className="py-2 px-3 font-medium text-right">xG</th>
                <th className="py-2 pl-3 font-medium text-right">Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-white/[0.06]">
              {matchdaySeries.map((row) => (
                <tr key={row.md} className="hover:bg-slate-50 dark:hover:bg-white/[0.03]">
                  <td className="py-2 pr-3 font-mono font-bold text-slate-900 dark:text-white">{row.md}</td>
                  <td className="py-2 px-3 text-slate-700 dark:text-slate-300">
                    {row.label} ({row.opponentCode})
                  </td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums text-blue-700 dark:text-sky-300 font-semibold">
                    {row.passAccuracy}%
                  </td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-200">
                    {row.possession}%
                  </td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums text-amber-700 dark:text-amber-300">
                    {row.pressing}%
                  </td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-300">
                    {row.xg}
                  </td>
                  <td
                    className={`py-2 pl-3 text-right font-mono text-[11px] font-semibold ${
                      row.origin === 'Recorded'
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : 'text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    {row.origin}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
