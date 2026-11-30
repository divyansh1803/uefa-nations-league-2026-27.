import test from 'node:test';
import assert from 'node:assert/strict';
import { NATIONAL_TEAMS } from '../data/nationalTeams';
import { INITIAL_FIXTURES } from '../data/fixtures';
import {
  buildPlayoffLegFixtures,
  fetchDynamicPlayoffFixtures,
  resolvePlayoffTies,
} from './playoffFixturesService';

test('resolvePlayoffTies produces all 4 League A/B and 4 League B/C ties with simulated score overlay', () => {
  const baseline = resolvePlayoffTies(NATIONAL_TEAMS, INITIAL_FIXTURES);
  assert.equal(baseline.length, 8);

  const ab = baseline.filter((t) => t.tierLabel === 'League A/B');
  const bc = baseline.filter((t) => t.tierLabel === 'League B/C');
  assert.equal(ab.length, 4);
  assert.equal(bc.length, 4);

  // Overlay simulated scores onto first League A/B tie
  const first = baseline[0];
  const overlaid = resolvePlayoffTies(NATIONAL_TEAMS, INITIAL_FIXTURES, [
    {
      ...first,
      leg1HomeGoals: 2,
      leg1AwayGoals: 1,
      leg2HomeGoals: 1,
      leg2AwayGoals: 1,
      winnerId: first.higherSeedTeamId,
    },
  ]);

  assert.equal(overlaid[0].leg1HomeGoals, 2);
  assert.equal(overlaid[0].leg2AwayGoals, 1);
  assert.equal(overlaid[0].winnerId, first.higherSeedTeamId);
});

test('buildPlayoffLegFixtures includes all 16 two-leg fixtures including Cyprus vs North Macedonia Leg 1', () => {
  const ties = resolvePlayoffTies(NATIONAL_TEAMS, INITIAL_FIXTURES);
  const legs = buildPlayoffLegFixtures(ties);

  assert.equal(legs.length, 16);
  const cypLeg1 = legs.find(
    (l) => l.homeTeamId === 'cyp' && l.awayTeamId === 'mkd' && l.leg === 1
  );
  assert.ok(cypLeg1, 'Expected Cyprus vs North Macedonia Leg 1 fixture');
  assert.equal(cypLeg1.tierLabel, 'League B/C');
  assert.match(cypLeg1.dateIstLabel, /25 March/);
  assert.ok(cypLeg1.venueName.length > 0);

  const denLeg2 = legs.find(
    (l) => l.homeTeamId === 'den' && l.awayTeamId === 'bih' && l.leg === 2
  );
  assert.ok(denLeg2, 'Expected Denmark vs Bosnia and Herzegovina Leg 2 fixture');
  assert.equal(denLeg2.tierLabel, 'League A/B');
  assert.equal(denLeg2.venueName, 'Parken Stadium');
});

test('fetchDynamicPlayoffFixtures resolves dynamically without stalling even when offline or mocked', async () => {
  const payload = await fetchDynamicPlayoffFixtures(NATIONAL_TEAMS, INITIAL_FIXTURES, []);
  assert.equal(payload.ties.length, 8);
  assert.equal(payload.abTies.length, 4);
  assert.equal(payload.bcTies.length, 4);
  assert.equal(payload.legs.length, 16);
  assert.ok(
    payload.sourceStatus === 'live-verified' || payload.sourceStatus === 'engine-synced'
  );
});
