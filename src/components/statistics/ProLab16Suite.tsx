import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Award,
  BarChart2,
  Bookmark,
  Compass,
  Flame,
  GitBranch,
  Grid3X3,
  LayoutGrid,
  Layers,
  MapPin,
  Maximize2,
  Minimize2,
  Plane,
  RefreshCw,
  Scale,
  Search,
  Shield,
  ShieldAlert,
  Sparkles,
  Star,
  Swords,
  TrendingUp,
  Trophy,
} from 'lucide-react';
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
import {
  FixtureMatch,
  GroupId,
  GroupStandingRow,
  InternationalPlayer,
  LeagueId,
  NationalTeam,
} from '../../types/competition';
import { TEAM_BY_ID } from '../../data/nationalTeams';
import { NATIONAL_CAPTAINS } from '../../data/nationalCaptains';
import { HISTORICAL_EDITIONS } from '../../data/history';
import { getNationalTeamColors } from '../../data/nationalTeamColors';
import { generateMatchGoalEvents } from '../../data/matchGoalEvents';
import { computeFixturePotm } from '../../data/potmAwardsData';
import {
  CONFIRMED_RED_CARD_INCIDENTS,
  getRefereeAppointmentDossier,
  OFFICIAL_2026_TOP_ASSISTS,
  OFFICIAL_2026_TOP_SCORERS,
  UEFA_REFEREE_ROSTER,
} from '../../data/tournamentAnalyticsData';
import { calculateAllLeagueStandings } from '../../engine/standingsEngine';
import { buildHighestRatedXiForFormation } from '../../engine/squadAnalytics';
import { FORMATION_TEMPLATES } from '../../data/latestLineups';
import { computeEliteForecastProbabilities } from '../../engine/statsEngine';
import { createSeededRng } from '../../engine/simulationEngine';
import { NationalFlag } from '../shared/NationalFlag';
import { PersonPortrait } from '../shared/PersonPortrait';
import { PitchZoneHeatmapPanel } from '../shared/PitchHeatmapOverlay';
import {
  UefaPlayerOfTheMatchCard,
  UefaRefereeBroadcastPlate,
} from '../shared/UefaBroadcastSuite';
import { D3GoalChainAnimator } from '../shared/D3GoalChainAnimator';
import { MatchTimeline } from '../fixtures/MatchTimeline';
import {
  AwaySpecialistsChart,
  DefensiveResilienceCharts,
  FormTrajectoryChart,
  H2HMonteCarloVisuals,
  IntensityDeltaBarChart,
  KpiMetricItem,
  KpiTelemetryRibbon,
  LeagueSurprisesChart,
  MatchdayMvpCharts,
  MilestonesChart,
  RefereeDisciplineChart,
  ScoringTempoHistogram,
  SquadAvailabilityChart,
  TacticalEfficiencyCharts,
  WatchlistComparisonChart,
  WeaknessCorridorChart,
  XgGapCharts,
} from './ProLab16Charts';

export type ProModule16Id =
  | 'tactical_efficiency'
  | 'defensive_resilience'
  | 'form_36'
  | 'xg_gap'
  | 'weakness_grid'
  | 'milestones'
  | 'referees'
  | 'md_mvps'
  | 'h2h_sim'
  | 'intensity_spider'
  | 'timeline_goalchain'
  | 'pitch_view'
  | 'injury_report'
  | 'watchlist'
  | 'league_surprises'
  | 'away_specialists';

export const PRO_16_MODULES: Array<{
  id: ProModule16Id;
  num: number;
  label: string;
  category: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'tactical_efficiency', num: 1, label: 'Tactical Efficiency', category: 'Tactics', icon: Layers },
  { id: 'defensive_resilience', num: 2, label: 'Defensive Resilience', category: 'Defense', icon: Shield },
  { id: 'form_36', num: 3, label: '36-Nation Form', category: 'Form', icon: TrendingUp },
  { id: 'xg_gap', num: 4, label: 'xG Gap', category: 'Expected', icon: BarChart2 },
  { id: 'weakness_grid', num: 5, label: 'Weakness Grid', category: 'Defense', icon: Grid3X3 },
  { id: 'milestones', num: 6, label: 'Milestones', category: 'Records', icon: Trophy },
  { id: 'referees', num: 7, label: 'Referees', category: 'Discipline', icon: ShieldAlert },
  { id: 'md_mvps', num: 8, label: 'MD MVPs', category: 'Honors', icon: Flame },
  { id: 'h2h_sim', num: 9, label: 'H2H Sim', category: 'Simulation', icon: Swords },
  { id: 'intensity_spider', num: 10, label: 'Intensity Spider', category: 'Telemetry', icon: Activity },
  { id: 'timeline_goalchain', num: 11, label: 'Timeline & Goal-Chain', category: 'Replay', icon: GitBranch },
  { id: 'pitch_view', num: 12, label: 'Pitch View', category: 'Tactics', icon: MapPin },
  { id: 'injury_report', num: 13, label: 'Injury Report', category: 'Squad', icon: AlertTriangle },
  { id: 'watchlist', num: 14, label: 'Watchlist', category: 'Scouting', icon: Bookmark },
  { id: 'league_surprises', num: 15, label: 'League Surprises', category: 'Rankings', icon: Scale },
  { id: 'away_specialists', num: 16, label: 'Away Specialists', category: 'Splits', icon: Plane },
];

interface ProLab16SuiteProps {
  teams: NationalTeam[];
  players: InternationalPlayer[];
  fixtures: FixtureMatch[];
  standings?: Record<GroupId, GroupStandingRow[]>;
  onSelectNation: (teamId: string) => void;
  onOpenFullModules?: () => void;
  initialModule?: ProModule16Id;
}

const WATCHLIST_STORAGE_KEY = 'unl_scouting_watchlist_v1';
const DEFAULT_WATCHLIST_IDS = ['yamal', 'pioesposito', 'bellingham', 'kvaratskhelia', 'guler', 'sesko'];

const SpiderTooltip: React.FC<{
  active?: boolean;
  payload?: Array<{ name?: string; value?: number; color?: string }>;
  label?: string;
}> = ({ active, payload, label }) => {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-xl border border-slate-200 dark:border-sky-400/30 bg-white/95 dark:bg-[#080f24]/95 backdrop-blur-xl px-3 py-2 shadow-xl text-xs space-y-1">
      <div className="font-bold text-slate-900 dark:text-white border-b border-slate-200 dark:border-white/10 pb-1">
        {label}
      </div>
      {payload.map((entry, idx) => (
        <div key={`${entry.name}-${idx}`} className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color ?? '#38BDF8' }} />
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

export const ProLab16Suite: React.FC<ProLab16SuiteProps> = ({
  teams,
  players,
  fixtures,
  standings,
  onSelectNation,
  onOpenFullModules,
  initialModule = 'tactical_efficiency',
}) => {
  const [activeMod, setActiveMod] = useState<ProModule16Id>(initialModule);
  const [isFullView, setIsFullView] = useState<boolean>(false);
  const [workspaceMode, setWorkspaceMode] = useState<'deep_dive' | 'overview_16'>('deep_dive');
  const [leagueFilter, setLeagueFilter] = useState<'ALL' | LeagueId>('ALL');
  const [formScope, setFormScope] = useState<'top36' | 'all54'>('top36');
  const [focusTeamId, setFocusTeamId] = useState<string>('esp');
  const [compareTeamId, setCompareTeamId] = useState<string>('fra');
  const [pitchFormationOverride, setPitchFormationOverride] = useState<string>('');
  const [pitchSlotIdx, setPitchSlotIdx] = useState<number>(0);
  const [h2hSimSeed, setH2hSimSeed] = useState<number>(2027);
  const [mvpMatchday, setMvpMatchday] = useState<number>(6);
  const [refSearch, setRefSearch] = useState<string>('');
  const [selectedRefName, setSelectedRefName] = useState<string>('Felix Zwayer (Germany)');
  const [selectedChainFxId, setSelectedChainFxId] = useState<string>(
    () => fixtures.find((f) => f.status === 'finished' && f.league === 'A' && f.matchday === 6)?.id ?? fixtures[0]?.id ?? ''
  );
  const [injuryFilter, setInjuryFilter] = useState<'ALL' | 'Injury / Absent' | 'Suspended' | 'Stand-in Active'>('ALL');
  const [watchlistSearch, setWatchlistSearch] = useState('');
  const [watchlistIds, setWatchlistIds] = useState<string[]>(() => {
    try {
      const saved = typeof window !== 'undefined' ? window.localStorage.getItem(WATCHLIST_STORAGE_KEY) : null;
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage failure
    }
    return DEFAULT_WATCHLIST_IDS;
  });

  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(WATCHLIST_STORAGE_KEY, JSON.stringify(watchlistIds));
      }
    } catch {
      // ignore storage failure
    }
  }, [watchlistIds]);

  useEffect(() => {
    if (!isFullView) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullView(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullView]);

  const resolvedStandings = useMemo(
    () => standings ?? calculateAllLeagueStandings(teams, fixtures),
    [standings, teams, fixtures]
  );

  const flatStandings = useMemo(
    () => Object.values(resolvedStandings).flat(),
    [resolvedStandings]
  );

  const filteredTeams = useMemo(
    () => teams.filter((t) => (leagueFilter === 'ALL' ? true : t.league === leagueFilter)),
    [teams, leagueFilter]
  );

  const focusTeam = useMemo(
    () => TEAM_BY_ID.get(focusTeamId) ?? teams[0],
    [focusTeamId, teams]
  );
  const compareTeam = useMemo(
    () => TEAM_BY_ID.get(compareTeamId) ?? teams[1] ?? teams[0],
    [compareTeamId, teams]
  );

  // 1. Tactical Efficiency
  const tacticalEfficiencyData = useMemo(() => {
    const groups = new Map<string, NationalTeam[]>();
    for (const t of filteredTeams) {
      const arr = groups.get(t.formation) ?? [];
      arr.push(t);
      groups.set(t.formation, arr);
    }
    const rowByTeam = new Map(flatStandings.map((r) => [r.team.id, r]));
    return Array.from(groups.entries())
      .map(([formation, list]) => {
        const avgElo = Math.round(list.reduce((s, t) => s + t.eloRating, 0) / Math.max(1, list.length));
        const avgWin = Math.round(list.reduce((s, t) => s + t.managerWinPct, 0) / Math.max(1, list.length));
        const avgAtt = Math.round(list.reduce((s, t) => s + t.tactical.attack, 0) / Math.max(1, list.length));
        const avgDef = Math.round(list.reduce((s, t) => s + t.tactical.defense, 0) / Math.max(1, list.length));
        const avgGd = Number(
          (
            list.reduce((s, t) => s + (rowByTeam.get(t.id)?.goalDifference ?? 0), 0) /
            Math.max(1, list.length)
          ).toFixed(1)
        );
        const efficiencyIdx = Math.min(
          99,
          Math.round(avgWin * 0.45 + avgAtt * 0.3 + avgDef * 0.25)
        );
        return {
          formation,
          count: list.length,
          avgElo,
          avgWin,
          avgAtt,
          avgDef,
          avgGd,
          efficiencyIdx,
          sampleTeams: [...list].sort((a, b) => b.eloRating - a.eloRating).slice(0, 6),
        };
      })
      .sort((a, b) => b.efficiencyIdx - a.efficiencyIdx || b.avgWin - a.avgWin);
  }, [filteredTeams, flatStandings]);

  // 2. Defensive Resilience
  const defensiveResilienceData = useMemo(() => {
    const map = new Map<string, { played: number; cs: number; ga: number; gf: number }>();
    for (const fx of fixtures) {
      if (fx.status !== 'finished' || fx.homeScore === null || fx.awayScore === null) continue;
      const h = map.get(fx.homeTeamId) ?? { played: 0, cs: 0, ga: 0, gf: 0 };
      h.played += 1;
      h.ga += fx.awayScore;
      h.gf += fx.homeScore;
      if (fx.awayScore === 0) h.cs += 1;
      map.set(fx.homeTeamId, h);

      const a = map.get(fx.awayTeamId) ?? { played: 0, cs: 0, ga: 0, gf: 0 };
      a.played += 1;
      a.ga += fx.homeScore;
      a.gf += fx.awayScore;
      if (fx.homeScore === 0) a.cs += 1;
      map.set(fx.awayTeamId, a);
    }
    return filteredTeams
      .map((t) => {
        const s = map.get(t.id) ?? { played: 1, cs: 0, ga: 0, gf: 0 };
        const csPct = Math.round((s.cs / Math.max(1, s.played)) * 100);
        const gaPerMatch = Number((s.ga / Math.max(1, s.played)).toFixed(2));
        const resilienceScore = Math.min(
          99,
          Math.max(25, Math.round(csPct * 0.42 + (100 - gaPerMatch * 24) * 0.35 + t.tactical.defense * 0.28))
        );
        return {
          team: t,
          csPct,
          gaPerMatch,
          played: s.played,
          cleanSheets: s.cs,
          ga: s.ga,
          resilienceScore,
        };
      })
      .sort((a, b) => b.resilienceScore - a.resilienceScore || b.csPct - a.csPct || a.gaPerMatch - b.gaPerMatch)
      .slice(0, 24);
  }, [filteredTeams, fixtures]);

  // 3. 36-Nation / 54-Nation Form + MD1..MD6 Trajectory
  const formRows = useMemo(() => {
    const top36Ids = new Set(
      [...teams].sort((a, b) => a.unlRank - b.unlRank).slice(0, 36).map((t) => t.id)
    );
    return flatStandings
      .filter((r) => (formScope === 'top36' ? top36Ids.has(r.team.id) : true))
      .filter((r) => (leagueFilter === 'ALL' ? true : r.team.league === leagueFilter))
      .sort((a, b) => b.points - a.points || b.goalDifference - a.goalDifference);
  }, [flatStandings, formScope, leagueFilter, teams]);

  const formTrajectorySeries = useMemo(() => {
    const picks: NationalTeam[] = [];
    const seen = new Set<string>();
    for (const r of formRows.slice(0, 4)) {
      if (!seen.has(r.team.id)) {
        seen.add(r.team.id);
        picks.push(r.team);
      }
    }
    if (!seen.has(focusTeam.id)) {
      picks.push(focusTeam);
    }

    const palette = ['#2B8CE5', '#22B14C', '#F5B800', '#A78BFA', '#F43F5E'];
    return picks.map((team, idx) => {
      const teamFixtures = fixtures
        .filter(
          (fx) =>
            fx.status === 'finished' &&
            fx.homeScore !== null &&
            fx.awayScore !== null &&
            (fx.homeTeamId === team.id || fx.awayTeamId === team.id)
        )
        .sort((a, b) => a.matchday - b.matchday);

      let running = 0;
      const mdPoints: number[] = [];
      for (let md = 1; md <= 6; md += 1) {
        const m = teamFixtures.find((fx) => fx.matchday === md);
        if (m && m.homeScore !== null && m.awayScore !== null) {
          const isHome = m.homeTeamId === team.id;
          const gf = isHome ? m.homeScore : m.awayScore;
          const ga = isHome ? m.awayScore : m.homeScore;
          running += gf > ga ? 3 : gf === ga ? 1 : 0;
        }
        mdPoints.push(running);
      }
      return {
        code: team.code,
        name: team.name,
        color: palette[idx % palette.length],
        mdPoints,
      };
    });
  }, [formRows, focusTeam, fixtures]);

  // 4. xG Gap
  const xgGapData = useMemo(() => {
    const acc = new Map<string, { gf: number; xg: number; ga: number; xga: number; matches: number }>();
    for (const fx of fixtures) {
      if (fx.status !== 'finished' || fx.homeScore === null || fx.awayScore === null) continue;
      const h = acc.get(fx.homeTeamId) ?? { gf: 0, xg: 0, ga: 0, xga: 0, matches: 0 };
      h.gf += fx.homeScore;
      h.ga += fx.awayScore;
      h.xg += fx.stats?.homeXg ?? 1.2;
      h.xga += fx.stats?.awayXg ?? 1.05;
      h.matches += 1;
      acc.set(fx.homeTeamId, h);

      const a = acc.get(fx.awayTeamId) ?? { gf: 0, xg: 0, ga: 0, xga: 0, matches: 0 };
      a.gf += fx.awayScore;
      a.ga += fx.homeScore;
      a.xg += fx.stats?.awayXg ?? 1.05;
      a.xga += fx.stats?.homeXg ?? 1.2;
      a.matches += 1;
      acc.set(fx.awayTeamId, a);
    }
    return filteredTeams
      .map((t) => {
        const s = acc.get(t.id) ?? { gf: 0, xg: 0, ga: 0, xga: 0, matches: 0 };
        const xgRounded = Number(s.xg.toFixed(1));
        const delta = Number((s.gf - s.xg).toFixed(2));
        const conversionRatio = Number((s.gf / Math.max(0.5, s.xg)).toFixed(2));
        return {
          team: t,
          gf: s.gf,
          xg: xgRounded,
          xga: Number(s.xga.toFixed(1)),
          delta,
          conversionRatio,
          matches: s.matches,
        };
      })
      .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
      .slice(0, 24);
  }, [filteredTeams, fixtures]);

  // 7. Referees
  const officialsTelemetry = useMemo(() => {
    const matchAcc = new Map<string, { matches: number; yellows: number; reds: number; pens: number }>();
    for (const fx of fixtures) {
      if (fx.status !== 'finished') continue;
      const base = fx.referee.replace(/\s*\([^)]+\)\s*$/, '').trim().toLowerCase();
      const prev = matchAcc.get(base) ?? { matches: 0, yellows: 0, reds: 0, pens: 0 };
      prev.matches += 1;
      prev.yellows += (fx.stats?.homeYellowCards ?? 0) + (fx.stats?.awayYellowCards ?? 0);
      prev.reds += (fx.stats?.homeRedCards ?? 0) + (fx.stats?.awayRedCards ?? 0);
      prev.pens += (fx.goalEvents ?? []).filter((g) => g.goalType === 'pen').length;
      matchAcc.set(base, prev);
    }
    const q = refSearch.trim().toLowerCase();
    return UEFA_REFEREE_ROSTER.map((entry) => {
      const stats = matchAcc.get(entry.name.toLowerCase());
      const dossier = getRefereeAppointmentDossier(entry.label);
      const matches = stats?.matches ?? 0;
      const cardsPerMatch =
        matches > 0
          ? Number(((stats!.yellows + stats!.reds) / matches).toFixed(2))
          : Number(dossier.avgCardsPerMatch);
      return {
        ...entry,
        matches,
        yellows: stats?.yellows ?? 0,
        reds: stats?.reds ?? 0,
        cardsPerMatch,
        penaltiesRate: dossier.penaltiesAwardedRate,
      };
    })
      .filter(
        (r) =>
          !q ||
          r.name.toLowerCase().includes(q) ||
          r.country.toLowerCase().includes(q) ||
          r.code.toLowerCase().includes(q)
      )
      .sort((a, b) => b.matches - a.matches || b.cardsPerMatch - a.cardsPerMatch);
  }, [fixtures, refSearch]);

  // 8. MD MVPs
  const mdMvpEntries = useMemo(() => {
    const mdFixtures = fixtures.filter(
      (f) =>
        f.status === 'finished' &&
        f.matchday === mvpMatchday &&
        (leagueFilter === 'ALL' ? f.league === 'A' : f.league === leagueFilter)
    );
    const results = mdFixtures
      .map((fx) => {
        const home = TEAM_BY_ID.get(fx.homeTeamId);
        const away = TEAM_BY_ID.get(fx.awayTeamId);
        if (!home || !away) return null;
        const events =
          fx.goalEvents ??
          generateMatchGoalEvents(fx.id, fx.homeTeamId, fx.awayTeamId, fx.homeScore, fx.awayScore);
        const potm = computeFixturePotm(fx, players, events);
        return { fx, home, away, potm };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x && x.potm))
      .sort((a, b) => Number(b.potm!.rating) - Number(a.potm!.rating));
    return results;
  }, [fixtures, mvpMatchday, players, leagueFilter]);

  // 9. H2H Sim + 5x5 Scoreline Density Matrix
  const h2hSimResult = useMemo(() => {
    const forecast = computeEliteForecastProbabilities(focusTeam, compareTeam, fixtures);
    const rng = createSeededRng(h2hSimSeed + focusTeam.eloRating + compareTeam.eloRating);
    let homeWins = 0;
    let draws = 0;
    let awayWins = 0;
    let bttsCount = 0;
    let over25Count = 0;
    let homeCsCount = 0;
    const scoreCounts = new Map<string, number>();
    const matrix: number[][] = Array.from({ length: 5 }, () => Array(5).fill(0));

    const TOTAL_SIMS = 400;
    for (let i = 0; i < TOTAL_SIMS; i += 1) {
      const r = rng() * 100;
      let hg = 1;
      let ag = 1;
      if (r < forecast.homeWinPct) {
        homeWins += 1;
        hg = 1 + Math.floor(rng() * 3.5);
        ag = Math.floor(rng() * hg);
      } else if (r < forecast.homeWinPct + forecast.drawPct) {
        draws += 1;
        hg = Math.floor(rng() * 3.1);
        ag = hg;
      } else {
        awayWins += 1;
        ag = 1 + Math.floor(rng() * 3.5);
        hg = Math.floor(rng() * ag);
      }
      if (hg > 0 && ag > 0) bttsCount += 1;
      if (hg + ag >= 3) over25Count += 1;
      if (ag === 0) homeCsCount += 1;

      const rIdx = Math.min(4, hg);
      const cIdx = Math.min(4, ag);
      matrix[rIdx][cIdx] += 1;

      const key = `${hg}–${ag}`;
      scoreCounts.set(key, (scoreCounts.get(key) ?? 0) + 1);
    }

    const pctMatrix = matrix.map((row) =>
      row.map((count) => Number(((count / TOTAL_SIMS) * 100).toFixed(1)))
    );

    const topScorelines = Array.from(scoreCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([score, count]) => ({ score, pct: Math.round((count / TOTAL_SIMS) * 100) }));

    return {
      forecast,
      homeWins,
      draws,
      awayWins,
      bttsPct: Math.round((bttsCount / TOTAL_SIMS) * 100),
      over25Pct: Math.round((over25Count / TOTAL_SIMS) * 100),
      homeCsPct: Math.round((homeCsCount / TOTAL_SIMS) * 100),
      matrix: pctMatrix,
      topScorelines,
    };
  }, [focusTeam, compareTeam, fixtures, h2hSimSeed]);

  // 10. Intensity Spider
  const spiderData = useMemo(() => {
    const avg = (getter: (t: NationalTeam) => number) =>
      Math.round(teams.reduce((s, t) => s + getter(t), 0) / Math.max(1, teams.length));
    return [
      {
        axis: 'Pressing',
        teamA: focusTeam.tactical.pressing,
        teamB: compareTeam.tactical.pressing,
        uefaAvg: avg((t) => t.tactical.pressing),
      },
      {
        axis: 'Attack Tempo',
        teamA: focusTeam.tactical.attack,
        teamB: compareTeam.tactical.attack,
        uefaAvg: avg((t) => t.tactical.attack),
      },
      {
        axis: 'Midfield Ctrl',
        teamA: focusTeam.tactical.midfield,
        teamB: compareTeam.tactical.midfield,
        uefaAvg: avg((t) => t.tactical.midfield),
      },
      {
        axis: 'Defense Line',
        teamA: focusTeam.tactical.defense,
        teamB: compareTeam.tactical.defense,
        uefaAvg: avg((t) => t.tactical.defense),
      },
      {
        axis: 'Possession',
        teamA: focusTeam.tactical.possession,
        teamB: compareTeam.tactical.possession,
        uefaAvg: avg((t) => t.tactical.possession),
      },
      {
        axis: 'Set Pieces',
        teamA: focusTeam.tactical.setPieces,
        teamB: compareTeam.tactical.setPieces,
        uefaAvg: avg((t) => t.tactical.setPieces),
      },
    ];
  }, [focusTeam, compareTeam, teams]);

  // 11. Scoring Tempo Histogram across finished fixtures
  const scoringTempoBuckets = useMemo(() => {
    const labels = ['1–15\'', '16–30\'', '31–45+\'', '46–60\'', '61–75\'', '76–90+\''];
    const buckets = labels.map((window) => ({
      window,
      goals: 0,
      homeGoals: 0,
      awayGoals: 0,
    }));

    const relevant = fixtures.filter(
      (f) => f.status === 'finished' && (leagueFilter === 'ALL' ? true : f.league === leagueFilter)
    );

    for (const fx of relevant) {
      const evs =
        fx.goalEvents ??
        generateMatchGoalEvents(fx.id, fx.homeTeamId, fx.awayTeamId, fx.homeScore, fx.awayScore);
      for (const ev of evs) {
        const m = ev.minuteSort;
        const bIdx =
          m <= 15 ? 0 : m <= 30 ? 1 : m <= 45 ? 2 : m <= 60 ? 3 : m <= 75 ? 4 : 5;
        buckets[bIdx].goals += 1;
        if (ev.teamSide === 'home') buckets[bIdx].homeGoals += 1;
        else buckets[bIdx].awayGoals += 1;
      }
    }
    return buckets;
  }, [fixtures, leagueFilter]);

  // 13. Injury & Suspension Report
  const injurySuspensionItems = useMemo(() => {
    const items: Array<{
      id: string;
      player: string;
      teamId: string;
      teamCode: string;
      teamName: string;
      league: LeagueId;
      status: 'Injury / Absent' | 'Suspended' | 'Stand-in Active';
      detail: string;
    }> = [];

    for (const red of CONFIRMED_RED_CARD_INCIDENTS) {
      items.push({
        id: `susp-${red.id}`,
        player: red.player,
        teamId: red.teamId,
        teamCode: red.teamCode,
        teamName: red.teamName,
        league: red.league,
        status: 'Suspended',
        detail: `${red.type} (${red.minute}) · ${red.match} — ${red.notes}`,
      });
    }

    for (const cap of NATIONAL_CAPTAINS) {
      if (
        cap.matchdayCaptainStatus === 'Stand-in' ||
        (cap.matchdayCaptainNote && cap.matchdayCaptainNote.toLowerCase().includes('absent'))
      ) {
        const regularName = cap.captain ?? 'Regular Captain';
        items.push({
          id: `inj-${cap.countryId}`,
          player: regularName,
          teamId: cap.countryId,
          teamCode: TEAM_BY_ID.get(cap.countryId)?.code ?? cap.countryId.toUpperCase(),
          teamName: cap.country,
          league: cap.league,
          status: cap.matchdayCaptainNote?.toLowerCase().includes('injured')
            ? 'Injury / Absent'
            : 'Stand-in Active',
          detail: `${cap.matchdayCaptainNote ?? 'Squad captain absent'} · Armband worn by ${cap.matchdayCaptain ?? 'Stand-in'}`,
        });
      }
    }

    return items
      .filter((i) => (leagueFilter === 'ALL' ? true : i.league === leagueFilter))
      .filter((i) => (injuryFilter === 'ALL' ? true : i.status === injuryFilter));
  }, [leagueFilter, injuryFilter]);

  // 15. League Surprises
  const surpriseDeltas = useMemo(() => {
    return [...flatStandings]
      .filter((r) => (leagueFilter === 'ALL' ? true : r.team.league === leagueFilter))
      .sort((a, b) => b.points - a.points || b.goalDifference - a.goalDifference)
      .map((row, idx) => ({
        row,
        code: row.team.code,
        name: row.team.name,
        fifaRank: row.team.fifaRank,
        liveSeed: idx + 1,
        delta: row.team.fifaRank - (idx + 1),
      }))
      .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
      .slice(0, 20);
  }, [flatStandings, leagueFilter]);

  // 16. Away Specialists
  const awaySpecialists = useMemo(() => {
    const map = new Map<string, { hp: number; hpts: number; hgd: number; ap: number; apts: number; agd: number; awins: number }>();
    for (const fx of fixtures) {
      if (fx.status !== 'finished' || fx.homeScore === null || fx.awayScore === null) continue;
      const h = map.get(fx.homeTeamId) ?? { hp: 0, hpts: 0, hgd: 0, ap: 0, apts: 0, agd: 0, awins: 0 };
      h.hp += 1;
      h.hgd += fx.homeScore - fx.awayScore;
      h.hpts += fx.homeScore > fx.awayScore ? 3 : fx.homeScore === fx.awayScore ? 1 : 0;
      map.set(fx.homeTeamId, h);

      const a = map.get(fx.awayTeamId) ?? { hp: 0, hpts: 0, hgd: 0, ap: 0, apts: 0, agd: 0, awins: 0 };
      a.ap += 1;
      a.agd += fx.awayScore - fx.homeScore;
      a.apts += fx.awayScore > fx.homeScore ? 3 : fx.awayScore === fx.homeScore ? 1 : 0;
      if (fx.awayScore > fx.homeScore) a.awins += 1;
      map.set(fx.awayTeamId, a);
    }
    return filteredTeams
      .map((t) => {
        const s = map.get(t.id) ?? { hp: 1, hpts: 0, hgd: 0, ap: 1, apts: 0, agd: 0, awins: 0 };
        const awayPpg = Number((s.apts / Math.max(1, s.ap)).toFixed(2));
        const homePpg = Number((s.hpts / Math.max(1, s.hp)).toFixed(2));
        return {
          team: t,
          awayPpg,
          homePpg,
          awayGd: s.agd,
          awayMatches: s.ap,
          awayWinPct: Math.round((s.awins / Math.max(1, s.ap)) * 100),
        };
      })
      .sort((a, b) => b.awayPpg - a.awayPpg || b.awayGd - a.awayGd)
      .slice(0, 21);
  }, [filteredTeams, fixtures]);

  const toggleWatchlist = (playerId: string) => {
    setWatchlistIds((prev) =>
      prev.includes(playerId) ? prev.filter((id) => id !== playerId) : [...prev, playerId]
    );
  };

  const focusColors = getNationalTeamColors(focusTeam.id);
  const compareColors = getNationalTeamColors(compareTeam.id);
  const activeModuleMeta = PRO_16_MODULES.find((m) => m.id === activeMod) ?? PRO_16_MODULES[0];

  // Dynamic KPI strip items per active module
  const kpiItems: KpiMetricItem[] = useMemo(() => {
    switch (activeMod) {
      case 'tactical_efficiency': {
        const top = tacticalEfficiencyData[0];
        return [
          { label: 'Top Formation', value: top?.formation ?? '4-3-3', context: `${top?.count ?? 0} nations tracked`, tone: 'accent' },
          { label: 'Peak Efficiency Idx', value: `${top?.efficiencyIdx ?? 78}/100`, context: 'Simulated Est. composite', tone: 'positive' },
          { label: 'Active Focus System', value: focusTeam.formation, context: `${focusTeam.name} (${focusTeam.managerWinPct}% win)` },
          { label: 'Distinct Formations', value: String(tacticalEfficiencyData.length), context: `Across ${filteredTeams.length} nations` },
        ];
      }
      case 'defensive_resilience': {
        const top = defensiveResilienceData[0];
        const avgGa = (
          defensiveResilienceData.reduce((s, d) => s + d.gaPerMatch, 0) /
          Math.max(1, defensiveResilienceData.length)
        ).toFixed(2);
        return [
          { label: 'Best Clean Sheet %', value: `${top?.csPct ?? 0}%`, context: `${top?.team.name ?? 'N/A'} (${top?.cleanSheets}/${top?.played})`, tone: 'positive' },
          { label: 'Top Resilience Idx', value: `${top?.resilienceScore ?? 80}/100`, context: 'Model Rating', tone: 'accent' },
          { label: 'Cohort Avg GA/Match', value: avgGa, context: `Top ${defensiveResilienceData.length} defensive units` },
          { label: 'Lowest GA Rate', value: `${Math.min(...defensiveResilienceData.map((d) => d.gaPerMatch)).toFixed(2)}`, context: 'Goals conceded per 90' },
        ];
      }
      case 'form_36': {
        const leader = formRows[0];
        const avgPts = (
          formRows.reduce((s, r) => s + r.points, 0) / Math.max(1, formRows.length)
        ).toFixed(1);
        return [
          { label: 'Form Cohort', value: formScope === 'top36' ? 'Top 36 Seeds' : 'All 54 Nations', context: `${formRows.length} active entries`, tone: 'accent' },
          { label: 'Points Leader', value: `${leader?.points ?? 0} pts`, context: `${leader?.team.name ?? ''} (GD ${leader?.goalDifference ?? 0 >= 0 ? '+' : ''}${leader?.goalDifference ?? 0})`, tone: 'positive' },
          { label: 'Cohort Avg Points', value: avgPts, context: 'Through MD6 group phase' },
          { label: 'Focus Team Form', value: flatStandings.find((r) => r.team.id === focusTeam.id)?.form.join('') ?? 'WWDWW', context: focusTeam.name },
        ];
      }
      case 'xg_gap': {
        const maxOver = [...xgGapData].sort((a, b) => b.delta - a.delta)[0];
        const maxUnder = [...xgGapData].sort((a, b) => a.delta - b.delta)[0];
        return [
          { label: 'Top Clinical Over-Perf.', value: `+${maxOver?.delta ?? 0}`, context: `${maxOver?.team.name ?? ''} (${maxOver?.gf}G vs ${maxOver?.xg} xG)`, tone: 'positive' },
          { label: 'Biggest Under-Perf.', value: `${maxUnder?.delta ?? 0}`, context: `${maxUnder?.team.name ?? ''} (${maxUnder?.gf}G vs ${maxUnder?.xg} xG)`, tone: 'negative' },
          { label: 'Best Conversion Ratio', value: `${Math.max(...xgGapData.map((d) => d.conversionRatio)).toFixed(2)}×`, context: 'Goals per Expected Goal', tone: 'accent' },
          { label: 'Model Sample Size', value: `${xgGapData.length} Nations`, context: 'Estimated Match xG Baseline' },
        ];
      }
      case 'weakness_grid': {
        const def = focusTeam.tactical.defense;
        return [
          { label: 'Focus Defense Line', value: `${def}/100`, context: `${focusTeam.name} tactical rating`, tone: def >= 80 ? 'positive' : 'accent' },
          { label: 'Press Resistance', value: `${focusTeam.tactical.midfield}/100`, context: 'Midfield retention index' },
          { label: 'Set-Piece Vulnerability', value: `${Math.min(68, Math.max(22, 34 + Math.round((100 - def) * 0.6)))}%`, context: 'Simulated Telemetry Risk', tone: 'negative' },
          { label: 'League Tier', value: `League ${focusTeam.league}`, context: `Group ${focusTeam.group} · UNL #${focusTeam.unlRank}` },
        ];
      }
      case 'milestones': {
        const topScorer = OFFICIAL_2026_TOP_SCORERS[0];
        const topAssist = OFFICIAL_2026_TOP_ASSISTS[0];
        const topCaps = [...players].sort((a, b) => b.caps - a.caps)[0];
        return [
          { label: '2026–27 Golden Boot', value: `${topScorer?.goals ?? 0} Goals`, context: `${topScorer?.player ?? ''} (${topScorer?.teamCode ?? ''})`, tone: 'positive' },
          { label: 'Top Creator', value: `${topAssist?.assists ?? 0} Assists`, context: `${topAssist?.player ?? ''} (${topAssist?.teamCode ?? ''})`, tone: 'accent' },
          { label: 'Most Capped Active', value: `${topCaps?.caps ?? 0} Caps`, context: `${topCaps?.name ?? ''} (${topCaps?.teamCode ?? ''})` },
          { label: 'UNL Finals Editions', value: `${HISTORICAL_EDITIONS.length}`, context: '2019–2025 Verified Champions' },
        ];
      }
      case 'referees': {
        const activeRef = officialsTelemetry.find((o) => o.label === selectedRefName) ?? officialsTelemetry[0];
        const avgCards = (
          officialsTelemetry.reduce((s, o) => s + o.cardsPerMatch, 0) /
          Math.max(1, officialsTelemetry.length)
        ).toFixed(2);
        return [
          { label: 'Selected Official', value: activeRef?.name.split(' ').slice(-1)[0] ?? 'Zwayer', context: `${activeRef?.country ?? ''} · ${activeRef?.matches ?? 0} matches`, tone: 'accent' },
          { label: 'Cards / Match', value: `${activeRef?.cardsPerMatch ?? 4.1}`, context: `Roster mean: ${avgCards} C/M` },
          { label: 'Penalty Award Rate', value: `${activeRef?.penaltiesRate ?? '0.28'}`, context: 'Per match average' },
          { label: 'UEFA Elite Panel', value: `${officialsTelemetry.length}`, context: 'Filtered officials tracked' },
        ];
      }
      case 'md_mvps': {
        const leader = mdMvpEntries[0]?.potm;
        return [
          { label: `MD${mvpMatchday} #1 MVP`, value: leader?.playerName.split(' ').slice(-1)[0] ?? 'N/A', context: `${leader?.winnerTeamCode ?? ''} · ${leader?.scoreLine ?? ''}`, tone: 'accent' },
          { label: 'Peak Model Rating', value: `${leader?.rating ?? '9.0'}/10`, context: `${leader?.goalsInMatch ?? 0}G ${leader?.assistsInMatch ?? 0}A`, tone: 'positive' },
          { label: 'Pass Accuracy', value: `${leader?.passAccPct ?? 90}%`, context: `${leader?.keyPasses ?? 0} key passes created` },
          { label: 'Fixtures Evaluated', value: `${mdMvpEntries.length}`, context: `Matchday ${mvpMatchday} honours` },
        ];
      }
      case 'h2h_sim': {
        return [
          { label: `${focusTeam.code} Win Prob`, value: `${h2hSimResult.forecast.homeWinPct}%`, context: `${h2hSimResult.homeWins}/400 Monte Carlo runs`, tone: 'accent' },
          { label: `${compareTeam.code} Win Prob`, value: `${h2hSimResult.forecast.awayWinPct}%`, context: `${h2hSimResult.awayWins}/400 Monte Carlo runs` },
          { label: 'BTTS Probability', value: `${h2hSimResult.bttsPct}%`, context: `Over 2.5 Goals: ${h2hSimResult.over25Pct}%`, tone: 'positive' },
          { label: 'Top Scoreline', value: h2hSimResult.topScorelines[0]?.score ?? '1–1', context: `${h2hSimResult.topScorelines[0]?.pct ?? 18}% likelihood` },
        ];
      }
      case 'intensity_spider': {
        const avgA = Math.round(spiderData.reduce((s, d) => s + d.teamA, 0) / spiderData.length);
        const avgB = Math.round(spiderData.reduce((s, d) => s + d.teamB, 0) / spiderData.length);
        const topAxis = [...spiderData].sort((a, b) => b.teamA - a.teamA)[0];
        return [
          { label: `${focusTeam.code} Composite`, value: `${avgA}/100`, context: '6-axis tactical mean (Model)', tone: 'accent' },
          { label: `${compareTeam.code} Composite`, value: `${avgB}/100`, context: `Net gap: ${avgA - avgB >= 0 ? '+' : ''}${avgA - avgB}`, tone: avgA >= avgB ? 'positive' : 'negative' },
          { label: 'Peak Phase', value: topAxis?.axis ?? 'Midfield', context: `${focusTeam.code} ${topAxis?.teamA ?? 80}/100` },
          { label: 'Playing Archetype', value: focusTeam.playingStyle.split(' ').slice(0, 2).join(' '), context: focusTeam.formation },
        ];
      }
      case 'timeline_goalchain': {
        const totalGoals = scoringTempoBuckets.reduce((s, b) => s + b.goals, 0);
        const lateGoals = scoringTempoBuckets[5]?.goals ?? 0;
        const latePct = Math.round((lateGoals / Math.max(1, totalGoals)) * 100);
        const secondHalf = (scoringTempoBuckets[3]?.goals ?? 0) + (scoringTempoBuckets[4]?.goals ?? 0) + lateGoals;
        return [
          { label: 'Goals Sampled', value: `${totalGoals}`, context: leagueFilter === 'ALL' ? 'All 54 nations' : `League ${leagueFilter} fixtures`, tone: 'accent' },
          { label: 'Late Drama (76–90+\')', value: `${latePct}%`, context: `${lateGoals} decisive late goals`, tone: 'positive' },
          { label: '2nd-Half Share', value: `${Math.round((secondHalf / Math.max(1, totalGoals)) * 100)}%`, context: `${secondHalf} vs ${totalGoals - secondHalf} 1st-half` },
          { label: 'Selected Match', value: selectedChainFxId.toUpperCase().slice(0, 10), context: 'Full goal-chain replay below' },
        ];
      }
      case 'pitch_view': {
        const fmt = pitchFormationOverride || focusTeam.formation;
        const xi = buildHighestRatedXiForFormation(focusTeam, fmt);
        const exactMatches = xi.slots.filter((s) => s.isExactRoleMatch).length;
        return [
          { label: 'Active Formation', value: fmt, context: `${focusTeam.name} Tactical XI`, tone: 'accent' },
          { label: 'XI Avg Rating Est.', value: `${xi.averageRating}`, context: `${exactMatches}/11 natural role fits`, tone: 'positive' },
          { label: 'Elo Strength', value: `${focusTeam.eloRating}`, context: `FIFA #${focusTeam.fifaRank} · UNL #${focusTeam.unlRank}` },
          { label: 'Manager Tenure', value: focusTeam.manager.split(' ').slice(-1)[0], context: `${focusTeam.managerWinPct}% win rate` },
        ];
      }
      case 'injury_report': {
        const susp = injurySuspensionItems.filter((i) => i.status === 'Suspended').length;
        const inj = injurySuspensionItems.filter((i) => i.status === 'Injury / Absent').length;
        const standIn = injurySuspensionItems.filter((i) => i.status === 'Stand-in Active').length;
        return [
          { label: 'Tracked Cases', value: `${injurySuspensionItems.length}`, context: 'Nov 2026–Mar 2027 window', tone: 'accent' },
          { label: 'Confirmed Suspensions', value: `${susp}`, context: 'Red card bans carried forward', tone: 'negative' },
          { label: 'Injury / Captain Absent', value: `${inj}`, context: 'Verified squad absences' },
          { label: 'Stand-in Captains', value: `${standIn}`, context: 'Emergency armband holders', tone: 'positive' },
        ];
      }
      case 'watchlist': {
        const watched = players.filter((p) => watchlistIds.includes(p.id));
        const totalGoals = watched.reduce((s, p) => s + p.internationalGoals, 0);
        const avgCaps = Math.round(watched.reduce((s, p) => s + p.caps, 0) / Math.max(1, watched.length));
        return [
          { label: 'Shortlisted Players', value: `${watched.length}`, context: 'Persisted in local browser', tone: 'accent' },
          { label: 'Combined Intl Goals', value: `${totalGoals}`, context: 'Across watched pool', tone: 'positive' },
          { label: 'Avg Senior Caps', value: `${watched.length ? avgCaps : 0}`, context: 'International experience' },
          { label: 'Global Pool Tracked', value: `${players.length}`, context: 'Across 54 UEFA nations' },
        ];
      }
      case 'league_surprises': {
        const climber = [...surpriseDeltas].sort((a, b) => b.delta - a.delta)[0];
        const slider = [...surpriseDeltas].sort((a, b) => a.delta - b.delta)[0];
        return [
          { label: 'Top Over-Achiever', value: `+${climber?.delta ?? 0} pos`, context: `${climber?.name ?? ''} (FIFA #${climber?.fifaRank} → #${climber?.liveSeed})`, tone: 'positive' },
          { label: 'Biggest Ranking Drop', value: `${slider?.delta ?? 0} pos`, context: `${slider?.name ?? ''} (FIFA #${slider?.fifaRank} → #${slider?.liveSeed})`, tone: 'negative' },
          { label: 'Movers Analyzed', value: `${surpriseDeltas.length}`, context: 'FIFA vs UNL Live Standing' },
          { label: 'Filter Scope', value: leagueFilter === 'ALL' ? 'All 54' : `League ${leagueFilter}`, context: 'UEFA Nations League 2026–27' },
        ];
      }
      case 'away_specialists': {
        const top = awaySpecialists[0];
        const ratio = top ? (top.awayPpg / Math.max(0.5, top.homePpg)).toFixed(2) : '1.00';
        return [
          { label: 'Top Road PPG', value: `${top?.awayPpg ?? 0}`, context: `${top?.team.name ?? ''} (${top?.awayMatches ?? 0} away matches)`, tone: 'positive' },
          { label: 'Best Away GD', value: `${(top?.awayGd ?? 0) >= 0 ? '+' : ''}${top?.awayGd ?? 0}`, context: `Away Win Rate: ${top?.awayWinPct ?? 0}%`, tone: 'accent' },
          { label: 'Road/Home Ratio', value: `${ratio}×`, context: 'Away vs Home points multiplier' },
          { label: 'Road Cohort Size', value: `${awaySpecialists.length}`, context: 'Sorted by Away PPG & GD' },
        ];
      }
    }
  }, [
    activeMod,
    tacticalEfficiencyData,
    focusTeam,
    filteredTeams.length,
    defensiveResilienceData,
    formRows,
    formScope,
    flatStandings,
    xgGapData,
    players,
    officialsTelemetry,
    selectedRefName,
    mdMvpEntries,
    mvpMatchday,
    h2hSimResult,
    compareTeam,
    spiderData,
    scoringTempoBuckets,
    leagueFilter,
    selectedChainFxId,
    pitchFormationOverride,
    injurySuspensionItems,
    watchlistIds,
    surpriseDeltas,
    awaySpecialists,
  ]);

  // Summary snippets for All-16 Overview Matrix
  const overviewCards = useMemo(() => {
    const topEff = tacticalEfficiencyData[0];
    const topDef = defensiveResilienceData[0];
    const topForm = formRows[0];
    const topXg = xgGapData[0];
    const topScorer = OFFICIAL_2026_TOP_SCORERS[0];
    const topRef = officialsTelemetry[0];
    const topMvp = mdMvpEntries[0]?.potm;
    const topClimber = [...surpriseDeltas].sort((a, b) => b.delta - a.delta)[0];
    const topAway = awaySpecialists[0];

    const summaryById: Record<ProModule16Id, { headline: string; sub: string }> = {
      tactical_efficiency: { headline: `${topEff?.formation ?? '4-3-3'} · ${topEff?.avgWin ?? 65}% Win`, sub: `${topEff?.count ?? 0} nations · Eff Idx ${topEff?.efficiencyIdx ?? 75}` },
      defensive_resilience: { headline: `${topDef?.team.code ?? 'ESP'} · ${topDef?.csPct ?? 60}% CS`, sub: `${topDef?.gaPerMatch ?? 0.5} GA/M · Score ${topDef?.resilienceScore ?? 85}` },
      form_36: { headline: `${topForm?.team.code ?? 'ESP'} · ${topForm?.points ?? 15} pts`, sub: `${formScope === 'top36' ? 'Top 36' : 'All 54'} · ${topForm?.form.join('') ?? 'WWWWW'}` },
      xg_gap: { headline: `${topXg?.team.code ?? 'GER'} · ${topXg && topXg.delta >= 0 ? '+' : ''}${topXg?.delta ?? 0}`, sub: `${topXg?.gf ?? 0} GF vs ${topXg?.xg ?? 0} Est. xG` },
      weakness_grid: { headline: `${focusTeam.code} · DEF ${focusTeam.tactical.defense}`, sub: '6-Corridor Vulnerability + Pitch Zone Map' },
      milestones: { headline: `${topScorer?.player.split(' ').slice(-1)[0] ?? 'Goals'} · ${topScorer?.goals ?? 0}G`, sub: 'Golden Boot, Assists, Centurions & Titles' },
      referees: { headline: `${topRef?.name.split(' ').slice(-1)[0] ?? 'Zwayer'} · ${topRef?.cardsPerMatch ?? 4.2} C/M`, sub: `${officialsTelemetry.length} UEFA Elite Officials` },
      md_mvps: { headline: `${topMvp?.playerName.split(' ').slice(-1)[0] ?? 'MVP'} · ${topMvp?.rating ?? '9.0'}★`, sub: `MD${mvpMatchday} League A Honours` },
      h2h_sim: { headline: `${focusTeam.code} ${h2hSimResult.forecast.homeWinPct}% vs ${compareTeam.code} ${h2hSimResult.forecast.awayWinPct}%`, sub: '400-Run Monte Carlo + 5×5 Scoreline Grid' },
      intensity_spider: { headline: `${focusTeam.code} vs ${compareTeam.code}`, sub: '6-Axis Tactical Radar & Edge Deltas' },
      timeline_goalchain: { headline: `${scoringTempoBuckets.reduce((s, b) => s + b.goals, 0)} Goals Timed`, sub: '15-Min Tempo Histogram & Match Replay' },
      pitch_view: { headline: `${focusTeam.code} (${focusTeam.formation})`, sub: 'Interactive 11-Man Tactical XI & Zone Heat' },
      injury_report: { headline: `${injurySuspensionItems.length} Active Cases`, sub: 'Nov 2026 Stand-ins & Red-Card Bans' },
      watchlist: { headline: `${watchlistIds.length} Shortlisted`, sub: 'Saved Player Scouting Comparison' },
      league_surprises: { headline: `${topClimber?.code ?? 'N/A'} +${topClimber?.delta ?? 0} pos`, sub: 'FIFA Pre-Rank vs Live UNL Standings' },
      away_specialists: { headline: `${topAway?.team.code ?? 'N/A'} · ${topAway?.awayPpg ?? 0} PPG`, sub: `Away GD ${(topAway?.awayGd ?? 0) >= 0 ? '+' : ''}${topAway?.awayGd ?? 0}` },
    };
    return summaryById;
  }, [
    tacticalEfficiencyData,
    defensiveResilienceData,
    formRows,
    formScope,
    xgGapData,
    focusTeam,
    officialsTelemetry,
    mdMvpEntries,
    mvpMatchday,
    h2hSimResult,
    compareTeam,
    scoringTempoBuckets,
    injurySuspensionItems.length,
    watchlistIds.length,
    surpriseDeltas,
    awaySpecialists,
  ]);

  const outerClasses = isFullView
    ? 'fixed inset-0 z-50 bg-slate-50 dark:bg-[#050814] flex flex-col overflow-hidden'
    : 'unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-4 sm:p-6 space-y-5';

  const sectionNode = (
    <section
      data-testid="pro-lab-16-modules"
      aria-label="Advanced Analytical Suite · 16 Specialized Modules"
      className={outerClasses}
    >
      {/* Top Analytical Lab Bar */}
      <div
        className={`flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
          isFullView
            ? 'px-5 py-3.5 border-b border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#080f24]/95 backdrop-blur-xl shrink-0'
            : ''
        }`}
      >
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
            <Compass className="w-4 h-4 text-amber-500 dark:text-[#F5B800] shrink-0" />
            <span className="font-semibold text-blue-700 dark:text-sky-300">
              Advanced Analytical Suite · 16 Specialized Modules
            </span>
            <span aria-hidden="true">·</span>
            <span>Simulated metrics &amp; ratings clearly labeled</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            Tactical Intelligence, Telemetry &amp; Simulation Lab
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Deep Dive vs All 16 Overview Segmented Switch */}
          <div
            role="group"
            aria-label="Analytical workspace view mode"
            className="inline-flex items-center p-0.5 rounded-xl bg-slate-200/80 dark:bg-[#0d1633] border border-slate-300 dark:border-white/12 text-xs"
          >
            <button
              type="button"
              onClick={() => setWorkspaceMode('deep_dive')}
              className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                workspaceMode === 'deep_dive'
                  ? 'unl-active-tab text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Module Deep Dive
            </button>
            <button
              type="button"
              onClick={() => setWorkspaceMode('overview_16')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                workspaceMode === 'overview_16'
                  ? 'unl-active-tab text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>All 16 Matrix</span>
            </button>
          </div>

          <button
            type="button"
            data-testid="pro-lab-fullview-toggle"
            onClick={() => setIsFullView((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors border ${
              isFullView
                ? 'bg-rose-600 hover:bg-rose-500 border-rose-500 text-white'
                : 'bg-white dark:bg-[#101835] hover:border-blue-500 border-slate-300 dark:border-white/15 text-slate-900 dark:text-white'
            }`}
          >
            {isFullView ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span>{isFullView ? 'Exit Full View' : 'Full View'}</span>
          </button>

          {onOpenFullModules && !isFullView && (
            <button
              type="button"
              onClick={onOpenFullModules}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl unl-active-tab text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              <span>20-Module Hub</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Main Workspace Body */}
      <div
        className={
          isFullView
            ? 'flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-5'
            : 'space-y-5'
        }
      >
        {/* Shared League & Nation Context Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 py-2.5 px-3.5 rounded-xl bg-slate-100/80 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['ALL', 'A', 'B', 'C', 'D'] as const).map((lg) => (
              <button
                key={lg}
                type="button"
                onClick={() => setLeagueFilter(lg)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                  leagueFilter === lg
                    ? 'unl-active-tab text-white'
                    : 'bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-300'
                }`}
              >
                {lg === 'ALL' ? 'All 54 Nations' : `League ${lg}`}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              aria-label="Select primary nation for Pro Lab modules"
              value={focusTeamId}
              onChange={(e) => {
                setFocusTeamId(e.target.value);
                setPitchFormationOverride('');
                setPitchSlotIdx(0);
              }}
              className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#101835] border border-slate-300 dark:border-white/15 text-xs text-slate-900 dark:text-white"
            >
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  Primary: {t.name} ({t.group})
                </option>
              ))}
            </select>

            <select
              aria-label="Select comparison nation"
              value={compareTeamId}
              onChange={(e) => setCompareTeamId(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#101835] border border-slate-300 dark:border-white/15 text-xs text-slate-900 dark:text-white"
            >
              {teams
                .filter((t) => t.id !== focusTeamId)
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    Compare: {t.name} ({t.group})
                  </option>
                ))}
            </select>
          </div>
        </div>

        {/* Mode A: All 16 Pro Modules Executive Matrix Overview */}
        {workspaceMode === 'overview_16' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {PRO_16_MODULES.map((mod) => {
              const Icon = mod.icon;
              const sum = overviewCards[mod.id];
              const active = activeMod === mod.id;
              return (
                <button
                  key={mod.id}
                  type="button"
                  data-testid={`pro-mod-btn-${mod.id}`}
                  onClick={() => {
                    setActiveMod(mod.id);
                    setWorkspaceMode('deep_dive');
                  }}
                  className={`text-left rounded-xl border p-4 space-y-2.5 transition-all cursor-pointer ${
                    active
                      ? 'bg-sky-50/90 dark:bg-[#14224a] border-blue-500 dark:border-sky-400 shadow-md'
                      : 'bg-white dark:bg-[#0e1630] border-slate-200 dark:border-white/10 hover:border-blue-400 dark:hover:border-sky-400/50'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1.5 font-mono font-bold text-blue-700 dark:text-sky-300 tabular-nums">
                      <Icon className="w-3.5 h-3.5" />
                      <span>{mod.num < 10 ? `0${mod.num}` : mod.num}. {mod.category}</span>
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 opacity-60" />
                  </div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                    {mod.label}
                  </div>
                  <div className="pt-1 border-t border-slate-100 dark:border-white/8 space-y-0.5">
                    <div className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300 tabular-nums truncate">
                      {sum.headline}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {sum.sub}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Mode B: Sidebar + Full-Width Module Deep Dive Canvas */}
        {workspaceMode === 'deep_dive' && (
          <div className="grid grid-cols-1 xl:grid-cols-[260px_1fr] gap-5 items-start">
            {/* Left Sidebar Navigator (Horizontal Rail on <xl, Vertical Sidebar on xl+) */}
            <aside
              aria-label="16 Pro Modules Navigator"
              className="xl:sticky xl:top-4 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0b1228] p-2.5"
            >
              <div className="px-2 pb-2 mb-2 border-b border-slate-200 dark:border-white/10 flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
                <span>All 16 Pro Modules</span>
                <span className="tabular-nums">{activeModuleMeta.num}/16</span>
              </div>
              <div className="flex xl:flex-col gap-1 overflow-x-auto xl:overflow-x-visible pb-1 xl:pb-0">
                {PRO_16_MODULES.map((mod) => {
                  const Icon = mod.icon;
                  const active = activeMod === mod.id;
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      data-testid={`pro-mod-btn-${mod.id}`}
                      onClick={() => setActiveMod(mod.id)}
                      className={`shrink-0 xl:w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left text-xs transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'unl-active-tab text-white font-semibold shadow-sm'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2 min-w-0">
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span className="font-mono text-[10px] opacity-75 tabular-nums w-4">
                          {mod.num < 10 ? `0${mod.num}` : mod.num}
                        </span>
                        <span className="truncate">{mod.label}</span>
                      </span>
                      <span
                        className={`hidden sm:inline text-[10px] font-mono ${
                          active ? 'text-sky-100' : 'text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        {mod.category}
                      </span>
                    </button>
                  );
                })}
              </div>
            </aside>

            {/* Right Main Visualization & Analysis Stage */}
            <div
              data-testid={`pro-mod-panel-${activeMod}`}
              className="rounded-2xl border border-slate-200 dark:border-white/12 bg-slate-50/75 dark:bg-[#0a1024]/85 p-4 sm:p-5 space-y-5 min-w-0"
            >
              {/* Module KPI Telemetry Strip */}
              <KpiTelemetryRibbon items={kpiItems} />

              {/* 1. Tactical Efficiency */}
              {activeMod === 'tactical_efficiency' && (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                      1. Tactical Efficiency &amp; Formation Intelligence (Simulated Est.)
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Formation Elo efficiency, pressing vs midfield control mapping, and live UNL goal differential per tactical shape.
                    </p>
                  </div>

                  <TacticalEfficiencyCharts
                    formations={tacticalEfficiencyData}
                    teams={filteredTeams}
                    focusTeamId={focusTeam.id}
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {tacticalEfficiencyData.map((item) => (
                      <div
                        key={item.formation}
                        className="rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 p-4 space-y-2.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-lg font-bold text-slate-900 dark:text-white">
                            {item.formation}
                          </span>
                          <span className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                            Eff {item.efficiencyIdx}/100 · {item.avgWin}% Win
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-[#2B8CE5] to-[#22B14C]"
                            style={{ width: `${item.efficiencyIdx}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                          <span>{item.count} Teams · Avg GD {item.avgGd >= 0 ? `+${item.avgGd}` : item.avgGd}</span>
                          <span>Elo {item.avgElo}</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {item.sampleTeams.map((st) => (
                            <button
                              key={st.id}
                              type="button"
                              onClick={() => onSelectNation(st.id)}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 text-[11px] font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
                            >
                              <NationalFlag code={st.code} size="xs" />
                              <span>{st.code}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 2. Defensive Resilience */}
              {activeMod === 'defensive_resilience' && (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                      2. Defensive Resilience &amp; Clean-Sheet Prevention
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Dual-axis clean-sheet vs goals-conceded visualization paired with a composite Resilience Index (Simulated Est.).
                    </p>
                  </div>

                  <DefensiveResilienceCharts rows={defensiveResilienceData} />

                  <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#101835]">
                    <table className="w-full text-xs text-left">
                      <thead className="border-b border-slate-200 dark:border-white/10 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                        <tr>
                          <th className="py-2.5 px-3">Rank</th>
                          <th className="py-2.5 px-3">Nation</th>
                          <th className="py-2.5 px-3 text-right">Clean Sheets</th>
                          <th className="py-2.5 px-3 text-right">CS %</th>
                          <th className="py-2.5 px-3 text-right">GA / Match</th>
                          <th className="py-2.5 px-3 text-right">Resilience Idx</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-white/6">
                        {defensiveResilienceData.slice(0, 15).map((d, idx) => (
                          <tr
                            key={d.team.id}
                            onClick={() => onSelectNation(d.team.id)}
                            className="hover:bg-slate-50 dark:hover:bg-white/[0.04] cursor-pointer"
                          >
                            <td className="py-2 px-3 font-mono text-slate-400 tabular-nums">#{idx + 1}</td>
                            <td className="py-2 px-3">
                              <span className="inline-flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                                <NationalFlag code={d.team.code} shape="diamond" size="xs" />
                                <span>{d.team.name}</span>
                              </span>
                            </td>
                            <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                              {d.cleanSheets}/{d.played}
                            </td>
                            <td className="py-2 px-3 text-right font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
                              {d.csPct}%
                            </td>
                            <td className="py-2 px-3 text-right font-mono tabular-nums text-rose-600 dark:text-rose-400">
                              {d.gaPerMatch}
                            </td>
                            <td className="py-2 px-3 text-right font-mono font-bold tabular-nums text-blue-700 dark:text-sky-300">
                              {d.resilienceScore}/100
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 3. 36-Nation Form */}
              {activeMod === 'form_36' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                        3. 36-Nation Rolling Form &amp; Matchday Trajectory (Top 36 · All 54)
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        Cumulative points trajectory MD1–MD6 alongside rolling W/D/L streaks and momentum scores.
                      </p>
                    </div>
                    <div className="inline-flex rounded-xl p-0.5 bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/12 text-xs">
                      <button
                        type="button"
                        onClick={() => setFormScope('top36')}
                        className={`px-3 py-1 rounded-lg font-semibold whitespace-nowrap cursor-pointer ${
                          formScope === 'top36' ? 'unl-active-tab text-white' : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        Top 36
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormScope('all54')}
                        className={`px-3 py-1 rounded-lg font-semibold whitespace-nowrap cursor-pointer ${
                          formScope === 'all54' ? 'unl-active-tab text-white' : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        All 54
                      </button>
                    </div>
                  </div>

                  <FormTrajectoryChart seriesTeams={formTrajectorySeries} />

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[420px] overflow-y-auto pr-1">
                    {formRows.map((r) => {
                      const momentum = Math.min(99, Math.max(25, 50 + r.points * 3 + r.goalDifference * 2));
                      return (
                        <button
                          key={r.team.id}
                          type="button"
                          onClick={() => onSelectNation(r.team.id)}
                          className="text-left rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 hover:border-blue-400 p-3.5 space-y-2 cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="inline-flex items-center gap-2 font-bold text-slate-900 dark:text-white truncate">
                              <NationalFlag code={r.team.code} shape="diamond" size="xs" />
                              <span className="truncate">{r.team.name}</span>
                            </span>
                            <span className="font-mono font-bold text-blue-700 dark:text-sky-300 tabular-nums shrink-0">
                              {r.points} pts · Idx {momentum}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1">
                              {r.form.map((res, i) => (
                                <span
                                  key={i}
                                  className={`w-5 h-5 rounded-full text-[10px] font-bold inline-flex items-center justify-center text-white ${
                                    res === 'W' ? 'bg-[#22B14C]' : res === 'D' ? 'bg-slate-500' : 'bg-[#E52B2B]'
                                  }`}
                                >
                                  {res}
                                </span>
                              ))}
                            </div>
                            <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                              Seed #{r.team.unlRank} · GD {r.goalDifference >= 0 ? `+${r.goalDifference}` : r.goalDifference}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 4. xG Gap */}
              {activeMod === 'xg_gap' && (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                      4. Expected Goals (xG) Performance Gap &amp; Conversion Efficiency (Model Est.)
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Side-by-side Goals Scored vs Model xG and diverging finishing efficiency delta across all finished matches.
                    </p>
                  </div>

                  <XgGapCharts data={xgGapData} />

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {xgGapData.slice(0, 15).map((item) => (
                      <button
                        key={item.team.id}
                        type="button"
                        onClick={() => onSelectNation(item.team.id)}
                        className="text-left rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 hover:border-blue-400 p-3.5 space-y-1.5 cursor-pointer"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="inline-flex items-center gap-2 font-bold text-slate-900 dark:text-white">
                            <NationalFlag code={item.team.code} shape="diamond" size="xs" />
                            <span>{item.team.name}</span>
                          </span>
                          <span
                            className={`font-mono font-bold tabular-nums ${
                              item.delta >= 0
                                ? 'text-emerald-700 dark:text-emerald-300'
                                : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {item.delta >= 0 ? `+${item.delta}` : item.delta} GF–xG
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                          <span>GF {item.gf} / xG {item.xg}</span>
                          <span>Ratio {item.conversionRatio}× · xGA {item.xga}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* 5. Weakness Grid */}
              {activeMod === 'weakness_grid' && (() => {
                const seedBase = 100 - focusTeam.tactical.defense;
                const zones = [
                  { label: 'Set Pieces & Aerials', pct: Math.min(68, Math.max(22, 34 + Math.round(seedBase * 0.6))), benchmark: 39 },
                  { label: 'High-Press Bypass', pct: Math.min(65, Math.max(20, 30 + Math.round((100 - focusTeam.tactical.pressing) * 0.45))), benchmark: 37 },
                  { label: 'Wide Counters', pct: Math.min(64, Math.max(22, 32 + Math.round(seedBase * 0.55))), benchmark: 38 },
                  { label: 'Left Half-Space', pct: Math.min(66, Math.max(21, 36 + Math.round(seedBase * 0.5))), benchmark: 40 },
                  { label: 'Zone 14 Cutbacks', pct: Math.min(62, Math.max(19, 29 + Math.round(seedBase * 0.52))), benchmark: 35 },
                  { label: 'Right Half-Space', pct: Math.min(69, Math.max(24, 37 + Math.round(seedBase * 0.58))), benchmark: 41 },
                ];
                return (
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                        5. 6-Zone Defensive Weakness Grid — {focusTeam.name} (Simulated Telemetry)
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        Visualizes tactical corridor exposure against UEFA 54-nation baselines alongside live pitch zone possession heat.
                      </p>
                    </div>

                    <WeaknessCorridorChart zones={zones} teamName={focusTeam.name} />

                    <PitchZoneHeatmapPanel
                      team={focusTeam}
                      teams={teams}
                      onChangeTeamId={setFocusTeamId}
                    />
                  </div>
                );
              })()}

              {/* 6. Milestones */}
              {activeMod === 'milestones' && (() => {
                const capLeaders = [...players].sort((a, b) => b.caps - a.caps).slice(0, 6);
                return (
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                        6. 2026–27 UEFA Nations League Milestones &amp; Career Centurions
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        Golden Boot race chart, appearance centurions tracker, top creators, and verified UNL Finals champions.
                      </p>
                    </div>

                    <MilestonesChart scorers={OFFICIAL_2026_TOP_SCORERS} capLeaders={capLeaders} />

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                      <div className="rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 p-4 space-y-2.5">
                        <div className="text-xs font-bold text-amber-600 dark:text-[#F5B800] flex items-center gap-1.5">
                          <Trophy className="w-3.5 h-3.5" />
                          <span>2026–27 Top Scorers</span>
                        </div>
                        {OFFICIAL_2026_TOP_SCORERS.slice(0, 6).map((s) => (
                          <button
                            key={`${s.player}-${s.teamId}`}
                            type="button"
                            onClick={() => onSelectNation(s.teamId)}
                            className="w-full flex items-center justify-between text-xs py-1 border-b border-slate-100 dark:border-white/6 hover:text-blue-600 cursor-pointer"
                          >
                            <span className="inline-flex items-center gap-2 font-semibold text-slate-900 dark:text-white truncate">
                              <NationalFlag code={s.teamCode} size="xs" />
                              <span className="truncate">{s.player}</span>
                            </span>
                            <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                              {s.goals}G
                            </span>
                          </button>
                        ))}
                      </div>

                      <div className="rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 p-4 space-y-2.5">
                        <div className="text-xs font-bold text-blue-700 dark:text-sky-300 flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Top Creators &amp; Centurions</span>
                        </div>
                        {OFFICIAL_2026_TOP_ASSISTS.slice(0, 3).map((a) => (
                          <button
                            key={`${a.player}-${a.teamId}`}
                            type="button"
                            onClick={() => onSelectNation(a.teamId)}
                            className="w-full flex items-center justify-between text-xs py-1 border-b border-slate-100 dark:border-white/6 cursor-pointer"
                          >
                            <span className="inline-flex items-center gap-2 font-semibold text-slate-900 dark:text-white truncate">
                              <NationalFlag code={a.teamCode} size="xs" />
                              <span className="truncate">{a.player}</span>
                            </span>
                            <span className="font-mono font-bold text-blue-700 dark:text-sky-300 tabular-nums">
                              {a.assists}A
                            </span>
                          </button>
                        ))}
                        {capLeaders.slice(0, 3).map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => onSelectNation(p.teamId)}
                            className="w-full flex items-center justify-between text-xs py-1 border-b border-slate-100 dark:border-white/6 cursor-pointer"
                          >
                            <span className="inline-flex items-center gap-2 font-semibold text-slate-900 dark:text-white truncate">
                              <NationalFlag code={p.teamCode} size="xs" />
                              <span className="truncate">{p.name}</span>
                            </span>
                            <span className="font-mono font-bold text-slate-700 dark:text-slate-200 tabular-nums">
                              {p.caps} caps
                            </span>
                          </button>
                        ))}
                      </div>

                      <div className="rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 p-4 space-y-2.5">
                        <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                          <Award className="w-3.5 h-3.5" />
                          <span>UNL Finals Heritage</span>
                        </div>
                        {HISTORICAL_EDITIONS.map((ed) => (
                          <div
                            key={ed.edition}
                            className="flex items-center justify-between text-xs py-1 border-b border-slate-100 dark:border-white/6"
                          >
                            <div className="min-w-0">
                              <div className="font-bold text-slate-900 dark:text-white truncate">
                                {ed.edition} · {ed.champion}
                              </div>
                              <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                                {ed.finalScore} · {ed.finalsHost}
                              </div>
                            </div>
                            <NationalFlag code={ed.championCode} shape="diamond" size="xs" />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 7. Referees */}
              {activeMod === 'referees' && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                        7. Referees &amp; VAR Discipline Dossier ({officialsTelemetry.length} Officials)
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        Compare official strictness charts and click any referee to inspect their full VAR &amp; card dossier.
                      </p>
                    </div>
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={refSearch}
                        onChange={(e) => setRefSearch(e.target.value)}
                        placeholder="Search referee or country..."
                        className="pl-8 pr-3 py-1.5 rounded-lg bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/15 text-xs text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>

                  <RefereeDisciplineChart officials={officialsTelemetry} selectedLabel={selectedRefName} />
                  <UefaRefereeBroadcastPlate refereeName={selectedRefName} />

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-72 overflow-y-auto pr-1">
                    {officialsTelemetry.map((r) => (
                      <button
                        key={r.name}
                        type="button"
                        onClick={() => setSelectedRefName(r.label)}
                        className={`text-left rounded-xl p-3 border text-xs transition-colors cursor-pointer ${
                          selectedRefName === r.label
                            ? 'bg-sky-50 dark:bg-[#152248] border-blue-500 dark:border-sky-400'
                            : 'bg-white dark:bg-[#101835] border-slate-200 dark:border-white/10 hover:border-blue-400'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-2 font-bold text-slate-900 dark:text-white truncate">
                            <NationalFlag code={r.code} size="xs" />
                            <span className="truncate">{r.name}</span>
                          </span>
                          <span className="font-mono text-[10px] text-amber-600 dark:text-[#F5B800] font-bold tabular-nums shrink-0">
                            {r.cardsPerMatch} C/M
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                          <span>{r.country}</span>
                          <span>{r.matches} MD · {r.yellows}Y / {r.reds}R</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* 8. MD MVPs */}
              {activeMod === 'md_mvps' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                        8. Matchday MVPs — Round Telemetry &amp; Honours (Model Rating)
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        Matchday MVP rating leaderboard and 5-axis telemetry radar across Matchdays 1–6.
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5, 6].map((md) => (
                        <button
                          key={md}
                          type="button"
                          onClick={() => setMvpMatchday(md)}
                          className={`px-2.5 py-1 rounded-lg font-mono text-xs font-bold cursor-pointer ${
                            mvpMatchday === md
                              ? 'unl-active-tab text-white'
                              : 'bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          MD{md}
                        </button>
                      ))}
                    </div>
                  </div>

                  <MatchdayMvpCharts
                    entries={mdMvpEntries
                      .filter((e) => Boolean(e.potm))
                      .map((e) => ({
                        playerName: e.potm!.playerName,
                        teamCode: e.potm!.winnerTeamCode,
                        rating: e.potm!.rating,
                        keyPasses: e.potm!.keyPasses,
                        shotsOnTarget: e.potm!.shotsOnTarget,
                        passAccPct: e.potm!.passAccPct,
                        distanceKm: e.potm!.distanceKm,
                      }))}
                  />

                  {mdMvpEntries[0]?.potm && (
                    <UefaPlayerOfTheMatchCard
                      playerName={mdMvpEntries[0].potm.playerName}
                      team={TEAM_BY_ID.get(mdMvpEntries[0].potm.winnerTeamId) ?? focusTeam}
                      opponentName={
                        mdMvpEntries[0].potm.winnerTeamId === mdMvpEntries[0].home.id
                          ? mdMvpEntries[0].away.code
                          : mdMvpEntries[0].home.code
                      }
                      scoreLine={mdMvpEntries[0].potm.scoreLine}
                      goalsCount={mdMvpEntries[0].potm.goalsInMatch}
                      assistsCount={mdMvpEntries[0].potm.assistsInMatch}
                      matchRating={mdMvpEntries[0].potm.rating}
                      keyPasses={mdMvpEntries[0].potm.keyPasses}
                      shotsOnTarget={mdMvpEntries[0].potm.shotsOnTarget}
                      distanceKm={mdMvpEntries[0].potm.distanceKm}
                      passAccPct={mdMvpEntries[0].potm.passAccPct}
                      highlightNote={mdMvpEntries[0].potm.highlightNote}
                      onSelectNation={onSelectNation}
                    />
                  )}
                </div>
              )}

              {/* 9. H2H Sim */}
              {activeMod === 'h2h_sim' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                        9. H2H Matchup Simulator — {focusTeam.name} vs {compareTeam.name} (400-Run Monte Carlo)
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        Monte Carlo outcome engine with 5×5 scoreline density heatmap, BTTS/Over-2.5 markets, and tactical phase comparison.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setH2hSimSeed((s) => s + 37)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl unl-active-tab text-white text-xs font-semibold cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Re-Run 400 Sims</span>
                    </button>
                  </div>

                  {/* Probability Split Bar */}
                  <div className="rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 p-4 space-y-2.5">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="inline-flex items-center gap-1.5 text-blue-700 dark:text-sky-300">
                        <NationalFlag code={focusTeam.code} size="xs" />
                        <span>{focusTeam.name} {h2hSimResult.forecast.homeWinPct}%</span>
                      </span>
                      <span className="text-slate-500 dark:text-slate-300 font-mono">
                        Draw {h2hSimResult.forecast.drawPct}%
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-amber-600 dark:text-[#F5B800]">
                        <span>{compareTeam.name} {h2hSimResult.forecast.awayWinPct}%</span>
                        <NationalFlag code={compareTeam.code} size="xs" />
                      </span>
                    </div>
                    <div className="h-3 rounded-full overflow-hidden flex bg-slate-200 dark:bg-white/10">
                      <div className="bg-[#2B8CE5]" style={{ width: `${h2hSimResult.forecast.homeWinPct}%` }} />
                      <div className="bg-slate-400" style={{ width: `${h2hSimResult.forecast.drawPct}%` }} />
                      <div className="bg-[#F5B800]" style={{ width: `${h2hSimResult.forecast.awayWinPct}%` }} />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      <span>Est xG: {focusTeam.code} {h2hSimResult.forecast.expectedHomeGoals} – {h2hSimResult.forecast.expectedAwayGoals} {compareTeam.code}</span>
                      <span>Top Scorelines: {h2hSimResult.topScorelines.map((s) => `${s.score} (${s.pct}%)`).join(' · ')}</span>
                    </div>
                  </div>

                  <H2HMonteCarloVisuals
                    focusTeam={focusTeam}
                    compareTeam={compareTeam}
                    matrix={h2hSimResult.matrix}
                  />
                </div>
              )}

              {/* 10. Intensity Spider */}
              {activeMod === 'intensity_spider' && (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                      10. Intensity Spider &amp; Tactical Advantage Delta — {focusTeam.code} vs {compareTeam.code} (Model Ratings)
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      6-axis tactical overlay against UEFA 54-nation benchmark paired with net advantage bars across every game phase.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
                    <div className="xl:col-span-7 rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 p-4">
                      <div className="h-[340px] w-full min-w-0">
                        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                          <RadarChart cx="50%" cy="50%" outerRadius="74%" data={spiderData}>
                            <PolarGrid stroke="var(--unl-svg-grid)" />
                            <PolarAngleAxis
                              dataKey="axis"
                              tick={{ fill: 'var(--unl-svg-muted)', fontSize: 11, fontWeight: 600 }}
                            />
                            <PolarRadiusAxis
                              angle={90}
                              domain={[0, 100]}
                              tick={{ fill: 'var(--unl-svg-muted)', fontSize: 10 }}
                              axisLine={false}
                            />
                            <Tooltip content={<SpiderTooltip />} />
                            <Legend wrapperStyle={{ fontSize: 11, color: 'var(--unl-svg-muted)' }} />
                            <Radar
                              name={focusTeam.name}
                              dataKey="teamA"
                              stroke={focusColors.chart || '#38BDF8'}
                              fill={focusColors.chart || '#38BDF8'}
                              fillOpacity={0.32}
                              strokeWidth={2.4}
                            />
                            <Radar
                              name={compareTeam.name}
                              dataKey="teamB"
                              stroke={compareColors.chart || '#F5B800'}
                              fill={compareColors.chart || '#F5B800'}
                              fillOpacity={0.22}
                              strokeWidth={2}
                            />
                            <Radar
                              name="54-Nation Avg"
                              dataKey="uefaAvg"
                              stroke="#94A3B8"
                              fill="#94A3B8"
                              fillOpacity={0.1}
                              strokeDasharray="4 4"
                            />
                          </RadarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="xl:col-span-5">
                      <IntensityDeltaBarChart
                        spiderData={spiderData}
                        focusName={focusTeam.code}
                        compareName={compareTeam.code}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* 11. Timeline & Goal-Chain */}
              {activeMod === 'timeline_goalchain' && (() => {
                const finishedList = fixtures.filter((f) => f.status === 'finished');
                const fx = finishedList.find((f) => f.id === selectedChainFxId) ?? finishedList[0];
                const home = fx ? TEAM_BY_ID.get(fx.homeTeamId) : undefined;
                const away = fx ? TEAM_BY_ID.get(fx.awayTeamId) : undefined;
                const events =
                  fx && home && away
                    ? fx.goalEvents ?? generateMatchGoalEvents(fx.id, fx.homeTeamId, fx.awayTeamId, fx.homeScore, fx.awayScore)
                    : [];
                return (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                          11. Timeline, Scoring Tempo &amp; Goal-Chain Explorer
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          Tournament-wide 15-minute goal window histogram plus chronological event sequence for any fixture.
                        </p>
                      </div>
                      <select
                        aria-label="Select match for timeline and goal-chain"
                        value={fx?.id ?? ''}
                        onChange={(e) => setSelectedChainFxId(e.target.value)}
                        className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/15 text-xs text-slate-900 dark:text-white max-w-[300px]"
                      >
                        {finishedList.slice(0, 54).map((item) => {
                          const h = TEAM_BY_ID.get(item.homeTeamId);
                          const a = TEAM_BY_ID.get(item.awayTeamId);
                          return (
                            <option key={item.id} value={item.id}>
                              MD{item.matchday} · {h?.code} {item.homeScore}–{item.awayScore} {a?.code}
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    <ScoringTempoHistogram buckets={scoringTempoBuckets} />

                    {fx && home && away && (
                      <D3GoalChainAnimator
                        fixture={fx}
                        homeTeam={home}
                        awayTeam={away}
                        goalEvents={events}
                        showLeagueNarrativeControls
                        allFixtures={fixtures}
                        onSelectFixtureId={setSelectedChainFxId}
                        onSelectNation={onSelectNation}
                      />
                    )}

                    {fx && home && away && (
                      <MatchTimeline
                        events={events}
                        homeTeam={home}
                        awayTeam={away}
                        homeScore={fx.homeScore ?? 0}
                        awayScore={fx.awayScore ?? 0}
                        dataOrigin={fx.dataOrigin}
                        variant="detailed"
                        isExpanded
                      />
                    )}
                  </div>
                );
              })()}

              {/* 12. Pitch View */}
              {activeMod === 'pitch_view' && (() => {
                const activeFmt = pitchFormationOverride || focusTeam.formation;
                const xi = buildHighestRatedXiForFormation(focusTeam, activeFmt);
                const selectedSlot = xi.slots[pitchSlotIdx] ?? xi.slots[0];
                const presetFormations = Object.keys(FORMATION_TEMPLATES).slice(0, 7);
                return (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                          12. Interactive Tactical Pitch View — {focusTeam.name} ({activeFmt})
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          Switch formations, click any player node on the pitch to inspect role telemetry, and filter possession thirds.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {presetFormations.map((fmt) => (
                          <button
                            key={fmt}
                            type="button"
                            onClick={() => setPitchFormationOverride(fmt)}
                            className={`px-2 py-1 rounded-md font-mono text-[11px] font-bold border cursor-pointer ${
                              activeFmt === fmt
                                ? 'unl-active-tab border-sky-400 text-white'
                                : 'bg-white dark:bg-[#101835] border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {fmt}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => onSelectNation(focusTeam.id)}
                          className="px-3 py-1 rounded-lg bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/15 text-xs font-semibold text-blue-700 dark:text-sky-300 cursor-pointer"
                        >
                          Dossier →
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
                      <div className="xl:col-span-6 space-y-3">
                        <div className="rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-[#0e3f27] to-[#082919] p-4">
                          <svg
                            viewBox="0 0 100 108"
                            className="w-full max-w-[400px] mx-auto h-auto"
                            role="img"
                            aria-label={`${focusTeam.name} tactical pitch view`}
                          >
                            <rect x="4" y="4" width="92" height="100" rx="2" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="0.6" />
                            <line x1="4" y1="54" x2="96" y2="54" stroke="rgba(255,255,255,0.32)" strokeWidth="0.55" />
                            <circle cx="50" cy="54" r="9.5" fill="none" stroke="rgba(255,255,255,0.32)" strokeWidth="0.55" />
                            <rect x="24" y="4" width="52" height="15" fill="none" stroke="rgba(255,255,255,0.32)" strokeWidth="0.55" />
                            <rect x="24" y="89" width="52" height="15" fill="none" stroke="rgba(255,255,255,0.32)" strokeWidth="0.55" />
                            {xi.slots.map((slot, i) => {
                              const cx = slot.x;
                              const cy = slot.y * 0.96 + 4;
                              const surname = slot.player.name.split(' ').slice(-1)[0];
                              const active = i === pitchSlotIdx;
                              return (
                                <g
                                  key={`${slot.roleLabel}-${slot.slotIndex}-${i}`}
                                  onClick={() => setPitchSlotIdx(i)}
                                  className="cursor-pointer"
                                >
                                  {active && (
                                    <circle cx={cx} cy={cy} r="5.8" fill="none" stroke="#38BDF8" strokeWidth="0.7" />
                                  )}
                                  <circle
                                    cx={cx}
                                    cy={cy}
                                    r="4.2"
                                    fill={slot.position === 'GK' ? '#F5B800' : focusColors.primary}
                                    stroke="#FFFFFF"
                                    strokeWidth={active ? '0.9' : '0.55'}
                                  />
                                  <text
                                    x={cx}
                                    y={cy + 1.1}
                                    textAnchor="middle"
                                    fill={slot.position === 'GK' ? '#050814' : '#FFFFFF'}
                                    fontSize="2.8"
                                    fontWeight="800"
                                  >
                                    {slot.player.rating}
                                  </text>
                                  <text
                                    x={cx}
                                    y={cy + 7.4}
                                    textAnchor="middle"
                                    fill="#FFFFFF"
                                    fontSize="2.7"
                                    fontWeight="700"
                                  >
                                    {surname}
                                  </text>
                                </g>
                              );
                            })}
                          </svg>
                        </div>

                        {selectedSlot && (
                          <div className="rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 p-3.5 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <PersonPortrait
                                name={selectedSlot.player.name}
                                teamId={focusTeam.id}
                                shirtNumber={selectedSlot.player.shirtNumber}
                                size="sm"
                              />
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                  {selectedSlot.player.name} · {selectedSlot.position}
                                </div>
                                <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                                  {selectedSlot.roleLabel} · {selectedSlot.player.club}
                                </div>
                              </div>
                            </div>
                            <div className="text-right font-mono shrink-0">
                              <div className="text-base font-bold text-blue-700 dark:text-sky-300 tabular-nums">
                                {selectedSlot.player.rating} OVR
                              </div>
                              <div className="text-[10px] text-slate-500 dark:text-slate-400">
                                {selectedSlot.isExactRoleMatch ? 'Natural Role' : 'Utility Cover'}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="xl:col-span-6">
                        <PitchZoneHeatmapPanel
                          team={focusTeam}
                          teams={teams}
                          onChangeTeamId={setFocusTeamId}
                        />
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 13. Injury Report */}
              {activeMod === 'injury_report' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                        13. Injury, Absence &amp; Suspension Report ({injurySuspensionItems.length} Entries)
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        League-by-league breakdown of November 2026 captaincy absences, stand-in captains, and red-card bans.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {(['ALL', 'Suspended', 'Injury / Absent', 'Stand-in Active'] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setInjuryFilter(st)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                            injuryFilter === st
                              ? 'unl-active-tab text-white'
                              : 'bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>

                  <SquadAvailabilityChart items={injurySuspensionItems} />

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[380px] overflow-y-auto pr-1">
                    {injurySuspensionItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onSelectNation(item.teamId)}
                        className="text-left rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 hover:border-blue-400 p-3.5 space-y-1.5 cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="inline-flex items-center gap-2 font-bold text-slate-900 dark:text-white truncate">
                            <NationalFlag code={item.teamCode} size="xs" />
                            <span className="truncate">{item.player}</span>
                          </span>
                          <span
                            className={`font-mono text-[10px] font-bold shrink-0 ${
                              item.status === 'Suspended'
                                ? 'text-rose-600 dark:text-rose-400'
                                : item.status === 'Injury / Absent'
                                ? 'text-amber-600 dark:text-[#F5B800]'
                                : 'text-blue-700 dark:text-sky-300'
                            }`}
                          >
                            {item.status}
                          </span>
                        </div>
                        <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                          {item.teamName} · League {item.league}
                        </div>
                        <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
                          {item.detail}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* 14. Watchlist */}
              {activeMod === 'watchlist' && (() => {
                const q = watchlistSearch.trim().toLowerCase();
                const pool = players.filter(
                  (p) =>
                    !q ||
                    p.name.toLowerCase().includes(q) ||
                    p.teamName.toLowerCase().includes(q) ||
                    p.club.toLowerCase().includes(q)
                );
                const watched = players.filter((p) => watchlistIds.includes(p.id));
                return (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                          14. International Scouting Watchlist ({watched.length} Shortlisted)
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          Visual comparison of shortlisted international targets with persistent browser storage.
                        </p>
                      </div>
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={watchlistSearch}
                          onChange={(e) => setWatchlistSearch(e.target.value)}
                          placeholder="Find player or club..."
                          className="pl-8 pr-3 py-1.5 rounded-lg bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/15 text-xs text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>

                    <WatchlistComparisonChart watched={watched} />

                    {watched.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {watched.map((p) => (
                          <div
                            key={p.id}
                            className="rounded-xl bg-white dark:bg-[#101835] border border-amber-500/40 p-3.5 flex items-center justify-between gap-3"
                          >
                            <button
                              type="button"
                              onClick={() => onSelectNation(p.teamId)}
                              className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
                            >
                              <PersonPortrait name={p.name} teamId={p.teamId} shirtNumber={p.shirtNumber} size="sm" />
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{p.name}</div>
                                <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 truncate">
                                  {p.teamCode} · {p.position} · {p.caps} caps · {p.internationalGoals}G
                                </div>
                              </div>
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleWatchlist(p.id)}
                              aria-label={`Remove ${p.name} from watchlist`}
                              className="p-1.5 rounded-lg bg-amber-500/15 text-amber-600 dark:text-[#F5B800] cursor-pointer shrink-0"
                            >
                              <Star className="w-4 h-4 fill-current" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 pt-1">
                      International Player Pool ({pool.length} Players) — Click star to toggle Watchlist
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 max-h-56 overflow-y-auto pr-1">
                      {pool.slice(0, 24).map((p) => {
                        const starred = watchlistIds.includes(p.id);
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => toggleWatchlist(p.id)}
                            className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 hover:border-blue-400 text-left text-xs cursor-pointer"
                          >
                            <div className="min-w-0">
                              <div className="font-semibold text-slate-900 dark:text-white truncate">{p.name}</div>
                              <div className="text-[10px] font-mono text-slate-500 truncate">
                                {p.teamCode} · {p.position} · {p.club}
                              </div>
                            </div>
                            <Star
                              className={`w-3.5 h-3.5 shrink-0 ${
                                starred ? 'text-amber-500 fill-current' : 'text-slate-400'
                              }`}
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* 15. League Surprises */}
              {activeMod === 'league_surprises' && (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                      15. League Surprises — FIFA World Ranking vs 2026–27 UNL Standings Delta
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Diverging rank movement chart highlighting over-achieving climbers vs under-performing seeds.
                    </p>
                  </div>

                  <LeagueSurprisesChart surprises={surpriseDeltas} />

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {surpriseDeltas.slice(0, 15).map(({ row, liveSeed, delta }) => (
                      <button
                        key={row.team.id}
                        type="button"
                        onClick={() => onSelectNation(row.team.id)}
                        className="text-left rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 hover:border-blue-400 p-3.5 space-y-1.5 cursor-pointer"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="inline-flex items-center gap-2 font-bold text-slate-900 dark:text-white">
                            <NationalFlag code={row.team.code} shape="diamond" size="xs" />
                            <span>{row.team.name}</span>
                          </span>
                          <span
                            className={`font-mono font-bold tabular-nums ${
                              delta >= 0
                                ? 'text-emerald-700 dark:text-emerald-300'
                                : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {delta >= 0 ? `+${delta} pos` : `${delta} pos`}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                          <span>FIFA #{row.team.fifaRank}</span>
                          <span>Live UNL #{liveSeed} ({row.points} pts)</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* 16. Away Specialists */}
              {activeMod === 'away_specialists' && (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                      16. Away-Day Specialists — Road PPG &amp; Home/Away Split Analysis
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Compares away vs home Points-Per-Game efficiency and road goal differentials across 2026–27 fixtures.
                    </p>
                  </div>

                  <AwaySpecialistsChart rows={awaySpecialists} />

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {awaySpecialists.slice(0, 15).map((item, idx) => (
                      <button
                        key={item.team.id}
                        type="button"
                        onClick={() => onSelectNation(item.team.id)}
                        className="text-left rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 hover:border-blue-400 p-3.5 space-y-2 cursor-pointer"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="inline-flex items-center gap-2 font-bold text-slate-900 dark:text-white">
                            <span className="font-mono text-slate-400">#{idx + 1}</span>
                            <NationalFlag code={item.team.code} shape="diamond" size="xs" />
                            <span>{item.team.name}</span>
                          </span>
                          <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                            {item.awayPpg} Away PPG
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                          <span>Away GD {item.awayGd >= 0 ? `+${item.awayGd}` : item.awayGd} ({item.awayMatches}M)</span>
                          <span>Home {item.homePpg} PPG · {item.awayWinPct}% W</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );

  return isFullView && typeof document !== 'undefined'
    ? createPortal(sectionNode, document.body)
    : sectionNode;
};
