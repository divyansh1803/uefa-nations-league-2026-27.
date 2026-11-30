import test from 'node:test';
import assert from 'node:assert/strict';
import { NATIONAL_TEAMS, TEAM_BY_ID } from '../data/nationalTeams';
import { INITIAL_FIXTURES } from '../data/fixtures';
import {
  computeMatchProbabilities,
  createSeededRng,
  runTournamentMonteCarlo,
  simulateFixtureResult,
} from './simulationEngine';

test('match probabilities sum to 100 and favor stronger home side', () => {
  const spain = TEAM_BY_ID.get('esp')!;
  const sanMarino = TEAM_BY_ID.get('smr')!;
  const probs = computeMatchProbabilities(spain, sanMarino);
  assert.equal(probs.homeWinPct + probs.drawPct + probs.awayWinPct, 100);
  assert.ok(probs.homeWinPct > probs.awayWinPct);
});

test('simulateFixtureResult produces deterministic scores when seeded', () => {
  const fx = INITIAL_FIXTURES.find((f) => f.status === 'scheduled')!;
  const home = TEAM_BY_ID.get(fx.homeTeamId)!;
  const away = TEAM_BY_ID.get(fx.awayTeamId)!;

  const resA = simulateFixtureResult(fx, home, away, createSeededRng(12345));
  const resB = simulateFixtureResult(fx, home, away, createSeededRng(12345));

  assert.equal(resA.status, 'finished');
  assert.equal(resA.homeScore, resB.homeScore);
  assert.equal(resA.awayScore, resB.awayScore);
});

test('Monte Carlo tournament predictor outputs valid probabilities across all 16 League A teams', () => {
  const odds = runTournamentMonteCarlo(NATIONAL_TEAMS, INITIAL_FIXTURES, 250, 202627);
  assert.equal(odds.length, 16);
  const sumTitlePct = odds.reduce((s, o) => s + o.titlePct, 0);
  assert.ok(sumTitlePct > 98 && sumTitlePct < 102, `Expected ~100%, got ${sumTitlePct}`);
});
