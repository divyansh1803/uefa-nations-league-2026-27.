import { HistoricalEdition, InternationalRivalry } from '../types/competition';

export const HISTORICAL_EDITIONS: HistoricalEdition[] = [
  {
    edition: '2018–19',
    years: 'Sep 2018 – Jun 2019',
    status: 'completed',
    finalsHost: 'Portugal',
    champion: 'Portugal',
    championCode: 'POR',
    runnerUp: 'Netherlands',
    runnerUpCode: 'NED',
    thirdPlace: 'England',
    thirdPlaceCode: 'ENG',
    fourthPlace: 'Switzerland',
    fourthPlaceCode: 'SUI',
    finalScore: '1–0',
    finalDate: '9 June 2019',
    finalScoreline: 'Portugal 1–0 Netherlands',
    finalGoalscorers: ["POR: Gonçalo Guedes (60')"],
    finalPotm: { playerName: 'Rúben Dias', teamCode: 'POR', teamId: 'por' },
    finalVenue: 'Estádio do Dragão, Porto',
    finalAttendance: '43,199',
    winningCoach: 'Fernando Santos',
    winningCaptain: 'Cristiano Ronaldo',
    topScorer: 'Aleksandar Mitrović (6 goals overall)',
    note: 'Inaugural edition crowned Portugal on home soil via Gonçalo Guedes’s 60th-minute strike; Rúben Dias earned Final POTM.',
  },
  {
    edition: '2020–21',
    years: 'Sep 2020 – Oct 2021',
    status: 'completed',
    finalsHost: 'Italy',
    champion: 'France',
    championCode: 'FRA',
    runnerUp: 'Spain',
    runnerUpCode: 'ESP',
    thirdPlace: 'Italy',
    thirdPlaceCode: 'ITA',
    fourthPlace: 'Belgium',
    fourthPlaceCode: 'BEL',
    finalScore: '2–1',
    finalDate: '10 October 2021',
    finalScoreline: 'Spain 1–2 France',
    finalGoalscorers: [
      "ESP: Mikel Oyarzabal (64')",
      "FRA: Karim Benzema (66'), Kylian Mbappé (80')",
    ],
    finalPotm: { playerName: 'Karim Benzema', teamCode: 'FRA', teamId: 'fra' },
    finalVenue: 'San Siro, Milan',
    finalAttendance: '37,000',
    winningCoach: 'Didier Deschamps',
    winningCaptain: 'Hugo Lloris',
    topScorer: 'Erling Haaland / Romelu Lukaku (6)',
    note: 'Expanded to 16 teams in League A; Karim Benzema and Kylian Mbappé sealed a dramatic comeback win in Milan.',
  },
  {
    edition: '2022–23',
    years: 'Jun 2022 – Jun 2023',
    status: 'completed',
    finalsHost: 'Netherlands',
    champion: 'Spain',
    championCode: 'ESP',
    runnerUp: 'Croatia',
    runnerUpCode: 'CRO',
    thirdPlace: 'Italy',
    thirdPlaceCode: 'ITA',
    fourthPlace: 'Netherlands',
    fourthPlaceCode: 'NED',
    finalScore: '0–0 (5–4 pens)',
    finalDate: '18 June 2023',
    finalScoreline: 'Croatia 0–0 Spain (a.e.t.; Spain won 5–4 on pens)',
    finalGoalscorers: [],
    finalPotm: { playerName: 'Marcelo Brozović', teamCode: 'CRO', teamId: 'cro' },
    finalVenue: 'Stadion Feijenoord (De Kuip), Rotterdam',
    finalAttendance: '41,110',
    winningCoach: 'Luis de la Fuente',
    winningCaptain: 'Jordi Alba',
    topScorer: 'Erling Haaland / Aleksandar Mitrović (6)',
    note: 'Dani Carvajal’s Panenka penalty ended Spain’s 11-year major trophy wait; Marcelo Brozović took Final POTM.',
  },
  {
    edition: '2024–25',
    years: 'Sep 2024 – Jun 2025',
    status: 'completed',
    finalsHost: 'Germany',
    champion: 'Portugal',
    championCode: 'POR',
    runnerUp: 'Spain',
    runnerUpCode: 'ESP',
    thirdPlace: 'France',
    thirdPlaceCode: 'FRA',
    fourthPlace: 'Germany',
    fourthPlaceCode: 'GER',
    finalScore: '2–2 (5–3 pens)',
    finalDate: '8 June 2025',
    finalScoreline: 'Portugal 2–2 Spain (a.e.t.; Portugal won 5–3 on pens)',
    finalGoalscorers: [
      "ESP: Martín Zubimendi (21'), Mikel Oyarzabal (45')",
      "POR: Nuno Mendes (26'), Cristiano Ronaldo (61')",
    ],
    finalPotm: { playerName: 'Nuno Mendes', teamCode: 'POR', teamId: 'por' },
    finalVenue: 'Munich Football Arena (Allianz Arena), Munich',
    finalAttendance: '65,852',
    winningCoach: 'Roberto Martínez',
    winningCaptain: 'Cristiano Ronaldo',
    topScorer: 'Viktor Gyökeres (9)',
    note: 'First edition with two-legged League A quarter-finals; Portugal became the first two-time winner with Nuno Mendes claiming Final POTM.',
  },
  {
    edition: '2026–27',
    years: 'Sep 2026 – Jun 2027',
    status: 'ongoing',
    finalsHost: 'TBD (June 2027)',
    champion: 'In Progress',
    championCode: 'ESP',
    runnerUp: 'TBD',
    runnerUpCode: 'FRA',
    thirdPlace: 'TBD',
    thirdPlaceCode: 'POR',
    fourthPlace: 'TBD',
    fourthPlaceCode: 'GER',
    finalScore: 'Finals: 9–13 Jun 2027',
    finalVenue: 'Knockout Draw: 20 Nov 2026',
    finalAttendance: 'Ongoing Cycle',
    winningCoach: 'Active Tournament',
    winningCaptain: 'Active Tournament',
    topScorer: 'Simulated Baseline Active',
    note: 'Fifth edition implementing the 2028–29 transition toward three 18-team leagues.',
  },
];

export const INTERNATIONAL_RIVALRIES: InternationalRivalry[] = [
  {
    id: 'fra-ita',
    teamAId: 'fra',
    teamBId: 'ita',
    title: 'Latin Border Classic',
    tier: 'Classic',
    meetings: 41,
    teamAWins: 13,
    draws: 10,
    teamBWins: 18,
    unlMeetings: 4,
    lastMeeting: 'ITA 1–3 FRA (Nov 2024)',
    summary: 'Euro 2000, World Cup 2006, and 2026–27 Group A1 headline one of Europe’s fiercest rivalries.',
  },
  {
    id: 'ger-ned',
    teamAId: 'ger',
    teamBId: 'ned',
    title: 'Der Klassiker der Nationalmannschaften',
    tier: 'Derby',
    meetings: 49,
    teamAWins: 18,
    draws: 19,
    teamBWins: 12,
    unlMeetings: 6,
    lastMeeting: 'GER 1–0 NED (Oct 2024)',
    summary: 'Decades of tactical symmetry and Nations League clashes resume in Group A2.',
  },
  {
    id: 'esp-eng',
    teamAId: 'esp',
    teamBId: 'eng',
    title: 'Euro 2024 Final Rematch',
    tier: 'Major',
    meetings: 28,
    teamAWins: 11,
    draws: 4,
    teamBWins: 13,
    unlMeetings: 4,
    lastMeeting: 'ESP 2–1 ENG (Jul 2024)',
    summary: 'Spain and England collide twice in Group A3 following their Berlin showpiece.',
  },
  {
    id: 'esp-cro',
    teamAId: 'esp',
    teamBId: 'cro',
    title: 'Nations League Final Replay',
    tier: 'Major',
    meetings: 12,
    teamAWins: 6,
    draws: 3,
    teamBWins: 3,
    unlMeetings: 5,
    lastMeeting: 'ESP 3–0 CRO (Jun 2024)',
    summary: '2023 Finals combatants meet again in Group A3.',
  },
  {
    id: 'por-den',
    teamAId: 'por',
    teamBId: 'den',
    title: 'Quarter-Final Rematch',
    tier: 'Major',
    meetings: 17,
    teamAWins: 12,
    draws: 2,
    teamBWins: 3,
    unlMeetings: 4,
    lastMeeting: 'POR 5–2 DEN (Mar 2025)',
    summary: '2025 Quarter-final drama carries directly into Group A4.',
  },
  {
    id: 'fra-bel',
    teamAId: 'fra',
    teamBId: 'bel',
    title: 'Francophone Border Derby',
    tier: 'Derby',
    meetings: 77,
    teamAWins: 28,
    draws: 19,
    teamBWins: 30,
    unlMeetings: 5,
    lastMeeting: 'BEL 1–2 FRA (Oct 2024)',
    summary: '77 meetings since 1904, including the 2021 Nations League Semi-final turnaround.',
  },
];

export interface HistoricalFinalScorer {
  teamCode: string;
  teamId: string;
  playerName: string;
  minute: string;
}

export function parseFinalGoalscorers(lines?: string[]): HistoricalFinalScorer[] {
  if (!lines || lines.length === 0) return [];
  const results: HistoricalFinalScorer[] = [];
  for (const line of lines) {
    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;
    const teamCode = line.slice(0, colonIdx).trim();
    const teamId = teamCode.toLowerCase();
    const rest = line.slice(colonIdx + 1).trim();
    const segments = rest.split(',').map((s) => s.trim()).filter(Boolean);
    for (const seg of segments) {
      const m = seg.match(/^(.+?)\s*\(([^)]+)\)$/);
      if (m) {
        results.push({
          teamCode,
          teamId,
          playerName: m[1].trim(),
          minute: m[2].trim(),
        });
      } else {
        results.push({
          teamCode,
          teamId,
          playerName: seg,
          minute: '',
        });
      }
    }
  }
  return results;
}
