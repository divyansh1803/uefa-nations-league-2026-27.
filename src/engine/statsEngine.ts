import { INTERNATIONAL_RIVALRIES } from '../data/history';
import { NATIONAL_CAPTAINS } from '../data/nationalCaptains';
import { NATIONAL_TEAMS } from '../data/nationalTeams';
import {
  FixtureMatch,
  GroupId,
  KnockoutTie,
  LeagueId,
  NationalTeam,
  PlayoffTie,
  SimulatedCycleTrophy,
} from '../types/competition';

export type DisciplinarySortOrder =
  | 'redCardsAsc'
  | 'redCardsDesc'
  | 'disciplinePointsAsc'
  | 'disciplinePointsDesc'
  | 'yellowCardsAsc'
  | 'yellowCardsDesc';

export interface DisciplinaryStatsOptions {
  leagueFilter?: 'ALL' | LeagueId;
  sortBy?: DisciplinarySortOrder;
  includeUnplayed?: boolean;
}

export interface NationDisciplinaryStat {
  teamId: string;
  teamCode: string;
  teamName: string;
  league: LeagueId;
  group: GroupId | string;
  fifaRank: number;
  matchesPlayed: number;
  yellowCards: number;
  redCards: number;
  totalCards: number;
  disciplinePoints: number;
  redCardsPerMatch: number;
  cardsPerMatch: number;
}

interface DisciplinaryAccumulator {
  teamId: string;
  teamCode: string;
  teamName: string;
  league: LeagueId;
  group: GroupId | string;
  fifaRank: number;
  matchesPlayed: number;
  yellowCards: number;
  redCards: number;
}

const DEFAULT_TEAM_BY_ID = new Map(NATIONAL_TEAMS.map((team) => [team.id, team]));

function createAccumulator(team: NationalTeam): DisciplinaryAccumulator {
  return {
    teamId: team.id,
    teamCode: team.code,
    teamName: team.name,
    league: team.league,
    group: team.group,
    fifaRank: team.fifaRank,
    matchesPlayed: 0,
    yellowCards: 0,
    redCards: 0,
  };
}

function createFallbackAccumulator(teamId: string, league: LeagueId, group: string): DisciplinaryAccumulator {
  const known = DEFAULT_TEAM_BY_ID.get(teamId);
  if (known) {
    return createAccumulator(known);
  }
  return {
    teamId,
    teamCode: teamId.slice(0, 3).toUpperCase(),
    teamName: teamId.toUpperCase(),
    league,
    group,
    fifaRank: 99,
    matchesPlayed: 0,
    yellowCards: 0,
    redCards: 0,
  };
}

function compareDisciplinaryRows(
  a: NationDisciplinaryStat,
  b: NationDisciplinaryStat,
  sortBy: DisciplinarySortOrder
): number {
  switch (sortBy) {
    case 'redCardsDesc':
      return (
        b.redCards - a.redCards ||
        b.yellowCards - a.yellowCards ||
        b.disciplinePoints - a.disciplinePoints ||
        a.fifaRank - b.fifaRank ||
        a.teamName.localeCompare(b.teamName)
      );
    case 'disciplinePointsAsc':
      return (
        a.disciplinePoints - b.disciplinePoints ||
        a.redCards - b.redCards ||
        a.yellowCards - b.yellowCards ||
        b.matchesPlayed - a.matchesPlayed ||
        a.fifaRank - b.fifaRank ||
        a.teamName.localeCompare(b.teamName)
      );
    case 'disciplinePointsDesc':
      return (
        b.disciplinePoints - a.disciplinePoints ||
        b.redCards - a.redCards ||
        b.yellowCards - a.yellowCards ||
        a.fifaRank - b.fifaRank ||
        a.teamName.localeCompare(b.teamName)
      );
    case 'yellowCardsAsc':
      return (
        a.yellowCards - b.yellowCards ||
        a.redCards - b.redCards ||
        b.matchesPlayed - a.matchesPlayed ||
        a.fifaRank - b.fifaRank ||
        a.teamName.localeCompare(b.teamName)
      );
    case 'yellowCardsDesc':
      return (
        b.yellowCards - a.yellowCards ||
        b.redCards - a.redCards ||
        a.fifaRank - b.fifaRank ||
        a.teamName.localeCompare(b.teamName)
      );
    case 'redCardsAsc':
    default:
      return (
        a.redCards - b.redCards ||
        a.yellowCards - b.yellowCards ||
        a.disciplinePoints - b.disciplinePoints ||
        b.matchesPlayed - a.matchesPlayed ||
        a.fifaRank - b.fifaRank ||
        a.teamName.localeCompare(b.teamName)
      );
  }
}

/**
 * Aggregates yellow and red cards per nation from finished fixture statistics
 * and returns a deterministically sorted disciplinary leaderboard.
 */
export function disciplinaryStats(
  fixtures: FixtureMatch[],
  teams?: NationalTeam[],
  options: DisciplinaryStatsOptions = {}
): NationDisciplinaryStat[] {
  const {
    leagueFilter = 'ALL',
    sortBy = 'redCardsAsc',
    includeUnplayed = Boolean(teams && teams.length > 0),
  } = options;

  const accumulators = new Map<string, DisciplinaryAccumulator>();

  if (teams) {
    for (const team of teams) {
      accumulators.set(team.id, createAccumulator(team));
    }
  }

  for (const fx of fixtures) {
    if (fx.status !== 'finished') continue;

    let homeAcc = accumulators.get(fx.homeTeamId);
    if (!homeAcc && !teams) {
      homeAcc = createFallbackAccumulator(fx.homeTeamId, fx.league, fx.group);
      accumulators.set(fx.homeTeamId, homeAcc);
    }

    let awayAcc = accumulators.get(fx.awayTeamId);
    if (!awayAcc && !teams) {
      awayAcc = createFallbackAccumulator(fx.awayTeamId, fx.league, fx.group);
      accumulators.set(fx.awayTeamId, awayAcc);
    }

    if (homeAcc) {
      homeAcc.matchesPlayed += 1;
      if (fx.stats) {
        homeAcc.yellowCards += fx.stats.homeYellowCards;
        homeAcc.redCards += fx.stats.homeRedCards;
      }
    }

    if (awayAcc) {
      awayAcc.matchesPlayed += 1;
      if (fx.stats) {
        awayAcc.yellowCards += fx.stats.awayYellowCards;
        awayAcc.redCards += fx.stats.awayRedCards;
      }
    }
  }

  const rows: NationDisciplinaryStat[] = [];
  for (const acc of accumulators.values()) {
    if (leagueFilter !== 'ALL' && acc.league !== leagueFilter) continue;
    if (!includeUnplayed && acc.matchesPlayed === 0) continue;

    const totalCards = acc.yellowCards + acc.redCards;
    const disciplinePoints = acc.yellowCards + acc.redCards * 3;
    rows.push({
      teamId: acc.teamId,
      teamCode: acc.teamCode,
      teamName: acc.teamName,
      league: acc.league,
      group: acc.group,
      fifaRank: acc.fifaRank,
      matchesPlayed: acc.matchesPlayed,
      yellowCards: acc.yellowCards,
      redCards: acc.redCards,
      totalCards,
      disciplinePoints,
      redCardsPerMatch:
        acc.matchesPlayed > 0 ? Number((acc.redCards / acc.matchesPlayed).toFixed(2)) : 0,
      cardsPerMatch:
        acc.matchesPlayed > 0 ? Number((totalCards / acc.matchesPlayed).toFixed(2)) : 0,
    });
  }

  return rows.sort((a, b) => compareDisciplinaryRows(a, b, sortBy));
}

export type StreakResult = 'W' | 'D' | 'L';

export interface NationStreakStat {
  teamId: string;
  teamCode: string;
  teamName: string;
  league: LeagueId;
  group: GroupId | string;
  matchesPlayed: number;
  wins: number;
  draws: number;
  losses: number;
  currentStreakType: StreakResult | 'NONE';
  currentStreakCount: number;
  currentUnbeatenRun: number;
  longestUnbeatenRun: number;
  longestWinRun: number;
  recentSequence: StreakResult[];
}

export interface NationStreaksSummary {
  rows: NationStreakStat[];
  longestActiveUnbeatenRun: number;
  longestActiveUnbeatenTeams: NationStreakStat[];
}

/**
 * Computes active Winning/Drawing/Losing streaks and active/best unbeaten runs
 * across all participating nations sorted chronologically by match date & matchday.
 */
export function computeNationStreaks(
  fixtures: FixtureMatch[],
  teams: NationalTeam[] = NATIONAL_TEAMS,
  leagueFilter: 'ALL' | LeagueId = 'ALL'
): NationStreaksSummary {
  const ordered = [...fixtures]
    .filter(
      (f) => f.status === 'finished' && f.homeScore !== null && f.awayScore !== null
    )
    .sort((a, b) => a.date.localeCompare(b.date) || a.matchday - b.matchday);

  const historyByTeam = new Map<string, StreakResult[]>();
  for (const team of teams) {
    historyByTeam.set(team.id, []);
  }

  for (const fx of ordered) {
    if (fx.homeScore === null || fx.awayScore === null) continue;
    const homeSeq = historyByTeam.get(fx.homeTeamId) ?? [];
    const awaySeq = historyByTeam.get(fx.awayTeamId) ?? [];

    if (fx.homeScore > fx.awayScore) {
      homeSeq.push('W');
      awaySeq.push('L');
    } else if (fx.homeScore < fx.awayScore) {
      homeSeq.push('L');
      awaySeq.push('W');
    } else {
      homeSeq.push('D');
      awaySeq.push('D');
    }

    historyByTeam.set(fx.homeTeamId, homeSeq);
    historyByTeam.set(fx.awayTeamId, awaySeq);
  }

  const rows: NationStreakStat[] = teams
    .filter((team) => (leagueFilter === 'ALL' ? true : team.league === leagueFilter))
    .map((team) => {
      const seq = historyByTeam.get(team.id) ?? [];
      let wins = 0;
      let draws = 0;
      let losses = 0;
      let runningUnbeaten = 0;
      let longestUnbeatenRun = 0;
      let runningWins = 0;
      let longestWinRun = 0;

      for (const res of seq) {
        if (res === 'W') {
          wins += 1;
          runningUnbeaten += 1;
          runningWins += 1;
          longestUnbeatenRun = Math.max(longestUnbeatenRun, runningUnbeaten);
          longestWinRun = Math.max(longestWinRun, runningWins);
        } else if (res === 'D') {
          draws += 1;
          runningUnbeaten += 1;
          runningWins = 0;
          longestUnbeatenRun = Math.max(longestUnbeatenRun, runningUnbeaten);
        } else {
          losses += 1;
          runningUnbeaten = 0;
          runningWins = 0;
        }
      }

      const currentStreakType: StreakResult | 'NONE' =
        seq.length > 0 ? seq[seq.length - 1] : 'NONE';
      let currentStreakCount = 0;
      for (let i = seq.length - 1; i >= 0; i--) {
        if (seq[i] === currentStreakType) {
          currentStreakCount += 1;
        } else {
          break;
        }
      }

      let currentUnbeatenRun = 0;
      for (let i = seq.length - 1; i >= 0; i--) {
        if (seq[i] === 'W' || seq[i] === 'D') {
          currentUnbeatenRun += 1;
        } else {
          break;
        }
      }

      return {
        teamId: team.id,
        teamCode: team.code,
        teamName: team.name,
        league: team.league,
        group: team.group,
        matchesPlayed: seq.length,
        wins,
        draws,
        losses,
        currentStreakType,
        currentStreakCount,
        currentUnbeatenRun,
        longestUnbeatenRun,
        longestWinRun,
        recentSequence: seq.slice(-6),
      };
    })
    .sort(
      (a, b) =>
        b.currentUnbeatenRun - a.currentUnbeatenRun ||
        b.currentStreakCount - a.currentStreakCount ||
        b.wins - a.wins ||
        a.teamName.localeCompare(b.teamName)
    );

  const longestActiveUnbeatenRun = rows.reduce(
    (max, row) => Math.max(max, row.currentUnbeatenRun),
    0
  );
  const longestActiveUnbeatenTeams =
    longestActiveUnbeatenRun > 0
      ? rows.filter((row) => row.currentUnbeatenRun === longestActiveUnbeatenRun)
      : [];

  return {
    rows,
    longestActiveUnbeatenRun,
    longestActiveUnbeatenTeams,
  };
}

export type PitchZoneId = 'all' | 'defensive' | 'midfield' | 'attacking';

export interface PitchZoneChannelMetrics {
  leftPct: number;
  centerPct: number;
  rightPct: number;
}

export interface PitchZoneDetail {
  zone: Exclude<PitchZoneId, 'all'>;
  label: string;
  possessionSharePct: number;
  touchesEstimate: number;
  passCompletionPct: number;
  progressiveActions: number;
  ballRecoveries: number;
  expectedThreat: number;
  zoneEntries: number;
  channels: PitchZoneChannelMetrics;
}

export interface PitchZoneTelemetry {
  teamId: string;
  teamName: string;
  totalPossessionPct: number;
  totalTouchesEstimate: number;
  defensivePct: number;
  midfieldPct: number;
  attackingPct: number;
  totalSumPct: 100;
  zones: Record<Exclude<PitchZoneId, 'all'>, PitchZoneDetail>;
}

/**
 * Computes territorial pitch-zone possession intensity split across
 * Defensive, Midfield, and Attacking thirds with exact 100% reconciliation
 * (defensivePct + midfieldPct + attackingPct === 100) and exact touch/channel sums.
 */
export function computePitchZoneTelemetry(
  team: NationalTeam,
  fixture?: FixtureMatch | null
): PitchZoneTelemetry {
  let matchPossession = team.tactical.possession * 0.62 + 18;
  let xgBoost = 0;
  let shotVolumeBoost = 0;
  if (fixture?.stats) {
    if (fixture.homeTeamId === team.id) {
      matchPossession = fixture.stats.homePossession;
      xgBoost = (fixture.stats.homeXg - 1.3) * 4.5;
      shotVolumeBoost = (fixture.stats.homeShots - 11) * 0.55;
    } else if (fixture.awayTeamId === team.id) {
      matchPossession = fixture.stats.awayPossession;
      xgBoost = (fixture.stats.awayXg - 1.3) * 4.5;
      shotVolumeBoost = (fixture.stats.awayShots - 11) * 0.55;
    }
  }
  const totalPossessionPct = Math.max(28, Math.min(76, Math.round(matchPossession)));

  // Raw weights from team tactical profile + fixture stats
  const rawDef = Math.max(
    18,
    108 - team.tactical.pressing * 0.45 + (team.tactical.defense - 72) * 0.3 - xgBoost * 0.45
  );
  const rawMid = Math.max(
    24,
    38 + (team.tactical.midfield - 70) * 0.55 + (team.tactical.possession - 70) * 0.35
  );
  const rawAtt = Math.max(
    16,
    22 +
      (team.tactical.attack - 70) * 0.6 +
      (team.tactical.pressing - 70) * 0.25 +
      xgBoost * 0.65 +
      shotVolumeBoost * 0.6
  );

  const rawSum = rawDef + rawMid + rawAtt;
  const defFloat = (rawDef / rawSum) * 100;
  const midFloat = (rawMid / rawSum) * 100;

  const defensivePct = Math.max(15, Math.min(48, Math.round(defFloat)));
  const midfieldPct = Math.max(28, Math.min(54, Math.round(midFloat)));
  const attackingPct = 100 - defensivePct - midfieldPct;

  const splitChannels = (
    seedOffset: number,
    attackBias: number
  ): PitchZoneChannelMetrics => {
    const leftRaw = 31 + ((team.eloRating + seedOffset) % 7) - 3;
    const centerRaw = 37 + Math.round(attackBias) + ((team.tactical.midfield + seedOffset) % 5) - 2;
    const leftPct = Math.max(22, Math.min(44, leftRaw));
    const centerPct = Math.max(24, Math.min(48, centerRaw));
    const rightPct = 100 - leftPct - centerPct;
    return { leftPct, centerPct, rightPct };
  };

  const totalTouchesEstimate = Math.round(totalPossessionPct * 11.4);
  const defTouches = Math.round((totalTouchesEstimate * defensivePct) / 100);
  const midTouches = Math.round((totalTouchesEstimate * midfieldPct) / 100);
  const attTouches = Math.max(0, totalTouchesEstimate - defTouches - midTouches);

  const passBase = fixture?.stats
    ? fixture.homeTeamId === team.id
      ? fixture.stats.homePassAcc
      : fixture.awayTeamId === team.id
      ? fixture.stats.awayPassAcc
      : Math.round(74 + team.tactical.possession * 0.18)
    : Math.round(74 + team.tactical.possession * 0.18);

  const zones: Record<Exclude<PitchZoneId, 'all'>, PitchZoneDetail> = {
    defensive: {
      zone: 'defensive',
      label: 'Defensive Third',
      possessionSharePct: defensivePct,
      touchesEstimate: defTouches,
      passCompletionPct: Math.min(96, Math.max(70, passBase + 5)),
      progressiveActions: Math.round(14 + team.tactical.defense * 0.22),
      ballRecoveries: Math.round(18 + team.tactical.defense * 0.26),
      expectedThreat: Number((0.18 + (team.tactical.defense - 65) * 0.008).toFixed(2)),
      zoneEntries: Math.round(16 + defensivePct * 0.7),
      channels: splitChannels(3, 2),
    },
    midfield: {
      zone: 'midfield',
      label: 'Midfield Third',
      possessionSharePct: midfieldPct,
      touchesEstimate: midTouches,
      passCompletionPct: Math.min(94, Math.max(66, passBase)),
      progressiveActions: Math.round(24 + team.tactical.midfield * 0.34),
      ballRecoveries: Math.round(16 + team.tactical.pressing * 0.32),
      expectedThreat: Number((0.46 + (team.tactical.midfield - 65) * 0.014).toFixed(2)),
      zoneEntries: Math.round(28 + midfieldPct * 0.9),
      channels: splitChannels(7, 4),
    },
    attacking: {
      zone: 'attacking',
      label: 'Attacking Third',
      possessionSharePct: attackingPct,
      touchesEstimate: attTouches,
      passCompletionPct: Math.min(89, Math.max(58, passBase - 7)),
      progressiveActions: Math.round(19 + team.tactical.attack * 0.36),
      ballRecoveries: Math.round(6 + team.tactical.pressing * 0.18),
      expectedThreat: Number(
        Math.max(0.25, 0.72 + (team.tactical.attack - 68) * 0.022 + xgBoost * 0.04).toFixed(2)
      ),
      zoneEntries: Math.round(18 + attackingPct * 1.15 + Math.max(0, shotVolumeBoost)),
      channels: splitChannels(11, 1),
    },
  };

  return {
    teamId: team.id,
    teamName: team.name,
    totalPossessionPct,
    totalTouchesEstimate,
    defensivePct,
    midfieldPct,
    attackingPct,
    totalSumPct: 100,
    zones,
  };
}

export interface PitchDensityPoint {
  x: number; // 4..96 in SVG pitch space
  y: number; // 4..58 in SVG pitch space
  weight: number;
  zone: Exclude<PitchZoneId, 'all'>;
}

/**
 * Generates deterministic spatial possession touch points across the pitch (100x62 viewBox)
 * shaped by team tactical ratings (attack, midfield, defense, pressing, possession)
 * and fixture statistics so D3 contourDensity renders realistic match heatmaps.
 */
export function generateD3PitchDensityField(
  team: NationalTeam,
  telemetry: PitchZoneTelemetry,
  fixture?: FixtureMatch | null
): PitchDensityPoint[] {
  const points: PitchDensityPoint[] = [];
  let seed = team.eloRating * 17 + team.tactical.attack * 31 + team.tactical.midfield * 13;
  if (fixture) {
    for (let i = 0; i < fixture.id.length; i += 1) {
      seed += fixture.id.charCodeAt(i) * (i + 3);
    }
    if (fixture.stats) {
      seed += Math.round(fixture.stats.homePossession * 7 + fixture.stats.awayXg * 19);
    }
  }

  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const gaussianRand = () => {
    const u1 = Math.max(1e-6, nextRand());
    const u2 = nextRand();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  };

  const emitCluster = (
    zone: Exclude<PitchZoneId, 'all'>,
    cx: number,
    cy: number,
    spreadX: number,
    spreadY: number,
    count: number,
    weight: number
  ) => {
    const xMin = zone === 'defensive' ? 6 : zone === 'midfield' ? 35.5 : 66.5;
    const xMax = zone === 'defensive' ? 33.8 : zone === 'midfield' ? 64.5 : 94;
    for (let i = 0; i < count; i += 1) {
      const px = Math.max(xMin, Math.min(xMax, cx + gaussianRand() * spreadX));
      const py = Math.max(6, Math.min(56, cy + gaussianRand() * spreadY));
      points.push({ x: px, y: py, weight, zone });
    }
  };

  const defDetail = telemetry.zones.defensive;
  const midDetail = telemetry.zones.midfield;
  const attDetail = telemetry.zones.attacking;

  const defCount = Math.round(defDetail.possessionSharePct * 1.8);
  const midCount = Math.round(midDetail.possessionSharePct * 2.1);
  const attCount = Math.round(attDetail.possessionSharePct * 2.2);

  // Defensive clusters (GK build-up + left/right CB lanes)
  emitCluster('defensive', 13, 31, 4.5, 8, Math.round(defCount * 0.34), 0.9);
  emitCluster('defensive', 25, 19, 5.5, 7, Math.round(defCount * 0.33 * (defDetail.channels.leftPct / 33)), 1.0);
  emitCluster('defensive', 25, 43, 5.5, 7, Math.round(defCount * 0.33 * (defDetail.channels.rightPct / 33)), 1.0);

  // Midfield clusters (central pivot + left/right half-spaces)
  emitCluster('midfield', 49, 31, 6.5, 7.5, Math.round(midCount * 0.44 * (midDetail.channels.centerPct / 37)), 1.25);
  emitCluster('midfield', 48, 14, 7.0, 6.0, Math.round(midCount * 0.28 * (midDetail.channels.leftPct / 32)), 1.05);
  emitCluster('midfield', 50, 48, 7.0, 6.0, Math.round(midCount * 0.28 * (midDetail.channels.rightPct / 32)), 1.05);

  // Attacking clusters (wide wing threats + Zone 14 / penalty box)
  const attIntensity = 1 + (team.tactical.attack - 75) * 0.015;
  emitCluster('attacking', 77, 13, 6.5, 5.5, Math.round(attCount * 0.28 * (attDetail.channels.leftPct / 32)), 1.2 * attIntensity);
  emitCluster('attacking', 84, 31, 5.5, 6.5, Math.round(attCount * 0.44 * (attDetail.channels.centerPct / 37)), 1.45 * attIntensity);
  emitCluster('attacking', 77, 49, 6.5, 5.5, Math.round(attCount * 0.28 * (attDetail.channels.rightPct / 32)), 1.2 * attIntensity);

  return points;
}

export interface CaptaincyLeagueStabilityRow {
  league: LeagueId;
  label: string;
  totalTeams: number;
  regularCount: number;
  standInCount: number;
  matchdayOtherCount: number;
  alternateTotal: number;
  stabilityPct: number;
  standInPct: number;
  matchdayOtherPct: number;
  alternatePct: number;
}

export interface CaptaincyStabilitySummary {
  leagues: CaptaincyLeagueStabilityRow[];
  totalTeams: number;
  overallStabilityPct: number;
  mostStableLeague: CaptaincyLeagueStabilityRow;
  highestRotationLeague: CaptaincyLeagueStabilityRow;
}

export function computeCaptaincyStabilityByLeague(
  captains: ReadonlyArray<{
    league: LeagueId;
    matchdayCaptainStatus?: 'Regular captain' | 'Stand-in' | 'Matchday captain' | 'Senior captain in XI' | null;
  }>
): CaptaincyStabilitySummary {
  const order: LeagueId[] = ['A', 'B', 'C', 'D'];
  const counts: Record<
    LeagueId,
    { total: number; regular: number; standIn: number; matchdayOther: number }
  > = {
    A: { total: 0, regular: 0, standIn: 0, matchdayOther: 0 },
    B: { total: 0, regular: 0, standIn: 0, matchdayOther: 0 },
    C: { total: 0, regular: 0, standIn: 0, matchdayOther: 0 },
    D: { total: 0, regular: 0, standIn: 0, matchdayOther: 0 },
  };

  for (const c of captains) {
    const bucket = counts[c.league];
    if (!bucket) continue;
    bucket.total += 1;
    const st = c.matchdayCaptainStatus ?? 'Regular captain';
    if (st === 'Regular captain') {
      bucket.regular += 1;
    } else if (st === 'Stand-in') {
      bucket.standIn += 1;
    } else {
      bucket.matchdayOther += 1;
    }
  }

  const leagues: CaptaincyLeagueStabilityRow[] = order.map((lg) => {
    const b = counts[lg];
    const total = Math.max(1, b.total);
    const alternateTotal = b.standIn + b.matchdayOther;
    const stabilityPct = b.total > 0 ? Math.round((b.regular / total) * 100) : 0;
    const standInPct = b.total > 0 ? Math.round((b.standIn / total) * 100) : 0;
    const alternatePct = b.total > 0 ? 100 - stabilityPct : 0;
    const matchdayOtherPct = Math.max(0, alternatePct - standInPct);

    return {
      league: lg,
      label: `League ${lg}`,
      totalTeams: b.total,
      regularCount: b.regular,
      standInCount: b.standIn,
      matchdayOtherCount: b.matchdayOther,
      alternateTotal,
      stabilityPct,
      standInPct,
      matchdayOtherPct,
      alternatePct,
    };
  });

  const totalTeams = leagues.reduce((s, r) => s + r.totalTeams, 0);
  const totalRegular = leagues.reduce((s, r) => s + r.regularCount, 0);
  const overallStabilityPct =
    totalTeams > 0 ? Math.round((totalRegular / totalTeams) * 100) : 0;

  const mostStableLeague = [...leagues].sort(
    (a, b) => b.stabilityPct - a.stabilityPct || b.regularCount - a.regularCount
  )[0];
  const highestRotationLeague = [...leagues].sort(
    (a, b) => b.alternatePct - a.alternatePct || b.standInCount - a.standInCount
  )[0];

  return {
    leagues,
    totalTeams,
    overallStabilityPct,
    mostStableLeague,
    highestRotationLeague,
  };
}

export interface EliteMatchdayForecast {
  homeWinPct: number;
  drawPct: number;
  awayWinPct: number;
  expectedHomeGoals: number;
  expectedAwayGoals: number;
  homeHistoricalWinPct: number;
  awayHistoricalWinPct: number;
  homeFormString: string;
  awayFormString: string;
  modelEdgeLabel: string;
}

function parseAllTimeWinPct(record: string, fallbackPct: number): number {
  const m = record.match(/(\d+)W-(\d+)D-(\d+)L/);
  if (!m) return fallbackPct;
  const w = Number(m[1]);
  const d = Number(m[2]);
  const l = Number(m[3]);
  const total = w + d + l;
  return total > 0 ? Math.round((w / total) * 100) : fallbackPct;
}

function summarizeRecentRun(
  teamId: string,
  fixtures: FixtureMatch[]
): { ppg: number; gdPerMatch: number; formString: string; played: number } {
  const played = fixtures
    .filter(
      (f) =>
        f.status === 'finished' &&
        f.homeScore !== null &&
        f.awayScore !== null &&
        (f.homeTeamId === teamId || f.awayTeamId === teamId)
    )
    .sort((a, b) => a.date.localeCompare(b.date) || a.matchday - b.matchday);

  if (played.length === 0) {
    return { ppg: 1.4, gdPerMatch: 0, formString: '—', played: 0 };
  }

  let pts = 0;
  let gd = 0;
  const chars: string[] = [];
  for (const fx of played) {
    const isHome = fx.homeTeamId === teamId;
    const gf = isHome ? (fx.homeScore ?? 0) : (fx.awayScore ?? 0);
    const ga = isHome ? (fx.awayScore ?? 0) : (fx.homeScore ?? 0);
    gd += gf - ga;
    if (gf > ga) {
      pts += 3;
      chars.push('W');
    } else if (gf === ga) {
      pts += 1;
      chars.push('D');
    } else {
      chars.push('L');
    }
  }

  return {
    ppg: pts / played.length,
    gdPerMatch: gd / played.length,
    formString: chars.slice(-5).join(''),
    played: played.length,
  };
}

/**
 * Computes an enriched Win / Draw / Away probability bar (exact 100% sum)
 * blending Elo ratings, historical UNL win records across the 54 nations,
 * and current 2026-27 tournament form.
 */
export function computeEliteForecastProbabilities(
  home: NationalTeam,
  away: NationalTeam,
  fixtures: FixtureMatch[],
  neutralVenue = false
): EliteMatchdayForecast {
  const homeRun = summarizeRecentRun(home.id, fixtures);
  const awayRun = summarizeRecentRun(away.id, fixtures);

  const homeHistoricalWinPct = parseAllTimeWinPct(home.allTimeUnlRecord, home.managerWinPct);
  const awayHistoricalWinPct = parseAllTimeWinPct(away.allTimeUnlRecord, away.managerWinPct);

  const homeFormBonus = (homeRun.ppg - 1.35) * 42 + homeRun.gdPerMatch * 16;
  const awayFormBonus = (awayRun.ppg - 1.35) * 42 + awayRun.gdPerMatch * 16;
  const histEdge = (homeHistoricalWinPct - awayHistoricalWinPct) * 1.15;
  const homeAdv = neutralVenue ? 0 : 46;

  const effectiveDiff =
    home.eloRating + homeAdv + homeFormBonus - (away.eloRating + awayFormBonus) + histEdge;

  const drawBase = 0.27 * Math.exp(-(effectiveDiff * effectiveDiff) / 145000);
  const homeWinShare = 1 / (1 + Math.pow(10, -effectiveDiff / 400));

  const homeWinPct = Math.max(4, Math.min(90, Math.round((1 - drawBase) * homeWinShare * 100)));
  const drawPct = Math.max(6, Math.min(34, Math.round(drawBase * 100)));
  let awayWinPct = 100 - homeWinPct - drawPct;
  let adjustedHome = homeWinPct;
  if (awayWinPct < 4) {
    const deficit = 4 - awayWinPct;
    awayWinPct = 4;
    adjustedHome = Math.max(4, adjustedHome - deficit);
  }

  const expectedHomeGoals = Number(
    Math.max(0.45, Math.min(3.25, 1.32 + (effectiveDiff / 235) * 0.72)).toFixed(2)
  );
  const expectedAwayGoals = Number(
    Math.max(0.35, Math.min(2.85, 1.12 - (effectiveDiff / 260) * 0.54)).toFixed(2)
  );

  const modelEdgeLabel =
    Math.abs(adjustedHome - awayWinPct) <= 8
      ? 'Balanced Tie'
      : adjustedHome > awayWinPct
      ? `${home.code} Favoured`
      : `${away.code} Favoured`;

  return {
    homeWinPct: adjustedHome,
    drawPct,
    awayWinPct,
    expectedHomeGoals,
    expectedAwayGoals,
    homeHistoricalWinPct,
    awayHistoricalWinPct,
    homeFormString: homeRun.formString,
    awayFormString: awayRun.formString,
    modelEdgeLabel,
  };
}

export interface DerbyBiggestMargin {
  winnerId: string;
  winnerCode: string;
  loserCode: string;
  scoreline: string;
  margin: number;
  matchLabel: string;
}

export interface DerbyMatchMetadata {
  isDerby: boolean;
  derbyTitle: string;
  derbyTier: string;
  tournamentMeetings: number;
  teamAWins: number;
  draws: number;
  teamBWins: number;
  teamAGoals: number;
  teamBGoals: number;
  biggestMargin: DerbyBiggestMargin | null;
  allTimeNote?: string;
}

const REGIONAL_DERBY_PAIRS: ReadonlyArray<{
  pair: [string, string];
  title: string;
  tier: string;
}> = [
  { pair: ['eng', 'sco'], title: 'Auld Enemy Derby', tier: 'Historic Derby' },
  { pair: ['eng', 'wal'], title: 'British Isles Derby', tier: 'Regional Derby' },
  { pair: ['irl', 'nir'], title: 'Emerald Isle Derby', tier: 'Regional Derby' },
  { pair: ['ned', 'bel'], title: 'Low Countries Derby', tier: 'Border Derby' },
  { pair: ['ger', 'ned'], title: 'Der Klassiker der Nationalmannschaften', tier: 'Border Derby' },
  { pair: ['fra', 'bel'], title: 'Francophone Border Derby', tier: 'Border Derby' },
  { pair: ['fra', 'ita'], title: 'Latin Border Classic', tier: 'Historic Derby' },
  { pair: ['esp', 'por'], title: 'Iberian Derby', tier: 'Border Derby' },
  { pair: ['esp', 'eng'], title: 'Euro 2024 Final Rivalry', tier: 'Major Derby' },
  { pair: ['esp', 'cro'], title: '2023 Finals Rematch Derby', tier: 'Major Derby' },
  { pair: ['por', 'den'], title: 'Quarter-Final Rivalry', tier: 'Major Derby' },
  { pair: ['nor', 'den'], title: 'Scandinavian Derby', tier: 'Nordic Derby' },
  { pair: ['swe', 'nor'], title: 'Scandinavian Border Derby', tier: 'Nordic Derby' },
  { pair: ['swe', 'den'], title: 'Øresund Nordic Derby', tier: 'Nordic Derby' },
  { pair: ['gre', 'tur'], title: 'Aegean Derby', tier: 'Regional Derby' },
  { pair: ['srb', 'gre'], title: 'Balkan Orthodox Clash', tier: 'Regional Derby' },
  { pair: ['cro', 'cze'], title: 'Central European Rivalry', tier: 'Regional Derby' },
  { pair: ['aut', 'sui'], title: 'Alpine Border Derby', tier: 'Border Derby' },
  { pair: ['pol', 'bih'], title: 'Slavic Tactical Clash', tier: 'Regional Derby' },
  { pair: ['swe', 'pol'], title: 'Baltic Sea Derby', tier: 'Regional Derby' },
  { pair: ['rou', 'bih'], title: 'Balkan-Danube Derby', tier: 'Regional Derby' },
  { pair: ['hun', 'ukr'], title: 'Carpathian Border Derby', tier: 'Border Derby' },
  { pair: ['lva', 'arm'], title: 'Group C2 Rivalry', tier: 'Tournament Derby' },
  { pair: ['ltu', 'lie'], title: 'League D Rivalry', tier: 'Tournament Derby' },
  { pair: ['and', 'gib'], title: 'Microstate Iberian Derby', tier: 'Regional Derby' },
  { pair: ['est', 'isl'], title: 'Northern Reach Clash', tier: 'Regional Derby' },
];

/**
 * Identifies whether a fixture qualifies as a Derby / Rivalry tie and computes
 * head-to-head record plus the biggest margin of victory within the current 2026-27 tournament run.
 */
export function getDerbyMatchMetadata(
  teamAId: string,
  teamBId: string,
  fixtures: FixtureMatch[]
): DerbyMatchMetadata {
  const rivalry = INTERNATIONAL_RIVALRIES.find(
    (r) =>
      (r.teamAId === teamAId && r.teamBId === teamBId) ||
      (r.teamAId === teamBId && r.teamBId === teamAId)
  );
  const regional = REGIONAL_DERBY_PAIRS.find(
    (d) =>
      (d.pair[0] === teamAId && d.pair[1] === teamBId) ||
      (d.pair[0] === teamBId && d.pair[1] === teamAId)
  );

  const isDerby = Boolean(rivalry || regional);
  const derbyTitle = rivalry?.title ?? regional?.title ?? 'Tournament Matchup';
  const derbyTier = rivalry?.tier ?? regional?.tier ?? 'Group Tie';

  const h2hFixtures = fixtures
    .filter(
      (f) =>
        f.status === 'finished' &&
        f.homeScore !== null &&
        f.awayScore !== null &&
        ((f.homeTeamId === teamAId && f.awayTeamId === teamBId) ||
          (f.homeTeamId === teamBId && f.awayTeamId === teamAId))
    )
    .sort((a, b) => a.matchday - b.matchday);

  let teamAWins = 0;
  let draws = 0;
  let teamBWins = 0;
  let teamAGoals = 0;
  let teamBGoals = 0;
  let biggestMargin: DerbyBiggestMargin | null = null;

  for (const fx of h2hFixtures) {
    const hg = fx.homeScore ?? 0;
    const ag = fx.awayScore ?? 0;
    const aIsHome = fx.homeTeamId === teamAId;
    const gA = aIsHome ? hg : ag;
    const gB = aIsHome ? ag : hg;

    teamAGoals += gA;
    teamBGoals += gB;
    if (gA > gB) teamAWins += 1;
    else if (gB > gA) teamBWins += 1;
    else draws += 1;

    const diff = Math.abs(gA - gB);
    if (diff > 0 && (!biggestMargin || diff > biggestMargin.margin)) {
      const winnerIsA = gA > gB;
      const winId = winnerIsA ? teamAId : teamBId;
      const loseId = winnerIsA ? teamBId : teamAId;
      const winCode = DEFAULT_TEAM_BY_ID.get(winId)?.code ?? winId.toUpperCase();
      const loseCode = DEFAULT_TEAM_BY_ID.get(loseId)?.code ?? loseId.toUpperCase();
      const winScore = Math.max(gA, gB);
      const loseScore = Math.min(gA, gB);
      biggestMargin = {
        winnerId: winId,
        winnerCode: winCode,
        loserCode: loseCode,
        scoreline: `${winCode} ${winScore}–${loseScore} ${loseCode}`,
        margin: diff,
        matchLabel: `MD${fx.matchday} (${fx.date})`,
      };
    }
  }

  let allTimeNote: string | undefined;
  if (rivalry) {
    const aFirst = rivalry.teamAId === teamAId;
    const wA = aFirst ? rivalry.teamAWins : rivalry.teamBWins;
    const wB = aFirst ? rivalry.teamBWins : rivalry.teamAWins;
    const cA = DEFAULT_TEAM_BY_ID.get(teamAId)?.code ?? teamAId.toUpperCase();
    const cB = DEFAULT_TEAM_BY_ID.get(teamBId)?.code ?? teamBId.toUpperCase();
    allTimeNote = `All-Time: ${cA} ${wA}W · ${rivalry.draws}D · ${wB}W ${cB} (${rivalry.meetings} meetings)`;
  }

  return {
    isDerby,
    derbyTitle,
    derbyTier,
    tournamentMeetings: h2hFixtures.length,
    teamAWins,
    draws,
    teamBWins,
    teamAGoals,
    teamBGoals,
    biggestMargin,
    allTimeNote,
  };
}

export interface PenaltyKickSlotData {
  scored: boolean;
}

export interface GeneratedPenaltyShootoutData {
  teamAKicks: PenaltyKickSlotData[];
  teamBKicks: PenaltyKickSlotData[];
  teamAScore: number;
  teamBScore: number;
  winnerBannerText: string;
}

const PENALTY_WIN_SEQUENCES: Array<[boolean[], boolean[]]> = [
  [
    [true, true, false, true, true],
    [true, false, true, true, false],
  ], // 4-3
  [
    [true, false, true, true, true],
    [true, true, false, false],
  ], // 4-2
  [
    [true, true, true, true, true],
    [true, true, false, true, true],
  ], // 5-4
  [
    [true, true, true, false, true],
    [true, true, false, true, false],
  ], // 4-3 alt
];

export function buildPenaltyShootoutData(
  tieId: string,
  teamAId: string,
  teamBId: string,
  winnerId: string | null | undefined,
  winnerName: string
): GeneratedPenaltyShootoutData {
  let hash = 0;
  const key = `${tieId}-${teamAId}-${teamBId}-${winnerId ?? ''}`;
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) % 997;
  }
  const [winFlags, loseFlags] = PENALTY_WIN_SEQUENCES[hash % PENALTY_WIN_SEQUENCES.length];
  const aWon = winnerId === teamAId || (!winnerId && hash % 2 === 0);
  const teamAKicks = (aWon ? winFlags : loseFlags).map((scored) => ({ scored }));
  const teamBKicks = (aWon ? loseFlags : winFlags).map((scored) => ({ scored }));
  const teamAScore = teamAKicks.filter((k) => k.scored).length;
  const teamBScore = teamBKicks.filter((k) => k.scored).length;
  const wScore = Math.max(teamAScore, teamBScore);
  const lScore = Math.min(teamAScore, teamBScore);

  return {
    teamAKicks,
    teamBKicks,
    teamAScore,
    teamBScore,
    winnerBannerText: `${winnerName} win ${wScore}–${lScore} on penalties`,
  };
}

export interface NationShootoutHistoryEntry {
  id: string;
  stageLabel: string;
  dateLabel: string;
  opponentId: string;
  opponentCode: string;
  opponentName: string;
  regularScore: string;
  shootoutScore: string;
  totalKicks: number;
  teamKicksTaken: number;
  teamKicksScored: number;
  conversionPct: number;
  outcome: 'WIN' | 'LOSS';
  sourceType: 'Knockout (Sim)' | 'Simulated Final' | 'Group Tie-Breaker (Sim)';
}

export interface NationShootoutHistorySummary {
  teamId: string;
  rows: NationShootoutHistoryEntry[];
  shootoutWins: number;
  shootoutLosses: number;
  totalKicksTaken: number;
  totalKicksScored: number;
  overallConversionPct: number;
}

/**
 * Computes every penalty shootout result for a given national team across
 * current 2026-27 knockout ties, simulated tournament cycles, and optional
 * drawn group-phase matches (simulated tie-breakers).
 */
export function computeNationShootoutHistory(params: {
  teamId: string;
  quarterFinals?: KnockoutTie[];
  semiFinals?: KnockoutTie[];
  thirdPlaceTie?: KnockoutTie | null;
  finalTie?: KnockoutTie | null;
  playoffs?: PlayoffTie[];
  simulatedCycleTrophies?: SimulatedCycleTrophy[];
  fixtures?: FixtureMatch[];
  includeGroupDraws?: boolean;
}): NationShootoutHistorySummary {
  const {
    teamId,
    quarterFinals = [],
    semiFinals = [],
    thirdPlaceTie = null,
    finalTie = null,
    playoffs = [],
    simulatedCycleTrophies = [],
    fixtures = [],
    includeGroupDraws = true,
  } = params;

  const rows: NationShootoutHistoryEntry[] = [];
  const seenKeys = new Set<string>();

  const knockoutPool: KnockoutTie[] = [
    ...quarterFinals,
    ...semiFinals,
    ...(thirdPlaceTie ? [thirdPlaceTie] : []),
    ...(finalTie ? [finalTie] : []),
  ];

  for (const tie of knockoutPool) {
    if (tie.decidedBy !== 'penalties' || !tie.winnerId) continue;
    if (tie.homeTeamId !== teamId && tie.awayTeamId !== teamId) continue;
    if (!tie.homeTeamId || !tie.awayTeamId) continue;

    const isTeamA = tie.homeTeamId === teamId;
    const oppId = isTeamA ? tie.awayTeamId : tie.homeTeamId;
    const oppTeam = DEFAULT_TEAM_BY_ID.get(oppId);
    const winnerTeam = DEFAULT_TEAM_BY_ID.get(tie.winnerId);
    const data = buildPenaltyShootoutData(
      tie.id,
      tie.homeTeamId,
      tie.awayTeamId,
      tie.winnerId,
      winnerTeam?.name ?? tie.winnerId.toUpperCase()
    );

    const teamKicks = isTeamA ? data.teamAKicks : data.teamBKicks;
    const teamScored = teamKicks.filter((k) => k.scored).length;
    const teamTaken = teamKicks.length;
    const totalKicks = data.teamAKicks.length + data.teamBKicks.length;
    const teamScore = isTeamA ? data.teamAScore : data.teamBScore;
    const oppScore = isTeamA ? data.teamBScore : data.teamAScore;

    const regStr =
      tie.leg2HomeGoals !== null && tie.leg2AwayGoals !== null
        ? `${(tie.leg1HomeGoals ?? 0) + (tie.leg2AwayGoals ?? 0)}–${
            (tie.leg1AwayGoals ?? 0) + (tie.leg2HomeGoals ?? 0)
          } agg`
        : `${tie.leg1HomeGoals ?? 0}–${tie.leg1AwayGoals ?? 0}`;

    seenKeys.add(`ko-${tie.id}`);
    rows.push({
      id: `ko-${tie.id}`,
      stageLabel: tie.label,
      dateLabel: tie.round === 'quarter_final' ? '26–31 Mar 2027' : '9–13 Jun 2027',
      opponentId: oppId,
      opponentCode: oppTeam?.code ?? oppId.toUpperCase(),
      opponentName: oppTeam?.name ?? oppId.toUpperCase(),
      regularScore: regStr,
      shootoutScore: `${teamScore}–${oppScore}`,
      totalKicks,
      teamKicksTaken: teamTaken,
      teamKicksScored: teamScored,
      conversionPct: teamTaken > 0 ? Math.round((teamScored / teamTaken) * 100) : 0,
      outcome: tie.winnerId === teamId ? 'WIN' : 'LOSS',
      sourceType: 'Knockout (Sim)',
    });
  }

  for (const po of playoffs) {
    if (!po.winnerId) continue;
    if (po.higherSeedTeamId !== teamId && po.lowerSeedTeamId !== teamId) continue;
    const aggA = (po.leg1HomeGoals ?? 0) + (po.leg2AwayGoals ?? 0);
    const aggB = (po.leg1AwayGoals ?? 0) + (po.leg2HomeGoals ?? 0);
    if (po.leg1HomeGoals === null || aggA !== aggB) continue;

    const isTeamA = po.higherSeedTeamId === teamId;
    const oppId = isTeamA ? po.lowerSeedTeamId : po.higherSeedTeamId;
    const oppTeam = DEFAULT_TEAM_BY_ID.get(oppId);
    const winnerTeam = DEFAULT_TEAM_BY_ID.get(po.winnerId);
    const data = buildPenaltyShootoutData(
      po.id,
      po.higherSeedTeamId,
      po.lowerSeedTeamId,
      po.winnerId,
      winnerTeam?.name ?? po.winnerId.toUpperCase()
    );
    const teamKicks = isTeamA ? data.teamAKicks : data.teamBKicks;
    const teamScored = teamKicks.filter((k) => k.scored).length;
    const teamTaken = teamKicks.length;
    const teamScore = isTeamA ? data.teamAScore : data.teamBScore;
    const oppScore = isTeamA ? data.teamBScore : data.teamAScore;

    rows.push({
      id: `po-${po.id}`,
      stageLabel: `${po.tierLabel} Play-off`,
      dateLabel: '26–31 Mar 2027',
      opponentId: oppId,
      opponentCode: oppTeam?.code ?? oppId.toUpperCase(),
      opponentName: oppTeam?.name ?? oppId.toUpperCase(),
      regularScore: `${aggA}–${aggB} agg`,
      shootoutScore: `${teamScore}–${oppScore}`,
      totalKicks: data.teamAKicks.length + data.teamBKicks.length,
      teamKicksTaken: teamTaken,
      teamKicksScored: teamScored,
      conversionPct: teamTaken > 0 ? Math.round((teamScored / teamTaken) * 100) : 0,
      outcome: po.winnerId === teamId ? 'WIN' : 'LOSS',
      sourceType: 'Knockout (Sim)',
    });
  }

  for (const trophy of simulatedCycleTrophies) {
    if (trophy.decidedBy !== 'penalties') continue;
    if (trophy.winnerId !== teamId && trophy.runnerUpId !== teamId) continue;

    const isWinner = trophy.winnerId === teamId;
    const oppId = isWinner ? trophy.runnerUpId : trophy.winnerId;
    const oppTeam = DEFAULT_TEAM_BY_ID.get(oppId);
    const data = buildPenaltyShootoutData(
      trophy.id,
      trophy.winnerId,
      trophy.runnerUpId,
      trophy.winnerId,
      trophy.winnerName
    );
    const teamKicks = isWinner ? data.teamAKicks : data.teamBKicks;
    const teamScored = teamKicks.filter((k) => k.scored).length;
    const teamTaken = teamKicks.length;
    const teamScore = isWinner ? data.teamAScore : data.teamBScore;
    const oppScore = isWinner ? data.teamBScore : data.teamAScore;

    rows.push({
      id: `sim-trophy-${trophy.id}`,
      stageLabel: `Cycle #${trophy.cycleNumber} Final`,
      dateLabel: trophy.dateLabel,
      opponentId: oppId,
      opponentCode: oppTeam?.code ?? (isWinner ? trophy.runnerUpCode : trophy.winnerCode),
      opponentName: oppTeam?.name ?? (isWinner ? trophy.runnerUpName : trophy.winnerName),
      regularScore: trophy.regularScore,
      shootoutScore: `${teamScore}–${oppScore}`,
      totalKicks: data.teamAKicks.length + data.teamBKicks.length,
      teamKicksTaken: teamTaken,
      teamKicksScored: teamScored,
      conversionPct: teamTaken > 0 ? Math.round((teamScored / teamTaken) * 100) : 0,
      outcome: isWinner ? 'WIN' : 'LOSS',
      sourceType: 'Simulated Final',
    });
  }

  if (includeGroupDraws) {
    const drawnFixtures = fixtures
      .filter(
        (fx) =>
          fx.status === 'finished' &&
          fx.homeScore !== null &&
          fx.awayScore !== null &&
          fx.homeScore === fx.awayScore &&
          (fx.homeTeamId === teamId || fx.awayTeamId === teamId)
      )
      .sort((a, b) => a.matchday - b.matchday);

    for (const fx of drawnFixtures) {
      const isTeamA = fx.homeTeamId === teamId;
      const oppId = isTeamA ? fx.awayTeamId : fx.homeTeamId;
      const oppTeam = DEFAULT_TEAM_BY_ID.get(oppId);
      const data = buildPenaltyShootoutData(
        fx.id,
        fx.homeTeamId,
        fx.awayTeamId,
        undefined,
        DEFAULT_TEAM_BY_ID.get(fx.homeTeamId)?.name ?? fx.homeTeamId.toUpperCase()
      );
      const teamKicks = isTeamA ? data.teamAKicks : data.teamBKicks;
      const teamScored = teamKicks.filter((k) => k.scored).length;
      const teamTaken = teamKicks.length;
      const teamScore = isTeamA ? data.teamAScore : data.teamBScore;
      const oppScore = isTeamA ? data.teamBScore : data.teamAScore;

      rows.push({
        id: `draw-${fx.id}`,
        stageLabel: `Group ${fx.group} · MD${fx.matchday} Draw`,
        dateLabel: fx.date,
        opponentId: oppId,
        opponentCode: oppTeam?.code ?? oppId.toUpperCase(),
        opponentName: oppTeam?.name ?? oppId.toUpperCase(),
        regularScore: `${fx.homeScore}–${fx.awayScore}`,
        shootoutScore: `${teamScore}–${oppScore}`,
        totalKicks: data.teamAKicks.length + data.teamBKicks.length,
        teamKicksTaken: teamTaken,
        teamKicksScored: teamScored,
        conversionPct: teamTaken > 0 ? Math.round((teamScored / teamTaken) * 100) : 0,
        outcome: teamScore > oppScore ? 'WIN' : 'LOSS',
        sourceType: 'Group Tie-Breaker (Sim)',
      });
    }
  }

  const shootoutWins = rows.filter((r) => r.outcome === 'WIN').length;
  const shootoutLosses = rows.length - shootoutWins;
  const totalKicksTaken = rows.reduce((s, r) => s + r.teamKicksTaken, 0);
  const totalKicksScored = rows.reduce((s, r) => s + r.teamKicksScored, 0);
  const overallConversionPct =
    totalKicksTaken > 0 ? Math.round((totalKicksScored / totalKicksTaken) * 100) : 0;

  return {
    teamId,
    rows,
    shootoutWins,
    shootoutLosses,
    totalKicksTaken,
    totalKicksScored,
    overallConversionPct,
  };
}

export interface TeamSpiritRadarAxis {
  metric: string;
  shortLabel: string;
  teamValue: number;
  benchmarkValue: number;
  compareValue?: number;
}

export interface TeamSpiritProfile {
  teamId: string;
  teamCode: string;
  teamName: string;
  aggregateMorale: number;
  tacticalCohesion: number;
  formRating: number;
  captaincyStability: number;
  setPieceDiscipline: number;
  overallSpiritIndex: number;
  top36Rank: number;
  inTop36: boolean;
  axes: TeamSpiritRadarAxis[];
}

/**
 * Computes aggregate morale, tactical cohesion, form rating, captaincy stability,
 * and set-piece discipline for any national team (with Top-36 benchmark baseline)
 * for Recharts RadarChart visualization in the Nations/TeamHub.
 */
export function computeTeamSpiritProfile(
  team: NationalTeam,
  fixtures: FixtureMatch[],
  allTeams: NationalTeam[] = NATIONAL_TEAMS,
  compareTeam?: NationalTeam
): TeamSpiritProfile {
  const computeRawScores = (t: NationalTeam) => {
    const run = summarizeRecentRun(t.id, fixtures);
    const cap = NATIONAL_CAPTAINS.find((c) => c.countryId === t.id);
    const isRegCap = !cap?.matchdayCaptainStatus || cap.matchdayCaptainStatus === 'Regular captain';

    // Form Rating (0-100) from current 2026-27 W/D/L PPG + goal diff momentum
    const formRating = Math.max(
      34,
      Math.min(98, Math.round(42 + run.ppg * 17 + run.gdPerMatch * 6))
    );

    // Tactical Cohesion (0-100) from midfield, possession, pressing & manager longevity/win rate
    const tacticalCohesion = Math.max(
      40,
      Math.min(
        98,
        Math.round(
          t.tactical.midfield * 0.36 +
            t.tactical.possession * 0.28 +
            t.tactical.pressing * 0.2 +
            t.managerWinPct * 0.22
        )
      )
    );

    // Aggregate Morale (0-100) blending form, squad rating, and managerial momentum
    const aggregateMorale = Math.max(
      38,
      Math.min(
        99,
        Math.round(
          formRating * 0.45 + t.managerWinPct * 0.3 + (t.eloRating - 1300) / 14 + (isRegCap ? 5 : 1)
        )
      )
    );

    const captaincyStability = Math.max(
      52,
      Math.min(98, (isRegCap ? 84 : 68) + Math.round((t.tactical.defense - 65) * 0.35))
    );

    const setPieceDiscipline = Math.max(
      44,
      Math.min(96, Math.round(t.tactical.setPieces * 0.72 + t.tactical.defense * 0.26))
    );

    const overallSpiritIndex = Math.round(
      aggregateMorale * 0.3 +
        tacticalCohesion * 0.28 +
        formRating * 0.26 +
        captaincyStability * 0.08 +
        setPieceDiscipline * 0.08
    );

    return {
      aggregateMorale,
      tacticalCohesion,
      formRating,
      captaincyStability,
      setPieceDiscipline,
      overallSpiritIndex,
    };
  };

  const scores = computeRawScores(team);
  const sortedByRank = [...allTeams].sort((a, b) => a.unlRank - b.unlRank);
  const top36 = sortedByRank.slice(0, 36);
  const top36Idx = top36.findIndex((t) => t.id === team.id);
  const fullIdx = sortedByRank.findIndex((t) => t.id === team.id);

  // Average Top-36 benchmark across all 5 axes
  const benchAgg = top36.reduce(
    (acc, t) => {
      const s = computeRawScores(t);
      acc.morale += s.aggregateMorale;
      acc.cohesion += s.tacticalCohesion;
      acc.form += s.formRating;
      acc.cap += s.captaincyStability;
      acc.setP += s.setPieceDiscipline;
      return acc;
    },
    { morale: 0, cohesion: 0, form: 0, cap: 0, setP: 0 }
  );
  const n36 = Math.max(1, top36.length);
  const cmpScores = compareTeam ? computeRawScores(compareTeam) : null;

  const axes: TeamSpiritRadarAxis[] = [
    {
      metric: 'Aggregate Morale',
      shortLabel: 'Morale',
      teamValue: scores.aggregateMorale,
      benchmarkValue: Math.round(benchAgg.morale / n36),
      compareValue: cmpScores?.aggregateMorale,
    },
    {
      metric: 'Tactical Cohesion',
      shortLabel: 'Cohesion',
      teamValue: scores.tacticalCohesion,
      benchmarkValue: Math.round(benchAgg.cohesion / n36),
      compareValue: cmpScores?.tacticalCohesion,
    },
    {
      metric: 'Form Rating',
      shortLabel: 'Form',
      teamValue: scores.formRating,
      benchmarkValue: Math.round(benchAgg.form / n36),
      compareValue: cmpScores?.formRating,
    },
    {
      metric: 'Captaincy Stability',
      shortLabel: 'Leadership',
      teamValue: scores.captaincyStability,
      benchmarkValue: Math.round(benchAgg.cap / n36),
      compareValue: cmpScores?.captaincyStability,
    },
    {
      metric: 'Set-Piece Focus',
      shortLabel: 'Set Pieces',
      teamValue: scores.setPieceDiscipline,
      benchmarkValue: Math.round(benchAgg.setP / n36),
      compareValue: cmpScores?.setPieceDiscipline,
    },
  ];

  return {
    teamId: team.id,
    teamCode: team.code,
    teamName: team.name,
    ...scores,
    top36Rank: fullIdx >= 0 ? fullIdx + 1 : team.unlRank,
    inTop36: top36Idx >= 0,
    axes,
  };
}


