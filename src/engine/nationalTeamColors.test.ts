import test from 'node:test';
import assert from 'node:assert/strict';
import { NATIONAL_TEAMS } from '../data/nationalTeams';
import {
  NATIONAL_TEAM_COLORS,
  getNationalFlagColors,
  getNationalGradient,
  getNationalKitColors,
  getNationalTeamColors,
  getNationalTheme,
  getNationalThemeCssVars,
  validateAll54TeamColors,
} from '../data/nationalTeamColors';

test('covers all 54 UEFA Nations League national associations with valid HEX palettes', () => {
  assert.equal(NATIONAL_TEAMS.length, 54);
  assert.equal(NATIONAL_TEAM_COLORS.length, 54);

  const report = validateAll54TeamColors(NATIONAL_TEAMS);
  assert.equal(report.valid, true, `Missing: ${report.missingIds.join(',')} Invalid: ${report.invalidHexIds.join(',')}`);
  assert.equal(report.missingIds.length, 0);
  assert.equal(report.invalidHexIds.length, 0);
});

test('reusable color helper functions resolve by id and 3-letter FIFA code', () => {
  const spainById = getNationalTeamColors('esp');
  const spainByCode = getNationalTeamColors('ESP');
  assert.equal(spainById.name, 'Spain');
  assert.equal(spainById.primary, '#AA151B');
  assert.equal(spainByCode.secondary, '#F1BF00');

  const porGrad = getNationalGradient('por');
  assert.ok(porGrad.startsWith('linear-gradient('));

  const lightTheme = getNationalTheme('fra', 'light');
  const darkTheme = getNationalTheme('fra', 'dark');
  assert.equal(lightTheme.mode, 'light');
  assert.equal(darkTheme.mode, 'dark');
  assert.notEqual(lightTheme.surface, darkTheme.surface);

  const croFlags = getNationalFlagColors('CRO');
  assert.ok(croFlags.includes('#FF0000'));
  assert.ok(croFlags.includes('#FFFFFF'));

  const nedKit = getNationalKitColors('ned');
  assert.equal(nedKit.homePrimary, '#F36C21');
});

test('CSS variables generator supports default UNL theme and specific country themes', () => {
  const defaultVars = getNationalThemeCssVars(null, 'dark');
  assert.equal(defaultVars['--unl-primary'], '#1D63EB');

  const gerVars = getNationalThemeCssVars('ger', 'dark');
  assert.equal(gerVars['--unl-accent'], '#FFCE00');
  assert.ok(gerVars['--unl-gradient'].includes('linear-gradient'));
});
