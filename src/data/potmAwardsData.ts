import {
  FixtureMatch,
  GoalEvent,
  InternationalPlayer,
  LeagueId,
} from '../types/competition';
import { TEAM_BY_ID } from './nationalTeams';
import { generateMatchGoalEvents } from './matchGoalEvents';

export interface HistoricalUnlFinalsPotm {
  id: string;
  edition: string;
  editionLabel: string;
  year: number;
  finalDate: string;
  hostCountry: string;
  hostCity: string;
  finalVenue: string;
  playerName: string;
  teamId: string;
  teamCode: string;
  teamName: string;
  awardTitle: string;
  awardSponsor: string;
  presentationMatch: string;
  performanceNotes: string;
  finalPotmPlayerName: string;
  finalPotmTeamCode: string;
  finalPotmTeamId: string;
  finalScore: string;
  opponentName: string;
  summary: string;
  trophyImage: string;
  showcaseImage: string;
}

export const HISTORICAL_UNL_FINALS_POTM: HistoricalUnlFinalsPotm[] = [
  {
    id: 'unl-2019-potf',
    edition: '2018–19 Finals',
    editionLabel: '2019 · Portugal',
    year: 2019,
    finalDate: '9 June 2019',
    hostCountry: 'Portugal',
    hostCity: 'Porto',
    finalVenue: 'Estádio do Dragão, Porto',
    playerName: 'Bernardo Silva',
    teamId: 'por',
    teamCode: 'POR',
    teamName: 'Portugal',
    awardTitle: 'Player of the Tournament (Player of the Finals)',
    awardSponsor: 'UEFA (unbranded trophy)',
    presentationMatch: 'Portugal 1–0 Netherlands · 9 June 2019 · Estádio do Dragão, Porto',
    performanceNotes: "Played 180' across SF vs. Switzerland (1 assist) and Final vs. Netherlands (1 assist).",
    finalPotmPlayerName: 'Rúben Dias',
    finalPotmTeamCode: 'POR',
    finalPotmTeamId: 'por',
    finalScore: '1–0 vs Netherlands',
    opponentName: 'Netherlands',
    summary: 'Bernardo Silva won Player of the Finals while Rúben Dias claimed Final POTM in Portugal’s 1–0 triumph over the Netherlands.',
    trophyImage: '/assets/aistudio/PLAYER_OF_THE_FINALS_TROPHY_2021_335febf4.png',
    showcaseImage: '/assets/aistudio/TEAM_OF_THE_TOURNAMENT_8646bd75.jpg',
  },
  {
    id: 'unl-2021-potf',
    edition: '2020–21 Finals',
    editionLabel: '2021 · Italy',
    year: 2021,
    finalDate: '10 October 2021',
    hostCountry: 'Italy',
    hostCity: 'Milan',
    finalVenue: 'San Siro, Milan',
    playerName: 'Sergio Busquets',
    teamId: 'esp',
    teamCode: 'ESP',
    teamName: 'Spain',
    awardTitle: 'Hisense Player of the Finals',
    awardSponsor: 'Hisense',
    presentationMatch: 'Spain 1–2 France · 10 October 2021 · San Siro, Milan',
    performanceNotes: "Played 180' across SF vs. Italy and Final vs. France (1 assist); sole winner from a runner-up side.",
    finalPotmPlayerName: 'Karim Benzema',
    finalPotmTeamCode: 'FRA',
    finalPotmTeamId: 'fra',
    finalScore: '1–2 vs France',
    opponentName: 'France',
    summary: 'Sergio Busquets earned Player of the Finals, while Karim Benzema won Final POTM after sparking France’s 2–1 comeback in Milan.',
    trophyImage: '/assets/aistudio/PLAYER_OF_THE_FINALS_TROPHY_2021_335febf4.png',
    showcaseImage: '/assets/aistudio/PLAYER_OF_THE_FINALS_REPRESENATION_ac8d28e6.jpg',
  },
  {
    id: 'unl-2023-potf',
    edition: '2022–23 Finals',
    editionLabel: '2023 · Netherlands',
    year: 2023,
    finalDate: '18 June 2023',
    hostCountry: 'Netherlands',
    hostCity: 'Rotterdam',
    finalVenue: 'Stadion Feijenoord (De Kuip), Rotterdam',
    playerName: 'Rodri',
    teamId: 'esp',
    teamCode: 'ESP',
    teamName: 'Spain',
    awardTitle: 'Player of the Finals',
    awardSponsor: 'Hisense',
    presentationMatch: 'Croatia 0–0 Spain (a.e.t.; 4–5 pens) · 18 June 2023 · De Kuip, Rotterdam',
    performanceNotes: "Played 210' across SF vs. Italy and extra-time Final vs. Croatia; converted shoot-out penalty.",
    finalPotmPlayerName: 'Marcelo Brozović',
    finalPotmTeamCode: 'CRO',
    finalPotmTeamId: 'cro',
    finalScore: '0–0 (5–4 p) vs Croatia',
    opponentName: 'Croatia',
    summary: 'Rodri won Player of the Finals for champions Spain, while Marcelo Brozović took Final POTM across 120 goalless minutes in Rotterdam.',
    trophyImage: '/assets/aistudio/PLAYER_OF_THE_FINALS_TROPHY_2021_335febf4.png',
    showcaseImage: '/assets/aistudio/PLAYER_OF_THE_FINALS_TROPHY_2021_335febf4.png',
  },
  {
    id: 'unl-2025-potf',
    edition: '2024–25 Finals',
    editionLabel: '2025 · Germany',
    year: 2025,
    finalDate: '8 June 2025',
    hostCountry: 'Germany',
    hostCity: 'Munich',
    finalVenue: 'Munich Football Arena (Allianz Arena), Munich',
    playerName: 'Nuno Mendes',
    teamId: 'por',
    teamCode: 'POR',
    teamName: 'Portugal',
    awardTitle: 'Player of the Finals',
    awardSponsor: 'Hisense',
    presentationMatch: 'Portugal 2–2 Spain (a.e.t.; 5–3 pens) · 8 June 2025 · Munich Football Arena, Munich',
    performanceNotes: "Played 210'; 1 assist in SF vs. Germany, 1 goal and shoot-out penalty in Final; also won Final POTM.",
    finalPotmPlayerName: 'Nuno Mendes',
    finalPotmTeamCode: 'POR',
    finalPotmTeamId: 'por',
    finalScore: '2–2 (5–3 p) vs Spain',
    opponentName: 'Spain',
    summary: 'Scored, assisted, locked down his flank, and swept both Final POTM and Player of the Finals in Munich.',
    trophyImage: '/assets/aistudio/PLAYER_OF_THE_FINALS_TROPHY_2021_335febf4.png',
    showcaseImage: '/assets/aistudio/image_babeca19.png',
  },
];

export interface FixturePotmAward {
  fixtureId: string;
  matchday: number;
  date: string;
  league: LeagueId;
  group: string;
  homeTeamId: string;
  awayTeamId: string;
  winnerTeamId: string;
  winnerTeamCode: string;
  winnerTeamName: string;
  opponentTeamId: string;
  opponentTeamCode: string;
  scoreLine: string;
  playerId?: string;
  playerName: string;
  position: string;
  club: string;
  goalsInMatch: number;
  assistsInMatch: number;
  rating: string;
  keyPasses: number;
  shotsOnTarget: number;
  distanceKm: string;
  passAccPct: number;
  highlightNote: string;
  dataOrigin: 'official' | 'simulated' | 'user_prediction';
}

export interface PlayerPotmSummary {
  key: string;
  playerId?: string;
  playerName: string;
  teamId: string;
  teamCode: string;
  teamName: string;
  league: LeagueId;
  position: string;
  club: string;
  potmCount: number;
  isMultiAward: boolean;
  avgRating: number;
  totalGoalsInPotmMatches: number;
  totalAssistsInPotmMatches: number;
  matches: FixturePotmAward[];
}

export interface TeamPotmHistory {
  teamId: string;
  teamCode: string;
  teamName: string;
  league: LeagueId;
  group: string;
  totalAwards: number;
  uniqueWinnersCount: number;
  multiAwardPlayersCount: number;
  awards: FixturePotmAward[];
  historicalFinalsAwards: HistoricalUnlFinalsPotm[];
}

export interface TrophyFrequencyBin {
  bucket: string;
  awardsPerPlayer: number;
  playerCount: number;
  totalTrophies: number;
}

function deterministicHash(seed: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function normalizePlayerName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function isVerifiedPlayerLabel(name: string): boolean {
  const lower = name.toLowerCase();
  return !lower.includes('(tbc)') && !lower.includes('goalscorer');
}

export function computeFixturePotm(
  fixture: FixtureMatch,
  players: InternationalPlayer[],
  providedGoalEvents?: GoalEvent[]
): FixturePotmAward | null {
  if (fixture.status !== 'finished') return null;

  const home = TEAM_BY_ID.get(fixture.homeTeamId);
  const away = TEAM_BY_ID.get(fixture.awayTeamId);
  if (!home || !away) return null;

  const homeScore = fixture.homeScore ?? 0;
  const awayScore = fixture.awayScore ?? 0;
  const isDraw = homeScore === awayScore;

  const events =
    providedGoalEvents ??
    (fixture.goalEvents && fixture.goalEvents.length > 0
      ? fixture.goalEvents
      : homeScore + awayScore > 0
      ? generateMatchGoalEvents(
          fixture.id,
          fixture.homeTeamId,
          fixture.awayTeamId,
          homeScore,
          awayScore
        )
      : []);

  let winnerSide: 'home' | 'away' = awayScore > homeScore ? 'away' : 'home';
  let chosenName = '';
  let chosenGoals = 0;

  if (!isDraw) {
    const sideEvents = events.filter(
      (g) => g.teamSide === winnerSide && g.goalType !== 'og' && isVerifiedPlayerLabel(g.playerName)
    );
    if (sideEvents.length > 0) {
      const counts = new Map<string, { count: number; firstMinute: number; name: string }>();
      for (const ev of sideEvents) {
        const key = normalizePlayerName(ev.playerName);
        const curr = counts.get(key);
        if (curr) {
          curr.count += 1;
        } else {
          counts.set(key, { count: 1, firstMinute: ev.minuteSort, name: ev.playerName });
        }
      }
      const ranked = Array.from(counts.values()).sort((a, b) => {
        if (b.count !== a.count) return b.count - a.count;
        return a.firstMinute - b.firstMinute;
      });
      chosenName = ranked[0].name;
      chosenGoals = ranked[0].count;
    }
  } else {
    const validEvents = events.filter(
      (g) => g.goalType !== 'og' && isVerifiedPlayerLabel(g.playerName)
    );
    if (validEvents.length > 0) {
      const counts = new Map<
        string,
        { count: number; firstMinute: number; name: string; side: 'home' | 'away' }
      >();
      for (const ev of validEvents) {
        const key = `${ev.teamSide}:${normalizePlayerName(ev.playerName)}`;
        const curr = counts.get(key);
        if (curr) {
          curr.count += 1;
        } else {
          counts.set(key, {
            count: 1,
            firstMinute: ev.minuteSort,
            name: ev.playerName,
            side: ev.teamSide,
          });
        }
      }
      const ranked = Array.from(counts.values()).sort((a, b) => {
        if (b.count !== a.count) return b.count - a.count;
        return a.firstMinute - b.firstMinute;
      });
      chosenName = ranked[0].name;
      chosenGoals = ranked[0].count;
      winnerSide = ranked[0].side;
    } else {
      winnerSide = away.eloRating - home.eloRating > 60 ? 'away' : 'home';
    }
  }

  const potmTeam = winnerSide === 'home' ? home : away;
  const oppTeam = winnerSide === 'home' ? away : home;

  const teamPlayers = players.filter((p) => p.teamId === potmTeam.id);
  let matchedPlayer: InternationalPlayer | undefined;

  if (chosenName) {
    const targetNorm = normalizePlayerName(chosenName);
    matchedPlayer =
      teamPlayers.find((p) => normalizePlayerName(p.name) === targetNorm) ??
      players.find((p) => normalizePlayerName(p.name) === targetNorm);
  } else {
    const sortedRoster = [...teamPlayers].sort(
      (a, b) => b.unlGoals + b.unlAssists - (a.unlGoals + a.unlAssists)
    );
    matchedPlayer = sortedRoster[0];
    chosenName = matchedPlayer?.name ?? potmTeam.captain;
  }

  const h = deterministicHash(`${fixture.id}:${chosenName}`);
  const assists = chosenGoals >= 2 ? h % 2 : isDraw ? h % 2 : 1;
  const baseRating = 8.1 + Math.min(1.4, chosenGoals * 0.45 + assists * 0.25) + (h % 4) * 0.1;
  const rating = Math.min(9.8, baseRating).toFixed(1);
  const keyPasses = 2 + (h % 4) + assists;
  const shotsOnTarget = Math.max(1, chosenGoals + (h % 3));
  const distanceKm = (10.3 + ((potmTeam.tactical.pressing - 65) * 0.05) + (h % 9) * 0.1).toFixed(1);
  const passAccPct = Math.min(96, 82 + (potmTeam.tactical.possession % 10) + (h % 5));

  const highlightNote =
    chosenGoals >= 3
      ? `Match-ball hat-trick hero in ${home.code} ${homeScore}–${awayScore} ${away.code}`
      : chosenGoals === 2
      ? `Brace performance powering ${potmTeam.name} (${home.code} ${homeScore}–${awayScore} ${away.code})`
      : chosenGoals === 1
      ? `Decisive goal & final-third influence in ${home.code} ${homeScore}–${awayScore} ${away.code}`
      : `Clean-sheet & midfield control anchor in ${home.code} ${homeScore}–${awayScore} ${away.code}`;

  return {
    fixtureId: fixture.id,
    matchday: fixture.matchday,
    date: fixture.date,
    league: fixture.league,
    group: fixture.group,
    homeTeamId: home.id,
    awayTeamId: away.id,
    winnerTeamId: potmTeam.id,
    winnerTeamCode: potmTeam.code,
    winnerTeamName: potmTeam.name,
    opponentTeamId: oppTeam.id,
    opponentTeamCode: oppTeam.code,
    scoreLine: `${homeScore}–${awayScore}`,
    playerId: matchedPlayer?.id,
    playerName: chosenName,
    position: matchedPlayer?.position ?? 'MID',
    club: matchedPlayer?.club ?? `${potmTeam.name} National Squad`,
    goalsInMatch: chosenGoals,
    assistsInMatch: assists,
    rating,
    keyPasses,
    shotsOnTarget,
    distanceKm,
    passAccPct,
    highlightNote,
    dataOrigin:
      fixture.dataOrigin === 'user_prediction'
        ? 'user_prediction'
        : fixture.dataOrigin === 'official'
        ? 'official'
        : 'simulated',
  };
}

export function buildPotmDashboardData(
  fixtures: FixtureMatch[],
  players: InternationalPlayer[]
): {
  matchAwards: FixturePotmAward[];
  playerLeaders: PlayerPotmSummary[];
  multiAwardWinners: PlayerPotmSummary[];
  teamHistories: TeamPotmHistory[];
  frequencyDistribution: TrophyFrequencyBin[];
} {
  const matchAwards: FixturePotmAward[] = [];
  for (const fx of fixtures) {
    const potm = computeFixturePotm(fx, players);
    if (potm) matchAwards.push(potm);
  }

  const playerMap = new Map<string, PlayerPotmSummary>();
  for (const award of matchAwards) {
    const key = `${award.winnerTeamId}:${normalizePlayerName(award.playerName)}`;
    const existing = playerMap.get(key);
    if (existing) {
      existing.matches.push(award);
      existing.potmCount = existing.matches.length;
      existing.isMultiAward = existing.potmCount >= 2;
      existing.totalGoalsInPotmMatches += award.goalsInMatch;
      existing.totalAssistsInPotmMatches += award.assistsInMatch;
      const sumRating = existing.matches.reduce((acc, m) => acc + Number(m.rating), 0);
      existing.avgRating = Number((sumRating / existing.matches.length).toFixed(2));
    } else {
      playerMap.set(key, {
        key,
        playerId: award.playerId,
        playerName: award.playerName,
        teamId: award.winnerTeamId,
        teamCode: award.winnerTeamCode,
        teamName: award.winnerTeamName,
        league: award.league,
        position: award.position,
        club: award.club,
        potmCount: 1,
        isMultiAward: false,
        avgRating: Number(award.rating),
        totalGoalsInPotmMatches: award.goalsInMatch,
        totalAssistsInPotmMatches: award.assistsInMatch,
        matches: [award],
      });
    }
  }

  const playerLeaders = Array.from(playerMap.values()).sort((a, b) => {
    if (b.potmCount !== a.potmCount) return b.potmCount - a.potmCount;
    if (b.avgRating !== a.avgRating) return b.avgRating - a.avgRating;
    return b.totalGoalsInPotmMatches - a.totalGoalsInPotmMatches;
  });

  const multiAwardWinners = playerLeaders.filter((p) => p.isMultiAward);

  // Build frequency bins (1 trophy, 2 trophies, 3 trophies, 4+ trophies)
  const bucketCounts = new Map<number, number>();
  for (const p of playerLeaders) {
    const capped = p.potmCount >= 4 ? 4 : p.potmCount;
    bucketCounts.set(capped, (bucketCounts.get(capped) ?? 0) + 1);
  }
  const frequencyDistribution: TrophyFrequencyBin[] = [1, 2, 3, 4]
    .filter((n) => (bucketCounts.get(n) ?? 0) > 0 || n <= 3)
    .map((n) => {
      const playerCount = bucketCounts.get(n) ?? 0;
      const totalTrophies = playerLeaders
        .filter((p) => (n === 4 ? p.potmCount >= 4 : p.potmCount === n))
        .reduce((sum, p) => sum + p.potmCount, 0);
      return {
        bucket: n === 4 ? '4+ Trophies' : n === 1 ? '1 Trophy' : `${n} Trophies`,
        awardsPerPlayer: n,
        playerCount,
        totalTrophies,
      };
    });

  // Group per nation
  const teamAwardsMap = new Map<string, FixturePotmAward[]>();
  for (const award of matchAwards) {
    const list = teamAwardsMap.get(award.winnerTeamId) ?? [];
    list.push(award);
    teamAwardsMap.set(award.winnerTeamId, list);
  }

  const teamHistories: TeamPotmHistory[] = Array.from(TEAM_BY_ID.values())
    .map((team) => {
      const awards = (teamAwardsMap.get(team.id) ?? []).sort((a, b) => a.matchday - b.matchday);
      const uniqueNames = new Set(awards.map((a) => normalizePlayerName(a.playerName)));
      const multiCount = multiAwardWinners.filter((m) => m.teamId === team.id).length;
      const historicalFinalsAwards = HISTORICAL_UNL_FINALS_POTM.filter(
        (h) => h.teamId === team.id
      );
      return {
        teamId: team.id,
        teamCode: team.code,
        teamName: team.name,
        league: team.league,
        group: team.group,
        totalAwards: awards.length,
        uniqueWinnersCount: uniqueNames.size,
        multiAwardPlayersCount: multiCount,
        awards,
        historicalFinalsAwards,
      };
    })
    .sort((a, b) => {
      if (b.totalAwards !== a.totalAwards) return b.totalAwards - a.totalAwards;
      return a.teamName.localeCompare(b.teamName);
    });

  return {
    matchAwards,
    playerLeaders,
    multiAwardWinners,
    teamHistories,
    frequencyDistribution,
  };
}
