import {
  FixtureMatch,
  GroupId,
  GroupStandingRow,
  LeagueId,
  NationalTeam,
  PlayoffTie,
  Transition2028Allocation,
  ZoneOutcome,
} from '../types/competition';

interface TeamAccumulator {
  team: NationalTeam;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
  awayGoals: number;
  cleanSheets: number;
  homeW: number;
  homeD: number;
  homeL: number;
  awayW: number;
  awayD: number;
  awayL: number;
  form: Array<'W' | 'D' | 'L'>;
}

function createAccumulator(team: NationalTeam): TeamAccumulator {
  return {
    team,
    played: 0,
    won: 0,
    drawn: 0,
    lost: 0,
    goalsFor: 0,
    goalsAgainst: 0,
    points: 0,
    awayGoals: 0,
    cleanSheets: 0,
    homeW: 0,
    homeD: 0,
    homeL: 0,
    awayW: 0,
    awayD: 0,
    awayL: 0,
    form: [],
  };
}

function getTransitionZone(
  league: LeagueId,
  position: number,
  options?: {
    isLeagueAThirdSafe?: boolean;
    isLeagueAFourthRelegated?: boolean;
  }
): { zone: ZoneOutcome; zoneLabel: string } {
  if (league === 'A') {
    if (position <= 2) return { zone: 'quarter_finals', zoneLabel: 'Quarter-finals' };
    if (position === 3) {
      return options?.isLeagueAThirdSafe
        ? { zone: 'safe', zoneLabel: 'Remains in A' }
        : { zone: 'playoff_down', zoneLabel: 'A/B Play-off' };
    }
    return options?.isLeagueAFourthRelegated
      ? { zone: 'relegated', zoneLabel: 'Relegated to B' }
      : { zone: 'playoff_down', zoneLabel: 'A/B Play-off' };
  }
  if (league === 'B') {
    if (position === 1) return { zone: 'promoted', zoneLabel: 'Promoted to A' };
    if (position === 2) return { zone: 'playoff_up', zoneLabel: 'A/B Play-off' };
    if (position === 3) return { zone: 'safe', zoneLabel: 'Remains in B' };
    return { zone: 'playoff_down', zoneLabel: 'B/C Play-off' };
  }
  if (league === 'C') {
    if (position === 1) return { zone: 'promoted', zoneLabel: 'Promoted to B' };
    if (position === 2) return { zone: 'playoff_up', zoneLabel: 'B/C Play-off' };
    return { zone: 'safe', zoneLabel: 'Remains in C' };
  }
  return { zone: 'promoted', zoneLabel: 'Promoted to C (28/29)' };
}

function computeHeadToHeadStats(
  tiedTeamIds: Set<string>,
  groupFixtures: FixtureMatch[]
): Map<string, { pts: number; gd: number; gf: number }> {
  const map = new Map<string, { pts: number; gd: number; gf: number }>();
  for (const id of tiedTeamIds) {
    map.set(id, { pts: 0, gd: 0, gf: 0 });
  }

  for (const match of groupFixtures) {
    if (match.status !== 'finished' || match.homeScore === null || match.awayScore === null) {
      continue;
    }
    if (!tiedTeamIds.has(match.homeTeamId) || !tiedTeamIds.has(match.awayTeamId)) {
      continue;
    }
    const home = map.get(match.homeTeamId)!;
    const away = map.get(match.awayTeamId)!;
    home.gf += match.homeScore;
    away.gf += match.awayScore;
    home.gd += match.homeScore - match.awayScore;
    away.gd += match.awayScore - match.homeScore;
    if (match.homeScore > match.awayScore) {
      home.pts += 3;
    } else if (match.awayScore > match.homeScore) {
      away.pts += 3;
    } else {
      home.pts += 1;
      away.pts += 1;
    }
  }

  return map;
}

function resolveTiedBucket(
  bucket: TeamAccumulator[],
  groupFixtures: FixtureMatch[]
): TeamAccumulator[] {
  if (bucket.length <= 1) return bucket;

  const ids = new Set(bucket.map((b) => b.team.id));
  const h2h = computeHeadToHeadStats(ids, groupFixtures);

  const sorted = [...bucket].sort((a, b) => {
    const ha = h2h.get(a.team.id)!;
    const hb = h2h.get(b.team.id)!;
    if (hb.pts !== ha.pts) return hb.pts - ha.pts;
    if (hb.gd !== ha.gd) return hb.gd - ha.gd;
    if (hb.gf !== ha.gf) return hb.gf - ha.gf;

    const aGd = a.goalsFor - a.goalsAgainst;
    const bGd = b.goalsFor - b.goalsAgainst;
    if (bGd !== aGd) return bGd - aGd;
    if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
    if (b.awayGoals !== a.awayGoals) return b.awayGoals - a.awayGoals;
    if (b.won !== a.won) return b.won - a.won;
    return a.team.unlRank - b.team.unlRank;
  });

  if (bucket.length > 2) {
    const subBuckets: TeamAccumulator[][] = [];
    for (const item of sorted) {
      const h = h2h.get(item.team.id)!;
      const last = subBuckets[subBuckets.length - 1];
      if (!last) {
        subBuckets.push([item]);
      } else {
        const lh = h2h.get(last[0].team.id)!;
        if (h.pts === lh.pts && h.gd === lh.gd && h.gf === lh.gf) {
          last.push(item);
        } else {
          subBuckets.push([item]);
        }
      }
    }
    if (subBuckets.length > 1) {
      return subBuckets.flatMap((sb) =>
        sb.length > 1 && sb.length < bucket.length
          ? resolveTiedBucket(sb, groupFixtures)
          : sb
      );
    }
  }

  return sorted;
}

export function compareCrossGroupRows(a: GroupStandingRow, b: GroupStandingRow): number {
  const aPpg = a.played > 0 ? a.points / a.played : 0;
  const bPpg = b.played > 0 ? b.points / b.played : 0;
  if (Math.abs(bPpg - aPpg) > 1e-6) return bPpg - aPpg;
  if (b.goalDifference !== a.goalDifference) return b.goalDifference - a.goalDifference;
  if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
  if (b.awayGoals !== a.awayGoals) return b.awayGoals - a.awayGoals;
  if (b.won !== a.won) return b.won - a.won;
  return a.team.unlRank - b.team.unlRank;
}

export function calculateGroupStandings(
  groupId: GroupId,
  teams: NationalTeam[],
  fixtures: FixtureMatch[],
  transitionOverrides?: {
    leagueAThirdSafeIds?: Set<string>;
    leagueAFourthRelegatedIds?: Set<string>;
  }
): GroupStandingRow[] {
  const groupTeams = teams.filter((t) => t.group === groupId);
  const groupFixtures = fixtures
    .filter((f) => f.group === groupId)
    .sort((a, b) => a.matchday - b.matchday);

  const accMap = new Map<string, TeamAccumulator>();
  for (const team of groupTeams) {
    accMap.set(team.id, createAccumulator(team));
  }

  for (const match of groupFixtures) {
    if (match.status !== 'finished' || match.homeScore === null || match.awayScore === null) {
      continue;
    }

    const home = accMap.get(match.homeTeamId);
    const away = accMap.get(match.awayTeamId);
    if (!home || !away) continue;

    home.played += 1;
    away.played += 1;
    home.goalsFor += match.homeScore;
    home.goalsAgainst += match.awayScore;
    away.goalsFor += match.awayScore;
    away.goalsAgainst += match.homeScore;
    away.awayGoals += match.awayScore;

    if (match.awayScore === 0) home.cleanSheets += 1;
    if (match.homeScore === 0) away.cleanSheets += 1;

    if (match.homeScore > match.awayScore) {
      home.won += 1;
      home.points += 3;
      home.homeW += 1;
      away.lost += 1;
      away.awayL += 1;
      home.form.push('W');
      away.form.push('L');
    } else if (match.awayScore > match.homeScore) {
      away.won += 1;
      away.points += 3;
      away.awayW += 1;
      home.lost += 1;
      home.homeL += 1;
      away.form.push('W');
      home.form.push('L');
    } else {
      home.drawn += 1;
      away.drawn += 1;
      home.points += 1;
      away.points += 1;
      home.homeD += 1;
      away.awayD += 1;
      home.form.push('D');
      away.form.push('D');
    }
  }

  const all = Array.from(accMap.values()).sort((a, b) => b.points - a.points);
  const pointBuckets: TeamAccumulator[][] = [];
  for (const item of all) {
    const last = pointBuckets[pointBuckets.length - 1];
    if (!last || last[0].points !== item.points) {
      pointBuckets.push([item]);
    } else {
      last.push(item);
    }
  }

  const ordered = pointBuckets.flatMap((bucket) =>
    bucket.length > 1 ? resolveTiedBucket(bucket, groupFixtures) : bucket
  );

  const league = groupTeams[0]?.league ?? (groupId[0] as LeagueId);

  return ordered.map((acc, index) => {
    const position = index + 1;
    const isLeagueAThirdSafe =
      league === 'A' && position === 3
        ? transitionOverrides?.leagueAThirdSafeIds?.has(acc.team.id) ?? true
        : undefined;
    const isLeagueAFourthRelegated =
      league === 'A' && position === 4
        ? transitionOverrides?.leagueAFourthRelegatedIds?.has(acc.team.id) ?? true
        : undefined;

    const { zone, zoneLabel } = getTransitionZone(league, position, {
      isLeagueAThirdSafe,
      isLeagueAFourthRelegated,
    });

    return {
      position,
      team: acc.team,
      played: acc.played,
      won: acc.won,
      drawn: acc.drawn,
      lost: acc.lost,
      goalsFor: acc.goalsFor,
      goalsAgainst: acc.goalsAgainst,
      goalDifference: acc.goalsFor - acc.goalsAgainst,
      points: acc.points,
      awayGoals: acc.awayGoals,
      cleanSheets: acc.cleanSheets,
      homeRecord: `${acc.homeW}-${acc.homeD}-${acc.homeL}`,
      awayRecord: `${acc.awayW}-${acc.awayD}-${acc.awayL}`,
      form: acc.form.slice(-5),
      zone,
      zoneLabel,
    };
  });
}

export function calculateAllLeagueStandings(
  teams: NationalTeam[],
  fixtures: FixtureMatch[]
): Record<GroupId, GroupStandingRow[]> {
  const allGroupIds: GroupId[] = [
    'A1',
    'A2',
    'A3',
    'A4',
    'B1',
    'B2',
    'B3',
    'B4',
    'C1',
    'C2',
    'C3',
    'C4',
    'D1',
    'D2',
  ];

  const aGroups: GroupId[] = ['A1', 'A2', 'A3', 'A4'];
  const aThirdRows = aGroups
    .map((gid) => calculateGroupStandings(gid, teams, fixtures)[2])
    .filter((r): r is GroupStandingRow => Boolean(r))
    .sort(compareCrossGroupRows);
  const aFourthRows = aGroups
    .map((gid) => calculateGroupStandings(gid, teams, fixtures)[3])
    .filter((r): r is GroupStandingRow => Boolean(r))
    .sort(compareCrossGroupRows);

  const leagueAThirdSafeIds = new Set(aThirdRows.slice(0, 2).map((r) => r.team.id));
  const leagueAFourthRelegatedIds = new Set(aFourthRows.slice(2).map((r) => r.team.id));

  const result = {} as Record<GroupId, GroupStandingRow[]>;
  for (const gid of allGroupIds) {
    result[gid] = calculateGroupStandings(
      gid,
      teams,
      fixtures,
      gid.startsWith('A') ? { leagueAThirdSafeIds, leagueAFourthRelegatedIds } : undefined
    );
  }

  return result;
}

export function compute2028TransitionAllocation(
  standings: Record<GroupId, GroupStandingRow[]>,
  playoffs: PlayoffTie[]
): Transition2028Allocation {
  const leagueA: NationalTeam[] = [];
  const leagueB: NationalTeam[] = [];
  const leagueC: NationalTeam[] = [];

  const aGroups: GroupId[] = ['A1', 'A2', 'A3', 'A4'];
  const bGroups: GroupId[] = ['B1', 'B2', 'B3', 'B4'];
  const cGroups: GroupId[] = ['C1', 'C2', 'C3', 'C4'];
  const dGroups: GroupId[] = ['D1', 'D2'];

  for (const gid of aGroups) {
    const rows = standings[gid];
    if (rows[0]) leagueA.push(rows[0].team);
    if (rows[1]) leagueA.push(rows[1].team);
    if (rows[2]?.zone === 'safe') leagueA.push(rows[2].team);
    if (rows[3]?.zone === 'relegated') leagueB.push(rows[3].team);
  }

  for (const gid of bGroups) {
    const rows = standings[gid];
    if (rows[0]) leagueA.push(rows[0].team);
    if (rows[2]) leagueB.push(rows[2].team);
  }

  for (const gid of cGroups) {
    const rows = standings[gid];
    if (rows[0]) leagueB.push(rows[0].team);
    if (rows[2]) leagueC.push(rows[2].team);
    if (rows[3]) leagueC.push(rows[3].team);
  }

  for (const gid of dGroups) {
    for (const row of standings[gid]) {
      leagueC.push(row.team);
    }
  }

  const teamMap = new Map<string, NationalTeam>();
  for (const gid of [...aGroups, ...bGroups, ...cGroups, ...dGroups]) {
    for (const r of standings[gid]) teamMap.set(r.team.id, r.team);
  }

  for (const po of playoffs) {
    const winnerId = po.winnerId ?? po.higherSeedTeamId;
    const loserId =
      winnerId === po.higherSeedTeamId ? po.lowerSeedTeamId : po.higherSeedTeamId;
    const winner = teamMap.get(winnerId);
    const loser = teamMap.get(loserId);

    if (po.tierLabel === 'League A/B') {
      if (winner) leagueA.push(winner);
      if (loser) leagueB.push(loser);
    } else if (po.tierLabel === 'League B/C') {
      if (winner) leagueB.push(winner);
      if (loser) leagueC.push(loser);
    }
  }

  return {
    leagueA: leagueA.sort((a, b) => a.unlRank - b.unlRank),
    leagueB: leagueB.sort((a, b) => a.unlRank - b.unlRank),
    leagueC: leagueC.sort((a, b) => a.unlRank - b.unlRank),
  };
}
