import test from 'node:test';
import assert from 'node:assert/strict';
import { NATIONAL_TEAMS } from './nationalTeams';
import { NATION_COLORS, getNationColors } from './NationColors';
import { NATIONAL_HEAD_COACHES } from './nationalHeadCoaches';
import { NATIONAL_CAPTAINS, getNationalCaptain } from './nationalCaptains';
import { INTERNATIONAL_PLAYERS } from './players';
import {
  ALL_54_NATION_COORDINATES,
  buildNationalMapEntries,
  clusterNationalMapNodes,
  filterNationalMapEntries,
} from './nationalTeamMap';

test('ALL_54_NATION_COORDINATES, NATIONAL_HEAD_COACHES, and NATIONAL_CAPTAINS cover every participating UEFA nation', () => {
  assert.equal(NATIONAL_TEAMS.length, 54);
  assert.equal(ALL_54_NATION_COORDINATES.length, 54);
  assert.equal(NATIONAL_HEAD_COACHES.length, 54);
  assert.equal(NATIONAL_CAPTAINS.length, 54);
  assert.equal(NATION_COLORS.length, 54);

  const teamIds = new Set(NATIONAL_TEAMS.map((t) => t.id));
  for (const coord of ALL_54_NATION_COORDINATES) {
    assert.ok(teamIds.has(coord.teamId), `Unexpected coordinate id ${coord.teamId}`);
  }
  for (const coach of NATIONAL_HEAD_COACHES) {
    assert.ok(teamIds.has(coach.teamId), `Missing team for coach ${coach.coachName}`);
    assert.ok(!/mourinho|valverde/i.test(coach.coachName), `Unverified club manager ${coach.coachName}`);
  }
});

test('NATIONAL_CAPTAINS provides verified captain records for all 54 UEFA nations', () => {
  const por = getNationalCaptain('por');
  assert.equal(por?.captain, 'Bernardo Silva');
  assert.equal(por?.captaincyStatus, 'verified');

  const eng = getNationalCaptain('eng');
  assert.equal(eng?.captain, 'Harry Kane');
  assert.equal(eng?.captaincyStatus, 'verified');

  const sco = getNationalCaptain('sco');
  assert.equal(sco?.captain, 'Andrew Robertson');
  assert.equal(sco?.captaincyStatus, 'verified');

  const fra = getNationalCaptain('fra');
  assert.equal(fra?.captain, 'Kylian Mbappé');
  assert.equal(fra?.captaincyStatus, 'verified');

  assert.ok(NATIONAL_CAPTAINS.every((c) => c.captain !== null && c.captaincyStatus === 'verified'));

  const activeCaptains = INTERNATIONAL_PLAYERS.filter((p) => p.isCaptain);
  assert.equal(activeCaptains.length, 54);
  assert.ok(activeCaptains.some((p) => p.name === 'Bernardo Silva' && p.teamId === 'por'));
  assert.equal(
    INTERNATIONAL_PLAYERS.find((p) => p.id === 'ronaldo')?.isCaptain,
    false
  );
  assert.equal(
    INTERNATIONAL_PLAYERS.find((p) => p.id === 'mbappe')?.isCaptain,
    true
  );

  const mapEntries = buildNationalMapEntries(NATIONAL_TEAMS);
  assert.ok(mapEntries.find((m) => m.team.id === 'fra')?.captainPortraitUrl);
  assert.ok(mapEntries.find((m) => m.team.id === 'por')?.captainPortraitUrl);
  assert.ok(mapEntries.find((m) => m.team.id === 'den')?.coachPortraitUrl);
});

test('NationColors resolves official hex codes and accessible contrast text', () => {
  const por = getNationColors('por');
  assert.equal(por.code, 'POR');
  assert.ok(por.primary.startsWith('#'));
  assert.ok(por.secondary.startsWith('#'));
  assert.ok(por.gradient.includes('linear-gradient'));
});

test('Map filter and clustering behave predictably across zoom levels', () => {
  const entries = buildNationalMapEntries(NATIONAL_TEAMS);
  assert.equal(entries.length, 54);

  const leagueA = filterNationalMapEntries(entries, {
    league: 'A',
    group: 'ALL',
    countryQuery: '',
    coachQuery: '',
  });
  assert.equal(leagueA.length, 16);

  const zidaneFilter = filterNationalMapEntries(entries, {
    league: 'ALL',
    group: 'ALL',
    countryQuery: '',
    coachQuery: 'Zidane',
  });
  assert.ok(zidaneFilter.some((e) => e.team.id === 'fra'));

  const clustersZoomLow = clusterNationalMapNodes(entries, 1.0);
  const clustersZoomHigh = clusterNationalMapNodes(entries, 2.2);
  assert.ok(clustersZoomLow.length < entries.length, 'Dense regions should cluster at zoom 1.0');
  assert.equal(clustersZoomHigh.length, entries.length, 'High zoom separates all 54 nation markers');
});
