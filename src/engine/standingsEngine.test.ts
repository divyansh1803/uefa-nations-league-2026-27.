import test from 'node:test';
import assert from 'node:assert/strict';
import { NATIONAL_TEAMS } from '../data/nationalTeams';
import { INITIAL_FIXTURES } from '../data/fixtures';
import {
  calculateAllLeagueStandings,
  calculateGroupStandings,
  compute2028TransitionAllocation,
} from './standingsEngine';
import { buildKnockoutBracketFromStandings } from './simulationEngine';
import { FixtureMatch } from '../types/competition';

test('official 2026-27 database includes all 54 associations in exact UEFA groups', () => {
  assert.equal(NATIONAL_TEAMS.length, 54);
  const groupCounts = new Map<string, number>();
  for (const t of NATIONAL_TEAMS) {
    groupCounts.set(t.group, (groupCounts.get(t.group) ?? 0) + 1);
  }
  assert.equal(groupCounts.size, 14);
  assert.equal(groupCounts.get('A1'), 4);
  assert.equal(groupCounts.get('D1'), 3);
  assert.equal(groupCounts.get('D2'), 3);
});

test('head-to-head points and GD break equal points in League A group (Article 15)', () => {
  const threeWayFixtures: FixtureMatch[] = [
    {
      id: 't1',
      league: 'A',
      group: 'A1',
      matchday: 1,
      date: '2026-09-25',
      kickoffUtc: '19:45',
      stadiumId: 'stade-de-france',
      homeTeamId: 'fra',
      awayTeamId: 'ita',
      homeScore: 2,
      awayScore: 0,
      status: 'finished',
      dataOrigin: 'user_prediction',
      isSimulated: false,
      referee: 'Test Referee',
    },
    {
      id: 't2',
      league: 'A',
      group: 'A1',
      matchday: 2,
      date: '2026-09-28',
      kickoffUtc: '19:45',
      stadiumId: 'san-siro',
      homeTeamId: 'ita',
      awayTeamId: 'bel',
      homeScore: 5,
      awayScore: 0,
      status: 'finished',
      dataOrigin: 'user_prediction',
      isSimulated: false,
      referee: 'Test Referee',
    },
    {
      id: 't3',
      league: 'A',
      group: 'A1',
      matchday: 3,
      date: '2026-10-02',
      kickoffUtc: '19:45',
      stadiumId: 'king-baudouin',
      homeTeamId: 'bel',
      awayTeamId: 'fra',
      homeScore: 1,
      awayScore: 0,
      status: 'finished',
      dataOrigin: 'user_prediction',
      isSimulated: false,
      referee: 'Test Referee',
    },
  ];

  // 3-way tie on 3 pts: ITA +3 H2H GD, FRA +1 H2H GD, BEL -4 H2H GD
  const threeWayRows = calculateGroupStandings('A1', NATIONAL_TEAMS, threeWayFixtures);
  assert.equal(threeWayRows[0].team.id, 'ita');
  assert.equal(threeWayRows[1].team.id, 'fra');
  assert.equal(threeWayRows[2].team.id, 'bel');

  // 2-team tie on 3 pts: FRA beat ITA 2-0, ITA beat TUR 4-0 (ITA has higher overall GD/GF, FRA wins H2H)
  const twoTeamTie: FixtureMatch[] = [
    threeWayFixtures[0],
    {
      ...threeWayFixtures[1],
      homeTeamId: 'ita',
      awayTeamId: 'tur',
      homeScore: 4,
      awayScore: 0,
    },
  ];
  const twoTeamRows = calculateGroupStandings('A1', NATIONAL_TEAMS, twoTeamTie);
  assert.equal(twoTeamRows[0].team.id, 'fra');
  assert.equal(twoTeamRows[1].team.id, 'ita');
});

test('2026-27 transition allocates exactly 18 League A, 18 League B, and 18 League C teams for 2028-29', () => {
  const standings = calculateAllLeagueStandings(NATIONAL_TEAMS, INITIAL_FIXTURES);
  const bracket = buildKnockoutBracketFromStandings(standings);
  const allocation = compute2028TransitionAllocation(standings, bracket.playoffs);

  assert.equal(allocation.leagueA.length, 18);
  assert.equal(allocation.leagueB.length, 18);
  assert.equal(allocation.leagueC.length, 18);

  const uniqueIds = new Set([
    ...allocation.leagueA.map((t) => t.id),
    ...allocation.leagueB.map((t) => t.id),
    ...allocation.leagueC.map((t) => t.id),
  ]);
  assert.equal(uniqueIds.size, 54);
});
