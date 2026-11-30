import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateHaversineKm,
  findNearestStadiums,
  projectOrthographicPoint,
} from './geoUtils';
import { INTERNATIONAL_STADIUMS } from '../data/stadiums';

test('calculateHaversineKm computes realistic London to Paris distance', () => {
  const dist = calculateHaversineKm(51.556, -0.2796, 48.9245, 2.3602);
  assert.ok(dist > 330 && dist < 365, `Expected ~345km, got ${dist}`);
});

test('findNearestStadiums returns 3 closest distinct stadiums sorted ascending', () => {
  const wembley = INTERNATIONAL_STADIUMS.find((s) => s.id === 'wembley');
  assert.ok(wembley);
  const nearest = findNearestStadiums(wembley, INTERNATIONAL_STADIUMS, 3);
  assert.equal(nearest.length, 3);
  assert.ok(nearest[0].distanceKm <= nearest[1].distanceKm);
  assert.ok(nearest[1].distanceKm <= nearest[2].distanceKm);
  assert.ok(nearest.every((n) => n.stadium.id !== 'wembley'));
});

test('projectOrthographicPoint hides antipodal coordinates and shows centered Europe', () => {
  const london = projectOrthographicPoint(51.5, -0.1, 48, 12);
  const sydney = projectOrthographicPoint(-33.8, 151.2, 48, 12);
  assert.equal(london.visible, true);
  assert.equal(sydney.visible, false);
});
