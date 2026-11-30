import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Award,
  BarChart3,
  Camera,
  CheckCircle2,
  ChevronRight,
  FileText,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import { LeagueId, NationalTeam } from '../../types/competition';
import { NATIONAL_CAPTAINS, NationalCaptain } from '../../data/nationalCaptains';
import { TEAM_BY_ID } from '../../data/nationalTeams';
import { getNationalTeamColors } from '../../data/nationalTeamColors';
import {
  CaptaincyLeagueStabilityRow,
  computeCaptaincyStabilityByLeague,
} from '../../engine/statsEngine';
import { NationalFlag } from '../shared/NationalFlag';
import { PersonPortrait } from '../shared/PersonPortrait';

interface CaptaincyReportSectionProps {
  leagueFilter: 'ALL' | LeagueId;
  searchQuery: string;
  onSelectNation: (teamId: string) => void;
  onOpenDossier: (captain: NationalCaptain, team?: NationalTeam) => void;
}

type ReportStatusFilter = 'ALL' | 'REGULAR' | 'ALTERNATE' | 'STANDIN_ONLY';
type ViewGrouping = 'by-league' | 'unified';
type SortMode = 'group' | 'country' | 'status';

const LEAGUES_ORDER: LeagueId[] = ['A', 'B', 'C', 'D'];

const LEAGUE_HEADINGS: Record<LeagueId, { title: string; subtitle: string; badgeClass: string }> = {
  A: {
    title: 'League A — Top Tier Nations',
    subtitle: 'Groups A1–A4 · Final Window 15–17 November 2026',
    badgeClass: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/35',
  },
  B: {
    title: 'League B — Challenger Tier',
    subtitle: 'Groups B1–B4 · Final Window 16–17 November 2026',
    badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:text-[#2FC85D] border-emerald-500/35',
  },
  C: {
    title: 'League C — Competitive Tier',
    subtitle: 'Groups C1–C4 · Final Window 15–16 November 2026',
    badgeClass: 'bg-amber-500/15 text-amber-700 dark:text-[#F5B800] border-amber-500/35',
  },
  D: {
    title: 'League D — Emerging Nations',
    subtitle: 'Groups D1–D2 · Final Window 13–16 November 2026',
    badgeClass: 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/35',
  },
};

function getStatusPresentation(status?: NationalCaptain['matchdayCaptainStatus']) {
  if (status === 'Stand-in') {
    return {
      label: 'Stand-in',
      isAlternate: true,
      badgeClass:
        'bg-amber-500/15 text-amber-800 dark:text-[#F5B800] border-amber-500/45',
    };
  }
  if (status === 'Senior captain in XI') {
    return {
      label: 'Senior captain in XI',
      isAlternate: true,
      badgeClass:
        'bg-sky-500/15 text-sky-800 dark:text-sky-300 border-sky-500/45',
    };
  }
  if (status === 'Matchday captain') {
    return {
      label: 'Matchday captain',
      isAlternate: true,
      badgeClass:
        'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/40',
    };
  }
  return {
    label: 'Regular captain',
    isAlternate: false,
    badgeClass:
      'bg-emerald-500/15 text-emerald-700 dark:text-[#2FC85D] border-emerald-500/40',
  };
}

interface StabilityTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: CaptaincyLeagueStabilityRow }>;
}

const StabilityChartTooltip: React.FC<StabilityTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0].payload;
  return (
    <div className="rounded-xl border border-slate-200 dark:border-white/15 bg-white/95 dark:bg-[#0d1530]/95 backdrop-blur-md p-3 shadow-xl text-xs min-w-[215px] space-y-1.5">
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 dark:border-white/10 pb-1">
        <span className="font-bold text-slate-900 dark:text-white">{row.label}</span>
        <span className="font-mono text-[11px] font-bold text-emerald-700 dark:text-[#2FC85D]">
          {row.stabilityPct}% Stable
        </span>
      </div>
      <div className="space-y-1 font-mono tabular-nums text-[11px]">
        <div className="flex items-center justify-between">
          <span className="text-emerald-700 dark:text-[#2FC85D]">Regular Captains</span>
          <span className="font-bold text-slate-900 dark:text-white">
            {row.regularCount}/{row.totalTeams} ({row.stabilityPct}%)
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-amber-700 dark:text-[#F5B800]">Stand-in Captains</span>
          <span className="font-bold text-slate-900 dark:text-white">
            {row.standInCount}/{row.totalTeams} ({row.standInPct}%)
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sky-700 dark:text-sky-300">Matchday / Senior XI</span>
          <span className="font-bold text-slate-900 dark:text-white">
            {row.matchdayOtherCount}/{row.totalTeams} ({row.matchdayOtherPct}%)
          </span>
        </div>
      </div>
    </div>
  );
};

export const CaptaincyReportSection: React.FC<CaptaincyReportSectionProps> = ({
  leagueFilter,
  searchQuery,
  onSelectNation,
  onOpenDossier,
}) => {
  const [statusFilter, setStatusFilter] = useState<ReportStatusFilter>('ALL');
  const [grouping, setGrouping] = useState<ViewGrouping>('by-league');
  const [sortMode, setSortMode] = useState<SortMode>('group');
  const [chartMetric, setChartMetric] = useState<'pct' | 'count'>('count');
  const [galleryScope, setGalleryScope] = useState<'STANDIN_ONLY' | 'ALL_ALTERNATES'>('ALL_ALTERNATES');

  const stabilitySummary = useMemo(
    () => computeCaptaincyStabilityByLeague(NATIONAL_CAPTAINS),
    []
  );

  const allStats = useMemo(() => {
    let regular = 0;
    let standIn = 0;
    let matchdayOrSenior = 0;

    const byLeague: Record<LeagueId, { total: number; regular: number; alternate: number }> = {
      A: { total: 0, regular: 0, alternate: 0 },
      B: { total: 0, regular: 0, alternate: 0 },
      C: { total: 0, regular: 0, alternate: 0 },
      D: { total: 0, regular: 0, alternate: 0 },
    };

    for (const c of NATIONAL_CAPTAINS) {
      const st = c.matchdayCaptainStatus ?? 'Regular captain';
      byLeague[c.league].total += 1;
      if (st === 'Regular captain') {
        regular += 1;
        byLeague[c.league].regular += 1;
      } else {
        byLeague[c.league].alternate += 1;
        if (st === 'Stand-in') standIn += 1;
        else matchdayOrSenior += 1;
      }
    }

    return {
      total: NATIONAL_CAPTAINS.length,
      regular,
      standIn,
      matchdayOrSenior,
      alternateTotal: standIn + matchdayOrSenior,
      byLeague,
    };
  }, []);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = NATIONAL_CAPTAINS.filter((c) =>
      leagueFilter === 'ALL' ? true : c.league === leagueFilter
    )
      .filter((c) => {
        const st = c.matchdayCaptainStatus ?? 'Regular captain';
        if (statusFilter === 'REGULAR') return st === 'Regular captain';
        if (statusFilter === 'ALTERNATE') return st !== 'Regular captain';
        if (statusFilter === 'STANDIN_ONLY') return st === 'Stand-in';
        return true;
      })
      .filter((c) => {
        if (!q) return true;
        return (
          c.country.toLowerCase().includes(q) ||
          c.group.toLowerCase().includes(q) ||
          (c.matchdayCaptain ?? '').toLowerCase().includes(q) ||
          (c.captain ?? '').toLowerCase().includes(q) ||
          (c.matchdayCaptainNote ?? '').toLowerCase().includes(q) ||
          (c.latestMatchLabel ?? '').toLowerCase().includes(q)
        );
      });

    return [...list].sort((a, b) => {
      if (sortMode === 'country') {
        return a.country.localeCompare(b.country);
      }
      if (sortMode === 'status') {
        const rank = (s?: NationalCaptain['matchdayCaptainStatus']) =>
          s === 'Stand-in'
            ? 0
            : s === 'Senior captain in XI'
            ? 1
            : s === 'Matchday captain'
            ? 2
            : 3;
        const diff = rank(a.matchdayCaptainStatus) - rank(b.matchdayCaptainStatus);
        if (diff !== 0) return diff;
        return a.group.localeCompare(b.group) || a.country.localeCompare(b.country);
      }
      return a.group.localeCompare(b.group) || a.country.localeCompare(b.country);
    });
  }, [leagueFilter, searchQuery, statusFilter, sortMode]);

  const groupedByLeague = useMemo(() => {
    return LEAGUES_ORDER.map((lg) => ({
      league: lg,
      rows: filteredRecords.filter((r) => r.league === lg),
    })).filter((g) => g.rows.length > 0);
  }, [filteredRecords]);

  const standInGalleryCaptains = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return NATIONAL_CAPTAINS.filter((c) =>
      leagueFilter === 'ALL' ? true : c.league === leagueFilter
    )
      .filter((c) => {
        const st = c.matchdayCaptainStatus ?? 'Regular captain';
        if (galleryScope === 'STANDIN_ONLY') return st === 'Stand-in';
        return st !== 'Regular captain';
      })
      .filter((c) => {
        if (!q) return true;
        return (
          c.country.toLowerCase().includes(q) ||
          c.group.toLowerCase().includes(q) ||
          (c.matchdayCaptain ?? '').toLowerCase().includes(q) ||
          (c.captain ?? '').toLowerCase().includes(q) ||
          (c.matchdayCaptainNote ?? '').toLowerCase().includes(q)
        );
      });
  }, [leagueFilter, searchQuery, galleryScope]);

  const renderTable = (rows: NationalCaptain[]) => (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr className="border-b border-slate-200 dark:border-white/12 text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <th className="py-2.5 px-3">Team</th>
            <th className="py-2.5 px-2.5">Group</th>
            <th className="py-2.5 px-3">Latest Match (MD5–6)</th>
            <th className="py-2.5 px-3">Matchday Captain</th>
            <th className="py-2.5 px-3">Regular Squad Captain</th>
            <th className="py-2.5 px-3">Captaincy Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200/70 dark:divide-white/8">
          {rows.map((cap) => {
            const team = TEAM_BY_ID.get(cap.countryId);
            const teamCode = team?.code ?? cap.countryId.toUpperCase();
            const colors = getNationalTeamColors(cap.countryId);
            const mdName = cap.matchdayCaptain ?? cap.captain ?? 'Pending';
            const statusMeta = getStatusPresentation(cap.matchdayCaptainStatus);
            const differsFromRegular =
              Boolean(cap.captain) &&
              mdName.toLowerCase() !== (cap.captain ?? '').toLowerCase();

            return (
              <tr
                key={cap.countryId}
                data-testid={`captaincy-row-${cap.countryId}`}
                className="hover:bg-slate-50/90 dark:hover:bg-white/[0.03] transition-colors"
              >
                {/* Team */}
                <td className="py-2.5 px-3 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => onSelectNation(cap.countryId)}
                    className="inline-flex items-center gap-2.5 text-left group cursor-pointer"
                    title={`Open ${cap.country} in Nations Hub`}
                  >
                    <span
                      className="w-1 h-6 rounded-full shrink-0"
                      style={{ background: colors.gradient }}
                    />
                    <NationalFlag code={teamCode} shape="diamond" size="sm" />
                    <span className="font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-sky-300 transition-colors">
                      {cap.country}
                    </span>
                  </button>
                </td>

                {/* Group */}
                <td className="py-2.5 px-2.5 whitespace-nowrap">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md font-mono font-bold text-[11px] bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-slate-800 dark:text-slate-200">
                    {cap.group}
                  </span>
                </td>

                {/* Latest Match */}
                <td className="py-2.5 px-3 whitespace-nowrap font-mono tabular-nums text-[11px] text-slate-700 dark:text-slate-300">
                  {cap.latestMatchLabel ?? `MD6 · Group ${cap.group}`}
                </td>

                {/* Matchday Captain */}
                <td className="py-2.5 px-3 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => onOpenDossier(cap, team)}
                    className="inline-flex items-center gap-2.5 text-left group cursor-pointer"
                    title={`Inspect ${cap.country} captain dossier`}
                  >
                    <PersonPortrait
                      name={mdName}
                      teamId={cap.countryId}
                      isCaptain
                      size="sm"
                    />
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-slate-900 dark:text-white group-hover:underline">
                        {mdName}
                      </span>
                      <span className="px-1.5 py-0.2 rounded text-[9px] font-mono font-extrabold bg-[#F5B800] text-[#091026]">
                        C
                      </span>
                    </div>
                  </button>
                </td>

                {/* Regular Squad Captain */}
                <td className="py-2.5 px-3 whitespace-nowrap text-[11px]">
                  {differsFromRegular ? (
                    <span className="text-slate-600 dark:text-slate-300">
                      <span className="font-medium">{cap.captain}</span>
                      <span className="ml-1.5 text-[10px] font-mono text-amber-700 dark:text-amber-300/90">
                        (replaced)
                      </span>
                    </span>
                  ) : (
                    <span className="text-slate-500 dark:text-slate-400">
                      {cap.captain ?? '—'}
                    </span>
                  )}
                </td>

                {/* Captaincy Status */}
                <td className="py-2.5 px-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-semibold whitespace-nowrap ${statusMeta.badgeClass}`}
                    >
                      {statusMeta.isAlternate ? (
                        <ShieldAlert className="w-3 h-3" />
                      ) : (
                        <CheckCircle2 className="w-3 h-3" />
                      )}
                      <span>{statusMeta.label}</span>
                    </span>
                    {cap.matchdayCaptainNote && (
                      <span className="text-[11px] italic text-slate-600 dark:text-slate-400">
                        ({cap.matchdayCaptainNote})
                      </span>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );

  return (
    <section
      data-testid="captaincy-report-section"
      className="space-y-5"
      aria-label="November 2026 International Window Captaincy Report across all 54 teams"
    >
      {/* Header & KPI Strip */}
      <div className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-amber-700 dark:text-[#F5B800]">
              <FileText className="w-4 h-4" />
              <span>UEFA Nations League 2026–27 · Final Window (Matchdays 5–6, Nov 2026)</span>
            </div>
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
              54-Nation Matchday Captaincy Report
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Tracks armband holders across all 54 participating teams during the closing November 2026 league-phase fixtures, highlighting stand-in captains when regular skippers were injured, rested, or absent.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs self-start">
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12">
              <button
                type="button"
                onClick={() => setGrouping('by-league')}
                className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                  grouping === 'by-league'
                    ? 'unl-active-tab text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                By League (A–D)
              </button>
              <button
                type="button"
                onClick={() => setGrouping('unified')}
                className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                  grouping === 'unified'
                    ? 'unl-active-tab text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                All 54 Table
              </button>
            </div>

            <select
              aria-label="Sort captaincy report"
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/15 text-xs font-medium text-slate-800 dark:text-white"
            >
              <option value="group">Sort: Group Order</option>
              <option value="status">Sort: Stand-ins First</option>
              <option value="country">Sort: Nation A–Z</option>
            </select>
          </div>
        </div>

        {/* 4 Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3.5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              <span>Nations Reported</span>
              <Users className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
            </div>
            <div className="font-mono text-2xl font-extrabold text-slate-900 dark:text-white mt-1 tabular-nums">
              {allStats.total} <span className="text-xs font-normal text-slate-500">/ 54</span>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              100% UEFA MD5–6 window coverage
            </div>
          </div>

          <div className="rounded-xl bg-emerald-500/8 dark:bg-emerald-500/10 border border-emerald-500/30 p-3.5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-emerald-700 dark:text-[#2FC85D]">
              <span>Regular Captains</span>
              <UserCheck className="w-3.5 h-3.5" />
            </div>
            <div className="font-mono text-2xl font-extrabold text-emerald-700 dark:text-[#2FC85D] mt-1 tabular-nums">
              {allStats.regular}{' '}
              <span className="text-xs font-semibold">
                ({Math.round((allStats.regular / Math.max(1, allStats.total)) * 100)}%)
              </span>
            </div>
            <div className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
              Permanent skipper wore armband
            </div>
          </div>

          <div className="rounded-xl bg-amber-500/10 border border-amber-500/35 p-3.5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-amber-800 dark:text-[#F5B800]">
              <span>Stand-in / Matchday</span>
              <ShieldAlert className="w-3.5 h-3.5" />
            </div>
            <div className="font-mono text-2xl font-extrabold text-amber-700 dark:text-[#F5B800] mt-1 tabular-nums">
              {allStats.alternateTotal}{' '}
              <span className="text-xs font-semibold">
                ({allStats.standIn} stand-in · {allStats.matchdayOrSenior} matchday)
              </span>
            </div>
            <div className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
              Deputy led XI due to absence/bench
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3.5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              <span>League Stand-in Split</span>
              <Award className="w-3.5 h-3.5 text-amber-500" />
            </div>
            <div className="grid grid-cols-4 gap-1 mt-1.5 font-mono text-[11px] tabular-nums">
              {LEAGUES_ORDER.map((lg) => (
                <div
                  key={lg}
                  className="rounded-lg bg-white dark:bg-[#111936] border border-slate-200 dark:border-white/10 px-1.5 py-1 text-center"
                  title={`League ${lg}: ${allStats.byLeague[lg].regular} Regular, ${allStats.byLeague[lg].alternate} Stand-in/Matchday`}
                >
                  <div className="text-[9px] text-slate-500 dark:text-slate-400">Lg {lg}</div>
                  <div className="font-bold text-slate-900 dark:text-white">
                    {allStats.byLeague[lg].alternate}
                    <span className="text-slate-400 font-normal">/{allStats.byLeague[lg].total}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Status Filter Chips */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-white/10">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'ALL', label: `All Teams (${allStats.total})` },
                { id: 'REGULAR', label: `Regular Captains (${allStats.regular})` },
                { id: 'ALTERNATE', label: `Stand-in & Matchday (${allStats.alternateTotal})` },
                { id: 'STANDIN_ONLY', label: `Stand-in Only (${allStats.standIn})` },
              ] as const
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                data-testid={`captaincy-filter-${btn.id}`}
                onClick={() => setStatusFilter(btn.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                  statusFilter === btn.id
                    ? 'bg-[#F5B800] text-[#091026] font-bold shadow-sm'
                    : 'bg-slate-100 dark:bg-[#0a1024] border border-slate-300 dark:border-white/12 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
            Showing <strong className="text-slate-900 dark:text-white">{filteredRecords.length}</strong> of {allStats.total} nations
          </span>
        </div>
      </div>

      {/* Summary Visualization: Stand-in Captain Frequency & Team Stability per League */}
      <div
        data-testid="captaincy-stability-visualization"
        className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-5 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-blue-700 dark:text-sky-300">
              <BarChart3 className="w-4 h-4" />
              <span>Leadership Stability &amp; Stand-In Frequency by League</span>
            </div>
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white mt-0.5">
              November 2026 Armband Continuity Across Leagues A–D
            </h3>
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-xs self-start">
            <button
              type="button"
              data-testid="stability-metric-count"
              onClick={() => setChartMetric('count')}
              className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                chartMetric === 'count'
                  ? 'unl-active-tab text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Team Count
            </button>
            <button
              type="button"
              data-testid="stability-metric-pct"
              onClick={() => setChartMetric('pct')}
              className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                chartMetric === 'pct'
                  ? 'unl-active-tab text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Stability %
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Recharts Stacked Bar Chart */}
          <div
            data-testid="captaincy-stability-chart"
            className="lg:col-span-7 rounded-2xl bg-slate-50/90 dark:bg-[#0a1024]/85 border border-slate-200 dark:border-white/10 p-4 flex flex-col justify-between"
          >
            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={stabilitySummary.leagues}
                  margin={{ top: 12, right: 16, left: -8, bottom: 4 }}
                  barCategoryGap="24%"
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(148, 163, 184, 0.22)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: '#94A3B8', fontSize: 12, fontWeight: 600 }}
                    axisLine={{ stroke: 'rgba(148, 163, 184, 0.28)' }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    domain={chartMetric === 'pct' ? [0, 100] : [0, 16]}
                    tickFormatter={(v) => (chartMetric === 'pct' ? `${v}%` : `${v}`)}
                    tick={{ fill: '#94A3B8', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    content={<StabilityChartTooltip />}
                    cursor={{ fill: 'rgba(56, 189, 248, 0.08)' }}
                  />
                  <Legend
                    wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }}
                  />
                  <Bar
                    dataKey={chartMetric === 'pct' ? 'stabilityPct' : 'regularCount'}
                    name={chartMetric === 'pct' ? 'Regular Captain (%)' : 'Regular Captain'}
                    stackId="armband"
                    fill="#2FC85D"
                    radius={[0, 0, 4, 4]}
                  />
                  <Bar
                    dataKey={chartMetric === 'pct' ? 'standInPct' : 'standInCount'}
                    name={chartMetric === 'pct' ? 'Stand-in (%)' : 'Stand-in Captain'}
                    stackId="armband"
                    fill="#F5B800"
                  />
                  <Bar
                    dataKey={chartMetric === 'pct' ? 'matchdayOtherPct' : 'matchdayOtherCount'}
                    name={chartMetric === 'pct' ? 'Matchday / Senior XI (%)' : 'Matchday / Senior XI'}
                    stackId="armband"
                    fill="#38BDF8"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* League Stability Scoreboard & Insights */}
          <div className="lg:col-span-5 space-y-3 flex flex-col justify-between">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3">
                <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-emerald-700 dark:text-[#2FC85D] font-bold">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Highest Stability</span>
                </div>
                <div className="text-base font-bold text-slate-900 dark:text-white mt-1">
                  {stabilitySummary.mostStableLeague.label} ({stabilitySummary.mostStableLeague.stabilityPct}%)
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 tabular-nums">
                  {stabilitySummary.mostStableLeague.regularCount} of {stabilitySummary.mostStableLeague.totalTeams} regular skippers
                </div>
              </div>

              <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3">
                <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-amber-800 dark:text-[#F5B800] font-bold">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>Most Rotated</span>
                </div>
                <div className="text-base font-bold text-slate-900 dark:text-white mt-1">
                  {stabilitySummary.highestRotationLeague.label} ({stabilitySummary.highestRotationLeague.alternatePct}%)
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 tabular-nums">
                  {stabilitySummary.highestRotationLeague.standInCount} stand-in · {stabilitySummary.highestRotationLeague.matchdayOtherCount} matchday
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-slate-50/90 dark:bg-[#0a1024]/85 border border-slate-200 dark:border-white/10 p-3.5 space-y-2.5 flex-1">
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                <span>Per-League Continuity Index</span>
                <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  Overall: {stabilitySummary.overallStabilityPct}%
                </span>
              </div>

              {stabilitySummary.leagues.map((row) => {
                const isSelected = leagueFilter === row.league;
                return (
                  <div
                    key={row.league}
                    className={`rounded-xl border px-3 py-2 space-y-1.5 transition-colors ${
                      isSelected
                        ? 'border-sky-400 bg-sky-500/10'
                        : 'border-slate-200/80 dark:border-white/8 bg-white/70 dark:bg-[#101835]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {row.label}
                      </span>
                      <div className="flex items-center gap-2 font-mono text-[11px] tabular-nums">
                        <span className="text-emerald-700 dark:text-[#2FC85D] font-bold">
                          {row.regularCount} Reg
                        </span>
                        <span className="text-amber-700 dark:text-[#F5B800] font-bold">
                          {row.standInCount} Stand-in
                        </span>
                        {row.matchdayOtherCount > 0 && (
                          <span className="text-sky-700 dark:text-sky-300 font-semibold">
                            +{row.matchdayOtherCount} MD
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-[#060b19] overflow-hidden flex">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${row.stabilityPct}%` }}
                        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                        className="h-full bg-[#2FC85D]"
                        title={`${row.label} Regular: ${row.stabilityPct}%`}
                      />
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${row.standInPct}%` }}
                        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                        className="h-full bg-[#F5B800]"
                        title={`${row.label} Stand-in: ${row.standInPct}%`}
                      />
                      {row.matchdayOtherPct > 0 && (
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${row.matchdayOtherPct}%` }}
                          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                          className="h-full bg-[#38BDF8]"
                          title={`${row.label} Matchday / Senior XI: ${row.matchdayOtherPct}%`}
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Stand-In & Matchday Captains Portrait Gallery */}
      <div
        data-testid="standin-captains-gallery"
        className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-5 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-amber-700 dark:text-[#F5B800]">
              <Camera className="w-4 h-4" />
              <span>November 2026 Armband Deputies · Portrait Spotlight</span>
            </div>
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white mt-0.5">
              Stand-In &amp; Matchday Captain Portraits ({standInGalleryCaptains.length})
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Official portraits of players who stepped in to wear the captain&apos;s armband across Leagues A–D during Matchdays 5–6.
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-xs self-start">
            <button
              type="button"
              data-testid="gallery-scope-all"
              onClick={() => setGalleryScope('ALL_ALTERNATES')}
              className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                galleryScope === 'ALL_ALTERNATES'
                  ? 'unl-active-tab text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              All Deputies ({allStats.alternateTotal})
            </button>
            <button
              type="button"
              data-testid="gallery-scope-standin"
              onClick={() => setGalleryScope('STANDIN_ONLY')}
              className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                galleryScope === 'STANDIN_ONLY'
                  ? 'unl-active-tab text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Stand-in Only ({allStats.standIn})
            </button>
          </div>
        </div>

        {standInGalleryCaptains.length === 0 ? (
          <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-6 text-center text-xs text-slate-600 dark:text-slate-400">
            No stand-in or matchday captains match the active league or search filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
            {standInGalleryCaptains.map((cap) => {
              const team = TEAM_BY_ID.get(cap.countryId);
              const teamCode = team?.code ?? cap.countryId.toUpperCase();
              const colors = getNationalTeamColors(cap.countryId);
              const mdName = cap.matchdayCaptain ?? cap.captain ?? 'Stand-in';
              const statusMeta = getStatusPresentation(cap.matchdayCaptainStatus);

              return (
                <button
                  key={cap.countryId}
                  type="button"
                  data-testid={`standin-portrait-card-${cap.countryId}`}
                  onClick={() => onOpenDossier(cap, team)}
                  style={{ borderColor: `${colors.accent}55` }}
                  className="group text-left rounded-2xl border bg-white/95 dark:bg-[#0a1024]/95 overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg cursor-pointer flex flex-col justify-between"
                >
                  <div className="h-1.5 w-full" style={{ background: colors.gradient }} />
                  <div className="p-3.5 space-y-2.5 flex-1 flex flex-col justify-between">
                    <div className="flex items-start gap-3">
                      <PersonPortrait
                        name={mdName}
                        teamId={cap.countryId}
                        isCaptain
                        size="lg"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          <NationalFlag code={teamCode} shape="rect" size="xs" />
                          <span className="truncate font-semibold text-slate-700 dark:text-slate-200">
                            {cap.country}
                          </span>
                          <span>·</span>
                          <span>{cap.group}</span>
                        </div>
                        <div className="text-sm font-bold text-slate-900 dark:text-white leading-snug truncate group-hover:text-blue-600 dark:group-hover:text-sky-300 transition-colors">
                          {mdName}
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-semibold ${statusMeta.badgeClass}`}
                        >
                          <ShieldAlert className="w-2.5 h-2.5" />
                          <span>{statusMeta.label}</span>
                        </span>
                      </div>
                    </div>

                    <div className="rounded-xl bg-slate-50 dark:bg-[#060b19] border border-slate-200/80 dark:border-white/8 px-2.5 py-2 space-y-1 text-[11px]">
                      <div className="flex items-center justify-between gap-2 text-slate-600 dark:text-slate-300">
                        <span className="truncate">
                          For:{' '}
                          <strong className="text-slate-900 dark:text-white">
                            {cap.captain ?? 'Regular Captain'}
                          </strong>
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                      </div>
                      <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-slate-500 dark:text-slate-400">
                        <span className="truncate">
                          {cap.matchdayCaptainNote ?? 'Armband rotated for MD5–6'}
                        </span>
                        {cap.latestMatchLabel && (
                          <span className="shrink-0 font-semibold text-slate-700 dark:text-slate-300">
                            {cap.latestMatchLabel.split('(')[0].trim()}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Tables */}
      {filteredRecords.length === 0 ? (
        <div className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-10 text-center text-sm text-slate-600 dark:text-slate-400">
          No nations match the selected league, captaincy status, or search filter.
        </div>
      ) : grouping === 'by-league' ? (
        <div className="space-y-5">
          {groupedByLeague.map((group) => {
            const meta = LEAGUE_HEADINGS[group.league];
            const regCount = group.rows.filter(
              (r) => (r.matchdayCaptainStatus ?? 'Regular captain') === 'Regular captain'
            ).length;
            const altCount = group.rows.length - regCount;

            return (
              <div
                key={group.league}
                data-testid={`captaincy-league-${group.league}`}
                className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 overflow-hidden"
              >
                <div className="px-4 py-3 border-b border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#0a1024]/70 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`px-2.5 py-0.5 rounded-md border text-xs font-bold ${meta.badgeClass}`}
                    >
                      League {group.league}
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        {meta.title}
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {meta.subtitle}
                      </p>
                    </div>
                  </div>
                  <div className="font-mono text-[11px] tabular-nums flex items-center gap-2">
                    <span className="text-emerald-700 dark:text-[#2FC85D] font-semibold">
                      {regCount} Regular
                    </span>
                    <span className="text-slate-400">·</span>
                    <span className="text-amber-700 dark:text-[#F5B800] font-semibold">
                      {altCount} Stand-in / Matchday
                    </span>
                  </div>
                </div>
                {renderTable(group.rows)}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 overflow-hidden">
          {renderTable(filteredRecords)}
        </div>
      )}
    </section>
  );
};
