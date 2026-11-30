import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import gsap from 'gsap';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { motion } from 'motion/react';
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  CornerDownRight,
  Crosshair,
  Flame,
  FlipHorizontal2,
  Gauge,
  GitCompare,
  Pause,
  Play,
  RotateCcw,
  Search,
  Shield,
  Target,
  TrendingUp,
} from 'lucide-react';

gsap.registerPlugin(MotionPathPlugin);
import {
  FixtureMatch,
  GroupId,
  GroupStandingRow,
  LeagueId,
  NationalTeam,
} from '../../types/competition';
import { getNationalTeamColors } from '../../data/nationalTeamColors';
import { getStartingLineup } from '../../data/startingLineups';
import { calculateAllLeagueStandings } from '../../engine/standingsEngine';
import { NationalFlag } from '../shared/NationalFlag';

function hashStr(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

type SetPieceSortKey = 'freeKickThreat' | 'cornerConversionPct' | 'aerialSuccessPct' | 'xgPerCorner' | 'setPieceGoalsEst';
type RoutineFilter = 'all' | 'inswinger' | 'nearPost' | 'short' | 'directFk';
type PlaybookScenarioId =
  | 'corner_inswinger'
  | 'corner_near_post'
  | 'corner_short_z14'
  | 'fk_direct_bender'
  | 'fk_wide_diagonal'
  | 'fk_layoff_rocket';

interface PlaybookRunnerSpec {
  id: string;
  shirt: string;
  role: 'Primary Target' | 'Screen / Blocker' | 'Decoy Run' | 'Rest Defense' | 'Taker / Layoff';
  color: string;
  dashed?: boolean;
  waypoints: Array<[number, number]>;
  description: string;
}

interface PlaybookScenarioDef {
  id: PlaybookScenarioId;
  category: 'Corner' | 'Free-Kick';
  shortLabel: string;
  title: string;
  summary: string;
  ballLegs: Array<{
    waypoints: Array<[number, number]>;
    color: string;
    label?: string;
  }>;
  runners: PlaybookRunnerSpec[];
  defenders: Array<[number, number]>;
  hasWall?: boolean;
  wallCoords?: Array<[number, number]>;
  targetZone: [number, number];
  baseSuccessPct: number;
  baseShotPct: number;
  baseXg: number;
}

const SET_PIECE_PLAYBOOK_SCENARIOS: PlaybookScenarioDef[] = [
  {
    id: 'corner_inswinger',
    category: 'Corner',
    shortLabel: 'Corner · Inswinger',
    title: 'Corner · Six-Yard Inswinger Overload',
    summary: 'Whipped inswinger into the six-yard corridor while two central blockers screen the zonal marker for the late penalty-spot runner.',
    ballLegs: [
      {
        waypoints: [
          [22, 20],
          [110, 56],
          [184, 72],
          [224, 58],
        ],
        color: '#22B14C',
        label: 'Inswinging Whip',
      },
    ],
    runners: [
      {
        id: 'r1',
        shirt: '9',
        role: 'Primary Target',
        color: '#F5B800',
        waypoints: [
          [258, 108],
          [244, 86],
          [224, 58],
        ],
        description: 'Curving late burst off the back shoulder into six-yard header zone.',
      },
      {
        id: 'r2',
        shirt: '4',
        role: 'Screen / Blocker',
        color: '#38BDF8',
        waypoints: [
          [208, 86],
          [202, 66],
          [194, 54],
        ],
        description: 'Pins zonal center-back and shields keeper step-out lane.',
      },
      {
        id: 'r3',
        shirt: '11',
        role: 'Decoy Run',
        color: '#A78BFA',
        dashed: true,
        waypoints: [
          [174, 80],
          [168, 52],
          [176, 36],
        ],
        description: 'Near-post sprint drags front-zone marker out of central corridor.',
      },
      {
        id: 'r4',
        shirt: '6',
        role: 'Rest Defense',
        color: '#94A3B8',
        dashed: true,
        waypoints: [
          [214, 154],
          [218, 134],
        ],
        description: 'Edge-of-box second-ball sweep & transition counter shield.',
      },
    ],
    defenders: [
      [182, 48],
      [206, 48],
      [234, 52],
      [246, 74],
      [196, 72],
    ],
    targetZone: [224, 58],
    baseSuccessPct: 24,
    baseShotPct: 46,
    baseXg: 0.088,
  },
  {
    id: 'corner_near_post',
    category: 'Corner',
    shortLabel: 'Corner · Near-Post',
    title: 'Corner · Near-Post Flick & Back-Post Tap',
    summary: 'Flat driven delivery to the near-post corner of the six-yard box for a flick-on across goal into the blindside far-post runner.',
    ballLegs: [
      {
        waypoints: [
          [22, 20],
          [94, 42],
          [174, 44],
        ],
        color: '#F5B800',
        label: 'Flat Near-Post',
      },
      {
        waypoints: [
          [174, 44],
          [218, 40],
          [258, 42],
        ],
        color: '#22B14C',
        label: 'Flick Across',
      },
    ],
    runners: [
      {
        id: 'r1',
        shirt: '5',
        role: 'Primary Target',
        color: '#F5B800',
        waypoints: [
          [148, 86],
          [160, 62],
          [174, 44],
        ],
        description: 'Explodes toward front corner of six-yard box for glance header.',
      },
      {
        id: 'r2',
        shirt: '9',
        role: 'Primary Target',
        color: '#22B14C',
        waypoints: [
          [272, 92],
          [268, 66],
          [258, 42],
        ],
        description: 'Blindside far-post tap-in arrival behind goalkeeper line of sight.',
      },
      {
        id: 'r3',
        shirt: '10',
        role: 'Decoy Run',
        color: '#38BDF8',
        dashed: true,
        waypoints: [
          [222, 94],
          [212, 68],
          [202, 54],
        ],
        description: 'Central check-in disrupts goalkeeper catch trajectory.',
      },
    ],
    defenders: [
      [182, 42],
      [212, 46],
      [242, 48],
      [264, 62],
    ],
    targetZone: [258, 42],
    baseSuccessPct: 21,
    baseShotPct: 41,
    baseXg: 0.081,
  },
  {
    id: 'corner_short_z14',
    category: 'Corner',
    shortLabel: 'Corner · Short Z14',
    title: 'Corner · Short Triangle & Zone-14 Cutback',
    summary: 'Quick two-pass short routine shifts the defensive block laterally before feeding a late Zone-14 midfielder for an uncontested strike.',
    ballLegs: [
      {
        waypoints: [
          [22, 20],
          [48, 44],
          [68, 64],
        ],
        color: '#38BDF8',
        label: 'Short Release',
      },
      {
        waypoints: [
          [68, 64],
          [106, 96],
          [156, 122],
        ],
        color: '#F5B800',
        label: 'Zone-14 Set',
      },
      {
        waypoints: [
          [156, 122],
          [188, 72],
          [214, 24],
        ],
        color: '#22B14C',
        label: 'Curled Shot',
      },
    ],
    runners: [
      {
        id: 'r1',
        shirt: '8',
        role: 'Taker / Layoff',
        color: '#38BDF8',
        waypoints: [
          [88, 76],
          [76, 70],
          [68, 64],
        ],
        description: 'Drops short off corner arc to draw two defenders wide.',
      },
      {
        id: 'r2',
        shirt: '10',
        role: 'Primary Target',
        color: '#F5B800',
        waypoints: [
          [216, 158],
          [184, 138],
          [156, 122],
        ],
        description: 'Arrives late into Zone 14 pocket for first-time diagonal shot.',
      },
      {
        id: 'r3',
        shirt: '9',
        role: 'Screen / Blocker',
        color: '#A78BFA',
        dashed: true,
        waypoints: [
          [206, 72],
          [214, 48],
        ],
        description: 'Screens keeper sightline across penalty spot.',
      },
    ],
    defenders: [
      [112, 56],
      [164, 62],
      [196, 56],
      [230, 56],
    ],
    targetZone: [156, 122],
    baseSuccessPct: 26,
    baseShotPct: 52,
    baseXg: 0.074,
  },
  {
    id: 'fk_direct_bender',
    category: 'Free-Kick',
    shortLabel: 'FK · Direct Bender',
    title: 'Free-Kick · Curled Direct Wall-Bender',
    summary: 'Dummy runner sprints over the ball to freeze the goalkeeper while the primary taker whips a topspin curl around the four-man wall.',
    ballLegs: [
      {
        waypoints: [
          [268, 168],
          [272, 114],
          [258, 56],
          [238, 18],
        ],
        color: '#F04444',
        label: 'Whipped Strike',
      },
    ],
    runners: [
      {
        id: 'r1',
        shirt: '10',
        role: 'Taker / Layoff',
        color: '#F04444',
        waypoints: [
          [284, 188],
          [276, 178],
          [268, 168],
        ],
        description: 'Angled approach generates late dip over outside edge of wall.',
      },
      {
        id: 'r2',
        shirt: '7',
        role: 'Decoy Run',
        color: '#38BDF8',
        dashed: true,
        waypoints: [
          [254, 182],
          [246, 146],
          [236, 116],
        ],
        description: 'Dummy over-the-ball sprint forces wall jump & delays keeper step.',
      },
      {
        id: 'r3',
        shirt: '9',
        role: 'Primary Target',
        color: '#F5B800',
        waypoints: [
          [194, 108],
          [202, 74],
          [212, 46],
        ],
        description: 'Follows rebound trajectory on offside shoulder.',
      },
    ],
    defenders: [
      [196, 98],
      [272, 96],
    ],
    hasWall: true,
    wallCoords: [
      [232, 112],
      [240, 110],
      [248, 108],
      [256, 106],
    ],
    targetZone: [238, 18],
    baseSuccessPct: 14,
    baseShotPct: 48,
    baseXg: 0.095,
  },
  {
    id: 'fk_wide_diagonal',
    category: 'Free-Kick',
    shortLabel: 'FK · Wide Diagonal',
    title: 'Free-Kick · Wide Half-Space Diagonal Switch',
    summary: 'Lofted inswinger from the right half-space targets a far-post aerial overload while central blockers hold the defensive line.',
    ballLegs: [
      {
        waypoints: [
          [372, 118],
          [296, 86],
          [236, 62],
          [186, 48],
        ],
        color: '#38BDF8',
        label: 'Lofted Switch',
      },
    ],
    runners: [
      {
        id: 'r1',
        shirt: '4',
        role: 'Primary Target',
        color: '#F5B800',
        waypoints: [
          [204, 112],
          [194, 78],
          [186, 48],
        ],
        description: 'High-leap diagonal attack on far post against mismatched full-back.',
      },
      {
        id: 'r2',
        shirt: '9',
        role: 'Screen / Blocker',
        color: '#22B14C',
        waypoints: [
          [238, 108],
          [230, 82],
          [224, 58],
        ],
        description: 'Central block holds high line and attacks second-ball knockdowns.',
      },
      {
        id: 'r3',
        shirt: '11',
        role: 'Decoy Run',
        color: '#A78BFA',
        dashed: true,
        waypoints: [
          [156, 112],
          [166, 82],
          [178, 66],
        ],
        description: 'Underlapping run pulls back-post wing-back out of position.',
      },
    ],
    defenders: [
      [182, 92],
      [208, 90],
      [234, 90],
      [260, 92],
    ],
    hasWall: true,
    wallCoords: [
      [320, 108],
      [325, 116],
    ],
    targetZone: [186, 48],
    baseSuccessPct: 22,
    baseShotPct: 44,
    baseXg: 0.091,
  },
  {
    id: 'fk_layoff_rocket',
    category: 'Free-Kick',
    shortLabel: 'FK · Layoff Rocket',
    title: 'Free-Kick · Two-Touch Wall-Splitter Layoff',
    summary: 'Short horizontal nudge shifts the shooting angle past the wall while a teammate peels off the wall edge to blind the goalkeeper.',
    ballLegs: [
      {
        waypoints: [
          [186, 152],
          [206, 148],
          [226, 144],
        ],
        color: '#38BDF8',
        label: 'Angle Layoff',
      },
      {
        waypoints: [
          [226, 144],
          [218, 84],
          [208, 18],
        ],
        color: '#F5B800',
        label: 'Driven Shot',
      },
    ],
    runners: [
      {
        id: 'r1',
        shirt: '8',
        role: 'Taker / Layoff',
        color: '#38BDF8',
        waypoints: [
          [176, 166],
          [182, 158],
          [186, 152],
        ],
        description: 'Soft cushion layoff changes strike angle by 18 degrees.',
      },
      {
        id: 'r2',
        shirt: '10',
        role: 'Primary Target',
        color: '#F5B800',
        waypoints: [
          [238, 170],
          [232, 156],
          [226, 144],
        ],
        description: 'Strikes cleanly across moving ball through newly opened gap.',
      },
      {
        id: 'r3',
        shirt: '7',
        role: 'Screen / Blocker',
        color: '#F04444',
        dashed: true,
        waypoints: [
          [204, 114],
          [194, 88],
          [184, 62],
        ],
        description: 'Peels off left edge of wall to split defenders and block keeper view.',
      },
    ],
    defenders: [
      [182, 92],
      [252, 92],
    ],
    hasWall: true,
    wallCoords: [
      [194, 112],
      [202, 111],
      [210, 110],
      [218, 109],
    ],
    targetZone: [208, 18],
    baseSuccessPct: 19,
    baseShotPct: 49,
    baseXg: 0.089,
  },
];

function computeNationScenarioTelemetry(
  metric: SetPieceNationMetric,
  scenario: PlaybookScenarioDef
) {
  const { team } = metric;
  const h = hashStr(`playbook:${team.id}:${scenario.id}`);
  const styleBonus =
    scenario.category === 'Corner'
      ? (metric.cornerConversionPct - 6) * 1.45 + (metric.aerialSuccessPct - 56) * 0.35
      : (metric.freeKickThreat - 68) * 0.28 + (team.tactical.attack - 72) * 0.14;
  const tacticalFit =
    scenario.id === 'corner_short_z14'
      ? (team.tactical.possession - 65) * 0.25 + (team.tactical.midfield - 70) * 0.15
      : scenario.id === 'fk_direct_bender'
        ? (team.tactical.setPieces - 68) * 0.22
        : (team.tactical.setPieces - 65) * 0.2;

  const successPct = Math.max(
    8,
    Math.min(44, Math.round(scenario.baseSuccessPct + styleBonus * 0.6 + tacticalFit * 0.5 + ((h % 5) - 2)))
  );
  const shotCreationPct = Math.max(
    24,
    Math.min(72, Math.round(scenario.baseShotPct + styleBonus * 0.8 + tacticalFit * 0.4))
  );
  const xgPerPlay = Number(
    Math.max(
      0.035,
      Math.min(0.165, scenario.baseXg + (successPct - scenario.baseSuccessPct) * 0.0028)
    ).toFixed(3)
  );
  const alignmentScore = Math.max(
    45,
    Math.min(98, Math.round(62 + tacticalFit * 1.4 + (team.tactical.setPieces - 65) * 0.65))
  );
  const fitVerdict =
    alignmentScore >= 82
      ? 'Signature High-Yield Routine'
      : alignmentScore >= 68
        ? 'Effective Tactical Match'
        : 'Situational / Counter-Mix Option';

  return { successPct, shotCreationPct, xgPerPlay, alignmentScore, fitVerdict };
}

interface SetPieceNationMetric {
  team: NationalTeam;
  cornerConversionPct: number;
  freeKickThreat: number;
  setPieceGoalsEst: number;
  cornersWon: number;
  aerialSuccessPct: number;
  xgPerCorner: number;
  defensiveSpConcededPct: number;
  inswingerShare: number;
  shortRoutineShare: number;
  nearPostShare: number;
  primaryPattern: string;
  routineKey: Exclude<RoutineFilter, 'all'>;
}

function computeAll54SetPieceMetrics(
  teams: NationalTeam[],
  standings: Record<GroupId, GroupStandingRow[]>
): SetPieceNationMetric[] {
  const rowMap = new Map(
    Object.values(standings)
      .flat()
      .map((r) => [r.team.id, r])
  );

  const patterns: Array<{ label: string; key: Exclude<RoutineFilter, 'all'> }> = [
    { label: 'Inswinger Six-Yard Overload', key: 'inswinger' },
    { label: 'Near-Post Flick & Far-Post Tap', key: 'nearPost' },
    { label: 'Short Corner Zone-14 Cutback', key: 'short' },
    { label: 'Direct Curled Free-Kick Threat', key: 'directFk' },
  ];

  return teams.map((team) => {
    const h = hashStr(`sp:${team.id}`);
    const row = rowMap.get(team.id);
    const gf = row?.goalsFor ?? 6;
    const cornersWon = 22 + Math.round((team.tactical.attack - 50) * 0.45) + (h % 14);
    const cornerConversionPct = Number(
      Math.max(
        2.4,
        Math.min(11.8, 3.8 + (team.tactical.setPieces - 55) * 0.14 + (h % 19) * 0.1)
      ).toFixed(1)
    );
    const freeKickThreat = Math.max(
      42,
      Math.min(
        96,
        Math.round(team.tactical.setPieces * 0.72 + team.tactical.attack * 0.25 + (h % 9) - 4)
      )
    );
    const setPieceGoalsEst = Math.max(
      1,
      Math.round(gf * (0.24 + (team.tactical.setPieces - 60) * 0.003))
    );
    const aerialSuccessPct = Math.max(
      44,
      Math.min(72, Math.round(48 + (team.tactical.defense - 55) * 0.35 + (h % 7)))
    );
    const xgPerCorner = Number(
      Math.max(
        0.022,
        Math.min(0.068, 0.026 + (cornerConversionPct - 2.5) * 0.0034 + ((h >>> 2) % 7) * 0.001)
      ).toFixed(3)
    );
    const defensiveSpConcededPct = Number(
      Math.max(
        14,
        Math.min(39, 34 - (team.tactical.defense - 52) * 0.28 + ((h >>> 5) % 6))
      ).toFixed(1)
    );
    const inswingerShare = 34 + (h % 26);
    const shortRoutineShare = 14 + ((h >>> 4) % 22);
    const nearPostShare = Math.max(12, 100 - inswingerShare - shortRoutineShare);
    const chosenPattern = patterns[h % patterns.length];

    return {
      team,
      cornerConversionPct,
      freeKickThreat,
      setPieceGoalsEst,
      cornersWon,
      aerialSuccessPct,
      xgPerCorner,
      defensiveSpConcededPct,
      inswingerShare,
      shortRoutineShare,
      nearPostShare,
      primaryPattern: chosenPattern.label,
      routineKey: chosenPattern.key,
    };
  });
}

const LEAGUE_NODE_COLORS: Record<LeagueId, string> = {
  A: '#E52B2B',
  B: '#2B8CE5',
  C: '#22B14C',
  D: '#F5B800',
};

/**
 * 1. SET-PIECE INTELLIGENCE TAB (Refactored D3-Driven Analytics for All 54 Nations)
 */
export const SetPieceIntelligenceD3: React.FC<{
  teams: NationalTeam[];
  fixtures: FixtureMatch[];
  standings: Record<GroupId, GroupStandingRow[]>;
  onSelectNation: (teamId: string) => void;
}> = ({ teams, standings, onSelectNation }) => {
  const [leagueFilter, setLeagueFilter] = useState<'ALL' | LeagueId>('ALL');
  const [focusTeamId, setFocusTeamId] = useState<string>('esp');
  const [compareTeamId, setCompareTeamId] = useState<string>('none');
  const [hoveredTeamId, setHoveredTeamId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortKey, setSortKey] = useState<SetPieceSortKey>('freeKickThreat');
  const [routineFilter, setRoutineFilter] = useState<RoutineFilter>('all');
  const [activeScenarioId, setActiveScenarioId] = useState<PlaybookScenarioId>('corner_inswinger');
  const [scenarioCategoryFilter, setScenarioCategoryFilter] = useState<'ALL' | 'Corner' | 'Free-Kick'>('ALL');
  const [sideMirror, setSideMirror] = useState<'left' | 'right'>('left');
  const [playbookReplaySeed, setPlaybookReplaySeed] = useState<number>(0);
  const [playbookSpeed, setPlaybookSpeed] = useState<1 | 0.5>(1);
  const [isPlaybookPlaying, setIsPlaybookPlaying] = useState<boolean>(true);
  const [playbookProgress, setPlaybookProgress] = useState<number>(0);
  const [hoveredRunnerId, setHoveredRunnerId] = useState<string | null>(null);
  const playbookSvgRef = useRef<SVGSVGElement | null>(null);
  const playbookTlRef = useRef<gsap.core.Timeline | null>(null);

  const all54Metrics = useMemo(
    () => computeAll54SetPieceMetrics(teams, standings),
    [teams, standings]
  );

  const visibleMetrics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return all54Metrics
      .filter((m) => (leagueFilter === 'ALL' ? true : m.team.league === leagueFilter))
      .filter((m) => {
        if (!q) return true;
        return (
          m.team.name.toLowerCase().includes(q) ||
          m.team.code.toLowerCase().includes(q) ||
          m.primaryPattern.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b[sortKey] - a[sortKey] || b.freeKickThreat - a.freeKickThreat);
  }, [all54Metrics, leagueFilter, searchQuery, sortKey]);

  const focusMetric =
    all54Metrics.find((m) => m.team.id === focusTeamId) ?? all54Metrics[0];
  const compareMetric =
    compareTeamId !== 'none' && compareTeamId !== focusMetric.team.id
      ? all54Metrics.find((m) => m.team.id === compareTeamId) ?? null
      : null;
  const hoveredMetric = hoveredTeamId
    ? all54Metrics.find((m) => m.team.id === hoveredTeamId) ?? null
    : null;
  const focusColors = getNationalTeamColors(focusMetric.team.id);

  // Set-Piece Focused KPI Leaders (All 54)
  const spKpis = useMemo(() => {
    const topConv = [...all54Metrics].sort(
      (a, b) => b.cornerConversionPct - a.cornerConversionPct
    )[0];
    const topFk = [...all54Metrics].sort(
      (a, b) => b.freeKickThreat - a.freeKickThreat
    )[0];
    const topAerial = [...all54Metrics].sort(
      (a, b) => b.aerialSuccessPct - a.aerialSuccessPct
    )[0];
    const bestDefense = [...all54Metrics].sort(
      (a, b) => a.defensiveSpConcededPct - b.defensiveSpConcededPct
    )[0];
    return { topConv, topFk, topAerial, bestDefense };
  }, [all54Metrics]);

  // D3 Quadrant Scatter Matrix Scales & Cohort Averages (600x330)
  const scatterPlot = useMemo(() => {
    const w = 600;
    const h = 330;
    const pad = { top: 24, right: 26, bottom: 42, left: 50 };
    const xScale = d3.scaleLinear().domain([2, 12.5]).range([pad.left, w - pad.right]);
    const yScale = d3.scaleLinear().domain([38, 100]).range([h - pad.bottom, pad.top]);
    const rScale = d3.scaleSqrt().domain([1, 8]).range([4.2, 9.6]);

    const pool = visibleMetrics.length > 0 ? visibleMetrics : all54Metrics;
    const avgConv = Number((d3.mean(pool, (d) => d.cornerConversionPct) ?? 6.2).toFixed(1));
    const avgFk = Math.round(d3.mean(pool, (d) => d.freeKickThreat) ?? 70);

    // Subtle D3 trend guide curve across efficiency diagonal
    const trendPoints: Array<[number, number]> = [
      [2.8, 46],
      [6.4, 68],
      [9.5, 84],
      [11.8, 95],
    ];
    const trendPath =
      d3
        .line<[number, number]>()
        .x((d) => xScale(d[0]))
        .y((d) => yScale(d[1]))
        .curve(d3.curveCatmullRom)(trendPoints) ?? '';

    return { w, h, pad, xScale, yScale, rScale, avgConv, avgFk, trendPath };
  }, [visibleMetrics, all54Metrics]);

  // D3 Half-Pitch Penalty Arc & Delivery Paths (440x265)
  const pitchDiagram = useMemo(() => {
    const penaltyArcPath =
      d3
        .arc<unknown>()
        .innerRadius(34)
        .outerRadius(34)
        .startAngle(Math.PI * 0.68)
        .endAngle(Math.PI * 1.32)({}) ?? '';

    const cornerArcPath =
      d3
        .arc<unknown>()
        .innerRadius(14)
        .outerRadius(14)
        .startAngle(Math.PI * 0.5)
        .endAngle(Math.PI)({}) ?? '';

    const lineGen = d3
      .line<[number, number]>()
      .x((d) => d[0])
      .y((d) => d[1])
      .curve(d3.curveBasis);

    const routines: Array<{
      id: Exclude<RoutineFilter, 'all'>;
      label: string;
      metricText: string;
      pct: number;
      color: string;
      d: string;
      target: [number, number];
      origin: [number, number];
      note: string;
    }> = [
      {
        id: 'inswinger',
        label: 'Inswinger',
        metricText: `${focusMetric.inswingerShare}% share`,
        pct: focusMetric.inswingerShare,
        color: '#22B14C',
        origin: [22, 20],
        target: [222, 92],
        d:
          lineGen([
            [22, 20],
            [115, 58],
            [185, 84],
            [222, 92],
          ]) ?? '',
        note: 'Whipped inward curve targeting six-yard corridor for central aerial runners.',
      },
      {
        id: 'nearPost',
        label: 'Near-Post',
        metricText: `${focusMetric.nearPostShare}% share`,
        pct: focusMetric.nearPostShare,
        color: '#F5B800',
        origin: [22, 20],
        target: [176, 60],
        d:
          lineGen([
            [22, 20],
            [86, 54],
            [140, 62],
            [176, 60],
          ]) ?? '',
        note: 'Early front-post glance to disrupt zonal markers and create back-post tap-ins.',
      },
      {
        id: 'short',
        label: 'Short Z14',
        metricText: `${focusMetric.shortRoutineShare}% share`,
        pct: focusMetric.shortRoutineShare,
        color: '#38BDF8',
        origin: [22, 20],
        target: [148, 148],
        d:
          lineGen([
            [22, 20],
            [50, 74],
            [88, 128],
            [148, 148],
          ]) ?? '',
        note: 'Two-player corner triangle creating angled cutback lanes into Zone 14.',
      },
      {
        id: 'directFk',
        label: 'Direct FK',
        metricText: `${focusMetric.freeKickThreat}/100 threat`,
        pct: focusMetric.freeKickThreat,
        color: '#F04444',
        origin: [272, 214],
        target: [204, 24],
        d:
          lineGen([
            [272, 214],
            [262, 140],
            [236, 70],
            [204, 24],
          ]) ?? '',
        note: 'Curled strike bending around the 4-man defensive wall toward upper-right netting.',
      },
    ];

    return { penaltyArcPath, cornerArcPath, routines };
  }, [focusMetric]);

  const filteredPlaybookScenarios = useMemo(() => {
    if (scenarioCategoryFilter === 'ALL') return SET_PIECE_PLAYBOOK_SCENARIOS;
    return SET_PIECE_PLAYBOOK_SCENARIOS.filter((s) => s.category === scenarioCategoryFilter);
  }, [scenarioCategoryFilter]);

  const activeScenario =
    filteredPlaybookScenarios.find((s) => s.id === activeScenarioId) ??
    filteredPlaybookScenarios[0] ??
    SET_PIECE_PLAYBOOK_SCENARIOS[0];

  const activeScenarioTelemetry = useMemo(
    () => computeNationScenarioTelemetry(focusMetric, activeScenario),
    [focusMetric, activeScenario]
  );

  // D3 Curve Geometry, Nation-Specific Tactical Offsets, xT Contours & Squad Player Mapping
  const playbookGeometry = useMemo(() => {
    const mirrorX = (x: number) => (sideMirror === 'right' ? 440 - x : x);
    const nationHash = hashStr(`geo:${focusMetric.team.id}:${activeScenario.id}`);
    const dxBias = ((nationHash % 7) - 3) * 2.2;
    const dyBias = (((nationHash >>> 3) % 7) - 3) * 1.6;
    const transformPt = (pt: [number, number], applyBias = true): [number, number] => [
      Math.max(22, Math.min(418, mirrorX(pt[0]) + (applyBias ? dxBias : 0))),
      Math.max(18, Math.min(226, pt[1] + (applyBias ? dyBias : 0))),
    ];

    const runnerLine = d3
      .line<[number, number]>()
      .x((d) => d[0])
      .y((d) => d[1])
      .curve(d3.curveCatmullRom.alpha(0.5));
    const ballLine = d3
      .line<[number, number]>()
      .x((d) => d[0])
      .y((d) => d[1])
      .curve(d3.curveBasis);

    const lineup = getStartingLineup(focusMetric.team.id)?.xi ?? [];
    const pickSquadPlayer = (shirt: string, role: PlaybookRunnerSpec['role']): string => {
      if (lineup.length < 11) return `${focusMetric.team.code} #${shirt}`;
      const num = parseInt(shirt, 10);
      if (role === 'Taker / Layoff') return lineup[7] ?? lineup[8] ?? `${focusMetric.team.code} #${shirt}`;
      if (num === 9) return lineup[9] ?? lineup[10];
      if (num === 10) return lineup[8] ?? lineup[7];
      if (num === 4 || num === 5) return lineup[2] ?? lineup[3];
      if (num === 6 || num === 8) return lineup[5] ?? lineup[6];
      return lineup[10] ?? lineup[4] ?? `${focusMetric.team.code} #${shirt}`;
    };

    const ballPaths = activeScenario.ballLegs.map((leg, i) => {
      const pts = leg.waypoints.map((pt, idx) =>
        transformPt(pt, idx > 0)
      );
      const midIdx = Math.floor(pts.length / 2);
      const prevPt = pts[Math.max(0, midIdx - 1)];
      const curPt = pts[midIdx];
      const labelPos: [number, number] = [
        Math.max(54, Math.min(386, Math.round((prevPt[0] + curPt[0]) / 2))),
        Math.max(24, Math.min(222, Math.round((prevPt[1] + curPt[1]) / 2))),
      ];
      return {
        ...leg,
        id: `ball-${activeScenario.id}-${focusMetric.team.id}-${sideMirror}-${i}`,
        d: ballLine(pts) ?? '',
        start: pts[0],
        end: pts[pts.length - 1],
        labelPos,
      };
    });

    const runnerPaths = activeScenario.runners.map((r) => {
      const pts = r.waypoints.map((pt) => transformPt(pt, true));
      return {
        ...r,
        playerName: pickSquadPlayer(r.shirt, r.role),
        d: runnerLine(pts) ?? '',
        start: pts[0],
        end: pts[pts.length - 1],
      };
    });

    const targetCenter = transformPt(activeScenario.targetZone, true);
    const defenders = activeScenario.defenders.map((pt) => transformPt(pt, false));
    const wallCoords = activeScenario.wallCoords?.map((pt) => transformPt(pt, false));

    // D3.js xT / Probability Density Contours around Target Zone
    const probRadiusScale = d3.scaleLinear().domain([8, 44]).range([12, 24]);
    const colorScale = d3.scaleSequential(d3.interpolateRgb('#38BDF8', '#22B14C')).domain([8, 44]);
    const baseR = probRadiusScale(activeScenarioTelemetry.successPct);
    const contourColor = colorScale(activeScenarioTelemetry.successPct);
    const xtContours = [
      { level: 'Primary Strike', r: baseR * 0.68, opacity: 0.34 },
      { level: 'Header / Shot Pocket', r: baseR * 1.15, opacity: 0.18 },
      { level: 'Second-Ball Perimeter', r: baseR * 1.65, opacity: 0.09 },
    ];

    return {
      ballPaths,
      runnerPaths,
      targetCenter,
      defenders,
      wallCoords,
      xtContours,
      contourColor,
    };
  }, [activeScenario, focusMetric.team.id, focusMetric.team.code, sideMirror, activeScenarioTelemetry.successPct]);

  // GSAP MotionPath & Passing-Lane Playback for the Set-Piece Playbook
  useEffect(() => {
    const svgEl = playbookSvgRef.current;
    if (!svgEl) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { ease: 'power2.inOut' },
        onUpdate: () => {
          setPlaybookProgress(tl.progress());
        },
      });
      tl.timeScale(playbookSpeed);
      playbookTlRef.current = tl;
      setPlaybookProgress(0);
      setIsPlaybookPlaying(true);

      // 1. Animate player movement arcs & player tokens along exact D3 Catmull-Rom arcs
      playbookGeometry.runnerPaths.forEach((rp, idx) => {
        const arcEl = svgEl.querySelector<SVGPathElement>(
          `#pb-runner-path-${rp.id}`
        );
        const arcTraceEl = svgEl.querySelector<SVGPathElement>(
          `#pb-runner-trace-${rp.id}`
        );
        const tokenEl = svgEl.querySelector<SVGGElement>(
          `#pb-runner-token-${rp.id}`
        );

        const stagger = 0.08 + idx * 0.11;

        if (arcTraceEl) {
          const len = arcTraceEl.getTotalLength() || 1;
          gsap.set(arcTraceEl, {
            strokeDasharray: len,
            strokeDashoffset: len,
            opacity: 0.9,
          });
          tl.to(
            arcTraceEl,
            { strokeDashoffset: 0, duration: 0.95, ease: 'power2.out' },
            stagger
          );
        }

        if (arcEl) {
          gsap.set(arcEl, { opacity: 0.15 });
          tl.to(
            arcEl,
            { opacity: 0.95, duration: 0.55, ease: 'power1.out' },
            stagger + 0.15
          );
        }

        if (arcEl && tokenEl) {
          gsap.set(tokenEl, { opacity: 0, scale: 0.72 });
          tl.to(
            tokenEl,
            { opacity: 1, scale: 1, duration: 0.22, ease: 'back.out(1.6)' },
            stagger
          );
          tl.to(
            tokenEl,
            {
              motionPath: {
                path: arcEl,
                align: arcEl,
                alignOrigin: [0.5, 0.5],
              },
              duration: 1.05,
              ease: 'power2.out',
            },
            stagger
          );
        }
      });

      // 2. Draw intended passing lanes sequentially and propel football along each leg
      const ballEl = svgEl.querySelector<SVGGElement>('[data-gsap-football]');
      let cursorTime = 0.32;

      playbookGeometry.ballPaths.forEach((bp, idx) => {
        const lanePathEl = svgEl.querySelector<SVGPathElement>(
          `#pb-ball-path-${bp.id}`
        );
        const laneGlowEl = svgEl.querySelector<SVGPathElement>(
          `#pb-ball-glow-${bp.id}`
        );
        const labelEl = svgEl.querySelector<SVGGElement>(
          `[data-gsap-lane-label="${bp.id}"]`
        );

        const legDuration = playbookGeometry.ballPaths.length > 1 ? 0.72 : 0.95;

        if (laneGlowEl) {
          const len = laneGlowEl.getTotalLength() || 1;
          gsap.set(laneGlowEl, {
            strokeDasharray: len,
            strokeDashoffset: len,
            opacity: 0.85,
          });
          tl.to(
            laneGlowEl,
            { strokeDashoffset: 0, duration: legDuration, ease: 'power2.out' },
            cursorTime
          );
        }

        if (lanePathEl) {
          gsap.set(lanePathEl, { opacity: 0.25 });
          tl.to(
            lanePathEl,
            { opacity: 1, duration: 0.4, ease: 'power1.out' },
            cursorTime
          );
        }

        if (labelEl) {
          gsap.set(labelEl, { opacity: 0, y: 4 });
          tl.to(
            labelEl,
            { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' },
            cursorTime + 0.14
          );
        }

        if (ballEl && lanePathEl) {
          if (idx === 0) {
            gsap.set(ballEl, { opacity: 0, scale: 0.7 });
            tl.to(
              ballEl,
              { opacity: 1, scale: 1, duration: 0.2, ease: 'back.out(1.7)' },
              cursorTime
            );
          }
          tl.to(
            ballEl,
            {
              motionPath: {
                path: lanePathEl,
                align: lanePathEl,
                alignOrigin: [0.5, 0.5],
              },
              duration: legDuration,
              ease: idx === playbookGeometry.ballPaths.length - 1 ? 'power1.inOut' : 'power2.out',
            },
            cursorTime
          );
        }

        cursorTime += legDuration + 0.08;
      });

      // 3. Target strike zone arrival pulse
      const targetRing = svgEl.querySelector<SVGCircleElement>(
        '[data-gsap-target-zone]'
      );
      if (targetRing) {
        gsap.set(targetRing, {
          transformOrigin: '50% 50%',
          scale: 0.75,
          opacity: 0.45,
        });
        tl.to(
          targetRing,
          { scale: 1.18, opacity: 1, duration: 0.35, ease: 'power2.out' },
          Math.max(0.7, cursorTime - 0.15)
        );
        tl.to(
          targetRing,
          { scale: 1, opacity: 0.85, duration: 0.35, ease: 'sine.inOut' },
          Math.max(1.05, cursorTime + 0.2)
        );
      }
    }, svgEl);

    return () => {
      playbookTlRef.current = null;
      ctx.revert();
    };
  }, [activeScenario.id, focusMetric.team.id, sideMirror, playbookReplaySeed, playbookGeometry]);

  useEffect(() => {
    playbookTlRef.current?.timeScale(playbookSpeed);
  }, [playbookSpeed]);

  const handleTogglePlaybookPause = () => {
    const tl = playbookTlRef.current;
    if (!tl) return;
    if (isPlaybookPlaying) {
      tl.pause();
      setIsPlaybookPlaying(false);
    } else {
      if (tl.progress() >= 0.99) {
        tl.restart();
      } else {
        tl.play();
      }
      setIsPlaybookPlaying(true);
    }
  };

  const handleScrubPlaybook = (progressVal: number) => {
    const tl = playbookTlRef.current;
    if (!tl) return;
    tl.pause();
    tl.progress(progressVal);
    setIsPlaybookPlaying(false);
    setPlaybookProgress(progressVal);
  };

  const handleStepPlaybookNation = (delta: -1 | 1) => {
    const sorted = [...teams].sort((a, b) => a.name.localeCompare(b.name));
    const idx = sorted.findIndex((t) => t.id === focusMetric.team.id);
    const nextIdx = (idx + delta + sorted.length) % sorted.length;
    setFocusTeamId(sorted[nextIdx].id);
    setPlaybookReplaySeed((s) => s + 1);
  };

  const allScenariosRanked = useMemo(
    () =>
      SET_PIECE_PLAYBOOK_SCENARIOS.map((sc) => ({
        scenario: sc,
        stats: computeNationScenarioTelemetry(focusMetric, sc),
      })),
    [focusMetric]
  );

  // D3 Band & Linear Scales for Playbook 6-Scenario Probability Comparison Chart
  const playbookBarChart = useMemo(() => {
    const w = 360;
    const h = 152;
    const pad = { top: 8, right: 42, bottom: 8, left: 108 };
    const yScale = d3
      .scaleBand()
      .domain(allScenariosRanked.map((d) => d.scenario.id))
      .range([pad.top, h - pad.bottom])
      .padding(0.28);
    const xScale = d3
      .scaleLinear()
      .domain([0, 50])
      .range([pad.left, w - pad.right]);
    return { w, h, pad, yScale, xScale };
  }, [allScenariosRanked]);

  const activeRoutineObj =
    routineFilter === 'all'
      ? pitchDiagram.routines.find((r) => r.id === focusMetric.routineKey) ??
        pitchDiagram.routines[0]
      : pitchDiagram.routines.find((r) => r.id === routineFilter) ?? pitchDiagram.routines[0];

  const getQuadrantLabel = (m: SetPieceNationMetric) => {
    const highConv = m.cornerConversionPct >= scatterPlot.avgConv;
    const highFk = m.freeKickThreat >= scatterPlot.avgFk;
    if (highConv && highFk) return 'Dead-Ball Elite';
    if (!highConv && highFk) return 'FK Specialists';
    if (highConv && !highFk) return 'Corner Builders';
    return 'Developing Unit';
  };

  return (
    <div data-testid="set-piece-intelligence-d3" className="space-y-6">
      {/* Clean Editorial Header & Filter Controls */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4 border-b border-slate-200 dark:border-white/10 pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <CornerDownRight className="w-5 h-5 text-emerald-600 dark:text-[#2FC85D]" />
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              21. Set-Piece Intelligence · All 54 Nations
            </h2>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Modelled D3 telemetry · Corner conversion %, direct free-kick threat, aerial dominance &amp; tactical half-pitch routines across all 54 UEFA associations
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search 54 nations..."
              aria-label="Search set-piece nations"
              className="pl-8 pr-3 py-1.5 w-44 rounded-lg bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/15 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-sky-500"
            />
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12">
            {(['ALL', 'A', 'B', 'C', 'D'] as const).map((lg) => (
              <button
                key={lg}
                type="button"
                onClick={() => setLeagueFilter(lg)}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  leagueFilter === lg
                    ? 'unl-active-tab text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {lg === 'ALL' ? 'All 54' : `League ${lg}`}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Focused Set-Piece KPI Strip (Click any leader to focus) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 text-xs">
        <button
          type="button"
          onClick={() => setFocusTeamId(spKpis.topConv.team.id)}
          className="text-left rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 p-3.5 hover:border-emerald-400 transition-colors cursor-pointer space-y-1.5"
        >
          <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
            <span>Corner Conversion Leader</span>
            <Target className="w-3.5 h-3.5 text-emerald-500" />
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 font-bold text-slate-900 dark:text-white truncate">
              <NationalFlag code={spKpis.topConv.team.code} size="xs" />
              <span className="truncate">{spKpis.topConv.team.name}</span>
            </span>
            <span className="font-mono text-lg font-black text-emerald-600 dark:text-[#2FC85D] tabular-nums shrink-0">
              {spKpis.topConv.cornerConversionPct}%
            </span>
          </div>
          <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
            {spKpis.topConv.cornersWon} corners · {spKpis.topConv.xgPerCorner} xG/corner
          </div>
        </button>

        <button
          type="button"
          onClick={() => setFocusTeamId(spKpis.topFk.team.id)}
          className="text-left rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 p-3.5 hover:border-rose-400 transition-colors cursor-pointer space-y-1.5"
        >
          <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
            <span>Dead-Ball / FK Threat</span>
            <Flame className="w-3.5 h-3.5 text-rose-500" />
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 font-bold text-slate-900 dark:text-white truncate">
              <NationalFlag code={spKpis.topFk.team.code} size="xs" />
              <span className="truncate">{spKpis.topFk.team.name}</span>
            </span>
            <span className="font-mono text-lg font-black text-rose-600 dark:text-[#F04444] tabular-nums shrink-0">
              {spKpis.topFk.freeKickThreat}/100
            </span>
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
            {spKpis.topFk.primaryPattern}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setFocusTeamId(spKpis.topAerial.team.id)}
          className="text-left rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 p-3.5 hover:border-amber-400 transition-colors cursor-pointer space-y-1.5"
        >
          <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
            <span>Aerial Box Dominance</span>
            <TrendingUp className="w-3.5 h-3.5 text-[#F5B800]" />
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 font-bold text-slate-900 dark:text-white truncate">
              <NationalFlag code={spKpis.topAerial.team.code} size="xs" />
              <span className="truncate">{spKpis.topAerial.team.name}</span>
            </span>
            <span className="font-mono text-lg font-black text-amber-600 dark:text-[#F5B800] tabular-nums shrink-0">
              {spKpis.topAerial.aerialSuccessPct}%
            </span>
          </div>
          <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
            Est. {spKpis.topAerial.setPieceGoalsEst} set-piece goals
          </div>
        </button>

        <button
          type="button"
          onClick={() => setFocusTeamId(spKpis.bestDefense.team.id)}
          className="text-left rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 p-3.5 hover:border-sky-400 transition-colors cursor-pointer space-y-1.5"
        >
          <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
            <span>Set-Piece Zonal Resistance</span>
            <Shield className="w-3.5 h-3.5 text-sky-400" />
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 font-bold text-slate-900 dark:text-white truncate">
              <NationalFlag code={spKpis.bestDefense.team.code} size="xs" />
              <span className="truncate">{spKpis.bestDefense.team.name}</span>
            </span>
            <span className="font-mono text-lg font-black text-sky-600 dark:text-sky-300 tabular-nums shrink-0">
              {spKpis.bestDefense.defensiveSpConcededPct}%
            </span>
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            Lowest share of goals conceded via set plays
          </div>
        </button>
      </div>

      {/* Main D3 Interactive Grid: Quadrant Scatter Matrix (7 cols) + Attacking Pitch Chalkboard (5 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Left: D3 Quadrant Scatter Matrix */}
        <div className="xl:col-span-7 rounded-2xl border border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-[#0a1024] p-4 flex flex-col justify-between gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                D3 Quadrant Efficiency Matrix ({visibleMetrics.length} Nations)
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Bubble radius encodes projected set-piece goals · Cohort mean crosshairs at {scatterPlot.avgConv}% conv / {scatterPlot.avgFk} FK threat
              </p>
            </div>

            <div className="flex items-center gap-2">
              <GitCompare className="w-3.5 h-3.5 text-sky-500 shrink-0" />
              <select
                value={compareTeamId}
                onChange={(e) => setCompareTeamId(e.target.value)}
                aria-label="Compare set-piece nation"
                className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/15 text-[11px] text-slate-900 dark:text-white"
              >
                <option value="none">Compare vs: None</option>
                {all54Metrics
                  .filter((m) => m.team.id !== focusMetric.team.id)
                  .sort((a, b) => a.team.name.localeCompare(b.team.name))
                  .map((m) => (
                    <option key={m.team.id} value={m.team.id}>
                      vs {m.team.name} ({m.team.code})
                    </option>
                  ))}
              </select>
            </div>
          </div>

          <div className="relative">
            {/* Hover / Focus Floating Telemetry Readout */}
            {(hoveredMetric || compareMetric) && (
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white/95 dark:bg-[#101835] border border-slate-200 dark:border-white/15 text-[11px]">
                {hoveredMetric ? (
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                      <NationalFlag code={hoveredMetric.team.code} size="xs" />
                      <span>{hoveredMetric.team.name}</span>
                    </span>
                    <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      Conv {hoveredMetric.cornerConversionPct}% · FK {hoveredMetric.freeKickThreat} · Aerial {hoveredMetric.aerialSuccessPct}% · {hoveredMetric.xgPerCorner} xG/C
                    </span>
                    <span className="text-sky-600 dark:text-sky-300 font-semibold">
                      {getQuadrantLabel(hoveredMetric)}
                    </span>
                  </div>
                ) : compareMetric ? (
                  <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums">
                    <span className="font-sans font-semibold text-slate-700 dark:text-slate-200">
                      Comparing {focusMetric.team.code} vs {compareMetric.team.code}:
                    </span>
                    <span className="text-emerald-600 dark:text-emerald-300">
                      Conv {(focusMetric.cornerConversionPct - compareMetric.cornerConversionPct) >= 0 ? '+' : ''}
                      {(focusMetric.cornerConversionPct - compareMetric.cornerConversionPct).toFixed(1)}%
                    </span>
                    <span className="text-sky-600 dark:text-sky-300">
                      FK {(focusMetric.freeKickThreat - compareMetric.freeKickThreat) >= 0 ? '+' : ''}
                      {focusMetric.freeKickThreat - compareMetric.freeKickThreat}
                    </span>
                    <span className="text-amber-600 dark:text-[#F5B800]">
                      Aerial {(focusMetric.aerialSuccessPct - compareMetric.aerialSuccessPct) >= 0 ? '+' : ''}
                      {focusMetric.aerialSuccessPct - compareMetric.aerialSuccessPct}%
                    </span>
                  </div>
                ) : null}
              </div>
            )}

            <svg
              viewBox={`0 0 ${scatterPlot.w} ${scatterPlot.h}`}
              className="w-full h-auto block select-none"
              role="img"
              aria-label="D3 54-nation set-piece efficiency quadrant scatter chart"
            >
              {/* Top-Right Elite Quadrant Tint */}
              <rect
                x={scatterPlot.xScale(scatterPlot.avgConv)}
                y={scatterPlot.pad.top}
                width={
                  scatterPlot.w -
                  scatterPlot.pad.right -
                  scatterPlot.xScale(scatterPlot.avgConv)
                }
                height={scatterPlot.yScale(scatterPlot.avgFk) - scatterPlot.pad.top}
                fill="#22B14C"
                fillOpacity={0.06}
              />

              {/* Quadrant Corner Labels */}
              <text
                x={scatterPlot.w - scatterPlot.pad.right - 6}
                y={scatterPlot.pad.top + 13}
                textAnchor="end"
                fill="#22B14C"
                fontSize="9"
                fontWeight="700"
                opacity={0.85}
              >
                DEAD-BALL ELITE
              </text>
              <text
                x={scatterPlot.pad.left + 6}
                y={scatterPlot.pad.top + 13}
                textAnchor="start"
                fill="var(--unl-svg-muted)"
                fontSize="9"
                fontWeight="700"
                opacity={0.75}
              >
                DIRECT FK SPECIALISTS
              </text>
              <text
                x={scatterPlot.w - scatterPlot.pad.right - 6}
                y={scatterPlot.h - scatterPlot.pad.bottom - 8}
                textAnchor="end"
                fill="var(--unl-svg-muted)"
                fontSize="9"
                fontWeight="700"
                opacity={0.75}
              >
                CORNER BUILDERS
              </text>

              {/* Gridlines */}
              {[3, 5, 7, 9, 11].map((xv) => {
                const x = scatterPlot.xScale(xv);
                return (
                  <g key={`gx-${xv}`}>
                    <line
                      x1={x}
                      y1={scatterPlot.pad.top}
                      x2={x}
                      y2={scatterPlot.h - scatterPlot.pad.bottom}
                      stroke="var(--unl-svg-grid)"
                      strokeDasharray="3 3"
                    />
                    <text
                      x={x}
                      y={scatterPlot.h - 20}
                      textAnchor="middle"
                      fill="var(--unl-svg-muted)"
                      fontSize="10"
                      fontFamily="monospace"
                    >
                      {xv}%
                    </text>
                  </g>
                );
              })}
              {[45, 60, 75, 90].map((yv) => {
                const y = scatterPlot.yScale(yv);
                return (
                  <g key={`gy-${yv}`}>
                    <line
                      x1={scatterPlot.pad.left}
                      y1={y}
                      x2={scatterPlot.w - scatterPlot.pad.right}
                      y2={y}
                      stroke="var(--unl-svg-grid)"
                      strokeDasharray="3 3"
                    />
                    <text
                      x={scatterPlot.pad.left - 8}
                      y={y + 3}
                      textAnchor="end"
                      fill="var(--unl-svg-muted)"
                      fontSize="10"
                      fontFamily="monospace"
                    >
                      {yv}
                    </text>
                  </g>
                );
              })}

              {/* Cohort Average Crosshairs */}
              <line
                x1={scatterPlot.xScale(scatterPlot.avgConv)}
                y1={scatterPlot.pad.top}
                x2={scatterPlot.xScale(scatterPlot.avgConv)}
                y2={scatterPlot.h - scatterPlot.pad.bottom}
                stroke="#38BDF8"
                strokeWidth="1.2"
                strokeDasharray="5 4"
                opacity={0.65}
              />
              <line
                x1={scatterPlot.pad.left}
                y1={scatterPlot.yScale(scatterPlot.avgFk)}
                x2={scatterPlot.w - scatterPlot.pad.right}
                y2={scatterPlot.yScale(scatterPlot.avgFk)}
                stroke="#38BDF8"
                strokeWidth="1.2"
                strokeDasharray="5 4"
                opacity={0.65}
              />

              {/* Efficiency Trend Curve */}
              <path
                d={scatterPlot.trendPath}
                fill="none"
                stroke="#38BDF8"
                strokeWidth="1.5"
                strokeDasharray="2 4"
                opacity={0.4}
              />

              {/* Comparison Link Line */}
              {compareMetric && (
                <line
                  x1={scatterPlot.xScale(focusMetric.cornerConversionPct)}
                  y1={scatterPlot.yScale(focusMetric.freeKickThreat)}
                  x2={scatterPlot.xScale(compareMetric.cornerConversionPct)}
                  y2={scatterPlot.yScale(compareMetric.freeKickThreat)}
                  stroke="#38BDF8"
                  strokeWidth="1.8"
                  strokeDasharray="4 3"
                />
              )}

              {/* Axis Titles */}
              <text
                x={scatterPlot.w / 2}
                y={scatterPlot.h - 4}
                textAnchor="middle"
                fill="var(--unl-svg-muted)"
                fontSize="10"
                fontWeight="700"
              >
                Corner Conversion Efficiency (%)
              </text>
              <text
                x={14}
                y={scatterPlot.h / 2}
                textAnchor="middle"
                transform={`rotate(-90 14 ${scatterPlot.h / 2})`}
                fill="var(--unl-svg-muted)"
                fontSize="10"
                fontWeight="700"
              >
                Free-Kick Threat Index
              </text>

              {/* Hover Projection Guides */}
              {hoveredMetric && (
                <g className="pointer-events-none">
                  <line
                    x1={scatterPlot.xScale(hoveredMetric.cornerConversionPct)}
                    y1={scatterPlot.yScale(hoveredMetric.freeKickThreat)}
                    x2={scatterPlot.xScale(hoveredMetric.cornerConversionPct)}
                    y2={scatterPlot.h - scatterPlot.pad.bottom}
                    stroke="#F5B800"
                    strokeWidth="1"
                    strokeDasharray="2 2"
                  />
                  <line
                    x1={scatterPlot.pad.left}
                    y1={scatterPlot.yScale(hoveredMetric.freeKickThreat)}
                    x2={scatterPlot.xScale(hoveredMetric.cornerConversionPct)}
                    y2={scatterPlot.yScale(hoveredMetric.freeKickThreat)}
                    stroke="#F5B800"
                    strokeWidth="1"
                    strokeDasharray="2 2"
                  />
                </g>
              )}

              {/* 54 Nation Bubbles */}
              {visibleMetrics.map((m, idx) => {
                const cx = scatterPlot.xScale(m.cornerConversionPct);
                const cy = scatterPlot.yScale(m.freeKickThreat);
                const isFocus = m.team.id === focusMetric.team.id;
                const isCompare = compareMetric?.team.id === m.team.id;
                const isHovered = hoveredTeamId === m.team.id;
                const leagueCol = LEAGUE_NODE_COLORS[m.team.league];
                const baseR = scatterPlot.rScale(m.setPieceGoalsEst);

                return (
                  <g
                    key={m.team.id}
                    onMouseEnter={() => setHoveredTeamId(m.team.id)}
                    onMouseLeave={() => setHoveredTeamId(null)}
                    onClick={() => setFocusTeamId(m.team.id)}
                    className="cursor-pointer"
                  >
                    {(isFocus || isCompare) && (
                      <circle
                        cx={cx}
                        cy={cy}
                        r={15}
                        fill="none"
                        stroke={isCompare ? '#38BDF8' : '#FFFFFF'}
                        strokeWidth={1.6}
                        strokeDasharray={isCompare ? '3 2' : undefined}
                        opacity={0.85}
                      />
                    )}
                    <motion.circle
                      cx={cx}
                      cy={cy}
                      r={isFocus || isHovered ? baseR + 2.5 : baseR}
                      fill={leagueCol}
                      fillOpacity={isFocus || isHovered || isCompare ? 0.96 : 0.72}
                      stroke={isFocus || isCompare ? '#FFFFFF' : 'rgba(255,255,255,0.45)'}
                      strokeWidth={isFocus || isCompare ? 2 : 0.9}
                      initial={{ scale: 0.4, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ duration: 0.25, delay: Math.min(idx * 0.008, 0.25) }}
                    />
                    {(isFocus || isCompare || isHovered || m.freeKickThreat >= 87) && (
                      <text
                        x={cx}
                        y={cy - baseR - 5}
                        textAnchor="middle"
                        fill="var(--unl-svg-text)"
                        fontSize="9.5"
                        fontWeight="800"
                        className="pointer-events-none"
                      >
                        {m.team.code}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Interactive League Legend Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-white/10 text-[11px]">
            <div className="flex flex-wrap items-center gap-3">
              {(['A', 'B', 'C', 'D'] as const).map((lg) => (
                <button
                  key={`legend-${lg}`}
                  type="button"
                  onClick={() => setLeagueFilter((prev) => (prev === lg ? 'ALL' : lg))}
                  className={`inline-flex items-center gap-1.5 cursor-pointer transition-opacity ${
                    leagueFilter !== 'ALL' && leagueFilter !== lg ? 'opacity-40' : 'opacity-100'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: LEAGUE_NODE_COLORS[lg] }}
                  />
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    League {lg}
                  </span>
                </button>
              ))}
            </div>
            <span className="font-mono text-[10.5px] text-slate-500 dark:text-slate-400">
              Click bubble to inspect pitch routine
            </span>
          </div>
        </div>

        {/* Right 5 Cols: Interactive Attacking Half-Pitch Delivery Chalkboard */}
        <div className="xl:col-span-5 rounded-2xl border border-slate-200 dark:border-white/12 bg-[#0c142c] text-white p-4 flex flex-col justify-between gap-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <NationalFlag code={focusMetric.team.code} shape="diamond" size="sm" />
              <div className="min-w-0">
                <div className="text-sm font-bold truncate">
                  {focusMetric.team.name} · Pitch Chalkboard
                </div>
                <div className="text-[11px] font-mono text-sky-300 truncate">
                  {getQuadrantLabel(focusMetric)} · {focusMetric.primaryPattern}
                </div>
              </div>
            </div>
            <select
              value={focusMetric.team.id}
              onChange={(e) => setFocusTeamId(e.target.value)}
              aria-label="Select nation for set-piece delivery diagram"
              className="px-2.5 py-1.5 rounded-lg bg-[#080d1e] border border-white/15 text-xs text-white shrink-0"
            >
              {[...teams]
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.league})
                  </option>
                ))}
            </select>
          </div>

          {/* Interactive Routine Selector */}
          <div className="grid grid-cols-5 gap-1 p-1 rounded-lg bg-[#070c1b] border border-white/10">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'inswinger', label: 'Inswinger' },
                { id: 'nearPost', label: 'Near-Post' },
                { id: 'short', label: 'Short Z14' },
                { id: 'directFk', label: 'Direct FK' },
              ] as const
            ).map((rt) => (
              <button
                key={rt.id}
                type="button"
                onClick={() => setRoutineFilter(rt.id)}
                className={`px-1.5 py-1 rounded text-[10.5px] font-semibold whitespace-nowrap truncate transition-colors cursor-pointer ${
                  routineFilter === rt.id
                    ? 'bg-[#2B8CE5] text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {rt.label}
              </button>
            ))}
          </div>

          {/* Architectural Attacking Half-Pitch SVG */}
          <svg
            viewBox="0 0 440 256"
            className="w-full h-auto rounded-xl bg-[#072b1b] border border-emerald-400/25 select-none"
            role="img"
            aria-label={`Attacking half-pitch set-piece delivery diagram for ${focusMetric.team.name}`}
          >
            {/* Mowed Grass Turf Bands */}
            {[0, 1, 2, 3, 4, 5, 6].map((band) => (
              <rect
                key={`turf-${band}`}
                x={18 + band * 57.7}
                y={16}
                width={28.8}
                height={224}
                fill="#0a3823"
                opacity={0.55}
              />
            ))}

            {/* Pitch Boundaries & Penalty Markings */}
            <rect
              x="18"
              y="16"
              width="404"
              height="224"
              fill="none"
              stroke="rgba(255,255,255,0.42)"
              strokeWidth="1.4"
            />
            {/* Penalty Box */}
            <rect
              x="114"
              y="16"
              width="212"
              height="88"
              fill="none"
              stroke="rgba(255,255,255,0.42)"
              strokeWidth="1.4"
            />
            {/* 6-Yard Box */}
            <rect
              x="166"
              y="16"
              width="108"
              height="34"
              fill="none"
              stroke="rgba(255,255,255,0.48)"
              strokeWidth="1.4"
            />
            {/* Goal Net */}
            <rect
              x="190"
              y="9"
              width="60"
              height="7"
              fill="rgba(255,255,255,0.22)"
              stroke="#FFFFFF"
              strokeWidth="1.4"
            />
            {/* Penalty Spot & Arc */}
            <circle cx="220" cy="76" r="2.2" fill="rgba(255,255,255,0.75)" />
            <path
              d={pitchDiagram.penaltyArcPath}
              transform="translate(220, 76)"
              fill="none"
              stroke="rgba(255,255,255,0.42)"
              strokeWidth="1.3"
            />
            {/* Corner Quadrant Arc */}
            <path
              d={pitchDiagram.cornerArcPath}
              transform="translate(18, 16)"
              fill="none"
              stroke="rgba(255,255,255,0.5)"
              strokeWidth="1.3"
            />

            {/* 4-Player Defensive Wall Marker (for Direct FK context) */}
            <g opacity={routineFilter === 'all' || routineFilter === 'directFk' ? 0.9 : 0.25}>
              {[234, 242, 250, 258].map((wx, wi) => (
                <circle
                  key={`wall-${wi}`}
                  cx={wx}
                  cy={124 - wi * 2.5}
                  r="3.4"
                  fill="#0f172a"
                  stroke="#94a3b8"
                  strokeWidth="1.2"
                />
              ))}
              <text
                x={266}
                y={124}
                fill="#cbd5e1"
                fontSize="8"
                fontFamily="monospace"
              >
                WALL
              </text>
            </g>

            {/* D3 Delivery Paths */}
            {pitchDiagram.routines.map((rt) => {
              const isSelected =
                routineFilter === 'all' ? rt.id === focusMetric.routineKey : rt.id === routineFilter;
              const dimmed = routineFilter !== 'all' && routineFilter !== rt.id;

              return (
                <g key={rt.id} opacity={dimmed ? 0.2 : 1}>
                  <motion.path
                    d={rt.d}
                    fill="none"
                    stroke={rt.color}
                    strokeWidth={isSelected ? 3.8 : 2.2}
                    strokeDasharray="6 4"
                    strokeLinecap="round"
                    initial={{ pathLength: 0.25, opacity: 0.4 }}
                    animate={{ pathLength: 1, opacity: dimmed ? 0.2 : 1 }}
                    transition={{ duration: 0.45, ease: 'easeOut' }}
                  />
                  {/* Origin Kick Marker */}
                  <circle
                    cx={rt.origin[0]}
                    cy={rt.origin[1]}
                    r="3.2"
                    fill="#FFFFFF"
                    stroke={rt.color}
                    strokeWidth="1.5"
                  />
                  {/* Target Zone Heat Ring */}
                  <circle
                    cx={rt.target[0]}
                    cy={rt.target[1]}
                    r={isSelected ? 15 : 10}
                    fill={rt.color}
                    fillOpacity={isSelected ? 0.34 : 0.18}
                  />
                  <circle
                    cx={rt.target[0]}
                    cy={rt.target[1]}
                    r={isSelected ? 5.5 : 4}
                    fill={rt.color}
                    stroke="#FFFFFF"
                    strokeWidth="1.3"
                  />
                  {isSelected && (
                    <text
                      x={rt.target[0] + 12}
                      y={rt.target[1] + 3}
                      fill="#FFFFFF"
                      fontSize="9"
                      fontWeight="700"
                      fontFamily="monospace"
                    >
                      {rt.label} ({rt.pct}%)
                    </text>
                  )}
                </g>
              );
            })}
          </svg>

          {/* Delivery Mix Stacked Bar & Routine Insight */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-300 tabular-nums">
              <span>Corner Split: Inswinger {focusMetric.inswingerShare}%</span>
              <span>Near-Post {focusMetric.nearPostShare}%</span>
              <span>Short {focusMetric.shortRoutineShare}%</span>
            </div>
            <div className="h-2 rounded-full overflow-hidden flex bg-white/10">
              <div
                className="h-full bg-[#22B14C] transition-all duration-300"
                style={{ width: `${focusMetric.inswingerShare}%` }}
              />
              <div
                className="h-full bg-[#F5B800] transition-all duration-300"
                style={{ width: `${focusMetric.nearPostShare}%` }}
              />
              <div
                className="h-full bg-[#38BDF8] transition-all duration-300"
                style={{ width: `${focusMetric.shortRoutineShare}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-300 leading-snug">
              <strong className="text-white">{activeRoutineObj.label}:</strong> {activeRoutineObj.note}
            </p>
          </div>

          {/* 4 Tabular Telemetry Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-center text-[11px] tabular-nums">
            <div className="rounded-lg bg-white/8 border border-white/10 p-2">
              <div className="text-[10px] text-slate-300">Corner Conv</div>
              <div className="font-black text-emerald-400">{focusMetric.cornerConversionPct}%</div>
            </div>
            <div className="rounded-lg bg-white/8 border border-white/10 p-2">
              <div className="text-[10px] text-slate-300">FK Threat</div>
              <div className="font-black text-rose-400">{focusMetric.freeKickThreat}/100</div>
            </div>
            <div className="rounded-lg bg-white/8 border border-white/10 p-2">
              <div className="text-[10px] text-slate-300">Aerial Win</div>
              <div className="font-black text-[#F5B800]">{focusMetric.aerialSuccessPct}%</div>
            </div>
            <div className="rounded-lg bg-white/8 border border-white/10 p-2">
              <div className="text-[10px] text-slate-300">xG / Corner</div>
              <div className="font-black text-sky-300">{focusMetric.xgPerCorner}</div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onSelectNation(focusMetric.team.id)}
            className="w-full py-2 px-4 rounded-xl font-semibold text-xs text-white border border-white/20 hover:border-sky-400 transition-colors cursor-pointer flex items-center justify-center gap-2"
            style={{ background: focusColors.gradient }}
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span>Open {focusMetric.team.name} Full Nation Dossier</span>
          </button>
        </div>
      </div>

      {/* D3.js Tactical 'Set-Piece Playbook' Interactive Visualization (All 54 Nations × 6 Scenarios) */}
      <div
        data-testid="set-piece-playbook-d3"
        className="rounded-2xl border border-slate-200 dark:border-white/12 bg-[#0c142c] text-white p-5 space-y-5"
      >
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3 min-w-0">
            <NationalFlag code={focusMetric.team.code} shape="diamond" size="md" />
            <div className="min-w-0">
              <div className="text-base sm:text-lg font-display font-bold text-white truncate">
                D3 Tactical Set-Piece Playbook · {focusMetric.team.name}
              </div>
              <div className="text-xs text-slate-300">
                Inspect D3 spatial xT probability contours, {focusMetric.team.code} squad movement arcs, and simulated GSAP MotionPath routines across all 54 UEFA nations.
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex items-center rounded-lg bg-[#070d1f] border border-white/15 overflow-hidden">
              <button
                type="button"
                onClick={() => handleStepPlaybookNation(-1)}
                title="Previous nation"
                aria-label="Previous nation in playbook"
                className="px-2 py-1.5 text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <select
                value={focusMetric.team.id}
                onChange={(e) => {
                  setFocusTeamId(e.target.value);
                  setPlaybookReplaySeed((s) => s + 1);
                }}
                aria-label="Playbook nation selector"
                className="px-2.5 py-1.5 bg-transparent text-xs text-white focus:outline-none"
              >
                {[...teams]
                  .sort((a, b) => a.name.localeCompare(b.name))
                  .map((t) => (
                    <option key={`pb-team-${t.id}`} value={t.id} className="bg-[#070d1f] text-white">
                      {t.name} ({t.code} · L{t.league})
                    </option>
                  ))}
              </select>
              <button
                type="button"
                onClick={() => handleStepPlaybookNation(1)}
                title="Next nation"
                aria-label="Next nation in playbook"
                className="px-2 py-1.5 text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setSideMirror((m) => (m === 'left' ? 'right' : 'left'))}
              data-testid="playbook-mirror-toggle"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-mono font-semibold cursor-pointer transition-colors ${
                sideMirror === 'right'
                  ? 'bg-sky-500/20 border-sky-400/50 text-sky-200'
                  : 'bg-[#070d1f] border-white/15 text-slate-300 hover:border-white/30'
              }`}
              title="Mirror set-piece delivery flank (Left vs Right)"
            >
              <FlipHorizontal2 className="w-3.5 h-3.5" />
              <span>{sideMirror === 'left' ? 'Left Flank' : 'Right Flank'}</span>
            </button>

            <button
              type="button"
              onClick={() => setPlaybookSpeed((sp) => (sp === 1 ? 0.5 : 1))}
              data-testid="playbook-speed-toggle"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-mono font-semibold cursor-pointer transition-colors ${
                playbookSpeed === 0.5
                  ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                  : 'bg-[#070d1f] border-white/15 text-slate-300 hover:border-white/30'
              }`}
              title="Toggle GSAP tactical playback speed"
            >
              <Gauge className="w-3.5 h-3.5" />
              <span>{playbookSpeed === 1 ? '1.0x' : '0.5x'}</span>
            </button>

            <button
              type="button"
              onClick={handleTogglePlaybookPause}
              data-testid="playbook-playpause-btn"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#070d1f] border border-white/15 hover:border-sky-400 text-slate-200 text-xs font-semibold cursor-pointer"
            >
              {isPlaybookPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isPlaybookPlaying ? 'Pause' : 'Resume'}</span>
            </button>

            <button
              type="button"
              onClick={() => setPlaybookReplaySeed((s) => s + 1)}
              data-testid="playbook-replay-btn"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2B8CE5] hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Replay GSAP</span>
            </button>
          </div>
        </div>

        {/* Scenario Category Filter + Corner & Free-Kick Scenario Toggles */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#070d1f] border border-white/10">
              {(['ALL', 'Corner', 'Free-Kick'] as const).map((cat) => (
                <button
                  key={`pb-cat-${cat}`}
                  type="button"
                  onClick={() => setScenarioCategoryFilter(cat)}
                  className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer transition-colors ${
                    scenarioCategoryFilter === cat
                      ? 'bg-[#2B8CE5] text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {cat === 'ALL' ? 'All Routines (6)' : cat === 'Corner' ? 'Corner Kicks (3)' : 'Free-Kicks (3)'}
                </button>
              ))}
            </div>
            <span className="text-[11px] font-mono text-slate-400">
              Simulated success probabilities scaled for {focusMetric.team.name} tactical profile
            </span>
          </div>

          <div
            className={`grid gap-2 ${
              filteredPlaybookScenarios.length <= 3
                ? 'grid-cols-1 sm:grid-cols-3'
                : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6'
            }`}
          >
            {allScenariosRanked
              .filter(({ scenario }) =>
                scenarioCategoryFilter === 'ALL' ? true : scenario.category === scenarioCategoryFilter
              )
              .map(({ scenario, stats }) => {
                const active = scenario.id === activeScenario.id;
                return (
                  <button
                    key={scenario.id}
                    type="button"
                    data-testid={`playbook-scenario-${scenario.id}`}
                    onClick={() => {
                      setActiveScenarioId(scenario.id);
                      setHoveredRunnerId(null);
                      setPlaybookReplaySeed((s) => s + 1);
                    }}
                    className={`text-left p-2.5 rounded-xl border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#2B8CE5]/25 border-[#38BDF8] text-white'
                        : 'bg-[#070d1f] border-white/10 text-slate-300 hover:border-white/30'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-[10px] font-mono">
                      <span
                        className={
                          scenario.category === 'Corner' ? 'text-emerald-400' : 'text-amber-300'
                        }
                      >
                        {scenario.category}
                      </span>
                      <span className="font-bold text-white tabular-nums">{stats.successPct}%</span>
                    </div>
                    <div className="text-xs font-bold truncate mt-0.5">{scenario.shortLabel}</div>
                  </button>
                );
              })}
          </div>
        </div>

        {/* Playbook Tactical Stage: 7-col D3 Pitch Motion Diagram + 5-col Probability & Runner Roles */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
          <div className="xl:col-span-7 space-y-2.5 flex flex-col justify-between">
            <svg
              ref={playbookSvgRef}
              data-testid="set-piece-playbook-svg"
              viewBox="0 0 440 246"
              className="w-full h-auto rounded-xl bg-[#072b1b] border border-emerald-400/25 select-none"
              role="img"
              aria-label={`D3 and GSAP set-piece playbook diagram for ${focusMetric.team.name} — ${activeScenario.title}`}
            >
              <defs>
                <marker
                  id="pb-arrow-ball"
                  viewBox="0 0 10 10"
                  refX="7"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#FFFFFF" />
                </marker>
                <marker
                  id="pb-arrow-run"
                  viewBox="0 0 10 10"
                  refX="7"
                  refY="5"
                  markerWidth="5.5"
                  markerHeight="5.5"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#F5B800" />
                </marker>
                <marker
                  id="pb-arrow-decoy"
                  viewBox="0 0 10 10"
                  refX="7"
                  refY="5"
                  markerWidth="5"
                  markerHeight="5"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#38BDF8" />
                </marker>
              </defs>

              {/* Mowed Turf Bands */}
              {[0, 1, 2, 3, 4, 5, 6].map((band) => (
                <rect
                  key={`pb-turf-${band}`}
                  x={18 + band * 57.7}
                  y={16}
                  width={28.8}
                  height={214}
                  fill="#0a3823"
                  opacity={0.55}
                />
              ))}

              {/* Pitch & Penalty Box Markings */}
              <rect
                x="18"
                y="16"
                width="404"
                height="214"
                fill="none"
                stroke="rgba(255,255,255,0.42)"
                strokeWidth="1.4"
              />
              <rect
                x="114"
                y="16"
                width="212"
                height="88"
                fill="none"
                stroke="rgba(255,255,255,0.42)"
                strokeWidth="1.4"
              />
              <rect
                x="166"
                y="16"
                width="108"
                height="34"
                fill="none"
                stroke="rgba(255,255,255,0.48)"
                strokeWidth="1.4"
              />
              <rect
                x="190"
                y="9"
                width="60"
                height="7"
                fill="rgba(255,255,255,0.22)"
                stroke="#FFFFFF"
                strokeWidth="1.4"
              />
              <circle cx="220" cy="76" r="2.2" fill="rgba(255,255,255,0.75)" />
              <path
                d={pitchDiagram.penaltyArcPath}
                transform="translate(220, 76)"
                fill="none"
                stroke="rgba(255,255,255,0.42)"
                strokeWidth="1.3"
              />
              {/* Left & Right Corner Quadrants */}
              <path
                d={pitchDiagram.cornerArcPath}
                transform="translate(18, 16)"
                fill="none"
                stroke="rgba(255,255,255,0.5)"
                strokeWidth="1.3"
              />
              <path
                d={pitchDiagram.cornerArcPath}
                transform="translate(422, 16) scale(-1, 1)"
                fill="none"
                stroke="rgba(255,255,255,0.5)"
                strokeWidth="1.3"
              />

              {/* D3 xT Spatial Probability Contours around Nation Target Zone */}
              {playbookGeometry.xtContours.map((contour, ci) => (
                <circle
                  key={`xt-contour-${ci}`}
                  cx={playbookGeometry.targetCenter[0]}
                  cy={playbookGeometry.targetCenter[1]}
                  r={contour.r}
                  fill={playbookGeometry.contourColor}
                  fillOpacity={contour.opacity}
                  stroke={playbookGeometry.contourColor}
                  strokeOpacity={0.35}
                  strokeWidth="0.9"
                  strokeDasharray={ci === 2 ? '3 3' : undefined}
                />
              ))}

              {/* Goalkeeper */}
              <g>
                <circle
                  cx="220"
                  cy="22"
                  r="5.5"
                  fill="#0f172a"
                  stroke="#F43F5E"
                  strokeWidth="1.6"
                />
                <text
                  x="220"
                  y="24.5"
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize="6.5"
                  fontWeight="700"
                  fontFamily="monospace"
                >
                  GK
                </text>
              </g>

              {/* Zonal Defenders */}
              {playbookGeometry.defenders.map(([dx, dy], idx) => (
                <g key={`pb-def-${idx}`} opacity={0.85}>
                  <circle
                    cx={dx}
                    cy={dy}
                    r="4.5"
                    fill="#1e293b"
                    stroke="#94a3b8"
                    strokeWidth="1.3"
                  />
                  <line
                    x1={dx - 2.2}
                    y1={dy - 2.2}
                    x2={dx + 2.2}
                    y2={dy + 2.2}
                    stroke="#94a3b8"
                    strokeWidth="1"
                  />
                </g>
              ))}

              {/* Free-Kick Defensive Wall */}
              {activeScenario.hasWall && playbookGeometry.wallCoords && (
                <g>
                  {playbookGeometry.wallCoords.map(([wx, wy], wi) => (
                    <circle
                      key={`pb-wall-${wi}`}
                      cx={wx}
                      cy={wy}
                      r="3.8"
                      fill="#0f172a"
                      stroke="#cbd5e1"
                      strokeWidth="1.3"
                    />
                  ))}
                  <text
                    x={
                      sideMirror === 'right'
                        ? playbookGeometry.wallCoords[playbookGeometry.wallCoords.length - 1][0] - 28
                        : playbookGeometry.wallCoords[playbookGeometry.wallCoords.length - 1][0] + 7
                    }
                    y={playbookGeometry.wallCoords[0][1] + 2}
                    fill="#cbd5e1"
                    fontSize="7.5"
                    fontFamily="monospace"
                  >
                    WALL
                  </text>
                </g>
              )}

              {/* Target Zone Strike Ring (GSAP arrival pulse) */}
              <circle
                data-gsap-target-zone
                cx={playbookGeometry.targetCenter[0]}
                cy={playbookGeometry.targetCenter[1]}
                r="16"
                fill="#22B14C"
                fillOpacity={0.18}
                stroke="#22B14C"
                strokeWidth="1.5"
                strokeDasharray="3 3"
              />
              <text
                x={playbookGeometry.targetCenter[0]}
                y={Math.max(26, playbookGeometry.targetCenter[1] - 18)}
                textAnchor="middle"
                fill="#86EFAC"
                fontSize="7"
                fontWeight="700"
                fontFamily="monospace"
              >
                {activeScenarioTelemetry.successPct}% TARGET
              </text>

              {/* D3 Player Movement Arcs + GSAP MotionPath Runner Tokens */}
              {playbookGeometry.runnerPaths.map((rp) => {
                const isEmphasized = hoveredRunnerId === null || hoveredRunnerId === rp.id;
                const runnerKey = `${activeScenario.id}-${focusMetric.team.id}-${sideMirror}-${rp.id}`;
                return (
                  <g key={runnerKey} opacity={isEmphasized ? 1 : 0.22}>
                    {/* GSAP Smooth Movement Arc Glow Trace */}
                    <path
                      id={`pb-runner-trace-${rp.id}`}
                      d={rp.d}
                      fill="none"
                      stroke={rp.color}
                      strokeOpacity={0.28}
                      strokeWidth={hoveredRunnerId === rp.id ? 6.5 : 4.5}
                      strokeLinecap="round"
                    />
                    {/* Directional Tactical Movement Arc */}
                    <path
                      id={`pb-runner-path-${rp.id}`}
                      data-gsap-runner-arc={rp.id}
                      d={rp.d}
                      fill="none"
                      stroke={rp.color}
                      strokeWidth={hoveredRunnerId === rp.id ? 3.2 : 2.2}
                      strokeDasharray={rp.dashed ? '4 3' : undefined}
                      markerEnd={rp.dashed ? 'url(#pb-arrow-decoy)' : 'url(#pb-arrow-run)'}
                    />
                    {/* Starting Position Anchor */}
                    <circle
                      cx={rp.start[0]}
                      cy={rp.start[1]}
                      r="3.2"
                      fill="#072b1b"
                      stroke={rp.color}
                      strokeWidth="1.4"
                      opacity={0.85}
                    />
                    {/* Destination Slot Marker */}
                    <circle
                      cx={rp.end[0]}
                      cy={rp.end[1]}
                      r="4"
                      fill="none"
                      stroke={rp.color}
                      strokeWidth="1"
                      strokeDasharray="2 2"
                      opacity={0.6}
                    />
                    {/* GSAP MotionPath Animated Player Badge */}
                    <g id={`pb-runner-token-${rp.id}`} data-gsap-runner-token={rp.id}>
                      <circle
                        cx="0"
                        cy="0"
                        r="8.2"
                        fill={rp.color}
                        stroke="#071127"
                        strokeWidth="1.6"
                      />
                      <text
                        x="0"
                        y="2.8"
                        textAnchor="middle"
                        fill="#071127"
                        fontSize="7.5"
                        fontWeight="800"
                        fontFamily="monospace"
                      >
                        {rp.shirt}
                      </text>
                    </g>
                  </g>
                );
              })}

              {/* Intended Passing Lanes & Ball Delivery Trajectories (GSAP MotionPath) */}
              {playbookGeometry.ballPaths.map((bp, idx) => (
                <g key={bp.id}>
                  {/* Glowing Intended Passing Lane Guide */}
                  <path
                    id={`pb-ball-glow-${bp.id}`}
                    d={bp.d}
                    fill="none"
                    stroke={bp.color}
                    strokeOpacity={0.32}
                    strokeWidth="6.5"
                    strokeLinecap="round"
                  />
                  {/* Dashed Intended Passing Lane */}
                  <path
                    id={`pb-ball-path-${bp.id}`}
                    data-gsap-ball-lane={bp.id}
                    d={bp.d}
                    fill="none"
                    stroke={bp.color}
                    strokeWidth="2.6"
                    strokeDasharray="6 3"
                    markerEnd="url(#pb-arrow-ball)"
                  />
                  <circle
                    cx={bp.start[0]}
                    cy={bp.start[1]}
                    r="3.6"
                    fill="#FFFFFF"
                    stroke={bp.color}
                    strokeWidth="1.5"
                  />
                  {/* Passing Lane Callout Pill */}
                  <g transform={`translate(${bp.labelPos[0]}, ${bp.labelPos[1]})`}>
                    <g data-gsap-lane-label={bp.id}>
                      <rect
                        x="-32"
                        y="-8"
                        width="64"
                        height="13"
                        rx="6.5"
                        fill="#071127"
                        fillOpacity="0.88"
                        stroke={bp.color}
                        strokeOpacity="0.65"
                        strokeWidth="0.9"
                      />
                      <text
                        x="0"
                        y="1.2"
                        textAnchor="middle"
                        fill="#F8FAFC"
                        fontSize="6.4"
                        fontWeight="700"
                        fontFamily="monospace"
                      >
                        {idx + 1}. {bp.label}
                      </text>
                    </g>
                  </g>
                </g>
              ))}

              {/* GSAP MotionPath Animated Match Ball */}
              <g
                key={`ball-${activeScenario.id}-${focusMetric.team.id}-${sideMirror}`}
                data-gsap-football
              >
                <circle
                  cx="0"
                  cy="0"
                  r="6"
                  fill="#FFFFFF"
                  stroke="#071127"
                  strokeWidth="1.5"
                />
                <polygon
                  points="0,-2.8 2.6,-0.9 1.6,2.2 -1.6,2.2 -2.6,-0.9"
                  fill="#071127"
                />
              </g>
            </svg>

            {/* Interactive GSAP Phase Stepper & Scrub Timeline */}
            <div className="rounded-xl bg-[#070d1f] border border-white/10 p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { label: '1. Setup & Decoys', progress: 0.25 },
                      { label: '2. Delivery & Screen', progress: 0.6 },
                      { label: '3. Strike & Arrival', progress: 0.98 },
                    ] as const
                  ).map((phase) => (
                    <button
                      key={phase.label}
                      type="button"
                      onClick={() => handleScrubPlaybook(phase.progress)}
                      className={`px-2 py-0.5 rounded border text-[10px] cursor-pointer transition-colors ${
                        Math.abs(playbookProgress - phase.progress) < 0.16
                          ? 'bg-[#2B8CE5]/25 border-sky-400 text-sky-200'
                          : 'border-white/10 text-slate-400 hover:text-white'
                      }`}
                    >
                      {phase.label}
                    </button>
                  ))}
                </div>
                <span className="text-sky-300 tabular-nums">
                  {Math.round(playbookProgress * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={playbookProgress}
                onChange={(e) => handleScrubPlaybook(parseFloat(e.target.value))}
                aria-label="Scrub GSAP set-piece animation timeline"
                className="w-full accent-[#2B8CE5] cursor-pointer h-1.5"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-300">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-[#F5B800]" /> Primary Run Arc
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-[#38BDF8] border-b border-dashed" /> Decoy / Screen
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-white border-b border-dashed" /> Passing Lane
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/40 border border-emerald-400" /> D3 xT Contour
                </span>
              </div>
              <span className="text-sky-300">Hover runner card to isolate path</span>
            </div>
          </div>

          {/* Right 5 Cols: Scenario Success Probability, D3 Comparison Bars & Movement Role Breakdown */}
          <div className="xl:col-span-5 flex flex-col justify-between gap-3.5 bg-[#070d1f] rounded-xl border border-white/10 p-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono uppercase text-emerald-400 font-bold">
                  {activeScenario.category} Playbook · {focusMetric.team.code}
                </span>
                <span className="text-[11px] font-mono text-sky-300">
                  {activeScenarioTelemetry.fitVerdict}
                </span>
              </div>
              <h4 className="text-sm font-bold text-white">{activeScenario.title}</h4>
              <p className="text-xs text-slate-300 leading-relaxed">{activeScenario.summary}</p>
            </div>

            {/* Simulated Scenario Probability Gauges */}
            <div className="grid grid-cols-3 gap-2 font-mono text-center text-xs tabular-nums">
              <div className="rounded-lg bg-white/5 border border-white/10 p-2.5">
                <div className="text-[10px] text-slate-400">MODELLED PROB</div>
                <div className="text-lg font-black text-emerald-400">
                  {activeScenarioTelemetry.successPct}%
                </div>
              </div>
              <div className="rounded-lg bg-white/5 border border-white/10 p-2.5">
                <div className="text-[10px] text-slate-400">SHOT RATE</div>
                <div className="text-lg font-black text-sky-300">
                  {activeScenarioTelemetry.shotCreationPct}%
                </div>
              </div>
              <div className="rounded-lg bg-white/5 border border-white/10 p-2.5">
                <div className="text-[10px] text-slate-400">EST. xG / PLAY</div>
                <div className="text-lg font-black text-[#F5B800]">
                  {activeScenarioTelemetry.xgPerPlay}
                </div>
              </div>
            </div>

            {/* D3.js 6-Scenario Success Probability Comparison Bar Chart */}
            <div className="rounded-lg bg-white/[0.03] border border-white/10 p-2.5 space-y-1.5">
              <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                <span>D3 ROUTINE PROBABILITY MATRIX ({focusMetric.team.code})</span>
                <span>Click bar to switch</span>
              </div>
              <svg
                viewBox={`0 0 ${playbookBarChart.w} ${playbookBarChart.h}`}
                className="w-full h-auto block select-none"
                role="img"
                aria-label={`D3 routine probability comparison chart for ${focusMetric.team.name}`}
              >
                {allScenariosRanked.map(({ scenario, stats }) => {
                  const y = playbookBarChart.yScale(scenario.id) ?? 0;
                  const bh = playbookBarChart.yScale.bandwidth();
                  const bw = Math.max(
                    6,
                    playbookBarChart.xScale(stats.successPct) - playbookBarChart.pad.left
                  );
                  const isCurrent = scenario.id === activeScenario.id;
                  const barColor =
                    scenario.category === 'Corner' ? '#22B14C' : '#F5B800';
                  return (
                    <g
                      key={`d3bar-${scenario.id}`}
                      onClick={() => {
                        setActiveScenarioId(scenario.id);
                        setHoveredRunnerId(null);
                        setPlaybookReplaySeed((s) => s + 1);
                      }}
                      className="cursor-pointer"
                    >
                      <text
                        x={playbookBarChart.pad.left - 6}
                        y={y + bh / 2 + 3}
                        textAnchor="end"
                        fill={isCurrent ? '#FFFFFF' : '#94A3B8'}
                        fontSize="9"
                        fontWeight={isCurrent ? '700' : '500'}
                        fontFamily="monospace"
                      >
                        {scenario.shortLabel}
                      </text>
                      <rect
                        x={playbookBarChart.pad.left}
                        y={y}
                        width={playbookBarChart.w - playbookBarChart.pad.left - playbookBarChart.pad.right}
                        height={bh}
                        rx="3"
                        fill="rgba(255,255,255,0.06)"
                      />
                      <rect
                        x={playbookBarChart.pad.left}
                        y={y}
                        width={bw}
                        height={bh}
                        rx="3"
                        fill={barColor}
                        fillOpacity={isCurrent ? 0.95 : 0.45}
                        stroke={isCurrent ? '#FFFFFF' : 'none'}
                        strokeWidth={isCurrent ? 1 : 0}
                      />
                      <text
                        x={playbookBarChart.pad.left + bw + 6}
                        y={y + bh / 2 + 3}
                        fill={isCurrent ? '#FFFFFF' : '#CBD5E1'}
                        fontSize="9"
                        fontWeight="700"
                        fontFamily="monospace"
                      >
                        {stats.successPct}%
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Player Movement Roles */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                <span className="uppercase">Squad Movement Assignments</span>
                <span className="text-sky-300">
                  Fit {activeScenarioTelemetry.alignmentScore}/100
                </span>
              </div>
              {playbookGeometry.runnerPaths.map((r) => (
                <div
                  key={`role-${r.id}`}
                  onMouseEnter={() => setHoveredRunnerId(r.id)}
                  onMouseLeave={() => setHoveredRunnerId(null)}
                  className={`rounded-lg px-2.5 py-2 border transition-colors text-xs cursor-pointer ${
                    hoveredRunnerId === r.id
                      ? 'bg-white/10 border-sky-400'
                      : 'bg-white/[0.04] border-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 font-bold text-white min-w-0">
                      <span
                        className="w-4 h-4 shrink-0 rounded-full text-[10px] font-mono font-black text-[#071127] inline-flex items-center justify-center"
                        style={{ backgroundColor: r.color }}
                      >
                        {r.shirt}
                      </span>
                      <span className="truncate">{r.playerName}</span>
                      <span className="text-[10px] font-normal text-slate-400 shrink-0">
                        ({r.role})
                      </span>
                    </span>
                    <span className="text-[10px] font-mono text-slate-400 shrink-0">
                      {r.dashed ? 'Decoy/Support' : 'Primary'}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-300 mt-0.5">{r.description}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* All 54 Nations High-Density Sortable Set-Piece Ledger */}
      <div className="rounded-2xl border border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-[#0a1024] p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="text-xs font-bold text-slate-900 dark:text-white">
            All {visibleMetrics.length} Nations Set-Piece Efficiency Matrix
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
              <ArrowUpDown className="w-3 h-3" /> Sort:
            </span>
            {(
              [
                { key: 'freeKickThreat', label: 'FK Threat' },
                { key: 'cornerConversionPct', label: 'Corner Conv' },
                { key: 'aerialSuccessPct', label: 'Aerial %' },
                { key: 'xgPerCorner', label: 'xG/Corner' },
                { key: 'setPieceGoalsEst', label: 'SP Goals' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setSortKey(opt.key)}
                className={`px-2 py-1 rounded-md font-semibold cursor-pointer transition-colors ${
                  sortKey === opt.key
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                    : 'bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto max-h-[340px] overflow-y-auto rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0d1530]">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="sticky top-0 bg-slate-100 dark:bg-[#121c3d] text-[11px] font-mono text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-white/10 z-10">
              <tr>
                <th className="py-2.5 px-3">#</th>
                <th className="py-2.5 px-3">Nation</th>
                <th className="py-2.5 px-3">Primary Routine</th>
                <th className="py-2.5 px-3 text-right">Corner Conv</th>
                <th className="py-2.5 px-3 text-right">FK Threat</th>
                <th className="py-2.5 px-3 text-right">Aerial %</th>
                <th className="py-2.5 px-3 text-right">xG/C</th>
                <th className="py-2.5 px-3 text-right">SP Goals</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/8 font-mono tabular-nums">
              {visibleMetrics.map((m, idx) => {
                const isSelected = m.team.id === focusMetric.team.id;
                return (
                  <tr
                    key={`sp-row-${m.team.id}`}
                    onClick={() => setFocusTeamId(m.team.id)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-sky-50 dark:bg-sky-500/15'
                        : 'hover:bg-slate-50 dark:hover:bg-white/[0.04]'
                    }`}
                  >
                    <td className="py-2 px-3 text-slate-400">{idx + 1}</td>
                    <td className="py-2 px-3 font-sans">
                      <div className="flex items-center gap-2">
                        <NationalFlag code={m.team.code} shape="diamond" size="xs" />
                        <span className="font-bold text-slate-900 dark:text-white">
                          {m.team.name}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">
                          L{m.team.league}
                        </span>
                      </div>
                    </td>
                    <td className="py-2 px-3 font-sans text-[11px] text-slate-600 dark:text-slate-300">
                      {m.primaryPattern}
                    </td>
                    <td className="py-2 px-3 text-right font-bold text-emerald-600 dark:text-[#2FC85D]">
                      {m.cornerConversionPct}%
                    </td>
                    <td className="py-2 px-3 text-right font-bold text-rose-600 dark:text-[#F04444]">
                      {m.freeKickThreat}
                    </td>
                    <td className="py-2 px-3 text-right text-amber-600 dark:text-[#F5B800]">
                      {m.aerialSuccessPct}%
                    </td>
                    <td className="py-2 px-3 text-right text-sky-600 dark:text-sky-300">
                      {m.xgPerCorner}
                    </td>
                    <td className="py-2 px-3 text-right font-bold text-slate-900 dark:text-white">
                      {m.setPieceGoalsEst}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};


/**
 * 2. LEAGUE DYNAMICS DASHBOARD (D3 Evolution of Point Gaps & Promo/Relegation Probability Shifts)
 */
const ALL_GROUPS: GroupId[] = [
  'A1', 'A2', 'A3', 'A4',
  'B1', 'B2', 'B3', 'B4',
  'C1', 'C2', 'C3', 'C4',
  'D1', 'D2',
];

export const LeagueDynamicsD3: React.FC<{
  teams: NationalTeam[];
  fixtures: FixtureMatch[];
  onSelectNation: (teamId: string) => void;
}> = ({ teams, fixtures, onSelectNation }) => {
  const [selectedGroup, setSelectedGroup] = useState<GroupId>('A1');

  const mdDynamics = useMemo(() => {
    const groupTeams = teams.filter((t) => t.group === selectedGroup);
    const mdSnapshots = [1, 2, 3, 4, 5, 6].map((md) => {
      const upToMd = fixtures.filter((f) => f.status === 'finished' && f.matchday <= md);
      const st = calculateAllLeagueStandings(teams, upToMd)[selectedGroup] ?? [];
      const firstPts = st[0]?.points ?? 0;
      const secondPts = st[1]?.points ?? 0;
      const lastPts = st[st.length - 1]?.points ?? 0;
      return {
        md,
        rows: st,
        topTwoGap: firstPts - secondPts,
        topBottomGap: firstPts - lastPts,
      };
    });

    const teamSeries = groupTeams.map((team, idx) => {
      const tc = getNationalTeamColors(team.id);
      const points = mdSnapshots.map((snap) => {
        const rowIdx = snap.rows.findIndex((r) => r.team.id === team.id);
        const row = snap.rows[rowIdx];
        const pts = row?.points ?? 0;
        const maxPts = Math.max(1, snap.rows[0]?.points ?? 1);
        const promoOrQfProb = Math.max(
          4,
          Math.min(
            96,
            Math.round(
              (rowIdx === 0 ? 78 : rowIdx === 1 ? 52 : rowIdx === 2 ? 22 : 8) +
                (pts - maxPts) * 4 +
                (snap.md * 2)
            )
          )
        );
        const relegationProb = Math.max(
          2,
          Math.min(
            94,
            Math.round(
              (rowIdx === snap.rows.length - 1 ? 74 : rowIdx === snap.rows.length - 2 ? 36 : 10) -
                pts * 1.8
            )
          )
        );
        return {
          md: snap.md,
          points: pts,
          rank: rowIdx >= 0 ? rowIdx + 1 : idx + 1,
          promoOrQfProb,
          relegationProb,
        };
      });
      return { team, color: tc.chart || tc.accent || '#38BDF8', points };
    });

    return { mdSnapshots, teamSeries };
  }, [teams, fixtures, selectedGroup]);

  // D3 Scales for Gap Evolution (440x240) and Probability Shifts (440x240)
  const d3Chart = useMemo(() => {
    const w = 460;
    const h = 240;
    const pad = { top: 20, right: 20, bottom: 32, left: 42 };
    const xScale = d3.scaleLinear().domain([1, 6]).range([pad.left, w - pad.right]);
    const yGapScale = d3.scaleLinear().domain([0, 16]).range([h - pad.bottom, pad.top]);
    const yProbScale = d3.scaleLinear().domain([0, 100]).range([h - pad.bottom, pad.top]);

    const gapTopTwoLine =
      d3
        .line<(typeof mdDynamics.mdSnapshots)[number]>()
        .x((d) => xScale(d.md))
        .y((d) => yGapScale(d.topTwoGap))
        .curve(d3.curveMonotoneX)(mdDynamics.mdSnapshots) ?? '';

    const gapSpreadArea =
      d3
        .area<(typeof mdDynamics.mdSnapshots)[number]>()
        .x((d) => xScale(d.md))
        .y0(yGapScale(0))
        .y1((d) => yGapScale(d.topBottomGap))
        .curve(d3.curveMonotoneX)(mdDynamics.mdSnapshots) ?? '';

    const gapSpreadLine =
      d3
        .line<(typeof mdDynamics.mdSnapshots)[number]>()
        .x((d) => xScale(d.md))
        .y((d) => yGapScale(d.topBottomGap))
        .curve(d3.curveMonotoneX)(mdDynamics.mdSnapshots) ?? '';

    const probLineGen = d3
      .line<{ md: number; promoOrQfProb: number }>()
      .x((d) => xScale(d.md))
      .y((d) => yProbScale(d.promoOrQfProb))
      .curve(d3.curveMonotoneX);

    return {
      w,
      h,
      pad,
      xScale,
      yGapScale,
      yProbScale,
      gapTopTwoLine,
      gapSpreadArea,
      gapSpreadLine,
      probLineGen,
    };
  }, [mdDynamics]);

  const finalSnap = mdDynamics.mdSnapshots[mdDynamics.mdSnapshots.length - 1];

  return (
    <div data-testid="league-dynamics-d3" className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <TrendingUp className="w-5 h-5 text-blue-600 dark:text-sky-300" />
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              22. League Dynamics · Competitiveness Evolution (D3)
            </h2>
            <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-sky-500/15 text-blue-700 dark:text-sky-300 font-bold">
              MD1–MD6 · SIMULATED PROBABILITY MODEL
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            D3 multi-series tracking of 1st-vs-2nd point gaps, full group spread, and promotion / quarter-final probability shifts over the 2026–27 phase.
          </p>
        </div>

        <div className="flex flex-wrap gap-1">
          {ALL_GROUPS.map((gid) => (
            <button
              key={gid}
              type="button"
              onClick={() => setSelectedGroup(gid)}
              className={`px-2.5 py-1 rounded-lg font-mono text-xs font-bold cursor-pointer ${
                selectedGroup === gid
                  ? 'unl-active-tab text-white'
                  : 'bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-300'
              }`}
            >
              {gid}
            </button>
          ))}
        </div>
      </div>

      {/* D3 Two-Panel Competitiveness Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Chart 1: Point Gaps Evolution */}
        <div className="rounded-2xl border border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-[#0a1024] p-4 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-900 dark:text-white">
              Group {selectedGroup} · Point Gap Evolution (MD1–MD6)
            </span>
            <span className="font-mono text-[10px] text-amber-600 dark:text-[#F5B800] font-bold">
              Final Gap: 1st–2nd ({finalSnap?.topTwoGap ?? 0} pts) · Spread ({finalSnap?.topBottomGap ?? 0} pts)
            </span>
          </div>

          <svg viewBox={`0 0 ${d3Chart.w} ${d3Chart.h}`} className="w-full h-auto block">
            {[0, 4, 8, 12, 16].map((yv) => {
              const y = d3Chart.yGapScale(yv);
              return (
                <g key={`gap-y-${yv}`}>
                  <line
                    x1={d3Chart.pad.left}
                    y1={y}
                    x2={d3Chart.w - d3Chart.pad.right}
                    y2={y}
                    stroke="var(--unl-svg-grid)"
                    strokeDasharray="3 3"
                  />
                  <text x={d3Chart.pad.left - 8} y={y + 3} textAnchor="end" fill="var(--unl-svg-muted)" fontSize="10">
                    {yv}p
                  </text>
                </g>
              );
            })}
            {[1, 2, 3, 4, 5, 6].map((md) => (
              <text
                key={`gap-x-${md}`}
                x={d3Chart.xScale(md)}
                y={d3Chart.h - 10}
                textAnchor="middle"
                fill="var(--unl-svg-muted)"
                fontSize="10"
                fontWeight="700"
              >
                MD{md}
              </text>
            ))}

            <path d={d3Chart.gapSpreadArea} fill="#38BDF8" fillOpacity={0.16} />
            <path d={d3Chart.gapSpreadLine} fill="none" stroke="#38BDF8" strokeWidth="2.5" />
            <path d={d3Chart.gapTopTwoLine} fill="none" stroke="#F5B800" strokeWidth="2.8" />

            {mdDynamics.mdSnapshots.map((s) => (
              <g key={`gap-pt-${s.md}`}>
                <circle cx={d3Chart.xScale(s.md)} cy={d3Chart.yGapScale(s.topBottomGap)} r="4" fill="#38BDF8" stroke="#fff" strokeWidth="1" />
                <circle cx={d3Chart.xScale(s.md)} cy={d3Chart.yGapScale(s.topTwoGap)} r="4" fill="#F5B800" stroke="#fff" strokeWidth="1" />
              </g>
            ))}
          </svg>

          <div className="flex items-center justify-center gap-5 text-[11px] font-mono text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-1 bg-[#38BDF8] rounded" /> Top–Bottom Group Spread
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-1 bg-[#F5B800] rounded" /> 1st vs 2nd Gap
            </span>
          </div>
        </div>

        {/* Chart 2: Promotion / Quarter-Final Probability Shifts */}
        <div className="rounded-2xl border border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-[#0a1024] p-4 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-900 dark:text-white">
              {selectedGroup.startsWith('A') ? 'Quarter-Final' : 'Promotion'} Probability Shifts (MD1–MD6)
            </span>
            <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
              Model Probability %
            </span>
          </div>

          <svg viewBox={`0 0 ${d3Chart.w} ${d3Chart.h}`} className="w-full h-auto block">
            {[0, 25, 50, 75, 100].map((yv) => {
              const y = d3Chart.yProbScale(yv);
              return (
                <g key={`pr-y-${yv}`}>
                  <line
                    x1={d3Chart.pad.left}
                    y1={y}
                    x2={d3Chart.w - d3Chart.pad.right}
                    y2={y}
                    stroke="var(--unl-svg-grid)"
                    strokeDasharray="3 3"
                  />
                  <text x={d3Chart.pad.left - 8} y={y + 3} textAnchor="end" fill="var(--unl-svg-muted)" fontSize="10">
                    {yv}%
                  </text>
                </g>
              );
            })}
            {[1, 2, 3, 4, 5, 6].map((md) => (
              <text
                key={`pr-x-${md}`}
                x={d3Chart.xScale(md)}
                y={d3Chart.h - 10}
                textAnchor="middle"
                fill="var(--unl-svg-muted)"
                fontSize="10"
                fontWeight="700"
              >
                MD{md}
              </text>
            ))}

            {mdDynamics.teamSeries.map((series) => (
              <g key={`prob-line-${series.team.id}`}>
                <path
                  d={d3Chart.probLineGen(series.points) ?? ''}
                  fill="none"
                  stroke={series.color}
                  strokeWidth="2.6"
                />
                {series.points.map((pt) => (
                  <circle
                    key={`${series.team.id}-md${pt.md}`}
                    cx={d3Chart.xScale(pt.md)}
                    cy={d3Chart.yProbScale(pt.promoOrQfProb)}
                    r="3.8"
                    fill={series.color}
                    stroke="#FFFFFF"
                    strokeWidth="1"
                  />
                ))}
              </g>
            ))}
          </svg>

          <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] font-mono">
            {mdDynamics.teamSeries.map((s) => {
              const lastPt = s.points[s.points.length - 1];
              return (
                <button
                  key={`leg-${s.team.id}`}
                  type="button"
                  onClick={() => onSelectNation(s.team.id)}
                  className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-200 hover:underline cursor-pointer"
                >
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                  <span className="font-bold">{s.team.code}</span>
                  <span className="text-slate-500 dark:text-slate-400">
                    ({lastPt?.promoOrQfProb ?? 0}%)
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Group MD6 Final Probability & Relegation Risk Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {mdDynamics.teamSeries.map((s) => {
          const firstPt = s.points[0];
          const lastPt = s.points[s.points.length - 1];
          const shift = (lastPt?.promoOrQfProb ?? 0) - (firstPt?.promoOrQfProb ?? 0);
          return (
            <button
              key={`dyn-card-${s.team.id}`}
              type="button"
              onClick={() => onSelectNation(s.team.id)}
              className="text-left rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 p-3.5 space-y-2 hover:border-sky-400 cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 font-bold text-slate-900 dark:text-white text-xs">
                  <NationalFlag code={s.team.code} shape="diamond" size="xs" />
                  <span>{s.team.name}</span>
                </span>
                <span className="font-mono text-[10px] font-bold text-slate-500">
                  #{lastPt?.rank} · {lastPt?.points} PTS
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                <span className="text-emerald-600 dark:text-[#2FC85D] font-bold">
                  {selectedGroup.startsWith('A') ? 'QF' : 'Promo'}: {lastPt?.promoOrQfProb}%
                </span>
                <span className={shift >= 0 ? 'text-sky-500' : 'text-rose-500'}>
                  {shift >= 0 ? `+${shift}%` : `${shift}%`} shift
                </span>
              </div>
              <div className="text-[10px] font-mono text-rose-600 dark:text-rose-400 tabular-nums">
                Relegation / PO Risk: {lastPt?.relegationProb}%
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
