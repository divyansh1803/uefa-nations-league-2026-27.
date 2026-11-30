import React, { useMemo } from 'react';
import {
  Area,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { motion } from 'motion/react';
import { Flame, Shield, Sparkles, TrendingUp, Trophy } from 'lucide-react';
import { FixtureMatch, NationalTeam } from '../../types/competition';
import { TEAM_BY_ID } from '../../data/nationalTeams';
import { getNationalTeamColors } from '../../data/nationalTeamColors';
import { NationalFlag } from '../shared/NationalFlag';

interface TeamFormPoint {
  idx: number;
  label: string;
  matchday: number;
  result: 'W' | 'D' | 'L';
  points: number;
  cumulativePts: number;
  momentumScore: number;
  gf: number;
  ga: number;
  gd: number;
  venue: 'H' | 'A';
  opponentId: string;
  opponentCode: string;
  opponentName: string;
  scoreline: string;
  isSimulated: boolean;
}

interface TeamFormSparklineProps {
  team: NationalTeam;
  fixtures: FixtureMatch[];
  onSelectNation?: (teamId: string) => void;
}

const RESULT_BADGE_META: Record<
  'W' | 'D' | 'L',
  { bg: string; glow: string; text: string; label: string }
> = {
  W: {
    bg: '#22B14C',
    glow: 'rgba(34, 177, 76, 0.55)',
    text: '#FFFFFF',
    label: 'WIN',
  },
  D: {
    bg: '#F5B800',
    glow: 'rgba(245, 184, 0, 0.55)',
    text: '#050814',
    label: 'DRAW',
  },
  L: {
    bg: '#E52B2B',
    glow: 'rgba(229, 43, 43, 0.55)',
    text: '#FFFFFF',
    label: 'LOSS',
  },
};

const CustomFormTooltip: React.FC<{
  active?: boolean;
  payload?: Array<{ payload: TeamFormPoint }>;
}> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0) return null;
  const pt = payload[0].payload;
  const meta = RESULT_BADGE_META[pt.result];
  return (
    <div className="rounded-xl border border-slate-200 dark:border-sky-400/35 bg-white/95 dark:bg-[#070d20]/95 backdrop-blur-xl px-3.5 py-2.5 shadow-2xl text-xs space-y-1.5 min-w-[190px]">
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 dark:border-white/10 pb-1">
        <span className="font-mono font-bold text-slate-500 dark:text-slate-400">
          MD{pt.matchday} ({pt.venue})
        </span>
        <span
          className="px-1.5 py-0.5 rounded font-mono text-[10px] font-black"
          style={{ backgroundColor: meta.bg, color: meta.text }}
        >
          {meta.label} · +{pt.points} PTS
        </span>
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
          <NationalFlag code={pt.opponentCode} shape="diamond" size="xs" />
          <span>vs {pt.opponentName}</span>
        </span>
        <span className="font-mono font-black text-sm text-slate-900 dark:text-sky-300 tabular-nums">
          {pt.scoreline}
        </span>
      </div>
      <div className="flex items-center justify-between text-[10px] font-mono text-slate-600 dark:text-slate-300 tabular-nums">
        <span>Form Rating: {pt.momentumScore}/100</span>
        <span>GD {pt.gd >= 0 ? `+${pt.gd}` : pt.gd}</span>
      </div>
    </div>
  );
};

export const TeamFormSparkline: React.FC<TeamFormSparklineProps> = ({
  team,
  fixtures,
  onSelectNation,
}) => {
  const tc = getNationalTeamColors(team.id);

  const formSeries = useMemo<TeamFormPoint[]>(() => {
    const teamFinished = fixtures
      .filter(
        (f) =>
          f.status === 'finished' &&
          f.homeScore !== null &&
          f.awayScore !== null &&
          (f.homeTeamId === team.id || f.awayTeamId === team.id)
      )
      .sort((a, b) => a.matchday - b.matchday)
      .slice(-5);

    let runningPts = 0;
    return teamFinished.map((fx, idx) => {
      const isHome = fx.homeTeamId === team.id;
      const gf = isHome ? fx.homeScore ?? 0 : fx.awayScore ?? 0;
      const ga = isHome ? fx.awayScore ?? 0 : fx.homeScore ?? 0;
      const oppId = isHome ? fx.awayTeamId : fx.homeTeamId;
      const opp = TEAM_BY_ID.get(oppId);
      const result: 'W' | 'D' | 'L' = gf > ga ? 'W' : gf === ga ? 'D' : 'L';
      const points = result === 'W' ? 3 : result === 'D' ? 1 : 0;
      runningPts += points;
      const gd = gf - ga;
      const momentumScore = Math.max(
        28,
        Math.min(
          98,
          Math.round(
            (result === 'W' ? 76 : result === 'D' ? 54 : 34) +
              gd * 6 +
              (isHome ? 0 : 4) +
              (opp ? Math.max(-4, Math.min(8, (opp.eloRating - team.eloRating) / 35)) : 0)
          )
        )
      );

      return {
        idx: idx + 1,
        label: `MD${fx.matchday}`,
        matchday: fx.matchday,
        result,
        points,
        cumulativePts: runningPts,
        momentumScore,
        gf,
        ga,
        gd,
        venue: isHome ? 'H' : 'A',
        opponentId: oppId,
        opponentCode: opp?.code ?? oppId.toUpperCase(),
        opponentName: opp?.name ?? oppId.toUpperCase(),
        scoreline: `${gf}–${ga}`,
        isSimulated: Boolean(fx.isSimulated || fx.dataOrigin !== 'official'),
      };
    });
  }, [team.id, team.eloRating, fixtures]);

  const summary = useMemo(() => {
    const pts = formSeries.reduce((s, p) => s + p.points, 0);
    const maxPts = Math.max(1, formSeries.length * 3);
    const pct = Math.round((pts / maxPts) * 100);
    const totalGf = formSeries.reduce((s, p) => s + p.gf, 0);
    const totalGa = formSeries.reduce((s, p) => s + p.ga, 0);
    const wins = formSeries.filter((p) => p.result === 'W').length;
    const draws = formSeries.filter((p) => p.result === 'D').length;
    const losses = formSeries.filter((p) => p.result === 'L').length;
    const avgMomentum =
      formSeries.length > 0
        ? Math.round(formSeries.reduce((s, p) => s + p.momentumScore, 0) / formSeries.length)
        : 50;

    let streakLabel = 'Balanced Sequence';
    const last = formSeries[formSeries.length - 1]?.result;
    let count = 0;
    for (let i = formSeries.length - 1; i >= 0; i -= 1) {
      if (formSeries[i].result === last) count += 1;
      else break;
    }
    if (last === 'W' && count >= 2) streakLabel = `${count}-Match Win Surge`;
    else if (last && formSeries.slice(-3).every((m) => m.result !== 'L'))
      streakLabel = 'Unbeaten Streak Active';
    else if (last === 'L' && count >= 2) streakLabel = `${count}-Match Slide`;

    return { pts, maxPts, pct, totalGf, totalGa, wins, draws, losses, avgMomentum, streakLabel };
  }, [formSeries]);

  if (formSeries.length === 0) return null;

  const gradientId = `team-form-grad-${team.id}`;
  const lineGlowId = `team-form-glow-${team.id}`;

  return (
    <motion.section
      key={`form-spark-${team.id}`}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      data-testid="nations-team-form-sparkline"
      className="relative rounded-2xl overflow-hidden border bg-gradient-to-br from-slate-900 via-[#0b132b] to-[#081024] text-white shadow-2xl p-4 sm:p-5 space-y-4"
      style={{
        borderColor: tc.border,
        boxShadow: `0 18px 46px -22px ${tc.accent}88`,
      }}
    >
      {/* Subtle Ambient Stadium Glow */}
      <div
        className="pointer-events-none absolute -top-20 -right-20 w-64 h-64 rounded-full blur-3xl opacity-25"
        style={{ background: tc.accent }}
      />

      {/* Header Ribbon */}
      <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-white/10 pb-3.5">
        <div className="flex items-center gap-3 min-w-0">
          <NationalFlag code={team.code} shape="diamond" size="sm" neonColor={tc.accent} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-lg sm:text-xl font-black uppercase tracking-wide text-white flex items-center gap-2">
                <Flame className="w-4 h-4 text-[#F5B800]" />
                <span>{team.name} · 5-Match Form Pulse</span>
              </h3>
              <span className="px-2 py-0.5 rounded bg-white/10 border border-white/15 font-mono text-[10px] font-bold text-sky-300">
                {summary.streakLabel}
              </span>
            </div>
            <p className="text-[11px] text-slate-300">
              Last {formSeries.length} UEFA Nations League results · W-D-L momentum curve &amp; match-by-match goal telemetry
            </p>
          </div>
        </div>

        {/* Glowing W-D-L Sequence Chain */}
        <div className="flex items-center gap-2 flex-wrap">
          {formSeries.map((pt, i) => {
            const meta = RESULT_BADGE_META[pt.result];
            return (
              <motion.button
                key={`${team.id}-wdl-${pt.matchday}`}
                type="button"
                initial={{ scale: 0.7, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: i * 0.06, type: 'spring', stiffness: 260, damping: 18 }}
                whileHover={{ y: -3, scale: 1.08 }}
                onClick={() => onSelectNation?.(pt.opponentId)}
                title={`MD${pt.matchday} vs ${pt.opponentName}: ${pt.scoreline}`}
                className="group relative flex flex-col items-center px-2.5 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/12 cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-1.5">
                  <span
                    className="w-5 h-5 rounded-full font-mono text-[10px] font-black flex items-center justify-center shadow"
                    style={{
                      backgroundColor: meta.bg,
                      color: meta.text,
                      boxShadow: `0 0 12px ${meta.glow}`,
                    }}
                  >
                    {pt.result}
                  </span>
                  <span className="font-mono text-[11px] font-bold text-white tabular-nums">
                    {pt.scoreline}
                  </span>
                </div>
                <div className="text-[9px] font-mono text-slate-300 mt-0.5">
                  {pt.venue} · {pt.opponentCode}
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Main Split: Recharts Neon Sparkline + KPI Telemetry */}
      <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <div className="lg:col-span-8 rounded-xl bg-black/30 border border-white/10 p-3">
          <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 px-1 mb-1">
            <span className="inline-flex items-center gap-1 text-sky-300 font-bold uppercase tracking-wider">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Momentum Trajectory (Last 5 Matches · Hover nodes for match detail)</span>
            </span>
            <span className="tabular-nums">
              {summary.wins}W · {summary.draws}D · {summary.losses}L
            </span>
          </div>

          <div className="h-[175px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <ComposedChart data={formSeries} margin={{ top: 14, right: 18, left: -20, bottom: 4 }}>
                <defs>
                  <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={tc.accent || '#38BDF8'} stopOpacity={0.55} />
                    <stop offset="95%" stopColor={tc.accent || '#38BDF8'} stopOpacity={0.02} />
                  </linearGradient>
                  <filter id={lineGlowId} x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="3" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#94A3B8', fontSize: 11, fontWeight: 700 }}
                  axisLine={{ stroke: 'rgba(255,255,255,0.12)' }}
                  tickLine={false}
                />
                <YAxis
                  domain={[20, 100]}
                  tick={{ fill: '#64748B', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <ReferenceLine
                  y={55}
                  stroke="rgba(255,255,255,0.16)"
                  strokeDasharray="4 4"
                />
                <Tooltip content={<CustomFormTooltip />} />
                <Area
                  type="monotone"
                  dataKey="momentumScore"
                  stroke="none"
                  fill={`url(#${gradientId})`}
                  isAnimationActive
                />
                <Line
                  type="monotone"
                  dataKey="momentumScore"
                  stroke={tc.accent || '#38BDF8'}
                  strokeWidth={3.2}
                  filter={`url(#${lineGlowId})`}
                  dot={(props) => {
                    const { cx, cy, payload } = props as {
                      cx?: number;
                      cy?: number;
                      payload?: TeamFormPoint;
                    };
                    if (cx === undefined || cy === undefined || !payload) return <g />;
                    const meta = RESULT_BADGE_META[payload.result];
                    return (
                      <g key={`dot-${payload.matchday}`}>
                        <circle
                          cx={cx}
                          cy={cy}
                          r={12}
                          fill={meta.glow}
                          opacity={0.35}
                        />
                        <circle
                          cx={cx}
                          cy={cy}
                          r={8.5}
                          fill={meta.bg}
                          stroke="#FFFFFF"
                          strokeWidth={1.8}
                        />
                        <text
                          x={cx}
                          y={cy + 3.2}
                          textAnchor="middle"
                          fill={meta.text}
                          fontSize={9}
                          fontWeight={900}
                          fontFamily="monospace"
                        >
                          {payload.result}
                        </text>
                      </g>
                    );
                  }}
                  activeDot={{ r: 10, stroke: '#FFFFFF', strokeWidth: 2.5 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right 4 Cols: High-Impact Form Metrics */}
        <div className="lg:col-span-4 grid grid-cols-2 gap-2.5 font-mono tabular-nums">
          <div className="rounded-xl bg-white/[0.06] border border-white/12 p-3">
            <div className="text-[10px] text-slate-400 uppercase flex items-center gap-1">
              <Trophy className="w-3 h-3 text-[#F5B800]" />
              <span>5-Match Pts</span>
            </div>
            <div className="text-xl font-black text-white mt-1">
              {summary.pts}
              <span className="text-xs text-slate-400"> / {summary.maxPts}</span>
            </div>
            <div className="mt-1.5 h-1.5 rounded-full bg-white/10 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${summary.pct}%` }}
                transition={{ duration: 0.45 }}
                className="h-full rounded-full"
                style={{ background: tc.gradient }}
              />
            </div>
          </div>

          <div className="rounded-xl bg-white/[0.06] border border-white/12 p-3">
            <div className="text-[10px] text-slate-400 uppercase flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-sky-300" />
              <span>Avg Pulse Idx</span>
            </div>
            <div className="text-xl font-black text-sky-300 mt-1">
              {summary.avgMomentum}
              <span className="text-xs text-slate-400">/100</span>
            </div>
            <div className="text-[10px] text-slate-400 mt-1">
              {summary.pct}% points yield
            </div>
          </div>

          <div className="rounded-xl bg-white/[0.06] border border-white/12 p-3">
            <div className="text-[10px] text-slate-400 uppercase flex items-center gap-1">
              <Flame className="w-3 h-3 text-emerald-400" />
              <span>Goals Scored</span>
            </div>
            <div className="text-xl font-black text-emerald-400 mt-1">
              {summary.totalGf}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              {(summary.totalGf / Math.max(1, formSeries.length)).toFixed(1)} GF/match
            </div>
          </div>

          <div className="rounded-xl bg-white/[0.06] border border-white/12 p-3">
            <div className="text-[10px] text-slate-400 uppercase flex items-center gap-1">
              <Shield className="w-3 h-3 text-rose-400" />
              <span>Conceded / GD</span>
            </div>
            <div className="text-xl font-black text-white mt-1">
              {summary.totalGa}
              <span
                className={`ml-1.5 text-xs ${
                  summary.totalGf - summary.totalGa >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                ({summary.totalGf - summary.totalGa >= 0 ? '+' : ''}
                {summary.totalGf - summary.totalGa})
              </span>
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              Last {formSeries.length} UNL fixtures
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  );
};
