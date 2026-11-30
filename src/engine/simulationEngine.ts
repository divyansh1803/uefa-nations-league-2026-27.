import {
  FixtureMatch,
  GroupId,
  GroupStandingRow,
  KnockoutTie,
  MatchStats,
  NationalTeam,
  PlayoffTie,
  SimulationProbability,
} from '../types/competition';
import { calculateAllLeagueStandings, compareCrossGroupRows } from './standingsEngine';
import { generateMatchGoalEvents } from '../data/matchGoalEvents';
import { computeMatchWeatherImpact, WeatherToggles } from '../services/weatherService';

export interface MatchProbabilityBreakdown {
  homeWinPct: number;
  drawPct: number;
  awayWinPct: number;
  expectedHomeGoals: number;
  expectedAwayGoals: number;
}

export function computeMatchProbabilities(
  home: NationalTeam,
  away: NationalTeam,
  neutralVenue = false
): MatchProbabilityBreakdown {
  const homeAdv = neutralVenue ? 0 : 48;
  const eloDiff = home.eloRating + homeAdv - away.eloRating;

  const drawBase = 0.28 * Math.exp(-(eloDiff * eloDiff) / 140000);
  const homeWinShare = 1 / (1 + Math.pow(10, -eloDiff / 400));

  const homeWin = (1 - drawBase) * homeWinShare;
  const awayWin = (1 - drawBase) * (1 - homeWinShare);

  const homeWinPct = Math.round(homeWin * 100);
  const drawPct = Math.round(drawBase * 100);
  const awayWinPct = Math.max(0, 100 - homeWinPct - drawPct);

  const expectedHomeGoals = Number(
    Math.max(0.42, Math.min(3.15, 1.32 + (eloDiff / 230) * 0.72)).toFixed(2)
  );
  const expectedAwayGoals = Number(
    Math.max(0.32, Math.min(2.75, 1.1 - (eloDiff / 260) * 0.54)).toFixed(2)
  );

  return {
    homeWinPct,
    drawPct,
    awayWinPct,
    expectedHomeGoals,
    expectedAwayGoals,
  };
}

function samplePoisson(lambda: number, rng: () => number): number {
  const L = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k += 1;
    p *= rng();
  } while (p > L && k < 8);
  return Math.max(0, k - 1);
}

export function createSeededRng(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function generateMatchStats(
  home: NationalTeam,
  away: NationalTeam,
  homeScore: number,
  awayScore: number,
  rng: () => number = Math.random
): MatchStats {
  const possBase = 50 + (home.tactical.possession - away.tactical.possession) * 0.45;
  const homePossession = Math.max(32, Math.min(68, Math.round(possBase)));
  const awayPossession = 100 - homePossession;

  const homeShots = Math.max(
    homeScore + 3,
    Math.round(8 + (home.tactical.attack - 60) * 0.25 + rng() * 5)
  );
  const awayShots = Math.max(
    awayScore + 2,
    Math.round(7 + (away.tactical.attack - 60) * 0.22 + rng() * 5)
  );

  return {
    homePossession,
    awayPossession,
    homeShots,
    awayShots,
    homeShotsOnTarget: Math.max(homeScore, Math.min(homeShots, Math.round(homeShots * 0.42))),
    awayShotsOnTarget: Math.max(awayScore, Math.min(awayShots, Math.round(awayShots * 0.4))),
    homeXg: Number((0.42 + homeScore * 0.62 + rng() * 0.45).toFixed(2)),
    awayXg: Number((0.35 + awayScore * 0.58 + rng() * 0.45).toFixed(2)),
    homePassAcc: Math.min(93, Math.max(70, Math.round(72 + (home.tactical.possession - 55) * 0.48))),
    awayPassAcc: Math.min(92, Math.max(68, Math.round(71 + (away.tactical.possession - 55) * 0.46))),
    homeYellowCards: Math.floor(rng() * 4),
    awayYellowCards: Math.floor(rng() * 4),
    homeRedCards: rng() > 0.96 ? 1 : 0,
    awayRedCards: rng() > 0.96 ? 1 : 0,
  };
}

export function simulateFixtureResult(
  fixture: FixtureMatch,
  home: NationalTeam,
  away: NationalTeam,
  rng: () => number = Math.random,
  weatherToggles?: WeatherToggles,
  roofMitigated = false
): FixtureMatch {
  const weatherImpact = weatherToggles
    ? computeMatchWeatherImpact(
        home.eloRating,
        away.eloRating,
        home.tactical.possession,
        away.tactical.possession,
        weatherToggles,
        roofMitigated
      )
    : null;

  const effectiveHome = weatherImpact
    ? { ...home, eloRating: weatherImpact.adjustedHomeElo }
    : home;
  const effectiveAway = weatherImpact
    ? { ...away, eloRating: weatherImpact.adjustedAwayElo }
    : away;

  const probs = computeMatchProbabilities(effectiveHome, effectiveAway);
  const xgMult = weatherImpact ? weatherImpact.expectedGoalsMultiplier : 1;
  const homeScore = samplePoisson(probs.expectedHomeGoals * xgMult, rng);
  const awayScore = samplePoisson(probs.expectedAwayGoals * xgMult, rng);

  const baseStats = generateMatchStats(effectiveHome, effectiveAway, homeScore, awayScore, rng);
  const passPenalty = weatherImpact ? Math.round(85.2 - weatherImpact.passCompletionPct) : 0;
  const adjustedStats: MatchStats = weatherImpact
    ? {
        ...baseStats,
        homeXg: Number((baseStats.homeXg * xgMult).toFixed(2)),
        awayXg: Number((baseStats.awayXg * xgMult).toFixed(2)),
        homePassAcc: Math.max(62, baseStats.homePassAcc - passPenalty),
        awayPassAcc: Math.max(60, baseStats.awayPassAcc - passPenalty),
      }
    : baseStats;

  return {
    ...fixture,
    homeScore,
    awayScore,
    status: 'finished',
    dataOrigin: 'simulated',
    isSimulated: true,
    stats: adjustedStats,
    goalEvents: generateMatchGoalEvents(
      `${fixture.id}-sim-${homeScore}-${awayScore}`,
      home.id,
      away.id,
      homeScore,
      awayScore
    ),
  };
}

export function simulateTwoLegTie(
  leg1Host: NationalTeam,
  leg2Host: NationalTeam,
  rng: () => number = Math.random
): {
  leg1HomeGoals: number;
  leg1AwayGoals: number;
  leg2HomeGoals: number;
  leg2AwayGoals: number;
  winnerId: string;
  decidedBy: 'regular' | 'extra_time' | 'penalties';
} {
  // Leg 1: leg1Host (runner-up / lower seed) vs leg2Host (group winner / higher seed)
  // Leg 2: leg2Host vs leg1Host
  const leg1Probs = computeMatchProbabilities(leg1Host, leg2Host);
  const leg2Probs = computeMatchProbabilities(leg2Host, leg1Host);

  const l1Home = samplePoisson(leg1Probs.expectedHomeGoals, rng);
  const l1Away = samplePoisson(leg1Probs.expectedAwayGoals, rng);
  const l2Home = samplePoisson(leg2Probs.expectedHomeGoals, rng);
  const l2Away = samplePoisson(leg2Probs.expectedAwayGoals, rng);

  const leg1HostAgg = l1Home + l2Away;
  const leg2HostAgg = l1Away + l2Home;

  if (leg1HostAgg > leg2HostAgg) {
    return {
      leg1HomeGoals: l1Home,
      leg1AwayGoals: l1Away,
      leg2HomeGoals: l2Home,
      leg2AwayGoals: l2Away,
      winnerId: leg1Host.id,
      decidedBy: 'regular',
    };
  }
  if (leg2HostAgg > leg1HostAgg) {
    return {
      leg1HomeGoals: l1Home,
      leg1AwayGoals: l1Away,
      leg2HomeGoals: l2Home,
      leg2AwayGoals: l2Away,
      winnerId: leg2Host.id,
      decidedBy: 'regular',
    };
  }

  const extraRoll = rng();
  if (extraRoll < 0.35) {
    const p = computeMatchProbabilities(leg2Host, leg1Host);
    const leg2HostShare = p.homeWinPct / Math.max(1, p.homeWinPct + p.awayWinPct);
    const leg2HostScores = rng() < leg2HostShare;
    const etHome = leg2HostScores ? 1 : 0;
    const etAway = leg2HostScores ? 0 : 1;
    return {
      leg1HomeGoals: l1Home,
      leg1AwayGoals: l1Away,
      leg2HomeGoals: l2Home + etHome,
      leg2AwayGoals: l2Away + etAway,
      winnerId: etHome > etAway ? leg2Host.id : leg1Host.id,
      decidedBy: 'extra_time',
    };
  }

  const p = computeMatchProbabilities(leg2Host, leg1Host, true);
  const leg2HostShare = p.homeWinPct / Math.max(1, p.homeWinPct + p.awayWinPct);
  const winnerId = rng() < leg2HostShare ? leg2Host.id : leg1Host.id;

  return {
    leg1HomeGoals: l1Home,
    leg1AwayGoals: l1Away,
    leg2HomeGoals: l2Home,
    leg2AwayGoals: l2Away,
    winnerId,
    decidedBy: 'penalties',
  };
}

export function simulateSingleKnockoutMatch(
  teamA: NationalTeam,
  teamB: NationalTeam,
  rng: () => number = Math.random
): {
  aGoals: number;
  bGoals: number;
  winnerId: string;
  decidedBy: 'regular' | 'extra_time' | 'penalties';
} {
  const probs = computeMatchProbabilities(teamA, teamB, true);
  const aGoals = samplePoisson(probs.expectedHomeGoals, rng);
  const bGoals = samplePoisson(probs.expectedAwayGoals, rng);

  if (aGoals !== bGoals) {
    return {
      aGoals,
      bGoals,
      winnerId: aGoals > bGoals ? teamA.id : teamB.id,
      decidedBy: 'regular',
    };
  }

  const shareA = probs.homeWinPct / Math.max(1, probs.homeWinPct + probs.awayWinPct);
  const winnerId = rng() < shareA ? teamA.id : teamB.id;
  const decidedBy = rng() < 0.4 ? 'extra_time' : 'penalties';

  if (decidedBy === 'extra_time') {
    return {
      aGoals: winnerId === teamA.id ? aGoals + 1 : aGoals,
      bGoals: winnerId === teamB.id ? bGoals + 1 : bGoals,
      winnerId,
      decidedBy,
    };
  }

  return {
    aGoals,
    bGoals,
    winnerId,
    decidedBy,
  };
}

export interface KnockoutScenarioInfo {
  index: number;
  title: string;
  subtitle: string;
  finalPenalties?: boolean;
}

export const KNOCKOUT_SCENARIO_PROFILES: readonly KnockoutScenarioInfo[] = [
  {
    index: 0,
    title: 'Scenario 1/10 · Heavyweight Tactical Control',
    subtitle: 'Top-seeded group winners dominate two-legged ties with clinical finishing.',
  },
  {
    index: 1,
    title: 'Scenario 2/10 · Final Penalty Shootout',
    subtitle: 'Level at 1–1 after 120 minutes — the Championship Final is settled from the penalty spot.',
    finalPenalties: true,
  },
  {
    index: 2,
    title: 'Scenario 3/10 · Dark-Horse & Extra-Time Surge',
    subtitle: 'Runners-up spring Quarter-Final shocks and battle through 120-minute ties.',
  },
  {
    index: 3,
    title: 'Scenario 4/10 · High-Scoring Attacking Finals',
    subtitle: 'End-to-end attacking football produces goal-laden aggregates and Finals.',
  },
  {
    index: 4,
    title: 'Scenario 5/10 · Away-Leg Counterpunch',
    subtitle: 'First-leg home upsets flip two-legged ties into a fierce Finals bracket.',
  },
  {
    index: 5,
    title: 'Scenario 6/10 · 0–0 Fortress & Pens Final',
    subtitle: 'Goalless 120-minute tactical deadlock before a high-pressure Final penalty shootout.',
    finalPenalties: true,
  },
  {
    index: 6,
    title: 'Scenario 7/10 · Comeback Kings Second-Leg Flip',
    subtitle: 'Teams trailing after Leg 1 storm back in Leg 2 before an electric Final.',
  },
  {
    index: 7,
    title: 'Scenario 8/10 · Giant-Killer Breakthrough',
    subtitle: 'Underdog Quarter-Finalists stun higher Elo seeds all the way to the trophy.',
  },
  {
    index: 8,
    title: 'Scenario 9/10 · Golden Generation Peak',
    subtitle: 'Midfield dominance and ruthless set-piece precision decide June in Europe.',
  },
  {
    index: 9,
    title: 'Scenario 10/10 · 2–2 Sudden-Death Pens Final',
    subtitle: 'Thrilling 2–2 Championship Final decided in a dramatic sudden-death penalty shootout.',
    finalPenalties: true,
  },
] as const;

function adjustExpectedGoalsForScenario(
  lambda: number,
  scenarioIndex: number,
  rng: () => number,
  parityFlatten = 0
): number {
  const blended = lambda * (1 - parityFlatten) + 1.25 * parityFlatten;
  if (scenarioIndex === 1 || scenarioIndex === 5) {
    return Math.max(0.42, blended * 0.76);
  }
  if (scenarioIndex === 2 || scenarioIndex === 7 || scenarioIndex === 9) {
    return Math.max(0.48, blended * (0.85 + rng() * 0.42));
  }
  if (scenarioIndex === 3 || scenarioIndex === 6) {
    return Math.min(3.45, blended * 1.38 + 0.25);
  }
  if (scenarioIndex === 4 || scenarioIndex === 8) {
    return Math.min(3.1, blended * 1.15 + (rng() - 0.35) * 0.35);
  }
  return blended;
}

export function simulateKnockoutTournamentScenario(params: {
  baseQuarterFinals: KnockoutTie[];
  basePlayoffs: PlayoffTie[];
  teamById: Map<string, NationalTeam>;
  scenarioIndex: number;
  runNonce: number;
  excludedWinnerIds?: string[];
}): {
  quarterFinals: KnockoutTie[];
  semiFinals: KnockoutTie[];
  thirdPlaceTie: KnockoutTie | null;
  finalTie: KnockoutTie | null;
  playoffs: PlayoffTie[];
  scenario: KnockoutScenarioInfo;
} {
  const {
    baseQuarterFinals,
    basePlayoffs,
    teamById,
    scenarioIndex,
    runNonce,
    excludedWinnerIds = [],
  } = params;

  const totalScenarios = KNOCKOUT_SCENARIO_PROFILES.length;
  const normalizedIdx = ((scenarioIndex % totalScenarios) + totalScenarios) % totalScenarios;
  const scenario = KNOCKOUT_SCENARIO_PROFILES[normalizedIdx];
  const excludedSet = new Set(excludedWinnerIds);

  const runAttempt = (seed: number, parityFlatten: number) => {
    const rng = createSeededRng(seed);

    const simulateTwoLegWithScenario = (leg1Host: NationalTeam, leg2Host: NationalTeam) => {
      const upsetChance =
        normalizedIdx === 2 || normalizedIdx === 7
          ? 0.45 + parityFlatten * 0.25
          : normalizedIdx === 4 || normalizedIdx === 6 || normalizedIdx === 9
          ? 0.32 + parityFlatten * 0.3
          : parityFlatten * 0.45;
      const swapFav = rng() < upsetChance;
      const baseRes = simulateTwoLegTie(
        swapFav ? leg2Host : leg1Host,
        swapFav ? leg1Host : leg2Host,
        rng
      );

      let l1Home = swapFav ? baseRes.leg1AwayGoals : baseRes.leg1HomeGoals;
      let l1Away = swapFav ? baseRes.leg1HomeGoals : baseRes.leg1AwayGoals;
      let l2Home = swapFav ? baseRes.leg2AwayGoals : baseRes.leg2HomeGoals;
      let l2Away = swapFav ? baseRes.leg2HomeGoals : baseRes.leg2AwayGoals;

      if (normalizedIdx === 3 || normalizedIdx === 6) {
        if (rng() < 0.55) l1Home += 1;
        if (rng() < 0.55) l1Away += 1;
        if (rng() < 0.5) l2Home += 1;
        if (rng() < 0.5) l2Away += 1;
      }

      const hAgg = l1Home + l2Away;
      const aAgg = l1Away + l2Home;
      if (hAgg !== aAgg) {
        return {
          leg1HomeGoals: l1Home,
          leg1AwayGoals: l1Away,
          leg2HomeGoals: l2Home,
          leg2AwayGoals: l2Away,
          winnerId: hAgg > aAgg ? leg1Host.id : leg2Host.id,
          decidedBy: baseRes.decidedBy === 'extra_time' && swapFav ? ('extra_time' as const) : ('regular' as const),
        };
      }

      const tieWinner =
        parityFlatten > 0.35
          ? rng() < 0.5
            ? leg1Host.id
            : leg2Host.id
          : baseRes.winnerId;

      return {
        leg1HomeGoals: l1Home,
        leg1AwayGoals: l1Away,
        leg2HomeGoals: l2Home,
        leg2AwayGoals: l2Away,
        winnerId: tieWinner,
        decidedBy: baseRes.decidedBy === 'regular' ? ('penalties' as const) : baseRes.decidedBy,
      };
    };

    const simulateSingleWithScenario = (
      teamA: NationalTeam,
      teamB: NationalTeam,
      isFinal = false
    ) => {
      const probs = computeMatchProbabilities(teamA, teamB, true);
      const lambdaA = adjustExpectedGoalsForScenario(
        probs.expectedHomeGoals,
        normalizedIdx,
        rng,
        parityFlatten
      );
      const lambdaB = adjustExpectedGoalsForScenario(
        probs.expectedAwayGoals,
        normalizedIdx,
        rng,
        parityFlatten
      );
      let aGoals = samplePoisson(lambdaA, rng);
      let bGoals = samplePoisson(lambdaB, rng);

      const forceFinalPenalties =
        isFinal && (normalizedIdx === 1 || normalizedIdx === 5 || normalizedIdx === 9);

      if (forceFinalPenalties) {
        const tiedScore = normalizedIdx === 5 ? 0 : normalizedIdx === 1 ? 1 : 2;
        const rawShareA = probs.homeWinPct / Math.max(1, probs.homeWinPct + probs.awayWinPct);
        const shareA = rawShareA * (1 - parityFlatten) + 0.5 * parityFlatten;
        const winnerId = rng() < shareA ? teamA.id : teamB.id;
        return {
          aGoals: tiedScore,
          bGoals: tiedScore,
          winnerId,
          decidedBy: 'penalties' as const,
        };
      }

      if ((normalizedIdx === 1 || normalizedIdx === 5) && aGoals !== bGoals && rng() < 0.48) {
        const tied = Math.min(aGoals, bGoals);
        aGoals = tied;
        bGoals = tied;
      }

      if ((normalizedIdx === 2 || normalizedIdx === 7 || normalizedIdx === 9) && aGoals !== bGoals && rng() < 0.34) {
        const tied = Math.max(aGoals, bGoals);
        aGoals = tied;
        bGoals = tied;
      }

      if (aGoals !== bGoals) {
        return {
          aGoals,
          bGoals,
          winnerId: aGoals > bGoals ? teamA.id : teamB.id,
          decidedBy: 'regular' as const,
        };
      }

      const rawShareA = probs.homeWinPct / Math.max(1, probs.homeWinPct + probs.awayWinPct);
      const shareA = rawShareA * (1 - parityFlatten) + 0.5 * parityFlatten;
      const winnerId = rng() < shareA ? teamA.id : teamB.id;
      const decidedBy: 'extra_time' | 'penalties' =
        normalizedIdx === 1 || normalizedIdx === 5
          ? 'penalties'
          : normalizedIdx === 2 || normalizedIdx === 7
          ? 'extra_time'
          : rng() < 0.45
          ? 'extra_time'
          : 'penalties';

      if (decidedBy === 'extra_time') {
        return {
          aGoals: winnerId === teamA.id ? aGoals + 1 : aGoals,
          bGoals: winnerId === teamB.id ? bGoals + 1 : bGoals,
          winnerId,
          decidedBy,
        };
      }

      return {
        aGoals,
        bGoals,
        winnerId,
        decidedBy,
      };
    };

    const quarterFinals: KnockoutTie[] = baseQuarterFinals.map((qf) => {
      const h = qf.homeTeamId ? teamById.get(qf.homeTeamId) : undefined;
      const a = qf.awayTeamId ? teamById.get(qf.awayTeamId) : undefined;
      if (!h || !a) return qf;
      const res = simulateTwoLegWithScenario(h, a);
      return {
        ...qf,
        leg1HomeGoals: res.leg1HomeGoals,
        leg1AwayGoals: res.leg1AwayGoals,
        leg2HomeGoals: res.leg2HomeGoals,
        leg2AwayGoals: res.leg2AwayGoals,
        winnerId: res.winnerId,
        decidedBy: res.decidedBy,
      };
    });

    const sfWinners: string[] = [];
    const sfLosers: string[] = [];
    const sfPairs = [
      [quarterFinals[0]?.winnerId, quarterFinals[2]?.winnerId],
      [quarterFinals[1]?.winnerId, quarterFinals[3]?.winnerId],
    ];
    const semiFinals: KnockoutTie[] = sfPairs.map(([w1, w2], idx) => {
      const h = w1 ? teamById.get(w1) : undefined;
      const a = w2 ? teamById.get(w2) : undefined;
      if (!h || !a) {
        return {
          id: `SF-${idx + 1}`,
          round: 'semi_final',
          label: `Semi-Final ${idx + 1}`,
          homeTeamId: w1 ?? null,
          awayTeamId: w2 ?? null,
          homeSeedLabel: 'QF Winner',
          awaySeedLabel: 'QF Winner',
          leg1HomeGoals: null,
          leg1AwayGoals: null,
          leg2HomeGoals: null,
          leg2AwayGoals: null,
          winnerId: null,
        };
      }
      const res = simulateSingleWithScenario(h, a);
      const loser = res.winnerId === h.id ? a.id : h.id;
      sfWinners.push(res.winnerId);
      sfLosers.push(loser);
      return {
        id: `SF-${idx + 1}`,
        round: 'semi_final',
        label: `Semi-Final ${idx + 1}`,
        homeTeamId: h.id,
        awayTeamId: a.id,
        homeSeedLabel: 'QF Winner',
        awaySeedLabel: 'QF Winner',
        leg1HomeGoals: res.aGoals,
        leg1AwayGoals: res.bGoals,
        leg2HomeGoals: null,
        leg2AwayGoals: null,
        winnerId: res.winnerId,
        decidedBy: res.decidedBy,
      };
    });

    let thirdPlaceTie: KnockoutTie | null = null;
    if (sfLosers.length === 2) {
      const th = teamById.get(sfLosers[0]);
      const ta = teamById.get(sfLosers[1]);
      if (th && ta) {
        const res = simulateSingleWithScenario(th, ta);
        thirdPlaceTie = {
          id: 'THIRD',
          round: 'third_place',
          label: 'Third-Place Play-off',
          homeTeamId: th.id,
          awayTeamId: ta.id,
          homeSeedLabel: 'SF1 Runner-up',
          awaySeedLabel: 'SF2 Runner-up',
          leg1HomeGoals: res.aGoals,
          leg1AwayGoals: res.bGoals,
          leg2HomeGoals: null,
          leg2AwayGoals: null,
          winnerId: res.winnerId,
          decidedBy: res.decidedBy,
        };
      }
    }

    let finalTie: KnockoutTie | null = null;
    if (sfWinners.length === 2) {
      const fh = teamById.get(sfWinners[0]);
      const fa = teamById.get(sfWinners[1]);
      if (fh && fa) {
        const res = simulateSingleWithScenario(fh, fa, true);
        finalTie = {
          id: 'FINAL',
          round: 'final',
          label: '2027 UEFA Nations League Final',
          homeTeamId: fh.id,
          awayTeamId: fa.id,
          homeSeedLabel: 'SF1 Winner',
          awaySeedLabel: 'SF2 Winner',
          leg1HomeGoals: res.aGoals,
          leg1AwayGoals: res.bGoals,
          leg2HomeGoals: null,
          leg2AwayGoals: null,
          winnerId: res.winnerId,
          decidedBy: res.decidedBy,
        };
      }
    }

    const playoffs: PlayoffTie[] = basePlayoffs.map((po) => {
      const h = teamById.get(po.higherSeedTeamId);
      const a = teamById.get(po.lowerSeedTeamId);
      if (!h || !a) return po;
      const res = simulateTwoLegTie(h, a, rng);
      return {
        ...po,
        leg1HomeGoals: res.leg1HomeGoals,
        leg1AwayGoals: res.leg1AwayGoals,
        leg2HomeGoals: res.leg2HomeGoals,
        leg2AwayGoals: res.leg2AwayGoals,
        winnerId: res.winnerId,
      };
    });

    return {
      quarterFinals,
      semiFinals,
      thirdPlaceTie,
      finalTie,
      playoffs,
    };
  };

  let fallbackResult = runAttempt(202706 + normalizedIdx * 1009 + runNonce * 313, 0.15);
  let shootoutFallback: ReturnType<typeof runAttempt> | null = null;
  for (let attempt = 0; attempt < 220; attempt++) {
    const parityFlatten = attempt < 25 ? 0.15 : attempt < 75 ? 0.48 : attempt < 135 ? 0.75 : 0.94;
    const candidateSeed = 202706 + normalizedIdx * 1009 + runNonce * 313 + attempt * 7919;
    const candidate = runAttempt(candidateSeed, parityFlatten);
    const champId = candidate.finalTie?.winnerId;
    if (attempt === 0) fallbackResult = candidate;
    if (!champId || excludedSet.has(champId)) continue;
    if (normalizedIdx === 1 && candidate.finalTie?.decidedBy !== 'penalties') {
      if (!shootoutFallback) shootoutFallback = candidate;
      if (attempt < 130) continue;
    }
    if (
      normalizedIdx === 5 &&
      attempt < 90 &&
      candidate.finalTie &&
      (candidate.finalTie.leg1HomeGoals ?? 0) + (candidate.finalTie.leg1AwayGoals ?? 0) > 2
    ) {
      continue;
    }
    return { ...candidate, scenario };
  }

  return { ...(shootoutFallback ?? fallbackResult), scenario };
}

export function buildKnockoutBracketFromStandings(
  standings: Record<GroupId, GroupStandingRow[]>
): {
  quarterFinals: KnockoutTie[];
  playoffs: PlayoffTie[];
} {
  const aGroups: GroupId[] = ['A1', 'A2', 'A3', 'A4'];
  const bGroups: GroupId[] = ['B1', 'B2', 'B3', 'B4'];
  const cGroups: GroupId[] = ['C1', 'C2', 'C3', 'C4'];

  const aWinners = aGroups.map((g) => standings[g][0]).filter(Boolean);
  const aRunners = aGroups.map((g) => standings[g][1]).filter(Boolean);

  const quarterFinals: KnockoutTie[] = [
    {
      id: 'QF1',
      round: 'quarter_final',
      label: 'Quarter-final 1',
      homeTeamId: aRunners[2]?.team.id ?? null,
      awayTeamId: aWinners[0]?.team.id ?? null,
      homeSeedLabel: 'Runner-up A3',
      awaySeedLabel: 'Winner A1',
      leg1HomeGoals: null,
      leg1AwayGoals: null,
      leg2HomeGoals: null,
      leg2AwayGoals: null,
      winnerId: null,
    },
    {
      id: 'QF2',
      round: 'quarter_final',
      label: 'Quarter-final 2',
      homeTeamId: aRunners[3]?.team.id ?? null,
      awayTeamId: aWinners[2]?.team.id ?? null,
      homeSeedLabel: 'Runner-up A4',
      awaySeedLabel: 'Winner A3',
      leg1HomeGoals: null,
      leg1AwayGoals: null,
      leg2HomeGoals: null,
      leg2AwayGoals: null,
      winnerId: null,
    },
    {
      id: 'QF3',
      round: 'quarter_final',
      label: 'Quarter-final 3',
      homeTeamId: aRunners[1]?.team.id ?? null,
      awayTeamId: aWinners[3]?.team.id ?? null,
      homeSeedLabel: 'Runner-up A2',
      awaySeedLabel: 'Winner A4',
      leg1HomeGoals: null,
      leg1AwayGoals: null,
      leg2HomeGoals: null,
      leg2AwayGoals: null,
      winnerId: null,
    },
    {
      id: 'QF4',
      round: 'quarter_final',
      label: 'Quarter-final 4',
      homeTeamId: aRunners[0]?.team.id ?? null,
      awayTeamId: aWinners[1]?.team.id ?? null,
      homeSeedLabel: 'Runner-up A1',
      awaySeedLabel: 'Winner A2',
      leg1HomeGoals: null,
      leg1AwayGoals: null,
      leg2HomeGoals: null,
      leg2AwayGoals: null,
      winnerId: null,
    },
  ];

  const aThirds = aGroups
    .map((g) => standings[g][2])
    .filter(Boolean)
    .sort(compareCrossGroupRows);
  const aFourths = aGroups
    .map((g) => standings[g][3])
    .filter(Boolean)
    .sort(compareCrossGroupRows);

  const aPlayoffSeeds = [...aThirds.slice(2), ...aFourths.slice(0, 2)];
  const bRunners = bGroups.map((g) => standings[g][1]).filter(Boolean);
  const bFourths = bGroups.map((g) => standings[g][3]).filter(Boolean);
  const cRunners = cGroups.map((g) => standings[g][1]).filter(Boolean);

  // League A/B Play-offs (League B 2nd hosts Leg 1 vs League A 3rd/4th seeds -> BIH vs DEN, HUN vs SRB, IRL vs CRO, SVN vs WAL)
  const abBIndices = [3, 1, 2, 0];
  const abAIndices = [0, 3, 1, 2];
  const abPlayoffs: PlayoffTie[] = abBIndices.map((bIdx, i) => {
    const bOpp = bRunners[bIdx % bRunners.length];
    const aSeed = aPlayoffSeeds[abAIndices[i] % aPlayoffSeeds.length];
    return {
      id: `AB-PO-${i + 1}`,
      tierLabel: 'League A/B',
      higherSeedTeamId: bOpp.team.id,
      lowerSeedTeamId: aSeed.team.id,
      higherSeedLabel: `${bOpp.team.group} 2nd`,
      lowerSeedLabel: `${aSeed.team.group} #${aSeed.position}`,
      leg1HomeGoals: null,
      leg1AwayGoals: null,
      leg2HomeGoals: null,
      leg2AwayGoals: null,
      winnerId: null,
    };
  });

  // League B/C Play-offs (League C 2nd hosts Leg 1 vs League B 4th -> CYP vs MKD, EST vs ROU, FRO vs GEO, BLR vs ISR)
  const bcCIndices = [1, 3, 2, 0];
  const bcBIndices = [0, 3, 1, 2];
  const bcPlayoffs: PlayoffTie[] = bcCIndices.map((cIdx, i) => {
    const cOpp = cRunners[cIdx % cRunners.length];
    const bSeed = bFourths[bcBIndices[i] % bFourths.length];
    return {
      id: `BC-PO-${i + 1}`,
      tierLabel: 'League B/C',
      higherSeedTeamId: cOpp.team.id,
      lowerSeedTeamId: bSeed.team.id,
      higherSeedLabel: `${cOpp.team.group} 2nd`,
      lowerSeedLabel: `${bSeed.team.group} 4th`,
      leg1HomeGoals: null,
      leg1AwayGoals: null,
      leg2HomeGoals: null,
      leg2AwayGoals: null,
      winnerId: null,
    };
  });

  return {
    quarterFinals,
    playoffs: [...abPlayoffs, ...bcPlayoffs],
  };
}

export function runTournamentMonteCarlo(
  teams: NationalTeam[],
  fixtures: FixtureMatch[],
  iterations = 1000,
  seed = 202627
): SimulationProbability[] {
  const rng = createSeededRng(seed);
  const teamById = new Map(teams.map((t) => [t.id, t]));
  const leagueATeams = teams.filter((t) => t.league === 'A');

  const counts = new Map<
    string,
    { qf: number; sf: number; fin: number; title: number; rel: number }
  >();
  for (const t of leagueATeams) {
    counts.set(t.id, { qf: 0, sf: 0, fin: 0, title: 0, rel: 0 });
  }

  const scheduledFixtures = fixtures.filter((f) => f.status !== 'finished');
  const finishedFixtures = fixtures.filter((f) => f.status === 'finished');

  for (let i = 0; i < iterations; i++) {
    const simFixtures = [...finishedFixtures];
    for (const fx of scheduledFixtures) {
      const h = teamById.get(fx.homeTeamId);
      const a = teamById.get(fx.awayTeamId);
      if (h && a) {
        simFixtures.push(simulateFixtureResult(fx, h, a, rng));
      }
    }

    const st = calculateAllLeagueStandings(teams, simFixtures);
    const { quarterFinals } = buildKnockoutBracketFromStandings(st);

    for (const g of ['A1', 'A2', 'A3', 'A4'] as GroupId[]) {
      const rows = st[g];
      if (rows[0]) counts.get(rows[0].team.id)!.qf += 1;
      if (rows[1]) counts.get(rows[1].team.id)!.qf += 1;
      if (rows[3]?.zone === 'relegated') counts.get(rows[3].team.id)!.rel += 1;
    }

    const sfParticipants: NationalTeam[] = [];
    for (const qf of quarterFinals) {
      const h = qf.homeTeamId ? teamById.get(qf.homeTeamId) : undefined;
      const a = qf.awayTeamId ? teamById.get(qf.awayTeamId) : undefined;
      if (!h || !a) continue;
      const res = simulateTwoLegTie(h, a, rng);
      const winner = teamById.get(res.winnerId);
      if (winner) {
        counts.get(winner.id)!.sf += 1;
        sfParticipants.push(winner);
      }
    }

    if (sfParticipants.length === 4) {
      const sf1 = simulateSingleKnockoutMatch(sfParticipants[0], sfParticipants[2], rng);
      const sf2 = simulateSingleKnockoutMatch(sfParticipants[1], sfParticipants[3], rng);
      const f1 = teamById.get(sf1.winnerId);
      const f2 = teamById.get(sf2.winnerId);
      if (f1 && f2) {
        counts.get(f1.id)!.fin += 1;
        counts.get(f2.id)!.fin += 1;
        const fin = simulateSingleKnockoutMatch(f1, f2, rng);
        counts.get(fin.winnerId)!.title += 1;
      }
    }
  }

  return leagueATeams
    .map((team) => {
      const c = counts.get(team.id)!;
      return {
        team,
        qfPct: Number(((c.qf / iterations) * 100).toFixed(1)),
        sfPct: Number(((c.sf / iterations) * 100).toFixed(1)),
        finalPct: Number(((c.fin / iterations) * 100).toFixed(1)),
        titlePct: Number(((c.title / iterations) * 100).toFixed(1)),
        relegationPct: Number(((c.rel / iterations) * 100).toFixed(1)),
      };
    })
    .sort((a, b) => b.titlePct - a.titlePct || b.qfPct - a.qfPct);
}
