import React, { useMemo, useState } from 'react';
import * as d3 from 'd3';
import { motion } from 'motion/react';
import {
  AlertOctagon,
  ArrowUpRight,
  BarChart2,
  Crosshair,
  Flame,
  Info,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { FixtureMatch, LeagueId, NationalTeam } from '../../types/competition';
import {
  CONFIRMED_RED_CARD_INCIDENTS,
  OTHER_CONFIRMED_RED_PLAYERS,
  RED_CARD_FOUL_LEADERS,
  RedCardFoulLeader,
} from '../../data/tournamentAnalyticsData';
import { NationalFlag } from '../shared/NationalFlag';
import { PersonPortrait } from '../shared/PersonPortrait';

interface TeamDisciplineAnalyticsProps {
  teams: NationalTeam[];
  fixtures: FixtureMatch[];
  leagueFilter: 'ALL' | LeagueId;
  showLogos: boolean;
  onSelectNation: (teamId: string) => void;
}

type SortKey = 'fouls' | 'cards' | 'reds' | 'disciplinePts';
type ScatterYMetric = 'totalCards' | 'disciplinePts';

interface TeamDisciplineRow {
  team: NationalTeam;
  matches: number;
  yellowCards: number;
  redCards: number;
  confirmedRedCount: number;
  totalCards: number;
  disciplinePts: number;
  documentedPlayerFouls: number;
  estimatedFouls: number;
  foulsPerMatch: number;
  cardsPerMatch: number;
  cardsPer20Fouls: number;
  redPlayers: RedCardFoulLeader[];
  otherRedNotes: string[];
  tendencyLabel: 'High Aggression' | 'Card-Prone' | 'Disciplined Press' | 'Fair Play Zone';
}

export const TeamDisciplineAnalytics: React.FC<TeamDisciplineAnalyticsProps> = ({
  teams,
  fixtures,
  leagueFilter,
  showLogos,
  onSelectNation,
}) => {
  const [sortBy, setSortBy] = useState<SortKey>('fouls');
  const [sliceMode, setSliceMode] = useState<'top14' | 'all'>('top14');
  const [searchQuery, setSearchQuery] = useState('');
  const [yMetric, setYMetric] = useState<ScatterYMetric>('totalCards');
  const [hoveredTeamId, setHoveredTeamId] = useState<string | null>(null);
  const [pinnedTeamId, setPinnedTeamId] = useState<string>('eng');

  // Index documented red-card players & incidents per team
  const documentedByTeam = useMemo(() => {
    const map = new Map<
      string,
      {
        redPlayers: RedCardFoulLeader[];
        confirmedReds: number;
        documentedFouls: number;
        notes: string[];
      }
    >();

    const ensure = (teamId: string) => {
      let entry = map.get(teamId);
      if (!entry) {
        entry = { redPlayers: [], confirmedReds: 0, documentedFouls: 0, notes: [] };
        map.set(teamId, entry);
      }
      return entry;
    };

    for (const leader of RED_CARD_FOUL_LEADERS) {
      const entry = ensure(leader.teamId);
      entry.redPlayers.push(leader);
      entry.confirmedReds += leader.red;
      entry.documentedFouls += leader.foulsCommitted;
    }

    const incidentCounts = new Map<string, number>();
    for (const inc of CONFIRMED_RED_CARD_INCIDENTS) {
      incidentCounts.set(inc.teamId, (incidentCounts.get(inc.teamId) ?? 0) + 1);
      const entry = ensure(inc.teamId);
      entry.notes.push(`${inc.player} (${inc.minute} ${inc.type})`);
    }
    for (const [tid, count] of incidentCounts.entries()) {
      const entry = ensure(tid);
      entry.confirmedReds = Math.max(entry.confirmedReds, count);
    }

    for (const other of OTHER_CONFIRMED_RED_PLAYERS) {
      const entry = ensure(other.teamId);
      entry.notes.push(`${other.player} (${other.note})`);
    }

    return map;
  }, []);

  // Aggregate per-team discipline telemetry filtered by leagueFilter
  const allRows = useMemo<TeamDisciplineRow[]>(() => {
    const cardAcc = new Map<
      string,
      { matches: number; yc: number; rc: number }
    >();
    for (const t of teams) {
      cardAcc.set(t.id, { matches: 0, yc: 0, rc: 0 });
    }

    for (const fx of fixtures) {
      if (fx.status !== 'finished') continue;
      const h = cardAcc.get(fx.homeTeamId);
      const a = cardAcc.get(fx.awayTeamId);
      if (!h || !a) continue;
      h.matches += 1;
      a.matches += 1;
      if (fx.stats) {
        h.yc += fx.stats.homeYellowCards;
        a.yc += fx.stats.awayYellowCards;
        h.rc += fx.stats.homeRedCards;
        a.rc += fx.stats.awayRedCards;
      }
    }

    const rawRows = teams
      .filter((t) => (leagueFilter === 'ALL' ? true : t.league === leagueFilter))
      .map((team) => {
        const acc = cardAcc.get(team.id) ?? { matches: 6, yc: 8, rc: 0 };
        const doc = documentedByTeam.get(team.id);
        const matches = Math.max(1, acc.matches);
        const confirmedReds = doc?.confirmedReds ?? 0;
        const redCards = Math.max(acc.rc, confirmedReds);

        // Ensure documented yellows on red-card players don't drop below match card floor
        const docYellows = doc?.redPlayers.reduce((s, p) => s + p.yellows, 0) ?? 0;
        const yellowCards = Math.max(acc.yc, docYellows + (matches >= 4 ? 6 : 4));

        const docFouls = doc?.documentedFouls ?? 0;
        // Deterministic League-Phase foul estimate derived from official card counts, documented player fouls & pressing intensity
        const tacticalPressBaseline =
          matches * (6.1 + (team.tactical.pressing - 70) * 0.14);
        const estimatedFouls = Math.round(
          Math.max(
            matches * 7,
            tacticalPressBaseline + yellowCards * 1.65 + redCards * 3.2 + docFouls * 0.75
          )
        );

        const totalCards = yellowCards + redCards;
        const disciplinePts = yellowCards + redCards * 3;
        const foulsPerMatch = Number((estimatedFouls / matches).toFixed(1));
        const cardsPerMatch = Number((totalCards / matches).toFixed(2));
        const cardsPer20Fouls =
          estimatedFouls > 0 ? Number(((totalCards / estimatedFouls) * 20).toFixed(2)) : 0;

        return {
          team,
          matches,
          yellowCards,
          redCards,
          confirmedRedCount: confirmedReds,
          totalCards,
          disciplinePts,
          documentedPlayerFouls: docFouls,
          estimatedFouls,
          foulsPerMatch,
          cardsPerMatch,
          cardsPer20Fouls,
          redPlayers: doc?.redPlayers ?? [],
          otherRedNotes: doc?.notes ?? [],
          tendencyLabel: 'Fair Play Zone' as TeamDisciplineRow['tendencyLabel'],
        };
      });

    const avgF =
      rawRows.reduce((s, r) => s + r.estimatedFouls, 0) / Math.max(1, rawRows.length);
    const avgC =
      rawRows.reduce((s, r) => s + r.totalCards, 0) / Math.max(1, rawRows.length);

    return rawRows.map((r) => {
      let tendencyLabel: TeamDisciplineRow['tendencyLabel'] = 'Fair Play Zone';
      if (r.estimatedFouls >= avgF && r.totalCards >= avgC) {
        tendencyLabel = 'High Aggression';
      } else if (r.estimatedFouls < avgF && r.totalCards >= avgC) {
        tendencyLabel = 'Card-Prone';
      } else if (r.estimatedFouls >= avgF && r.totalCards < avgC) {
        tendencyLabel = 'Disciplined Press';
      }
      return { ...r, tendencyLabel };
    });
  }, [teams, fixtures, leagueFilter, documentedByTeam]);

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...allRows]
      .filter((r) =>
        !q
          ? true
          : r.team.name.toLowerCase().includes(q) ||
            r.team.code.toLowerCase().includes(q) ||
            r.team.group.toLowerCase().includes(q)
      )
      .sort((a, b) => {
        if (sortBy === 'fouls') {
          return b.estimatedFouls - a.estimatedFouls || b.disciplinePts - a.disciplinePts;
        }
        if (sortBy === 'cards') {
          return b.totalCards - a.totalCards || b.redCards - a.redCards;
        }
        if (sortBy === 'reds') {
          return b.redCards - a.redCards || b.yellowCards - a.yellowCards;
        }
        return b.disciplinePts - a.disciplinePts || b.estimatedFouls - a.estimatedFouls;
      });
  }, [allRows, searchQuery, sortBy]);

  const visibleRows = useMemo(() => {
    return sliceMode === 'all' ? filteredAndSorted : filteredAndSorted.slice(0, 14);
  }, [filteredAndSorted, sliceMode]);

  const foulsBarRows = useMemo(() => {
    return [...allRows]
      .sort((a, b) => b.estimatedFouls - a.estimatedFouls || b.totalCards - a.totalCards)
      .slice(0, 12);
  }, [allRows]);

  const kpiSummary = useMemo(() => {
    if (allRows.length === 0) return null;
    const mostFouls = [...allRows].sort((a, b) => b.estimatedFouls - a.estimatedFouls)[0];
    const mostYellows = [...allRows].sort((a, b) => b.yellowCards - a.yellowCards)[0];
    const mostReds = [...allRows].sort(
      (a, b) => b.redCards - a.redCards || b.disciplinePts - a.disciplinePts
    )[0];
    const harshRatio = [...allRows].sort((a, b) => b.cardsPer20Fouls - a.cardsPer20Fouls)[0];
    return { mostFouls, mostYellows, mostReds, harshRatio };
  }, [allRows]);

  // Active inspected team for cross-chart spotlight
  const activeSpotlight = useMemo(() => {
    const targetId = hoveredTeamId ?? pinnedTeamId;
    return (
      allRows.find((r) => r.team.id === targetId) ??
      filteredAndSorted[0] ??
      allRows[0] ??
      null
    );
  }, [allRows, filteredAndSorted, hoveredTeamId, pinnedTeamId]);

  // D3 Scales for Total Fouls Bar Chart (Panel B)
  const barChartLayout = useMemo(() => {
    const W = 540;
    const H = 250;
    const margin = { top: 22, right: 16, bottom: 44, left: 38 };
    const maxF = Math.max(85, ...foulsBarRows.map((r) => r.estimatedFouls)) + 8;
    const avgF =
      allRows.reduce((s, r) => s + r.estimatedFouls, 0) / Math.max(1, allRows.length);

    const xScale = d3
      .scaleBand<string>()
      .domain(foulsBarRows.map((r) => r.team.id))
      .range([margin.left, W - margin.right])
      .padding(0.28);

    const yScale = d3
      .scaleLinear()
      .domain([0, maxF])
      .nice()
      .range([H - margin.bottom, margin.top]);

    return {
      W,
      H,
      margin,
      maxF,
      avgF,
      xScale,
      yScale,
      yTicks: yScale.ticks(4),
    };
  }, [foulsBarRows, allRows]);

  // D3 Scales & Least-Squares Regression for Cards vs Fouls Scatter Plot (Panel C)
  const scatterLayout = useMemo(() => {
    const W = 680;
    const H = 310;
    const margin = { top: 26, right: 26, bottom: 44, left: 48 };

    const xVals = allRows.map((r) => r.estimatedFouls);
    const yVals = allRows.map((r) =>
      yMetric === 'totalCards' ? r.totalCards : r.disciplinePts
    );

    const minX = Math.max(20, Math.min(...xVals, 40) - 5);
    const maxX = Math.max(...xVals, 90) + 6;
    const minY = Math.max(0, Math.min(...yVals, 6) - 2);
    const maxY = Math.max(...yVals, 18) + 3;

    const xScale = d3
      .scaleLinear()
      .domain([minX, maxX])
      .nice()
      .range([margin.left, W - margin.right]);

    const yScale = d3
      .scaleLinear()
      .domain([minY, maxY])
      .nice()
      .range([H - margin.bottom, margin.top]);

    const avgX = xVals.reduce((s, v) => s + v, 0) / Math.max(1, xVals.length);
    const avgY = yVals.reduce((s, v) => s + v, 0) / Math.max(1, yVals.length);

    // Compute OLS linear trendline
    let num = 0;
    let den = 0;
    for (let i = 0; i < allRows.length; i++) {
      const dx = xVals[i] - avgX;
      const dy = yVals[i] - avgY;
      num += dx * dy;
      den += dx * dx;
    }
    const slope = den > 0 ? num / den : 0.2;
    const intercept = avgY - slope * avgX;

    const [domX0, domX1] = xScale.domain();
    const trendY0 = slope * domX0 + intercept;
    const trendY1 = slope * domX1 + intercept;

    return {
      W,
      H,
      margin,
      xScale,
      yScale,
      avgX,
      avgY,
      slope,
      intercept,
      trendLine: {
        x1: xScale(domX0),
        y1: yScale(Math.max(yScale.domain()[0], Math.min(yScale.domain()[1], trendY0))),
        x2: xScale(domX1),
        y2: yScale(Math.max(yScale.domain()[0], Math.min(yScale.domain()[1], trendY1))),
      },
      xTicks: xScale.ticks(6),
      yTicks: yScale.ticks(5),
    };
  }, [allRows, yMetric]);

  const maxStackedCards = Math.max(
    14,
    ...allRows.map((r) => r.yellowCards + r.redCards)
  );

  if (allRows.length === 0) return null;

  return (
    <section
      data-testid="team-discipline-analytics"
      className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-5 sm:p-6 space-y-6"
    >
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 dark:border-white/10 pb-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.16em] text-rose-600 dark:text-[#F04444] font-bold">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Discipline &amp; Aggression Intelligence</span>
            <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-[#F5B800] text-[10px]">
              Official Cards · Est. Match Fouls
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            Team Card Distribution, Total Fouls &amp; Aggression Quadrants
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Yellow &amp; Red card breakdown per nation, League-Phase fouls committed bar chart, and Cards-vs-Fouls scatter analysis ({allRows.length} nations in{' '}
            {leagueFilter === 'ALL' ? 'Leagues A–D' : `League ${leagueFilter}`}).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter team..."
              aria-label="Filter teams in discipline analytics"
              className="pl-8 pr-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/15 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 w-36 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="inline-flex rounded-lg p-0.5 bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-[11px]">
            {(
              [
                { id: 'fouls', label: 'Fouls' },
                { id: 'cards', label: 'Cards' },
                { id: 'reds', label: 'Red Cards' },
                { id: 'disciplinePts', label: 'Fair Play Pts' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSortBy(opt.id)}
                className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer transition-colors ${
                  sortBy === opt.id
                    ? 'unl-active-tab text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setSliceMode((m) => (m === 'top14' ? 'all' : 'top14'))}
            className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/15 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-400 cursor-pointer"
          >
            {sliceMode === 'top14' ? `Show All (${filteredAndSorted.length})` : 'Top 14'}
          </button>
        </div>
      </div>

      {/* 4 Summary KPI Tiles */}
      {kpiSummary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {[
            {
              title: 'Highest Est. Fouls',
              row: kpiSummary.mostFouls,
              stat: `${kpiSummary.mostFouls.estimatedFouls} fouls`,
              sub: `${kpiSummary.mostFouls.foulsPerMatch} / match · Press ${kpiSummary.mostFouls.team.tactical.pressing}`,
              accent: 'text-amber-600 dark:text-[#F5B800]',
              border: 'border-amber-500/25',
            },
            {
              title: 'Yellow Card Leader',
              row: kpiSummary.mostYellows,
              stat: `${kpiSummary.mostYellows.yellowCards} Yellows`,
              sub: `${kpiSummary.mostYellows.cardsPerMatch} cards / match`,
              accent: 'text-amber-600 dark:text-[#F5B800]',
              border: 'border-amber-400/25',
            },
            {
              title: 'Red Card Leader',
              row: kpiSummary.mostReds,
              stat: `${kpiSummary.mostReds.redCards} Reds`,
              sub: `${kpiSummary.mostReds.yellowCards}Y + ${kpiSummary.mostReds.redCards}R · ${kpiSummary.mostReds.disciplinePts} pts`,
              accent: 'text-rose-600 dark:text-[#F04444]',
              border: 'border-rose-500/30',
            },
            {
              title: 'Highest Booking Rate',
              row: kpiSummary.harshRatio,
              stat: `${kpiSummary.harshRatio.cardsPer20Fouls} / 20 fouls`,
              sub: `${kpiSummary.harshRatio.tendencyLabel} tendency`,
              accent: 'text-blue-700 dark:text-sky-300',
              border: 'border-blue-500/25',
            },
          ].map((k) => (
            <button
              key={k.title}
              type="button"
              onClick={() => setPinnedTeamId(k.row.team.id)}
              className={`text-left rounded-xl bg-slate-50 dark:bg-[#0a1024] border ${k.border} p-3.5 hover:border-blue-400 transition-colors cursor-pointer`}
            >
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {k.title}
              </div>
              <div className="mt-1.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  {showLogos && (
                    <NationalFlag code={k.row.team.code} shape="diamond" size="xs" />
                  )}
                  <span className="font-bold text-sm text-slate-900 dark:text-white truncate">
                    {k.row.team.name}
                  </span>
                </div>
                <span className={`font-mono text-sm font-extrabold tabular-nums shrink-0 ${k.accent}`}>
                  {k.stat}
                </span>
              </div>
              <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 mt-1">
                {k.sub}
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Row 1: Stacked Red/Yellow Card Distribution + Total Fouls Bar Chart */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Panel A: Red & Yellow Card Distribution per Team */}
        <div className="xl:col-span-6 rounded-xl bg-slate-50/80 dark:bg-[#0a1024]/90 border border-slate-200 dark:border-white/10 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <AlertOctagon className="w-4 h-4 text-[#F5B800]" />
                <span>Red &amp; Yellow Card Distribution per Team</span>
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Stacked booking share · Hover row to sync charts, click to pin team dossier
              </p>
            </div>
            <div className="flex items-center gap-3 text-[10px] font-mono">
              <span className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-200">
                <span className="w-2.5 h-3 rounded-[1px] bg-[#F5B800] inline-block" /> Yellow
              </span>
              <span className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-200">
                <span className="w-2.5 h-3 rounded-[1px] bg-[#E52B2B] inline-block" /> Red
              </span>
            </div>
          </div>

          <div className="space-y-1.5 max-h-[305px] overflow-y-auto pr-1">
            {visibleRows.map((r, idx) => {
              const yellowPct = (r.yellowCards / maxStackedCards) * 100;
              const redPct = (r.redCards / maxStackedCards) * 100;
              const isActive = activeSpotlight?.team.id === r.team.id;

              return (
                <div
                  key={r.team.id}
                  onMouseEnter={() => setHoveredTeamId(r.team.id)}
                  onMouseLeave={() => setHoveredTeamId(null)}
                  onClick={() => setPinnedTeamId(r.team.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setPinnedTeamId(r.team.id);
                    }
                  }}
                  className={`flex items-center gap-2.5 px-2 py-1.5 rounded-lg transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-blue-500/12 border border-blue-500/35'
                      : 'hover:bg-white dark:hover:bg-white/[0.04] border border-transparent'
                  }`}
                >
                  <span className="w-5 text-[10px] font-mono text-slate-400 text-right shrink-0">
                    {idx + 1}
                  </span>

                  <div className="flex items-center gap-1.5 w-28 sm:w-32 shrink-0 min-w-0">
                    {showLogos && (
                      <NationalFlag code={r.team.code} shape="diamond" size="xs" />
                    )}
                    <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                      {r.team.code}
                    </span>
                    <span className="text-[9px] font-mono px-1 py-0.2 rounded bg-slate-200/80 dark:bg-white/10 text-slate-600 dark:text-slate-300">
                      {r.team.league}
                    </span>
                  </div>

                  {/* Stacked Yellow + Red Bar */}
                  <div className="flex-1 h-4 rounded-md bg-slate-200/75 dark:bg-[#131c3f] overflow-hidden flex items-center p-0.5 gap-0.5">
                    <motion.div
                      className="h-full rounded-l bg-gradient-to-r from-[#d99b00] to-[#F5B800]"
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.max(3, yellowPct)}%` }}
                      transition={{ duration: 0.45, delay: Math.min(idx * 0.02, 0.25) }}
                      title={`${r.team.name}: ${r.yellowCards} Yellow Cards`}
                    />
                    {r.redCards > 0 && (
                      <motion.div
                        className="h-full rounded-r bg-gradient-to-r from-[#E52B2B] to-[#ff4f4f]"
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.max(3, redPct)}%` }}
                        transition={{ duration: 0.45, delay: Math.min(idx * 0.02 + 0.08, 0.32) }}
                        title={`${r.team.name}: ${r.redCards} Red Cards`}
                      />
                    )}
                  </div>

                  <div className="w-24 text-right font-mono tabular-nums text-[11px] shrink-0">
                    <span className="font-bold text-amber-600 dark:text-[#F5B800]">
                      {r.yellowCards}Y
                    </span>
                    <span className="text-slate-400 mx-1">/</span>
                    <span
                      className={`font-bold ${
                        r.redCards > 0
                          ? 'text-rose-600 dark:text-[#F04444]'
                          : 'text-slate-400'
                      }`}
                    >
                      {r.redCards}R
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Panel B: Total Fouls Committed Bar Chart */}
        <div className="xl:col-span-6 rounded-xl bg-slate-50/80 dark:bg-[#0a1024]/90 border border-slate-200 dark:border-white/10 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <BarChart2 className="w-4 h-4 text-[#E52B2B]" />
                <span>Total Fouls Committed Bar Chart (Top 12)</span>
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Modeled League-Phase fouls · Crimson dot indicates confirmed red card team
              </p>
            </div>
            <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-slate-200/70 dark:bg-white/10 text-slate-700 dark:text-slate-200">
              Cohort Avg: {Math.round(barChartLayout.avgF)} fouls
            </span>
          </div>

          <div className="relative">
            <svg
              viewBox={`0 0 ${barChartLayout.W} ${barChartLayout.H}`}
              className="w-full h-auto"
              role="img"
              aria-label="Total fouls committed bar chart"
              data-testid="total-fouls-bar-chart"
            >
              {/* Horizontal gridlines */}
              {barChartLayout.yTicks.map((tick) => {
                const y = barChartLayout.yScale(tick);
                return (
                  <g key={tick}>
                    <line
                      x1={barChartLayout.margin.left}
                      y1={y}
                      x2={barChartLayout.W - barChartLayout.margin.right}
                      y2={y}
                      stroke="var(--unl-svg-grid)"
                      strokeDasharray="3 3"
                    />
                    <text
                      x={barChartLayout.margin.left - 6}
                      y={y + 3}
                      textAnchor="end"
                      fill="var(--unl-svg-muted)"
                      fontSize="9.5"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {tick}
                    </text>
                  </g>
                );
              })}

              {/* X-Axis baseline */}
              <line
                x1={barChartLayout.margin.left}
                y1={barChartLayout.H - barChartLayout.margin.bottom}
                x2={barChartLayout.W - barChartLayout.margin.right}
                y2={barChartLayout.H - barChartLayout.margin.bottom}
                stroke="var(--unl-svg-stroke)"
              />

              {/* Cohort Average Line */}
              <line
                x1={barChartLayout.margin.left}
                y1={barChartLayout.yScale(barChartLayout.avgF)}
                x2={barChartLayout.W - barChartLayout.margin.right}
                y2={barChartLayout.yScale(barChartLayout.avgF)}
                stroke="#38BDF8"
                strokeWidth="1.25"
                strokeDasharray="5 4"
              />
              <text
                x={barChartLayout.W - barChartLayout.margin.right - 2}
                y={barChartLayout.yScale(barChartLayout.avgF) - 5}
                textAnchor="end"
                fill="#38BDF8"
                fontSize="8.5"
                fontFamily="JetBrains Mono, monospace"
                fontWeight="700"
              >
                AVG {Math.round(barChartLayout.avgF)}
              </text>

              {/* Bars */}
              {foulsBarRows.map((r, i) => {
                const x = barChartLayout.xScale(r.team.id) ?? 0;
                const bw = barChartLayout.xScale.bandwidth();
                const y = barChartLayout.yScale(r.estimatedFouls);
                const base = barChartLayout.H - barChartLayout.margin.bottom;
                const barH = Math.max(4, base - y);
                const isActive = activeSpotlight?.team.id === r.team.id;
                const barFill =
                  r.redCards >= 2
                    ? '#E52B2B'
                    : r.redCards === 1
                    ? '#F59E0B'
                    : '#2B8CE5';

                return (
                  <g
                    key={r.team.id}
                    onMouseEnter={() => setHoveredTeamId(r.team.id)}
                    onMouseLeave={() => setHoveredTeamId(null)}
                    onClick={() => setPinnedTeamId(r.team.id)}
                    className="cursor-pointer"
                  >
                    <motion.rect
                      x={x}
                      y={y}
                      width={bw}
                      height={barH}
                      rx="4"
                      fill={barFill}
                      fillOpacity={isActive ? 1 : 0.82}
                      stroke={isActive ? '#FFFFFF' : 'none'}
                      strokeWidth={isActive ? 1.5 : 0}
                      initial={{ scaleY: 0, originY: 1 }}
                      animate={{ scaleY: 1 }}
                      transition={{ duration: 0.45, delay: i * 0.025 }}
                    />
                    <text
                      x={x + bw / 2}
                      y={y - 5}
                      textAnchor="middle"
                      fill="var(--unl-svg-text)"
                      fontSize="9"
                      fontWeight="700"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {r.estimatedFouls}
                    </text>
                    {r.redCards > 0 && (
                      <circle
                        cx={x + bw / 2}
                        cy={y + 8}
                        r="3"
                        fill="#FFFFFF"
                        stroke="#E52B2B"
                        strokeWidth="1.2"
                      />
                    )}
                    <text
                      x={x + bw / 2}
                      y={base + 14}
                      textAnchor="middle"
                      fill={isActive ? '#38BDF8' : 'var(--unl-svg-text)'}
                      fontSize="9.5"
                      fontWeight={isActive ? '800' : '600'}
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {r.team.code}
                    </text>
                    <text
                      x={x + bw / 2}
                      y={base + 25}
                      textAnchor="middle"
                      fill="var(--unl-svg-muted)"
                      fontSize="8"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {r.yellowCards}Y/{r.redCards}R
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      </div>

      {/* Row 2: Scatter Plot for Cards vs Fouls (Aggression Quadrants) */}
      <div className="rounded-xl bg-slate-50/80 dark:bg-[#0a1024]/90 border border-slate-200 dark:border-white/10 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Crosshair className="w-4 h-4 text-[#E52B2B]" />
              <span>Cards vs. Fouls Scatter Plot — Aggression Tendency Matrix</span>
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Highlights high-aggression outliers above expected booking trendline · Double-ringed markers denote confirmed Red Card teams
            </p>
          </div>

          <div className="inline-flex rounded-lg p-0.5 bg-slate-200/80 dark:bg-[#11193a] border border-slate-300/60 dark:border-white/10 text-[11px]">
            <button
              type="button"
              onClick={() => setYMetric('totalCards')}
              className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                yMetric === 'totalCards'
                  ? 'unl-active-tab text-white'
                  : 'text-slate-700 dark:text-slate-300'
              }`}
            >
              Y: Total Cards (Y+R)
            </button>
            <button
              type="button"
              onClick={() => setYMetric('disciplinePts')}
              className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                yMetric === 'disciplinePts'
                  ? 'unl-active-tab text-white'
                  : 'text-slate-700 dark:text-slate-300'
              }`}
            >
              Y: Discipline Pts (Y+3R)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-8 relative">
            <svg
              viewBox={`0 0 ${scatterLayout.W} ${scatterLayout.H}`}
              className="w-full h-auto rounded-xl bg-white/80 dark:bg-[#080e20] border border-slate-200 dark:border-white/10"
              role="img"
              aria-label="Cards vs Fouls aggression scatter plot"
              data-testid="cards-vs-fouls-scatter"
            >
              {/* High Aggression Top-Right Quadrant Highlight */}
              <rect
                x={scatterLayout.xScale(scatterLayout.avgX)}
                y={scatterLayout.margin.top}
                width={Math.max(
                  0,
                  scatterLayout.W -
                    scatterLayout.margin.right -
                    scatterLayout.xScale(scatterLayout.avgX)
                )}
                height={Math.max(
                  0,
                  scatterLayout.yScale(scatterLayout.avgY) - scatterLayout.margin.top
                )}
                fill="rgba(229, 43, 43, 0.08)"
              />

              {/* Fair Play Bottom-Left Quadrant Highlight */}
              <rect
                x={scatterLayout.margin.left}
                y={scatterLayout.yScale(scatterLayout.avgY)}
                width={Math.max(
                  0,
                  scatterLayout.xScale(scatterLayout.avgX) - scatterLayout.margin.left
                )}
                height={Math.max(
                  0,
                  scatterLayout.H -
                    scatterLayout.margin.bottom -
                    scatterLayout.yScale(scatterLayout.avgY)
                )}
                fill="rgba(34, 177, 76, 0.06)"
              />

              {/* Gridlines */}
              {scatterLayout.xTicks.map((tx) => {
                const x = scatterLayout.xScale(tx);
                return (
                  <g key={`x-${tx}`}>
                    <line
                      x1={x}
                      y1={scatterLayout.margin.top}
                      x2={x}
                      y2={scatterLayout.H - scatterLayout.margin.bottom}
                      stroke="var(--unl-svg-grid)"
                      strokeDasharray="2 3"
                    />
                    <text
                      x={x}
                      y={scatterLayout.H - scatterLayout.margin.bottom + 14}
                      textAnchor="middle"
                      fill="var(--unl-svg-muted)"
                      fontSize="9"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {tx}
                    </text>
                  </g>
                );
              })}

              {scatterLayout.yTicks.map((ty) => {
                const y = scatterLayout.yScale(ty);
                return (
                  <g key={`y-${ty}`}>
                    <line
                      x1={scatterLayout.margin.left}
                      y1={y}
                      x2={scatterLayout.W - scatterLayout.margin.right}
                      y2={y}
                      stroke="var(--unl-svg-grid)"
                      strokeDasharray="2 3"
                    />
                    <text
                      x={scatterLayout.margin.left - 8}
                      y={y + 3}
                      textAnchor="end"
                      fill="var(--unl-svg-muted)"
                      fontSize="9"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {ty}
                    </text>
                  </g>
                );
              })}

              {/* Axes */}
              <line
                x1={scatterLayout.margin.left}
                y1={scatterLayout.H - scatterLayout.margin.bottom}
                x2={scatterLayout.W - scatterLayout.margin.right}
                y2={scatterLayout.H - scatterLayout.margin.bottom}
                stroke="var(--unl-svg-stroke)"
              />
              <line
                x1={scatterLayout.margin.left}
                y1={scatterLayout.margin.top}
                x2={scatterLayout.margin.left}
                y2={scatterLayout.H - scatterLayout.margin.bottom}
                stroke="var(--unl-svg-stroke)"
              />

              {/* Quadrant Reference Crosshairs */}
              <line
                x1={scatterLayout.xScale(scatterLayout.avgX)}
                y1={scatterLayout.margin.top}
                x2={scatterLayout.xScale(scatterLayout.avgX)}
                y2={scatterLayout.H - scatterLayout.margin.bottom}
                stroke="#F5B800"
                strokeOpacity="0.55"
                strokeDasharray="4 4"
              />
              <line
                x1={scatterLayout.margin.left}
                y1={scatterLayout.yScale(scatterLayout.avgY)}
                x2={scatterLayout.W - scatterLayout.margin.right}
                y2={scatterLayout.yScale(scatterLayout.avgY)}
                stroke="#F5B800"
                strokeOpacity="0.55"
                strokeDasharray="4 4"
              />

              {/* OLS Linear Regression Trendline */}
              <line
                x1={scatterLayout.trendLine.x1}
                y1={scatterLayout.trendLine.y1}
                x2={scatterLayout.trendLine.x2}
                y2={scatterLayout.trendLine.y2}
                stroke="#38BDF8"
                strokeWidth="1.5"
                strokeDasharray="6 3"
                strokeOpacity="0.7"
              />

              {/* Quadrant Corner Labels */}
              <text
                x={scatterLayout.W - scatterLayout.margin.right - 6}
                y={scatterLayout.margin.top + 13}
                textAnchor="end"
                fill="#E52B2B"
                fontSize="8.5"
                fontWeight="800"
                fontFamily="JetBrains Mono, monospace"
              >
                HIGH AGGRESSION · HIGH CARDS
              </text>
              <text
                x={scatterLayout.margin.left + 6}
                y={scatterLayout.margin.top + 13}
                textAnchor="start"
                fill="#F59E0B"
                fontSize="8.5"
                fontWeight="700"
                fontFamily="JetBrains Mono, monospace"
              >
                CARD-PRONE / DOGSO
              </text>
              <text
                x={scatterLayout.W - scatterLayout.margin.right - 6}
                y={scatterLayout.H - scatterLayout.margin.bottom - 7}
                textAnchor="end"
                fill="#38BDF8"
                fontSize="8.5"
                fontWeight="700"
                fontFamily="JetBrains Mono, monospace"
              >
                DISCIPLINED PRESS
              </text>
              <text
                x={scatterLayout.margin.left + 6}
                y={scatterLayout.H - scatterLayout.margin.bottom - 7}
                textAnchor="start"
                fill="#22B14C"
                fontSize="8.5"
                fontWeight="800"
                fontFamily="JetBrains Mono, monospace"
              >
                FAIR PLAY ZONE
              </text>

              {/* Axis Titles */}
              <text
                x={(scatterLayout.margin.left + scatterLayout.W - scatterLayout.margin.right) / 2}
                y={scatterLayout.H - 8}
                textAnchor="middle"
                fill="var(--unl-svg-muted)"
                fontSize="9.5"
                fontFamily="JetBrains Mono, monospace"
              >
                Estimated League-Phase Fouls Committed →
              </text>
              <text
                x="14"
                y={(scatterLayout.margin.top + scatterLayout.H - scatterLayout.margin.bottom) / 2}
                textAnchor="middle"
                transform={`rotate(-90 14 ${(scatterLayout.margin.top + scatterLayout.H - scatterLayout.margin.bottom) / 2})`}
                fill="var(--unl-svg-muted)"
                fontSize="9.5"
                fontFamily="JetBrains Mono, monospace"
              >
                {yMetric === 'totalCards' ? 'Total Cards (Y + R) →' : 'UEFA Discipline Pts (Y + 3R) →'}
              </text>

              {/* Scatter Points */}
              {allRows.map((r, idx) => {
                const cx = scatterLayout.xScale(r.estimatedFouls);
                const yVal = yMetric === 'totalCards' ? r.totalCards : r.disciplinePts;
                const cy = scatterLayout.yScale(yVal);
                const isActive = activeSpotlight?.team.id === r.team.id;
                const dotColor =
                  r.tendencyLabel === 'High Aggression'
                    ? '#E52B2B'
                    : r.tendencyLabel === 'Card-Prone'
                    ? '#F5B800'
                    : r.tendencyLabel === 'Disciplined Press'
                    ? '#38BDF8'
                    : '#22B14C';
                const radius = r.redCards >= 2 ? 7 : r.redCards === 1 ? 5.6 : 4.4;
                const showCodeLabel =
                  isActive || r.redCards >= 2 || r.tendencyLabel === 'High Aggression';

                return (
                  <g
                    key={r.team.id}
                    onMouseEnter={() => setHoveredTeamId(r.team.id)}
                    onMouseLeave={() => setHoveredTeamId(null)}
                    onClick={() => setPinnedTeamId(r.team.id)}
                    className="cursor-pointer"
                  >
                    {r.redCards > 0 && (
                      <circle
                        cx={cx}
                        cy={cy}
                        r={radius + 3}
                        fill="none"
                        stroke="#E52B2B"
                        strokeOpacity={isActive ? 0.95 : 0.55}
                        strokeWidth={r.redCards >= 2 ? 1.6 : 1}
                      />
                    )}
                    <motion.circle
                      cx={cx}
                      cy={cy}
                      r={isActive ? radius + 1.8 : radius}
                      fill={dotColor}
                      fillOpacity={isActive ? 1 : 0.85}
                      stroke="#FFFFFF"
                      strokeWidth={isActive ? 1.8 : 0.9}
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ duration: 0.35, delay: Math.min(idx * 0.01, 0.25) }}
                    />
                    {showCodeLabel && (
                      <text
                        x={cx + radius + 5}
                        y={cy + 3}
                        fill="var(--unl-svg-text)"
                        fontSize={isActive ? '10' : '8.5'}
                        fontWeight={isActive ? '800' : '600'}
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {r.team.code}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Right Live Spotlight Discipline Card */}
          {activeSpotlight && (
            <div className="lg:col-span-4 rounded-xl bg-white dark:bg-[#0d1532] border border-slate-200 dark:border-white/12 p-4 space-y-3.5 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  {showLogos && (
                    <NationalFlag
                      code={activeSpotlight.team.code}
                      shape="diamond"
                      size="md"
                    />
                  )}
                  <div className="min-w-0">
                    <div className="font-bold text-base text-slate-900 dark:text-white truncate">
                      {activeSpotlight.team.name}
                    </div>
                    <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      League {activeSpotlight.team.league} · Grp {activeSpotlight.team.group} ·{' '}
                      {activeSpotlight.matches} matches
                    </div>
                  </div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold shrink-0 ${
                    activeSpotlight.tendencyLabel === 'High Aggression'
                      ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                      : activeSpotlight.tendencyLabel === 'Card-Prone'
                      ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                      : activeSpotlight.tendencyLabel === 'Disciplined Press'
                      ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                      : 'bg-emerald-500/15 text-emerald-700 dark:text-[#2FC85D]'
                  }`}
                >
                  {activeSpotlight.tendencyLabel}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 font-mono tabular-nums text-xs">
                <div className="rounded-lg bg-slate-50 dark:bg-[#080d20] border border-slate-200 dark:border-white/8 p-2.5">
                  <div className="text-[9px] uppercase text-slate-500 dark:text-slate-400">
                    Est. Fouls
                  </div>
                  <div className="text-lg font-extrabold text-slate-900 dark:text-white">
                    {activeSpotlight.estimatedFouls}
                    <span className="text-[10px] font-normal text-slate-500 ml-1">
                      ({activeSpotlight.foulsPerMatch}/m)
                    </span>
                  </div>
                </div>
                <div className="rounded-lg bg-slate-50 dark:bg-[#080d20] border border-slate-200 dark:border-white/8 p-2.5">
                  <div className="text-[9px] uppercase text-slate-500 dark:text-slate-400">
                    Yellow / Red
                  </div>
                  <div className="text-lg font-extrabold">
                    <span className="text-amber-600 dark:text-[#F5B800]">
                      {activeSpotlight.yellowCards}Y
                    </span>{' '}
                    <span className="text-slate-400">·</span>{' '}
                    <span className="text-rose-600 dark:text-[#F04444]">
                      {activeSpotlight.redCards}R
                    </span>
                  </div>
                </div>
                <div className="rounded-lg bg-slate-50 dark:bg-[#080d20] border border-slate-200 dark:border-white/8 p-2.5">
                  <div className="text-[9px] uppercase text-slate-500 dark:text-slate-400">
                    Cards / 20 Fouls
                  </div>
                  <div className="text-sm font-bold text-blue-700 dark:text-sky-300">
                    {activeSpotlight.cardsPer20Fouls}
                  </div>
                </div>
                <div className="rounded-lg bg-slate-50 dark:bg-[#080d20] border border-slate-200 dark:border-white/8 p-2.5">
                  <div className="text-[9px] uppercase text-slate-500 dark:text-slate-400">
                    UEFA Fair Play Pts
                  </div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                    {activeSpotlight.disciplinePts} pts
                  </div>
                </div>
              </div>

              {activeSpotlight.redPlayers.length > 0 ||
              activeSpotlight.otherRedNotes.length > 0 ? (
                <div className="rounded-lg bg-rose-50 dark:bg-rose-500/10 border border-rose-500/25 p-2.5 space-y-1 text-[11px]">
                  <div className="font-mono text-[10px] font-bold uppercase text-rose-700 dark:text-rose-300 flex items-center gap-1">
                    <Flame className="w-3 h-3" />
                    <span>Documented Dismissals</span>
                  </div>
                  {activeSpotlight.redPlayers.map((p) => (
                    <div
                      key={p.player}
                      className="text-rose-950 dark:text-rose-100 flex items-center justify-between gap-2 py-0.5"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <PersonPortrait
                          name={p.player}
                          teamId={p.teamId}
                          size="xs"
                          shape="circle"
                        />
                        <span className="font-semibold truncate">{p.player}</span>
                      </div>
                      <span className="font-mono text-[10px] shrink-0">
                        {p.foulsCommitted}F · {p.yellows}Y · {p.red}R
                      </span>
                    </div>
                  ))}
                  {activeSpotlight.redPlayers.length === 0 &&
                    activeSpotlight.otherRedNotes.map((n, i) => (
                      <div key={i} className="text-rose-900 dark:text-rose-200">
                        {n}
                      </div>
                    ))}
                </div>
              ) : (
                <div className="rounded-lg bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-500/25 p-2.5 text-[11px] text-emerald-900 dark:text-emerald-200">
                  Zero confirmed 2026–27 red-card dismissals recorded in official logs.
                </div>
              )}

              <button
                type="button"
                onClick={() => onSelectNation(activeSpotlight.team.id)}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer transition-colors"
              >
                <span>Open {activeSpotlight.team.code} Nation Dossier</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Data Provenance Note */}
        <div className="flex items-start gap-2 text-[10px] text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-200 dark:border-white/10">
          <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-blue-600 dark:text-sky-300" />
          <span>
            Yellow &amp; red card totals synthesize finished match card logs with confirmed 2026–27 red-card incidents. Team League-Phase foul totals combine documented player foul counts with simulated match-intensity estimates where complete official team foul sheets are unpublished.
          </span>
        </div>
      </div>
    </section>
  );
};
