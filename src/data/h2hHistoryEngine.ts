import { FixtureMatch, NationalTeam } from '../types/competition';
import { INTERNATIONAL_RIVALRIES } from './history';

export type H2HOutcome = 'W' | 'D' | 'L';

export interface H2HMatchupRecord {
  id: string;
  matchIndex: number; // 1 (oldest) .. 10 (most recent)
  dateLabel: string;
  competition: string;
  homeTeamId: string;
  awayTeamId: string;
  homeScore: number;
  awayScore: number;
  resultForFocus: H2HOutcome;
  venueNote: string;
  source: 'official-cycle' | 'simulated-cycle' | 'historical-archive' | 'elo-model';
}

export interface H2HLast10Summary {
  focusTeam: NationalTeam;
  opponentTeam: NationalTeam;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDiff: number;
  winRatePct: number;
  unbeatenPct: number;
  pointsEquivalent: number;
  dataScopeLabel: 'Cycle + Curated Archive' | 'Cycle + Elo Model';
  last10: H2HMatchupRecord[];
}

interface CanonicalSeedMatch {
  dateLabel: string;
  competition: string;
  homeId: string;
  awayId: string;
  homeScore: number;
  awayScore: number;
  venueNote: string;
}

// Curated recent iconic international fixtures keyed by sorted team IDs (`a|b`)
const CURATED_RECENT_ANCHORS: Record<string, CanonicalSeedMatch[]> = {
  'cro|esp': [
    { dateLabel: 'Jun 2024', competition: 'EURO 2024', homeId: 'esp', awayId: 'cro', homeScore: 3, awayScore: 0, venueNote: 'Olympiastadion, Berlin' },
    { dateLabel: 'Jun 2023', competition: 'UNL Final', homeId: 'cro', awayId: 'esp', homeScore: 0, awayScore: 0, venueNote: 'De Kuip, Rotterdam (ESP on pens)' },
    { dateLabel: 'Jun 2021', competition: 'EURO 2020 R16', homeId: 'cro', awayId: 'esp', homeScore: 3, awayScore: 5, venueNote: 'Parken, Copenhagen (a.e.t.)' },
  ],
  'eng|esp': [
    { dateLabel: 'Jul 2024', competition: 'EURO 2024 Final', homeId: 'esp', awayId: 'eng', homeScore: 2, awayScore: 1, venueNote: 'Olympiastadion, Berlin' },
    { dateLabel: 'Oct 2018', competition: 'UNL 2018–19', homeId: 'esp', awayId: 'eng', homeScore: 2, awayScore: 3, venueNote: 'Benito Villamarín, Seville' },
    { dateLabel: 'Sep 2018', competition: 'UNL 2018–19', homeId: 'eng', awayId: 'esp', homeScore: 1, awayScore: 2, venueNote: 'Wembley, London' },
  ],
  'fra|ita': [
    { dateLabel: 'Nov 2024', competition: 'UNL 2024–25', homeId: 'ita', awayId: 'fra', homeScore: 1, awayScore: 3, venueNote: 'San Siro, Milan' },
    { dateLabel: 'Sep 2024', competition: 'UNL 2024–25', homeId: 'fra', awayId: 'ita', homeScore: 1, awayScore: 3, venueNote: 'Parc des Princes, Paris' },
    { dateLabel: 'Jun 2018', competition: 'Intl. Friendly', homeId: 'fra', awayId: 'ita', homeScore: 3, awayScore: 1, venueNote: 'Allianz Riviera, Nice' },
  ],
  'ger|ned': [
    { dateLabel: 'Oct 2024', competition: 'UNL 2024–25', homeId: 'ger', awayId: 'ned', homeScore: 1, awayScore: 0, venueNote: 'Allianz Arena, Munich' },
    { dateLabel: 'Sep 2024', competition: 'UNL 2024–25', homeId: 'ned', awayId: 'ger', homeScore: 2, awayScore: 2, venueNote: 'Johan Cruyff Arena, Amsterdam' },
    { dateLabel: 'Mar 2024', competition: 'Intl. Friendly', homeId: 'ger', awayId: 'ned', homeScore: 2, awayScore: 1, venueNote: 'Deutsche Bank Park, Frankfurt' },
  ],
  'den|por': [
    { dateLabel: 'Mar 2025', competition: 'UNL 2024–25 QF', homeId: 'por', awayId: 'den', homeScore: 5, awayScore: 2, venueNote: 'Estádio José Alvalade, Lisbon (a.e.t.)' },
    { dateLabel: 'Mar 2025', competition: 'UNL 2024–25 QF', homeId: 'den', awayId: 'por', homeScore: 1, awayScore: 0, venueNote: 'Parken, Copenhagen' },
  ],
  'bel|fra': [
    { dateLabel: 'Oct 2024', competition: 'UNL 2024–25', homeId: 'bel', awayId: 'fra', homeScore: 1, awayScore: 2, venueNote: 'King Baudouin, Brussels' },
    { dateLabel: 'Sep 2024', competition: 'UNL 2024–25', homeId: 'fra', awayId: 'bel', homeScore: 2, awayScore: 0, venueNote: 'Groupama Stadium, Lyon' },
    { dateLabel: 'Jul 2024', competition: 'EURO 2024 R16', homeId: 'fra', awayId: 'bel', homeScore: 1, awayScore: 0, venueNote: 'Merkur Spiel-Arena, Düsseldorf' },
    { dateLabel: 'Oct 2021', competition: 'UNL 2020–21 SF', homeId: 'bel', awayId: 'fra', homeScore: 2, awayScore: 3, venueNote: 'Juventus Stadium, Turin' },
  ],
  'esp|por': [
    { dateLabel: 'Jun 2025', competition: 'UNL 2024–25 Final', homeId: 'por', awayId: 'esp', homeScore: 2, awayScore: 2, venueNote: 'Munich Arena (POR 5–3 pens)' },
    { dateLabel: 'Sep 2022', competition: 'UNL 2022–23', homeId: 'por', awayId: 'esp', homeScore: 0, awayScore: 1, venueNote: 'Estádio Municipal, Braga' },
    { dateLabel: 'Jun 2022', competition: 'UNL 2022–23', homeId: 'esp', awayId: 'por', homeScore: 1, awayScore: 1, venueNote: 'Benito Villamarín, Seville' },
  ],
  'esp|fra': [
    { dateLabel: 'Jun 2025', competition: 'UNL 2024–25 SF', homeId: 'esp', awayId: 'fra', homeScore: 5, awayScore: 4, venueNote: 'MHPArena, Stuttgart' },
    { dateLabel: 'Jul 2024', competition: 'EURO 2024 SF', homeId: 'esp', awayId: 'fra', homeScore: 2, awayScore: 1, venueNote: 'Allianz Arena, Munich' },
    { dateLabel: 'Oct 2021', competition: 'UNL 2020–21 Final', homeId: 'esp', awayId: 'fra', homeScore: 1, awayScore: 2, venueNote: 'San Siro, Milan' },
  ],
};

function createSeededRng(seedStr: string): () => number {
  let state = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    state ^= seedStr.charCodeAt(i);
    state = Math.imul(state, 16777619);
  }
  return () => {
    state += 0x6d2b79f5;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ARCHIVE_WINDOWS = [
  { dateLabel: 'Nov 2024', competition: 'UNL Group / Qual.' },
  { dateLabel: 'Jun 2024', competition: 'Intl. Window' },
  { dateLabel: 'Nov 2023', competition: 'EURO Qualifiers' },
  { dateLabel: 'Jun 2023', competition: 'UNL / Qualifiers' },
  { dateLabel: 'Sep 2022', competition: 'UNL 2022–23' },
  { dateLabel: 'Jun 2022', competition: 'UNL 2022–23' },
  { dateLabel: 'Nov 2021', competition: 'WC Qualifiers' },
  { dateLabel: 'Nov 2020', competition: 'UNL 2020–21' },
  { dateLabel: 'Oct 2019', competition: 'EURO Qualifiers' },
  { dateLabel: 'Nov 2018', competition: 'UNL 2018–19' },
];

export function buildH2HLast10Summary(
  focusTeam: NationalTeam,
  opponentTeam: NationalTeam,
  fixtures: FixtureMatch[]
): H2HLast10Summary {
  // Sort canonical pair so outcomes are 100% symmetric regardless of which team is focused
  const [firstTeam, secondTeam] =
    focusTeam.id.localeCompare(opponentTeam.id) <= 0
      ? [focusTeam, opponentTeam]
      : [opponentTeam, focusTeam];
  const pairKey = `${firstTeam.id}|${secondTeam.id}`;

  const rivalry = INTERNATIONAL_RIVALRIES.find(
    (r) =>
      (r.teamAId === firstTeam.id && r.teamBId === secondTeam.id) ||
      (r.teamAId === secondTeam.id && r.teamBId === firstTeam.id)
  );

  // 1. Collect finished 2026–27 UNL fixtures between the pair (newest first initially)
  const cycleFixtures = fixtures
    .filter(
      (f) =>
        f.status === 'finished' &&
        f.homeScore !== null &&
        f.awayScore !== null &&
        ((f.homeTeamId === firstTeam.id && f.awayTeamId === secondTeam.id) ||
          (f.homeTeamId === secondTeam.id && f.awayTeamId === firstTeam.id))
    )
    .sort((a, b) => b.date.localeCompare(a.date) || b.matchday - a.matchday);

  interface CanonicalMatch {
    id: string;
    dateLabel: string;
    competition: string;
    homeTeamId: string;
    awayTeamId: string;
    homeScore: number;
    awayScore: number;
    venueNote: string;
    source: H2HMatchupRecord['source'];
  }

  const newestToOldest: CanonicalMatch[] = [];

  for (const fx of cycleFixtures.slice(0, 10)) {
    newestToOldest.push({
      id: `cycle-${fx.id}`,
      dateLabel: fx.date,
      competition: `UNL 2026–27 MD${fx.matchday}`,
      homeTeamId: fx.homeTeamId,
      awayTeamId: fx.awayTeamId,
      homeScore: fx.homeScore ?? 0,
      awayScore: fx.awayScore ?? 0,
      venueNote: fx.isSimulated || fx.dataOrigin !== 'official' ? 'Simulated Cycle' : 'Official Cycle',
      source: fx.isSimulated || fx.dataOrigin !== 'official' ? 'simulated-cycle' : 'official-cycle',
    });
  }

  // 2. Append curated historical anchors if available
  const curated = CURATED_RECENT_ANCHORS[pairKey] ?? [];
  for (let i = 0; i < curated.length && newestToOldest.length < 10; i++) {
    const c = curated[i];
    newestToOldest.push({
      id: `cur-${pairKey}-${i}`,
      dateLabel: c.dateLabel,
      competition: c.competition,
      homeTeamId: c.homeId,
      awayTeamId: c.awayId,
      homeScore: c.homeScore,
      awayScore: c.awayScore,
      venueNote: c.venueNote,
      source: 'historical-archive',
    });
  }

  // 3. Fill remaining historical slots up to 10 symmetrically using rivalry ratio or Elo model
  const rng = createSeededRng(`h2h-last10-${pairKey}`);
  const firstRivalryWinShare = rivalry
    ? (rivalry.teamAId === firstTeam.id ? rivalry.teamAWins : rivalry.teamBWins) /
      Math.max(1, rivalry.meetings)
    : null;
  const rivalryDrawShare = rivalry
    ? rivalry.draws / Math.max(1, rivalry.meetings)
    : null;

  const eloExpectedFirst = 1 / (1 + Math.pow(10, (secondTeam.eloRating - firstTeam.eloRating) / 400));
  const drawProb = rivalryDrawShare ?? Math.max(0.18, Math.min(0.30, 0.27 - Math.abs(firstTeam.eloRating - secondTeam.eloRating) / 1400));
  const firstWinProb = firstRivalryWinShare ?? (1 - drawProb) * eloExpectedFirst;

  let slotCursor = 0;
  while (newestToOldest.length < 10) {
    const winMeta = ARCHIVE_WINDOWS[Math.min(ARCHIVE_WINDOWS.length - 1, slotCursor + curated.length)];
    const firstAtHome = (slotCursor + Math.round(rng() * 10)) % 2 === 0;
    const homeTeam = firstAtHome ? firstTeam : secondTeam;
    const awayTeam = firstAtHome ? secondTeam : firstTeam;

    // Slight home-field nudge (+0.04) preserved symmetrically inside canonical pair
    const roll = rng();
    const adjFirstWin = Math.max(0.08, Math.min(0.84, firstWinProb + (firstAtHome ? 0.04 : -0.04)));
    const adjDrawEnd = Math.min(0.92, adjFirstWin + drawProb);

    let firstScore = 1;
    let secondScore = 1;

    if (roll < adjFirstWin) {
      const marginRoll = rng();
      const margin = marginRoll < 0.62 ? 1 : marginRoll < 0.88 ? 2 : 3;
      secondScore = rng() < 0.56 ? 0 : 1;
      firstScore = secondScore + margin;
    } else if (roll < adjDrawEnd) {
      const drawRoll = rng();
      const dGoals = drawRoll < 0.34 ? 0 : drawRoll < 0.82 ? 1 : 2;
      firstScore = dGoals;
      secondScore = dGoals;
    } else {
      const marginRoll = rng();
      const margin = marginRoll < 0.62 ? 1 : marginRoll < 0.88 ? 2 : 3;
      firstScore = rng() < 0.56 ? 0 : 1;
      secondScore = firstScore + margin;
    }

    const homeScore = firstAtHome ? firstScore : secondScore;
    const awayScore = firstAtHome ? secondScore : firstScore;

    newestToOldest.push({
      id: `mod-${pairKey}-${slotCursor}`,
      dateLabel: winMeta.dateLabel,
      competition: winMeta.competition,
      homeTeamId: homeTeam.id,
      awayTeamId: awayTeam.id,
      homeScore,
      awayScore,
      venueNote: rivalry ? 'Historical Rivalry Ledger (Modelled)' : 'Elo Historical Model',
      source: 'elo-model',
    });
    slotCursor += 1;
  }

  // Reverse to chronological M1 (oldest) -> M10 (most recent)
  const chronological = [...newestToOldest].reverse();

  let wins = 0;
  let draws = 0;
  let losses = 0;
  let goalsFor = 0;
  let goalsAgainst = 0;

  const last10: H2HMatchupRecord[] = chronological.map((m, idx) => {
    const focusIsHome = m.homeTeamId === focusTeam.id;
    const fGoals = focusIsHome ? m.homeScore : m.awayScore;
    const oGoals = focusIsHome ? m.awayScore : m.homeScore;

    goalsFor += fGoals;
    goalsAgainst += oGoals;

    let resultForFocus: H2HOutcome = 'D';
    if (fGoals > oGoals) {
      resultForFocus = 'W';
      wins += 1;
    } else if (fGoals < oGoals) {
      resultForFocus = 'L';
      losses += 1;
    } else {
      draws += 1;
    }

    return {
      id: m.id,
      matchIndex: idx + 1,
      dateLabel: m.dateLabel,
      competition: m.competition,
      homeTeamId: m.homeTeamId,
      awayTeamId: m.awayTeamId,
      homeScore: m.homeScore,
      awayScore: m.awayScore,
      resultForFocus,
      venueNote: m.venueNote,
      source: m.source,
    };
  });

  const hasArchive = Boolean(rivalry || curated.length > 0);
  return {
    focusTeam,
    opponentTeam,
    wins,
    draws,
    losses,
    goalsFor,
    goalsAgainst,
    goalDiff: goalsFor - goalsAgainst,
    winRatePct: Math.round((wins / 10) * 100),
    unbeatenPct: Math.round(((wins + draws) / 10) * 100),
    pointsEquivalent: wins * 3 + draws,
    dataScopeLabel: hasArchive ? 'Cycle + Curated Archive' : 'Cycle + Elo Model',
    last10,
  };
}

export function getDefaultOpponentIds(
  focusTeam: NationalTeam,
  allTeams: NationalTeam[],
  limit = 8
): string[] {
  const picked: string[] = [];
  const addId = (id: string) => {
    if (id !== focusTeam.id && !picked.includes(id) && picked.length < limit) {
      picked.push(id);
    }
  };

  // 1. Classic rivals first
  for (const r of INTERNATIONAL_RIVALRIES) {
    if (r.teamAId === focusTeam.id) addId(r.teamBId);
    else if (r.teamBId === focusTeam.id) addId(r.teamAId);
  }

  // 2. Same UNL group opponents
  for (const t of allTeams) {
    if (t.group === focusTeam.group) addId(t.id);
  }

  // 3. Same league top Elo peers, then overall top Elo nations
  const sameLeague = allTeams
    .filter((t) => t.league === focusTeam.league && t.id !== focusTeam.id)
    .sort((a, b) => Math.abs(a.eloRating - focusTeam.eloRating) - Math.abs(b.eloRating - focusTeam.eloRating));
  for (const t of sameLeague) addId(t.id);

  const byElo = [...allTeams].sort((a, b) => b.eloRating - a.eloRating);
  for (const t of byElo) addId(t.id);

  return picked;
}
