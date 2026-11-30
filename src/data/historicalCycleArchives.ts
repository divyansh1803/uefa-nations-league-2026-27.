import {
  CycleAnalyticsProfile,
  CycleLeagueBreakdown,
  CycleMatchSummaryRecord,
  CycleMatchdayPoint,
  CycleRankingRow,
  CycleShotDot,
  CycleTacticalAxis,
  FixtureMatch,
  GroupId,
  GroupStandingRow,
  HistoricalPerformanceCycle,
  KnockoutTie,
  LeagueId,
  NationalTeam,
} from '../types/competition';
import { HISTORICAL_EDITIONS } from './history';
import { TEAM_BY_ID } from './nationalTeams';
import { INITIAL_FIXTURES } from './fixtures';
import { INTERNATIONAL_PLAYERS } from './players';
import { calculateAllLeagueStandings, compareCrossGroupRows } from '../engine/standingsEngine';
import { createSeededRng, simulateFixtureResult } from '../engine/simulationEngine';

const LEAGUE_TIERS: Array<{ groups: GroupId[] }> = [
  { groups: ['A1', 'A2', 'A3', 'A4'] },
  { groups: ['B1', 'B2', 'B3', 'B4'] },
  { groups: ['C1', 'C2', 'C3', 'C4'] },
  { groups: ['D1', 'D2'] },
];

const HISTORICAL_POTF_BY_EDITION: Record<string, string> = {
  '2018–19': 'Bernardo Silva (POR)',
  '2020–21': 'Sergio Busquets (ESP)',
  '2022–23': 'Rodri (ESP)',
  '2024–25': 'Nuno Mendes (POR)',
};

function computeTeamXgDiffMap(fixtures: FixtureMatch[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const fx of fixtures) {
    if (fx.status !== 'finished') continue;
    const hXg = fx.stats?.homeXg ?? ((fx.homeScore ?? 0) * 0.78 + 0.42);
    const aXg = fx.stats?.awayXg ?? ((fx.awayScore ?? 0) * 0.78 + 0.36);
    map.set(fx.homeTeamId, (map.get(fx.homeTeamId) ?? 0) + (hXg - aXg));
    map.set(fx.awayTeamId, (map.get(fx.awayTeamId) ?? 0) + (aXg - hXg));
  }
  return map;
}

export function computeOverallCycleRankings(
  standings: Record<GroupId, GroupStandingRow[]>,
  fixtures: FixtureMatch[] = [],
  championId?: string | null,
  runnerUpId?: string | null
): CycleRankingRow[] {
  const ordered: CycleRankingRow[] = [];
  const xgMap = computeTeamXgDiffMap(fixtures);
  let rank = 1;

  for (const tier of LEAGUE_TIERS) {
    for (let pos = 0; pos < 4; pos++) {
      const slice = tier.groups
        .map((gid) => standings[gid]?.[pos])
        .filter((r): r is GroupStandingRow => Boolean(r))
        .sort(compareCrossGroupRows);

      for (const r of slice) {
        let statusLabel = r.zoneLabel;
        if (championId && r.team.id === championId) {
          statusLabel = 'Champion';
        } else if (runnerUpId && r.team.id === runnerUpId) {
          statusLabel = 'Runners-up';
        }
        const rawXg = xgMap.get(r.team.id) ?? r.goalDifference * 0.82;

        ordered.push({
          rank: rank++,
          teamId: r.team.id,
          teamCode: r.team.code,
          teamName: r.team.name,
          league: r.team.league,
          group: r.team.group,
          played: r.played,
          won: r.won,
          drawn: r.drawn,
          lost: r.lost,
          goalsFor: r.goalsFor,
          goalsAgainst: r.goalsAgainst,
          goalDifference: r.goalDifference,
          xgDiff: Number(rawXg.toFixed(1)),
          points: r.points,
          statusLabel,
        });
      }
    }
  }

  return ordered;
}

function formatTieScore(tie: KnockoutTie): string {
  if (tie.round === 'quarter_final') {
    const hAgg =
      tie.leg1HomeGoals !== null && tie.leg2AwayGoals !== null
        ? tie.leg1HomeGoals + tie.leg2AwayGoals
        : tie.leg1HomeGoals ?? 0;
    const aAgg =
      tie.leg1AwayGoals !== null && tie.leg2HomeGoals !== null
        ? tie.leg1AwayGoals + tie.leg2HomeGoals
        : tie.leg1AwayGoals ?? 0;
    return `${hAgg}–${aAgg} agg`;
  }
  const h = tie.leg1HomeGoals ?? 0;
  const a = tie.leg1AwayGoals ?? 0;
  return `${h}–${a}`;
}

function summarizeGroupHighlights(
  fixtures: FixtureMatch[],
  teamById: Map<string, NationalTeam>
): {
  totalMatches: number;
  totalGoals: number;
  avgGoalsPerMatch: number;
  biggestWinLabel: string;
  giantKillerLabel: string;
  cleanSheetRatePct: number;
  lateGoalsSharePct: number;
  leagueBreakdown: CycleLeagueBreakdown[];
  matchdayWave: CycleMatchdayPoint[];
  groupHighlights: CycleMatchSummaryRecord[];
} {
  const finished = fixtures.filter(
    (f) => f.status === 'finished' && f.homeScore !== null && f.awayScore !== null
  );
  const totalMatches = finished.length;
  const totalGoals = finished.reduce(
    (sum, f) => sum + (f.homeScore ?? 0) + (f.awayScore ?? 0),
    0
  );
  const avgGoalsPerMatch =
    totalMatches > 0 ? Number((totalGoals / totalMatches).toFixed(2)) : 0;

  // Clean sheet matches (at least one team kept a clean sheet)
  const cleanSheetMatches = finished.filter(
    (f) => (f.homeScore ?? 0) === 0 || (f.awayScore ?? 0) === 0
  ).length;
  const cleanSheetRatePct =
    totalMatches > 0 ? Math.round((cleanSheetMatches / totalMatches) * 100) : 0;

  // Late goals share from goalEvents where available
  let totalEventGoals = 0;
  let lateEventGoals = 0;
  for (const fx of finished) {
    if (fx.goalEvents && fx.goalEvents.length > 0) {
      for (const ge of fx.goalEvents) {
        totalEventGoals += 1;
        if (ge.minuteSort >= 75) lateEventGoals += 1;
      }
    }
  }
  const lateGoalsSharePct =
    totalEventGoals > 0
      ? Math.round((lateEventGoals / totalEventGoals) * 100)
      : 24;

  // Giant-Killer upset (underdog beating higher-Elo side by biggest Elo differential)
  let bestUpsetDiff = -1;
  let giantKillerLabel = 'Balanced Seeding';
  for (const fx of finished) {
    const h = teamById.get(fx.homeTeamId);
    const a = teamById.get(fx.awayTeamId);
    if (!h || !a) continue;
    const hs = fx.homeScore ?? 0;
    const as = fx.awayScore ?? 0;
    if (hs > as && a.eloRating - h.eloRating > bestUpsetDiff) {
      bestUpsetDiff = a.eloRating - h.eloRating;
      giantKillerLabel = `${h.code} ${hs}–${as} ${a.code} (+${Math.round(bestUpsetDiff)} Elo upset)`;
    } else if (as > hs && h.eloRating - a.eloRating > bestUpsetDiff) {
      bestUpsetDiff = h.eloRating - a.eloRating;
      giantKillerLabel = `${a.code} ${as}–${hs} ${h.code} (+${Math.round(bestUpsetDiff)} Elo upset)`;
    }
  }

  // League A-D breakdown
  const leagueBreakdown: CycleLeagueBreakdown[] = (['A', 'B', 'C', 'D'] as LeagueId[]).map((lg) => {
    const lm = finished.filter((f) => f.league === lg);
    const lgGoals = lm.reduce((s, f) => s + (f.homeScore ?? 0) + (f.awayScore ?? 0), 0);
    const homeWins = lm.filter((f) => (f.homeScore ?? 0) > (f.awayScore ?? 0)).length;
    const draws = lm.filter((f) => (f.homeScore ?? 0) === (f.awayScore ?? 0)).length;
    const awayWins = lm.filter((f) => (f.homeScore ?? 0) < (f.awayScore ?? 0)).length;
    const count = Math.max(1, lm.length);
    return {
      league: lg,
      matches: lm.length,
      goals: lgGoals,
      avgGoals: lm.length > 0 ? Number((lgGoals / lm.length).toFixed(2)) : 0,
      homeWinPct: Math.round((homeWins / count) * 100),
      drawPct: Math.round((draws / count) * 100),
      awayWinPct: Math.max(0, 100 - Math.round((homeWins / count) * 100) - Math.round((draws / count) * 100)),
    };
  });

  // Matchday MD1-MD6 wave
  const matchdayWave: CycleMatchdayPoint[] = [1, 2, 3, 4, 5, 6].map((md) => {
    const mdf = finished.filter((f) => f.matchday === md);
    const goals = mdf.reduce((s, f) => s + (f.homeScore ?? 0) + (f.awayScore ?? 0), 0);
    const xg = mdf.reduce(
      (s, f) =>
        s +
        (f.stats?.homeXg ?? (f.homeScore ?? 0) * 0.82 + 0.45) +
        (f.stats?.awayXg ?? (f.awayScore ?? 0) * 0.82 + 0.38),
      0
    );
    return {
      matchday: `MD${md}`,
      goals,
      xg: Number(xg.toFixed(1)),
    };
  });

  const byMargin = [...finished].sort((a, b) => {
    const mA = Math.abs((a.homeScore ?? 0) - (a.awayScore ?? 0));
    const mB = Math.abs((b.homeScore ?? 0) - (b.awayScore ?? 0));
    if (mB !== mA) return mB - mA;
    return (b.homeScore ?? 0) + (b.awayScore ?? 0) - ((a.homeScore ?? 0) + (a.awayScore ?? 0));
  });

  const topMargin = byMargin[0];
  const topHome = topMargin ? teamById.get(topMargin.homeTeamId) : undefined;
  const topAway = topMargin ? teamById.get(topMargin.awayTeamId) : undefined;
  const biggestWinLabel =
    topMargin && topHome && topAway
      ? `${topHome.code} ${topMargin.homeScore}–${topMargin.awayScore} ${topAway.code}`
      : 'N/A';

  const topMatches = [...finished]
    .sort((a, b) => {
      const tierScoreA = a.league === 'A' ? 3 : 0;
      const tierScoreB = b.league === 'A' ? 3 : 0;
      const gA = (a.homeScore ?? 0) + (a.awayScore ?? 0) + tierScoreA;
      const gB = (b.homeScore ?? 0) + (b.awayScore ?? 0) + tierScoreB;
      return gB - gA;
    })
    .slice(0, 8);

  const groupHighlights: CycleMatchSummaryRecord[] = topMatches.map((fx) => {
    const h = teamById.get(fx.homeTeamId);
    const a = teamById.get(fx.awayTeamId);
    return {
      id: `grp-${fx.id}`,
      stageLabel: `League ${fx.league} · ${fx.group} · MD${fx.matchday}`,
      dateLabel: fx.date,
      homeTeamId: fx.homeTeamId,
      homeCode: h?.code ?? fx.homeTeamId.toUpperCase(),
      homeName: h?.name ?? fx.homeTeamId,
      awayTeamId: fx.awayTeamId,
      awayCode: a?.code ?? fx.awayTeamId.toUpperCase(),
      awayName: a?.name ?? fx.awayTeamId,
      scoreDisplay: `${fx.homeScore ?? 0}–${fx.awayScore ?? 0}`,
      outcomeNote: fx.isSimulated ? 'Simulated Group Fixture' : 'Official Group Fixture',
      isKnockout: false,
    };
  });

  return {
    totalMatches,
    totalGoals,
    avgGoalsPerMatch,
    biggestWinLabel,
    giantKillerLabel,
    cleanSheetRatePct,
    lateGoalsSharePct,
    leagueBreakdown,
    matchdayWave,
    groupHighlights,
  };
}

function buildTacticalAndPitchAnalytics(params: {
  champTeam: NationalTeam;
  runnerUpTeam: NationalTeam;
  seed: number;
  knockoutTies: KnockoutTie[];
  groupSummary: ReturnType<typeof summarizeGroupHighlights>;
  topScorerLabel: string;
  potfWinner: string;
}): CycleAnalyticsProfile {
  const { champTeam, runnerUpTeam, seed, knockoutTies, groupSummary, topScorerLabel, potfWinner } =
    params;
  const rng = createSeededRng(seed);

  const tacticalDna: CycleTacticalAxis[] = [
    {
      label: 'Attack xG',
      champion: champTeam.tactical.attack,
      runnerUp: runnerUpTeam.tactical.attack,
      fieldAvg: 74,
    },
    {
      label: 'Possession',
      champion: champTeam.tactical.possession,
      runnerUp: runnerUpTeam.tactical.possession,
      fieldAvg: 69,
    },
    {
      label: 'Midfield',
      champion: champTeam.tactical.midfield,
      runnerUp: runnerUpTeam.tactical.midfield,
      fieldAvg: 73,
    },
    {
      label: 'Defense',
      champion: champTeam.tactical.defense,
      runnerUp: runnerUpTeam.tactical.defense,
      fieldAvg: 72,
    },
    {
      label: 'Pressing',
      champion: champTeam.tactical.pressing,
      runnerUp: runnerUpTeam.tactical.pressing,
      fieldAvg: 71,
    },
    {
      label: 'Clutch',
      champion: Math.min(97, Math.round((champTeam.tactical.setPieces + champTeam.tactical.attack) / 2 + 4)),
      runnerUp: Math.min(95, Math.round((runnerUpTeam.tactical.setPieces + runnerUpTeam.tactical.defense) / 2 + 1)),
      fieldAvg: 70,
    },
  ];

  const leftPct = Math.round(31 + rng() * 11);
  const centerPct = Math.round(28 + rng() * 10);
  const rightPct = Math.max(20, 100 - leftPct - centerPct);

  const shotDots: CycleShotDot[] = Array.from({ length: 14 }, (_, idx) => {
    const isChamp = idx < 8;
    return {
      x: isChamp ? Math.round(62 + rng() * 32) : Math.round(6 + rng() * 32),
      y: Math.round(18 + rng() * 64),
      isGoal: idx === 1 || idx === 4 || idx === 9,
      side: isChamp ? 'champ' : 'opp',
    };
  });

  const penaltyShootouts = knockoutTies.filter((t) => t.decidedBy === 'penalties').length;
  const championPossessionPct = Number(
    Math.min(66, Math.max(46, 48 + (champTeam.tactical.possession - 70) * 0.55 + rng() * 3)).toFixed(1)
  );

  return {
    topScorerLabel,
    potfWinner,
    championPossessionPct,
    cleanSheetRatePct: groupSummary.cleanSheetRatePct,
    lateGoalsSharePct: groupSummary.lateGoalsSharePct,
    penaltyShootouts,
    championElo: champTeam.eloRating,
    giantKillerLabel: groupSummary.giantKillerLabel,
    leagueBreakdown: groupSummary.leagueBreakdown,
    matchdayWave: groupSummary.matchdayWave,
    tacticalDna,
    pitchTerritory: {
      leftPct,
      centerPct,
      rightPct,
      shotsOnTarget: Math.round(10 + rng() * 6),
      bigChances: Math.round(4 + rng() * 4),
      shotDots,
    },
  };
}

export function buildSimulatedPerformanceCycle(params: {
  id: string;
  cycleNumber: number;
  yearLabel: string;
  editionTitle: string;
  mode: 'group_stage' | 'knockouts';
  teams: NationalTeam[];
  currentFixtures: FixtureMatch[];
  currentStandings: Record<GroupId, GroupStandingRow[]>;
  quarterFinals?: KnockoutTie[];
  semiFinals?: KnockoutTie[];
  thirdPlaceTie?: KnockoutTie | null;
  finalTie?: KnockoutTie | null;
  scenarioTitle?: string;
  runNonce?: number;
}): HistoricalPerformanceCycle {
  const {
    id,
    cycleNumber,
    yearLabel,
    editionTitle,
    mode,
    teams,
    currentFixtures,
    currentStandings,
    quarterFinals = [],
    semiFinals = [],
    thirdPlaceTie = null,
    finalTie = null,
    scenarioTitle,
    runNonce = 2026,
  } = params;

  const teamById = new Map(teams.map((t) => [t.id, t]));

  let cycleFixtures = currentFixtures;
  let cycleStandings = currentStandings;

  if (mode === 'knockouts' && cycleNumber >= 2) {
    const rng = createSeededRng(202600 + cycleNumber * 997 + (runNonce % 500));
    cycleFixtures = INITIAL_FIXTURES.map((fx) => {
      const h = teamById.get(fx.homeTeamId);
      const a = teamById.get(fx.awayTeamId);
      if (!h || !a) return fx;
      return simulateFixtureResult(fx, h, a, rng);
    });
    cycleStandings = calculateAllLeagueStandings(teams, cycleFixtures);
  }

  const knockoutTies = [
    ...(finalTie ? [finalTie] : []),
    ...(thirdPlaceTie ? [thirdPlaceTie] : []),
    ...semiFinals,
    ...quarterFinals,
  ];

  const knockoutMatches: CycleMatchSummaryRecord[] = knockoutTies
    .filter((t) => t.homeTeamId && t.awayTeamId)
    .map((t) => {
      const h = teamById.get(t.homeTeamId!);
      const a = teamById.get(t.awayTeamId!);
      const w = t.winnerId ? teamById.get(t.winnerId) : undefined;
      const decidedLabel =
        t.decidedBy === 'penalties'
          ? 'Decided on penalties'
          : t.decidedBy === 'extra_time'
          ? 'After extra time'
          : t.round === 'quarter_final'
          ? 'Two-legged aggregate'
          : '90 minutes';
      return {
        id: `ko-${id}-${t.id}`,
        stageLabel: t.label,
        dateLabel:
          t.round === 'quarter_final'
            ? `Mar ${2026 + (cycleNumber - 1) * 2 + 1}`
            : `Jun ${2026 + (cycleNumber - 1) * 2 + 1}`,
        homeTeamId: t.homeTeamId!,
        homeCode: h?.code ?? t.homeTeamId!.toUpperCase(),
        homeName: h?.name ?? t.homeTeamId!,
        awayTeamId: t.awayTeamId!,
        awayCode: a?.code ?? t.awayTeamId!.toUpperCase(),
        awayName: a?.name ?? t.awayTeamId!,
        scoreDisplay: formatTieScore(t),
        outcomeNote: w ? `${w.name} advanced (${decidedLabel})` : decidedLabel,
        isKnockout: true,
      };
    });

  const groupSummary = summarizeGroupHighlights(cycleFixtures, teamById);

  const champId = finalTie?.winnerId ?? cycleStandings.A1[0]?.team.id ?? 'esp';
  const champTeam = teamById.get(champId) ?? teams[0];
  const finalHome = finalTie?.homeTeamId ? teamById.get(finalTie.homeTeamId) : undefined;
  const finalAway = finalTie?.awayTeamId ? teamById.get(finalTie.awayTeamId) : undefined;
  const runnerUpTeam =
    finalTie && finalHome && finalAway
      ? finalHome.id === champTeam.id
        ? finalAway
        : finalHome
      : cycleStandings.A2[0]?.team ?? teams[1];

  const finalScoreline = finalTie
    ? `${finalHome?.code ?? champTeam.code} ${finalTie.leg1HomeGoals ?? 0}–${
        finalTie.leg1AwayGoals ?? 0
      } ${finalAway?.code ?? runnerUpTeam.code}${
        finalTie.decidedBy === 'penalties'
          ? ' (Pens)'
          : finalTie.decidedBy === 'extra_time'
          ? ' (a.e.t.)'
          : ''
      }`
    : 'Group Phase Completed (Finals Pending)';

  const rankings = computeOverallCycleRankings(
    cycleStandings,
    cycleFixtures,
    finalTie ? champTeam.id : null,
    finalTie ? runnerUpTeam.id : null
  );

  const champStar =
    INTERNATIONAL_PLAYERS.find((p) => p.teamId === champTeam.id) ?? INTERNATIONAL_PLAYERS[0];
  const topCycleScorer =
    [...INTERNATIONAL_PLAYERS].sort(
      (a, b) => (b.cycle2026Goals ?? b.unlGoals) - (a.cycle2026Goals ?? a.unlGoals)
    )[cycleNumber % 5] ?? champStar;

  const analytics = buildTacticalAndPitchAnalytics({
    champTeam,
    runnerUpTeam,
    seed: 202600 + cycleNumber * 313 + (runNonce % 700),
    knockoutTies,
    groupSummary,
    topScorerLabel: `${topCycleScorer.name} (${
      Math.max(5, (topCycleScorer.cycle2026Goals ?? topCycleScorer.unlGoals) + (cycleNumber % 3))
    } goals)`,
    potfWinner: `${champStar.name} (${champTeam.code})`,
  });

  return {
    id,
    yearLabel,
    editionTitle,
    cycleType: 'simulated',
    championId: champTeam.id,
    championCode: champTeam.code,
    championName: mode === 'group_stage' && !finalTie ? `${champTeam.name} (Seed #1)` : champTeam.name,
    runnerUpCode: runnerUpTeam.code,
    runnerUpName: runnerUpTeam.name,
    finalScoreline,
    finalsHost: mode === 'group_stage' && !finalTie ? 'Group Stage Complete' : 'Simulated Finals Host',
    totalMatches: groupSummary.totalMatches + knockoutMatches.length,
    totalGoals:
      groupSummary.totalGoals +
      knockoutTies.reduce(
        (sum, t) =>
          sum +
          (t.leg1HomeGoals ?? 0) +
          (t.leg1AwayGoals ?? 0) +
          (t.leg2HomeGoals ?? 0) +
          (t.leg2AwayGoals ?? 0),
        0
      ),
    avgGoalsPerMatch: groupSummary.avgGoalsPerMatch,
    biggestWinLabel: groupSummary.biggestWinLabel,
    matchRecords: [...knockoutMatches, ...groupSummary.groupHighlights],
    teamRankings: rankings,
    analytics,
    dataDisclaimer: scenarioTitle
      ? `Simulated Cycle (${scenarioTitle}) — generated by Poisson Elo & knockout simulation engine.`
      : 'Simulated Cycle — group stage fixtures simulated via Elo & home/away modifiers.',
  };
}

export function buildBaselineHistoricalPerformanceCycles(
  teams: NationalTeam[]
): HistoricalPerformanceCycle[] {
  const teamById = new Map(teams.map((t) => [t.id, t]));
  const completedEditions = HISTORICAL_EDITIONS.filter((e) => e.status === 'completed').reverse();

  return completedEditions.map((ed, idx) => {
    const seedYear = parseInt(ed.edition.slice(0, 4), 10) || 2018 + idx * 2;
    const rng = createSeededRng(seedYear * 137 + 42);

    const simFixtures = INITIAL_FIXTURES.map((fx) => {
      const h = teamById.get(fx.homeTeamId);
      const a = teamById.get(fx.awayTeamId);
      if (!h || !a) return fx;
      return simulateFixtureResult(fx, h, a, rng);
    });
    const simStandings = calculateAllLeagueStandings(teams, simFixtures);
    const groupSummary = summarizeGroupHighlights(simFixtures, teamById);

    const champId = ed.championCode.toLowerCase();
    const runnerId = ed.runnerUpCode.toLowerCase();
    const thirdId = ed.thirdPlaceCode.toLowerCase();
    const fourthId = ed.fourthPlaceCode.toLowerCase();

    const champTeam = TEAM_BY_ID.get(champId) ?? teams[0];
    const runnerTeam = TEAM_BY_ID.get(runnerId) ?? teams[1];
    const thirdTeam = TEAM_BY_ID.get(thirdId) ?? teams[2];
    const fourthTeam = TEAM_BY_ID.get(fourthId) ?? teams[3];

    const finalRecord: CycleMatchSummaryRecord = {
      id: `hist-final-${ed.edition}`,
      stageLabel: 'Championship Final',
      dateLabel: ed.finalDate ?? ed.years,
      homeTeamId: champTeam.id,
      homeCode: ed.championCode,
      homeName: ed.champion,
      awayTeamId: runnerTeam.id,
      awayCode: ed.runnerUpCode,
      awayName: ed.runnerUp,
      scoreDisplay: ed.finalScore,
      outcomeNote: `${ed.finalVenue} · Att: ${ed.finalAttendance}`,
      isKnockout: true,
    };

    const thirdPlaceRecord: CycleMatchSummaryRecord = {
      id: `hist-3rd-${ed.edition}`,
      stageLabel: 'Third-Place Play-off',
      dateLabel: ed.finalDate ?? ed.years,
      homeTeamId: thirdTeam.id,
      homeCode: ed.thirdPlaceCode,
      homeName: ed.thirdPlace,
      awayTeamId: fourthTeam.id,
      awayCode: ed.fourthPlaceCode,
      awayName: ed.fourthPlace,
      scoreDisplay: '3rd Place',
      outcomeNote: `${ed.thirdPlace} finished 3rd · ${ed.fourthPlace} finished 4th`,
      isKnockout: true,
    };

    const rawRankings = computeOverallCycleRankings(simStandings, simFixtures);

    const podiumIds = [champTeam.id, runnerTeam.id, thirdTeam.id, fourthTeam.id];
    const podiumLabels = [
      'Champion (Official)',
      'Runners-up (Official)',
      '3rd Place (Official)',
      '4th Place (Official)',
    ];
    const podiumRows: CycleRankingRow[] = [];
    const remainingRows: CycleRankingRow[] = [];

    for (const r of rawRankings) {
      const pIdx = podiumIds.indexOf(r.teamId);
      if (pIdx !== -1) {
        podiumRows[pIdx] = {
          ...r,
          rank: pIdx + 1,
          statusLabel: podiumLabels[pIdx],
        };
      } else {
        remainingRows.push(r);
      }
    }

    const combinedRankings: CycleRankingRow[] = [
      ...podiumRows.filter(Boolean),
      ...remainingRows.map((r, i) => ({
        ...r,
        rank: podiumRows.filter(Boolean).length + i + 1,
      })),
    ];

    const analytics = buildTacticalAndPitchAnalytics({
      champTeam,
      runnerUpTeam: runnerTeam,
      seed: seedYear * 251 + 19,
      knockoutTies: [],
      groupSummary,
      topScorerLabel: ed.topScorer,
      potfWinner: HISTORICAL_POTF_BY_EDITION[ed.edition] ?? `${ed.finalPotm?.playerName ?? champTeam.captain} (${ed.championCode})`,
    });
    analytics.penaltyShootouts = ed.finalScore.includes('pens') ? 1 : 0;

    return {
      id: `hist-${ed.edition}`,
      yearLabel: ed.edition,
      editionTitle: `${ed.edition} UEFA Nations League`,
      cycleType: 'historical_verified',
      championId: champTeam.id,
      championCode: ed.championCode,
      championName: ed.champion,
      runnerUpCode: ed.runnerUpCode,
      runnerUpName: ed.runnerUp,
      finalScoreline: ed.finalScoreline ?? `${ed.champion} ${ed.finalScore} ${ed.runnerUp}`,
      finalsHost: ed.finalsHost,
      totalMatches: groupSummary.totalMatches + 4,
      totalGoals: groupSummary.totalGoals + 10,
      avgGoalsPerMatch: groupSummary.avgGoalsPerMatch,
      biggestWinLabel: groupSummary.biggestWinLabel,
      matchRecords: [finalRecord, thirdPlaceRecord, ...groupSummary.groupHighlights],
      teamRankings: combinedRankings,
      analytics,
      dataDisclaimer:
        'Official Finals podium, scoreline & top scorer verified; group-stage breakdown & tactical radar modelled for cycle comparison.',
    };
  });
}
