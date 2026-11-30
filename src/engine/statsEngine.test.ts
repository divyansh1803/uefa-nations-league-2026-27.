import assert from 'node:assert/strict';
import test from 'node:test';
import { INITIAL_FIXTURES } from '../data/fixtures';
import { NATIONAL_CAPTAINS } from '../data/nationalCaptains';
import { NATIONAL_TEAMS } from '../data/nationalTeams';
import { KnockoutTie, MatchStats, FixtureMatch } from '../types/competition';
import { computeShootoutGridLayout } from '../components/shared/BroadcastGraphics';
import {
  computeCaptaincyStabilityByLeague,
  computeEliteForecastProbabilities,
  computeNationShootoutHistory,
  computeNationStreaks,
  computePitchZoneTelemetry,
  computeTeamSpiritProfile,
  disciplinaryStats,
  generateD3PitchDensityField,
  getDerbyMatchMetadata,
} from './statsEngine';
import {
  buildAllNationSquadDepths,
  buildHighestRatedXiForFormation,
} from './squadAnalytics';

function makeStats(
  homeYellowCards: number,
  awayYellowCards: number,
  homeRedCards: number,
  awayRedCards: number
): MatchStats {
  return {
    homePossession: 50,
    awayPossession: 50,
    homeShots: 10,
    awayShots: 10,
    homeShotsOnTarget: 4,
    awayShotsOnTarget: 4,
    homeXg: 1.2,
    awayXg: 1.1,
    homePassAcc: 84,
    awayPassAcc: 82,
    homeYellowCards,
    awayYellowCards,
    homeRedCards,
    awayRedCards,
  };
}

function makeFixture(
  id: string,
  homeTeamId: string,
  awayTeamId: string,
  stats: MatchStats,
  status: FixtureMatch['status'] = 'finished',
  homeScore = 1,
  awayScore = 1,
  date = '2026-09-24',
  matchday = 1
): FixtureMatch {
  return {
    id,
    league: 'A',
    group: 'A1',
    matchday,
    date,
    kickoffUtc: '19:45',
    stadiumId: 'std-1',
    homeTeamId,
    awayTeamId,
    homeScore,
    awayScore,
    status,
    dataOrigin: 'official',
    isSimulated: false,
    referee: 'Clément Turpin (France)',
    stats,
  };
}

test('disciplinaryStats aggregates red and yellow cards for each nation from finished fixtures', () => {
  const sampleFixtures: FixtureMatch[] = [
    makeFixture('m1', 'esp', 'cze', makeStats(1, 3, 0, 1), 'finished'),
    makeFixture('m2', 'cze', 'esp', makeStats(2, 1, 1, 0), 'finished'),
    makeFixture('m3', 'fra', 'ita', makeStats(2, 2, 0, 0), 'finished'),
    // Scheduled fixture must be ignored
    makeFixture('m4', 'esp', 'fra', makeStats(5, 5, 2, 2), 'scheduled'),
  ];

  const asc = disciplinaryStats(sampleFixtures, undefined, { sortBy: 'redCardsAsc' });
  assert.equal(asc.length, 4);

  const byId = new Map(asc.map((r) => [r.teamId, r]));
  assert.equal(byId.get('cze')?.redCards, 2);
  assert.equal(byId.get('cze')?.yellowCards, 5);
  assert.equal(byId.get('cze')?.disciplinePoints, 5 + 2 * 3);
  assert.equal(byId.get('cze')?.matchesPlayed, 2);

  assert.equal(byId.get('esp')?.redCards, 0);
  assert.equal(byId.get('esp')?.yellowCards, 2);
  assert.equal(byId.get('esp')?.disciplinePoints, 2);

  // Most disciplined (fewest red cards, then fewest yellows) is Spain first, Czechia last
  assert.equal(asc[0].teamId, 'esp');
  assert.equal(asc[asc.length - 1].teamId, 'cze');

  // Reversing by red cards puts Czechia first
  const desc = disciplinaryStats(sampleFixtures, undefined, { sortBy: 'redCardsDesc' });
  assert.equal(desc[0].teamId, 'cze');
  assert.equal(desc[0].redCards, 2);
});

test('disciplinaryStats aggregates all 54 nations from INITIAL_FIXTURES and supports league filtering', () => {
  const allRows = disciplinaryStats(INITIAL_FIXTURES, NATIONAL_TEAMS, {
    sortBy: 'redCardsAsc',
  });
  assert.equal(allRows.length, NATIONAL_TEAMS.length);
  assert.ok(allRows.every((r) => r.matchesPlayed > 0));
  for (let i = 1; i < allRows.length; i++) {
    assert.ok(allRows[i - 1].redCards <= allRows[i].redCards);
  }

  const leagueARows = disciplinaryStats(INITIAL_FIXTURES, NATIONAL_TEAMS, {
    leagueFilter: 'A',
    sortBy: 'redCardsDesc',
  });
  assert.equal(leagueARows.length, 16);
  assert.ok(leagueARows.every((r) => r.league === 'A'));
  for (let i = 1; i < leagueARows.length; i++) {
    assert.ok(leagueARows[i - 1].redCards >= leagueARows[i].redCards);
  }
});

test('computeNationStreaks tracks W/D/L streaks and highlights longest active unbeaten run across 54 nations', () => {
  const summary = computeNationStreaks(INITIAL_FIXTURES, NATIONAL_TEAMS);
  assert.equal(summary.rows.length, 54);
  assert.ok(summary.longestActiveUnbeatenRun > 0);
  assert.ok(summary.longestActiveUnbeatenTeams.length >= 1);

  const synthetic: FixtureMatch[] = [
    makeFixture('s1', 'esp', 'fra', makeStats(1, 1, 0, 0), 'finished', 2, 1, '2026-09-01', 1),
    makeFixture('s2', 'fra', 'esp', makeStats(1, 1, 0, 0), 'finished', 1, 1, '2026-09-05', 2),
    makeFixture('s3', 'esp', 'ita', makeStats(1, 1, 0, 0), 'finished', 3, 0, '2026-10-01', 3),
  ];
  const subset = NATIONAL_TEAMS.filter((t) => ['esp', 'fra', 'ita'].includes(t.id));
  const synSummary = computeNationStreaks(synthetic, subset);
  assert.equal(synSummary.longestActiveUnbeatenRun, 3);
  assert.equal(synSummary.longestActiveUnbeatenTeams[0].teamId, 'esp');
  const espRow = synSummary.rows.find((r) => r.teamId === 'esp');
  assert.equal(espRow?.currentStreakType, 'W');
  assert.equal(espRow?.currentStreakCount, 1);
  assert.equal(espRow?.currentUnbeatenRun, 3);
});

test('computePitchZoneTelemetry reconciles defensive + midfield + attacking percentages to 100% for all 54 teams', () => {
  for (const team of NATIONAL_TEAMS) {
    const telemetry = computePitchZoneTelemetry(team);
    assert.equal(
      telemetry.defensivePct + telemetry.midfieldPct + telemetry.attackingPct,
      100,
      `Pitch zone split must equal 100% for ${team.id}`
    );
    for (const z of Object.values(telemetry.zones)) {
      assert.equal(
        z.channels.leftPct + z.channels.centerPct + z.channels.rightPct,
        100,
        `Channel split must equal 100% for ${team.id} ${z.zone}`
      );
    }
  }
});

test('squadAnalytics builds depth heatmap for all 54 nations and complete 11-man Tactical Board XI', () => {
  const depths = buildAllNationSquadDepths(NATIONAL_TEAMS);
  assert.equal(depths.length, 54);
  for (const d of depths) {
    assert.ok(d.totalTracked >= 11, `Expected >=11 tracked players for ${d.team.id}`);
    const xi = buildHighestRatedXiForFormation(d.team, d.team.formation);
    assert.equal(xi.slots.length, 11);
  }
});

test('NATIONAL_CAPTAINS includes November 2026 MD5-6 matchday captain and status for all 54 nations', () => {
  assert.equal(NATIONAL_CAPTAINS.length, 54);
  const standIns = NATIONAL_CAPTAINS.filter((c) => c.matchdayCaptainStatus === 'Stand-in');
  const regulars = NATIONAL_CAPTAINS.filter((c) => c.matchdayCaptainStatus === 'Regular captain');
  assert.ok(standIns.length >= 10, 'Expected stand-in captains across Nov 2026 window');
  assert.ok(regulars.length >= 25, 'Expected regular captains across Nov 2026 window');
  for (const c of NATIONAL_CAPTAINS) {
    assert.ok(c.matchdayCaptain && c.matchdayCaptain.length > 0, `Missing matchdayCaptain for ${c.countryId}`);
    assert.ok(c.matchdayCaptainStatus, `Missing matchdayCaptainStatus for ${c.countryId}`);
    assert.ok(c.latestMatchLabel, `Missing latestMatchLabel for ${c.countryId}`);
  }

  const stability = computeCaptaincyStabilityByLeague(NATIONAL_CAPTAINS);
  assert.equal(stability.totalTeams, 54);
  assert.equal(stability.leagues.length, 4);
  assert.equal(stability.highestRotationLeague.league, 'B');
  for (const row of stability.leagues) {
    assert.equal(row.regularCount + row.alternateTotal, row.totalTeams);
    assert.equal(row.stabilityPct + row.alternatePct, 100);
  }
});

test('computePitchZoneTelemetry touch totals and generateD3PitchDensityField spatial bounds', () => {
  const esp = NATIONAL_TEAMS.find((t) => t.id === 'esp')!;
  const fx = INITIAL_FIXTURES.find((f) => f.homeTeamId === 'esp' || f.awayTeamId === 'esp');
  const telemetry = computePitchZoneTelemetry(esp, fx);
  const zoneTouchesSum =
    telemetry.zones.defensive.touchesEstimate +
    telemetry.zones.midfield.touchesEstimate +
    telemetry.zones.attacking.touchesEstimate;
  assert.equal(zoneTouchesSum, telemetry.totalTouchesEstimate);

  const densityPoints = generateD3PitchDensityField(esp, telemetry, fx);
  assert.ok(densityPoints.length > 30);
  for (const pt of densityPoints) {
    assert.ok(pt.x >= 6 && pt.x <= 94, `Expected x in [6,94], got ${pt.x}`);
    assert.ok(pt.y >= 6 && pt.y <= 56, `Expected y in [6,56], got ${pt.y}`);
    assert.ok(pt.weight > 0);
  }
});

test('computeShootoutGridLayout balances columns and card width for standard and sudden-death lengths', () => {
  for (const rounds of [5, 7, 10, 12, 16, 20]) {
    const layout = computeShootoutGridLayout(rounds);
    assert.equal(layout.totalRounds, rounds);
    assert.ok(layout.columnsPerRow >= 5);
    assert.ok(layout.columnsPerRow * layout.rowCount >= rounds);
    assert.ok(layout.cardMaxWidthPx >= 440 && layout.cardMaxWidthPx <= 720);
  }
});

test('computeEliteForecastProbabilities sums to 100% across 54 nations and detects Derby H2H biggest margin', () => {
  const ger = NATIONAL_TEAMS.find((t) => t.id === 'ger')!;
  const ned = NATIONAL_TEAMS.find((t) => t.id === 'ned')!;
  const forecast = computeEliteForecastProbabilities(ger, ned, INITIAL_FIXTURES);
  assert.equal(forecast.homeWinPct + forecast.drawPct + forecast.awayWinPct, 100);
  assert.ok(forecast.expectedHomeGoals > 0 && forecast.expectedAwayGoals > 0);

  const derby = getDerbyMatchMetadata('ger', 'ned', INITIAL_FIXTURES);
  assert.equal(derby.isDerby, true);
  assert.ok(derby.tournamentMeetings >= 2);
  assert.ok(derby.biggestMargin !== null);
  assert.equal(derby.biggestMargin?.margin, 5);
  assert.equal(derby.biggestMargin?.winnerCode, 'GER');
});

test('computeNationShootoutHistory accurately tallies knockout penalty ties and drawn group tie-breakers', () => {
  const sampleKo: KnockoutTie[] = [
    {
      id: 'qf-test',
      round: 'quarter_final',
      label: 'QF1',
      homeSeedLabel: 'A1 Winner',
      awaySeedLabel: 'A2 Runner-up',
      homeTeamId: 'esp',
      awayTeamId: 'fra',
      leg1HomeGoals: 1,
      leg1AwayGoals: 1,
      leg2HomeGoals: 1,
      leg2AwayGoals: 1,
      winnerId: 'esp',
      decidedBy: 'penalties',
    },
  ];

  const koOnly = computeNationShootoutHistory({
    teamId: 'esp',
    quarterFinals: sampleKo,
    fixtures: INITIAL_FIXTURES,
    includeGroupDraws: false,
  });
  assert.equal(koOnly.rows.length, 1);
  assert.equal(koOnly.shootoutWins, 1);
  assert.equal(koOnly.shootoutLosses, 0);
  assert.ok(koOnly.totalKicksTaken >= 4);
  assert.ok(koOnly.overallConversionPct > 0 && koOnly.overallConversionPct <= 100);

  const withDraws = computeNationShootoutHistory({
    teamId: 'esp',
    quarterFinals: sampleKo,
    fixtures: INITIAL_FIXTURES,
    includeGroupDraws: true,
  });
  assert.ok(withDraws.rows.length >= 1);
  assert.equal(withDraws.shootoutWins + withDraws.shootoutLosses, withDraws.rows.length);
});

test('computeTeamSpiritProfile yields valid 0-100 morale, cohesion, and form scores across all 54 teams', () => {
  for (const team of NATIONAL_TEAMS) {
    const spirit = computeTeamSpiritProfile(team, INITIAL_FIXTURES, NATIONAL_TEAMS);
    assert.ok(spirit.aggregateMorale >= 0 && spirit.aggregateMorale <= 100);
    assert.ok(spirit.tacticalCohesion >= 0 && spirit.tacticalCohesion <= 100);
    assert.ok(spirit.formRating >= 0 && spirit.formRating <= 100);
    assert.equal(spirit.axes.length, 5);
  }
});

