import { InternationalPlayer, NationalTeam } from '../types/competition';
import { NATIONAL_TEAMS } from './nationalTeams';
import { INTERNATIONAL_PLAYERS } from './players';
import { NATION_COORDINATE_BY_ID } from './nationalTeamMap';
import { STADIUM_BY_ID } from './stadiums';

export interface SquadValuationProfile {
  teamId: string;
  estimatedSquadValueM: number; // Model Estimate EUR millions
  avgPlayerAge: number;
  topAssetName: string;
  topAssetValueM: number;
  youngCorePct: number; // % under 24
  leagueTier: 'A' | 'B' | 'C' | 'D';
}

export interface GoalTimingBucket {
  window: '1–15' | '16–30' | '31–45+' | '46–60' | '61–75' | '76–90+';
  goalsScoredPct: number;
  goalsConcededPct: number;
  lateDramaIndex: number;
}

export interface AwayAllocationProfile {
  stadiumId: string;
  stadiumName: string;
  city: string;
  totalCapacity: number;
  uefaAwayAllocationMin: number; // 5% UEFA minimum rule
  recommendedFanSectorSeats: number;
  gateSectorLabel: string;
  railHubName: string;
  transitMinutesFromCenter: number;
  fanZoneLocation: string;
}

function deterministicScore(seedStr: string): number {
  let hash = 0;
  for (let i = 0; i < seedStr.length; i++) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) % 100000;
  }
  return (hash % 100) / 100;
}

export function buildEstimatedSquadValuation(team: NationalTeam): SquadValuationProfile {
  const leagueBase = team.league === 'A' ? 520 : team.league === 'B' ? 190 : team.league === 'C' ? 58 : 14;
  const eloBoost = Math.max(0, (team.eloRating - 1400) / 720);
  const rand = deterministicScore(team.id);
  const estimatedSquadValueM = Math.round(leagueBase * (0.65 + eloBoost * 1.15) + rand * (team.league === 'A' ? 140 : 28));

  const teamPlayers = INTERNATIONAL_PLAYERS.filter((p) => p.teamId === team.id);
  const star = teamPlayers[0];

  const topAssetValueM = Math.max(2, Math.round(estimatedSquadValueM * (0.14 + rand * 0.06)));
  const avgPlayerAge = Number((24.6 + deterministicScore(`${team.id}-age`) * 3.1).toFixed(1));
  const youngCorePct = Math.round(24 + deterministicScore(`${team.id}-u24`) * 28);

  return {
    teamId: team.id,
    estimatedSquadValueM,
    avgPlayerAge,
    topAssetName: star?.name ?? team.captain,
    topAssetValueM,
    youngCorePct,
    leagueTier: team.league,
  };
}

export const SQUAD_VALUATION_PROFILES: SquadValuationProfile[] = NATIONAL_TEAMS.map(buildEstimatedSquadValuation);

export function getPlayerModelValueM(player: InternationalPlayer): number {
  const baseByLeague = player.league === 'A' ? 38 : player.league === 'B' ? 16 : player.league === 'C' ? 5.5 : 1.4;
  const roleWeight = player.position === 'FWD' ? 1.28 : player.position === 'MID' ? 1.15 : player.position === 'DEF' ? 0.92 : 0.78;
  const productivity = Math.min(1.85, 0.75 + (player.unlGoals * 0.09 + player.unlAssists * 0.06));
  const variance = 0.85 + deterministicScore(player.id) * 0.35;
  return Number((baseByLeague * roleWeight * productivity * variance).toFixed(1));
}

export function getGoalTimingDistribution(team: NationalTeam): GoalTimingBucket[] {
  const attackBias = (team.tactical.attack - 60) / 40;
  const pressBias = (team.tactical.pressing - 60) / 40;
  const s = deterministicScore(`${team.id}-timing`);

  const raw = [
    11 + s * 4,
    15 + attackBias * 3,
    18 + s * 2,
    16 + pressBias * 4,
    18 + (1 - s) * 3,
    22 + pressBias * 5,
  ];
  const sum = raw.reduce((a, b) => a + b, 0);
  const windows: GoalTimingBucket['window'][] = ['1–15', '16–30', '31–45+', '46–60', '61–75', '76–90+'];

  return windows.map((window, idx) => {
    const scored = Math.round((raw[idx] / sum) * 100);
    const concededBase = idx === 5 ? 21 : idx === 2 ? 19 : 15;
    const conceded = Math.max(9, Math.min(27, Math.round(concededBase - (team.tactical.defense - 72) * 0.15 + idx * 0.5)));
    return {
      window,
      goalsScoredPct: scored,
      goalsConcededPct: conceded,
      lateDramaIndex: idx >= 4 ? Math.round((scored + conceded) * 1.4) : Math.round(scored * 0.9),
    };
  });
}

export function getAwayAllocationForTeam(team: NationalTeam): AwayAllocationProfile {
  const stadium = STADIUM_BY_ID.get(team.homeStadiumId);
  const coord = NATION_COORDINATE_BY_ID.get(team.id);
  const cap = stadium?.capacity ?? 32000;
  const uefaMin = Math.round(cap * 0.05);
  const recommended = Math.min(cap, Math.round(uefaMin * 1.12));

  return {
    stadiumId: stadium?.id ?? team.homeStadiumId,
    stadiumName: stadium?.name ?? coord?.homeVenueName ?? `${team.name} National Arena`,
    city: stadium?.city ?? coord?.city ?? team.name,
    totalCapacity: cap,
    uefaAwayAllocationMin: uefaMin,
    recommendedFanSectorSeats: recommended,
    gateSectorLabel: `North-East Away Quadrant (Blocks ${team.code}-A1 to ${team.code}-A4)`,
    railHubName: `${stadium?.city ?? team.name} Central Station`,
    transitMinutesFromCenter: 14 + Math.round(deterministicScore(`${team.id}-transit`) * 18),
    fanZoneLocation: `${stadium?.city ?? team.name} Waterfront / Civic Fan Plaza`,
  };
}

export function calculateTravelFatigueMetrics(
  homeTeamId: string,
  awayTeamId: string
): {
  distanceKm: number;
  flightHours: number;
  timeZoneDeltaHours: number;
  fatiguePenaltyScore: number; // 0-100
  fatigueTier: 'Low' | 'Moderate' | 'High' | 'Extreme';
} {
  const h = NATION_COORDINATE_BY_ID.get(homeTeamId);
  const a = NATION_COORDINATE_BY_ID.get(awayTeamId);
  if (!h || !a) {
    return { distanceKm: 1100, flightHours: 2.0, timeZoneDeltaHours: 1, fatiguePenaltyScore: 28, fatigueTier: 'Low' };
  }

  const R = 6371;
  const dLat = ((h.lat - a.lat) * Math.PI) / 180;
  const dLon = ((h.lon - a.lon) * Math.PI) / 180;
  const sinLat = Math.sin(dLat / 2);
  const sinLon = Math.sin(dLon / 2);
  const c =
    sinLat * sinLat +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((h.lat * Math.PI) / 180) * sinLon * sinLon;
  const distanceKm = Math.round(R * 2 * Math.atan2(Math.sqrt(c), Math.sqrt(1 - c)));
  const flightHours = Number((distanceKm / 760 + 0.55).toFixed(1));
  const timeZoneDeltaHours = Math.min(5, Math.abs(Math.round((h.lon - a.lon) / 15)));
  const fatiguePenaltyScore = Math.min(98, Math.round(distanceKm / 55 + timeZoneDeltaHours * 11));
  const fatigueTier =
    fatiguePenaltyScore >= 72
      ? 'Extreme'
      : fatiguePenaltyScore >= 48
      ? 'High'
      : fatiguePenaltyScore >= 25
      ? 'Moderate'
      : 'Low';

  return {
    distanceKm,
    flightHours,
    timeZoneDeltaHours,
    fatiguePenaltyScore,
    fatigueTier,
  };
}
