import { TEAM_BY_ID } from '../data/nationalTeams';
import { canonicalizeRefereeName, RefereeCardSummary } from '../data/tournamentAnalyticsData';
import { FixtureMatch } from '../types/competition';

export type BiasSkewTier = 'Balanced' | 'Moderate Skew' | 'High Statistical Skew';
export type BiasDirection = 'home_skew' | 'balanced' | 'away_skew';

export interface RefereeMatchCardBreakdown {
  fixtureId: string;
  matchday: number;
  homeCode: string;
  awayCode: string;
  homeName: string;
  awayName: string;
  homeYellows: number;
  homeReds: number;
  awayYellows: number;
  awayReds: number;
  isSimulated: boolean;
  /** Positive = more discipline weight on away side; negative = more on home side */
  netAwayWeight: number;
}

export interface RefereeBiasProfile {
  canonicalName: string;
  skewIndex: number;
  skewTier: BiasSkewTier;
  skewDirection: BiasDirection;
  directionLabel: string;
  /** -100 (all cards to home) .. 0 (even) .. +100 (all cards to away) */
  homeAwaySkewPct: number;
  homeTotalCards: number;
  awayTotalCards: number;
  homeSharePct: number;
  awaySharePct: number;
  homeYellowCards: number;
  awayYellowCards: number;
  homeRedCards: number;
  awayRedCards: number;
  yellowRatePerMatch: number;
  redRatePerMatch: number;
  cohortYellowPerMatch: number;
  cohortRedPerMatch: number;
  yellowRateDelta: number;
  redRateDelta: number;
  redSharePct: number;
  cohortRedSharePct: number;
  redShareDelta: number;
  simulatedMatches: number;
  officialMatches: number;
  simulatedHomeCards: number;
  simulatedAwayCards: number;
  sampleConfidence: 'Low (1M)' | 'Moderate (2M)' | 'Established (3M+)';
  matchTimeline: RefereeMatchCardBreakdown[];
  summaryNote: string;
}

export interface CohortDisciplineBaseline {
  cohortYellowPerMatch: number;
  cohortRedPerMatch: number;
  cohortRedSharePct: number;
}

export function computeCohortBaseline(
  allReferees: RefereeCardSummary[]
): CohortDisciplineBaseline {
  const totalMatches = allReferees.reduce((sum, r) => sum + r.matches, 0);
  const totalYellows = allReferees.reduce((sum, r) => sum + r.yellowCards, 0);
  const totalReds = allReferees.reduce((sum, r) => sum + r.redCards, 0);
  const totalCards = totalYellows + totalReds;

  return {
    cohortYellowPerMatch: totalMatches > 0 ? Number((totalYellows / totalMatches).toFixed(2)) : 0,
    cohortRedPerMatch: totalMatches > 0 ? Number((totalReds / totalMatches).toFixed(2)) : 0,
    cohortRedSharePct: totalCards > 0 ? Number(((totalReds / totalCards) * 100).toFixed(1)) : 0,
  };
}

export function computeRefereeBiasProfile(
  referee: RefereeCardSummary,
  baseline: CohortDisciplineBaseline,
  fixtures: FixtureMatch[]
): RefereeBiasProfile {
  const homeTotalCards = referee.homeYellowCards + referee.homeRedCards;
  const awayTotalCards = referee.awayYellowCards + referee.awayRedCards;
  const totalCards = homeTotalCards + awayTotalCards;

  // Discipline-weighted split (yellow = 1, red = 3) for statistical skew sensitivity
  const homePoints = referee.homeYellowCards + referee.homeRedCards * 3;
  const awayPoints = referee.awayYellowCards + referee.awayRedCards * 3;
  const totalPoints = homePoints + awayPoints;

  const homeAwaySkewPct =
    totalPoints > 0
      ? Number((((awayPoints - homePoints) / totalPoints) * 100).toFixed(1))
      : 0;

  const homeSharePct =
    totalCards > 0 ? Number(((homeTotalCards / totalCards) * 100).toFixed(1)) : 50;
  const awaySharePct =
    totalCards > 0 ? Number(((awayTotalCards / totalCards) * 100).toFixed(1)) : 50;

  let skewDirection: BiasDirection = 'balanced';
  let directionLabel = 'Balanced Home / Away Split';
  if (homeAwaySkewPct >= 15) {
    skewDirection = 'away_skew';
    directionLabel = 'Away-Side Card Skew';
  } else if (homeAwaySkewPct <= -15) {
    skewDirection = 'home_skew';
    directionLabel = 'Home-Side Card Skew';
  }

  const yellowRatePerMatch = referee.avgYellowsPerMatch;
  const redRatePerMatch =
    referee.matches > 0 ? Number((referee.redCards / referee.matches).toFixed(2)) : 0;

  const yellowRateDelta = Number((yellowRatePerMatch - baseline.cohortYellowPerMatch).toFixed(2));
  const redRateDelta = Number((redRatePerMatch - baseline.cohortRedPerMatch).toFixed(2));

  const redSharePct =
    referee.totalCards > 0
      ? Number(((referee.redCards / referee.totalCards) * 100).toFixed(1))
      : 0;
  const redShareDelta = Number((redSharePct - baseline.cohortRedSharePct).toFixed(1));

  const confidenceFactor =
    referee.matches <= 1 ? 0.72 : referee.matches === 2 ? 0.88 : 1;

  const imbalanceComponent = Math.abs(homeAwaySkewPct) * 0.58 * confidenceFactor;
  const rateDeviationComponent = Math.min(
    42,
    Math.abs(yellowRateDelta) * 11 + Math.abs(redRateDelta) * 40
  );
  const skewIndex = Math.min(100, Math.round(imbalanceComponent + rateDeviationComponent));

  let skewTier: BiasSkewTier = 'Balanced';
  if (skewIndex >= 55) {
    skewTier = 'High Statistical Skew';
  } else if (skewIndex >= 26) {
    skewTier = 'Moderate Skew';
  }

  const sampleConfidence: RefereeBiasProfile['sampleConfidence'] =
    referee.matches <= 1
      ? 'Low (1M)'
      : referee.matches === 2
      ? 'Moderate (2M)'
      : 'Established (3M+)';

  const fixtureLookup = new Map<string, FixtureMatch>();
  for (const fx of fixtures) {
    fixtureLookup.set(fx.id, fx);
  }

  const matchTimeline: RefereeMatchCardBreakdown[] = referee.fixtureIds
    .map((id) => fixtureLookup.get(id))
    .filter((fx): fx is FixtureMatch => Boolean(fx))
    .filter(
      (fx) =>
        canonicalizeRefereeName(fx.referee).name.toLowerCase() ===
        referee.canonicalName.toLowerCase()
    )
    .sort((a, b) => a.matchday - b.matchday || a.date.localeCompare(b.date))
    .map((fx) => {
      const home = TEAM_BY_ID.get(fx.homeTeamId);
      const away = TEAM_BY_ID.get(fx.awayTeamId);
      const hy = fx.stats?.homeYellowCards ?? 0;
      const ay = fx.stats?.awayYellowCards ?? 0;
      const hr = fx.stats?.homeRedCards ?? 0;
      const ar = fx.stats?.awayRedCards ?? 0;
      const isSimulated =
        fx.isSimulated ||
        fx.dataOrigin === 'simulated' ||
        fx.dataOrigin === 'user_prediction';
      return {
        fixtureId: fx.id,
        matchday: fx.matchday,
        homeCode: home?.code ?? fx.homeTeamId.toUpperCase().slice(0, 3),
        awayCode: away?.code ?? fx.awayTeamId.toUpperCase().slice(0, 3),
        homeName: home?.name ?? fx.homeTeamId,
        awayName: away?.name ?? fx.awayTeamId,
        homeYellows: hy,
        homeReds: hr,
        awayYellows: ay,
        awayReds: ar,
        isSimulated,
        netAwayWeight: ay + ar * 3 - (hy + hr * 3),
      };
    });

  let summaryNote = 'Card issuance tracks close to cohort average with even home/away balance.';
  if (skewDirection === 'away_skew') {
    summaryNote = `Away sides absorbed ${awaySharePct}% of total cards (${awayTotalCards} vs ${homeTotalCards} home) across ${referee.matches} tracked match${referee.matches === 1 ? '' : 'es'}.`;
  } else if (skewDirection === 'home_skew') {
    summaryNote = `Home sides absorbed ${homeSharePct}% of total cards (${homeTotalCards} vs ${awayTotalCards} away) across ${referee.matches} tracked match${referee.matches === 1 ? '' : 'es'}.`;
  } else if (redRateDelta >= 0.25) {
    summaryNote = `Elevated red-card frequency (+${redRateDelta}/m vs cohort) despite balanced home/away card split.`;
  } else if (yellowRateDelta >= 0.9) {
    summaryNote = `Higher-than-average booking tempo (+${yellowRateDelta} yellows/m vs cohort baseline).`;
  }

  return {
    canonicalName: referee.canonicalName,
    skewIndex,
    skewTier,
    skewDirection,
    directionLabel,
    homeAwaySkewPct,
    homeTotalCards,
    awayTotalCards,
    homeSharePct,
    awaySharePct,
    homeYellowCards: referee.homeYellowCards,
    awayYellowCards: referee.awayYellowCards,
    homeRedCards: referee.homeRedCards,
    awayRedCards: referee.awayRedCards,
    yellowRatePerMatch,
    redRatePerMatch,
    cohortYellowPerMatch: baseline.cohortYellowPerMatch,
    cohortRedPerMatch: baseline.cohortRedPerMatch,
    yellowRateDelta,
    redRateDelta,
    redSharePct,
    cohortRedSharePct: baseline.cohortRedSharePct,
    redShareDelta,
    simulatedMatches: referee.simulatedMatches,
    officialMatches: referee.officialMatches,
    simulatedHomeCards: referee.simulatedHomeCards,
    simulatedAwayCards: referee.simulatedAwayCards,
    sampleConfidence,
    matchTimeline,
    summaryNote,
  };
}
