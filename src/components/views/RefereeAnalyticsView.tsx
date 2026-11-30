import React, { useMemo, useState } from 'react';
import * as d3 from 'd3';
import { motion } from 'motion/react';
import {
  AlertOctagon,
  Award,
  BarChart3,
  Calendar,
  ExternalLink,
  Filter,
  Scale,
  Search,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import { FixtureMatch, LeagueId } from '../../types/competition';
import { TEAM_BY_ID } from '../../data/nationalTeams';
import { STADIUM_BY_ID } from '../../data/stadiums';
import { getFixtureVenueInfo } from '../../data/matchVenues';
import {
  buildRefereeAnalytics,
  canonicalizeRefereeName,
  RefereeCardSummary,
} from '../../data/tournamentAnalyticsData';
import { NationalFlag } from '../shared/NationalFlag';
import { LEAGUE_BRAND_META } from '../shared/NationsBrand';
import { UefaRefereeBroadcastPlate } from '../shared/UefaBroadcastSuite';
import {
  computeCohortBaseline,
  computeRefereeBiasProfile,
  RefereeBiasProfile,
} from '../../engine/refereeBiasEngine';
import { RefereeBiasIndicator } from '../referees/RefereeBiasIndicator';

interface RefereeAnalyticsViewProps {
  fixtures: FixtureMatch[];
  onSelectNation: (teamId: string) => void;
  onOpenMatchInCentre?: (fixtureId: string, refereeName?: string) => void;
  embedded?: boolean;
}

type RefereeSortKey = 'totalCards' | 'avgCards' | 'redCards' | 'matches' | 'biasSkew';
type SliceLimit = 15 | 25 | 'all';

export const RefereeAnalyticsView: React.FC<RefereeAnalyticsViewProps> = ({
  fixtures,
  onSelectNation,
  onOpenMatchInCentre,
  embedded = false,
}) => {
  const [leagueFilter, setLeagueFilter] = useState<'ALL' | LeagueId>('ALL');
  const [sortBy, setSortBy] = useState<RefereeSortKey>('totalCards');
  const [sliceLimit, setSliceLimit] = useState<SliceLimit>(15);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRefereeName, setSelectedRefereeName] = useState<string>('');
  const [hoveredRefereeName, setHoveredRefereeName] = useState<string | null>(null);
  const [filterMatchesByReferee, setFilterMatchesByReferee] = useState<boolean>(true);
  const [matchSortMode, setMatchSortMode] = useState<'cards' | 'chronological'>('cards');

  // Aggregate per-official card & match data across finished fixtures
  const rawReferees = useMemo(
    () => buildRefereeAnalytics(fixtures, leagueFilter),
    [fixtures, leagueFilter]
  );

  const biasProfileMap = useMemo(() => {
    const baseline = computeCohortBaseline(rawReferees);
    const map = new Map<string, RefereeBiasProfile>();
    for (const ref of rawReferees) {
      map.set(ref.canonicalName, computeRefereeBiasProfile(ref, baseline, fixtures));
    }
    return map;
  }, [rawReferees, fixtures]);

  const sortedReferees = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = rawReferees.filter((r) => {
      if (!q) return true;
      return (
        r.canonicalName.toLowerCase().includes(q) ||
        r.country.toLowerCase().includes(q) ||
        r.code.toLowerCase().includes(q)
      );
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'biasSkew') {
        const aSkew = biasProfileMap.get(a.canonicalName)?.skewIndex ?? 0;
        const bSkew = biasProfileMap.get(b.canonicalName)?.skewIndex ?? 0;
        return bSkew - aSkew || b.totalCards - a.totalCards || b.matches - a.matches;
      }
      if (sortBy === 'avgCards') {
        return (
          b.avgCardsPerMatch - a.avgCardsPerMatch ||
          b.totalCards - a.totalCards ||
          b.matches - a.matches
        );
      }
      if (sortBy === 'redCards') {
        return (
          b.redCards - a.redCards ||
          b.totalCards - a.totalCards ||
          b.avgCardsPerMatch - a.avgCardsPerMatch
        );
      }
      if (sortBy === 'matches') {
        return b.matches - a.matches || b.totalCards - a.totalCards;
      }
      return (
        b.totalCards - a.totalCards ||
        b.redCards - a.redCards ||
        b.avgCardsPerMatch - a.avgCardsPerMatch
      );
    });
  }, [rawReferees, searchQuery, sortBy, biasProfileMap]);

  // Rank map by total cards across the current cohort so Top 3 strictest stand out regardless of sort
  const cardRankMap = useMemo(() => {
    const byTotal = [...rawReferees].sort(
      (a, b) => b.totalCards - a.totalCards || b.redCards - a.redCards
    );
    const map = new Map<string, number>();
    byTotal.forEach((r, idx) => map.set(r.canonicalName, idx + 1));
    return map;
  }, [rawReferees]);

  const activeSelectedReferee: RefereeCardSummary | undefined = useMemo(() => {
    if (selectedRefereeName) {
      const exact = rawReferees.find((r) => r.canonicalName === selectedRefereeName);
      if (exact) return exact;
    }
    return sortedReferees[0] ?? rawReferees[0];
  }, [selectedRefereeName, rawReferees, sortedReferees]);

  const spotlightReferee: RefereeCardSummary | undefined = useMemo(() => {
    if (hoveredRefereeName) {
      const hov = rawReferees.find((r) => r.canonicalName === hoveredRefereeName);
      if (hov) return hov;
    }
    return activeSelectedReferee;
  }, [hoveredRefereeName, rawReferees, activeSelectedReferee]);

  const spotlightBiasProfile: RefereeBiasProfile | undefined = useMemo(() => {
    if (!spotlightReferee) return undefined;
    return biasProfileMap.get(spotlightReferee.canonicalName);
  }, [spotlightReferee, biasProfileMap]);

  const visibleChartRows = useMemo(
    () => (sliceLimit === 'all' ? sortedReferees : sortedReferees.slice(0, sliceLimit)),
    [sortedReferees, sliceLimit]
  );

  // KPI metrics
  const kpi = useMemo(() => {
    if (rawReferees.length === 0) return null;
    const byTotal = [...rawReferees].sort(
      (a, b) => b.totalCards - a.totalCards || b.redCards - a.redCards
    );
    const multiMatch = rawReferees.filter((r) => r.matches >= 2);
    const ratePool = multiMatch.length > 0 ? multiMatch : rawReferees;
    const byRate = [...ratePool].sort(
      (a, b) => b.avgCardsPerMatch - a.avgCardsPerMatch || b.totalCards - a.totalCards
    );
    const byReds = [...rawReferees].sort(
      (a, b) => b.redCards - a.redCards || b.totalCards - a.totalCards
    );

    const totalMatches = rawReferees.reduce((s, r) => s + r.matches, 0);
    const totalYellows = rawReferees.reduce((s, r) => s + r.yellowCards, 0);
    const totalReds = rawReferees.reduce((s, r) => s + r.redCards, 0);
    const totalCards = totalYellows + totalReds;
    const avgCardsCohort =
      rawReferees.length > 0 ? Number((totalCards / rawReferees.length).toFixed(1)) : 0;
    const avgCardsPerMatch =
      totalMatches > 0 ? Number((totalCards / totalMatches).toFixed(2)) : 0;

    return {
      mostCards: byTotal[0],
      highestRate: byRate[0],
      mostReds: byReds[0],
      officialCount: rawReferees.length,
      totalMatches,
      totalYellows,
      totalReds,
      totalCards,
      avgCardsCohort,
      avgCardsPerMatch,
    };
  }, [rawReferees]);

  // Chart 1: D3 Stacked Horizontal Bar Chart dimensions
  const barChartLayout = useMemo(() => {
    const rowH = 34;
    const padTop = 26;
    const padBottom = 26;
    const padLeft = 200;
    const padRight = 72;
    const width = 760;
    const innerH = Math.max(180, visibleChartRows.length * rowH);
    const height = padTop + innerH + padBottom;
    const maxVal = Math.max(
      6,
      d3.max(visibleChartRows, (d) => d.totalCards) ?? 10
    );
    const xScale = d3.scaleLinear().domain([0, maxVal]).range([padLeft, width - padRight]).nice();
    return { rowH, padTop, padBottom, padLeft, padRight, width, height, xScale };
  }, [visibleChartRows]);

  // Chart 2: D3 Matches Officiated vs Total Cards Scatter Plot
  const scatterLayout = useMemo(() => {
    const width = 560;
    const height = 340;
    const margin = { top: 24, right: 24, bottom: 44, left: 48 };
    const maxMatches = Math.max(3, (d3.max(rawReferees, (d) => d.matches) ?? 3) + 0.5);
    const maxCards = Math.max(8, (d3.max(rawReferees, (d) => d.totalCards) ?? 10) + 2);
    const xScale = d3
      .scaleLinear()
      .domain([0.5, maxMatches])
      .range([margin.left, width - margin.right]);
    const yScale = d3
      .scaleLinear()
      .domain([0, maxCards])
      .range([height - margin.bottom, margin.top])
      .nice();

    return { width, height, margin, xScale, yScale, maxMatches };
  }, [rawReferees]);

  // Matches filtered by toggle + active referee
  const filteredMatches = useMemo(() => {
    const base = fixtures.filter((fx) => {
      if (fx.status !== 'finished') return false;
      if (leagueFilter !== 'ALL' && fx.league !== leagueFilter) return false;
      if (filterMatchesByReferee && activeSelectedReferee) {
        const canon = canonicalizeRefereeName(fx.referee);
        return canon.name.toLowerCase() === activeSelectedReferee.canonicalName.toLowerCase();
      }
      return true;
    });

    return [...base].sort((a, b) => {
      if (matchSortMode === 'chronological') {
        return a.matchday - b.matchday || a.date.localeCompare(b.date);
      }
      const aCards =
        (a.stats?.homeYellowCards ?? 0) +
        (a.stats?.awayYellowCards ?? 0) +
        (a.stats?.homeRedCards ?? 0) +
        (a.stats?.awayRedCards ?? 0);
      const bCards =
        (b.stats?.homeYellowCards ?? 0) +
        (b.stats?.awayYellowCards ?? 0) +
        (b.stats?.homeRedCards ?? 0) +
        (b.stats?.awayRedCards ?? 0);
      return bCards - aCards || b.matchday - a.matchday;
    });
  }, [fixtures, leagueFilter, filterMatchesByReferee, activeSelectedReferee, matchSortMode]);

  const handleSelectReferee = (refName: string, enableFilter = true) => {
    setSelectedRefereeName(refName);
    if (enableFilter) {
      setFilterMatchesByReferee(true);
    }
  };

  return (
    <div data-testid="referee-analytics-view" className="space-y-6">
      {/* Header */}
      {!embedded && (
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-widest text-amber-600 dark:text-[#F5B800]">
              <Scale className="w-4 h-4" />
              <span>UEFA Nations League 2026–27 · Officiating &amp; Discipline</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
              Referee Analytics &amp; Card Distribution
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
              Compare yellow and red card distribution per match official, spotlight referees issuing the highest card volume, and toggle match filtering by referee.
            </p>
          </div>

          <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
            Official referee appointments · Match card counts via deterministic telemetry
          </div>
        </div>
      )}

      {/* KPI Highlight Strip */}
      {kpi && (
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <button
            type="button"
            onClick={() => handleSelectReferee(kpi.mostCards.canonicalName)}
            className="text-left rounded-2xl border border-amber-500/45 bg-gradient-to-br from-amber-50/90 via-white to-amber-50/40 dark:from-[#261f10] dark:via-[#121936] dark:to-[#0d142c] p-4 space-y-2 hover:border-amber-400 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs text-amber-700 dark:text-[#F5B800] font-semibold">
              <span>Most Total Cards Awarded</span>
              <Award className="w-4 h-4" />
            </div>
            <div className="flex items-center gap-2.5">
              <NationalFlag code={kpi.mostCards.code} shape="diamond" size="sm" />
              <span className="font-bold text-base text-slate-900 dark:text-white truncate">
                {kpi.mostCards.canonicalName}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs font-mono tabular-nums text-slate-700 dark:text-slate-300">
              <span className="font-bold text-slate-900 dark:text-white">
                {kpi.mostCards.totalCards} cards ({kpi.mostCards.yellowCards}Y / {kpi.mostCards.redCards}R)
              </span>
              <span>{kpi.mostCards.matches} matches</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleSelectReferee(kpi.highestRate.canonicalName)}
            className="text-left rounded-2xl border border-blue-500/35 bg-white dark:bg-[#121936] p-4 space-y-2 hover:border-blue-400 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs text-blue-700 dark:text-sky-300 font-semibold">
              <span>Highest Cards / Match</span>
              <TrendingUp className="w-4 h-4" />
            </div>
            <div className="flex items-center gap-2.5">
              <NationalFlag code={kpi.highestRate.code} shape="diamond" size="sm" />
              <span className="font-bold text-base text-slate-900 dark:text-white truncate">
                {kpi.highestRate.canonicalName}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs font-mono tabular-nums text-slate-700 dark:text-slate-300">
              <span className="font-bold text-slate-900 dark:text-white">
                {kpi.highestRate.avgCardsPerMatch} cards/match
              </span>
              <span>{kpi.highestRate.matches} matches</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleSelectReferee(kpi.mostReds.canonicalName)}
            className="text-left rounded-2xl border border-rose-500/40 bg-gradient-to-br from-rose-50/90 via-white to-rose-50/40 dark:from-[#26111c] dark:via-[#121936] dark:to-[#0d142c] p-4 space-y-2 hover:border-rose-400 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs text-rose-700 dark:text-[#F04444] font-semibold">
              <span>Red Card Leader</span>
              <AlertOctagon className="w-4 h-4" />
            </div>
            <div className="flex items-center gap-2.5">
              <NationalFlag code={kpi.mostReds.code} shape="diamond" size="sm" />
              <span className="font-bold text-base text-slate-900 dark:text-white truncate">
                {kpi.mostReds.canonicalName}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs font-mono tabular-nums text-slate-700 dark:text-slate-300">
              <span className="font-bold text-rose-700 dark:text-rose-300">
                {kpi.mostReds.redCards} red · {kpi.mostReds.yellowCards} yellow
              </span>
              <span>{kpi.mostReds.matches} matches</span>
            </div>
          </button>

          <div className="rounded-2xl border border-slate-200 dark:border-white/12 bg-white dark:bg-[#121936] p-4 space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 font-semibold">
              <span>Cohort Card Volume</span>
              <ShieldAlert className="w-4 h-4 text-slate-500 dark:text-slate-400" />
            </div>
            <div className="font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-white">
              {kpi.totalCards} Total Cards
            </div>
            <div className="flex items-center justify-between text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400">
              <span>{kpi.officialCount} active referees</span>
              <span>{kpi.avgCardsPerMatch} avg/match</span>
            </div>
          </div>
        </section>
      )}

      {/* Filter & Sort Toolbar */}
      <section className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10">
            {(['ALL', 'A', 'B', 'C', 'D'] as const).map((lg) => (
              <button
                key={lg}
                type="button"
                onClick={() => setLeagueFilter(lg)}
                style={
                  leagueFilter === lg && lg !== 'ALL'
                    ? { backgroundColor: LEAGUE_BRAND_META[lg].color }
                    : undefined
                }
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  leagueFilter === lg
                    ? 'bg-[#2B8CE5] text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {lg === 'ALL' ? 'All Leagues' : `League ${lg}`}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10">
            {(
              [
                { id: 'totalCards', label: 'Most Total Cards' },
                { id: 'avgCards', label: 'Cards / Match' },
                { id: 'redCards', label: 'Most Red Cards' },
                { id: 'biasSkew', label: 'Highest Card Skew' },
                { id: 'matches', label: 'Most Matches' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSortBy(opt.id)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  sortBy === opt.id
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10">
            {([15, 25, 'all'] as const).map((lim) => (
              <button
                key={String(lim)}
                type="button"
                onClick={() => setSliceLimit(lim)}
                className={`px-2.5 py-1 rounded-lg text-xs font-mono font-semibold cursor-pointer ${
                  sliceLimit === lim
                    ? 'bg-[#2B8CE5] text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {lim === 'all' ? `All (${sortedReferees.length})` : `Top ${lim}`}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-56">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search referee or country..."
              aria-label="Search referee or association"
              className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-300 dark:border-white/15 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>
      </section>

      {/* Main Analytics Grid: Stacked Card Bar Chart + Scatter & Official Spotlight */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Stacked Card Distribution Bar Chart */}
        <div className="xl:col-span-7 unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-[#F5B800]" />
                <span>Card Distribution per Official</span>
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Top 3 highest-carding officials highlighted in amber/crimson. Click any bar to inspect and filter their matches.
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-mono text-slate-600 dark:text-slate-300 shrink-0">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-3.5 rounded-[2px] bg-[#F5B800] inline-block" /> Yellow
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-3.5 rounded-[2px] bg-[#E52B2B] inline-block" /> Red
              </span>
            </div>
          </div>

          {visibleChartRows.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
              No officials match your filter criteria.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <svg
                viewBox={`0 0 ${barChartLayout.width} ${barChartLayout.height}`}
                className="w-full min-w-[600px] h-auto select-none"
                role="img"
                aria-label="Stacked bar chart of yellow and red cards awarded per referee"
              >
                {/* Vertical Gridlines & Tick Labels */}
                {barChartLayout.xScale.ticks(6).map((tick) => {
                  const x = barChartLayout.xScale(tick);
                  return (
                    <g key={tick}>
                      <line
                        x1={x}
                        x2={x}
                        y1={barChartLayout.padTop - 8}
                        y2={barChartLayout.height - barChartLayout.padBottom}
                        className="stroke-slate-200 dark:stroke-white/10"
                        strokeDasharray="3 3"
                      />
                      <text
                        x={x}
                        y={barChartLayout.height - 8}
                        textAnchor="middle"
                        className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono"
                      >
                        {tick}
                      </text>
                    </g>
                  );
                })}

                {/* Cohort Average Cards Reference Line */}
                {kpi && kpi.avgCardsCohort > 0 && (
                  <g>
                    <line
                      x1={barChartLayout.xScale(kpi.avgCardsCohort)}
                      x2={barChartLayout.xScale(kpi.avgCardsCohort)}
                      y1={barChartLayout.padTop - 8}
                      y2={barChartLayout.height - barChartLayout.padBottom}
                      stroke="#38BDF8"
                      strokeWidth={1.5}
                      strokeDasharray="4 3"
                    />
                    <text
                      x={barChartLayout.xScale(kpi.avgCardsCohort)}
                      y={barChartLayout.padTop - 12}
                      textAnchor="middle"
                      className="fill-sky-600 dark:fill-sky-300 text-[10px] font-mono font-semibold"
                    >
                      Avg {kpi.avgCardsCohort}
                    </text>
                  </g>
                )}

                {/* Stacked Bars per Referee */}
                {visibleChartRows.map((row, idx) => {
                  const y = barChartLayout.padTop + idx * barChartLayout.rowH;
                  const barH = 18;
                  const barY = y + (barChartLayout.rowH - barH) / 2;
                  const x0 = barChartLayout.xScale(0);
                  const yellowW = Math.max(0, barChartLayout.xScale(row.yellowCards) - x0);
                  const redW = Math.max(
                    0,
                    barChartLayout.xScale(row.totalCards) - barChartLayout.xScale(row.yellowCards)
                  );
                  const totalRank = cardRankMap.get(row.canonicalName) ?? idx + 1;
                  const isTopThree = totalRank <= 3;
                  const isSelected = activeSelectedReferee?.canonicalName === row.canonicalName;

                  return (
                    <g
                      key={row.canonicalName}
                      onMouseEnter={() => setHoveredRefereeName(row.canonicalName)}
                      onMouseLeave={() => setHoveredRefereeName(null)}
                      onClick={() => handleSelectReferee(row.canonicalName)}
                      className="cursor-pointer group"
                    >
                      <rect
                        x={4}
                        y={y + 2}
                        width={barChartLayout.width - 8}
                        height={barChartLayout.rowH - 4}
                        rx={8}
                        className={
                          isSelected
                            ? 'fill-blue-500/12 dark:fill-sky-400/15 stroke-blue-500/60 dark:stroke-sky-400/60'
                            : isTopThree
                            ? 'fill-amber-500/[0.06] dark:fill-amber-400/[0.07] stroke-transparent group-hover:fill-slate-100 dark:group-hover:fill-white/10'
                            : 'fill-transparent group-hover:fill-slate-100/80 dark:group-hover:fill-white/[0.06]'
                        }
                        strokeWidth={isSelected ? 1.2 : 0}
                      />

                      {/* Rank & Name Label */}
                      <text
                        x={14}
                        y={barY + 13}
                        className={`text-[10px] font-mono font-bold ${
                          isTopThree
                            ? 'fill-amber-600 dark:fill-[#F5B800]'
                            : 'fill-slate-400 dark:fill-slate-500'
                        }`}
                      >
                        #{totalRank}
                      </text>
                      <text
                        x={38}
                        y={barY + 13}
                        className={`text-[11px] font-semibold ${
                          isSelected
                            ? 'fill-blue-700 dark:fill-sky-300'
                            : 'fill-slate-800 dark:fill-slate-100'
                        }`}
                      >
                        {row.canonicalName.length > 20
                          ? `${row.canonicalName.slice(0, 19)}…`
                          : row.canonicalName}
                      </text>
                      <text
                        x={barChartLayout.padLeft - 8}
                        y={barY + 13}
                        textAnchor="end"
                        className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono"
                      >
                        {row.code}
                      </text>

                      {/* Background track */}
                      <rect
                        x={x0}
                        y={barY}
                        width={Math.max(0, barChartLayout.width - barChartLayout.padRight - x0)}
                        height={barH}
                        rx={4}
                        className="fill-slate-100 dark:fill-[#0a1024]"
                      />

                      {/* Yellow Cards Segment */}
                      {yellowW > 0 && (
                        <motion.rect
                          x={x0}
                          y={barY}
                          height={barH}
                          rx={redW > 0 ? 0 : 4}
                          fill={isTopThree ? '#F5B800' : '#EAB308'}
                          initial={{ width: 0 }}
                          animate={{ width: yellowW }}
                          transition={{ duration: 0.4, delay: idx * 0.02 }}
                        />
                      )}

                      {/* Red Cards Segment */}
                      {redW > 0 && (
                        <motion.rect
                          x={x0 + yellowW}
                          y={barY}
                          height={barH}
                          rx={3}
                          fill="#E52B2B"
                          initial={{ width: 0 }}
                          animate={{ width: redW }}
                          transition={{ duration: 0.4, delay: idx * 0.02 + 0.08 }}
                        />
                      )}

                      {/* Total & Rate Value Label */}
                      <text
                        x={x0 + yellowW + redW + 8}
                        y={barY + 13}
                        className="fill-slate-800 dark:fill-slate-200 text-[10.5px] font-mono font-bold tabular-nums"
                      >
                        {row.totalCards} ({row.avgCardsPerMatch}/m)
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          )}
        </div>

        {/* Right Column: Official Spotlight + Matches vs Cards Scatter */}
        <div className="xl:col-span-5 space-y-5">
          {/* Selected Official Dossier & Broadcast Plate */}
          {spotlightReferee && (
            <div className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <NationalFlag
                    code={spotlightReferee.code}
                    name={spotlightReferee.country}
                    shape="diamond"
                    size="md"
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-mono text-amber-600 dark:text-[#F5B800] font-bold">
                      Rank #{cardRankMap.get(spotlightReferee.canonicalName) ?? 1} in Card Volume
                    </div>
                    <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white truncate">
                      {spotlightReferee.canonicalName}
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleSelectReferee(spotlightReferee.canonicalName, true)}
                  className="px-3 py-1.5 rounded-lg bg-[#2B8CE5] hover:bg-[#3B9DF5] text-white text-xs font-semibold shrink-0 cursor-pointer"
                >
                  Filter Matches
                </button>
              </div>

              <div className="grid grid-cols-4 gap-2 text-center">
                <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-2.5">
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">Matches</div>
                  <div className="font-mono text-lg font-bold text-slate-900 dark:text-white">
                    {spotlightReferee.matches}
                  </div>
                </div>
                <div className="rounded-xl bg-amber-50/70 dark:bg-amber-500/10 border border-amber-500/30 p-2.5">
                  <div className="text-[10px] text-amber-700 dark:text-amber-300">Yellows</div>
                  <div className="font-mono text-lg font-bold text-amber-700 dark:text-[#F5B800]">
                    {spotlightReferee.yellowCards}
                  </div>
                </div>
                <div className="rounded-xl bg-rose-50/70 dark:bg-rose-500/10 border border-rose-500/30 p-2.5">
                  <div className="text-[10px] text-rose-700 dark:text-rose-300">Reds</div>
                  <div className="font-mono text-lg font-bold text-rose-700 dark:text-[#F04444]">
                    {spotlightReferee.redCards}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-2.5">
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">Cards / M</div>
                  <div className="font-mono text-lg font-bold text-blue-700 dark:text-sky-300">
                    {spotlightReferee.avgCardsPerMatch}
                  </div>
                </div>
              </div>

              <UefaRefereeBroadcastPlate refereeName={spotlightReferee.label} />

              {spotlightBiasProfile && (
                <RefereeBiasIndicator
                  profile={spotlightBiasProfile}
                  onSelectMatch={
                    onOpenMatchInCentre
                      ? (fixtureId) =>
                          onOpenMatchInCentre(fixtureId, spotlightReferee.canonicalName)
                      : undefined
                  }
                />
              )}

              {spotlightReferee.confirmedRedIncidents.length > 0 && (
                <div className="rounded-xl bg-rose-50/80 dark:bg-rose-500/10 border border-rose-500/30 p-3 space-y-1.5 text-xs">
                  <div className="font-semibold text-rose-700 dark:text-rose-300">
                    Confirmed Official Red Card Incident(s)
                  </div>
                  {spotlightReferee.confirmedRedIncidents.map((inc) => (
                    <div key={inc.id} className="text-slate-800 dark:text-slate-200">
                      <span className="font-bold">{inc.player}</span> ({inc.teamCode}) · {inc.minute} · {inc.type} — {inc.match}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Matches Officiated vs Total Cards Scatter Plot */}
          <div className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-5 space-y-3">
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Officiating Volume vs. Card Strictness
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Officials positioned above the dashed cohort average line issue cards at a stricter rate per match.
              </p>
            </div>

            <svg
              viewBox={`0 0 ${scatterLayout.width} ${scatterLayout.height}`}
              className="w-full h-auto select-none"
              role="img"
              aria-label="Scatter plot comparing matches officiated versus total cards awarded"
            >
              {/* Horizontal gridlines */}
              {scatterLayout.yScale.ticks(5).map((t) => {
                const y = scatterLayout.yScale(t);
                return (
                  <g key={t}>
                    <line
                      x1={scatterLayout.margin.left}
                      x2={scatterLayout.width - scatterLayout.margin.right}
                      y1={y}
                      y2={y}
                      className="stroke-slate-200 dark:stroke-white/10"
                      strokeDasharray="3 3"
                    />
                    <text
                      x={scatterLayout.margin.left - 8}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono"
                    >
                      {t}
                    </text>
                  </g>
                );
              })}

              {/* X-axis ticks */}
              {[1, 2, 3, 4].filter((v) => v <= scatterLayout.maxMatches).map((mCount) => {
                const x = scatterLayout.xScale(mCount);
                return (
                  <g key={mCount}>
                    <line
                      x1={x}
                      x2={x}
                      y1={scatterLayout.margin.top}
                      y2={scatterLayout.height - scatterLayout.margin.bottom}
                      className="stroke-slate-200 dark:stroke-white/10"
                      strokeDasharray="3 3"
                    />
                    <text
                      x={x}
                      y={scatterLayout.height - 20}
                      textAnchor="middle"
                      className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono"
                    >
                      {mCount}M
                    </text>
                  </g>
                );
              })}

              {/* Average Cards/Match Trend Line */}
              {kpi && (
                <line
                  x1={scatterLayout.xScale(1)}
                  y1={scatterLayout.yScale(kpi.avgCardsPerMatch * 1)}
                  x2={scatterLayout.xScale(scatterLayout.maxMatches - 0.3)}
                  y2={scatterLayout.yScale(kpi.avgCardsPerMatch * (scatterLayout.maxMatches - 0.3))}
                  stroke="#38BDF8"
                  strokeWidth={1.5}
                  strokeDasharray="5 4"
                />
              )}

              {/* Axis titles */}
              <text
                x={scatterLayout.width / 2}
                y={scatterLayout.height - 4}
                textAnchor="middle"
                className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono"
              >
                Matches Officiated
              </text>
              <text
                x={14}
                y={scatterLayout.height / 2}
                textAnchor="middle"
                transform={`rotate(-90 14 ${scatterLayout.height / 2})`}
                className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono"
              >
                Total Cards
              </text>

              {/* Referee Points with deterministic micro-jitter by index so same-(matches,cards) points stay clickable */}
              {rawReferees.map((r, idx) => {
                const jitterX = ((idx % 5) - 2) * 3.5;
                const jitterY = (((idx * 3) % 5) - 2) * 2.5;
                const cx = scatterLayout.xScale(r.matches) + jitterX;
                const cy = scatterLayout.yScale(r.totalCards) + jitterY;
                const isSelected = activeSelectedReferee?.canonicalName === r.canonicalName;
                const totalRank = cardRankMap.get(r.canonicalName) ?? idx + 1;
                const hasRed = r.redCards > 0;

                return (
                  <g
                    key={r.canonicalName}
                    onMouseEnter={() => setHoveredRefereeName(r.canonicalName)}
                    onMouseLeave={() => setHoveredRefereeName(null)}
                    onClick={() => handleSelectReferee(r.canonicalName)}
                    className="cursor-pointer"
                  >
                    {isSelected && (
                      <circle
                        cx={cx}
                        cy={cy}
                        r={12}
                        fill="none"
                        stroke="#38BDF8"
                        strokeWidth={2}
                      />
                    )}
                    <motion.circle
                      cx={cx}
                      cy={cy}
                      r={isSelected ? 7.5 : totalRank <= 3 ? 6.5 : 4.8}
                      fill={hasRed ? '#E52B2B' : '#F5B800'}
                      fillOpacity={isSelected ? 1 : 0.85}
                      stroke="#0a1024"
                      strokeWidth={1.2}
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ duration: 0.25, delay: Math.min(idx * 0.01, 0.25) }}
                    />
                    {(isSelected || totalRank <= 3) && (
                      <text
                        x={cx}
                        y={cy - 10}
                        textAnchor="middle"
                        className="fill-slate-800 dark:fill-white text-[9.5px] font-mono font-bold pointer-events-none"
                      >
                        {r.canonicalName.split(' ').slice(-1)[0]}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      </section>

      {/* Filter Matches by Referee Section */}
      <section
        data-testid="referee-matches-section"
        className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-5 space-y-4"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 dark:border-white/10 pb-4">
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Calendar className="w-5 h-5 text-[#2B8CE5]" />
              <span>Matches by Official</span>
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Toggle the referee filter to isolate every League Phase fixture handled by a specific official, or browse all matches sorted by card count.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Toggle to Filter Matches by Referee */}
            <button
              type="button"
              role="switch"
              aria-checked={filterMatchesByReferee}
              data-testid="referee-match-filter-toggle"
              onClick={() => setFilterMatchesByReferee((v) => !v)}
              className={`inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                filterMatchesByReferee
                  ? 'bg-[#2B8CE5] text-white border-sky-400 shadow-sm'
                  : 'bg-slate-100 dark:bg-[#0a1024] border-slate-300 dark:border-white/15 text-slate-700 dark:text-slate-200 hover:border-blue-400'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>Filter Matches by Referee</span>
              <span
                className={`inline-flex items-center w-8 h-4 rounded-full p-0.5 transition-colors ${
                  filterMatchesByReferee ? 'bg-white/30 justify-end' : 'bg-slate-300 dark:bg-slate-700 justify-start'
                }`}
              >
                <span className="w-3 h-3 rounded-full bg-white shadow" />
              </span>
            </button>

            {/* Referee Dropdown Selector */}
            <select
              aria-label="Select referee to filter matches"
              data-testid="referee-analytics-select"
              value={activeSelectedReferee?.canonicalName ?? ''}
              onChange={(e) => handleSelectReferee(e.target.value, true)}
              disabled={!filterMatchesByReferee && sortedReferees.length === 0}
              className="px-3 py-2 rounded-xl bg-white dark:bg-[#0a1024] border border-slate-300 dark:border-white/15 text-xs font-medium text-slate-900 dark:text-white max-w-xs"
            >
              {rawReferees.map((r) => (
                <option key={r.canonicalName} value={r.canonicalName}>
                  {r.canonicalName} ({r.code}) — {r.totalCards} cards / {r.matches}M
                </option>
              ))}
            </select>

            {/* Sort Matches Toggle */}
            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 text-xs">
              <button
                type="button"
                onClick={() => setMatchSortMode('cards')}
                className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                  matchSortMode === 'cards'
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Most Cards
              </button>
              <button
                type="button"
                onClick={() => setMatchSortMode('chronological')}
                className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                  matchSortMode === 'chronological'
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Matchday Order
              </button>
            </div>
          </div>
        </div>

        {/* Quick-Pick Top 5 Highest-Carding Referees */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
            Top Card Awarders:
          </span>
          {rawReferees.slice(0, 5).map((r, idx) => {
            const isActive =
              filterMatchesByReferee &&
              activeSelectedReferee?.canonicalName === r.canonicalName;
            return (
              <button
                key={r.canonicalName}
                type="button"
                onClick={() => handleSelectReferee(r.canonicalName, true)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-amber-500/20 border-amber-500 text-amber-800 dark:text-amber-200 font-bold'
                    : 'bg-slate-50 dark:bg-[#0a1024] border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-300 hover:border-amber-400'
                }`}
              >
                <span className="font-mono text-[10px] text-amber-600 dark:text-[#F5B800]">
                  #{idx + 1}
                </span>
                <NationalFlag code={r.code} shape="diamond" size="xs" />
                <span>{r.canonicalName}</span>
                <span className="font-mono text-[10px] opacity-80">{r.totalCards}C</span>
              </button>
            );
          })}
        </div>

        {/* Filtered Matches Count Bar */}
        <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
          <span>
            Showing <strong className="text-slate-900 dark:text-white">{filteredMatches.length}</strong>{' '}
            {filterMatchesByReferee && activeSelectedReferee
              ? `match(es) officiated by ${activeSelectedReferee.canonicalName} (${activeSelectedReferee.country})`
              : 'League Phase matches'}
          </span>
          {filterMatchesByReferee && (
            <button
              type="button"
              onClick={() => setFilterMatchesByReferee(false)}
              className="text-blue-600 dark:text-sky-300 hover:underline font-medium cursor-pointer"
            >
              Show all referees&apos; matches
            </button>
          )}
        </div>

        {/* Match Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {filteredMatches.map((fx) => {
            const home = TEAM_BY_ID.get(fx.homeTeamId);
            const away = TEAM_BY_ID.get(fx.awayTeamId);
            const stadium = STADIUM_BY_ID.get(fx.stadiumId);
            if (!home || !away) return null;
            const canonRef = canonicalizeRefereeName(fx.referee);
            const hy = fx.stats?.homeYellowCards ?? 0;
            const ay = fx.stats?.awayYellowCards ?? 0;
            const hr = fx.stats?.homeRedCards ?? 0;
            const ar = fx.stats?.awayRedCards ?? 0;
            const totalMatchYellows = hy + ay;
            const totalMatchReds = hr + ar;

            return (
              <div
                key={fx.id}
                className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#0b1228] p-4 space-y-3"
              >
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <span>
                      MD{fx.matchday} · Group {fx.group} · {fx.date}
                    </span>
                    {(fx.isSimulated ||
                      fx.dataOrigin === 'simulated' ||
                      fx.dataOrigin === 'user_prediction') && (
                      <span className="px-1 py-0.5 rounded bg-sky-500/15 text-sky-600 dark:text-sky-300 text-[9px] font-bold">
                        SIM
                      </span>
                    )}
                  </span>
                  <span className="inline-flex items-center gap-2 font-bold">
                    <span className="text-[10px] font-normal text-slate-400">
                      H {hy + hr} : {ay + ar} A
                    </span>
                    <span className="text-amber-600 dark:text-[#F5B800]">{totalMatchYellows}Y</span>
                    {totalMatchReds > 0 && (
                      <span className="text-rose-600 dark:text-[#F04444]">{totalMatchReds}R</span>
                    )}
                  </span>
                </div>

                {/* Teams & Score */}
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectNation(home.id)}
                    className="flex-1 flex items-center gap-2 min-w-0 text-left hover:text-blue-600 dark:hover:text-sky-300 cursor-pointer"
                  >
                    <NationalFlag code={home.code} shape="diamond" size="sm" />
                    <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {home.name}
                    </span>
                  </button>

                  <div className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#162044] border border-slate-200 dark:border-white/12 font-mono text-xs font-extrabold text-slate-900 dark:text-white shrink-0">
                    {fx.homeScore} – {fx.awayScore}
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectNation(away.id)}
                    className="flex-1 flex items-center justify-end gap-2 min-w-0 text-right hover:text-blue-600 dark:hover:text-sky-300 cursor-pointer"
                  >
                    <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {away.name}
                    </span>
                    <NationalFlag code={away.code} shape="diamond" size="sm" />
                  </button>
                </div>

                {/* Referee & Stadium Footer */}
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {getFixtureVenueInfo(fx, stadium).label}
                </div>

                <div className="pt-2 border-t border-slate-200 dark:border-white/10 flex items-center justify-between gap-2 text-[11px]">
                  <button
                    type="button"
                    onClick={() => handleSelectReferee(canonRef.name, true)}
                    className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-sky-300 truncate cursor-pointer"
                    title="Filter matches by this referee"
                  >
                    <NationalFlag code={canonRef.code} shape="diamond" size="xs" />
                    <span className="truncate font-medium">{canonRef.name}</span>
                  </button>

                  {onOpenMatchInCentre ? (
                    <button
                      type="button"
                      onClick={() => onOpenMatchInCentre(fx.id, canonRef.name)}
                      className="inline-flex items-center gap-1 text-blue-600 dark:text-sky-300 hover:underline font-semibold shrink-0 cursor-pointer"
                    >
                      <span>Match Centre</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  ) : (
                    <span className="text-slate-500 dark:text-slate-400 truncate">
                      {getFixtureVenueInfo(fx, stadium).venueCity || 'Venue'}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
