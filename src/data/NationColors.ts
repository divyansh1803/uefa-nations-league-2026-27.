import {
  NATIONAL_TEAM_COLORS,
  getAccessibleTextOn,
  getNationalFlagColors,
  getNationalGradient,
  getNationalKitColors,
  getNationalTeamColors,
  getNationalTheme,
  getNationalThemeCssVars,
  NationalKitColors,
  NationalTeamColorProfile,
  NationalThemePalette,
  validateAll54TeamColors,
} from './nationalTeamColors';

export interface NationColorConfig {
  teamId: string;
  code: string;
  name: string;
  primary: string;
  secondary: string;
  tertiary: string;
  accent: string;
  border: string;
  gradient: string;
  flagColors: string[];
  kitPrimary: string;
  kitSecondary: string;
  textOnPrimary: string;
}

export const NATION_COLORS: NationColorConfig[] = NATIONAL_TEAM_COLORS.map((p) => ({
  teamId: p.teamId,
  code: p.code,
  name: p.name,
  primary: p.primary,
  secondary: p.secondary,
  tertiary: p.tertiary,
  accent: p.accent,
  border: p.border,
  gradient: p.gradient,
  flagColors: p.flagColors,
  kitPrimary: p.kitColors.homePrimary,
  kitSecondary: p.kitColors.homeSecondary,
  textOnPrimary: getAccessibleTextOn(p.primary),
}));

export const NATION_COLOR_BY_ID: Record<string, NationColorConfig> = Object.fromEntries(
  NATION_COLORS.map((item) => [item.teamId, item])
);

export function getNationColors(teamId: string): NationColorConfig {
  return NATION_COLOR_BY_ID[teamId] ?? NATION_COLORS[0];
}

export {
  NATIONAL_TEAM_COLORS,
  getAccessibleTextOn,
  getNationalFlagColors,
  getNationalGradient,
  getNationalKitColors,
  getNationalTeamColors,
  getNationalTheme,
  getNationalThemeCssVars,
  validateAll54TeamColors,
};

export type { NationalKitColors, NationalTeamColorProfile, NationalThemePalette };

