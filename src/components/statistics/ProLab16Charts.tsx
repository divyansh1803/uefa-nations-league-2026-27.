import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import { InternationalPlayer, LeagueId, NationalTeam } from '../../types/competition';

export interface KpiMetricItem {
  label: string;
  value: string;
  context: string;
  tone?: 'default' | 'positive' | 'negative' | 'accent';
}

export const KpiTelemetryRibbon: React.FC<{ items: KpiMetricItem[] }> = ({ items }) => {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 dark:border-white/10 rounded-xl bg-white dark:bg-[#0e1630] divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-white/10 overflow-hidden">
      {items.map((item) => {
        const valueClass =
          item.tone === 'positive'
            ? 'text-emerald-700 dark:text-emerald-300'
            : item.tone === 'negative'
            ? 'text-rose-600 dark:text-rose-400'
            : item.tone === 'accent'
            ? 'text-blue-700 dark:text-sky-300'
            : 'text-slate-900 dark:text-white';
        return (
          <div key={item.label} className="px-4 py-3 space-y-0.5">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
              {item.label}
            </div>
            <div className={`font-mono text-xl font-bold tabular-nums truncate ${valueClass}`}>
              {item.value}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {item.context}
            </div>
          </div>
        );
      })}
    </div>
  );
};

interface GenericTooltipProps {
  active?: boolean;
  payload?: Array<{
    name?: string;
    value?: number | string;
    color?: string;
    payload?: Record<string, unknown>;
  }>;
  label?: string | number;
  unit?: string;
}

const ProChartTooltip: React.FC<GenericTooltipProps> = ({ active, payload, label, unit = '' }) => {
  if (!active || !payload || payload.length === 0) return null;
  const headerText =
    label !== undefined && label !== ''
      ? String(label)
      : String(payload[0]?.payload?.name ?? payload[0]?.payload?.label ?? 'Metric');
  return (
    <div className="rounded-xl border border-slate-200 dark:border-sky-400/30 bg-white/95 dark:bg-[#080f24]/95 backdrop-blur-xl px-3 py-2 shadow-xl text-xs space-y-1 max-w-[240px]">
      <div className="font-bold text-slate-900 dark:text-white border-b border-slate-200 dark:border-white/10 pb-1 truncate">
        {headerText}
      </div>
      {payload.map((entry, idx) => (
        <div key={`${entry.name}-${idx}`} className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 truncate">
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: entry.color ?? '#38BDF8' }}
            />
            <span className="truncate">{entry.name}</span>
          </span>
          <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums shrink-0">
            {entry.value}
            {unit}
          </span>
        </div>
      ))}
    </div>
  );
};

/* ============================================================================
 * 1. Tactical Efficiency Charts
 * ============================================================================ */
export const TacticalEfficiencyCharts: React.FC<{
  formations: Array<{
    formation: string;
    count: number;
    avgElo: number;
    avgWin: number;
    avgAtt: number;
    efficiencyIdx: number;
  }>;
  teams: NationalTeam[];
  focusTeamId: string;
}> = ({ formations, teams, focusTeamId }) => {
  const scatterPoints = teams.map((t) => ({
    name: `${t.name} (${t.formation})`,
    code: t.code,
    pressing: t.tactical.pressing,
    midfield: t.tactical.midfield,
    elo: t.eloRating,
    isFocus: t.id === focusTeamId,
    league: t.league,
  }));

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
      <div className="xl:col-span-7 rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 p-4 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-xs font-bold text-slate-900 dark:text-white">
            Formation Win Rate Est. vs Attack Index &amp; Efficiency Score
          </h4>
          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
            Simulated Est.
          </span>
        </div>
        <div className="h-[290px] w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <ComposedChart data={formations} margin={{ top: 10, right: 14, left: -12, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--unl-svg-grid)" />
              <XAxis
                dataKey="formation"
                tick={{ fill: 'var(--unl-svg-muted)', fontSize: 11, fontWeight: 600 }}
              />
              <YAxis
                domain={[0, 100]}
                tick={{ fill: 'var(--unl-svg-muted)', fontSize: 11 }}
              />
              <Tooltip content={<ProChartTooltip />} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="avgWin" name="Win % Est." fill="#2B8CE5" radius={[5, 5, 0, 0]} />
              <Bar dataKey="avgAtt" name="Attack Rating" fill="#22B14C" radius={[5, 5, 0, 0]} />
              <Line
                type="monotone"
                dataKey="efficiencyIdx"
                name="Efficiency Idx"
                stroke="#F5B800"
                strokeWidth={2.5}
                dot={{ r: 4 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="xl:col-span-5 rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 p-4 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-xs font-bold text-slate-900 dark:text-white">
            Pressing Intensity vs Midfield Control Map
          </h4>
          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
            {teams.length} Nations
          </span>
        </div>
        <div className="h-[290px] w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <ScatterChart margin={{ top: 10, right: 16, left: -12, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--unl-svg-grid)" />
              <XAxis
                type="number"
                dataKey="midfield"
                name="Midfield Control"
                domain={[48, 96]}
                tick={{ fill: 'var(--unl-svg-muted)', fontSize: 11 }}
              />
              <YAxis
                type="number"
                dataKey="pressing"
                name="Pressing"
                domain={[48, 96]}
                tick={{ fill: 'var(--unl-svg-muted)', fontSize: 11 }}
              />
              <ZAxis type="number" dataKey="elo" range={[45, 220]} name="Elo" />
              <Tooltip content={<ProChartTooltip />} cursor={{ strokeDasharray: '3 3' }} />
              <ReferenceLine x={72} stroke="#94A3B8" strokeDasharray="4 4" />
              <ReferenceLine y={72} stroke="#94A3B8" strokeDasharray="4 4" />
              <Scatter name="National Teams" data={scatterPoints}>
                {scatterPoints.map((pt) => (
                  <Cell
                    key={pt.code}
                    fill={
                      pt.isFocus
                        ? '#F5B800'
                        : pt.league === 'A'
                        ? '#38BDF8'
                        : pt.league === 'B'
                        ? '#22B14C'
                        : pt.league === 'C'
                        ? '#A78BFA'
                        : '#94A3B8'
                    }
                    fillOpacity={pt.isFocus ? 1 : 0.78}
                    stroke={pt.isFocus ? '#FFFFFF' : 'none'}
                    strokeWidth={pt.isFocus ? 2 : 0}
                  />
                ))}
              </Scatter>
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 2. Defensive Resilience Charts
 * ============================================================================ */
export const DefensiveResilienceCharts: React.FC<{
  rows: Array<{
    team: NationalTeam;
    csPct: number;
    gaPerMatch: number;
    resilienceScore: number;
  }>;
}> = ({ rows }) => {
  const chartData = rows.slice(0, 14).map((r) => ({
    code: r.team.code,
    name: r.team.name,
    csPct: r.csPct,
    gaPerMatch: r.gaPerMatch,
    resilienceScore: r.resilienceScore,
  }));

  return (
    <div className="rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 p-4 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-xs font-bold text-slate-900 dark:text-white">
          Clean Sheet Percentage vs Goals Conceded per Match (Top 14 Defensive Units)
        </h4>
        <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
          Resilience Score (Simulated Est.)
        </span>
      </div>
      <div className="h-[310px] w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <ComposedChart data={chartData} margin={{ top: 10, right: 16, left: -10, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--unl-svg-grid)" />
            <XAxis dataKey="code" tick={{ fill: 'var(--unl-svg-muted)', fontSize: 11, fontWeight: 700 }} />
            <YAxis yAxisId="left" domain={[0, 100]} tick={{ fill: 'var(--unl-svg-muted)', fontSize: 11 }} />
            <YAxis
              yAxisId="right"
              orientation="right"
              domain={[0, 3]}
              tick={{ fill: 'var(--unl-svg-muted)', fontSize: 11 }}
            />
            <Tooltip content={<ProChartTooltip />} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Bar yAxisId="left" dataKey="csPct" name="Clean Sheet %" fill="#22B14C" radius={[5, 5, 0, 0]} />
            <Bar
              yAxisId="left"
              dataKey="resilienceScore"
              name="Resilience Idx"
              fill="#2B8CE5"
              radius={[5, 5, 0, 0]}
            />
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="gaPerMatch"
              name="GA / Match"
              stroke="#F43F5E"
              strokeWidth={2.5}
              dot={{ r: 3.5 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

/* ============================================================================
 * 3. 36-Nation Form Trajectory Chart (MD1 -> MD6 Cumulative Points)
 * ============================================================================ */
export const FormTrajectoryChart: React.FC<{
  seriesTeams: Array<{
    code: string;
    name: string;
    color: string;
    mdPoints: number[];
  }>;
}> = ({ seriesTeams }) => {
  const data = [1, 2, 3, 4, 5, 6].map((md, idx) => {
    const point: Record<string, string | number> = { md: `MD${md}` };
    for (const t of seriesTeams) {
      point[t.code] = t.mdPoints[idx] ?? t.mdPoints[t.mdPoints.length - 1] ?? 0;
    }
    return point;
  });

  return (
    <div className="rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 p-4 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-xs font-bold text-slate-900 dark:text-white">
          MD1 → MD6 Cumulative Points Trajectory (Top Form Leaders vs Focus Nation)
        </h4>
        <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
          Matchday Progression
        </span>
      </div>
      <div className="h-[300px] w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <AreaChart data={data} margin={{ top: 10, right: 16, left: -12, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--unl-svg-grid)" />
            <XAxis dataKey="md" tick={{ fill: 'var(--unl-svg-muted)', fontSize: 11, fontWeight: 700 }} />
            <YAxis domain={[0, 18]} tick={{ fill: 'var(--unl-svg-muted)', fontSize: 11 }} />
            <Tooltip content={<ProChartTooltip unit=" pts" />} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            {seriesTeams.map((t) => (
              <Area
                key={t.code}
                type="monotone"
                dataKey={t.code}
                name={t.name}
                stroke={t.color}
                fill={t.color}
                fillOpacity={0.1}
                strokeWidth={2.3}
              />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

/* ============================================================================
 * 4. xG Gap Dual Chart (Actual Goals vs Est. xG + Finishing Delta)
 * ============================================================================ */
export const XgGapCharts: React.FC<{
  data: Array<{
    team: NationalTeam;
    gf: number;
    xg: number;
    delta: number;
  }>;
}> = ({ data }) => {
  const chartData = data.slice(0, 14).map((d) => ({
    code: d.team.code,
    name: d.team.name,
    gf: d.gf,
    xg: d.xg,
    delta: d.delta,
  }));

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
      <div className="xl:col-span-7 rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 p-4 space-y-2">
        <h4 className="text-xs font-bold text-slate-900 dark:text-white">
          Actual Goals Scored vs Model Expected Goals (xG)
        </h4>
        <div className="h-[290px] w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <BarChart data={chartData} margin={{ top: 10, right: 12, left: -12, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--unl-svg-grid)" />
              <XAxis dataKey="code" tick={{ fill: 'var(--unl-svg-muted)', fontSize: 11, fontWeight: 700 }} />
              <YAxis tick={{ fill: 'var(--unl-svg-muted)', fontSize: 11 }} />
              <Tooltip content={<ProChartTooltip />} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="gf" name="Actual Goals" fill="#2B8CE5" radius={[4, 4, 0, 0]} />
              <Bar dataKey="xg" name="Est. xG" fill="#94A3B8" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="xl:col-span-5 rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 p-4 space-y-2">
        <h4 className="text-xs font-bold text-slate-900 dark:text-white">
          Finishing Over-Performance Gap (GF − xG)
        </h4>
        <div className="h-[290px] w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <BarChart data={chartData} margin={{ top: 10, right: 12, left: -12, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--unl-svg-grid)" />
              <XAxis dataKey="code" tick={{ fill: 'var(--unl-svg-muted)', fontSize: 11, fontWeight: 700 }} />
              <YAxis tick={{ fill: 'var(--unl-svg-muted)', fontSize: 11 }} />
              <Tooltip content={<ProChartTooltip />} />
              <ReferenceLine y={0} stroke="#64748B" />
              <Bar dataKey="delta" name="GF − xG Delta" radius={[4, 4, 4, 4]}>
                {chartData.map((entry) => (
                  <Cell key={entry.code} fill={entry.delta >= 0 ? '#22B14C' : '#E52B2B'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 5. Weakness Grid Visual Corridor Pitch + Benchmark Bars
 * ============================================================================ */
export const WeaknessCorridorChart: React.FC<{
  zones: Array<{ label: string; pct: number; benchmark: number }>;
  teamName: string;
}> = ({ zones, teamName }) => {
  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
      <div className="xl:col-span-6 rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 p-4 space-y-2">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold text-slate-900 dark:text-white">
            6-Corridor Vulnerability Risk vs 54-Nation Avg (Simulated Telemetry)
          </h4>
        </div>
        <div className="h-[270px] w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <BarChart data={zones} layout="vertical" margin={{ top: 6, right: 16, left: 26, bottom: 6 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--unl-svg-grid)" />
              <XAxis type="number" domain={[0, 80]} tick={{ fill: 'var(--unl-svg-muted)', fontSize: 11 }} />
              <YAxis
                type="category"
                dataKey="label"
                width={118}
                tick={{ fill: 'var(--unl-svg-muted)', fontSize: 11, fontWeight: 600 }}
              />
              <Tooltip content={<ProChartTooltip unit="%" />} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="pct" name={`${teamName} Risk %`} fill="#F43F5E" radius={[0, 4, 4, 0]} />
              <Bar dataKey="benchmark" name="UEFA 54 Avg %" fill="#64748B" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="xl:col-span-6 rounded-xl border border-emerald-500/30 bg-gradient-to-br from-[#0e3f27] to-[#082919] p-4 space-y-2">
        <div className="flex items-center justify-between text-xs text-white">
          <span className="font-bold">Defensive Corridor Exposure Schematic (Sim Est.)</span>
          <span className="font-mono text-[11px] text-emerald-200">{teamName} Block</span>
        </div>
        <svg viewBox="0 0 120 74" className="w-full max-w-[440px] mx-auto h-auto" role="img" aria-label={`${teamName} defensive weakness zones`}>
          <rect x="4" y="4" width="112" height="66" rx="2" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="0.6" />
          <line x1="60" y1="4" x2="60" y2="70" stroke="rgba(255,255,255,0.28)" strokeWidth="0.5" />
          <rect x="4" y="19" width="18" height="36" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="0.55" />
          {/* Left Half-Space */}
          <rect x="22" y="8" width="26" height="17" rx="2" fill="#F43F5E" fillOpacity={Math.min(0.68, zones[3]?.pct / 100 || 0.35)} stroke="#FDA4AF" strokeWidth="0.4" />
          <text x="35" y="16" textAnchor="middle" fill="#FFF" fontSize="3.2" fontWeight="700">L-Half {zones[3]?.pct}%</text>
          {/* Zone 14 */}
          <rect x="24" y="27" width="22" height="20" rx="2" fill="#F59E0B" fillOpacity={Math.min(0.68, zones[4]?.pct / 100 || 0.35)} stroke="#FDE68A" strokeWidth="0.4" />
          <text x="35" y="38" textAnchor="middle" fill="#FFF" fontSize="3.2" fontWeight="700">Z14 {zones[4]?.pct}%</text>
          {/* Right Half-Space */}
          <rect x="22" y="49" width="26" height="17" rx="2" fill="#F43F5E" fillOpacity={Math.min(0.68, zones[5]?.pct / 100 || 0.35)} stroke="#FDA4AF" strokeWidth="0.4" />
          <text x="35" y="59" textAnchor="middle" fill="#FFF" fontSize="3.2" fontWeight="700">R-Half {zones[5]?.pct}%</text>
          {/* Set Piece Box */}
          <rect x="5" y="21" width="16" height="32" rx="2" fill="#EF4444" fillOpacity={Math.min(0.7, zones[0]?.pct / 100 || 0.35)} stroke="#FCA5A5" strokeWidth="0.4" />
          <text x="13" y="38" textAnchor="middle" fill="#FFF" fontSize="2.8" fontWeight="700">Set {zones[0]?.pct}%</text>
          {/* Wide Counters & Press Bypass */}
          <rect x="64" y="8" width="44" height="26" rx="2" fill="#38BDF8" fillOpacity={Math.min(0.55, zones[2]?.pct / 100 || 0.3)} stroke="#BAE6FD" strokeWidth="0.4" />
          <text x="86" y="22" textAnchor="middle" fill="#FFF" fontSize="3.2" fontWeight="700">Wide Counter {zones[2]?.pct}%</text>
          <rect x="64" y="40" width="44" height="26" rx="2" fill="#A78BFA" fillOpacity={Math.min(0.55, zones[1]?.pct / 100 || 0.3)} stroke="#DDD6FE" strokeWidth="0.4" />
          <text x="86" y="54" textAnchor="middle" fill="#FFF" fontSize="3.2" fontWeight="700">Press Bypass {zones[1]?.pct}%</text>
        </svg>
      </div>
    </div>
  );
};

/* ============================================================================
 * 6. Milestones Scoring & Caps Chart
 * ============================================================================ */
export const MilestonesChart: React.FC<{
  scorers: Array<{ player: string; teamCode: string; goals: number }>;
  capLeaders: InternationalPlayer[];
}> = ({ scorers, capLeaders }) => {
  const scorerBars = scorers.slice(0, 8).map((s) => ({
    label: `${s.player.split(' ').slice(-1)[0]} (${s.teamCode})`,
    goals: s.goals,
  }));
  const capBars = capLeaders.slice(0, 6).map((p) => ({
    label: `${p.name.split(' ').slice(-1)[0]} (${p.teamCode})`,
    caps: p.caps,
    intlGoals: p.internationalGoals,
  }));

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
      <div className="xl:col-span-6 rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 p-4 space-y-2">
        <h4 className="text-xs font-bold text-slate-900 dark:text-white">
          2026–27 Golden Boot Race Leaders
        </h4>
        <div className="h-[260px] w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <BarChart data={scorerBars} layout="vertical" margin={{ top: 6, right: 18, left: 28, bottom: 6 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--unl-svg-grid)" />
              <XAxis type="number" tick={{ fill: 'var(--unl-svg-muted)', fontSize: 11 }} />
              <YAxis type="category" dataKey="label" width={115} tick={{ fill: 'var(--unl-svg-muted)', fontSize: 11, fontWeight: 600 }} />
              <Tooltip content={<ProChartTooltip unit=" G" />} />
              <Bar dataKey="goals" name="Goals" fill="#F5B800" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="xl:col-span-6 rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 p-4 space-y-2">
        <h4 className="text-xs font-bold text-slate-900 dark:text-white">
          Active International Appearance Centurions (Caps &amp; Career Goals)
        </h4>
        <div className="h-[260px] w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <BarChart data={capBars} margin={{ top: 10, right: 12, left: -12, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--unl-svg-grid)" />
              <XAxis dataKey="label" tick={{ fill: 'var(--unl-svg-muted)', fontSize: 10, fontWeight: 600 }} />
              <YAxis tick={{ fill: 'var(--unl-svg-muted)', fontSize: 11 }} />
              <Tooltip content={<ProChartTooltip />} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="caps" name="Senior Caps" fill="#2B8CE5" radius={[4, 4, 0, 0]} />
              <Bar dataKey="intlGoals" name="Intl Goals" fill="#22B14C" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 7. Referee Strictness & Cards Chart
 * ============================================================================ */
export const RefereeDisciplineChart: React.FC<{
  officials: Array<{
    name: string;
    label: string;
    code: string;
    matches: number;
    cardsPerMatch: number;
  }>;
  selectedLabel: string;
}> = ({ officials, selectedLabel }) => {
  const data = officials.slice(0, 14).map((o) => ({
    shortName: o.name.split(' ').slice(-1)[0],
    name: o.name,
    cardsPerMatch: o.cardsPerMatch,
    matches: o.matches,
    isSelected: o.label === selectedLabel,
  }));

  return (
    <div className="rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 p-4 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-xs font-bold text-slate-900 dark:text-white">
          UEFA Elite Officials Card Frequency (Cards / Match vs Assignments)
        </h4>
        <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
          Highlighted Official in Gold
        </span>
      </div>
      <div className="h-[260px] w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <ComposedChart data={data} margin={{ top: 10, right: 14, left: -12, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--unl-svg-grid)" />
            <XAxis dataKey="shortName" tick={{ fill: 'var(--unl-svg-muted)', fontSize: 10, fontWeight: 600 }} />
            <YAxis yAxisId="left" domain={[0, 7]} tick={{ fill: 'var(--unl-svg-muted)', fontSize: 11 }} />
            <YAxis yAxisId="right" orientation="right" tick={{ fill: 'var(--unl-svg-muted)', fontSize: 11 }} />
            <Tooltip content={<ProChartTooltip />} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Bar yAxisId="left" dataKey="cardsPerMatch" name="Cards / Match" radius={[4, 4, 0, 0]}>
              {data.map((entry) => (
                <Cell key={entry.name} fill={entry.isSelected ? '#F5B800' : '#2B8CE5'} />
              ))}
            </Bar>
            <Line yAxisId="right" type="monotone" dataKey="matches" name="Matches Officiated" stroke="#22B14C" strokeWidth={2.2} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

/* ============================================================================
 * 8. Matchday MVP Dominance Visualization
 * ============================================================================ */
export const MatchdayMvpCharts: React.FC<{
  entries: Array<{
    playerName: string;
    teamCode: string;
    rating: string;
    keyPasses: number;
    shotsOnTarget: number;
    passAccPct: number;
    distanceKm: string;
  }>;
}> = ({ entries }) => {
  const barData = entries.slice(0, 8).map((e) => ({
    label: `${e.playerName.split(' ').slice(-1)[0]} (${e.teamCode})`,
    rating: Number(e.rating),
    keyPasses: e.keyPasses,
  }));

  const leader = entries[0];
  const radarData = leader
    ? [
        { metric: 'Match Rating', value: Math.round(Number(leader.rating) * 10) },
        { metric: 'Pass Accuracy', value: leader.passAccPct },
        { metric: 'Key Passes', value: Math.min(100, leader.keyPasses * 18) },
        { metric: 'Shots Target', value: Math.min(100, leader.shotsOnTarget * 22) },
        { metric: 'Work Rate (km)', value: Math.min(100, Math.round(Number(leader.distanceKm) * 8.5)) },
      ]
    : [];

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
      <div className="xl:col-span-7 rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 p-4 space-y-2">
        <h4 className="text-xs font-bold text-slate-900 dark:text-white">
          Matchday MVP Model Ratings Leaderboard
        </h4>
        <div className="h-[250px] w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <BarChart data={barData} margin={{ top: 10, right: 12, left: -12, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--unl-svg-grid)" />
              <XAxis dataKey="label" tick={{ fill: 'var(--unl-svg-muted)', fontSize: 10, fontWeight: 600 }} />
              <YAxis domain={[6, 10]} tick={{ fill: 'var(--unl-svg-muted)', fontSize: 11 }} />
              <Tooltip content={<ProChartTooltip />} />
              <Bar dataKey="rating" name="Model Rating" fill="#F5B800" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="xl:col-span-5 rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 p-4 space-y-2">
        <h4 className="text-xs font-bold text-slate-900 dark:text-white">
          MVP Telemetry Footprint — {leader?.playerName ?? 'Matchday Leader'}
        </h4>
        <div className="h-[250px] w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <RadarChart cx="50%" cy="50%" outerRadius="72%" data={radarData}>
              <PolarGrid stroke="var(--unl-svg-grid)" />
              <PolarAngleAxis dataKey="metric" tick={{ fill: 'var(--unl-svg-muted)', fontSize: 10, fontWeight: 600 }} />
              <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
              <Tooltip content={<ProChartTooltip unit="/100" />} />
              <Radar name={leader?.playerName ?? 'MVP'} dataKey="value" stroke="#38BDF8" fill="#38BDF8" fillOpacity={0.34} strokeWidth={2.2} />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 9. H2H Monte Carlo Scoreline Matrix Heatmap & Tactical Phase Bars
 * ============================================================================ */
export const H2HMonteCarloVisuals: React.FC<{
  focusTeam: NationalTeam;
  compareTeam: NationalTeam;
  matrix: number[][]; // 5x5 percentages (0..4+)
}> = ({ focusTeam, compareTeam, matrix }) => {
  const phaseData = [
    { phase: 'Attack', teamA: focusTeam.tactical.attack, teamB: compareTeam.tactical.attack },
    { phase: 'Midfield', teamA: focusTeam.tactical.midfield, teamB: compareTeam.tactical.midfield },
    { phase: 'Defense', teamA: focusTeam.tactical.defense, teamB: compareTeam.tactical.defense },
    { phase: 'Pressing', teamA: focusTeam.tactical.pressing, teamB: compareTeam.tactical.pressing },
    { phase: 'Possession', teamA: focusTeam.tactical.possession, teamB: compareTeam.tactical.possession },
    { phase: 'Set Pieces', teamA: focusTeam.tactical.setPieces, teamB: compareTeam.tactical.setPieces },
  ];

  const maxPct = Math.max(1, ...matrix.flat());

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
      <div className="xl:col-span-6 rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-xs font-bold text-slate-900 dark:text-white">
            400-Run Monte Carlo Scoreline Density Matrix ({focusTeam.code} Rows × {compareTeam.code} Cols)
          </h4>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-center font-mono text-xs border-separate border-spacing-1">
            <thead>
              <tr>
                <th className="p-1 text-[10px] text-slate-500 dark:text-slate-400">
                  {focusTeam.code}\{compareTeam.code}
                </th>
                {['0', '1', '2', '3', '4+'].map((col) => (
                  <th key={col} className="p-1 text-[11px] font-bold text-slate-700 dark:text-slate-300">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {matrix.map((row, rIdx) => (
                <tr key={rIdx}>
                  <th className="p-1 text-[11px] font-bold text-slate-700 dark:text-slate-300">
                    {rIdx === 4 ? '4+' : rIdx}
                  </th>
                  {row.map((pct, cIdx) => {
                    const intensity = pct / maxPct;
                    const bgColor =
                      rIdx > cIdx
                        ? `rgba(43, 140, 229, ${0.12 + intensity * 0.72})`
                        : rIdx === cIdx
                        ? `rgba(148, 163, 184, ${0.12 + intensity * 0.6})`
                        : `rgba(245, 184, 0, ${0.12 + intensity * 0.72})`;
                    return (
                      <td
                        key={`${rIdx}-${cIdx}`}
                        style={{ backgroundColor: bgColor }}
                        className="rounded-lg py-2 px-1 tabular-nums font-bold text-slate-900 dark:text-white border border-slate-200/60 dark:border-white/10"
                        title={`${focusTeam.code} ${rIdx === 4 ? '4+' : rIdx} – ${cIdx === 4 ? '4+' : cIdx} ${compareTeam.code}: ${pct.toFixed(1)}%`}
                      >
                        {pct.toFixed(1)}%
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="xl:col-span-6 rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 p-4 space-y-2">
        <h4 className="text-xs font-bold text-slate-900 dark:text-white">
          Tactical Phase-by-Phase Model Comparison ({focusTeam.code} vs {compareTeam.code})
        </h4>
        <div className="h-[260px] w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <BarChart data={phaseData} margin={{ top: 10, right: 12, left: -12, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--unl-svg-grid)" />
              <XAxis dataKey="phase" tick={{ fill: 'var(--unl-svg-muted)', fontSize: 10, fontWeight: 600 }} />
              <YAxis domain={[30, 100]} tick={{ fill: 'var(--unl-svg-muted)', fontSize: 11 }} />
              <Tooltip content={<ProChartTooltip unit="/100" />} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="teamA" name={focusTeam.name} fill="#2B8CE5" radius={[4, 4, 0, 0]} />
              <Bar dataKey="teamB" name={compareTeam.name} fill="#F5B800" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 10. Intensity Spider Delta Bar Chart
 * ============================================================================ */
export const IntensityDeltaBarChart: React.FC<{
  spiderData: Array<{ axis: string; teamA: number; teamB: number; uefaAvg: number }>;
  focusName: string;
  compareName: string;
}> = ({ spiderData, focusName, compareName }) => {
  const deltas = spiderData.map((d) => ({
    axis: d.axis,
    delta: d.teamA - d.teamB,
    vsAvg: d.teamA - d.uefaAvg,
  }));

  return (
    <div className="rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 p-4 space-y-2">
      <h4 className="text-xs font-bold text-slate-900 dark:text-white">
        Net Tactical Edge ({focusName} minus {compareName})
      </h4>
      <div className="h-[320px] w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <BarChart data={deltas} layout="vertical" margin={{ top: 10, right: 18, left: 16, bottom: 10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--unl-svg-grid)" />
            <XAxis type="number" domain={[-35, 35]} tick={{ fill: 'var(--unl-svg-muted)', fontSize: 11 }} />
            <YAxis type="category" dataKey="axis" width={92} tick={{ fill: 'var(--unl-svg-muted)', fontSize: 11, fontWeight: 600 }} />
            <Tooltip content={<ProChartTooltip />} />
            <ReferenceLine x={0} stroke="#64748B" />
            <Bar dataKey="delta" name={`${focusName} Edge`} radius={[4, 4, 4, 4]}>
              {deltas.map((d) => (
                <Cell key={d.axis} fill={d.delta >= 0 ? '#2B8CE5' : '#F5B800'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

/* ============================================================================
 * 11. Scoring Tempo Histogram (15-Min Windows)
 * ============================================================================ */
export const ScoringTempoHistogram: React.FC<{
  buckets: Array<{ window: string; goals: number; homeGoals: number; awayGoals: number }>;
}> = ({ buckets }) => {
  return (
    <div className="rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 p-4 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-xs font-bold text-slate-900 dark:text-white">
          Tournament Scoring Tempo Distribution Across 15-Minute Match Windows
        </h4>
        <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
          Home vs Away Split
        </span>
      </div>
      <div className="h-[240px] w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <BarChart data={buckets} margin={{ top: 10, right: 12, left: -12, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--unl-svg-grid)" />
            <XAxis dataKey="window" tick={{ fill: 'var(--unl-svg-muted)', fontSize: 11, fontWeight: 700 }} />
            <YAxis tick={{ fill: 'var(--unl-svg-muted)', fontSize: 11 }} />
            <Tooltip content={<ProChartTooltip unit=" G" />} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Bar dataKey="homeGoals" stackId="g" name="Home Goals" fill="#2B8CE5" />
            <Bar dataKey="awayGoals" stackId="g" name="Away Goals" fill="#22B14C" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

/* ============================================================================
 * 13. Squad Availability & Suspension Breakdown by League
 * ============================================================================ */
export const SquadAvailabilityChart: React.FC<{
  items: Array<{ league: LeagueId; status: 'Injury / Absent' | 'Suspended' | 'Stand-in Active' }>;
}> = ({ items }) => {
  const leagues: LeagueId[] = ['A', 'B', 'C', 'D'];
  const data = leagues.map((lg) => {
    const sub = items.filter((i) => i.league === lg);
    return {
      league: `League ${lg}`,
      Suspended: sub.filter((s) => s.status === 'Suspended').length,
      'Injury / Absent': sub.filter((s) => s.status === 'Injury / Absent').length,
      'Stand-in Active': sub.filter((s) => s.status === 'Stand-in Active').length,
    };
  });

  return (
    <div className="rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 p-4 space-y-2">
      <h4 className="text-xs font-bold text-slate-900 dark:text-white">
        Captaincy Absences &amp; Confirmed Suspensions by League
      </h4>
      <div className="h-[220px] w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <BarChart data={data} margin={{ top: 10, right: 12, left: -14, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--unl-svg-grid)" />
            <XAxis dataKey="league" tick={{ fill: 'var(--unl-svg-muted)', fontSize: 11, fontWeight: 700 }} />
            <YAxis allowDecimals={false} tick={{ fill: 'var(--unl-svg-muted)', fontSize: 11 }} />
            <Tooltip content={<ProChartTooltip />} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Bar dataKey="Suspended" stackId="a" fill="#E52B2B" />
            <Bar dataKey="Injury / Absent" stackId="a" fill="#F59E0B" />
            <Bar dataKey="Stand-in Active" stackId="a" fill="#2B8CE5" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

/* ============================================================================
 * 14. Watchlist Shortlist Multi-Metric Comparison Chart
 * ============================================================================ */
export const WatchlistComparisonChart: React.FC<{
  watched: InternationalPlayer[];
}> = ({ watched }) => {
  const data = watched.slice(0, 10).map((p) => ({
    label: `${p.name.split(' ').slice(-1)[0]} (${p.teamCode})`,
    intlGoals: p.internationalGoals,
    unlGoals: p.unlGoals,
    unlAssists: p.unlAssists,
    capsScaled: Math.round(p.caps / 5),
  }));

  if (data.length === 0) return null;

  return (
    <div className="rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 p-4 space-y-2">
      <h4 className="text-xs font-bold text-slate-900 dark:text-white">
        Shortlisted Scouting Output Comparison (Career Goals, UNL G+A, Caps/5)
      </h4>
      <div className="h-[240px] w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <BarChart data={data} margin={{ top: 10, right: 12, left: -12, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--unl-svg-grid)" />
            <XAxis dataKey="label" tick={{ fill: 'var(--unl-svg-muted)', fontSize: 10, fontWeight: 600 }} />
            <YAxis tick={{ fill: 'var(--unl-svg-muted)', fontSize: 11 }} />
            <Tooltip content={<ProChartTooltip />} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Bar dataKey="intlGoals" name="Intl Goals" fill="#2B8CE5" radius={[4, 4, 0, 0]} />
            <Bar dataKey="unlGoals" name="UNL Goals" fill="#22B14C" radius={[4, 4, 0, 0]} />
            <Bar dataKey="unlAssists" name="UNL Assists" fill="#F5B800" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

/* ============================================================================
 * 15. League Surprises Diverging Delta Chart
 * ============================================================================ */
export const LeagueSurprisesChart: React.FC<{
  surprises: Array<{
    code: string;
    name: string;
    delta: number;
    fifaRank: number;
    liveSeed: number;
  }>;
}> = ({ surprises }) => {
  const data = surprises.slice(0, 14);
  return (
    <div className="rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 p-4 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-xs font-bold text-slate-900 dark:text-white">
          FIFA Pre-Tournament Rank vs Live UNL Standings Delta (+ Places Climbed)
        </h4>
      </div>
      <div className="h-[280px] w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <BarChart data={data} margin={{ top: 10, right: 14, left: -12, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--unl-svg-grid)" />
            <XAxis dataKey="code" tick={{ fill: 'var(--unl-svg-muted)', fontSize: 11, fontWeight: 700 }} />
            <YAxis tick={{ fill: 'var(--unl-svg-muted)', fontSize: 11 }} />
            <Tooltip content={<ProChartTooltip unit=" pos" />} />
            <ReferenceLine y={0} stroke="#64748B" />
            <Bar dataKey="delta" name="Rank Delta" radius={[4, 4, 4, 4]}>
              {data.map((d) => (
                <Cell key={d.code} fill={d.delta >= 0 ? '#22B14C' : '#E52B2B'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

/* ============================================================================
 * 16. Away Specialists Home vs Away PPG Chart
 * ============================================================================ */
export const AwaySpecialistsChart: React.FC<{
  rows: Array<{
    team: NationalTeam;
    awayPpg: number;
    homePpg: number;
    awayGd: number;
  }>;
}> = ({ rows }) => {
  const data = rows.slice(0, 14).map((r) => ({
    code: r.team.code,
    name: r.team.name,
    awayPpg: r.awayPpg,
    homePpg: r.homePpg,
    awayGd: r.awayGd,
  }));

  return (
    <div className="rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 p-4 space-y-2">
      <h4 className="text-xs font-bold text-slate-900 dark:text-white">
        Road Warriors: Away PPG vs Home PPG Split (Top 14 Away Teams)
      </h4>
      <div className="h-[280px] w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <BarChart data={data} margin={{ top: 10, right: 14, left: -12, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--unl-svg-grid)" />
            <XAxis dataKey="code" tick={{ fill: 'var(--unl-svg-muted)', fontSize: 11, fontWeight: 700 }} />
            <YAxis domain={[0, 3]} tick={{ fill: 'var(--unl-svg-muted)', fontSize: 11 }} />
            <Tooltip content={<ProChartTooltip />} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Bar dataKey="awayPpg" name="Away PPG" fill="#22B14C" radius={[4, 4, 0, 0]} />
            <Bar dataKey="homePpg" name="Home PPG" fill="#2B8CE5" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
