import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  Award,
  BarChart2,
  Calculator,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  DollarSign,
  Flame,
  GitBranch,
  Grid3X3,
  HelpCircle,
  Home,
  Layers,
  Maximize2,
  Plane,
  Radar,
  RefreshCw,
  Scale,
  Search,
  Shield,
  ShieldAlert,
  Shuffle,
  Sparkles,
  Swords,
  Target,
  Ticket,
  TrendingUp,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import {
  FixtureMatch,
  GroupId,
  GroupStandingRow,
  InternationalPlayer,
  LeagueId,
  NationalTeam,
} from '../../types/competition';
import { TEAM_BY_ID } from '../../data/nationalTeams';
import { getNationalCaptain } from '../../data/nationalCaptains';
import { getStartingLineup } from '../../data/startingLineups';
import { STADIUM_BY_ID } from '../../data/stadiums';
import { HISTORICAL_EDITIONS, INTERNATIONAL_RIVALRIES } from '../../data/history';
import { NATION_COORDINATE_BY_ID } from '../../data/nationalTeamMap';
import { getNationalTeamColors } from '../../data/nationalTeamColors';
import { OFFICIAL_TROPHY_IMAGE } from '../../data/teamPhotos';
import {
  calculateTravelFatigueMetrics,
  getAwayAllocationForTeam,
  getGoalTimingDistribution,
  getPlayerModelValueM,
  SQUAD_VALUATION_PROFILES,
} from '../../data/advancedModulesData';
import {
  getRefereeAppointmentDossier,
  UEFA_REFEREE_ROSTER,
} from '../../data/tournamentAnalyticsData';
import { projectEuropePoint } from '../../engine/geoUtils';
import { createSeededRng } from '../../engine/simulationEngine';
import { calculateAllLeagueStandings } from '../../engine/standingsEngine';
import { NationalFlag } from '../shared/NationalFlag';
import { PenaltyShootoutArena } from '../shared/PenaltyShootoutArena';
import {
  EliteXiFullscreenModal,
  UefaPlayerOfTheMatchCard,
  UefaRefereeBroadcastPlate,
} from '../shared/UefaBroadcastSuite';
import { LEAGUE_BRAND_META, LeagueDiamondBadge, MosaicRibbonBar } from '../shared/NationsBrand';
import { PitchZoneHeatmapPanel } from '../shared/PitchHeatmapOverlay';
import { ProLab16Suite } from '../statistics/ProLab16Suite';
import {
  LeagueDynamicsD3,
  SetPieceIntelligenceD3,
} from '../advanced/SetPieceAndDynamicsD3';
import {
  BlindStatDetective,
  GiantKillerLab,
  GoldenBootRaceLab,
  StadiumFortressLab,
  TacticalClashRadar,
} from '../advanced/InteractiveLabExtras';

export type ModuleId =
  | 'draw'
  | 'whatif'
  | 'travel'
  | 'penalties'
  | 'valuation'
  | 'supporters'
  | 'goaltiming'
  | 'rivalries'
  | 'squadbuilder'
  | 'trophyvault'
  | 'tacticaleff'
  | 'defresilience'
  | 'formspark'
  | 'xgscatter'
  | 'vulnheatmap'
  | 'officials'
  | 'mvps'
  | 'fifasurprises'
  | 'homeaway'
  | 'goalchain'
  | 'setpiece'
  | 'leaguedynamics'
  | 'underdoglab'
  | 'goldenboot'
  | 'fortress'
  | 'styleclash'
  | 'statdetective';

interface AdvancedModulesViewProps {
  teams: NationalTeam[];
  fixtures: FixtureMatch[];
  standings: Record<GroupId, GroupStandingRow[]>;
  players: InternationalPlayer[];
  onSelectNation: (teamId: string) => void;
}

type ModuleCategory = 'simulators' | 'd3' | 'tactics' | 'games';

const CATEGORY_META: Record<
  ModuleCategory,
  { label: string; shortTag: string; accent: string }
> = {
  simulators: { label: 'Simulators & Labs', shortTag: 'SIM', accent: '#38BDF8' },
  d3: { label: 'D3 & Telemetry', shortTag: 'D3', accent: '#2FC85D' },
  tactics: { label: 'Tactics & Squads', shortTag: 'TAC', accent: '#F5B800' },
  games: { label: 'History & Games', shortTag: 'EXP', accent: '#C084FC' },
};

const MODULE_TABS: Array<{
  id: ModuleId;
  num: string;
  label: string;
  category: ModuleCategory;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'draw', num: '01', label: 'Draw Simulator', category: 'simulators', icon: Shuffle },
  { id: 'whatif', num: '02', label: 'What-If Calculator', category: 'simulators', icon: Calculator },
  { id: 'travel', num: '03', label: 'Travel & Fatigue', category: 'tactics', icon: Plane },
  { id: 'penalties', num: '04', label: 'Penalty Arena', category: 'simulators', icon: Target },
  { id: 'valuation', num: '05', label: 'Squad Valuation', category: 'tactics', icon: DollarSign },
  { id: 'supporters', num: '06', label: 'Away Supporters', category: 'tactics', icon: Ticket },
  { id: 'goaltiming', num: '07', label: 'Goal Timing Lab', category: 'd3', icon: Clock },
  { id: 'rivalries', num: '08', label: 'Rivalry Radar', category: 'games', icon: Swords },
  { id: 'squadbuilder', num: '09', label: 'XI Studio', category: 'tactics', icon: Users },
  { id: 'trophyvault', num: '10', label: 'Trophy Vault', category: 'games', icon: Trophy },
  { id: 'tacticaleff', num: '11', label: 'Tactical Efficiency', category: 'd3', icon: Layers },
  { id: 'defresilience', num: '12', label: 'Defense Resilience', category: 'tactics', icon: Shield },
  { id: 'formspark', num: '13', label: '54-Nation Form', category: 'd3', icon: TrendingUp },
  { id: 'xgscatter', num: '14', label: 'xG Performance Gap', category: 'd3', icon: BarChart2 },
  { id: 'vulnheatmap', num: '15', label: '6-Zone Defense Grid', category: 'd3', icon: Grid3X3 },
  { id: 'officials', num: '16', label: 'Match Officials', category: 'games', icon: ShieldAlert },
  { id: 'mvps', num: '17', label: 'Matchday MVPs', category: 'games', icon: Flame },
  { id: 'fifasurprises', num: '18', label: 'FIFA vs UNL Delta', category: 'd3', icon: Scale },
  { id: 'homeaway', num: '19', label: 'Home vs Away Split', category: 'tactics', icon: Home },
  { id: 'goalchain', num: '20', label: 'Goal Chain & Window', category: 'tactics', icon: GitBranch },
  { id: 'setpiece', num: '21', label: 'Set-Piece Intelligence', category: 'd3', icon: Compass },
  { id: 'leaguedynamics', num: '22', label: 'League Dynamics (D3)', category: 'd3', icon: Activity },
  { id: 'underdoglab', num: '23', label: 'Giant-Killer Lab', category: 'simulators', icon: Zap },
  { id: 'goldenboot', num: '24', label: 'Golden Boot Race', category: 'simulators', icon: Trophy },
  { id: 'fortress', num: '25', label: 'Stadium Fortress', category: 'simulators', icon: Shield },
  { id: 'styleclash', num: '26', label: 'Tactical Radar', category: 'tactics', icon: Radar },
  { id: 'statdetective', num: '27', label: 'Blind Stat Detective', category: 'games', icon: HelpCircle },
];

const LEAGUE_GROUPS: Record<LeagueId, GroupId[]> = {
  A: ['A1', 'A2', 'A3', 'A4'],
  B: ['B1', 'B2', 'B3', 'B4'],
  C: ['C1', 'C2', 'C3', 'C4'],
  D: ['D1', 'D2'],
};

const FORMATIONS: Record<string, Array<{ role: string; x: number; y: number }>> = {
  '4-3-3': [
    { role: 'GK', x: 10, y: 50 },
    { role: 'LB', x: 28, y: 18 },
    { role: 'LCB', x: 26, y: 39 },
    { role: 'RCB', x: 26, y: 61 },
    { role: 'RB', x: 28, y: 82 },
    { role: 'LCM', x: 52, y: 26 },
    { role: 'CDM', x: 46, y: 50 },
    { role: 'RCM', x: 52, y: 74 },
    { role: 'LW', x: 76, y: 20 },
    { role: 'ST', x: 82, y: 50 },
    { role: 'RW', x: 76, y: 80 },
  ],
  '4-2-3-1': [
    { role: 'GK', x: 10, y: 50 },
    { role: 'LB', x: 27, y: 18 },
    { role: 'LCB', x: 25, y: 39 },
    { role: 'RCB', x: 25, y: 61 },
    { role: 'RB', x: 27, y: 82 },
    { role: 'LDM', x: 44, y: 36 },
    { role: 'RDM', x: 44, y: 64 },
    { role: 'LAM', x: 64, y: 20 },
    { role: 'CAM', x: 66, y: 50 },
    { role: 'RAM', x: 64, y: 80 },
    { role: 'ST', x: 84, y: 50 },
  ],
  '3-5-2': [
    { role: 'GK', x: 10, y: 50 },
    { role: 'LCB', x: 26, y: 24 },
    { role: 'CB', x: 24, y: 50 },
    { role: 'RCB', x: 26, y: 76 },
    { role: 'LWB', x: 48, y: 14 },
    { role: 'LCM', x: 50, y: 35 },
    { role: 'CDM', x: 44, y: 50 },
    { role: 'RCM', x: 50, y: 65 },
    { role: 'RWB', x: 48, y: 86 },
    { role: 'LST', x: 78, y: 36 },
    { role: 'RST', x: 78, y: 64 },
  ],
  '4-4-2': [
    { role: 'GK', x: 10, y: 50 },
    { role: 'LB', x: 28, y: 18 },
    { role: 'LCB', x: 26, y: 39 },
    { role: 'RCB', x: 26, y: 61 },
    { role: 'RB', x: 28, y: 82 },
    { role: 'LM', x: 52, y: 18 },
    { role: 'LCM', x: 49, y: 39 },
    { role: 'RCM', x: 49, y: 61 },
    { role: 'RM', x: 52, y: 82 },
    { role: 'LST', x: 79, y: 37 },
    { role: 'RST', x: 79, y: 63 },
  ],
  '3-4-3': [
    { role: 'GK', x: 10, y: 50 },
    { role: 'LCB', x: 26, y: 25 },
    { role: 'CB', x: 24, y: 50 },
    { role: 'RCB', x: 26, y: 75 },
    { role: 'LWB', x: 49, y: 15 },
    { role: 'LCM', x: 47, y: 38 },
    { role: 'RCM', x: 47, y: 62 },
    { role: 'RWB', x: 49, y: 85 },
    { role: 'LW', x: 75, y: 21 },
    { role: 'ST', x: 82, y: 50 },
    { role: 'RW', x: 75, y: 79 },
  ],
  '5-3-2': [
    { role: 'GK', x: 10, y: 50 },
    { role: 'LWB', x: 32, y: 14 },
    { role: 'LCB', x: 24, y: 32 },
    { role: 'CB', x: 22, y: 50 },
    { role: 'RCB', x: 24, y: 68 },
    { role: 'RWB', x: 32, y: 86 },
    { role: 'LCM', x: 51, y: 28 },
    { role: 'CDM', x: 47, y: 50 },
    { role: 'RCM', x: 51, y: 72 },
    { role: 'LST', x: 78, y: 37 },
    { role: 'RST', x: 78, y: 63 },
  ],
  '3-5-1-1': [
    { role: 'GK', x: 10, y: 50 },
    { role: 'LCB', x: 26, y: 25 },
    { role: 'CB', x: 24, y: 50 },
    { role: 'RCB', x: 26, y: 75 },
    { role: 'LWB', x: 48, y: 14 },
    { role: 'LCM', x: 48, y: 35 },
    { role: 'CDM', x: 43, y: 50 },
    { role: 'RCM', x: 48, y: 65 },
    { role: 'RWB', x: 48, y: 86 },
    { role: 'SS', x: 67, y: 50 },
    { role: 'ST', x: 83, y: 50 },
  ],
  '3-4-2-1': [
    { role: 'GK', x: 10, y: 50 },
    { role: 'LCB', x: 26, y: 25 },
    { role: 'CB', x: 24, y: 50 },
    { role: 'RCB', x: 26, y: 75 },
    { role: 'LWB', x: 48, y: 15 },
    { role: 'LCM', x: 46, y: 39 },
    { role: 'RCM', x: 46, y: 61 },
    { role: 'RWB', x: 48, y: 85 },
    { role: 'LAM', x: 66, y: 31 },
    { role: 'RAM', x: 66, y: 69 },
    { role: 'ST', x: 84, y: 50 },
  ],
  '3-1-4-2': [
    { role: 'GK', x: 10, y: 50 },
    { role: 'LCB', x: 26, y: 25 },
    { role: 'CB', x: 24, y: 50 },
    { role: 'RCB', x: 26, y: 75 },
    { role: 'CDM', x: 40, y: 50 },
    { role: 'LM', x: 56, y: 16 },
    { role: 'LCM', x: 56, y: 38 },
    { role: 'RCM', x: 56, y: 62 },
    { role: 'RM', x: 56, y: 84 },
    { role: 'LST', x: 80, y: 37 },
    { role: 'RST', x: 80, y: 63 },
  ],
  '4-5-1': [
    { role: 'GK', x: 10, y: 50 },
    { role: 'LB', x: 27, y: 18 },
    { role: 'LCB', x: 25, y: 39 },
    { role: 'RCB', x: 25, y: 61 },
    { role: 'RB', x: 27, y: 82 },
    { role: 'LM', x: 52, y: 15 },
    { role: 'LCM', x: 50, y: 35 },
    { role: 'CAM', x: 55, y: 50 },
    { role: 'RCM', x: 50, y: 65 },
    { role: 'RM', x: 52, y: 85 },
    { role: 'ST', x: 83, y: 50 },
  ],
  '4-1-4-1': [
    { role: 'GK', x: 10, y: 50 },
    { role: 'LB', x: 27, y: 18 },
    { role: 'LCB', x: 25, y: 39 },
    { role: 'RCB', x: 25, y: 61 },
    { role: 'RB', x: 27, y: 82 },
    { role: 'CDM', x: 42, y: 50 },
    { role: 'LM', x: 58, y: 16 },
    { role: 'LCM', x: 56, y: 38 },
    { role: 'RCM', x: 56, y: 62 },
    { role: 'RM', x: 58, y: 84 },
    { role: 'ST', x: 83, y: 50 },
  ],
  '3-4-1-2': [
    { role: 'GK', x: 10, y: 50 },
    { role: 'LCB', x: 26, y: 25 },
    { role: 'CB', x: 24, y: 50 },
    { role: 'RCB', x: 26, y: 75 },
    { role: 'LWB', x: 48, y: 15 },
    { role: 'LCM', x: 46, y: 39 },
    { role: 'RCM', x: 46, y: 61 },
    { role: 'RWB', x: 48, y: 85 },
    { role: 'CAM', x: 66, y: 50 },
    { role: 'LST', x: 81, y: 37 },
    { role: 'RST', x: 81, y: 63 },
  ],
};

export const AdvancedModulesView: React.FC<AdvancedModulesViewProps> = ({
  teams,
  fixtures,
  standings,
  players,
  onSelectNation,
}) => {
  const [activeModule, setActiveModule] = useState<ModuleId>('draw');
  const [moduleCategoryFilter, setModuleCategoryFilter] = useState<'ALL' | ModuleCategory>('ALL');
  const [moduleSearch, setModuleSearch] = useState<string>('');

  const filteredModuleTabs = useMemo(() => {
    const q = moduleSearch.trim().toLowerCase();
    return MODULE_TABS.filter((m) => {
      if (moduleCategoryFilter !== 'ALL' && m.category !== moduleCategoryFilter) return false;
      if (!q) return true;
      return m.label.toLowerCase().includes(q) || m.num.includes(q);
    });
  }, [moduleCategoryFilter, moduleSearch]);

  const activeModuleIndex = MODULE_TABS.findIndex((m) => m.id === activeModule);
  const activeModuleMeta = MODULE_TABS[activeModuleIndex] ?? MODULE_TABS[0];

  const handleStepModule = (delta: -1 | 1) => {
    const nextIdx = (activeModuleIndex + delta + MODULE_TABS.length) % MODULE_TABS.length;
    setActiveModule(MODULE_TABS[nextIdx].id);
  };

  const handleSurpriseModule = () => {
    const others = MODULE_TABS.filter((m) => m.id !== activeModule);
    const next = others[(activeModuleIndex * 7 + 5) % others.length] ?? MODULE_TABS[0];
    setActiveModule(next.id);
  };

  // Module 1: International Draw Simulator
  const [drawLeague, setDrawLeague] = useState<LeagueId>('A');
  const [drawSeed, setDrawSeed] = useState<number>(202607);
  const [customDrawActive, setCustomDrawActive] = useState(false);

  const simulatedDrawGroups = useMemo(() => {
    const groups = LEAGUE_GROUPS[drawLeague];
    const pool = teams.filter((t) => t.league === drawLeague);
    if (!customDrawActive) {
      return groups.map((gid) => ({
        groupId: gid,
        teams: pool.filter((t) => t.group === gid),
      }));
    }
    const rng = createSeededRng(drawSeed);
    const ranked = [...pool].sort((a, b) => a.unlRank - b.unlRank);
    const allocated: Record<string, NationalTeam[]> = {};
    for (const gid of groups) allocated[gid] = [];

    const numGroups = groups.length;
    for (let potIdx = 0; potIdx < Math.ceil(ranked.length / numGroups); potIdx++) {
      const pot = ranked.slice(potIdx * numGroups, (potIdx + 1) * numGroups);
      for (let i = pot.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [pot[i], pot[j]] = [pot[j], pot[i]];
      }
      pot.forEach((t, idx) => {
        if (groups[idx]) allocated[groups[idx]].push(t);
      });
    }

    return groups.map((gid) => ({ groupId: gid, teams: allocated[gid] }));
  }, [teams, drawLeague, drawSeed, customDrawActive]);

  // Module 2: Promotion, Relegation & Qualification What-If Calculator
  const [whatIfGroup, setWhatIfGroup] = useState<GroupId>('A1');
  const [whatIfScores, setWhatIfScores] = useState<Record<string, { h: number; a: number }>>({});

  const whatIfGroupFixtures = useMemo(
    () =>
      fixtures
        .filter((f) => f.group === whatIfGroup && f.matchday >= 5)
        .sort((a, b) => a.matchday - b.matchday),
    [fixtures, whatIfGroup]
  );

  const whatIfStandings = useMemo(() => {
    const modifiedFixtures = fixtures.map((fx) => {
      const ov = whatIfScores[fx.id];
      if (!ov) return fx;
      return {
        ...fx,
        homeScore: ov.h,
        awayScore: ov.a,
        status: 'finished' as const,
        dataOrigin: 'user_prediction' as const,
        isSimulated: true,
      };
    });
    return calculateAllLeagueStandings(teams, modifiedFixtures)[whatIfGroup] ?? [];
  }, [fixtures, teams, whatIfGroup, whatIfScores]);

  // Module 3: Travel & Fatigue Tracker
  const [travelOriginId, setTravelOriginId] = useState<string>('por');
  const [travelLeague, setTravelLeague] = useState<'ALL' | LeagueId>('A');

  const travelRoutes = useMemo(() => {
    const origin = TEAM_BY_ID.get(travelOriginId) ?? teams[0];
    const originCoord = NATION_COORDINATE_BY_ID.get(origin.id);
    const targets = teams.filter(
      (t) => t.id !== origin.id && (travelLeague === 'ALL' ? true : t.league === travelLeague)
    );
    return {
      origin,
      originCoord,
      trips: targets
        .map((dest) => ({
          dest,
          coord: NATION_COORDINATE_BY_ID.get(dest.id),
          metrics: calculateTravelFatigueMetrics(dest.id, origin.id),
        }))
        .sort((a, b) => b.metrics.distanceKm - a.metrics.distanceKm),
    };
  }, [teams, travelOriginId, travelLeague]);

  // Module 4: National Team Penalty Shootout Arena
  const [penHomeId, setPenHomeId] = useState('por');
  const [penAwayId, setPenAwayId] = useState('esp');
  const penHome = TEAM_BY_ID.get(penHomeId) ?? teams[0];
  const penAway = TEAM_BY_ID.get(penAwayId) ?? teams[1];

  // Module 5: National Squad Valuation & Player Screener
  const [valLeague, setValLeague] = useState<'ALL' | LeagueId>('ALL');
  const [valPos, setValPos] = useState<'ALL' | InternationalPlayer['position']>('ALL');
  const [valQuery, setValQuery] = useState('');

  const screenedSquads = useMemo(() => {
    const q = valQuery.trim().toLowerCase();
    return SQUAD_VALUATION_PROFILES.filter((p) => {
      const team = TEAM_BY_ID.get(p.teamId);
      if (!team) return false;
      if (valLeague !== 'ALL' && team.league !== valLeague) return false;
      if (q && !team.name.toLowerCase().includes(q) && !p.topAssetName.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    }).sort((a, b) => b.estimatedSquadValueM - a.estimatedSquadValueM);
  }, [valLeague, valQuery]);

  const screenedPlayers = useMemo(() => {
    const q = valQuery.trim().toLowerCase();
    return players
      .filter((p) => (valLeague === 'ALL' ? true : p.league === valLeague))
      .filter((p) => (valPos === 'ALL' ? true : p.position === valPos))
      .filter((p) =>
        !q
          ? true
          : p.name.toLowerCase().includes(q) ||
            p.teamName.toLowerCase().includes(q) ||
            p.club.toLowerCase().includes(q)
      )
      .map((p) => ({ player: p, estValueM: getPlayerModelValueM(p) }))
      .sort((a, b) => b.estValueM - a.estValueM)
      .slice(0, 12);
  }, [players, valLeague, valPos, valQuery]);

  // Module 6: Away Supporter Allocation & Matchday Planner
  const [supporterTeamId, setSupporterTeamId] = useState('ger');
  const supporterTeam = TEAM_BY_ID.get(supporterTeamId) ?? teams[0];
  const awayAlloc = useMemo(() => getAwayAllocationForTeam(supporterTeam), [supporterTeam]);

  // Module 7: Goal Timing & Late-Drama Analyzer
  const [timingTeamId, setTimingTeamId] = useState('esp');
  const timingTeam = TEAM_BY_ID.get(timingTeamId) ?? teams[0];
  const timingBuckets = useMemo(() => getGoalTimingDistribution(timingTeam), [timingTeam]);

  // Module 8: Rivalry Radar
  const [rivalryFilter, setRivalryFilter] = useState<'ALL' | 'Classic' | 'Major' | 'Derby'>('ALL');
  const visibleRivalries = useMemo(
    () =>
      rivalryFilter === 'ALL'
        ? INTERNATIONAL_RIVALRIES
        : INTERNATIONAL_RIVALRIES.filter((r) => r.tier === rivalryFilter),
    [rivalryFilter]
  );

  // Module 9: Custom National Squad & Starting XI Studio
  const [studioTeamId, setStudioTeamId] = useState('fra');
  const [studioFormation, setStudioFormation] = useState<string>('4-3-3');
  const [captainBonus, setCaptainBonus] = useState(true);
  const [fullscreenXiOpen, setFullscreenXiOpen] = useState(false);
  const [selectedOfficialName, setSelectedOfficialName] = useState<string | null>(null);
  const [officialSearch, setOfficialSearch] = useState('');
  const [officialCountryFilter, setOfficialCountryFilter] = useState<string>('ALL');
  const studioTeam = TEAM_BY_ID.get(studioTeamId) ?? teams[0];
  const studioVerifiedXi = getStartingLineup(studioTeam.id);
  const studioRoster = useMemo(
    () => players.filter((p) => p.teamId === studioTeam.id),
    [players, studioTeam.id]
  );
  const studioNodes = FORMATIONS[studioFormation] ?? FORMATIONS['4-3-3'];
  const studioChemistry = Math.min(
    99,
    Math.round(
      (studioTeam.tactical.midfield + studioTeam.tactical.attack + studioTeam.tactical.defense) / 3 +
        (captainBonus ? 4 : 0)
    )
  );

  // State for Modules 11-20
  const [proLeagueFilter, setProLeagueFilter] = useState<'ALL' | LeagueId>('ALL');
  const [vulnTeamId, setVulnTeamId] = useState('esp');
  const [mvpRoundIdx, setMvpRoundIdx] = useState(0);
  const [chainIdx, setChainIdx] = useState(0);

  // Module 11-19 derived analytics
  const standingRowsFlat = useMemo(() => Object.values(standings).flat(), [standings]);

  const tacticalEfficiencyData = useMemo(() => {
    const groups = new Map<string, NationalTeam[]>();
    for (const t of teams) {
      if (proLeagueFilter !== 'ALL' && t.league !== proLeagueFilter) continue;
      const list = groups.get(t.formation) ?? [];
      list.push(t);
      groups.set(t.formation, list);
    }
    return Array.from(groups.entries())
      .map(([formation, list]) => {
        const avgElo = Math.round(list.reduce((s, t) => s + t.eloRating, 0) / list.length);
        const avgWin = Math.round(list.reduce((s, t) => s + t.managerWinPct, 0) / list.length);
        const modelWinRate = Math.min(84, Math.max(38, Math.round(avgWin * 0.62 + (avgElo - 1350) / 18)));
        return {
          formation,
          count: list.length,
          avgElo,
          modelWinRate,
          sampleTeams: list.slice(0, 4),
        };
      })
      .sort((a, b) => b.modelWinRate - a.modelWinRate);
  }, [teams, proLeagueFilter]);

  const defensiveResilienceData = useMemo(() => {
    const teamStats = new Map<string, { played: number; cs: number; ga: number }>();
    for (const fx of fixtures) {
      if (fx.status !== 'finished' || fx.homeScore === null || fx.awayScore === null) continue;
      const h = teamStats.get(fx.homeTeamId) ?? { played: 0, cs: 0, ga: 0 };
      h.played += 1;
      h.ga += fx.awayScore;
      if (fx.awayScore === 0) h.cs += 1;
      teamStats.set(fx.homeTeamId, h);

      const a = teamStats.get(fx.awayTeamId) ?? { played: 0, cs: 0, ga: 0 };
      a.played += 1;
      a.ga += fx.homeScore;
      if (fx.homeScore === 0) a.cs += 1;
      teamStats.set(fx.awayTeamId, a);
    }
    return teams
      .filter((t) => (proLeagueFilter === 'ALL' ? true : t.league === proLeagueFilter))
      .map((t) => {
        const s = teamStats.get(t.id) ?? { played: 1, cs: 0, ga: 1 };
        const p = Math.max(1, s.played);
        const csPct = Math.round((s.cs / p) * 100);
        const gaPerMatch = Number((s.ga / p).toFixed(2));
        return { team: t, played: s.played, csPct, gaPerMatch, defRating: t.tactical.defense };
      })
      .sort((a, b) => b.csPct - a.csPct || a.gaPerMatch - b.gaPerMatch)
      .slice(0, 12);
  }, [teams, fixtures, proLeagueFilter]);

  const xgGapData = useMemo(() => {
    const map = new Map<string, { gf: number; xg: number; played: number }>();
    for (const fx of fixtures) {
      if (fx.status !== 'finished' || fx.homeScore === null || fx.awayScore === null) continue;
      const hx = fx.stats?.homeXg ?? Math.max(0.4, fx.homeScore * 0.92);
      const ax = fx.stats?.awayXg ?? Math.max(0.4, fx.awayScore * 0.92);
      const h = map.get(fx.homeTeamId) ?? { gf: 0, xg: 0, played: 0 };
      h.gf += fx.homeScore;
      h.xg += hx;
      h.played += 1;
      map.set(fx.homeTeamId, h);

      const a = map.get(fx.awayTeamId) ?? { gf: 0, xg: 0, played: 0 };
      a.gf += fx.awayScore;
      a.xg += ax;
      a.played += 1;
      map.set(fx.awayTeamId, a);
    }
    return teams
      .filter((t) => (proLeagueFilter === 'ALL' ? true : t.league === proLeagueFilter))
      .map((t) => {
        const s = map.get(t.id) ?? { gf: 0, xg: 0.1, played: 0 };
        const delta = Number((s.gf - s.xg).toFixed(2));
        return { team: t, gf: s.gf, xg: Number(s.xg.toFixed(2)), delta };
      })
      .sort((a, b) => b.delta - a.delta);
  }, [teams, fixtures, proLeagueFilter]);

  const officialsTelemetry = useMemo(() => {
    const matchAcc = new Map<string, { matches: number; yellows: number; reds: number; pens: number }>();
    for (const fx of fixtures) {
      if (fx.status !== 'finished') continue;
      const key = fx.referee.replace(/\s*\([^)]+\)\s*$/, '').trim().toLowerCase();
      const cur = matchAcc.get(key) ?? { matches: 0, yellows: 0, reds: 0, pens: 0 };
      cur.matches += 1;
      cur.yellows += (fx.stats?.homeYellowCards ?? 2) + (fx.stats?.awayYellowCards ?? 2);
      cur.reds += (fx.stats?.homeRedCards ?? 0) + (fx.stats?.awayRedCards ?? 0);
      cur.pens += (fx.goalEvents ?? []).filter((g) => g.goalType === 'pen').length;
      matchAcc.set(key, cur);
    }

    const rosterByKey = new Map(
      UEFA_REFEREE_ROSTER.map((r) => [r.name.toLowerCase(), r])
    );

    const combined = UEFA_REFEREE_ROSTER.map((entry) => {
      const stats = matchAcc.get(entry.name.toLowerCase());
      const dossier = getRefereeAppointmentDossier(entry.label);
      const matches = stats?.matches ?? 0;
      const cardsPerMatch =
        matches > 0
          ? Number(((stats!.yellows + stats!.reds) / matches).toFixed(2))
          : Number(dossier.avgCardsPerMatch);
      const pensPerMatch =
        matches > 0
          ? Number((stats!.pens / matches).toFixed(2))
          : Number((parseInt(dossier.penaltiesAwardedRate, 10) / 100).toFixed(2));

      return {
        name: entry.label,
        shortName: entry.name,
        country: entry.country,
        code: entry.code,
        matches,
        cardsPerMatch,
        pensPerMatch,
        hasLiveMatches: matches > 0,
      };
    });

    // Include any fixture-assigned referees not already in UEFA_REFEREE_ROSTER
    for (const [key, stats] of matchAcc.entries()) {
      if (!rosterByKey.has(key)) {
        const sampleFx = fixtures.find(
          (f) => f.referee.replace(/\s*\([^)]+\)\s*$/, '').trim().toLowerCase() === key
        );
        const label = sampleFx?.referee ?? key;
        const dossier = getRefereeAppointmentDossier(label);
        combined.push({
          name: label,
          shortName: dossier.name,
          country: dossier.association,
          code: dossier.associationCode,
          matches: stats.matches,
          cardsPerMatch: Number(((stats.yellows + stats.reds) / Math.max(1, stats.matches)).toFixed(2)),
          pensPerMatch: Number((stats.pens / Math.max(1, stats.matches)).toFixed(2)),
          hasLiveMatches: true,
        });
      }
    }

    return combined.sort(
      (a, b) => b.matches - a.matches || a.shortName.localeCompare(b.shortName)
    );
  }, [fixtures]);

  const homeAwaySplits = useMemo(() => {
    const map = new Map<string, { hp: number; hpts: number; hgd: number; ap: number; apts: number; agd: number }>();
    for (const fx of fixtures) {
      if (fx.status !== 'finished' || fx.homeScore === null || fx.awayScore === null) continue;
      const h = map.get(fx.homeTeamId) ?? { hp: 0, hpts: 0, hgd: 0, ap: 0, apts: 0, agd: 0 };
      h.hp += 1;
      h.hgd += fx.homeScore - fx.awayScore;
      h.hpts += fx.homeScore > fx.awayScore ? 3 : fx.homeScore === fx.awayScore ? 1 : 0;
      map.set(fx.homeTeamId, h);

      const a = map.get(fx.awayTeamId) ?? { hp: 0, hpts: 0, hgd: 0, ap: 0, apts: 0, agd: 0 };
      a.ap += 1;
      a.agd += fx.awayScore - fx.homeScore;
      a.apts += fx.awayScore > fx.homeScore ? 3 : fx.awayScore === fx.homeScore ? 1 : 0;
      map.set(fx.awayTeamId, a);
    }
    return teams
      .filter((t) => (proLeagueFilter === 'ALL' ? true : t.league === proLeagueFilter))
      .map((t) => {
        const s = map.get(t.id) ?? { hp: 1, hpts: 0, hgd: 0, ap: 1, apts: 0, agd: 0 };
        return {
          team: t,
          homePpg: Number((s.hpts / Math.max(1, s.hp)).toFixed(2)),
          awayPpg: Number((s.apts / Math.max(1, s.ap)).toFixed(2)),
          homeGd: s.hgd,
          awayGd: s.agd,
        };
      })
      .sort((a, b) => b.homePpg + b.awayPpg - (a.homePpg + a.awayPpg))
      .slice(0, 12);
  }, [teams, fixtures, proLeagueFilter]);

  const fifaSurpriseDeltas = useMemo(() => {
    return [...standingRowsFlat]
      .filter((r) => (proLeagueFilter === 'ALL' ? true : r.team.league === proLeagueFilter))
      .sort((a, b) => b.points - a.points || b.goalDifference - a.goalDifference)
      .map((row, liveIdx) => {
        const liveSeed = liveIdx + 1;
        const delta = row.team.fifaRank - liveSeed;
        return { row, liveSeed, delta };
      })
      .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
      .slice(0, 12);
  }, [standingRowsFlat, proLeagueFilter]);

  return (
    <div className="space-y-6">
      {/* Header & Interactive 27-Module Command Deck */}
      <section className="unl-glass rounded-2xl border border-sky-400/25 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold uppercase tracking-widest text-sky-700 dark:text-sky-300 flex items-center gap-2">
              <Compass className="w-4 h-4 text-amber-600 dark:text-[#F5B800]" />
              <span>UEFA Nations League 2026–27 · 54 Associations · 14 Groups</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
              27 Interactive International Intelligence Modules
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-300 max-w-3xl">
              Explore live D3 telemetry visualizers, Monte Carlo simulators, tactical radars, and interactive football deduction games across all 54 UEFA nations.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={moduleSearch}
                onChange={(e) => setModuleSearch(e.target.value)}
                placeholder="Filter 27 modules..."
                aria-label="Filter intelligence modules"
                className="pl-8 pr-3 py-1.5 w-44 rounded-lg bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/15 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-sky-500"
              />
            </div>

            <button
              type="button"
              onClick={handleSurpriseModule}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg unl-active-tab text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Surprise Me</span>
            </button>
          </div>
        </div>

        {/* Category Filter Bar + Visual Suite Coverage */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-1 border-t border-slate-200 dark:border-white/10">
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10">
            <button
              type="button"
              onClick={() => setModuleCategoryFilter('ALL')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                moduleCategoryFilter === 'ALL'
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              All 27
            </button>
            {(Object.keys(CATEGORY_META) as ModuleCategory[]).map((cat) => {
              const meta = CATEGORY_META[cat];
              const count = MODULE_TABS.filter((t) => t.category === cat).length;
              const isSelected = moduleCategoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setModuleCategoryFilter(cat)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: meta.accent }}
                  />
                  <span>{meta.label}</span>
                  <span className="font-mono text-[10px] opacity-70">{count}</span>
                </button>
              );
            })}
          </div>

          {/* Module Stepper & Progress Indicator */}
          <div className="flex items-center gap-2 text-xs font-mono tabular-nums">
            <span className="text-slate-500 dark:text-slate-400">
              Active: <strong className="text-slate-900 dark:text-white">{activeModuleMeta.num}/27</strong>
            </span>
            <button
              type="button"
              onClick={() => handleStepModule(-1)}
              aria-label="Previous intelligence module"
              className="p-1.5 rounded-lg bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-200 hover:border-sky-400 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleStepModule(1)}
              aria-label="Next intelligence module"
              className="p-1.5 rounded-lg bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-200 hover:border-sky-400 cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Visualized 27-Module Tile Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-9 gap-2">
          {filteredModuleTabs.map((m) => {
            const Icon = m.icon;
            const active = activeModule === m.id;
            const catMeta = CATEGORY_META[m.category];
            return (
              <motion.button
                key={m.id}
                type="button"
                whileHover={{ y: -2 }}
                transition={{ duration: 0.14 }}
                onClick={() => setActiveModule(m.id)}
                className={`relative p-2.5 rounded-xl border text-left transition-colors cursor-pointer flex flex-col justify-between gap-2 overflow-hidden ${
                  active
                    ? 'unl-active-tab border-sky-400 text-white shadow-lg'
                    : 'bg-slate-50 dark:bg-[#0a1024]/90 border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-sky-500/45 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: active ? 'rgba(255,255,255,0.18)' : `${catMeta.accent}1f`,
                      color: active ? '#FFFFFF' : catMeta.accent,
                    }}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </span>
                  <span className="font-mono text-[10px] opacity-80 tabular-nums">
                    {m.num} · {catMeta.shortTag}
                  </span>
                </div>
                <span className="text-[11px] font-semibold leading-tight line-clamp-2">
                  {m.label}
                </span>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* Active Module Stage */}
      <AnimatePresence mode="wait">
      <motion.section
        key={activeModule}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 overflow-hidden"
      >
        <div className="p-5 sm:p-6 space-y-5">
          {/* 01. INTERNATIONAL DRAW SIMULATOR */}
          {activeModule === 'draw' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                    01. International Draw Simulator (2026–27 Pots)
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Compare the official UEFA Nations League group allocation against seeded pot-constrained re-draws.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {(['A', 'B', 'C', 'D'] as LeagueId[]).map((lg) => (
                    <button
                      key={lg}
                      type="button"
                      onClick={() => setDrawLeague(lg)}
                      style={drawLeague === lg ? { backgroundColor: LEAGUE_BRAND_META[lg].color } : undefined}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        drawLeague === lg ? 'text-white' : 'bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      League {lg}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      setCustomDrawActive(true);
                      setDrawSeed((s) => s + 29);
                    }}
                    className="unl-active-tab inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    <span>Simulate Seeded Draw</span>
                  </button>
                  {customDrawActive && (
                    <button
                      type="button"
                      onClick={() => setCustomDrawActive(false)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/15 text-xs text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Official Draw</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="text-xs font-mono px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 inline-block text-sky-700 dark:text-sky-300">
                {customDrawActive ? `SIMULATED POT DRAW (Seed #${drawSeed})` : 'OFFICIAL 2026–27 UEFA DRAW'}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                {simulatedDrawGroups.map(({ groupId, teams: grpTeams }) => (
                  <div key={groupId} className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 p-4 space-y-2.5">
                    <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-2">
                      <span className="font-bold text-slate-900 dark:text-white text-sm">Group {groupId}</span>
                      <LeagueDiamondBadge league={drawLeague} showLabel={false} size="sm" />
                    </div>
                    {grpTeams.map((t, idx) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => onSelectNation(t.id)}
                        className="w-full flex items-center justify-between gap-2 p-2 rounded-lg hover:bg-slate-200/70 dark:hover:bg-white/8 text-left cursor-pointer"
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">Pot {idx + 1}</span>
                          <NationalFlag code={t.code} shape="diamond" size="sm" />
                          <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">{t.name}</span>
                        </span>
                        <span className="font-mono text-[10px] text-sky-700 dark:text-sky-300 shrink-0">{t.eloRating}</span>
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 02. PROMOTION, RELEGATION & QUALIFICATION WHAT-IF CALCULATOR */}
          {activeModule === 'whatif' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                    02. Promotion, Relegation &amp; Qualification What-If Calculator
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Adjust Matchday 5 &amp; 6 outcomes in a sandbox to preview Quarter-final, Play-off &amp; Relegation swings (SIMULATED SANDBOX).
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    aria-label="Select Nations League group for what-if sandbox"
                    value={whatIfGroup}
                    onChange={(e) => setWhatIfGroup(e.target.value as GroupId)}
                    className="bg-white dark:bg-[#0a1024] border border-slate-200 dark:border-white/15 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
                  >
                    {(['A1', 'A2', 'A3', 'A4', 'B1', 'B2', 'B3', 'B4', 'C1', 'C2', 'C3', 'C4', 'D1', 'D2'] as GroupId[]).map((gid) => (
                      <option key={gid} value={gid}>
                        Group {gid}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setWhatIfScores({})}
                    className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/15 text-xs text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    Reset Sandbox
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-5 space-y-2.5">
                  <div className="text-xs font-semibold text-sky-700 dark:text-sky-300 uppercase tracking-wider">
                    Final Matchday Sandbox Inputs ({whatIfGroup})
                  </div>
                  {whatIfGroupFixtures.map((fx) => {
                    const h = TEAM_BY_ID.get(fx.homeTeamId);
                    const a = TEAM_BY_ID.get(fx.awayTeamId);
                    if (!h || !a) return null;
                    const cur = whatIfScores[fx.id] ?? { h: fx.homeScore ?? 1, a: fx.awayScore ?? 1 };
                    return (
                      <div key={fx.id} className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3 flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <NationalFlag code={h.code} shape="diamond" size="sm" />
                          <span className="text-slate-900 dark:text-white font-semibold truncate">{h.name}</span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <input
                            type="number"
                            min={0}
                            max={9}
                            value={cur.h}
                            onChange={(e) =>
                              setWhatIfScores((prev) => ({
                                ...prev,
                                [fx.id]: { h: Math.max(0, Math.min(9, Number(e.target.value || 0))), a: cur.a },
                              }))
                            }
                            className="w-10 h-7 text-center rounded bg-white dark:bg-[#121c3c] border border-slate-300 dark:border-white/15 font-mono text-slate-900 dark:text-white"
                          />
                          <span className="text-slate-500">:</span>
                          <input
                            type="number"
                            min={0}
                            max={9}
                            value={cur.a}
                            onChange={(e) =>
                              setWhatIfScores((prev) => ({
                                ...prev,
                                [fx.id]: { h: cur.h, a: Math.max(0, Math.min(9, Number(e.target.value || 0))) },
                              }))
                            }
                            className="w-10 h-7 text-center rounded bg-white dark:bg-[#121c3c] border border-slate-300 dark:border-white/15 font-mono text-slate-900 dark:text-white"
                          />
                        </div>
                        <div className="flex items-center justify-end gap-2 min-w-0 flex-1">
                          <span className="text-slate-900 dark:text-white font-semibold truncate">{a.name}</span>
                          <NationalFlag code={a.code} shape="diamond" size="sm" />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="lg:col-span-7 rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-4 overflow-x-auto">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-bold text-slate-900 dark:text-white">Projected Group {whatIfGroup} Standings</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/15 text-amber-800 dark:text-amber-200">
                      WHAT-IF SIMULATION
                    </span>
                  </div>
                  <table className="w-full text-xs text-left">
                    <thead className="text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-white/10">
                      <tr>
                        <th className="py-2">#</th>
                        <th className="py-2">Nation</th>
                        <th className="py-2 text-right font-mono">P</th>
                        <th className="py-2 text-right font-mono">GD</th>
                        <th className="py-2 text-right font-mono">Pts</th>
                        <th className="py-2 text-right">Qualification / Zone</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-white/8 text-slate-800 dark:text-slate-200">
                      {whatIfStandings.map((row) => (
                        <tr key={row.team.id}>
                          <td className="py-2.5 font-mono text-slate-500 dark:text-slate-400">{row.position}</td>
                          <td className="py-2.5">
                            <span className="inline-flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                              <NationalFlag code={row.team.code} shape="diamond" size="sm" />
                              <span>{row.team.name}</span>
                            </span>
                          </td>
                          <td className="py-2.5 text-right font-mono">{row.played}</td>
                          <td className="py-2.5 text-right font-mono">
                            {row.goalDifference >= 0 ? `+${row.goalDifference}` : row.goalDifference}
                          </td>
                          <td className="py-2.5 text-right font-mono font-bold text-slate-900 dark:text-white">{row.points}</td>
                          <td className="py-2.5 text-right font-semibold text-sky-700 dark:text-sky-300">{row.zoneLabel}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 03. INTERNATIONAL TRAVEL & AWAY-MATCH FATIGUE TRACKER */}
          {activeModule === 'travel' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                    03. International Travel &amp; Away-Match Fatigue Tracker
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Great-circle aviation distances, flight hours, timezone shifts &amp; simulated squad recovery fatigue across Europe.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Select departure nation"
                    value={travelOriginId}
                    onChange={(e) => setTravelOriginId(e.target.value)}
                    className="bg-white dark:bg-[#0a1024] border border-slate-200 dark:border-white/15 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
                  >
                    {teams.map((t) => (
                      <option key={t.id} value={t.id}>
                        Origin: {t.name} ({t.group})
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Filter destination league"
                    value={travelLeague}
                    onChange={(e) => setTravelLeague(e.target.value as 'ALL' | LeagueId)}
                    className="bg-white dark:bg-[#0a1024] border border-slate-200 dark:border-white/15 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
                  >
                    <option value="ALL">All 54 Destinations</option>
                    <option value="A">League A</option>
                    <option value="B">League B</option>
                    <option value="C">League C</option>
                    <option value="D">League D</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* European SVG Flight Arc Map */}
                <div className="lg:col-span-7 rounded-xl bg-[#070d20] border border-white/12 p-4">
                  <svg viewBox="0 0 720 460" className="w-full h-auto" role="img" aria-label="European national team travel arc map">
                    <rect width="720" height="460" rx="12" fill="#080f24" />
                    {/* Subtle graticule */}
                    {[120, 240, 360, 480, 600].map((gx) => (
                      <line key={gx} x1={gx} y1="0" x2={gx} y2="460" stroke="rgba(255,255,255,0.04)" />
                    ))}
                    {[90, 180, 270, 360].map((gy) => (
                      <line key={gy} x1="0" y1={gy} x2="720" y2={gy} stroke="rgba(255,255,255,0.04)" />
                    ))}
                    {travelRoutes.originCoord &&
                      travelRoutes.trips.slice(0, 16).map((trip) => {
                        if (!trip.coord || !travelRoutes.originCoord) return null;
                        const p1 = projectEuropePoint(travelRoutes.originCoord.lat, travelRoutes.originCoord.lon);
                        const p2 = projectEuropePoint(trip.coord.lat, trip.coord.lon);
                        const mx = (p1.x + p2.x) / 2;
                        const my = Math.min(p1.y, p2.y) - 24;
                        return (
                          <g key={trip.dest.id}>
                            <path
                              d={`M ${p1.x} ${p1.y} Q ${mx} ${my} ${p2.x} ${p2.y}`}
                              fill="none"
                              stroke={trip.metrics.fatigueTier === 'Extreme' ? '#F04444' : '#38BDF8'}
                              strokeWidth="1.4"
                              strokeOpacity="0.45"
                              strokeDasharray="4 3"
                            />
                            <circle cx={p2.x} cy={p2.y} r="4" fill="#38BDF8" />
                            <text x={p2.x + 6} y={p2.y + 3} fill="#CBD5E1" fontSize="9" fontFamily="JetBrains Mono, monospace">
                              {trip.dest.code}
                            </text>
                          </g>
                        );
                      })}
                    {travelRoutes.originCoord && (() => {
                      const o = projectEuropePoint(travelRoutes.originCoord.lat, travelRoutes.originCoord.lon);
                      return (
                        <g>
                          <circle cx={o.x} cy={o.y} r="8" fill="#F5B800" stroke="#FFFFFF" strokeWidth="2" />
                          <text x={o.x + 11} y={o.y + 4} fill="#FFFFFF" fontSize="11" fontWeight="bold" fontFamily="JetBrains Mono, monospace">
                            {travelRoutes.origin.code} HUB
                          </text>
                        </g>
                      );
                    })()}
                  </svg>
                </div>

                <div className="lg:col-span-5 space-y-2 max-h-[400px] overflow-y-auto pr-1">
                  {travelRoutes.trips.slice(0, 12).map((trip) => (
                    <div key={trip.dest.id} className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3 flex items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <NationalFlag code={trip.dest.code} shape="diamond" size="sm" />
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900 dark:text-white truncate">{trip.dest.name}</div>
                          <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                            {trip.metrics.distanceKm.toLocaleString()} km · {trip.metrics.flightHours}h flight · Δ{trip.metrics.timeZoneDeltaHours}h TZ
                          </div>
                        </div>
                      </div>
                      <span
                        className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded shrink-0 ${
                          trip.metrics.fatigueTier === 'Extreme'
                            ? 'bg-rose-500/20 text-rose-700 dark:text-rose-200'
                            : trip.metrics.fatigueTier === 'High'
                            ? 'bg-amber-500/20 text-amber-800 dark:text-amber-200'
                            : 'bg-emerald-500/20 text-emerald-800 dark:text-emerald-200'
                        }`}
                      >
                        {trip.metrics.fatigueTier} ({trip.metrics.fatiguePenaltyScore})
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 04. NATIONAL TEAM PENALTY SHOOTOUT ARENA */}
          {activeModule === 'penalties' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                    04. National Team Penalty Shootout Arena (SIMULATED)
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Choose nations and target placement to run an animated shootout featuring striker run-up, curved ball flight, and keeper dives.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <select
                  aria-label="Shootout Home Nation"
                  value={penHomeId}
                  onChange={(e) => setPenHomeId(e.target.value)}
                  className="bg-white dark:bg-[#0a1024] border border-slate-200 dark:border-white/15 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
                >
                  {teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      Taker Team A: {t.name}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Shootout Away Nation"
                  value={penAwayId}
                  onChange={(e) => setPenAwayId(e.target.value)}
                  className="bg-white dark:bg-[#0a1024] border border-slate-200 dark:border-white/15 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
                >
                  {teams
                    .filter((t) => t.id !== penHomeId)
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        Taker Team B: {t.name}
                      </option>
                    ))}
                </select>
              </div>

              <PenaltyShootoutArena
                key={`mod04-${penHome.id}-${penAway.id}`}
                homeTeam={penHome}
                awayTeam={penAway}
                players={players}
                fixtureId={`mod04-${penHome.id}-${penAway.id}`}
                title="UEFA NATIONS LEAGUE SHOOTOUT SIMULATOR"
                onSelectNation={onSelectNation}
              />
            </div>
          )}

          {/* 05. NATIONAL SQUAD VALUATION & PLAYER SCREENER */}
          {activeModule === 'valuation' && (
            <div className="space-y-5">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                    05. National Squad Valuation &amp; Player Screener (MODEL ESTIMATE)
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Synthetic Elo-calibrated valuation estimates (EUR millions) clearly distinguished from official UEFA data.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={valQuery}
                      onChange={(e) => setValQuery(e.target.value)}
                      placeholder="Filter nation, player, club..."
                      className="pl-8 pr-3 py-1.5 rounded-lg bg-white dark:bg-[#0a1024] border border-slate-200 dark:border-white/15 text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                  {(['ALL', 'A', 'B', 'C', 'D'] as const).map((lg) => (
                    <button
                      key={lg}
                      type="button"
                      onClick={() => setValLeague(lg)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        valLeague === lg ? 'unl-active-tab text-white' : 'bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {lg === 'ALL' ? 'All' : `L-${lg}`}
                    </button>
                  ))}
                  {(['ALL', 'GK', 'DEF', 'MID', 'FWD'] as const).map((pos) => (
                    <button
                      key={pos}
                      type="button"
                      onClick={() => setValPos(pos)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-mono cursor-pointer ${
                        valPos === pos ? 'bg-sky-500/20 border border-sky-500 text-sky-900 dark:text-white' : 'bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {pos}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-6 rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-4 space-y-2.5">
                  <div className="text-xs font-semibold text-sky-700 dark:text-sky-300 uppercase tracking-wider">
                    Top National Squad Valuations (Model Est. €M)
                  </div>
                  {screenedSquads.slice(0, 8).map((s, idx) => {
                    const team = TEAM_BY_ID.get(s.teamId);
                    if (!team) return null;
                    return (
                      <div key={s.teamId} className="flex items-center justify-between text-xs py-1.5 border-b border-slate-200 dark:border-white/6 last:border-none">
                        <span className="flex items-center gap-2">
                          <span className="font-mono text-slate-500 w-5">{idx + 1}.</span>
                          <NationalFlag code={team.code} shape="diamond" size="sm" />
                          <span className="font-semibold text-slate-900 dark:text-white">{team.name}</span>
                        </span>
                        <span className="font-mono text-slate-600 dark:text-slate-300">
                          Avg Age {s.avgPlayerAge} · <strong className="text-emerald-700 dark:text-[#2FC85D]">€{s.estimatedSquadValueM}M</strong>
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="lg:col-span-6 rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-4 space-y-2.5">
                  <div className="text-xs font-semibold text-amber-700 dark:text-[#F5B800] uppercase tracking-wider">
                    International Player Value Screener (Model Est. €M)
                  </div>
                  {screenedPlayers.map(({ player, estValueM }) => (
                    <div key={player.id} className="flex items-center justify-between text-xs py-1.5 border-b border-slate-200 dark:border-white/6 last:border-none">
                      <span className="flex items-center gap-2 min-w-0">
                        <NationalFlag code={player.teamCode} shape="diamond" size="sm" />
                        <span className="font-semibold text-slate-900 dark:text-white truncate">{player.name}</span>
                        <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">{player.position}</span>
                      </span>
                      <span className="font-mono text-sky-700 dark:text-[#38BDF8] font-bold shrink-0">€{estValueM}M</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 06. AWAY SUPPORTER ALLOCATION & MATCHDAY PLANNER */}
          {activeModule === 'supporters' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                    06. Away Supporter Allocation &amp; Matchday Planner
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Calculates minimum 5% UEFA Nations League away ticket allocation, stadium gate sectors, rail hubs, and civic fan zones.
                  </p>
                </div>
                <select
                  aria-label="Select host stadium nation"
                  value={supporterTeamId}
                  onChange={(e) => setSupporterTeamId(e.target.value)}
                  className="bg-white dark:bg-[#0a1024] border border-slate-200 dark:border-white/15 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
                >
                  {teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      Host: {t.name} ({t.group})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 p-4 space-y-1">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Host Stadium &amp; Total Seats</div>
                  <div className="text-base font-bold text-slate-900 dark:text-white">{awayAlloc.stadiumName}</div>
                  <div className="font-mono text-xs text-sky-700 dark:text-sky-300">
                    {awayAlloc.city} · {awayAlloc.totalCapacity.toLocaleString()} capacity
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 p-4 space-y-1">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">UEFA 5% Away Minimum / Sector</div>
                  <div className="font-mono text-xl font-bold text-emerald-700 dark:text-[#2FC85D]">
                    {awayAlloc.uefaAwayAllocationMin.toLocaleString()} seats
                  </div>
                  <div className="text-xs text-slate-700 dark:text-slate-300">{awayAlloc.gateSectorLabel}</div>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 p-4 space-y-1">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Rail Hub &amp; Supporter Fan Zone</div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">{awayAlloc.railHubName}</div>
                  <div className="text-xs text-slate-700 dark:text-slate-300">
                    {awayAlloc.transitMinutesFromCenter} min transit · {awayAlloc.fanZoneLocation}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 07. INTERNATIONAL GOAL TIMING & LATE-DRAMA ANALYZER */}
          {activeModule === 'goaltiming' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                    07. International Goal Timing &amp; Late-Drama Analyzer (SIMULATED)
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    15-minute interval scoring &amp; conceding distribution with 76–90+ Late-Drama intensity index.
                  </p>
                </div>
                <select
                  aria-label="Select nation for goal timing"
                  value={timingTeamId}
                  onChange={(e) => setTimingTeamId(e.target.value)}
                  className="bg-white dark:bg-[#0a1024] border border-slate-200 dark:border-white/15 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
                >
                  {teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.group})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {timingBuckets.map((b) => (
                  <div key={b.window} className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between font-mono text-xs">
                      <span className="font-bold text-slate-900 dark:text-white">{b.window}&rsquo;</span>
                      <span className="text-[10px] text-amber-700 dark:text-amber-300">Drama {b.lateDramaIndex}</span>
                    </div>
                    <div className="space-y-1.5 text-[11px] font-mono">
                      <div className="flex justify-between">
                        <span className="text-emerald-700 dark:text-[#2FC85D]">Scored</span>
                        <span className="text-slate-900 dark:text-white">{b.goalsScoredPct}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-200 dark:bg-[#131d3d] overflow-hidden">
                        <div className="h-full bg-[#2FC85D]" style={{ width: `${Math.min(100, b.goalsScoredPct * 3)}%` }} />
                      </div>
                      <div className="flex justify-between">
                        <span className="text-rose-600 dark:text-[#F04444]">Conceded</span>
                        <span className="text-slate-900 dark:text-white">{b.goalsConcededPct}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-200 dark:bg-[#131d3d] overflow-hidden">
                        <div className="h-full bg-[#F04444]" style={{ width: `${Math.min(100, b.goalsConcededPct * 3)}%` }} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 08. INTERNATIONAL RIVALRY & DERBY RADAR */}
          {activeModule === 'rivalries' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                    08. International Rivalry &amp; Derby Radar
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Historical balance, Nations League meetings, and tactical intensity across iconic European national-team derbies.
                  </p>
                </div>
                <div className="flex gap-1.5">
                  {(['ALL', 'Classic', 'Major', 'Derby'] as const).map((tier) => (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => setRivalryFilter(tier)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        rivalryFilter === tier ? 'unl-active-tab text-white' : 'bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {tier}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {visibleRivalries.map((riv) => {
                  const a = TEAM_BY_ID.get(riv.teamAId);
                  const b = TEAM_BY_ID.get(riv.teamBId);
                  if (!a || !b) return null;
                  return (
                    <div key={riv.id} className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 p-4 space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-900 dark:text-white">{riv.title}</span>
                        <span className="font-mono text-sky-700 dark:text-sky-300">{riv.tier} · {riv.unlMeetings} UNL</span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                          <NationalFlag code={a.code} shape="diamond" size="sm" />
                          <span>{a.name} ({riv.teamAWins}W)</span>
                        </span>
                        <span className="font-mono text-slate-500 dark:text-slate-400">{riv.draws}D</span>
                        <span className="inline-flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                          <span>({riv.teamBWins}W) {b.name}</span>
                          <NationalFlag code={b.code} shape="diamond" size="sm" />
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400">{riv.summary}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 09. CUSTOM NATIONAL PLAYER & SQUAD SELECTION STUDIO */}
          {activeModule === 'squadbuilder' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                    09. Custom National Player &amp; Squad Selection Studio
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Configure tactical shapes and preview national-team Starting XI chemistry using verified squads &amp; captains.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Select nation for XI Studio"
                    value={studioTeamId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setStudioTeamId(nextId);
                      const nextTeam = TEAM_BY_ID.get(nextId);
                      if (nextTeam && FORMATIONS[nextTeam.formation]) {
                        setStudioFormation(nextTeam.formation);
                      }
                    }}
                    className="bg-white dark:bg-[#0a1024] border border-slate-200 dark:border-white/15 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
                  >
                    {teams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.group} · {t.formation})
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Select XI Studio formation"
                    value={studioFormation}
                    onChange={(e) => setStudioFormation(e.target.value)}
                    className="bg-white dark:bg-[#0a1024] border border-slate-200 dark:border-white/15 rounded-xl px-3 py-2 font-mono text-xs text-slate-900 dark:text-white"
                  >
                    {Object.keys(FORMATIONS).map((fmt) => (
                      <option key={fmt} value={fmt}>
                        Shape: {fmt}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setCaptainBonus((v) => !v)}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                      captainBonus ? 'bg-[#22B14C]/20 border border-[#22B14C] text-emerald-800 dark:text-emerald-200' : 'bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    Captain Boost: {captainBonus ? 'ON' : 'OFF'}
                  </button>
                  <button
                    type="button"
                    data-testid="studio-fullscreen-xi-btn"
                    onClick={() => setFullscreenXiOpen(true)}
                    className="unl-active-tab inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-white cursor-pointer"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>Full Screen Elite XI</span>
                  </button>
                </div>
              </div>

              <EliteXiFullscreenModal
                isOpen={fullscreenXiOpen}
                onClose={() => setFullscreenXiOpen(false)}
                team={studioTeam}
                formationOverride={studioFormation}
              />

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
                <div className="lg:col-span-7 rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-[#0e3f27] to-[#082919] p-4">
                  <svg viewBox="0 0 100 66" className="w-full h-auto" role="img" aria-label="Custom Starting XI tactical board">
                    <rect x="2" y="2" width="96" height="62" rx="2" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="0.6" />
                    <line x1="50" y1="2" x2="50" y2="64" stroke="rgba(255,255,255,0.3)" strokeWidth="0.5" />
                    <circle cx="50" cy="33" r="8" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="0.5" />
                    {studioNodes.map((node, i) => {
                      const verifiedName = studioVerifiedXi?.xi[i];
                      const p = studioRoster[i];
                      const labelText = verifiedName
                        ? verifiedName.split('/')[0].trim().split(' ').slice(-1)[0]
                        : p
                        ? p.name.split(' ').slice(-1)[0]
                        : node.role;
                      const tc = getNationalTeamColors(studioTeam.id);
                      const cy = (node.y / 100) * 60 + 3;
                      return (
                        <g key={`${node.role}-${i}`}>
                          <circle
                            cx={node.x}
                            cy={cy}
                            r="3.2"
                            fill={node.role === 'GK' ? '#F5B800' : tc.primary}
                            stroke="#FFFFFF"
                            strokeWidth="0.6"
                          />
                          <text x={node.x} y={cy + 6.4} textAnchor="middle" fill="#FFFFFF" fontSize="2.6" fontWeight="700">
                            {labelText}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>

                <div className="lg:col-span-5 rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 dark:text-white text-sm">
                      {studioTeam.name} ({studioFormation})
                    </span>
                    <span className="font-mono text-2xl font-bold text-emerald-700 dark:text-[#2FC85D]">{studioChemistry}/99</span>
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-300">
                    Head Coach: <strong className="text-slate-900 dark:text-white">{studioTeam.manager}</strong> · Captain:{' '}
                    <strong className="text-amber-700 dark:text-[#F5B800]">
                      {getNationalCaptain(studioTeam.id)?.captain ?? studioTeam.captain}
                    </strong>
                  </div>
                  <div className="space-y-1 max-h-52 overflow-y-auto">
                    {studioNodes.map((node, i) => {
                      const verifiedName = studioVerifiedXi?.xi[i];
                      const p = studioRoster[i];
                      return (
                        <div key={i} className="flex items-center justify-between text-xs py-1 border-b border-slate-200 dark:border-white/6">
                          <span className="font-mono text-sky-700 dark:text-sky-300 w-10">{node.role}</span>
                          <span className="text-slate-900 dark:text-white flex-1 truncate">
                            {verifiedName ?? p?.name ?? `${studioTeam.code} Call-up #${i + 1}`}
                          </span>
                          <span className="font-mono text-slate-500 dark:text-slate-400">
                            {verifiedName ? 'Verified XI' : p?.club ?? 'National Pool'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 10. NATIONS LEAGUE TROPHY VAULT & MILESTONE WALL */}
          {activeModule === 'trophyvault' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
                <div className="lg:col-span-4 rounded-2xl border border-[#F5B800]/35 bg-[#091024] p-5 flex flex-col items-center text-center gap-3">
                  <div className="w-40 h-52 rounded-xl overflow-hidden border border-white/15 bg-black/30">
                    <img
                      src={OFFICIAL_TROPHY_IMAGE}
                      alt="Official UEFA Nations League Trophy"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="font-display text-xl font-bold text-white">
                    Official UEFA Nations League Trophy
                  </div>
                  <p className="text-xs text-slate-400">
                    7.5 kg sterling silver trophy hoisted at every Finals showpiece since 2019.
                  </p>
                </div>

                <div className="lg:col-span-8 space-y-3">
                  <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Award className="w-5 h-5 text-amber-600 dark:text-[#F5B800]" />
                    <span>10. Nations League Trophy Vault &amp; Milestone Wall</span>
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {HISTORICAL_EDITIONS.map((ed) => (
                      <div key={ed.edition} className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 p-4 space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono font-bold text-sky-700 dark:text-sky-300">{ed.edition}</span>
                          <span className="text-slate-500 dark:text-slate-400">{ed.finalsHost}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <NationalFlag code={ed.championCode} shape="diamond" size="sm" />
                          <span className="font-bold text-slate-900 dark:text-white text-sm">{ed.champion}</span>
                        </div>
                        <div className="text-[11px] font-mono text-amber-700 dark:text-[#F5B800]">
                          Final: {ed.finalScore} · {ed.finalVenue}
                        </div>
                        <p className="text-[11px] text-slate-600 dark:text-slate-400">{ed.note}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 11. TACTICAL EFFICIENCY (FORMATION WIN PROBABILITY) */}
          {activeModule === 'tacticaleff' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                    11. Tactical Efficiency &amp; Formation Win Probability (MODEL EST.)
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Evaluates tactical shape distribution and Elo-adjusted expected win rate across all 54 UEFA member associations.
                  </p>
                </div>
                <div className="flex gap-1.5">
                  {(['ALL', 'A', 'B', 'C', 'D'] as const).map((lg) => (
                    <button
                      key={lg}
                      type="button"
                      onClick={() => setProLeagueFilter(lg)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        proLeagueFilter === lg ? 'unl-active-tab text-white' : 'bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {lg === 'ALL' ? 'All 54' : `L-${lg}`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {tacticalEfficiencyData.map((item) => (
                  <div key={item.formation} className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-lg font-extrabold text-slate-900 dark:text-white">{item.formation}</span>
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-[#2FC85D]">
                        {item.modelWinRate}% Model Win Est.
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 dark:bg-[#131d3d] overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-[#2B8CE5] to-[#2FC85D]" style={{ width: `${item.modelWinRate}%` }} />
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 font-mono">
                      <span>{item.count} Associations</span>
                      <span>Avg Elo {item.avgElo}</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {item.sampleTeams.map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => onSelectNation(st.id)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white dark:bg-[#111938] border border-slate-200 dark:border-white/10 text-[11px] font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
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

          {/* 12. DEFENSIVE RESILIENCE RADAR */}
          {activeModule === 'defresilience' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                    12. Defensive Resilience &amp; Clean-Sheet Leaderboard
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Clean sheet percentage and Goals Against per Match across finished fixtures (includes simulated MD6 where run).
                  </p>
                </div>
                <div className="flex gap-1.5">
                  {(['ALL', 'A', 'B', 'C', 'D'] as const).map((lg) => (
                    <button
                      key={lg}
                      type="button"
                      onClick={() => setProLeagueFilter(lg)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        proLeagueFilter === lg ? 'unl-active-tab text-white' : 'bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {lg === 'ALL' ? 'All' : `L-${lg}`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {defensiveResilienceData.map((d, idx) => (
                  <button
                    key={d.team.id}
                    type="button"
                    onClick={() => onSelectNation(d.team.id)}
                    className="text-left rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 p-4 space-y-2.5 hover:border-blue-500 cursor-pointer"
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-2 font-bold text-slate-900 dark:text-white text-sm">
                        <span className="font-mono text-xs text-slate-400">#{idx + 1}</span>
                        <NationalFlag code={d.team.code} shape="diamond" size="sm" />
                        <span>{d.team.name}</span>
                      </span>
                      <span className="font-mono text-xs font-bold text-emerald-700 dark:text-[#2FC85D]">
                        {d.csPct}% CS
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs font-mono text-slate-600 dark:text-slate-300">
                      <span>{d.gaPerMatch} GA/Match</span>
                      <span>Def Rating {d.defRating}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-200 dark:bg-[#131d3d] overflow-hidden">
                      <div className="h-full bg-[#22B14C]" style={{ width: `${Math.max(8, d.csPct)}%` }} />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 13. 54-NATION FORM SPARKLINES */}
          {activeModule === 'formspark' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                    13. 54-Nation Rolling Form &amp; Momentum Index
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    5-Match rolling momentum trajectory derived directly from group standings W/D/L sequences.
                  </p>
                </div>
                <div className="flex gap-1.5">
                  {(['ALL', 'A', 'B', 'C', 'D'] as const).map((lg) => (
                    <button
                      key={lg}
                      type="button"
                      onClick={() => setProLeagueFilter(lg)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        proLeagueFilter === lg ? 'unl-active-tab text-white' : 'bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {lg === 'ALL' ? 'All 54' : `L-${lg}`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[520px] overflow-y-auto pr-1">
                {standingRowsFlat
                  .filter((r) => (proLeagueFilter === 'ALL' ? true : r.team.league === proLeagueFilter))
                  .sort((a, b) => b.points - a.points || b.goalDifference - a.goalDifference)
                  .map((r) => {
                    const momentum = Math.min(99, 50 + r.points * 3 + r.goalDifference * 2);
                    return (
                      <button
                        key={r.team.id}
                        type="button"
                        onClick={() => onSelectNation(r.team.id)}
                        className="text-left rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 p-3.5 space-y-2 hover:border-sky-400 cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="inline-flex items-center gap-2 font-bold text-slate-900 dark:text-white truncate">
                            <NationalFlag code={r.team.code} shape="diamond" size="xs" />
                            <span className="truncate">{r.team.name}</span>
                          </span>
                          <span className="font-mono font-bold text-blue-700 dark:text-sky-300 shrink-0">
                            {r.points} pts · Idx {momentum}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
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
                          <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                            {r.team.group}
                          </span>
                        </div>
                      </button>
                    );
                  })}
              </div>
            </div>
          )}

          {/* 14. EXPECTED GOALS (xG) PERFORMANCE GAP */}
          {activeModule === 'xgscatter' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                    14. Expected Goals (xG) Finishing Efficiency Gap (MODEL EST.)
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Compares Actual Goals Scored against Estimated Match xG to spot clinical finishers vs under-performing attacks.
                  </p>
                </div>
                <div className="flex gap-1.5">
                  {(['ALL', 'A', 'B', 'C', 'D'] as const).map((lg) => (
                    <button
                      key={lg}
                      type="button"
                      onClick={() => setProLeagueFilter(lg)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        proLeagueFilter === lg ? 'unl-active-tab text-white' : 'bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {lg === 'ALL' ? 'All' : `L-${lg}`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {xgGapData.slice(0, 12).map((item) => (
                  <button
                    key={item.team.id}
                    type="button"
                    onClick={() => onSelectNation(item.team.id)}
                    className="text-left rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 p-4 space-y-2 hover:border-sky-400 cursor-pointer"
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-2 font-bold text-slate-900 dark:text-white text-sm">
                        <NationalFlag code={item.team.code} shape="diamond" size="xs" />
                        <span>{item.team.name}</span>
                      </span>
                      <span
                        className={`font-mono text-xs font-bold ${
                          item.delta >= 0 ? 'text-emerald-700 dark:text-[#2FC85D]' : 'text-rose-600 dark:text-[#F04444]'
                        }`}
                      >
                        {item.delta >= 0 ? `+${item.delta}` : item.delta} GF–xG
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs font-mono text-slate-600 dark:text-slate-300">
                      <span>Actual GF: {item.gf}</span>
                      <span>Est xG: {item.xg}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 15. 6-ZONE DEFENSIVE VULNERABILITY GRID */}
          {activeModule === 'vulnheatmap' && (() => {
            const vTeam = TEAM_BY_ID.get(vulnTeamId) ?? teams[0];
            const seedBase = 100 - vTeam.tactical.defense;
            const zones = [
              { label: 'Set Pieces & Aerials', pct: Math.min(68, Math.max(24, 34 + Math.round(seedBase * 0.6))) },
              { label: 'High-Press Bypass', pct: Math.min(65, Math.max(22, 30 + Math.round((100 - vTeam.tactical.pressing) * 0.45))) },
              { label: 'Wide Counters', pct: Math.min(64, Math.max(25, 32 + Math.round(seedBase * 0.55))) },
              { label: 'Left Half-Space', pct: Math.min(66, Math.max(24, 36 + Math.round(seedBase * 0.5))) },
              { label: 'Zone 14 Cutbacks', pct: Math.min(62, Math.max(21, 29 + Math.round(seedBase * 0.52))) },
              { label: 'Right Half-Space', pct: Math.min(69, Math.max(26, 37 + Math.round(seedBase * 0.58))) },
            ];
            return (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                      15. 6-Zone Defensive Vulnerability Grid (SIMULATED TELEMETRY)
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Tactical pitch danger distribution modeled from defensive compactness and pressing intensity ratings.
                    </p>
                  </div>
                  <select
                    aria-label="Select nation for 6-zone vulnerability grid"
                    value={vulnTeamId}
                    onChange={(e) => setVulnTeamId(e.target.value)}
                    className="bg-white dark:bg-[#0a1024] border border-slate-200 dark:border-white/15 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
                  >
                    {teams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.group})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {zones.map((z) => (
                    <div
                      key={z.label}
                      className="rounded-xl border border-rose-500/25 bg-rose-50/50 dark:bg-[#1f1022]/80 p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-900 dark:text-white">{z.label}</span>
                        <span className="font-mono font-extrabold text-rose-600 dark:text-[#F04444]">{z.pct}% Risk</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-200 dark:bg-[#0a1024] overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-amber-400 to-rose-600" style={{ width: `${z.pct}%` }} />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-[#0a1024]/70 p-4">
                  <PitchZoneHeatmapPanel
                    team={vTeam}
                    teams={teams}
                    onChangeTeamId={setVulnTeamId}
                  />
                </div>
              </div>
            );
          })()}

          {/* 16. MATCH OFFICIALS & DISCIPLINE TELEMETRY */}
          {activeModule === 'officials' && (() => {
            const countries = Array.from(
              new Set(officialsTelemetry.map((r) => r.country))
            ).sort((a, b) => a.localeCompare(b));
            const q = officialSearch.trim().toLowerCase();
            const filteredRefs = officialsTelemetry.filter((r) => {
              const matchesCountry =
                officialCountryFilter === 'ALL' || r.country === officialCountryFilter;
              const matchesQuery =
                !q ||
                r.shortName.toLowerCase().includes(q) ||
                r.country.toLowerCase().includes(q) ||
                r.code.toLowerCase().includes(q);
              return matchesCountry && matchesQuery;
            });
            const defaultRefName =
              officialsTelemetry.find((r) => r.name.includes('Felix Zwayer'))?.name ??
              officialsTelemetry[0]?.name ??
              'Felix Zwayer (Germany)';

            return (
              <div className="space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                      16. UEFA Match Officials &amp; Discipline Telemetry ({officialsTelemetry.length} Referees)
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Complete UEFA Nations League 2026–27 appointed referee panel across {countries.length} member associations. Click any official to spotlight their VAR dossier.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={officialSearch}
                        onChange={(e) => setOfficialSearch(e.target.value)}
                        placeholder="Search referee or nation..."
                        aria-label="Search UEFA referee panel"
                        className="pl-8 pr-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/15 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 w-48 focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <select
                      value={officialCountryFilter}
                      onChange={(e) => setOfficialCountryFilter(e.target.value)}
                      aria-label="Filter referees by association country"
                      className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/15 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                    >
                      <option value="ALL">All Countries ({countries.length})</option>
                      {countries.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <UefaRefereeBroadcastPlate
                  refereeName={selectedOfficialName ?? defaultRefName}
                />

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[540px] overflow-y-auto pr-1">
                  {filteredRefs.map((ref) => {
                    const isSpotlit = (selectedOfficialName ?? defaultRefName) === ref.name;
                    return (
                      <button
                        key={ref.name}
                        type="button"
                        onClick={() => setSelectedOfficialName(ref.name)}
                        className={`text-left rounded-xl p-4 space-y-2 text-xs transition-all cursor-pointer border ${
                          isSpotlit
                            ? 'bg-sky-50 dark:bg-[#111c40] border-blue-500 dark:border-sky-400 shadow-md'
                            : 'bg-slate-50 dark:bg-[#0a1024] border-slate-200 dark:border-white/12 hover:border-blue-400'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <NationalFlag code={ref.code} shape="diamond" size="xs" />
                            <div className="min-w-0">
                              <div className="font-bold text-sm text-slate-900 dark:text-white truncate">
                                {ref.shortName}
                              </div>
                              <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                                {ref.country} ({ref.code})
                              </div>
                            </div>
                          </div>
                          <span
                            className={`px-1.5 py-0.5 rounded font-mono text-[9px] font-bold shrink-0 ${
                              ref.hasLiveMatches
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-[#2FC85D]'
                                : 'bg-slate-200/80 dark:bg-white/10 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {ref.hasLiveMatches ? `${ref.matches} MD` : 'POOL'}
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-2 font-mono text-center pt-1">
                          <div className="rounded bg-white dark:bg-[#111938] p-2 border border-slate-200 dark:border-white/10">
                            <div className="text-[10px] text-slate-500">Matches</div>
                            <div className="font-bold text-slate-900 dark:text-white">{ref.matches}</div>
                          </div>
                          <div className="rounded bg-white dark:bg-[#111938] p-2 border border-slate-200 dark:border-white/10">
                            <div className="text-[10px] text-slate-500">Cards/M</div>
                            <div className="font-bold text-amber-600 dark:text-[#F5B800]">{ref.cardsPerMatch}</div>
                          </div>
                          <div className="rounded bg-white dark:bg-[#111938] p-2 border border-slate-200 dark:border-white/10">
                            <div className="text-[10px] text-slate-500">Pens Rate</div>
                            <div className="font-bold text-blue-700 dark:text-sky-300">{ref.pensPerMatch}</div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* 17. MATCHDAY MVPS CAROUSEL */}
          {activeModule === 'mvps' && (() => {
            const mvpHonors = [
              { round: 'Matchday 1', player: 'Lamine Yamal', teamId: 'esp', highlight: 'Dynamic wide creation & decisive final-third actions' },
              { round: 'Matchday 2', player: 'Mateo Retegui', teamId: 'ita', highlight: 'Clinical penalty-box movement & aerial finishing' },
              { round: 'Matchday 3', player: 'Jamal Musiala', teamId: 'ger', highlight: 'Half-space dribbling & key passes in Zone 14' },
              { round: 'Matchday 4', player: 'Kylian Mbappé', teamId: 'fra', highlight: 'High-velocity transition bursts & shot volume leader' },
              { round: 'Matchday 5', player: 'Bruno Fernandes', teamId: 'por', highlight: 'Set-piece delivery & chance-creation metronome' },
              { round: 'Matchday 6', player: 'Jude Bellingham', teamId: 'eng', highlight: 'Late box arrivals & duel dominance across 90 minutes' },
            ];
            const activeMvp = mvpHonors[mvpRoundIdx % mvpHonors.length];
            const mvpTeam = TEAM_BY_ID.get(activeMvp.teamId) ?? teams[0];
            return (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                      17. Matchday MVPs Carousel (SIMULATED ROUND HONORS)
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Round-by-round UEFA Nations League Player of the Match showcase across Matchdays 1–6.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {mvpHonors.map((m, i) => (
                      <button
                        key={m.round}
                        type="button"
                        onClick={() => setMvpRoundIdx(i)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold cursor-pointer ${
                          i === mvpRoundIdx ? 'unl-active-tab text-white' : 'bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        MD{i + 1}
                      </button>
                    ))}
                  </div>
                </div>

                <UefaPlayerOfTheMatchCard
                  playerName={activeMvp.player}
                  team={mvpTeam}
                  goalsCount={(mvpRoundIdx % 2) + 1}
                  assistsCount={1}
                  matchRating={(8.7 + (mvpRoundIdx % 4) * 0.2).toFixed(1)}
                  keyPasses={3 + (mvpRoundIdx % 4)}
                  shotsOnTarget={2 + (mvpRoundIdx % 3)}
                  distanceKm={(10.9 + (mvpRoundIdx % 5) * 0.3).toFixed(1)}
                  passAccPct={88 + (mvpRoundIdx % 6)}
                  highlightNote={activeMvp.highlight}
                  onSelectNation={onSelectNation}
                />
              </div>
            );
          })()}

          {/* 18. FIFA WORLD RANKING VS UNL STANDINGS SURPRISES */}
          {activeModule === 'fifasurprises' && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                  18. FIFA World Ranking vs UNL Standings Surprises
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Differential gauge comparing pre-tournament FIFA seeding against live Nations League points momentum.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {fifaSurpriseDeltas.map(({ row, liveSeed, delta }) => (
                  <button
                    key={row.team.id}
                    type="button"
                    onClick={() => onSelectNation(row.team.id)}
                    className="text-left rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 p-4 space-y-2 hover:border-sky-400 cursor-pointer"
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-2 font-bold text-slate-900 dark:text-white text-sm">
                        <NationalFlag code={row.team.code} shape="diamond" size="xs" />
                        <span>{row.team.name}</span>
                      </span>
                      <span
                        className={`font-mono text-xs font-extrabold ${
                          delta >= 0 ? 'text-emerald-700 dark:text-[#2FC85D]' : 'text-rose-600 dark:text-[#F04444]'
                        }`}
                      >
                        {delta >= 0 ? `+${delta} pos` : `${delta} pos`}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs font-mono text-slate-600 dark:text-slate-300">
                      <span>FIFA #{row.team.fifaRank}</span>
                      <span>UNL Live #{liveSeed} ({row.points} pts)</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 19. HOME FORTRESS VS AWAY SPECIALIST TRACKER */}
          {activeModule === 'homeaway' && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                  19. Home Fortress vs Away-Day Specialist Tracker
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Split Home vs Away Points-Per-Game (PPG) and Goal Differential computed across finished fixtures.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {homeAwaySplits.map((item) => (
                  <button
                    key={item.team.id}
                    type="button"
                    onClick={() => onSelectNation(item.team.id)}
                    className="text-left rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 p-4 space-y-2.5 hover:border-sky-400 cursor-pointer"
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-2 font-bold text-slate-900 dark:text-white text-sm">
                        <NationalFlag code={item.team.code} shape="diamond" size="xs" />
                        <span>{item.team.name}</span>
                      </span>
                      <span className="font-mono text-[10px] text-slate-500">{item.team.group}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 font-mono text-xs">
                      <div className="rounded bg-white dark:bg-[#111938] p-2 border border-slate-200 dark:border-white/10">
                        <div className="text-[10px] text-slate-500">Home PPG</div>
                        <div className="font-bold text-blue-700 dark:text-sky-300">
                          {item.homePpg} (GD {item.homeGd >= 0 ? `+${item.homeGd}` : item.homeGd})
                        </div>
                      </div>
                      <div className="rounded bg-white dark:bg-[#111938] p-2 border border-slate-200 dark:border-white/10">
                        <div className="text-[10px] text-slate-500">Away PPG</div>
                        <div className="font-bold text-emerald-700 dark:text-[#2FC85D]">
                          {item.awayPpg} (GD {item.awayGd >= 0 ? `+${item.awayGd}` : item.awayGd})
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 20. GOAL-CHAIN NARRATIVE & FIFA WINDOW AVAILABILITY */}
          {activeModule === 'goalchain' && (() => {
            const chains = [
              {
                title: 'Spain Clinical Counter-Press Chain (SIMULATED REPLAY)',
                teamId: 'esp',
                nodes: ['Unai Simón (GK)', 'Rodri (Pivot)', 'Pedri (Zone 14)', 'Lamine Yamal (Finish)'],
                windowNote: 'Full 23-man FIFA window release · 1 player on 1-yellow warning',
              },
              {
                title: 'France Rapid Vertical Transition Chain (SIMULATED REPLAY)',
                teamId: 'fra',
                nodes: ['Mike Maignan', 'Aurélien Tchouaméni', 'Antoine Griezmann', 'Kylian Mbappé'],
                windowNote: '22/23 club releases cleared · High-minute load managed',
              },
              {
                title: 'Portugal Half-Space Overload Chain (SIMULATED REPLAY)',
                teamId: 'por',
                nodes: ['Diogo Costa', 'Vitinha', 'Bruno Fernandes', 'Cristiano Ronaldo'],
                windowNote: 'Full squad availability for March 2027 Quarter-final window',
              },
            ];
            const activeChain = chains[chainIdx % chains.length];
            const cTeam = TEAM_BY_ID.get(activeChain.teamId) ?? teams[0];
            return (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                      20. Goal-Chain Narrative &amp; FIFA Window Availability (SIMULATED)
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Interactive buildup-to-finish passing sequence combined with FIFA international window squad availability notes.
                    </p>
                  </div>
                  <div className="flex gap-1.5">
                    {chains.map((c, idx) => (
                      <button
                        key={c.teamId}
                        type="button"
                        onClick={() => setChainIdx(idx)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold cursor-pointer ${
                          idx === chainIdx ? 'unl-active-tab text-white' : 'bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {c.teamId.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 font-bold text-slate-900 dark:text-white text-sm">
                      <NationalFlag code={cTeam.code} shape="diamond" size="sm" />
                      <span>{activeChain.title}</span>
                    </span>
                    <span className="font-mono text-[11px] text-amber-700 dark:text-[#F5B800]">
                      {activeChain.windowNote}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    {activeChain.nodes.map((node, i) => (
                      <motion.div
                        key={`${activeChain.teamId}-${node}`}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.22, delay: i * 0.08 }}
                        className="rounded-xl bg-white dark:bg-[#111938] border border-slate-200 dark:border-white/12 p-3 text-center space-y-1"
                      >
                        <div className="text-[10px] font-mono text-blue-700 dark:text-sky-300 font-bold">
                          STEP 0{i + 1}
                        </div>
                        <div className="text-xs font-bold text-slate-900 dark:text-white">{node}</div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* 21. SET-PIECE INTELLIGENCE (D3 — ALL 54 NATIONS) */}
          {activeModule === 'setpiece' && (
            <SetPieceIntelligenceD3
              teams={teams}
              fixtures={fixtures}
              standings={standings}
              onSelectNation={onSelectNation}
            />
          )}

          {/* 22. LEAGUE DYNAMICS DASHBOARD (D3 — MD1-MD6 EVOLUTION) */}
          {activeModule === 'leaguedynamics' && (
            <LeagueDynamicsD3
              teams={teams}
              fixtures={fixtures}
              onSelectNation={onSelectNation}
            />
          )}

          {/* 23. GIANT-KILLER UPSET PREDICTOR */}
          {activeModule === 'underdoglab' && (
            <GiantKillerLab teams={teams} onSelectNation={onSelectNation} />
          )}

          {/* 24. GOLDEN BOOT & SCORER TRAJECTORY LAB */}
          {activeModule === 'goldenboot' && (
            <GoldenBootRaceLab players={players} onSelectNation={onSelectNation} />
          )}

          {/* 25. STADIUM ATMOSPHERE & FORTRESS ANALYZER */}
          {activeModule === 'fortress' && (
            <StadiumFortressLab teams={teams} onSelectNation={onSelectNation} />
          )}

          {/* 26. TACTICAL STYLE CLASH RADAR */}
          {activeModule === 'styleclash' && (
            <TacticalClashRadar teams={teams} onSelectNation={onSelectNation} />
          )}

          {/* 27. BLIND STAT DETECTIVE GAME */}
          {activeModule === 'statdetective' && (
            <BlindStatDetective
              teams={teams}
              fixtures={fixtures}
              standings={standings}
              players={players}
              onSelectNation={onSelectNation}
            />
          )}
        </div>
        <MosaicRibbonBar heightClass="h-1.5" />
      </motion.section>
      </AnimatePresence>

      {/* Advanced Analytical Suite · All 16 Specialized Pro Lab Modules */}
      <ProLab16Suite
        teams={teams}
        players={players}
        fixtures={fixtures}
        standings={standings}
        onSelectNation={onSelectNation}
      />
    </div>
  );
};
