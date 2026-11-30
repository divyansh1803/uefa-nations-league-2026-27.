import React, { useMemo, useState } from 'react';
import {
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { Flame, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { FixtureMatch, NationalTeam } from '../../types/competition';
import { getNationalTeamColors } from '../../data/nationalTeamColors';
import { computeTeamSpiritProfile } from '../../engine/statsEngine';
import { NationalFlag } from '../shared/NationalFlag';

interface TeamSpiritWidgetProps {
  team: NationalTeam;
  teams: NationalTeam[];
  fixtures: FixtureMatch[];
  onSelectTeamId?: (teamId: string) => void;
}

const SpiritTooltip: React.FC<{
  active?: boolean;
  payload?: Array<{ name?: string; value?: number; color?: string }>;
  label?: string;
}> = ({ active, payload, label }) => {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-xl border border-slate-200 dark:border-sky-400/30 bg-white/95 dark:bg-[#080f24]/95 backdrop-blur-xl px-3 py-2.5 shadow-xl text-xs space-y-1">
      <div className="font-bold text-slate-900 dark:text-white border-b border-slate-200 dark:border-white/10 pb-1">
        {label}
      </div>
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
            {entry.value}/100
          </span>
        </div>
      ))}
    </div>
  );
};

export const TeamSpiritWidget: React.FC<TeamSpiritWidgetProps> = ({
  team,
  teams,
  fixtures,
  onSelectTeamId,
}) => {
  const [rosterScope, setRosterScope] = useState<'top36' | 'all54'>('top36');
  const [compareTeamId, setCompareTeamId] = useState<string>('');

  const top36Teams = useMemo(
    () => [...teams].sort((a, b) => a.unlRank - b.unlRank).slice(0, 36),
    [teams]
  );

  const scopeTeams = rosterScope === 'top36' ? top36Teams : teams;

  const compareTeam = useMemo(
    () => (compareTeamId ? teams.find((t) => t.id === compareTeamId) : undefined),
    [teams, compareTeamId]
  );

  const profile = useMemo(
    () => computeTeamSpiritProfile(team, fixtures, teams, compareTeam),
    [team, fixtures, teams, compareTeam]
  );

  const colors = getNationalTeamColors(team.id);
  const teamStroke = colors.chart || colors.accent || '#38BDF8';
  const compareColors = compareTeam ? getNationalTeamColors(compareTeam.id) : null;

  return (
    <section
      data-testid="team-spirit-widget"
      aria-label="Team Spirit Radar Dashboard"
      className="unl-glass rounded-2xl border p-5 sm:p-6 space-y-5"
      style={{ borderColor: colors.border }}
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            <NationalFlag code={team.code} shape="diamond" size="xs" />
            <span className="font-semibold text-blue-700 dark:text-sky-300 inline-flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-500 dark:text-[#F5B800]" />
              <span>Team Spirit Dashboard (Model Est.)</span>
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              UEFA Seed #{profile.top36Rank}{' '}
              {profile.inTop36 ? '(Top-36 Cohort)' : '(League C/D Cohort)'}
            </span>
          </div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            {team.name} — Morale, Tactical Cohesion &amp; Form Radar
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl p-0.5 bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-xs">
            <button
              type="button"
              onClick={() => setRosterScope('top36')}
              className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer transition-colors ${
                rosterScope === 'top36'
                  ? 'unl-active-tab text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Top 36
            </button>
            <button
              type="button"
              onClick={() => setRosterScope('all54')}
              className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer transition-colors ${
                rosterScope === 'all54'
                  ? 'unl-active-tab text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              All 54
            </button>
          </div>

          {onSelectTeamId && (
            <select
              aria-label="Inspect Team Spirit for nation"
              data-testid="team-spirit-nation-select"
              value={team.id}
              onChange={(e) => onSelectTeamId(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0a1024] border border-slate-300 dark:border-white/15 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500 dark:focus:border-sky-400"
            >
              {!scopeTeams.some((t) => t.id === team.id) && (
                <option value={team.id}>
                  #{team.unlRank} {team.name} ({team.group})
                </option>
              )}
              {scopeTeams.map((t) => (
                <option key={t.id} value={t.id}>
                  #{t.unlRank} {t.name} ({t.group})
                </option>
              ))}
            </select>
          )}

          <select
            aria-label="Compare Team Spirit against another nation"
            data-testid="team-spirit-compare-select"
            value={compareTeamId}
            onChange={(e) => setCompareTeamId(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0a1024] border border-slate-300 dark:border-white/15 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500 dark:focus:border-sky-400"
          >
            <option value="">Benchmark: Top-36 Avg</option>
            {teams
              .filter((t) => t.id !== team.id)
              .map((t) => (
                <option key={t.id} value={t.id}>
                  Compare: {t.name} ({t.code})
                </option>
              ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        {/* Left Radar Visualization */}
        <div className="lg:col-span-7 rounded-xl bg-slate-50 dark:bg-[#0a1024]/90 border border-slate-200 dark:border-white/10 p-4">
          <div className="h-[290px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <RadarChart cx="50%" cy="50%" outerRadius="74%" data={profile.axes}>
                <PolarGrid stroke="var(--unl-svg-grid)" />
                <PolarAngleAxis
                  dataKey="shortLabel"
                  tick={{ fill: 'var(--unl-svg-muted)', fontSize: 11, fontWeight: 600 }}
                />
                <PolarRadiusAxis
                  angle={90}
                  domain={[0, 100]}
                  tick={{ fill: 'var(--unl-svg-muted)', fontSize: 10 }}
                  axisLine={false}
                />
                <Tooltip content={<SpiritTooltip />} />
                <Legend wrapperStyle={{ fontSize: 11, color: 'var(--unl-svg-muted)' }} />
                <Radar
                  name={`${team.code} Spirit`}
                  dataKey="teamValue"
                  stroke={teamStroke}
                  fill={teamStroke}
                  fillOpacity={0.34}
                  strokeWidth={2.5}
                />
                <Radar
                  name="UEFA Top-36 Avg"
                  dataKey="benchmarkValue"
                  stroke="#94A3B8"
                  fill="#94A3B8"
                  fillOpacity={0.14}
                  strokeWidth={1.75}
                  strokeDasharray="4 4"
                />
                {compareTeam && compareColors && (
                  <Radar
                    name={`${compareTeam.code} Spirit`}
                    dataKey="compareValue"
                    stroke={compareColors.chart || '#F5B800'}
                    fill={compareColors.chart || '#F5B800'}
                    fillOpacity={0.2}
                    strokeWidth={2}
                  />
                )}
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right Breakdown Metrics */}
        <div className="lg:col-span-5 grid grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3.5">
            <div className="text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-amber-500 dark:text-[#F5B800]" />
              <span>Aggregate Morale</span>
            </div>
            <div className="font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-white mt-1">
              {profile.aggregateMorale}
              <span className="text-xs font-normal text-slate-500">/100</span>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              Squad belief &amp; dressing-room lift
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3.5">
            <div className="text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-blue-600 dark:text-sky-300" />
              <span>Tactical Cohesion</span>
            </div>
            <div className="font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-white mt-1">
              {profile.tacticalCohesion}
              <span className="text-xs font-normal text-slate-500">/100</span>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              {team.formation} structure &amp; press sync
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3.5">
            <div className="text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Form Rating</span>
            </div>
            <div className="font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-white mt-1">
              {profile.formRating}
              <span className="text-xs font-normal text-slate-500">/100</span>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              2026–27 MD1–MD6 momentum
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3.5">
            <div className="text-slate-600 dark:text-slate-400">Overall Spirit Index</div>
            <div className="font-mono tabular-nums text-2xl font-bold text-blue-700 dark:text-sky-300 mt-1">
              {profile.overallSpiritIndex}
              <span className="text-xs font-normal text-slate-500">/100</span>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
              Leadership {profile.captaincyStability} · Set Pieces {profile.setPieceDiscipline}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
