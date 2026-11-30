import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  ArrowLeftRight,
  Award,
  BarChart3,
  BookOpen,
  Building2,
  Calendar,
  ChevronDown,
  Compass,
  Cpu,
  Crown,
  Eye,
  EyeOff,
  Globe,
  History as HistoryIcon,
  Home,
  LayoutGrid,
  Menu,
  Moon,
  Music,
  Palette,
  Radio,
  RefreshCw,
  Scale,
  Search,
  Shield,
  Sparkles,
  Square,
  Sun,
  Swords,
  Table2,
  TrendingDown,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import {
  DisplayPreferencesProvider,
  useDisplayPreferences,
} from './context/DisplayPreferencesContext';
import {
  anthemAudio,
  AnthemPlaybackState,
  formatAnthemTime,
} from './services/anthemAudio';
import { NATIONAL_TEAMS } from './data/nationalTeams';
import { getNationalCaptain } from './data/nationalCaptains';
import { INITIAL_FIXTURES } from './data/fixtures';
import { INTERNATIONAL_PLAYERS } from './data/players';
import { INTERNATIONAL_STADIUMS, STADIUM_BY_ID } from './data/stadiums';
import {
  getAccessibleTextOn,
  getNationalTeamColors,
  getNationalThemeCssVars,
} from './data/nationalTeamColors';
import {
  calculateAllLeagueStandings,
  compute2028TransitionAllocation,
} from './engine/standingsEngine';
import {
  buildKnockoutBracketFromStandings,
  createSeededRng,
  generateMatchStats,
  KNOCKOUT_SCENARIO_PROFILES,
  runTournamentMonteCarlo,
  simulateFixtureResult,
  simulateKnockoutTournamentScenario,
} from './engine/simulationEngine';
import {
  PlayerInjuryStatus,
  buildInitialSimulatedInjuries,
  generateTeamFitnessIncident,
  updateInjuriesAfterMatches,
} from './engine/injuryEngine';
import { WeatherToggles } from './services/weatherService';
import { generateMatchGoalEvents } from './data/matchGoalEvents';
import {
  FixtureMatch,
  HistoricalPerformanceCycle,
  KnockoutTie,
  PlayoffTie,
  SimulatedCycleTrophy,
} from './types/competition';
import { buildSimulatedPerformanceCycle } from './data/historicalCycleArchives';
import { MosaicRibbonBar, NationsLeagueLogo } from './components/shared/NationsBrand';
import { NationalFlag } from './components/shared/NationalFlag';
import {
  ChampionCelebrationModal,
} from './components/shared/ChampionCelebrationModal';
import { FeatureGuideModal } from './components/shared/FeatureGuideModal';
import {
  SimulationProgressBanner,
  SimulationProgressState,
} from './components/shared/SimulationProgressBanner';
import {
  SECTION_ICON_META,
  SectionIdentityBanner,
} from './components/shared/SectionIconSystem';
import { AppSection, OverviewView } from './components/views/OverviewView';
import { LeagueTablesView } from './components/views/LeagueTablesView';
import { TransitionCentreView } from './components/views/TransitionCentreView';
import { FixturesMatchCentreView } from './components/views/FixturesMatchCentreView';
import { NationsHubView } from './components/views/NationsHubView';
import { PlayerHubView } from './components/views/PlayerHubView';
import { KnockoutsPredictorView } from './components/views/KnockoutsPredictorView';
import { StatisticsRankingsView } from './components/views/StatisticsRankingsView';
import { DrawLabView } from './components/views/DrawLabView';
import { StadiumsView } from './components/views/StadiumsView';
import { HistoryView } from './components/views/HistoryView';
import { TeamBadgesView } from './components/views/TeamBadgesView';
import { NationalColorGalleryView } from './components/views/NationalColorGalleryView';
import { AdvancedModulesView } from './components/views/AdvancedModulesView';
import { RelegationView } from './components/views/RelegationView';
import { QuarterfinalsView } from './components/views/QuarterfinalsView';
import { RefereeAnalyticsView } from './components/views/RefereeAnalyticsView';
import { BroadcastModeView } from './components/views/BroadcastModeView';
import { NationsLeagueAtlasView } from './components/views/NationsLeagueAtlasView';
import { HallOfChampionsView } from './components/views/HallOfChampionsView';
import {
  EuropeanNationalVenueMap,
  InternationalEarthGlobe,
} from './components/shared/EuropeanMapAndGlobe';

const PRIMARY_TABS: Array<{
  id: AppSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'overview', label: 'Home', icon: Home },
  { id: 'tables', label: 'Groups', icon: Table2 },
  { id: 'fixtures', label: 'Matches', icon: Calendar },
  { id: 'nations', label: 'Nations', icon: Shield },
  { id: 'players', label: 'Players', icon: Users },
  { id: 'stats', label: 'Stats', icon: BarChart3 },
  { id: 'stadiums', label: 'Stadiums', icon: Building2 },
  { id: 'modules', label: '20 Modules', icon: LayoutGrid },
];

const MORE_TABS: Array<{
  id: AppSection;
  label: string;
  description?: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'atlas',
    label: 'The Nations League Fixture Atlas',
    description: "Explore Every Nation's European Journey.",
    icon: Compass,
  },
  {
    id: 'champions',
    label: 'Hall of Champions',
    description: 'The Legacy of European International Football.',
    icon: Crown,
  },
  { id: 'referees', label: 'Referee Analytics', icon: Scale },
  { id: 'quarterfinals', label: 'Road to Finals (QFs)', icon: Swords },
  { id: 'relegation', label: 'Relegation Zone', icon: TrendingDown },
  { id: 'map', label: 'Europe Map (54)', icon: Globe },
  { id: 'badges', label: 'Nation Logos (54)', icon: Award },
  { id: 'colors', label: 'Identity Colours (54)', icon: Palette },
  { id: 'knockouts', label: 'Knockouts & Odds', icon: Trophy },
  { id: 'transition', label: '2028–29 Transition', icon: ArrowLeftRight },
  { id: 'drawlab', label: 'Draw & AI Lab', icon: Cpu },
  { id: 'history', label: 'History & Trophy', icon: HistoryIcon },
];

const ALL_TABS = [...PRIMARY_TABS, ...MORE_TABS];

interface SectionErrorBoundaryProps {
  sectionKey: string;
  onResetHome: () => void;
  children: React.ReactNode;
}

interface SectionErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

class SectionErrorBoundary extends React.Component<
  SectionErrorBoundaryProps,
  SectionErrorBoundaryState
> {
  constructor(props: SectionErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): SectionErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected rendering error in view module.',
    };
  }

  componentDidUpdate(prevProps: SectionErrorBoundaryProps) {
    if (prevProps.sectionKey !== this.props.sectionKey && this.state.hasError) {
      this.setState({ hasError: false, errorMessage: '' });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="unl-glass rounded-2xl border border-rose-500/35 p-8 text-center space-y-4 max-w-xl mx-auto my-8">
          <div className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Unable to Render This Section
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 font-mono">
            {this.state.errorMessage}
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, errorMessage: '' })}
              className="unl-active-tab px-4 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer"
            >
              Retry Section
            </button>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, errorMessage: '' });
                this.props.onResetHome();
              }}
              className="px-4 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-slate-100 dark:bg-white/10 text-xs font-semibold text-slate-800 dark:text-white cursor-pointer"
            >
              Return Home
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function AppContent() {
  const { showLogos, toggleShowLogos } = useDisplayPreferences();
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('unl_theme') === 'light' ? 'light' : 'dark';
    }
    return 'dark';
  });
  const [section, setSection] = useState<AppSection>('overview');
  const [broadcastMode, setBroadcastMode] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [selectedTeamId, setSelectedTeamId] = useState('esp');
  const [activeThemeTeamId, setActiveThemeTeamId] = useState<string | null>(null);
  const [mapStadiumId, setMapStadiumId] = useState<string>(
    INTERNATIONAL_STADIUMS[0]?.id ?? 'stade-de-france'
  );
  const [matchCentreFocus, setMatchCentreFocus] = useState<{
    fixtureId?: string;
    refereeName?: string;
    nonce: number;
  }>({ nonce: 0 });
  const [fixtures, setFixtures] = useState<FixtureMatch[]>(() => INITIAL_FIXTURES);
  const [manualKnockouts, setManualKnockouts] = useState<{
    quarterFinals: KnockoutTie[];
    semiFinals: KnockoutTie[];
    thirdPlaceTie: KnockoutTie | null;
    finalTie: KnockoutTie | null;
  } | null>(null);
  const [manualPlayoffs, setManualPlayoffs] = useState<PlayoffTie[] | null>(null);
  const [knockoutRunState, setKnockoutRunState] = useState<{
    lastScenarioIndex: number | null;
    recentChampions: string[];
  }>({
    lastScenarioIndex: null,
    recentChampions: [],
  });
  const [simulatedCycleTrophies, setSimulatedCycleTrophies] = useState<
    SimulatedCycleTrophy[]
  >([]);
  const [simulatedPerformanceCycles, setSimulatedPerformanceCycles] = useState<
    HistoricalPerformanceCycle[]
  >([]);
  const [playerInjuries, setPlayerInjuries] = useState<Record<string, PlayerInjuryStatus>>(() =>
    buildInitialSimulatedInjuries(NATIONAL_TEAMS, INTERNATIONAL_PLAYERS)
  );
  const [simulationProgress, setSimulationProgress] = useState<SimulationProgressState>({
    isRunning: false,
    actionType: null,
    title: '',
    stageLabel: '',
    progress: 0,
    completed: false,
  });
  const [celebrationState, setCelebrationState] = useState<{
    isOpen: boolean;
    championId: string | null;
    nonce: number;
  }>({
    isOpen: false,
    championId: null,
    nonce: 0,
  });
  const [anthemState, setAnthemState] = useState<AnthemPlaybackState>(() =>
    anthemAudio.getState()
  );

  const moreDropdownRef = useRef<HTMLDivElement>(null);
  const simTimersRef = useRef<number[]>([]);

  const clearSimulationTimers = () => {
    for (const id of simTimersRef.current) {
      window.clearTimeout(id);
    }
    simTimersRef.current = [];
  };

  useEffect(() => {
    const unsubscribe = anthemAudio.subscribe(setAnthemState);
    return () => {
      unsubscribe();
      anthemAudio.stop();
      clearSimulationTimers();
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('unl_theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (moreDropdownRef.current && !moreDropdownRef.current.contains(e.target as Node)) {
        setMoreMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const standings = useMemo(
    () => calculateAllLeagueStandings(NATIONAL_TEAMS, fixtures),
    [fixtures]
  );

  const autoBracket = useMemo(
    () => buildKnockoutBracketFromStandings(standings),
    [standings]
  );

  const quarterFinals = manualKnockouts?.quarterFinals ?? autoBracket.quarterFinals;
  const semiFinals = manualKnockouts?.semiFinals ?? [];
  const thirdPlaceTie = manualKnockouts?.thirdPlaceTie ?? null;
  const finalTie = manualKnockouts?.finalTie ?? null;
  const playoffs = manualPlayoffs ?? autoBracket.playoffs;

  const transitionAllocation = useMemo(
    () => compute2028TransitionAllocation(standings, playoffs),
    [standings, playoffs]
  );

  const titleOdds = useMemo(
    () => runTournamentMonteCarlo(NATIONAL_TEAMS, fixtures, 600, 202627),
    [fixtures]
  );

  const teamById = useMemo(
    () => new Map(NATIONAL_TEAMS.map((t) => [t.id, t])),
    []
  );

  const handleSelectNation = (teamId: string) => {
    setSelectedTeamId(teamId);
    setSection('nations');
    setMobileMenuOpen(false);
    setMoreMenuOpen(false);
  };

  const handleSimulateFixture = (fixtureId: string, weatherToggles?: WeatherToggles) => {
    const rng = createSeededRng(Date.now() % 100000);
    const targetFx = fixtures.find((f) => f.id === fixtureId);
    setFixtures((prev) =>
      prev.map((fx) => {
        if (fx.id !== fixtureId) return fx;
        const h = teamById.get(fx.homeTeamId);
        const a = teamById.get(fx.awayTeamId);
        if (!h || !a) return fx;
        const stadium = STADIUM_BY_ID.get(fx.stadiumId);
        const roofMitigated = stadium ? /retractable|dome/i.test(stadium.roof) : false;
        return simulateFixtureResult(fx, h, a, rng, weatherToggles, roofMitigated);
      })
    );
    if (targetFx) {
      setPlayerInjuries((prev) =>
        updateInjuriesAfterMatches(
          prev,
          [targetFx.homeTeamId, targetFx.awayTeamId],
          INTERNATIONAL_PLAYERS,
          `Matchday ${targetFx.matchday}`,
          rng
        ).nextInjuries
      );
    }
    setManualKnockouts(null);
    setManualPlayoffs(null);
  };

  const handleUpdateFixtureScore = (
    fixtureId: string,
    homeScore: number,
    awayScore: number
  ) => {
    setFixtures((prev) =>
      prev.map((fx) => {
        if (fx.id !== fixtureId) return fx;
        const h = teamById.get(fx.homeTeamId);
        const a = teamById.get(fx.awayTeamId);
        const seedRng = createSeededRng(homeScore * 131 + awayScore * 37 + fx.matchday * 17);
        return {
          ...fx,
          homeScore,
          awayScore,
          status: 'finished',
          dataOrigin: 'user_prediction',
          isSimulated: true,
          stats: h && a ? generateMatchStats(h, a, homeScore, awayScore, seedRng) : fx.stats,
          goalEvents: generateMatchGoalEvents(
            fx.id,
            fx.homeTeamId,
            fx.awayTeamId,
            homeScore,
            awayScore
          ),
        };
      })
    );
    setManualKnockouts(null);
    setManualPlayoffs(null);
  };

  const runSimulationWithProgress = (
    actionType: 'group_stage' | 'knockouts',
    runner: () => void
  ) => {
    if (simulationProgress.isRunning) return;
    clearSimulationTimers();

    const title =
      actionType === 'group_stage'
        ? 'Simulate Remaining Group Stage'
        : 'Simulate Knockouts & Play-offs';

    const stages =
      actionType === 'group_stage'
        ? [
            { delay: 0, progress: 12, stageLabel: 'Loading 54-nation Elo ratings & home/away modifiers...' },
            { delay: 170, progress: 42, stageLabel: 'Simulating remaining League A–D group fixtures...' },
            { delay: 390, progress: 74, stageLabel: 'Recalculating Article 19 standings & play-off seeds...' },
            { delay: 620, progress: 93, stageLabel: 'Updating Monte Carlo odds & saving cycle snapshot...' },
          ]
        : [
            { delay: 0, progress: 14, stageLabel: 'Seeding March 2027 Quarter-finals & League A/B/C Play-offs...' },
            { delay: 180, progress: 44, stageLabel: 'Simulating two-legged ties & expected goals models...' },
            { delay: 410, progress: 76, stageLabel: 'Resolving June 2027 Semi-finals, 3rd-Place & Championship Final...' },
            { delay: 650, progress: 94, stageLabel: 'Archiving simulated tournament cycle & crowning champion...' },
          ];

    for (const step of stages) {
      const tId = window.setTimeout(() => {
        setSimulationProgress({
          isRunning: true,
          actionType,
          title,
          stageLabel: step.stageLabel,
          progress: step.progress,
          completed: false,
        });
      }, step.delay);
      simTimersRef.current.push(tId);
    }

    const commitId = window.setTimeout(() => {
      runner();
      setSimulationProgress({
        isRunning: false,
        actionType,
        title,
        stageLabel:
          actionType === 'group_stage'
            ? 'Group stage complete — standings & Historical Performance updated.'
            : 'Knockouts complete — bracket & Historical Performance updated.',
        progress: 100,
        completed: true,
      });

      const hideId = window.setTimeout(() => {
        setSimulationProgress((prev) =>
          prev.isRunning
            ? prev
            : {
                isRunning: false,
                actionType: null,
                title: '',
                stageLabel: '',
                progress: 0,
                completed: false,
              }
        );
      }, 950);
      simTimersRef.current.push(hideId);
    }, 840);
    simTimersRef.current.push(commitId);
  };

  const executeRemainingGroupStageSimulation = () => {
    const rng = createSeededRng(20261117);
    const nextFixtures = fixtures.map((fx) => {
      if (fx.status === 'finished') return fx;
      const h = teamById.get(fx.homeTeamId);
      const a = teamById.get(fx.awayTeamId);
      if (!h || !a) return fx;
      return simulateFixtureResult(fx, h, a, rng);
    });
    const nextStandings = calculateAllLeagueStandings(NATIONAL_TEAMS, nextFixtures);

    setFixtures(nextFixtures);
    setManualKnockouts(null);
    setManualPlayoffs(null);

    const groupSnapshot = buildSimulatedPerformanceCycle({
      id: 'sim-group-2026-27',
      cycleNumber: 1,
      yearLabel: '2026–27 (Group Sim)',
      editionTitle: '2026–27 Group Stage Simulation',
      mode: 'group_stage',
      teams: NATIONAL_TEAMS,
      currentFixtures: nextFixtures,
      currentStandings: nextStandings,
      runNonce: Date.now() % 10000,
    });

    setSimulatedPerformanceCycles((prev) => [
      ...prev.filter((c) => c.id !== 'sim-group-2026-27'),
      groupSnapshot,
    ]);

    const playedTeams = fixtures
      .filter((fx) => fx.status !== 'finished')
      .flatMap((fx) => [fx.homeTeamId, fx.awayTeamId]);
    if (playedTeams.length > 0) {
      setPlayerInjuries((prev) =>
        updateInjuriesAfterMatches(
          prev,
          playedTeams,
          INTERNATIONAL_PLAYERS,
          'Group Stage Wrap-Up',
          rng
        ).nextInjuries
      );
    }
  };

  const handleSimulateRemainingGroupStage = () => {
    runSimulationWithProgress('group_stage', executeRemainingGroupStageSimulation);
  };

  const handleSimulateMatchday = (matchday: number) => {
    const rng = createSeededRng(202600 + matchday * 17);
    const mdTeams = fixtures
      .filter((fx) => fx.matchday === matchday)
      .flatMap((fx) => [fx.homeTeamId, fx.awayTeamId]);
    setFixtures((prev) =>
      prev.map((fx) => {
        if (fx.matchday !== matchday) return fx;
        const h = teamById.get(fx.homeTeamId);
        const a = teamById.get(fx.awayTeamId);
        if (!h || !a) return fx;
        return simulateFixtureResult(fx, h, a, rng);
      })
    );
    if (mdTeams.length > 0) {
      setPlayerInjuries((prev) =>
        updateInjuriesAfterMatches(
          prev,
          mdTeams,
          INTERNATIONAL_PLAYERS,
          `Matchday ${matchday}`,
          rng
        ).nextInjuries
      );
    }
    setManualKnockouts(null);
    setManualPlayoffs(null);
  };

  const handleResetBaseline = () => {
    clearSimulationTimers();
    setSimulationProgress({
      isRunning: false,
      actionType: null,
      title: '',
      stageLabel: '',
      progress: 0,
      completed: false,
    });
    setFixtures(INITIAL_FIXTURES);
    setManualKnockouts(null);
    setManualPlayoffs(null);
    setSimulatedCycleTrophies([]);
    setSimulatedPerformanceCycles([]);
    setPlayerInjuries(buildInitialSimulatedInjuries(NATIONAL_TEAMS, INTERNATIONAL_PLAYERS));
    setCelebrationState((prev) => ({ ...prev, isOpen: false, championId: null }));
  };

  const handleResetKnockouts = () => {
    clearSimulationTimers();
    setSimulationProgress({
      isRunning: false,
      actionType: null,
      title: '',
      stageLabel: '',
      progress: 0,
      completed: false,
    });
    setManualKnockouts(null);
    setManualPlayoffs(null);
    setSimulatedCycleTrophies([]);
    setSimulatedPerformanceCycles((prev) =>
      prev.filter((c) => c.id === 'sim-group-2026-27')
    );
    setCelebrationState((prev) => ({ ...prev, isOpen: false, championId: null }));
  };

  const executeKnockoutsSimulation = (openModal = true) => {
    const totalScenarios = KNOCKOUT_SCENARIO_PROFILES.length;
    const candidateIndices = Array.from({ length: totalScenarios }, (_, i) => i).filter(
      (i) => i !== knockoutRunState.lastScenarioIndex
    );
    const randomScenarioIndex =
      candidateIndices[Math.floor(Math.random() * candidateIndices.length)] ?? 0;
    const randomNonce = (Date.now() % 100000) + Math.floor(Math.random() * 50000) + 1;

    const sim = simulateKnockoutTournamentScenario({
      baseQuarterFinals: autoBracket.quarterFinals,
      basePlayoffs: autoBracket.playoffs,
      teamById,
      scenarioIndex: randomScenarioIndex,
      runNonce: randomNonce,
      excludedWinnerIds: knockoutRunState.recentChampions.slice(-7),
    });

    const newChampionId = sim.finalTie?.winnerId ?? null;
    const updatedChampions = newChampionId
      ? [...knockoutRunState.recentChampions.filter((id) => id !== newChampionId), newChampionId].slice(-7)
      : knockoutRunState.recentChampions;

    setManualKnockouts({
      quarterFinals: sim.quarterFinals,
      semiFinals: sim.semiFinals,
      thirdPlaceTie: sim.thirdPlaceTie,
      finalTie: sim.finalTie,
    });
    setManualPlayoffs(sim.playoffs);
    setKnockoutRunState({
      lastScenarioIndex: randomScenarioIndex,
      recentChampions: updatedChampions,
    });

    const koTeamIds = sim.quarterFinals.flatMap((q) =>
      [q.homeTeamId, q.awayTeamId].filter((id): id is string => Boolean(id))
    );
    if (koTeamIds.length > 0) {
      setPlayerInjuries((prev) =>
        updateInjuriesAfterMatches(
          prev,
          koTeamIds,
          INTERNATIONAL_PLAYERS,
          '2027 Finals & Knockouts',
          createSeededRng(randomNonce)
        ).nextInjuries
      );
    }

    const nextCycleNum = simulatedCycleTrophies.length + 1;
    const startYear = 2026 + (nextCycleNum - 1) * 2;
    const edition = `${startYear}–${String((startYear + 1) % 100).padStart(2, '0')} Sim`;

    if (sim.finalTie && newChampionId) {
      const ft = sim.finalTie;
      const home = ft.homeTeamId ? teamById.get(ft.homeTeamId) : undefined;
      const away = ft.awayTeamId ? teamById.get(ft.awayTeamId) : undefined;
      const winner = teamById.get(newChampionId);
      const runnerUp = winner?.id === home?.id ? away : home;

      if (winner && runnerUp) {
        const hg = ft.leg1HomeGoals ?? 1;
        const ag = ft.leg1AwayGoals ?? 0;
        const regularScore = `${hg}–${ag}`;
        const decidedBy = ft.decidedBy ?? 'regular';
        const penPairs = ['5–4', '5–3', '4–3', '6–5'];
        const shootoutScore =
          decidedBy === 'penalties'
            ? `${penPairs[randomNonce % penPairs.length]} pens`
            : undefined;
        const shootoutSummary =
          decidedBy === 'penalties'
            ? `After ${regularScore} a.e.t., ${winner.name} won ${shootoutScore} in the Final shootout`
            : decidedBy === 'extra_time'
            ? `Decided in extra time (${winner.name} ${regularScore} ${runnerUp.name} a.e.t.)`
            : `Decided in 90 minutes (${winner.name} won in normal time)`;
        const star =
          INTERNATIONAL_PLAYERS.find((p) => p.teamId === winner.id) ??
          INTERNATIONAL_PLAYERS[0];

        setSimulatedCycleTrophies((prev) => {
          const cycleNum = prev.length + 1;
          const sYear = 2026 + (cycleNum - 1) * 2;
          const ed = `${sYear}–${String((sYear + 1) % 100).padStart(2, '0')} Sim`;
          const entry: SimulatedCycleTrophy = {
            id: `sim-cycle-${cycleNum}-${randomNonce}`,
            cycleNumber: cycleNum,
            edition: ed,
            winnerId: winner.id,
            winnerCode: winner.code,
            winnerName: winner.name,
            runnerUpId: runnerUp.id,
            runnerUpCode: runnerUp.code,
            runnerUpName: runnerUp.name,
            finalScoreline: `${home?.name ?? winner.name} ${regularScore} ${away?.name ?? runnerUp.name}`,
            regularScore,
            decidedBy,
            shootoutScore,
            shootoutSummary,
            venue: 'Finals Host Venue (Simulated)',
            dateLabel: `June ${sYear + 1}`,
            scenarioTitle: sim.scenario.title,
            finalPotmName: star.name,
          };
          return [...prev, entry];
        });
      }
    }

    const snapshot = buildSimulatedPerformanceCycle({
      id: `perf-cycle-${nextCycleNum}-${randomNonce}`,
      cycleNumber: nextCycleNum,
      yearLabel: edition,
      editionTitle: `${edition} UEFA Nations League`,
      mode: 'knockouts',
      teams: NATIONAL_TEAMS,
      currentFixtures: fixtures,
      currentStandings: standings,
      quarterFinals: sim.quarterFinals,
      semiFinals: sim.semiFinals,
      thirdPlaceTie: sim.thirdPlaceTie,
      finalTie: sim.finalTie,
      scenarioTitle: sim.scenario.title,
      runNonce: randomNonce,
    });
    setSimulatedPerformanceCycles((prev) => [...prev, snapshot]);

    if (newChampionId && openModal) {
      setCelebrationState((prev) => ({
        isOpen: true,
        championId: newChampionId,
        nonce: prev.nonce + 1,
      }));
    } else if (!newChampionId) {
      setCelebrationState((prev) => ({
        ...prev,
        isOpen: false,
        championId: null,
      }));
    }
  };

  const handleSimulateKnockouts = (openModal = true) => {
    runSimulationWithProgress('knockouts', () => executeKnockoutsSimulation(openModal));
  };

  const handleOpenMatchFromReferee = (fixtureId: string, refereeName?: string) => {
    setMatchCentreFocus((prev) => ({
      fixtureId,
      refereeName,
      nonce: prev.nonce + 1,
    }));
    setSection('fixtures');
  };

  const quickSearchMatches = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return [];
    return NATIONAL_TEAMS.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.code.toLowerCase().includes(q) ||
        t.manager.toLowerCase().includes(q) ||
        (getNationalCaptain(t.id)?.captain ?? '').toLowerCase().includes(q)
    ).slice(0, 6);
  }, [globalSearch]);

  const activeThemeVars = useMemo(
    () => getNationalThemeCssVars(activeThemeTeamId),
    [activeThemeTeamId]
  );
  const activeThemeProfile = activeThemeTeamId
    ? getNationalTeamColors(activeThemeTeamId)
    : null;

  const isMoreActive = MORE_TABS.some((t) => t.id === section);

  if (broadcastMode) {
    return (
      <BroadcastModeView
        fixtures={fixtures}
        standings={standings}
        onExitBroadcastMode={() => setBroadcastMode(false)}
        onSelectNation={(teamId) => {
          setBroadcastMode(false);
          handleSelectNation(teamId);
        }}
      />
    );
  }

  return (
    <div
      className="min-h-screen unl-geo-bg text-slate-900 dark:text-slate-100 flex flex-col transition-colors duration-200"
      style={activeThemeVars as React.CSSProperties}
    >
      {/* Single-Line Top Header Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/90 dark:border-sky-400/20 bg-white/90 dark:bg-[#080f24]/95 backdrop-blur-md shadow-sm dark:shadow-none transition-colors duration-200">
        <div className="max-w-[1600px] mx-auto px-3 sm:px-4 2xl:px-6 h-16 flex items-center justify-between gap-1.5 2xl:gap-2">
          <div className="flex items-center gap-2 2xl:gap-3 shrink-0 min-w-0">
            <button
              type="button"
              aria-label="Toggle mobile navigation menu"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="xl:hidden p-1.5 sm:p-2 rounded-lg bg-slate-100 dark:bg-white/10 text-slate-800 dark:text-white cursor-pointer shrink-0"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <button
              type="button"
              onClick={() => {
                setSection('overview');
                setMobileMenuOpen(false);
              }}
              className="cursor-pointer text-left shrink-0"
            >
              <NationsLeagueLogo compact showSeason />
            </button>
          </div>

          <nav
            aria-label="Primary top navigation"
            className="hidden xl:flex items-center gap-0.5 2xl:gap-1"
          >
            {PRIMARY_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = section === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setSection(tab.id);
                    setMoreMenuOpen(false);
                  }}
                  className={`inline-flex items-center gap-1 2xl:gap-1.5 px-1.5 2xl:px-3 py-1.5 2xl:py-2 rounded-xl text-[11px] 2xl:text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'unl-active-tab text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-900/[0.06] dark:hover:bg-white/[0.07]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}

            {/* More Dropdown for Secondary Routes */}
            <div className="relative" ref={moreDropdownRef}>
              <button
                type="button"
                aria-expanded={moreMenuOpen}
                onClick={() => setMoreMenuOpen((v) => !v)}
                className={`inline-flex items-center gap-1 2xl:gap-1.5 px-1.5 2xl:px-3 py-1.5 2xl:py-2 rounded-xl text-[11px] 2xl:text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  isMoreActive
                    ? 'unl-active-tab text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-900/[0.06] dark:hover:bg-white/[0.07]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0 text-amber-500 dark:text-[#F5B800]" />
                <span>More</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${moreMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {moreMenuOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 dark:border-sky-400/30 bg-white dark:bg-[#0b132b] shadow-2xl p-2 z-50 space-y-1 max-h-[80vh] overflow-y-auto">
                  {MORE_TABS.map((item) => {
                    const Icon = item.icon;
                    const active = section === item.id;
                    const meta = SECTION_ICON_META[item.id];
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setSection(item.id);
                          setMoreMenuOpen(false);
                        }}
                        className={`w-full flex items-start gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium text-left cursor-pointer transition-colors ${
                          active
                            ? 'unl-active-tab text-white font-semibold'
                            : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10'
                        }`}
                      >
                        <span
                          className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${
                            active
                              ? 'bg-white/15 border-white/25 text-white'
                              : `${meta.iconBoxClass} ${meta.iconColorClass}`
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="truncate">{item.label}</div>
                          {item.description && (
                            <div
                              className={`text-[10px] leading-snug mt-0.5 ${
                                active ? 'text-sky-100' : 'text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              {item.description}
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </nav>

          <div className="flex items-center gap-1 2xl:gap-2 shrink-0">
            <div className="relative hidden md:block">
              <Search className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search..."
                aria-label="Global Nations League search"
                className="pl-7 pr-2 py-1.5 rounded-full bg-slate-100 dark:bg-[#111c3d] border border-slate-300 dark:border-sky-400/25 text-xs text-slate-900 dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 w-24 2xl:w-44 focus:outline-none focus:border-blue-500 dark:focus:border-sky-400"
              />
              {quickSearchMatches.length > 0 && (
                <div className="absolute right-0 mt-2 w-72 rounded-xl border border-slate-200 dark:border-sky-400/30 bg-white dark:bg-[#0b132b] shadow-2xl p-2 z-50 space-y-1">
                  {quickSearchMatches.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        handleSelectNation(m.id);
                        setGlobalSearch('');
                      }}
                      className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 text-left text-xs cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2.5 min-w-0">
                        <NationalFlag code={m.code} name={m.name} shape="diamond" size="sm" />
                        <span className="font-semibold text-slate-900 dark:text-white truncate">{m.name}</span>
                      </span>
                      <span className="font-mono text-blue-700 dark:text-sky-300 shrink-0">{m.group}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {activeThemeProfile && (
              <button
                type="button"
                onClick={() => setActiveThemeTeamId(null)}
                title="Click to reset to default UEFA Nations League theme"
                style={{
                  backgroundColor: activeThemeProfile.accent,
                  color: getAccessibleTextOn(activeThemeProfile.accent),
                }}
                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer shadow"
              >
                <Palette className="w-3.5 h-3.5" />
                <span>{activeThemeProfile.code} ×</span>
              </button>
            )}

            <div
              role="group"
              aria-label="UEFA Nations League Anthem controls"
              data-testid="anthem-controls"
              className="inline-flex items-center p-0.5 rounded-xl bg-slate-200/80 dark:bg-[#0d1633] border border-slate-300 dark:border-sky-400/25 shrink-0"
            >
              <button
                type="button"
                data-testid="anthem-play-btn"
                onClick={() => anthemAudio.play()}
                aria-pressed={anthemState.isPlaying}
                aria-label="Play UEFA Nations League Anthem"
                title={
                  anthemState.isPlaying
                    ? `Playing Anthem (${anthemState.movementLabel}) — Click to restart`
                    : 'Play UEFA Nations League Anthem'
                }
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  anthemState.isPlaying
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-white/80 dark:hover:bg-white/10'
                }`}
              >
                <Music
                  className={`w-3.5 h-3.5 ${
                    anthemState.isPlaying
                      ? 'animate-pulse text-sky-100'
                      : 'text-blue-600 dark:text-sky-300'
                  }`}
                />
                <span className="hidden sm:inline xl:hidden 2xl:inline tabular-nums">
                  {anthemState.isPlaying
                    ? formatAnthemTime(anthemState.currentTime)
                    : 'Anthem'}
                </span>
              </button>
              <button
                type="button"
                data-testid="anthem-stop-btn"
                onClick={() => anthemAudio.stop()}
                disabled={!anthemState.isPlaying}
                aria-label="Stop UEFA Nations League Anthem"
                title={
                  anthemState.isPlaying
                    ? 'Stop UEFA Nations League Anthem'
                    : 'Anthem is stopped'
                }
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold tracking-wide transition-all whitespace-nowrap ${
                  anthemState.isPlaying
                    ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-sm cursor-pointer'
                    : 'text-slate-400 dark:text-slate-500 opacity-70 cursor-not-allowed'
                }`}
              >
                <Square className="w-2.5 h-2.5 fill-current" />
                <span>STOP</span>
              </button>
            </div>

            <div
              role="group"
              aria-label="Color theme switcher"
              data-testid="theme-toggle"
              className="inline-flex items-center p-0.5 rounded-xl bg-slate-200/80 dark:bg-[#0d1633] border border-slate-300 dark:border-sky-400/25 shrink-0"
            >
              <button
                type="button"
                data-testid="theme-light-btn"
                onClick={() => setTheme('light')}
                aria-pressed={theme === 'light'}
                title="Switch to Light Mode"
                className={`inline-flex items-center gap-1 px-1.5 2xl:px-2 py-1 rounded-lg text-[11px] font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  theme === 'light'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Sun className={`w-3.5 h-3.5 ${theme === 'light' ? 'text-amber-500' : ''}`} />
                <span className="hidden 2xl:inline">Light</span>
              </button>
              <button
                type="button"
                data-testid="theme-dark-btn"
                onClick={() => setTheme('dark')}
                aria-pressed={theme === 'dark'}
                title="Switch to Dark Mode"
                className={`inline-flex items-center gap-1 px-1.5 2xl:px-2 py-1 rounded-lg text-[11px] font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  theme === 'dark'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Moon className={`w-3.5 h-3.5 ${theme === 'dark' ? 'text-sky-200' : ''}`} />
                <span className="hidden 2xl:inline">Dark</span>
              </button>
            </div>

            <button
              type="button"
              data-testid="logo-toggle"
              onClick={toggleShowLogos}
              aria-pressed={showLogos}
              title={
                showLogos
                  ? 'Hide team logos across tables and match listings'
                  : 'Show team logos across tables and match listings'
              }
              className={`hidden sm:inline-flex items-center gap-1.5 px-2 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                showLogos
                  ? 'bg-slate-100 hover:bg-slate-200 dark:bg-white/8 dark:hover:bg-white/14 border-slate-300 dark:border-white/12 text-slate-700 dark:text-slate-200'
                  : 'bg-blue-50 dark:bg-sky-500/20 border-blue-400 dark:border-sky-400/50 text-blue-700 dark:text-sky-200'
              }`}
            >
              {showLogos ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span className="hidden 2xl:inline">{showLogos ? 'Logos' : 'No Logos'}</span>
            </button>

            <button
              type="button"
              data-testid="broadcast-mode-toggle"
              onClick={() => setBroadcastMode(true)}
              title="Launch high-contrast Broadcast Mode for secondary display"
              className="hidden sm:inline-flex items-center gap-1.5 px-2 2xl:px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors shadow-sm"
            >
              <Radio className="w-3.5 h-3.5" />
              <span className="hidden 2xl:inline">Broadcast</span>
            </button>

            <button
              type="button"
              data-testid="feature-guide-btn"
              onClick={() => setGuideOpen(true)}
              title="Open Complete Feature Guide & Directory"
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-700 dark:text-amber-300 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Guide</span>
            </button>

            <button
              type="button"
              onClick={handleResetBaseline}
              title="Reset simulated Matchday 6 & knockouts to baseline"
              className="hidden sm:inline-flex items-center gap-1.5 px-2 2xl:px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-white/8 dark:hover:bg-white/14 border border-slate-300 dark:border-white/12 text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden 2xl:inline">Reset</span>
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Drawer */}
        {mobileMenuOpen && (
          <div className="xl:hidden border-t border-slate-200 dark:border-white/10 bg-white dark:bg-[#080f24] px-4 py-3 space-y-2.5 max-h-[75vh] overflow-y-auto">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {ALL_TABS.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                const meta = SECTION_ICON_META[item.id];
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSection(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-medium text-left cursor-pointer ${
                      active
                        ? 'unl-active-tab text-white font-semibold'
                        : 'bg-slate-100 dark:bg-white/[0.04] text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-md border flex items-center justify-center shrink-0 ${
                        active
                          ? 'bg-white/15 border-white/25 text-white'
                          : `${meta.iconBoxClass} ${meta.iconColorClass}`
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </span>
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
            <div className="sm:hidden flex items-center gap-2 pt-1 border-t border-slate-200 dark:border-white/10">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setBroadcastMode(true);
                }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-rose-600 text-xs font-semibold text-white cursor-pointer"
              >
                <Radio className="w-3.5 h-3.5" />
                <span>Broadcast</span>
              </button>
              <button
                type="button"
                onClick={toggleShowLogos}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/8 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                {showLogos ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                <span>{showLogos ? 'Hide Logos' : 'Show Logos'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setGuideOpen(true);
                }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500/20 border border-amber-500/35 text-xs font-semibold text-amber-700 dark:text-amber-300 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Guide</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  handleResetBaseline();
                  setMobileMenuOpen(false);
                }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/8 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reset Sim</span>
              </button>
            </div>
          </div>
        )}
        <MosaicRibbonBar heightClass="h-1" />
      </header>

      {/* Full-Width Active View Stage */}
      <main className="flex-1 max-w-[1600px] w-full mx-auto px-4 sm:px-6 py-6 min-w-0">
        <SectionErrorBoundary sectionKey={section} onResetHome={() => setSection('overview')}>
        <AnimatePresence mode="wait">
          <motion.div
            key={section}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.07, ease: 'easeOut' } }}
            transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
          >
        {section !== 'overview' && (
          <SectionIdentityBanner section={section} onNavigate={setSection} />
        )}
        {section === 'overview' && (
          <OverviewView
            teams={NATIONAL_TEAMS}
            fixtures={fixtures}
            standings={standings}
            titleOdds={titleOdds}
            quarterFinals={quarterFinals}
            playoffs={playoffs}
            semiFinals={semiFinals}
            finalTie={finalTie}
            onNavigate={setSection}
            onSelectNation={handleSelectNation}
            onSimulateNextMatchday={handleSimulateRemainingGroupStage}
            isSimulatingGroupStage={
              simulationProgress.isRunning && simulationProgress.actionType === 'group_stage'
            }
            simulationProgress={simulationProgress.progress}
          />
        )}

        {section === 'map' && (
          <div className="space-y-6">
            <EuropeanNationalVenueMap
              stadiums={INTERNATIONAL_STADIUMS}
              selectedStadiumId={mapStadiumId}
              onSelectStadium={setMapStadiumId}
              standings={standings}
              onSelectNation={handleSelectNation}
            />
            <InternationalEarthGlobe
              stadiums={INTERNATIONAL_STADIUMS}
              selectedStadiumId={mapStadiumId}
              onSelectStadium={setMapStadiumId}
            />
          </div>
        )}

        {section === 'badges' && (
          <TeamBadgesView
            teams={NATIONAL_TEAMS}
            quarterFinals={quarterFinals}
            semiFinals={semiFinals}
            finalTie={finalTie}
            onSimulateKnockouts={handleSimulateKnockouts}
            onResetKnockouts={handleResetKnockouts}
            onSelectNation={handleSelectNation}
          />
        )}

        {section === 'colors' && (
          <NationalColorGalleryView
            teams={NATIONAL_TEAMS}
            activeThemeTeamId={activeThemeTeamId}
            onApplyTheme={setActiveThemeTeamId}
            onSelectNation={handleSelectNation}
          />
        )}

        {section === 'tables' && (
          <LeagueTablesView
            standings={standings}
            activeThemeTeamId={activeThemeTeamId}
            onSelectNation={handleSelectNation}
            onSimulateRemainingGroupStage={handleSimulateRemainingGroupStage}
            hasScheduledFixtures={fixtures.some((f) => f.status !== 'finished')}
            isSimulatingGroupStage={
              simulationProgress.isRunning && simulationProgress.actionType === 'group_stage'
            }
            simulationProgress={simulationProgress.progress}
          />
        )}

        {section === 'transition' && (
          <TransitionCentreView
            standings={standings}
            playoffs={playoffs}
            allocation2028={transitionAllocation}
            onSelectNation={handleSelectNation}
          />
        )}

        {section === 'fixtures' && (
          <FixturesMatchCentreView
            key={`fixtures-${matchCentreFocus.nonce}`}
            fixtures={fixtures}
            onUpdateScore={handleUpdateFixtureScore}
            onSimulateMatch={handleSimulateFixture}
            onSimulateMatchday={handleSimulateMatchday}
            onSimulateRemainingGroupStage={handleSimulateRemainingGroupStage}
            isSimulatingGroupStage={
              simulationProgress.isRunning && simulationProgress.actionType === 'group_stage'
            }
            simulationProgress={simulationProgress.progress}
            onResetFixtures={handleResetBaseline}
            onOpenBroadcastMode={() => setBroadcastMode(true)}
            onSelectNation={handleSelectNation}
            initialFixtureId={matchCentreFocus.fixtureId}
            initialRefereeFilter={matchCentreFocus.refereeName}
          />
        )}

        {section === 'nations' && (
          <NationsHubView
            teams={NATIONAL_TEAMS}
            selectedTeamId={selectedTeamId}
            onSelectTeamId={setSelectedTeamId}
            activeThemeTeamId={activeThemeTeamId}
            onApplyTheme={setActiveThemeTeamId}
            fixtures={fixtures}
            onUpdateScore={handleUpdateFixtureScore}
            onOpenNationLogos={() => setSection('badges')}
            simulatedCycleTrophies={simulatedCycleTrophies}
            quarterFinals={quarterFinals}
            semiFinals={semiFinals}
            thirdPlaceTie={thirdPlaceTie}
            finalTie={finalTie}
            playoffs={playoffs}
            onSimulateCycle={() => handleSimulateKnockouts(false)}
            playerInjuries={playerInjuries}
            onTriggerFitnessScan={(teamId, starterIds) =>
              setPlayerInjuries((prev) =>
                generateTeamFitnessIncident(teamId, prev, INTERNATIONAL_PLAYERS, starterIds)
              )
            }
            onToggleRestPlayer={(playerId) =>
              setPlayerInjuries((prev) => {
                const existing = prev[playerId];
                if (!existing) return prev;
                return {
                  ...prev,
                  [playerId]: { ...existing, rested: !existing.rested },
                };
              })
            }
            isSimulationActive={simulationProgress.isRunning}
            simulationProgressPct={simulationProgress.progress}
            simulationStageLabel={simulationProgress.stageLabel}
          />
        )}

        {section === 'players' && (
          <PlayerHubView
            players={INTERNATIONAL_PLAYERS}
            teams={NATIONAL_TEAMS}
            fixtures={fixtures}
            onSelectNation={handleSelectNation}
          />
        )}

        {section === 'knockouts' && (
          <KnockoutsPredictorView
            quarterFinals={quarterFinals}
            semiFinals={semiFinals}
            finalTie={finalTie}
            thirdPlaceTie={thirdPlaceTie}
            playoffs={playoffs}
            titleOdds={titleOdds}
            onSimulateKnockouts={() => handleSimulateKnockouts(true)}
            isSimulatingKnockouts={
              simulationProgress.isRunning && simulationProgress.actionType === 'knockouts'
            }
            simulationProgress={simulationProgress.progress}
            onResetKnockouts={handleResetKnockouts}
            onSelectNation={handleSelectNation}
            onOpenCelebration={() => {
              const champId = finalTie?.winnerId;
              if (champId) {
                setCelebrationState((prev) => ({
                  isOpen: true,
                  championId: champId,
                  nonce: prev.nonce + 1,
                }));
              }
            }}
          />
        )}

        {section === 'quarterfinals' && (
          <QuarterfinalsView
            quarterFinals={quarterFinals}
            semiFinals={semiFinals}
            finalTie={finalTie}
            onSimulateKnockouts={handleSimulateKnockouts}
            isSimulatingKnockouts={
              simulationProgress.isRunning && simulationProgress.actionType === 'knockouts'
            }
            simulationProgress={simulationProgress.progress}
            onResetKnockouts={handleResetKnockouts}
            onSelectNation={handleSelectNation}
            onOpenCelebration={() => {
              const champId = finalTie?.winnerId;
              if (champId) {
                setCelebrationState((prev) => ({
                  isOpen: true,
                  championId: champId,
                  nonce: prev.nonce + 1,
                }));
              }
            }}
          />
        )}

        {section === 'relegation' && (
          <RelegationView
            standings={standings}
            playoffs={playoffs}
            onSelectNation={handleSelectNation}
          />
        )}

        {section === 'stats' && (
          <StatisticsRankingsView
            teams={NATIONAL_TEAMS}
            fixtures={fixtures}
            standings={standings}
            players={INTERNATIONAL_PLAYERS}
            stadiums={INTERNATIONAL_STADIUMS}
            titleOdds={titleOdds}
            quarterFinals={quarterFinals}
            semiFinals={semiFinals}
            finalTie={finalTie}
            simulatedCycles={simulatedPerformanceCycles}
            onSimulateKnockouts={() => handleSimulateKnockouts(false)}
            isSimulating={simulationProgress.isRunning}
            onSelectNation={handleSelectNation}
            onOpenMatchInCentre={handleOpenMatchFromReferee}
            onNavigateSection={(target) => setSection(target)}
          />
        )}

        {section === 'referees' && (
          <RefereeAnalyticsView
            fixtures={fixtures}
            onSelectNation={handleSelectNation}
            onOpenMatchInCentre={handleOpenMatchFromReferee}
          />
        )}

        {section === 'drawlab' && (
          <DrawLabView
            teams={NATIONAL_TEAMS}
            onSelectNation={handleSelectNation}
          />
        )}

        {section === 'stadiums' && (
          <StadiumsView
            stadiums={INTERNATIONAL_STADIUMS}
            teams={NATIONAL_TEAMS}
            standings={standings}
            fixtures={fixtures}
            onSelectNation={handleSelectNation}
          />
        )}

        {section === 'history' && (
          <HistoryView
            onSelectNation={handleSelectNation}
            simulatedCycleTrophies={simulatedCycleTrophies}
          />
        )}

        {section === 'atlas' && (
          <NationsLeagueAtlasView
            teams={NATIONAL_TEAMS}
            fixtures={fixtures}
            quarterFinals={quarterFinals}
            playoffs={playoffs}
            initialTeamId={selectedTeamId}
            onSelectNation={handleSelectNation}
          />
        )}

        {section === 'champions' && (
          <HallOfChampionsView
            teams={NATIONAL_TEAMS}
            onSelectNation={handleSelectNation}
          />
        )}

        {section === 'modules' && (
          <AdvancedModulesView
            teams={NATIONAL_TEAMS}
            fixtures={fixtures}
            standings={standings}
            players={INTERNATIONAL_PLAYERS}
            onSelectNation={handleSelectNation}
          />
        )}
          </motion.div>
        </AnimatePresence>
        </SectionErrorBoundary>
      </main>

      <SimulationProgressBanner state={simulationProgress} />

      <ChampionCelebrationModal
        isOpen={celebrationState.isOpen}
        championId={celebrationState.championId}
        celebrationNonce={celebrationState.nonce}
        finalTie={finalTie}
        semiFinals={semiFinals}
        quarterFinals={quarterFinals}
        onClose={() =>
          setCelebrationState((prev) => ({ ...prev, isOpen: false }))
        }
        onSimulateAgain={handleSimulateKnockouts}
      />

      <FeatureGuideModal
        isOpen={guideOpen}
        onClose={() => setGuideOpen(false)}
        onNavigate={(target) => setSection(target)}
        onSimulateKnockoutsCelebration={() => handleSimulateKnockouts(true)}
        onOpenBroadcast={() => setBroadcastMode(true)}
      />
    </div>
  );
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <DisplayPreferencesProvider>
        <AppContent />
      </DisplayPreferencesProvider>
    </MotionConfig>
  );
}

export default App;
