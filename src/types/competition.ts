export type LeagueId = 'A' | 'B' | 'C' | 'D';

export type GroupId =
  | 'A1'
  | 'A2'
  | 'A3'
  | 'A4'
  | 'B1'
  | 'B2'
  | 'B3'
  | 'B4'
  | 'C1'
  | 'C2'
  | 'C3'
  | 'C4'
  | 'D1'
  | 'D2';

export type DataOrigin =
  | 'official'
  | 'historical_verified'
  | 'simulated'
  | 'user_prediction';

export type ZoneOutcome =
  | 'quarter_finals'
  | 'promoted'
  | 'playoff_up'
  | 'safe'
  | 'playoff_down'
  | 'relegated';

export interface TacticalMetrics {
  attack: number;
  midfield: number;
  defense: number;
  pressing: number;
  setPieces: number;
  possession: number;
}

export interface NationalTeam {
  id: string;
  code: string;
  name: string;
  association: string;
  league: LeagueId;
  group: GroupId;
  fifaRank: number;
  unlRank: number;
  eloRating: number;
  manager: string;
  managerAppointed: string;
  managerWinPct: number;
  captain: string;
  formation: string;
  homeStadiumId: string;
  primaryColor: string;
  secondaryColor: string;
  playingStyle: string;
  allTimeUnlRecord: string;
  tactical: TacticalMetrics;
}

export interface MatchStats {
  homePossession: number;
  awayPossession: number;
  homeShots: number;
  awayShots: number;
  homeShotsOnTarget: number;
  awayShotsOnTarget: number;
  homeXg: number;
  awayXg: number;
  homePassAcc: number;
  awayPassAcc: number;
  homeYellowCards: number;
  awayYellowCards: number;
  homeRedCards: number;
  awayRedCards: number;
}

export interface GoalEvent {
  playerName: string;
  minute: string;
  minuteSort: number;
  teamSide: 'home' | 'away';
  goalType?: 'regular' | 'pen' | 'og';
  isVerifiedScorer?: boolean;
  note?: string;
}

export interface FixtureMatch {
  id: string;
  league: LeagueId;
  group: GroupId;
  matchday: number;
  date: string;
  kickoffUtc: string;
  stadiumId: string;
  venueName?: string;
  venueCity?: string;
  isNeutralVenue?: boolean;
  homeTeamId: string;
  awayTeamId: string;
  homeScore: number | null;
  awayScore: number | null;
  status: 'finished' | 'scheduled';
  dataOrigin: DataOrigin;
  isSimulated: boolean;
  referee: string;
  attendance?: number;
  stats?: MatchStats;
  goalEvents?: GoalEvent[];
}

export interface GroupStandingRow {
  position: number;
  team: NationalTeam;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
  awayGoals: number;
  cleanSheets: number;
  homeRecord: string;
  awayRecord: string;
  form: Array<'W' | 'D' | 'L'>;
  zone: ZoneOutcome;
  zoneLabel: string;
}

export interface KnockoutTie {
  id: string;
  round: 'quarter_final' | 'semi_final' | 'third_place' | 'final';
  label: string;
  homeTeamId: string | null;
  awayTeamId: string | null;
  homeSeedLabel: string;
  awaySeedLabel: string;
  leg1HomeGoals: number | null;
  leg1AwayGoals: number | null;
  leg2HomeGoals: number | null;
  leg2AwayGoals: number | null;
  winnerId: string | null;
  decidedBy?: 'regular' | 'extra_time' | 'penalties';
}

export interface PlayoffTie {
  id: string;
  tierLabel: 'League A/B' | 'League B/C';
  higherSeedTeamId: string;
  lowerSeedTeamId: string;
  higherSeedLabel: string;
  lowerSeedLabel: string;
  leg1HomeGoals: number | null;
  leg1AwayGoals: number | null;
  leg2HomeGoals: number | null;
  leg2AwayGoals: number | null;
  winnerId: string | null;
}

export interface Transition2028Allocation {
  leagueA: NationalTeam[];
  leagueB: NationalTeam[];
  leagueC: NationalTeam[];
}

export interface SimulationProbability {
  team: NationalTeam;
  qfPct: number;
  sfPct: number;
  finalPct: number;
  titlePct: number;
  relegationPct: number;
}

export interface InternationalPlayer {
  id: string;
  name: string;
  teamId: string;
  teamCode: string;
  teamName: string;
  league: LeagueId;
  position: 'GK' | 'DEF' | 'MID' | 'FWD';
  shirtNumber: number;
  club: string;
  caps: number;
  internationalGoals: number;
  unlAppearances: number;
  unlGoals: number;
  unlAssists: number;
  minutesPlayed: number;
  yellowCards: number;
  isCaptain: boolean;
  leadershipNote?: string;
  cycle2026Goals?: number;
  cycle2026Assists?: number;
  hatTrickNote?: string;
}

export interface WeatherCondition {
  condition: 'Clear' | 'Light Rain' | 'Windy' | 'Mist / Fog' | 'Crisp Night';
  temperatureC: number;
  humidityPct: number;
  windKmh: number;
  visibilityKm: number;
  pitchCondition: 'Fast / Dry' | 'Slick / Wet' | 'Firm' | 'Heavy';
}

export interface InternationalStadium {
  id: string;
  name: string;
  city: string;
  country: string;
  teamId: string;
  teamCode: string;
  capacity: number;
  opened: number;
  pitchDimensions: string;
  surface: string;
  roof: string;
  lat: number;
  lon: number;
  imageUrl?: string;
  aerialUrl?: string;
  unlMatchesHosted: number;
  avgAttendance: number;
  homeWinRatePct: number;
  goalsPerMatch: number;
  finalsHosted: string[];
  milestones: string[];
  weatherSim: WeatherCondition;
}

export interface HistoricalEdition {
  edition: string;
  years: string;
  status: 'completed' | 'ongoing';
  finalsHost: string;
  champion: string;
  championCode: string;
  runnerUp: string;
  runnerUpCode: string;
  thirdPlace: string;
  thirdPlaceCode: string;
  fourthPlace: string;
  fourthPlaceCode: string;
  finalScore: string;
  finalDate?: string;
  finalScoreline?: string;
  finalGoalscorers?: string[];
  finalPotm?: {
    playerName: string;
    teamCode: string;
    teamId: string;
  };
  finalVenue: string;
  finalAttendance: string;
  winningCoach: string;
  winningCaptain: string;
  topScorer: string;
  note: string;
}

export interface InternationalRivalry {
  id: string;
  teamAId: string;
  teamBId: string;
  title: string;
  tier: 'Classic' | 'Major' | 'Derby';
  meetings: number;
  teamAWins: number;
  draws: number;
  teamBWins: number;
  unlMeetings: number;
  lastMeeting: string;
  summary: string;
}

export interface SimulatedCycleTrophy {
  id: string;
  cycleNumber: number;
  edition: string;
  winnerId: string;
  winnerCode: string;
  winnerName: string;
  runnerUpId: string;
  runnerUpCode: string;
  runnerUpName: string;
  finalScoreline: string;
  regularScore: string;
  decidedBy: 'regular' | 'extra_time' | 'penalties';
  shootoutScore?: string;
  shootoutSummary: string;
  venue: string;
  dateLabel: string;
  scenarioTitle: string;
  finalPotmName: string;
}

export interface CycleRankingRow {
  rank: number;
  teamId: string;
  teamCode: string;
  teamName: string;
  league: LeagueId;
  group: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  xgDiff: number;
  points: number;
  statusLabel: string;
}

export interface CycleMatchSummaryRecord {
  id: string;
  stageLabel: string;
  dateLabel: string;
  homeTeamId: string;
  homeCode: string;
  homeName: string;
  awayTeamId: string;
  awayCode: string;
  awayName: string;
  scoreDisplay: string;
  outcomeNote?: string;
  isKnockout: boolean;
}

export interface CycleLeagueBreakdown {
  league: LeagueId;
  matches: number;
  goals: number;
  avgGoals: number;
  homeWinPct: number;
  drawPct: number;
  awayWinPct: number;
}

export interface CycleTacticalAxis {
  label: string;
  champion: number;
  runnerUp: number;
  fieldAvg: number;
}

export interface CycleMatchdayPoint {
  matchday: string;
  goals: number;
  xg: number;
}

export interface CycleShotDot {
  x: number;
  y: number;
  isGoal: boolean;
  side: 'champ' | 'opp';
}

export interface CycleAnalyticsProfile {
  topScorerLabel: string;
  potfWinner: string;
  championPossessionPct: number;
  cleanSheetRatePct: number;
  lateGoalsSharePct: number;
  penaltyShootouts: number;
  championElo: number;
  giantKillerLabel: string;
  leagueBreakdown: CycleLeagueBreakdown[];
  matchdayWave: CycleMatchdayPoint[];
  tacticalDna: CycleTacticalAxis[];
  pitchTerritory: {
    leftPct: number;
    centerPct: number;
    rightPct: number;
    shotsOnTarget: number;
    bigChances: number;
    shotDots: CycleShotDot[];
  };
}

export interface HistoricalPerformanceCycle {
  id: string;
  yearLabel: string;
  editionTitle: string;
  cycleType: 'simulated' | 'historical_verified';
  championId: string;
  championCode: string;
  championName: string;
  runnerUpCode: string;
  runnerUpName: string;
  finalScoreline: string;
  finalsHost: string;
  totalMatches: number;
  totalGoals: number;
  avgGoalsPerMatch: number;
  biggestWinLabel: string;
  matchRecords: CycleMatchSummaryRecord[];
  teamRankings: CycleRankingRow[];
  analytics: CycleAnalyticsProfile;
  dataDisclaimer: string;
}


