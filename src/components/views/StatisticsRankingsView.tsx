import React, { useMemo, useState } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import {
  AlertTriangle,
  Activity,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Award,
  BarChart3,
  CloudRain,
  Crosshair,
  Eye,
  EyeOff,
  Flame,
  Home,
  Scale,
  Shield,
  TrendingUp,
} from 'lucide-react';
import {
  FixtureMatch,
  GroupId,
  GroupStandingRow,
  HistoricalPerformanceCycle,
  InternationalPlayer,
  InternationalStadium,
  KnockoutTie,
  LeagueId,
  NationalTeam,
  SimulationProbability,
} from '../../types/competition';
import { compareCrossGroupRows } from '../../engine/standingsEngine';
import { disciplinaryStats, DisciplinarySortOrder } from '../../engine/statsEngine';
import { getNationalTeamColors } from '../../data/nationalTeamColors';
import {
  CONFIRMED_RED_CARD_INCIDENTS,
  NOTABLE_TWO_ASSIST_PROVIDERS,
  OFFICIAL_2026_TOP_ASSISTS,
  OFFICIAL_2026_TOP_SCORERS,
  OFFICIAL_LEAGUE_A_TEAM_GOALS,
  OTHER_CONFIRMED_RED_PLAYERS,
  RED_CARD_FOUL_LEADERS,
} from '../../data/tournamentAnalyticsData';
import { NationalFlag } from '../shared/NationalFlag';
import { PersonPortrait } from '../shared/PersonPortrait';
import { LeagueDiamondBadge } from '../shared/NationsBrand';
import { UefaTopScorerPoster } from '../shared/UefaBroadcastSuite';
import { MatchWeatherLab } from '../statistics/MatchWeatherLab';
import { NationStreaksSection } from '../statistics/NationStreaksSection';
import { PerformanceTrendChart } from '../statistics/PerformanceTrendChart';
import { TeamDisciplineAnalytics } from '../statistics/TeamDisciplineAnalytics';
import { TournamentRecordsSection } from '../statistics/TournamentRecordsSection';
import {
  AllTimeH2HSection,
  HistoricalSeasonsArchiveSection,
  ManagerLegacyHallOfFameSection,
  MatchdayHeatmapD3Section,
  ProLab16ModulesSection,
  RecentFormWdlSection,
  RoadToFinalD3Section,
  SeasonHistoryTitlesSection,
} from '../statistics/AdvancedAnalyticsVisualizers';
import { PitchHeatmapOverlay } from '../shared/PitchHeatmapOverlay';
import { RefereeAnalyticsView } from './RefereeAnalyticsView';
import { TeamOfTournamentBuilder } from '../statistics/TeamOfTournamentBuilder';
import { HistoricalPerformanceWidget } from '../statistics/HistoricalPerformanceWidget';
import { H2HHeatmapD3 } from '../statistics/H2HHeatmapD3';
import { useDisplayPreferences } from '../../context/DisplayPreferencesContext';

export type AnalyticsCategory =
  | 'all'
  | 'historical-perf'
  | 'tott'
  | 'records'
  | 'h2h'
  | 'h2h-heatmap'
  | 'prolab'
  | 'roadtofinal'
  | 'form'
  | 'streaks'
  | 'heatmap'
  | 'discipline'
  | 'tactical'
  | 'scoring'
  | 'titles'
  | 'managers'
  | 'archive';

const ANALYTICS_CATEGORIES: Array<{ id: AnalyticsCategory; label: string }> = [
  { id: 'all', label: 'All Analytics' },
  { id: 'historical-perf', label: 'Historical Performance' },
  { id: 'tott', label: 'Team of the Tournament & Finals Awards' },
  { id: 'records', label: 'Tournament Records' },
  { id: 'h2h', label: 'All-Time H2H' },
  { id: 'h2h-heatmap', label: 'H2H Heatmap (D3)' },
  { id: 'prolab', label: '16 Pro Lab Modules' },
  { id: 'roadtofinal', label: 'Road to Final (D3)' },
  { id: 'form', label: 'Recent Form (W-D-L)' },
  { id: 'streaks', label: 'Nation Streaks' },
  { id: 'heatmap', label: 'Matchday Heatmap (D3)' },
  { id: 'discipline', label: 'Disciplinary Record' },
  { id: 'tactical', label: 'Tactical & Power' },
  { id: 'scoring', label: 'Matchday Scoring' },
  { id: 'titles', label: 'Season History & Titles' },
  { id: 'managers', label: 'Manager Legacy & Hall of Fame' },
  { id: 'archive', label: 'Historical Seasons Archive' },
];

interface StatisticsRankingsViewProps {
  teams: NationalTeam[];
  fixtures: FixtureMatch[];
  standings: Record<GroupId, GroupStandingRow[]>;
  players: InternationalPlayer[];
  stadiums: InternationalStadium[];
  titleOdds: SimulationProbability[];
  quarterFinals?: KnockoutTie[];
  semiFinals?: KnockoutTie[];
  finalTie?: KnockoutTie | null;
  simulatedCycles?: HistoricalPerformanceCycle[];
  onSimulateKnockouts?: () => void;
  isSimulating?: boolean;
  onSelectNation: (teamId: string) => void;
  onOpenMatchInCentre?: (fixtureId: string, refereeName?: string) => void;
  onNavigateSection?: (section: 'quarterfinals' | 'modules' | 'history') => void;
}

export const StatisticsRankingsView: React.FC<StatisticsRankingsViewProps> = ({
  teams,
  fixtures,
  standings,
  players,
  stadiums,
  titleOdds,
  quarterFinals = [],
  semiFinals = [],
  finalTie = null,
  simulatedCycles = [],
  onSimulateKnockouts,
  isSimulating = false,
  onSelectNation,
  onOpenMatchInCentre,
  onNavigateSection,
}) => {
  const { showLogos, toggleShowLogos } = useDisplayPreferences();
  const [statsSubTab, setStatsSubTab] = useState<'overview' | 'referee'>('overview');
  const [d3ContainerReady, setD3ContainerReady] = useState(false);
  const [leagueFilter, setLeagueFilter] = useState<'ALL' | LeagueId>('ALL');
  const [selectedNationId, setSelectedNationId] = useState<string>('ALL');
  const [analyticsCategory, setAnalyticsCategory] = useState<AnalyticsCategory>('all');
  const [scorerMode, setScorerMode] = useState<'cycle2026' | 'allTime'>('cycle2026');
  const [disciplineTab, setDisciplineTab] = useState<'incidents' | 'fouls'>('incidents');
  const [mostDisciplinedSort, setMostDisciplinedSort] =
    useState<DisciplinarySortOrder>('redCardsAsc');
  const [mostDisciplinedLimit, setMostDisciplinedLimit] = useState<'top12' | 'all'>('top12');
  const [heatmapOverlayOpen, setHeatmapOverlayOpen] = useState(false);
  const [heatmapTeamId, setHeatmapTeamId] = useState<string>('');

  React.useEffect(() => {
    if (statsSubTab !== 'overview') {
      setD3ContainerReady(false);
      return;
    }
    const rafId = window.requestAnimationFrame(() => {
      setD3ContainerReady(true);
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [statsSubTab, analyticsCategory]);

  const showCat = (cat: Exclude<AnalyticsCategory, 'all'>) =>
    analyticsCategory === 'all' || analyticsCategory === cat;

  const finished = useMemo(
    () => fixtures.filter((f) => f.status === 'finished'),
    [fixtures]
  );
  const hasSimulatedScores = useMemo(
    () => finished.some((f) => f.isSimulated || f.dataOrigin !== 'official'),
    [finished]
  );

  // 1. Article 19 Overall Competition Rankings (1–54)
  const overallRankings = useMemo(() => {
    const ordered: Array<{ rank: number; row: GroupStandingRow }> = [];
    const tiers: Array<{ groups: GroupId[] }> = [
      { groups: ['A1', 'A2', 'A3', 'A4'] },
      { groups: ['B1', 'B2', 'B3', 'B4'] },
      { groups: ['C1', 'C2', 'C3', 'C4'] },
      { groups: ['D1', 'D2'] },
    ];

    let rank = 1;
    for (const tier of tiers) {
      const maxPos = 4;
      for (let pos = 0; pos < maxPos; pos++) {
        const slice = tier.groups
          .map((gid) => standings[gid][pos])
          .filter((r): r is GroupStandingRow => Boolean(r))
          .sort(compareCrossGroupRows);
        for (const r of slice) {
          ordered.push({ rank: rank++, row: r });
        }
      }
    }
    return ordered;
  }, [standings]);

  // 2. League Scoring Rates
  const leagueScoring = useMemo(() => {
    return (['A', 'B', 'C', 'D'] as LeagueId[]).map((lg) => {
      const matches = finished.filter((f) => f.league === lg);
      const goals = matches.reduce((s, f) => s + (f.homeScore ?? 0) + (f.awayScore ?? 0), 0);
      const avg = matches.length > 0 ? Number((goals / matches.length).toFixed(2)) : 0;
      return { league: lg, matches: matches.length, goals, avg };
    });
  }, [finished]);

  // 5. xG Over/Under-Performance per team
  const teamXgStats = useMemo(() => {
    const map = new Map<
      string,
      { team: NationalTeam; goals: number; xg: number; conceded: number; xga: number; matches: number }
    >();
    for (const t of teams) {
      map.set(t.id, { team: t, goals: 0, xg: 0, conceded: 0, xga: 0, matches: 0 });
    }
    for (const fx of finished) {
      const h = map.get(fx.homeTeamId);
      const a = map.get(fx.awayTeamId);
      if (!h || !a) continue;
      h.matches += 1;
      a.matches += 1;
      h.goals += fx.homeScore ?? 0;
      a.goals += fx.awayScore ?? 0;
      h.conceded += fx.awayScore ?? 0;
      a.conceded += fx.homeScore ?? 0;
      if (fx.stats) {
        h.xg += fx.stats.homeXg;
        a.xg += fx.stats.awayXg;
        h.xga += fx.stats.awayXg;
        a.xga += fx.stats.homeXg;
      }
    }
    return Array.from(map.values());
  }, [teams, finished]);

  const xgLeaders = useMemo(
    () =>
      [...teamXgStats]
        .filter((r) => r.matches > 0)
        .sort((a, b) => b.goals - b.xg - (a.goals - a.xg))
        .slice(0, 8),
    [teamXgStats]
  );

  // 6. Home vs Away Splits (Top 8 by combined pts)
  const homeAwaySplits = useMemo(() => {
    const rows = Object.values(standings).flat();
    return rows
      .sort((a, b) => b.points - a.points || b.goalDifference - a.goalDifference)
      .slice(0, 8);
  }, [standings]);

  // 8. Most Disciplined & Fair Play Rankings (powered by disciplinaryStats)
  const mostDisciplinedRows = useMemo(
    () =>
      disciplinaryStats(fixtures, teams, {
        leagueFilter,
        sortBy: mostDisciplinedSort,
      }),
    [fixtures, teams, leagueFilter, mostDisciplinedSort]
  );

  const displayedMostDisciplinedRows = useMemo(
    () =>
      mostDisciplinedLimit === 'top12'
        ? mostDisciplinedRows.slice(0, 12)
        : mostDisciplinedRows,
    [mostDisciplinedRows, mostDisciplinedLimit]
  );

  const fairPlayLeaders = useMemo(
    () =>
      disciplinaryStats(fixtures, teams, {
        leagueFilter: 'ALL',
        sortBy: 'disciplinePointsAsc',
        includeUnplayed: false,
      }).slice(0, 8),
    [fixtures, teams]
  );

  // 10. Weather & Surface Venue Analytics
  const weatherSurfaceStats = useMemo(() => {
    const byCond = new Map<string, { count: number; avgGoals: number; avgWin: number }>();
    for (const s of stadiums) {
      const k = s.weatherSim.condition;
      const cur = byCond.get(k) ?? { count: 0, avgGoals: 0, avgWin: 0 };
      cur.count += 1;
      cur.avgGoals += s.goalsPerMatch;
      cur.avgWin += s.homeWinRatePct;
      byCond.set(k, cur);
    }
    return Array.from(byCond.entries()).map(([condition, val]) => ({
      condition,
      venues: val.count,
      goalsPerMatch: (val.avgGoals / val.count).toFixed(2),
      homeWinPct: Math.round(val.avgWin / val.count),
    }));
  }, [stadiums]);

  const topScorers = useMemo(
    () => [...players].sort((a, b) => b.unlGoals - a.unlGoals || b.unlAssists - a.unlAssists).slice(0, 8),
    [players]
  );

  const officialScorerRankByName = useMemo(() => {
    const map = new Map<string, number>();
    OFFICIAL_2026_TOP_SCORERS.forEach((row, idx) => {
      map.set(row.player, idx);
    });
    return map;
  }, []);

  const cycle2026Scorers = useMemo(
    () =>
      [...players]
        .filter((p) => (p.cycle2026Goals ?? 0) > 0)
        .sort((a, b) => {
          const orderA = officialScorerRankByName.get(a.name);
          const orderB = officialScorerRankByName.get(b.name);
          if (orderA !== undefined && orderB !== undefined) return orderA - orderB;
          if (orderA !== undefined) return -1;
          if (orderB !== undefined) return 1;
          return (
            (b.cycle2026Goals ?? 0) - (a.cycle2026Goals ?? 0) ||
            (b.cycle2026Assists ?? 0) - (a.cycle2026Assists ?? 0) ||
            a.name.localeCompare(b.name)
          );
        })
        .slice(0, 11),
    [players, officialScorerRankByName]
  );

  const cycle2026ScorerRankById = useMemo(() => {
    const map = new Map<string, number>();
    let currentRank = 1;
    cycle2026Scorers.forEach((p, idx) => {
      if (idx > 0 && (p.cycle2026Goals ?? 0) < (cycle2026Scorers[idx - 1].cycle2026Goals ?? 0)) {
        currentRank = idx + 1;
      }
      map.set(p.id, currentRank);
    });
    return map;
  }, [cycle2026Scorers]);

  const cycle2026Assists = OFFICIAL_2026_TOP_ASSISTS;

  const hatTrickScorers = useMemo(
    () => players.filter((p) => Boolean(p.hatTrickNote)),
    [players]
  );

  const visibleRankings = overallRankings.filter((item) => {
    const matchLeague = leagueFilter === 'ALL' ? true : item.row.team.league === leagueFilter;
    const matchNation =
      selectedNationId === 'ALL' ? true : item.row.team.id === selectedNationId;
    return matchLeague && matchNation;
  });

  const sortedTeamsAlphabetical = useMemo(
    () => [...teams].sort((a, b) => a.name.localeCompare(b.name)),
    [teams]
  );

  const selectedNation = useMemo(
    () => (selectedNationId === 'ALL' ? null : teams.find((t) => t.id === selectedNationId) ?? null),
    [teams, selectedNationId]
  );

  const leagueATeams = teams.filter((t) => t.league === 'A');

  const topAttackTeam = [...teamXgStats].sort((a, b) => b.goals - a.goals)[0];
  const topDefenseTeam = [...teamXgStats].filter((r) => r.matches > 0).sort((a, b) => a.conceded - b.conceded)[0];
  const topPossessionTeam = [...teams].sort((a, b) => b.tactical.possession - a.tactical.possession)[0];
  const topGoals = finished.reduce((s, f) => s + (f.homeScore ?? 0) + (f.awayScore ?? 0), 0);

  const longestUnbeatenLeader = useMemo(() => {
    const ordered = [...finished]
      .filter((f) => f.homeScore !== null && f.awayScore !== null)
      .sort((a, b) => a.date.localeCompare(b.date) || a.matchday - b.matchday);
    const cur = new Map<string, number>();
    const best = new Map<string, number>();
    for (const fx of ordered) {
      if (fx.homeScore === null || fx.awayScore === null) continue;
      const hCur = cur.get(fx.homeTeamId) ?? 0;
      const aCur = cur.get(fx.awayTeamId) ?? 0;
      if (fx.homeScore >= fx.awayScore) {
        const nextH = hCur + 1;
        cur.set(fx.homeTeamId, nextH);
        best.set(fx.homeTeamId, Math.max(best.get(fx.homeTeamId) ?? 0, nextH));
      } else {
        cur.set(fx.homeTeamId, 0);
      }
      if (fx.awayScore >= fx.homeScore) {
        const nextA = aCur + 1;
        cur.set(fx.awayTeamId, nextA);
        best.set(fx.awayTeamId, Math.max(best.get(fx.awayTeamId) ?? 0, nextA));
      } else {
        cur.set(fx.awayTeamId, 0);
      }
    }
    let leaderTeam = teams[0];
    let maxRun = 0;
    for (const t of teams) {
      const val = best.get(t.id) ?? 0;
      if (val > maxRun) {
        maxRun = val;
        leaderTeam = t;
      }
    }
    return { team: leaderTeam, run: maxRun };
  }, [finished, teams]);

  const biggestWinHighlight = useMemo(() => {
    const sorted = [...finished]
      .filter((f) => f.homeScore !== null && f.awayScore !== null)
      .sort(
        (a, b) =>
          Math.abs((b.homeScore ?? 0) - (b.awayScore ?? 0)) -
          Math.abs((a.homeScore ?? 0) - (a.awayScore ?? 0))
      );
    const fx = sorted[0];
    if (!fx) return { margin: 4, label: 'Portugal · 2 UNL Titles' };
    const h = teams.find((t) => t.id === fx.homeTeamId);
    const a = teams.find((t) => t.id === fx.awayTeamId);
    const margin = Math.abs((fx.homeScore ?? 0) - (fx.awayScore ?? 0));
    return {
      margin,
      label: `${h?.code ?? ''} ${fx.homeScore}–${fx.awayScore} ${a?.code ?? ''}`,
    };
  }, [finished, teams]);

  return (
    <div className="space-y-6">
      <div className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
              Statistics, Article 19 Rankings &amp; Match Weather Lab
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              Full 54-association standings, D3 visual analytics, H2H comparator, 16 Pro Lab modules, manager legacy &amp; historical archive
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="tablist"
              aria-label="Statistics section tabs"
              className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12"
            >
              <button
                type="button"
                role="tab"
                aria-selected={statsSubTab === 'overview'}
                data-testid="stats-overview-tab"
                onClick={() => setStatsSubTab('overview')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                  statsSubTab === 'overview'
                    ? 'unl-active-tab text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Tournament Stats</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={statsSubTab === 'referee'}
                data-testid="stats-referee-analytics-tab"
                onClick={() => setStatsSubTab('referee')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                  statsSubTab === 'referee'
                    ? 'unl-active-tab text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Scale className="w-3.5 h-3.5" />
                <span>Referee Analytics</span>
              </button>
            </div>

            {statsSubTab === 'overview' && (
              <>
                <select
                  aria-label="Filter analytics by nation"
                  value={selectedNationId}
                  onChange={(e) => setSelectedNationId(e.target.value)}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-[#0a1024] border border-slate-300 dark:border-white/15 text-slate-800 dark:text-white cursor-pointer"
                >
                  <option value="ALL">All nations</option>
                  {sortedTeamsAlphabetical.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.code} · League {t.league})
                    </option>
                  ))}
                </select>

                {(['ALL', 'A', 'B', 'C', 'D'] as const).map((lg) => (
                  <button
                    key={lg}
                    type="button"
                    onClick={() => setLeagueFilter(lg)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      leagueFilter === lg
                        ? 'unl-active-tab text-white'
                        : 'bg-slate-100 dark:bg-[#0a1024] border border-slate-300 dark:border-white/12 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {lg === 'ALL' ? 'All 54 Nations' : `League ${lg}`}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={toggleShowLogos}
                  aria-pressed={!showLogos}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    showLogos
                      ? 'bg-slate-100 dark:bg-[#0a1024] border-slate-300 dark:border-white/12 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      : 'bg-sky-50 dark:bg-sky-500/15 border-sky-500/40 text-sky-700 dark:text-sky-200'
                  }`}
                >
                  {showLogos ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  <span>{showLogos ? 'Hide Logos' : 'Show Logos'}</span>
                </button>
              </>
            )}
          </div>
        </div>

        {statsSubTab === 'overview' && (
          <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-white/10">
            {/* Headline Benchmark Quick-Jump Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => setAnalyticsCategory('scoring')}
                className={`rounded-xl border p-3 text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                  analyticsCategory === 'scoring'
                    ? 'border-emerald-500 bg-emerald-500/10'
                    : 'bg-slate-50 dark:bg-[#0a1024] border-slate-200 dark:border-white/10 hover:border-emerald-400'
                }`}
              >
                <div>
                  <div className="text-[11px] font-semibold text-emerald-700 dark:text-[#2FC85D]">
                    Most Goals Scored
                  </div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                    {topAttackTeam ? `${topAttackTeam.team.name} (${topAttackTeam.goals} GF)` : 'Scoring Leaders'}
                  </div>
                </div>
                <span className="font-mono text-lg font-extrabold text-emerald-700 dark:text-[#2FC85D] tabular-nums">
                  {topAttackTeam?.goals ?? topGoals}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setAnalyticsCategory('streaks')}
                className={`rounded-xl border p-3 text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                  analyticsCategory === 'streaks' || analyticsCategory === 'form'
                    ? 'border-blue-500 bg-blue-500/10'
                    : 'bg-slate-50 dark:bg-[#0a1024] border-slate-200 dark:border-white/10 hover:border-blue-400'
                }`}
              >
                <div>
                  <div className="text-[11px] font-semibold text-blue-700 dark:text-sky-300">
                    Longest Unbeaten Runs
                  </div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                    {longestUnbeatenLeader.team.name} ({longestUnbeatenLeader.run} Matches) · ESP 12 All-Time
                  </div>
                </div>
                <span className="font-mono text-lg font-extrabold text-blue-700 dark:text-sky-300 tabular-nums">
                  {longestUnbeatenLeader.run}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setAnalyticsCategory('titles')}
                className={`rounded-xl border p-3 text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                  analyticsCategory === 'titles'
                    ? 'border-amber-500 bg-amber-500/10'
                    : 'bg-slate-50 dark:bg-[#0a1024] border-slate-200 dark:border-white/10 hover:border-amber-400'
                }`}
              >
                <div>
                  <div className="text-[11px] font-semibold text-amber-600 dark:text-[#F5B800]">
                    Titles &amp; Biggest Wins
                  </div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                    Portugal (2 Titles) · {biggestWinHighlight.label}
                  </div>
                </div>
                <span className="font-mono text-lg font-extrabold text-amber-600 dark:text-[#F5B800] tabular-nums">
                  +{biggestWinHighlight.margin}
                </span>
              </button>
            </div>

            {/* 13 Interactive Analytics Navigation Filter Tabs */}
            <div
              role="tablist"
              aria-label="Analytics category filter"
              className="flex flex-wrap items-center gap-1.5"
            >
              {ANALYTICS_CATEGORIES.map((cat) => {
                const active = analyticsCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setAnalyticsCategory(cat.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'unl-active-tab text-white shadow-sm'
                        : 'bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:border-blue-400'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            {selectedNation && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-blue-50 dark:bg-sky-500/10 border border-blue-200 dark:border-sky-400/30 px-3.5 py-2 text-xs">
                <div className="flex items-center gap-2">
                  {showLogos && <NationalFlag code={selectedNation.code} shape="diamond" size="sm" />}
                  <span className="font-bold text-slate-900 dark:text-white">
                    Focused Nation: {selectedNation.name}
                  </span>
                  <span className="font-mono text-slate-600 dark:text-slate-300">
                    League {selectedNation.league} · Group {selectedNation.group} · Elo {selectedNation.eloRating} · Coach: {selectedNation.manager}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectNation(selectedNation.id)}
                    className="px-2.5 py-1 rounded-lg bg-blue-600 text-white font-semibold cursor-pointer"
                  >
                    Open Nation Hub
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedNationId('ALL')}
                    className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#0a1024] border border-slate-300 dark:border-white/15 text-slate-700 dark:text-slate-200 font-semibold cursor-pointer"
                  >
                    All nations
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {statsSubTab === 'referee' ? (
        <RefereeAnalyticsView
          fixtures={fixtures}
          onSelectNation={onSelectNation}
          onOpenMatchInCentre={onOpenMatchInCentre}
          embedded
        />
      ) : (
        <>
      {/* UEFA Team Stats & Player Stats Leader Cards + Simulated Breakdowns */}
      {showCat('scoring') && (
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Team Stats Leaders</h2>
            <span
              className={`font-mono text-[10px] px-2 py-0.5 rounded font-semibold ${
                hasSimulatedScores
                  ? 'bg-amber-500/15 text-amber-700 dark:text-amber-200'
                  : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
              }`}
            >
              {hasSimulatedScores ? 'CUSTOM / SIMULATED' : 'OFFICIAL · 17 NOV 2026'}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {topAttackTeam && (
              <motion.button
                type="button"
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onSelectNation(topAttackTeam.team.id)}
                className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3.5 text-left hover:border-blue-400 dark:hover:border-sky-400/50 cursor-pointer"
              >
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Most Goals Scored</div>
                <div className="font-mono text-2xl font-bold text-emerald-700 dark:text-[#2FC85D] mt-1">
                  {topAttackTeam.goals}
                </div>
                <div className="flex items-center gap-2 mt-2">
                  {showLogos && <NationalFlag code={topAttackTeam.team.code} shape="diamond" size="sm" />}
                  <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                    {topAttackTeam.team.name}
                  </span>
                </div>
              </motion.button>
            )}
            {topPossessionTeam && (
              <motion.button
                type="button"
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onSelectNation(topPossessionTeam.id)}
                className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3.5 text-left hover:border-blue-400 dark:hover:border-sky-400/50 cursor-pointer"
              >
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Possession Control</div>
                <div className="font-mono text-2xl font-bold text-blue-700 dark:text-sky-300 mt-1">
                  {topPossessionTeam.tactical.possession}%
                </div>
                <div className="flex items-center gap-2 mt-2">
                  {showLogos && <NationalFlag code={topPossessionTeam.code} shape="diamond" size="sm" />}
                  <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                    {topPossessionTeam.name}
                  </span>
                </div>
              </motion.button>
            )}
            {topDefenseTeam && (
              <motion.button
                type="button"
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onSelectNation(topDefenseTeam.team.id)}
                className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3.5 text-left hover:border-blue-400 dark:hover:border-sky-400/50 cursor-pointer"
              >
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Fewest Conceded</div>
                <div className="font-mono text-2xl font-bold text-amber-600 dark:text-[#F5B800] mt-1">
                  {topDefenseTeam.conceded}
                </div>
                <div className="flex items-center gap-2 mt-2">
                  {showLogos && <NationalFlag code={topDefenseTeam.team.code} shape="diamond" size="sm" />}
                  <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                    {topDefenseTeam.team.name}
                  </span>
                </div>
              </motion.button>
            )}
          </div>
        </div>

        <div className="lg:col-span-6 unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Goals &amp; Goalkeepers Breakdown
            </h2>
            <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-sky-500/15 text-blue-700 dark:text-sky-200 font-semibold">
              OFFICIAL TOTALS · EST. SPLITS
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Total Goals</div>
              <div className="font-mono text-xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                {topGoals}
              </div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400">{finished.length} matches</div>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Open Play Est.</div>
              <div className="font-mono text-xl font-bold text-blue-700 dark:text-sky-300 mt-1 tabular-nums">
                {Math.round(topGoals * 0.72)}
              </div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400">72% share</div>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Set Pieces Est.</div>
              <div className="font-mono text-xl font-bold text-amber-600 dark:text-[#F5B800] mt-1 tabular-nums">
                {Math.round(topGoals * 0.28)}
              </div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400">28% share</div>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Clean Sheets Est.</div>
              <div className="font-mono text-xl font-bold text-emerald-700 dark:text-[#2FC85D] mt-1 tabular-nums">
                {Object.values(standings).flat().reduce((s, r) => s + r.cleanSheets, 0)}
              </div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400">All 54 keepers</div>
            </div>
          </div>
        </div>
      </section>
      )}

      {/* Historical Performance Widget (Previous Simulated Years & Archived Cycles) */}
      {showCat('historical-perf') && (
        <HistoricalPerformanceWidget
          teams={teams}
          simulatedCycles={simulatedCycles}
          onSelectNation={onSelectNation}
          onSimulateKnockouts={onSimulateKnockouts}
          isSimulating={isSimulating}
        />
      )}

      {/* Interactive D3 Match Weather Lab */}
      {showCat('tactical') &&
        (d3ContainerReady ? (
          <MatchWeatherLab fixtures={fixtures} teams={teams} />
        ) : (
          <div className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-6 text-xs font-mono text-slate-500 dark:text-slate-400 animate-pulse">
            Preparing D3 Match Weather Lab...
          </div>
        ))}

      {/* Team Performance Trend: MD1–MD6 Points & Goal Difference */}
      {showCat('form') && (
        <PerformanceTrendChart
          teams={teams}
          fixtures={fixtures}
          standings={standings}
          leagueFilter={leagueFilter}
          onSelectNation={onSelectNation}
        />
      )}

      {/* Recent Form (W-D-L) & Matchday Heatmap (D3) */}
      {showCat('form') && (
        <RecentFormWdlSection
          teams={teams}
          fixtures={fixtures}
          standings={standings}
          leagueFilter={leagueFilter}
          selectedNationId={selectedNationId}
          showLogos={showLogos}
          onSelectNation={onSelectNation}
        />
      )}

      {(showCat('streaks') || showCat('form')) && (
        <NationStreaksSection
          teams={teams}
          fixtures={fixtures}
          leagueFilter={leagueFilter}
          selectedNationId={selectedNationId}
          showLogos={showLogos}
          onSelectNation={onSelectNation}
        />
      )}

      {showCat('heatmap') &&
        (d3ContainerReady ? (
          <MatchdayHeatmapD3Section
            teams={teams}
            fixtures={fixtures}
            leagueFilter={leagueFilter}
            selectedNationId={selectedNationId}
            showLogos={showLogos}
            onSelectNation={onSelectNation}
            onOpenPitchHeatmap={() => setHeatmapOverlayOpen(true)}
          />
        ) : (
          <div className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-6 text-xs font-mono text-slate-500 dark:text-slate-400 animate-pulse">
            Preparing D3 Matchday Heatmap...
          </div>
        ))}

      {showCat('roadtofinal') &&
        (d3ContainerReady ? (
          <RoadToFinalD3Section
            teams={teams}
            quarterFinals={quarterFinals}
            semiFinals={semiFinals}
            finalTie={finalTie}
            titleOdds={titleOdds}
            selectedNationId={selectedNationId}
            onSelectNation={onSelectNation}
            onOpenQuarterfinals={onNavigateSection ? () => onNavigateSection('quarterfinals') : undefined}
          />
        ) : (
          <div className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-6 text-xs font-mono text-slate-500 dark:text-slate-400 animate-pulse">
            Preparing D3 Road to Final Tree...
          </div>
        ))}

      {showCat('h2h') && (
        <AllTimeH2HSection
          teams={teams}
          fixtures={fixtures}
          leagueFilter={leagueFilter}
          selectedNationId={selectedNationId}
          showLogos={showLogos}
          onSelectNation={onSelectNation}
          onOpenMatchInCentre={onOpenMatchInCentre ? (fid) => onOpenMatchInCentre(fid) : undefined}
        />
      )}

      {(showCat('h2h') || showCat('h2h-heatmap')) &&
        (d3ContainerReady ? (
          <H2HHeatmapD3
            teams={teams}
            fixtures={fixtures}
            selectedNationId={selectedNationId}
            showLogos={showLogos}
            onSelectNation={onSelectNation}
          />
        ) : (
          <div
            data-testid="stats-d3-loading-guard"
            className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-6 text-xs font-mono text-slate-500 dark:text-slate-400 animate-pulse"
          >
            Mounting D3 H2H Heatmap Canvas...
          </div>
        ))}

      {showCat('tott') && (
        <TeamOfTournamentBuilder
          teams={teams}
          players={players}
          onSelectNation={onSelectNation}
        />
      )}

      {showCat('prolab') && (
        <ProLab16ModulesSection
          teams={teams}
          players={players}
          fixtures={fixtures}
          standings={standings}
          onOpenFullModules={onNavigateSection ? () => onNavigateSection('modules') : undefined}
          onSelectNation={onSelectNation}
        />
      )}

      {/* Analytic 1 & 2: League Scoring Rates + Top UNL Scorers */}
      {showCat('scoring') && (
      <>
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-5 space-y-4">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-blue-600 dark:text-sky-300" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              1. League Scoring Rates &amp; Match Output
            </h2>
          </div>
          <div className="space-y-3">
            {leagueScoring.map((row) => (
              <div
                key={row.league}
                className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3.5 space-y-2"
              >
                <div className="flex items-center justify-between text-xs">
                  <LeagueDiamondBadge league={row.league} size="sm" />
                  <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    {row.goals} goals in {row.matches} matches ·{' '}
                    <strong className="text-slate-900 dark:text-white">{row.avg}/match</strong>
                  </span>
                </div>
                <div className="h-2 bg-slate-200 dark:bg-[#141d3c] rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-gradient-to-r from-[#2B8CE5] to-[#22B14C] rounded-full origin-left"
                    style={{ width: `${Math.min(100, (row.avg / 3.8) * 100)}%` }}
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-500 dark:text-[#F5B800]" />
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {scorerMode === 'cycle2026'
                  ? '2. 2026–27 Golden Boot, Assists & Hat-Tricks'
                  : '2. All-Time UNL Scorers & Playmakers'}
              </h2>
            </div>

            <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-[11px]">
              <button
                type="button"
                onClick={() => setScorerMode('cycle2026')}
                className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                  scorerMode === 'cycle2026'
                    ? 'unl-active-tab text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                2026–27 Official
              </button>
              <button
                type="button"
                onClick={() => setScorerMode('allTime')}
                className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                  scorerMode === 'allTime'
                    ? 'unl-active-tab text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                All-Time UNL
              </button>
            </div>
          </div>

          <AnimatePresence mode="wait">
          {scorerMode === 'cycle2026' ? (
            <motion.div
              key="cycle2026-panel"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              className="space-y-4"
            >
              {cycle2026Scorers[0] && (
                <div className="rounded-xl bg-gradient-to-r from-amber-500/15 via-amber-50/80 to-white dark:from-amber-500/15 dark:via-[#0a1024] dark:to-[#0a1024] border border-amber-500/35 dark:border-amber-400/35 px-3.5 py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <PersonPortrait
                      name={cycle2026Scorers[0].name}
                      teamId={cycle2026Scorers[0].teamId}
                      shirtNumber={cycle2026Scorers[0].shirtNumber}
                      isCaptain={cycle2026Scorers[0].isCaptain}
                      size="sm"
                      shape="circle"
                    />
                    {showLogos && <NationalFlag code={cycle2026Scorers[0].teamCode} shape="diamond" size="md" />}
                    <div className="min-w-0">
                      <div className="text-[10px] font-mono uppercase tracking-wider text-amber-700 dark:text-[#F5B800] font-semibold">
                        Golden Boot Leader · 17 Nov 2026
                      </div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {cycle2026Scorers[0].name} — {cycle2026Scorers[0].teamName}
                      </div>
                    </div>
                  </div>
                  <div className="font-mono text-xl font-bold text-amber-600 dark:text-[#F5B800] shrink-0">
                    {cycle2026Scorers[0].cycle2026Goals} goals
                  </div>
                </div>
              )}

              <div className="divide-y divide-slate-200 dark:divide-white/8 text-xs max-h-72 overflow-y-auto pr-1">
                {cycle2026Scorers.map((p, idx) => {
                  const displayRank = cycle2026ScorerRankById.get(p.id) ?? idx + 1;
                  const roleLabel =
                    p.position === 'FWD'
                      ? 'Forward'
                      : p.position === 'MID'
                        ? 'Midfielder'
                        : p.position === 'DEF'
                          ? 'Defender'
                          : 'Goalkeeper';
                  return (
                    <div key={p.id} className="py-2 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="font-mono text-slate-500 dark:text-slate-400 w-5 shrink-0">
                          {String(displayRank).padStart(2, '0')}
                        </span>
                        <PersonPortrait
                          name={p.name}
                          teamId={p.teamId}
                          shirtNumber={p.shirtNumber}
                          isCaptain={p.isCaptain}
                          size="xs"
                          shape="circle"
                        />
                        {showLogos && <NationalFlag code={p.teamCode} shape="diamond" size="xs" />}
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900 dark:text-white truncate">{p.name}</div>
                          <button
                            type="button"
                            onClick={() => onSelectNation(p.teamId)}
                            className="text-[11px] text-blue-700 dark:text-sky-300 hover:underline cursor-pointer text-left truncate block"
                          >
                            {p.teamName} · {roleLabel}
                          </button>
                        </div>
                      </div>
                      <div className="font-mono tabular-nums text-right shrink-0">
                        <span className="text-emerald-700 dark:text-[#2FC85D] font-bold">
                          {p.cycle2026Goals} G
                        </span>
                        {p.hatTrickNote && (
                          <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-200 font-semibold">
                            3×
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200 dark:border-white/10">
                <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3 space-y-2">
                  <div className="text-[11px] font-semibold text-blue-700 dark:text-sky-300">
                    Top Assists · League Phase (Official 1–10)
                  </div>
                  <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                    {cycle2026Assists.map((p) => (
                      <div key={`${p.rank}-${p.player}`} className="flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 text-slate-900 dark:text-white min-w-0">
                          <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 w-5 shrink-0">
                            {String(p.rank).padStart(2, '0')}
                          </span>
                          <PersonPortrait
                            name={p.player}
                            teamId={p.teamId}
                            size="xs"
                            shape="circle"
                          />
                          {showLogos && <NationalFlag code={p.teamCode} shape="diamond" size="xs" />}
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-900 dark:text-white truncate">
                              {p.player}
                            </div>
                            <button
                              type="button"
                              onClick={() => onSelectNation(p.teamId)}
                              className="text-[10px] text-blue-700 dark:text-sky-300 hover:underline cursor-pointer text-left truncate block"
                            >
                              {p.teamName}
                              {p.position ? ` · ${p.position}` : ''}
                            </button>
                          </div>
                        </div>
                        <span className="font-mono font-bold text-amber-600 dark:text-[#F5B800] shrink-0 ml-1">
                          {p.assists} A
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="pt-1.5 mt-1 border-t border-slate-200 dark:border-white/10 text-[10px] text-slate-600 dark:text-slate-400 leading-snug">
                    <strong className="text-slate-800 dark:text-slate-200">2 Assists:</strong>{' '}
                    {NOTABLE_TWO_ASSIST_PROVIDERS.map((n) => `${n.player} (${n.teamCode})`).join(', ')}
                  </div>
                </div>

                <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3 space-y-1.5">
                  <div className="text-[11px] font-semibold text-amber-600 dark:text-[#F5B800]">
                    2026–27 Hat-Tricks ({hatTrickScorers.length})
                  </div>
                  {hatTrickScorers.map((p) => (
                    <div key={p.id} className="text-[11px] leading-tight">
                      <span className="font-semibold text-slate-900 dark:text-white">{p.name}</span>{' '}
                      <span className="text-slate-600 dark:text-slate-400">
                        · {p.hatTrickNote?.replace('Hat-trick vs ', 'vs ')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="alltime-panel"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              className="divide-y divide-slate-200 dark:divide-white/8 text-xs"
            >
              {topScorers.map((p, idx) => (
                <div key={p.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono text-slate-500 dark:text-slate-400 w-5">{idx + 1}.</span>
                    <PersonPortrait
                      name={p.name}
                      teamId={p.teamId}
                      shirtNumber={p.shirtNumber}
                      isCaptain={p.isCaptain}
                      size="xs"
                      shape="circle"
                    />
                    {showLogos && <NationalFlag code={p.teamCode} shape="diamond" size="sm" />}
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 dark:text-white truncate">{p.name}</div>
                      <button
                        type="button"
                        onClick={() => onSelectNation(p.teamId)}
                        className="text-[11px] text-blue-700 dark:text-sky-300 hover:underline cursor-pointer"
                      >
                        {p.teamName} · {p.position}
                      </button>
                    </div>
                  </div>
                  <div className="font-mono tabular-nums text-right shrink-0">
                    <span className="text-emerald-700 dark:text-[#2FC85D] font-bold">{p.unlGoals} G</span>
                    <span className="text-slate-400 dark:text-slate-500 mx-1.5">/</span>
                    <span className="text-amber-600 dark:text-[#F5B800] font-bold">{p.unlAssists} A</span>
                  </div>
                </div>
              ))}
            </motion.div>
          )}
          </AnimatePresence>
        </div>
      </section>

      {/* UEFA Top Scorer Broadcast Representation Poster */}
      <UefaTopScorerPoster scorers={cycle2026Scorers} onSelectNation={onSelectNation} />
      </>
      )}

      {/* Official 2026-27 League A Team Goals & Confirmed Red Cards / DOGSO Update */}
      {(showCat('scoring') || showCat('discipline')) && (
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5" data-testid="stats-2026-detailed-update">
        <div className="lg:col-span-5 min-w-0 unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                League A Team Goals (Official 2026–27)
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Highest-scoring League Phase sides &amp; defensive benchmarks
              </p>
            </div>
            <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-[#2FC85D] font-bold">
              OFFICIAL MD1–6
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-white/10">
                <tr>
                  <th className="py-2">Team</th>
                  <th className="py-2 text-right font-mono">GF</th>
                  <th className="py-2 text-right font-mono">GA</th>
                  <th className="py-2 text-right font-mono">GD</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-white/8 font-mono tabular-nums">
                {OFFICIAL_LEAGUE_A_TEAM_GOALS.map((row) => (
                  <tr key={row.teamId}>
                    <td className="py-2 font-sans">
                      <button
                        type="button"
                        onClick={() => onSelectNation(row.teamId)}
                        className="inline-flex items-center gap-2 text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-sky-300 cursor-pointer font-semibold"
                      >
                        {showLogos && <NationalFlag code={row.code} shape="diamond" size="xs" />}
                        <span>{row.team}</span>
                      </button>
                    </td>
                    <td className="py-2 text-right font-bold text-emerald-700 dark:text-[#2FC85D]">{row.gf}</td>
                    <td className="py-2 text-right text-slate-600 dark:text-slate-300">{row.ga}</td>
                    <td className="py-2 text-right font-bold text-blue-700 dark:text-sky-300">+{row.gd}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-200 dark:border-white/10 text-[11px]">
            <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3">
              <div className="font-mono text-[10px] uppercase text-emerald-700 dark:text-[#2FC85D] font-bold">
                Best League A Defense
              </div>
              <div className="font-semibold text-slate-900 dark:text-white mt-0.5">
                Germany — 3 conceded (6 matches)
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3">
              <div className="font-mono text-[10px] uppercase text-blue-700 dark:text-sky-300 font-bold">
                League B Record Defense
              </div>
              <div className="font-semibold text-slate-900 dark:text-white mt-0.5">
                Switzerland — only 1 conceded in 6 games
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 min-w-0 unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-[#E52B2B]" />
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Confirmed Red Cards, DOGSO &amp; Foul Leaders (2026–27)
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Chronological official dismissals, Czechia cycle-high 3 reds &amp; QF Leg 1 suspension impact
                </p>
              </div>
            </div>

            <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-[11px]">
              <button
                type="button"
                onClick={() => setDisciplineTab('incidents')}
                className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                  disciplineTab === 'incidents'
                    ? 'unl-active-tab text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Chronological ({CONFIRMED_RED_CARD_INCIDENTS.length})
              </button>
              <button
                type="button"
                onClick={() => setDisciplineTab('fouls')}
                className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                  disciplineTab === 'fouls'
                    ? 'unl-active-tab text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                All {RED_CARD_FOUL_LEADERS.length} Red-Carded Players
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px]">
            <div className="rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-500/30 p-2.5 text-rose-900 dark:text-rose-200">
              <strong>Czechia League A High (3 Reds):</strong> Pavel Šulc (25&apos;) + Ladislav Krejčí (2 reds vs Spain, ~40 days apart: 3 Oct Oviedo 85&apos; 2nd yellow &amp; 12 Nov Prague/Letná 69–72&apos; VAR upgrade for pulling down Roberto Fernández).
            </div>
            <div className="rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-500/30 p-2.5 text-amber-900 dark:text-amber-200">
              <strong>QF Leg 1 Suspension:</strong> Elliot Anderson (ENG) misses Norway QF Leg 1 after 63&apos; DOGSO vs ESP.
            </div>
          </div>

          {/* All 32 Red-Carded Players Photo Strip */}
          <div data-testid="red-card-players-gallery" className="space-y-2">
            <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <span className="text-rose-600 dark:text-rose-300 font-bold">
                All {RED_CARD_FOUL_LEADERS.length} Red-Carded Players Spotlight ({RED_CARD_FOUL_LEADERS.reduce((sum, p) => sum + p.red, 0)} Dismissals)
              </span>
              <span>Click player to open nation hub</span>
            </div>
            <div className="flex items-stretch gap-2.5 overflow-x-auto pb-2 pr-1">
              {[...RED_CARD_FOUL_LEADERS]
                .sort((a, b) => b.red - a.red)
                .map((p) => (
                <button
                  key={`strip-${p.player}`}
                  type="button"
                  onClick={() => onSelectNation(p.teamId)}
                  className="group shrink-0 w-48 rounded-xl border border-rose-500/25 bg-slate-50/90 dark:bg-[#0a1024] hover:border-rose-400 p-2.5 text-left transition-colors cursor-pointer flex items-center gap-2.5"
                >
                  <div className="relative shrink-0">
                    <PersonPortrait
                      name={p.player}
                      teamId={p.teamId}
                      size="sm"
                      shape="rounded"
                      roleLabel={p.red > 1 ? `${p.red}×RC` : 'RC'}
                    />
                    <span
                      aria-hidden="true"
                      className="absolute -top-1 -left-1 px-1 min-w-[10px] h-3.5 rounded-[2px] bg-[#E52B2B] border border-white/80 shadow-sm text-[8px] font-mono font-black text-white flex items-center justify-center"
                    >
                      {p.red > 1 ? `${p.red}×` : ''}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-rose-600 dark:group-hover:text-rose-300 truncate">
                      {p.player}
                    </div>
                    <div className="flex items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400">
                      {showLogos && <NationalFlag code={p.teamCode} shape="diamond" size="xs" />}
                      <span className="font-mono truncate">{p.teamCode} · {p.position}</span>
                    </div>
                    <div className="text-[9px] font-mono text-rose-600 dark:text-rose-300 truncate" title={p.redNote}>
                      {p.redNote}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {disciplineTab === 'incidents' ? (
            <div className="overflow-x-auto max-h-80 overflow-y-auto pr-1">
              <table className="w-full text-[11px] text-left">
                <thead className="text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-white/10 sticky top-0 bg-white/95 dark:bg-[#0f1735]/95 z-10">
                  <tr>
                    <th className="py-2 pr-2">Date</th>
                    <th className="py-2 pr-2">Match</th>
                    <th className="py-2 pr-2">Player</th>
                    <th className="py-2 pr-2">Min</th>
                    <th className="py-2 pr-2">Type</th>
                    <th className="py-2">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-white/8">
                  {CONFIRMED_RED_CARD_INCIDENTS.map((inc) => (
                    <tr key={inc.id}>
                      <td className="py-2 pr-2 font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {inc.date}
                      </td>
                      <td className="py-2 pr-2 font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                        {inc.match}
                      </td>
                      <td className="py-2 pr-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onSelectNation(inc.teamId)}
                          className="inline-flex items-center gap-2 font-semibold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-sky-300 cursor-pointer"
                        >
                          <PersonPortrait
                            name={inc.player}
                            teamId={inc.teamId}
                            size="xs"
                            shape="circle"
                          />
                          {showLogos && <NationalFlag code={inc.teamCode} shape="diamond" size="xs" />}
                          <span>{inc.player}</span>
                        </button>
                      </td>
                      <td className="py-2 pr-2 font-mono font-bold text-rose-600 dark:text-[#F04444]">
                        {inc.minute}
                      </td>
                      <td className="py-2 pr-2 whitespace-nowrap">
                        <span
                          className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-semibold ${
                            inc.isDogso
                              ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                              : 'bg-amber-500/15 text-amber-700 dark:text-amber-200'
                          }`}
                        >
                          {inc.type}
                        </span>
                      </td>
                      <td className="py-2 text-slate-600 dark:text-slate-300">{inc.notes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="overflow-x-auto max-h-80 overflow-y-auto pr-1 rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3">
                <table className="w-full text-[11px] text-left" data-testid="full-32-discipline-table">
                  <thead className="text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-white/10 sticky top-0 bg-slate-50 dark:bg-[#0a1024] z-10">
                    <tr>
                      <th className="py-1.5 pr-2">#</th>
                      <th className="py-1.5 pr-2">Player</th>
                      <th className="py-1.5 pr-2">Team</th>
                      <th className="py-1.5 pr-2">Position</th>
                      <th className="py-1.5 pr-2 text-right font-mono">Fouls</th>
                      <th className="py-1.5 pr-2 text-right font-mono">Yellows</th>
                      <th className="py-1.5 text-right font-mono">Red</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-white/8">
                    {RED_CARD_FOUL_LEADERS.map((f, idx) => (
                      <tr key={f.player} className="hover:bg-white/60 dark:hover:bg-white/[0.03]">
                        <td className="py-1.5 pr-2 font-mono text-slate-400">{idx + 1}</td>
                        <td className="py-1.5 pr-2 font-semibold text-slate-900 dark:text-white">
                          <div className="inline-flex items-center gap-2">
                            <PersonPortrait
                              name={f.player}
                              teamId={f.teamId}
                              size="xs"
                              shape="circle"
                            />
                            <div className="min-w-0">
                              <div className="whitespace-nowrap">{f.player}</div>
                              <div className="text-[10px] font-normal text-slate-500 dark:text-slate-400 truncate max-w-[230px]" title={f.redNote}>
                                {f.redNote}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-1.5 pr-2 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onSelectNation(f.teamId)}
                            className="inline-flex items-center gap-1.5 text-slate-800 dark:text-slate-200 hover:text-blue-600 dark:hover:text-sky-300 cursor-pointer"
                          >
                            {showLogos && <NationalFlag code={f.teamCode} shape="diamond" size="xs" />}
                            <span>{f.teamName}</span>
                          </button>
                        </td>
                        <td className="py-1.5 pr-2 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {f.position}
                        </td>
                        <td className="py-1.5 pr-2 text-right font-mono font-bold text-slate-900 dark:text-white">
                          {f.foulsCommitted}
                        </td>
                        <td className="py-1.5 pr-2 text-right font-mono font-bold text-amber-600 dark:text-[#F5B800]">
                          {f.yellows}
                        </td>
                        <td className="py-1.5 text-right font-mono font-bold text-rose-600 dark:text-[#F04444]">
                          {f.red}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3">
                <div className="text-[10px] font-mono font-bold uppercase text-blue-700 dark:text-sky-300 mb-2">
                  Additional League Context Notes
                </div>
                <div className="flex flex-wrap gap-2">
                  {OTHER_CONFIRMED_RED_PLAYERS.map((o) => (
                    <button
                      key={o.player}
                      type="button"
                      onClick={() => onSelectNation(o.teamId)}
                      className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#111938] border border-slate-200 dark:border-white/10 text-[10px] text-slate-800 dark:text-slate-200 hover:border-blue-400 cursor-pointer"
                    >
                      <PersonPortrait
                        name={o.player}
                        teamId={o.teamId}
                        size="xs"
                        shape="circle"
                      />
                      {showLogos && <NationalFlag code={o.teamCode} shape="diamond" size="xs" />}
                      <strong>{o.player}</strong>
                      <span className="text-slate-500 dark:text-slate-400">· {o.note}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
      )}

      {/* Most Disciplined Nations Table (fixture red-card aggregation + animated row reordering) */}
      {showCat('discipline') && (
        <section
          data-testid="most-disciplined-section"
          className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-5 space-y-4"
        >
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <div className="p-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 shrink-0">
                <Shield className="w-4 h-4 text-emerald-600 dark:text-[#2FC85D]" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    Most Disciplined
                  </h2>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-700 dark:text-[#2FC85D] border border-emerald-500/30">
                    {leagueFilter === 'ALL' ? 'ALL 54 NATIONS' : `LEAGUE ${leagueFilter}`}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Fixture-level red &amp; yellow card aggregation ({finished.length} finished matches · 1 pt/yellow, 3 pts/red). Sort by red cards to smoothly reorder rows.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <button
                type="button"
                onClick={() => setMostDisciplinedSort('redCardsAsc')}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-semibold cursor-pointer transition-colors ${
                  mostDisciplinedSort === 'redCardsAsc'
                    ? 'unl-active-tab text-white'
                    : 'bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-300 hover:border-blue-400'
                }`}
              >
                <ArrowUp className="w-3 h-3" />
                <span>Fewest Red Cards</span>
              </button>
              <button
                type="button"
                onClick={() => setMostDisciplinedSort('redCardsDesc')}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-semibold cursor-pointer transition-colors ${
                  mostDisciplinedSort === 'redCardsDesc'
                    ? 'unl-active-tab text-white'
                    : 'bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-300 hover:border-blue-400'
                }`}
              >
                <ArrowDown className="w-3 h-3" />
                <span>Most Red Cards</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setMostDisciplinedSort((prev) =>
                    prev === 'disciplinePointsAsc'
                      ? 'disciplinePointsDesc'
                      : 'disciplinePointsAsc'
                  )
                }
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-semibold cursor-pointer transition-colors ${
                  mostDisciplinedSort === 'disciplinePointsAsc' ||
                  mostDisciplinedSort === 'disciplinePointsDesc'
                    ? 'unl-active-tab text-white'
                    : 'bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-300 hover:border-blue-400'
                }`}
              >
                <ArrowUpDown className="w-3 h-3" />
                <span>Fair Play Pts</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setMostDisciplinedLimit((prev) => (prev === 'top12' ? 'all' : 'top12'))
                }
                className="px-2.5 py-1.5 rounded-lg font-mono font-semibold bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-300 hover:border-blue-400 cursor-pointer"
              >
                {mostDisciplinedLimit === 'top12'
                  ? `Show All (${mostDisciplinedRows.length})`
                  : 'Top 12'}
              </button>
            </div>
          </div>

          <LayoutGroup id="most-disciplined-table-group">
            <div className="overflow-x-auto max-h-[420px] overflow-y-auto rounded-xl bg-slate-50/80 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10">
              <table
                className="w-full text-xs text-left"
                data-testid="most-disciplined-table"
              >
                <thead className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-white/10 sticky top-0 bg-slate-100/95 dark:bg-[#0d142c]/95 backdrop-blur-sm z-10">
                  <tr>
                    <th className="py-2.5 pl-3 pr-2 w-10">#</th>
                    <th className="py-2.5 pr-3">Nation</th>
                    <th className="py-2.5 pr-3 text-center">Lg</th>
                    <th className="py-2.5 pr-3 text-right font-mono">P</th>
                    <th className="py-2.5 pr-3 text-right font-mono">
                      <button
                        type="button"
                        onClick={() =>
                          setMostDisciplinedSort((prev) =>
                            prev === 'yellowCardsAsc' ? 'yellowCardsDesc' : 'yellowCardsAsc'
                          )
                        }
                        className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                      >
                        <span>Yellow</span>
                        <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-2.5 pr-3 text-right font-mono">
                      <button
                        type="button"
                        onClick={() =>
                          setMostDisciplinedSort((prev) =>
                            prev === 'redCardsAsc' ? 'redCardsDesc' : 'redCardsAsc'
                          )
                        }
                        className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-300 hover:text-rose-700 dark:hover:text-rose-200 cursor-pointer font-bold"
                      >
                        <span>Red Cards</span>
                        {mostDisciplinedSort === 'redCardsAsc' ? (
                          <ArrowUp className="w-3 h-3" />
                        ) : mostDisciplinedSort === 'redCardsDesc' ? (
                          <ArrowDown className="w-3 h-3" />
                        ) : (
                          <ArrowUpDown className="w-3 h-3" />
                        )}
                      </button>
                    </th>
                    <th className="py-2.5 pr-3 text-right font-mono">
                      <button
                        type="button"
                        onClick={() =>
                          setMostDisciplinedSort((prev) =>
                            prev === 'disciplinePointsAsc'
                              ? 'disciplinePointsDesc'
                              : 'disciplinePointsAsc'
                          )
                        }
                        className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                      >
                        <span>Pts</span>
                        <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-2.5 pr-3 text-right">Standing</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-white/8 font-mono tabular-nums">
                  {displayedMostDisciplinedRows.map((row, idx) => (
                    <motion.tr
                      key={row.teamId}
                      layout
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="hover:bg-white dark:hover:bg-white/[0.04] transition-colors"
                    >
                      <td className="py-2 pl-3 pr-2 text-slate-400 font-bold">{idx + 1}</td>
                      <td className="py-2 pr-3 font-sans">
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
                      <td className="py-2 pr-3 text-center">
                        <LeagueDiamondBadge league={row.league} size="sm" />
                      </td>
                      <td className="py-2 pr-3 text-right text-slate-600 dark:text-slate-300">
                        {row.matchesPlayed}
                      </td>
                      <td className="py-2 pr-3 text-right font-bold text-amber-600 dark:text-[#F5B800]">
                        {row.yellowCards}
                      </td>
                      <td className="py-2 pr-3 text-right">
                        <span
                          className={`inline-flex items-center justify-center min-w-[26px] px-1.5 py-0.5 rounded font-bold ${
                            row.redCards === 0
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-[#2FC85D]'
                              : row.redCards === 1
                              ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                              : 'bg-rose-500/15 text-rose-700 dark:text-[#F04444]'
                          }`}
                        >
                          {row.redCards}
                        </span>
                      </td>
                      <td className="py-2 pr-3 text-right font-bold text-blue-700 dark:text-sky-300">
                        {row.disciplinePoints}
                      </td>
                      <td className="py-2 pr-3 text-right font-sans">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            row.redCards === 0
                              ? 'bg-emerald-500/12 text-emerald-700 dark:text-[#2FC85D]'
                              : row.redCards === 1
                              ? 'bg-amber-500/12 text-amber-700 dark:text-amber-300'
                              : 'bg-rose-500/12 text-rose-700 dark:text-rose-300'
                          }`}
                        >
                          {row.redCards === 0
                            ? 'Clean Discipline'
                            : row.redCards === 1
                            ? '1 Red Card'
                            : `${row.redCards} Red Cards`}
                        </span>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </LayoutGroup>
        </section>
      )}

      {/* Dedicated Team Discipline Analytics: Card Distribution, Total Fouls Bar Chart & Cards vs Fouls Scatter */}
      {showCat('discipline') && (
        <TeamDisciplineAnalytics
          teams={teams}
          fixtures={fixtures}
          leagueFilter={leagueFilter}
          showLogos={showLogos}
          onSelectNation={onSelectNation}
        />
      )}

      {/* Analytic 3 & 4: Attack vs Defense Matrix + Possession vs Elo Efficiency */}
      {showCat('tactical') && (
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Crosshair className="w-4 h-4 text-[#E52B2B]" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              3. League A Attack vs Defense Scatter
            </h2>
          </div>
          <svg
            viewBox="0 0 420 240"
            className="w-full h-56 bg-slate-50 dark:bg-[#0a1024] rounded-xl border border-slate-200 dark:border-white/10"
            role="img"
            aria-label="League A Attack vs Defense matrix"
          >
            <line x1="40" y1="205" x2="395" y2="205" stroke="var(--unl-svg-stroke)" />
            <line x1="40" y1="20" x2="40" y2="205" stroke="var(--unl-svg-stroke)" />
            <line x1="218" y1="20" x2="218" y2="205" stroke="var(--unl-svg-grid)" strokeDasharray="3 3" />
            <line x1="40" y1="112" x2="395" y2="112" stroke="var(--unl-svg-grid)" strokeDasharray="3 3" />
            <text
              x="218"
              y="228"
              textAnchor="middle"
              fill="var(--unl-svg-muted)"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
            >
              Attack Rating →
            </text>
            <text
              x="15"
              y="112"
              textAnchor="middle"
              fill="var(--unl-svg-muted)"
              fontSize="10"
              transform="rotate(-90 15 112)"
              fontFamily="JetBrains Mono, monospace"
            >
              Defense →
            </text>
            {leagueATeams.map((t) => {
              const x = 48 + ((t.tactical.attack - 68) / 28) * 335;
              const y = 195 - ((t.tactical.defense - 68) / 25) * 165;
              const tc = getNationalTeamColors(t.id);
              return (
                <g key={t.id} onClick={() => onSelectNation(t.id)} className="cursor-pointer">
                  <circle
                    cx={x}
                    cy={y}
                    r="6"
                    fill={tc.accent}
                    stroke="var(--unl-svg-text)"
                    strokeWidth="1.2"
                  />
                  <text
                    x={x + 8}
                    y={y + 3}
                    fill="var(--unl-svg-text)"
                    fontSize="9.5"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {t.code}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="lg:col-span-6 unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-5 space-y-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[#22B14C]" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              4. Possession Control vs Elo Efficiency
            </h2>
          </div>
          <div className="space-y-2.5 text-xs">
            {[...leagueATeams]
              .sort((a, b) => b.tactical.possession - a.tactical.possession)
              .slice(0, 8)
              .map((t) => {
                const tc = getNationalTeamColors(t.id);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onSelectNation(t.id)}
                    className="w-full flex items-center gap-3 text-left hover:bg-slate-50 dark:hover:bg-white/[0.03] p-1 rounded cursor-pointer"
                  >
                    {showLogos && <NationalFlag code={t.code} size="sm" />}
                    <span className="w-24 text-slate-900 dark:text-white truncate font-medium">
                      {t.name}
                    </span>
                    <div className="flex-1 h-2 bg-slate-200 dark:bg-[#0a1024] rounded-full overflow-hidden">
                      <motion.div
                        className="h-full rounded-full origin-left"
                        style={{ width: `${t.tactical.possession}%`, background: tc.gradient }}
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                      />
                    </div>
                    <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300 w-12 text-right">
                      {t.tactical.possession}%
                    </span>
                    <span className="font-mono tabular-nums text-blue-700 dark:text-sky-300 w-16 text-right font-semibold">
                      Elo {t.eloRating}
                    </span>
                  </button>
                );
              })}
          </div>
        </div>
      </section>
      )}

      {/* Analytic 5 & 6: Simulated xG Delta + Home/Away Splits */}
      {showCat('scoring') && (
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 min-w-0 unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-blue-600 dark:text-sky-300" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              5. Simulated xG vs Actual Goals Delta
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-white/10">
                <tr>
                  <th className="py-2">Nation</th>
                  <th className="py-2 text-right">GF</th>
                  <th className="py-2 text-right">Sim xG</th>
                  <th className="py-2 text-right">Delta</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-white/8 font-mono tabular-nums">
                {xgLeaders.map((r) => {
                  const delta = r.goals - r.xg;
                  return (
                    <tr key={r.team.id}>
                      <td className="py-2 font-sans">
                        <button
                          type="button"
                          onClick={() => onSelectNation(r.team.id)}
                          className="inline-flex items-center gap-2 text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-sky-300 cursor-pointer font-medium"
                        >
                          {showLogos && <NationalFlag code={r.team.code} size="sm" />}
                          <span>{r.team.name}</span>
                        </button>
                      </td>
                      <td className="py-2 text-right text-slate-900 dark:text-white">{r.goals}</td>
                      <td className="py-2 text-right text-slate-600 dark:text-slate-300">
                        {r.xg.toFixed(1)}
                      </td>
                      <td
                        className={`py-2 text-right font-semibold ${
                          delta >= 0
                            ? 'text-emerald-700 dark:text-[#2FC85D]'
                            : 'text-rose-600 dark:text-[#F04444]'
                        }`}
                      >
                        {delta >= 0 ? `+${delta.toFixed(1)}` : delta.toFixed(1)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-6 min-w-0 unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Home className="w-4 h-4 text-amber-500 dark:text-[#F5B800]" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              6. Home vs Away Records &amp; Away Goals
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-white/10">
                <tr>
                  <th className="py-2">Nation</th>
                  <th className="py-2 text-center">Home (W-D-L)</th>
                  <th className="py-2 text-center">Away (W-D-L)</th>
                  <th className="py-2 text-right">Away GF</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-white/8 font-mono tabular-nums">
                {homeAwaySplits.map((r) => (
                  <tr key={r.team.id}>
                    <td className="py-2 font-sans">
                      <button
                        type="button"
                        onClick={() => onSelectNation(r.team.id)}
                        className="inline-flex items-center gap-2 text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-sky-300 cursor-pointer font-medium"
                      >
                        {showLogos && <NationalFlag code={r.team.code} size="sm" />}
                        <span>{r.team.name}</span>
                      </button>
                    </td>
                    <td className="py-2 text-center text-slate-700 dark:text-slate-200">{r.homeRecord}</td>
                    <td className="py-2 text-center text-slate-700 dark:text-slate-200">{r.awayRecord}</td>
                    <td className="py-2 text-right text-blue-700 dark:text-sky-300 font-bold">
                      {r.awayGoals}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
      )}

      {/* Analytic 7, 8, 9, 10 Grid */}
      {(showCat('tactical') || showCat('discipline')) && (
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* 7. Pressing vs Clean Sheets */}
        <div className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Flame className="w-4 h-4 text-[#E52B2B]" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              7. Pressing Intensity vs Clean Sheets
            </h2>
          </div>
          <div className="space-y-2 text-xs">
            {homeAwaySplits.slice(0, 6).map((r) => (
              <div
                key={r.team.id}
                className="flex items-center justify-between bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/5 rounded-lg px-3 py-2"
              >
                <span className="flex items-center gap-2 text-slate-900 dark:text-white font-medium">
                  {showLogos && <NationalFlag code={r.team.code} size="sm" />}
                  <span>{r.team.name}</span>
                </span>
                <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                  Press {r.team.tactical.pressing} ·{' '}
                  <strong className="text-emerald-700 dark:text-[#2FC85D]">{r.cleanSheets} CS</strong>
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* 8. Fair Play & Discipline Index */}
        <div className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#22B14C]" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              8. Discipline &amp; Fair Play Index (Lowest Cards)
            </h2>
          </div>
          <div className="space-y-2 text-xs">
            {fairPlayLeaders.slice(0, 6).map((r) => (
              <button
                key={r.teamId}
                type="button"
                onClick={() => onSelectNation(r.teamId)}
                className="w-full flex items-center justify-between bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/5 hover:border-blue-400 rounded-lg px-3 py-2 cursor-pointer transition-colors"
              >
                <span className="flex items-center gap-2 text-slate-900 dark:text-white font-medium">
                  {showLogos && <NationalFlag code={r.teamCode} size="sm" />}
                  <span>{r.teamName}</span>
                </span>
                <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                  {r.yellowCards}Y / {r.redCards}R ·{' '}
                  <strong className="text-blue-700 dark:text-sky-300">
                    {r.disciplinePoints} pts
                  </strong>
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* 9. Monte Carlo Probability Distribution */}
        <div className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-5 space-y-3">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-blue-600 dark:text-sky-300" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              9. Monte Carlo QF, Final &amp; Relegation Probabilities
            </h2>
          </div>
          <div className="space-y-2 text-xs font-mono tabular-nums">
            {titleOdds.slice(0, 6).map((item) => (
              <div
                key={item.team.id}
                className="flex items-center justify-between bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/5 rounded-lg px-3 py-2"
              >
                <span className="font-sans flex items-center gap-2 text-slate-900 dark:text-white font-medium">
                  {showLogos && <NationalFlag code={item.team.code} size="sm" />}
                  <span>{item.team.name}</span>
                </span>
                <span className="text-slate-600 dark:text-slate-300">
                  QF {item.qfPct}% · Fin {item.finalPct}% ·{' '}
                  <strong className="text-amber-600 dark:text-[#F5B800]">
                    Title {item.titlePct}%
                  </strong>
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* 10. Stadium Weather & Surface Scoring Analytics */}
        <div className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-5 space-y-3">
          <div className="flex items-center gap-2">
            <CloudRain className="w-4 h-4 text-blue-600 dark:text-sky-300" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              10. Venue Weather &amp; Pitch Scoring Analytics
            </h2>
          </div>
          <div className="space-y-2 text-xs">
            {weatherSurfaceStats.map((w) => (
              <div
                key={w.condition}
                className="flex items-center justify-between bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/5 rounded-lg px-3 py-2"
              >
                <span className="text-slate-900 dark:text-white font-medium">
                  {w.condition} ({w.venues} venues)
                </span>
                <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                  {w.goalsPerMatch} G/M · Home Win{' '}
                  <strong className="text-emerald-700 dark:text-[#2FC85D]">{w.homeWinPct}%</strong>
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
      )}

      {/* Tournament Records & National Team Milestones */}
      {showCat('records') && (
        <TournamentRecordsSection
          teams={teams}
          fixtures={fixtures}
          standings={standings}
          stadiums={stadiums}
          onSelectNation={onSelectNation}
        />
      )}

      {/* Season History & Titles + Manager Legacy & Hall of Fame + Historical Seasons Archive */}
      {showCat('titles') && (
        <SeasonHistoryTitlesSection showLogos={showLogos} onSelectNation={onSelectNation} />
      )}

      {showCat('managers') && (
        <ManagerLegacyHallOfFameSection
          leagueFilter={leagueFilter}
          selectedNationId={selectedNationId}
          showLogos={showLogos}
          onSelectNation={onSelectNation}
        />
      )}

      {showCat('archive') && (
        <HistoricalSeasonsArchiveSection
          showLogos={showLogos}
          onSelectNation={onSelectNation}
          onOpenFullHistory={onNavigateSection ? () => onNavigateSection('history') : undefined}
        />
      )}

      {/* Article 19 Overall Competition Rankings 1–54 */}
      {analyticsCategory === 'all' && (
      <section className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-5 space-y-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Article 19 Overall UEFA Nations League Rankings (1–54)
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Official ranking ladder determining 2028–29 seeding and promotion/relegation thresholds
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-white/10">
              <tr>
                <th className="py-2.5 pr-3">Rank</th>
                <th className="py-2.5">Nation</th>
                <th className="py-2.5">League / Grp</th>
                <th className="py-2.5 text-right">P</th>
                <th className="py-2.5 text-right">W-D-L</th>
                <th className="py-2.5 text-right">GD</th>
                <th className="py-2.5 text-right">Pts</th>
                <th className="py-2.5 pl-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-white/8 font-mono tabular-nums">
              {visibleRankings.map(({ rank, row }) => (
                <tr key={row.team.id} className="hover:bg-slate-50 dark:hover:bg-white/[0.03]">
                  <td className="py-2.5 pr-3 font-bold text-slate-700 dark:text-slate-300">#{rank}</td>
                  <td className="py-2.5 font-sans">
                    <button
                      type="button"
                      onClick={() => onSelectNation(row.team.id)}
                      className="inline-flex items-center gap-2.5 text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-sky-300 cursor-pointer"
                    >
                      {showLogos ? (
                        <NationalFlag code={row.team.code} shape="diamond" size="sm" />
                      ) : (
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/10 font-mono text-[10px] font-bold text-slate-700 dark:text-slate-200">
                          {row.team.code}
                        </span>
                      )}
                      <span className="font-medium">{row.team.name}</span>
                    </button>
                  </td>
                  <td className="py-2.5 text-slate-600 dark:text-slate-300">
                    League {row.team.league} · {row.team.group}
                  </td>
                  <td className="py-2.5 text-right text-slate-600 dark:text-slate-300">{row.played}</td>
                  <td className="py-2.5 text-right text-slate-600 dark:text-slate-300">
                    {row.won}-{row.drawn}-{row.lost}
                  </td>
                  <td className="py-2.5 text-right text-slate-800 dark:text-slate-200">
                    {row.goalDifference >= 0 ? `+${row.goalDifference}` : row.goalDifference}
                  </td>
                  <td className="py-2.5 text-right font-bold text-slate-900 dark:text-white">{row.points}</td>
                  <td className="py-2.5 pl-4 font-sans text-slate-600 dark:text-slate-300">
                    {row.zoneLabel}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      )}
        </>
      )}

      {teams.length > 0 && (
        <PitchHeatmapOverlay
          isOpen={heatmapOverlayOpen}
          onClose={() => setHeatmapOverlayOpen(false)}
          team={
            teams.find(
              (t) =>
                t.id ===
                (heatmapTeamId || (selectedNationId !== 'ALL' ? selectedNationId : ''))
            ) ??
            teams.find((t) => leagueFilter === 'ALL' || t.league === leagueFilter) ??
            teams[0]
          }
          teams={teams}
          onChangeTeamId={setHeatmapTeamId}
        />
      )}
    </div>
  );
};
