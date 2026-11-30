import { GroupId, LeagueId, NationalTeam } from '../types/competition';
import { NATIONAL_TEAMS } from './nationalTeams';
import { getPersonPortraitUrl } from './portraitRegistry';
import { getNationalTeamColors } from './nationalTeamColors';

export interface NationalHeadCoachRecord {
  teamId: string;
  teamCode: string;
  teamName: string;
  association: string;
  league: LeagueId;
  group: GroupId;
  coachName: string;
  appointed: string;
  winPct: number;
  formation: string;
  playingStyle: string;
  portraitUrl: string | undefined;
  portraitVerified: boolean;
  primaryColor: string;
  accentColor: string;
  verificationSource: string;
}

export const NATIONAL_HEAD_COACHES: NationalHeadCoachRecord[] = NATIONAL_TEAMS.map(
  (team: NationalTeam) => {
    const portraitUrl = getPersonPortraitUrl(team.manager);
    const colors = getNationalTeamColors(team.id);
    return {
      teamId: team.id,
      teamCode: team.code,
      teamName: team.name,
      association: team.association,
      league: team.league,
      group: team.group,
      coachName: team.manager,
      appointed: team.managerAppointed,
      winPct: team.managerWinPct,
      formation: team.formation,
      playingStyle: team.playingStyle,
      portraitUrl,
      portraitVerified: Boolean(portraitUrl),
      primaryColor: colors.primary,
      accentColor: colors.accent,
      verificationSource: 'UEFA / National Association 2026–27 Cycle Registry',
    };
  }
);

export const HEAD_COACH_BY_TEAM_ID: Map<string, NationalHeadCoachRecord> = new Map(
  NATIONAL_HEAD_COACHES.map((entry) => [entry.teamId, entry])
);

export function getNationalHeadCoach(teamId: string): NationalHeadCoachRecord | undefined {
  return HEAD_COACH_BY_TEAM_ID.get(teamId);
}
