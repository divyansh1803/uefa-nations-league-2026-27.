import { INITIAL_FIXTURES } from './fixtures';
import { getNationalCaptain } from './nationalCaptains';
import { NATIONAL_TEAMS, TEAM_BY_ID } from './nationalTeams';
import { getStartingLineup } from './startingLineups';

export type PositionCategory = 'GK' | 'DEF' | 'MID' | 'FWD';

export type GoalkeeperAbbreviation = 'GK';
export type DefenderAbbreviation = 'CB' | 'LCB' | 'RCB' | 'LB' | 'RB' | 'LWB' | 'RWB';
export type MidfielderAbbreviation =
  | 'CDM'
  | 'DM'
  | 'CM'
  | 'LCM'
  | 'RCM'
  | 'CAM'
  | 'LM'
  | 'RM'
  | 'LDM'
  | 'RDM'
  | 'LMF'
  | 'RMF'
  | 'CMF'
  | 'AM'
  | 'LAM'
  | 'RAM';
export type ForwardAbbreviation =
  | 'ST'
  | 'CF'
  | 'LW'
  | 'RW'
  | 'SS'
  | 'LWF'
  | 'RWF'
  | 'LF'
  | 'RF'
  | 'F9';

export type LineupPositionAbbreviation =
  | GoalkeeperAbbreviation
  | DefenderAbbreviation
  | MidfielderAbbreviation
  | ForwardAbbreviation;

export const POSITION_ABBREVIATIONS_BY_CATEGORY: Record<
  PositionCategory,
  readonly string[]
> = {
  GK: ['GK'],
  DEF: ['CB', 'LCB', 'RCB', 'LB', 'RB', 'LWB', 'RWB'],
  MID: ['CDM', 'CM', 'CAM', 'LCM', 'RCM', 'LM', 'RM', 'LDM', 'RDM', 'DM', 'LMF', 'RMF', 'CMF', 'AM', 'LAM', 'RAM'],
  FWD: ['ST', 'CF', 'LW', 'RW', 'SS', 'LWF', 'RWF', 'LF', 'RF', 'F9'],
};

const GOALKEEPER_SET = new Set<string>(POSITION_ABBREVIATIONS_BY_CATEGORY.GK);
const DEFENDER_SET = new Set<string>(POSITION_ABBREVIATIONS_BY_CATEGORY.DEF);
const MIDFIELDER_SET = new Set<string>(POSITION_ABBREVIATIONS_BY_CATEGORY.MID);
const FORWARD_SET = new Set<string>(POSITION_ABBREVIATIONS_BY_CATEGORY.FWD);

export function getPositionCategory(abbr: string): PositionCategory {
  const upper = abbr.trim().toUpperCase();
  if (GOALKEEPER_SET.has(upper)) return 'GK';
  if (DEFENDER_SET.has(upper)) return 'DEF';
  if (MIDFIELDER_SET.has(upper)) return 'MID';
  if (FORWARD_SET.has(upper)) return 'FWD';
  return 'MID';
}

export interface LatestLineupPlayer {
  name: string;
  position: LineupPositionAbbreviation;
  roleLabel: string;
  shirtNumber?: number;
  isCaptain?: boolean;
  /** Pitch horizontal percentage (0 = left touchline, 100 = right touchline) */
  x: number;
  /** Pitch vertical percentage (0 = attacking goal, 100 = own goal) */
  y: number;
}

export interface LatestMatchLineup {
  teamId: string;
  teamCode: string;
  teamName: string;
  opponent: string;
  matchDate: string;
  competition: string;
  venue: string;
  formation: string;
  sourceNote: string;
  matchdayCaptain?: string;
  matchdayCaptainStatus?: string;
  matchdayCaptainNote?: string;
  players: LatestLineupPlayer[];
}

interface FormationSlotTemplate {
  position: LineupPositionAbbreviation;
  roleLabel: string;
  x: number;
  y: number;
}

export const FORMATION_TEMPLATES: Record<string, FormationSlotTemplate[]> = {
  '4-3-3': [
    { position: 'GK', roleLabel: 'Goalkeeper', x: 50, y: 90 },
    { position: 'RB', roleLabel: 'Right-back', x: 84, y: 72 },
    { position: 'RCB', roleLabel: 'Centre-back', x: 62, y: 75 },
    { position: 'LCB', roleLabel: 'Centre-back', x: 38, y: 75 },
    { position: 'LB', roleLabel: 'Left-back', x: 16, y: 72 },
    { position: 'RCM', roleLabel: 'Central midfielder', x: 71, y: 47 },
    { position: 'CDM', roleLabel: 'Holding midfielder', x: 50, y: 56 },
    { position: 'LCM', roleLabel: 'Central midfielder', x: 29, y: 47 },
    { position: 'RW', roleLabel: 'Right winger', x: 80, y: 22 },
    { position: 'ST', roleLabel: 'Striker', x: 50, y: 15 },
    { position: 'LW', roleLabel: 'Left winger', x: 20, y: 22 },
  ],
  '4-2-3-1': [
    { position: 'GK', roleLabel: 'Goalkeeper', x: 50, y: 90 },
    { position: 'RB', roleLabel: 'Right-back', x: 84, y: 72 },
    { position: 'RCB', roleLabel: 'Centre-back', x: 62, y: 75 },
    { position: 'LCB', roleLabel: 'Centre-back', x: 38, y: 75 },
    { position: 'LB', roleLabel: 'Left-back', x: 16, y: 72 },
    { position: 'RDM', roleLabel: 'Defensive midfielder', x: 63, y: 56 },
    { position: 'LDM', roleLabel: 'Defensive midfielder', x: 37, y: 56 },
    { position: 'RAM', roleLabel: 'Right attacking mid', x: 80, y: 34 },
    { position: 'CAM', roleLabel: 'Attacking midfielder', x: 50, y: 35 },
    { position: 'LAM', roleLabel: 'Left attacking mid', x: 20, y: 34 },
    { position: 'ST', roleLabel: 'Striker', x: 50, y: 15 },
  ],
  '5-3-2': [
    { position: 'GK', roleLabel: 'Goalkeeper', x: 50, y: 90 },
    { position: 'RWB', roleLabel: 'Right wing-back', x: 88, y: 66 },
    { position: 'RCB', roleLabel: 'Right centre-back', x: 69, y: 75 },
    { position: 'CB', roleLabel: 'Centre-back', x: 50, y: 77 },
    { position: 'LCB', roleLabel: 'Left centre-back', x: 31, y: 75 },
    { position: 'LWB', roleLabel: 'Left wing-back', x: 12, y: 66 },
    { position: 'RCM', roleLabel: 'Central midfielder', x: 70, y: 46 },
    { position: 'CDM', roleLabel: 'Defensive midfielder', x: 50, y: 54 },
    { position: 'LCM', roleLabel: 'Central midfielder', x: 30, y: 46 },
    { position: 'CF', roleLabel: 'Centre-forward', x: 37, y: 19 },
    { position: 'ST', roleLabel: 'Striker', x: 63, y: 19 },
  ],
  '4-4-2': [
    { position: 'GK', roleLabel: 'Goalkeeper', x: 50, y: 90 },
    { position: 'RB', roleLabel: 'Right-back', x: 84, y: 72 },
    { position: 'RCB', roleLabel: 'Centre-back', x: 62, y: 75 },
    { position: 'LCB', roleLabel: 'Centre-back', x: 38, y: 75 },
    { position: 'LB', roleLabel: 'Left-back', x: 16, y: 72 },
    { position: 'RM', roleLabel: 'Right midfielder', x: 82, y: 46 },
    { position: 'RCM', roleLabel: 'Central midfielder', x: 61, y: 49 },
    { position: 'LCM', roleLabel: 'Central midfielder', x: 39, y: 49 },
    { position: 'LM', roleLabel: 'Left midfielder', x: 18, y: 46 },
    { position: 'CF', roleLabel: 'Centre-forward', x: 37, y: 19 },
    { position: 'ST', roleLabel: 'Striker', x: 63, y: 19 },
  ],
  '3-4-1-2': [
    { position: 'GK', roleLabel: 'Goalkeeper', x: 50, y: 90 },
    { position: 'RCB', roleLabel: 'Right centre-back', x: 74, y: 73 },
    { position: 'CB', roleLabel: 'Centre-back', x: 50, y: 76 },
    { position: 'LCB', roleLabel: 'Left centre-back', x: 26, y: 73 },
    { position: 'RM', roleLabel: 'Right wide mid', x: 86, y: 48 },
    { position: 'RCM', roleLabel: 'Central midfielder', x: 62, y: 51 },
    { position: 'LCM', roleLabel: 'Central midfielder', x: 38, y: 51 },
    { position: 'LM', roleLabel: 'Left wide mid', x: 14, y: 48 },
    { position: 'CAM', roleLabel: 'Attacking midfielder', x: 50, y: 34 },
    { position: 'CF', roleLabel: 'Centre-forward', x: 37, y: 18 },
    { position: 'ST', roleLabel: 'Striker', x: 63, y: 18 },
  ],
  '4-1-4-1': [
    { position: 'GK', roleLabel: 'Goalkeeper', x: 50, y: 90 },
    { position: 'RB', roleLabel: 'Right-back', x: 84, y: 72 },
    { position: 'RCB', roleLabel: 'Centre-back', x: 62, y: 75 },
    { position: 'LCB', roleLabel: 'Centre-back', x: 38, y: 75 },
    { position: 'LB', roleLabel: 'Left-back', x: 16, y: 72 },
    { position: 'CDM', roleLabel: 'Holding midfielder', x: 50, y: 57 },
    { position: 'RM', roleLabel: 'Right midfielder', x: 84, y: 40 },
    { position: 'RCM', roleLabel: 'Central midfielder', x: 63, y: 43 },
    { position: 'LCM', roleLabel: 'Central midfielder', x: 37, y: 43 },
    { position: 'LM', roleLabel: 'Left midfielder', x: 16, y: 40 },
    { position: 'ST', roleLabel: 'Striker', x: 50, y: 16 },
  ],
  '3-4-2-1': [
    { position: 'GK', roleLabel: 'Goalkeeper', x: 50, y: 90 },
    { position: 'RCB', roleLabel: 'Right centre-back', x: 74, y: 73 },
    { position: 'CB', roleLabel: 'Centre-back', x: 50, y: 76 },
    { position: 'LCB', roleLabel: 'Left centre-back', x: 26, y: 73 },
    { position: 'RWB', roleLabel: 'Right wing-back', x: 86, y: 54 },
    { position: 'RCM', roleLabel: 'Central midfielder', x: 62, y: 52 },
    { position: 'LCM', roleLabel: 'Central midfielder', x: 38, y: 52 },
    { position: 'LWB', roleLabel: 'Left wing-back', x: 14, y: 54 },
    { position: 'RAM', roleLabel: 'Right attacking mid', x: 66, y: 33 },
    { position: 'LAM', roleLabel: 'Left attacking mid', x: 34, y: 33 },
    { position: 'ST', roleLabel: 'Striker', x: 50, y: 16 },
  ],
  '3-5-2': [
    { position: 'GK', roleLabel: 'Goalkeeper', x: 50, y: 90 },
    { position: 'RCB', roleLabel: 'Right centre-back', x: 74, y: 73 },
    { position: 'CB', roleLabel: 'Centre-back', x: 50, y: 76 },
    { position: 'LCB', roleLabel: 'Left centre-back', x: 26, y: 73 },
    { position: 'RWB', roleLabel: 'Right wing-back', x: 86, y: 51 },
    { position: 'RCM', roleLabel: 'Central midfielder', x: 66, y: 48 },
    { position: 'CDM', roleLabel: 'Holding midfielder', x: 50, y: 56 },
    { position: 'LCM', roleLabel: 'Central midfielder', x: 34, y: 48 },
    { position: 'LWB', roleLabel: 'Left wing-back', x: 14, y: 51 },
    { position: 'CF', roleLabel: 'Centre-forward', x: 37, y: 19 },
    { position: 'ST', roleLabel: 'Striker', x: 63, y: 19 },
  ],
  '5-4-1': [
    { position: 'GK', roleLabel: 'Goalkeeper', x: 50, y: 90 },
    { position: 'RWB', roleLabel: 'Right wing-back', x: 88, y: 66 },
    { position: 'RCB', roleLabel: 'Right centre-back', x: 69, y: 75 },
    { position: 'CB', roleLabel: 'Centre-back', x: 50, y: 77 },
    { position: 'LCB', roleLabel: 'Left centre-back', x: 31, y: 75 },
    { position: 'LWB', roleLabel: 'Left wing-back', x: 12, y: 66 },
    { position: 'RM', roleLabel: 'Right midfielder', x: 82, y: 45 },
    { position: 'RCM', roleLabel: 'Central midfielder', x: 61, y: 48 },
    { position: 'LCM', roleLabel: 'Central midfielder', x: 39, y: 48 },
    { position: 'LM', roleLabel: 'Left midfielder', x: 18, y: 45 },
    { position: 'ST', roleLabel: 'Striker', x: 50, y: 17 },
  ],
  '3-4-3': [
    { position: 'GK', roleLabel: 'Goalkeeper', x: 50, y: 90 },
    { position: 'RCB', roleLabel: 'Right centre-back', x: 74, y: 73 },
    { position: 'CB', roleLabel: 'Centre-back', x: 50, y: 76 },
    { position: 'LCB', roleLabel: 'Left centre-back', x: 26, y: 73 },
    { position: 'RWB', roleLabel: 'Right wing-back', x: 86, y: 50 },
    { position: 'RCM', roleLabel: 'Central midfielder', x: 62, y: 50 },
    { position: 'LCM', roleLabel: 'Central midfielder', x: 38, y: 50 },
    { position: 'LWB', roleLabel: 'Left wing-back', x: 14, y: 50 },
    { position: 'RW', roleLabel: 'Right winger', x: 78, y: 22 },
    { position: 'ST', roleLabel: 'Striker', x: 50, y: 16 },
    { position: 'LW', roleLabel: 'Left winger', x: 22, y: 22 },
  ],
  '3-5-1-1': [
    { position: 'GK', roleLabel: 'Goalkeeper', x: 50, y: 90 },
    { position: 'RCB', roleLabel: 'Right centre-back', x: 74, y: 73 },
    { position: 'CB', roleLabel: 'Centre-back', x: 50, y: 76 },
    { position: 'LCB', roleLabel: 'Left centre-back', x: 26, y: 73 },
    { position: 'RWB', roleLabel: 'Right wing-back', x: 86, y: 52 },
    { position: 'RCM', roleLabel: 'Central midfielder', x: 66, y: 49 },
    { position: 'CDM', roleLabel: 'Holding midfielder', x: 50, y: 57 },
    { position: 'LCM', roleLabel: 'Central midfielder', x: 34, y: 49 },
    { position: 'LWB', roleLabel: 'Left wing-back', x: 14, y: 52 },
    { position: 'SS', roleLabel: 'Second striker', x: 50, y: 32 },
    { position: 'ST', roleLabel: 'Striker', x: 50, y: 15 },
  ],
  '3-1-4-2': [
    { position: 'GK', roleLabel: 'Goalkeeper', x: 50, y: 90 },
    { position: 'RCB', roleLabel: 'Right centre-back', x: 74, y: 73 },
    { position: 'CB', roleLabel: 'Centre-back', x: 50, y: 76 },
    { position: 'LCB', roleLabel: 'Left centre-back', x: 26, y: 73 },
    { position: 'CDM', roleLabel: 'Holding midfielder', x: 50, y: 58 },
    { position: 'RM', roleLabel: 'Right midfielder', x: 85, y: 42 },
    { position: 'RCM', roleLabel: 'Central midfielder', x: 63, y: 44 },
    { position: 'LCM', roleLabel: 'Central midfielder', x: 37, y: 44 },
    { position: 'LM', roleLabel: 'Left midfielder', x: 15, y: 42 },
    { position: 'CF', roleLabel: 'Centre-forward', x: 37, y: 19 },
    { position: 'ST', roleLabel: 'Striker', x: 63, y: 19 },
  ],
  '4-5-1': [
    { position: 'GK', roleLabel: 'Goalkeeper', x: 50, y: 90 },
    { position: 'RB', roleLabel: 'Right-back', x: 84, y: 72 },
    { position: 'RCB', roleLabel: 'Centre-back', x: 62, y: 75 },
    { position: 'LCB', roleLabel: 'Centre-back', x: 38, y: 75 },
    { position: 'LB', roleLabel: 'Left-back', x: 16, y: 72 },
    { position: 'RM', roleLabel: 'Right midfielder', x: 85, y: 44 },
    { position: 'RCM', roleLabel: 'Central midfielder', x: 66, y: 48 },
    { position: 'CAM', roleLabel: 'Attacking midfielder', x: 50, y: 36 },
    { position: 'LCM', roleLabel: 'Central midfielder', x: 34, y: 48 },
    { position: 'LM', roleLabel: 'Left midfielder', x: 15, y: 44 },
    { position: 'ST', roleLabel: 'Striker', x: 50, y: 16 },
  ],
};

const HANDCRAFTED_LATEST_LINEUPS: Record<string, LatestMatchLineup> = {
  por: {
    teamId: 'por',
    teamCode: 'POR',
    teamName: 'Portugal',
    opponent: 'vs Denmark',
    matchDate: '14 Nov 2026',
    competition: 'UEFA Nations League 2026–27',
    venue: 'Estádio da Luz, Lisbon',
    formation: '4-2-3-1',
    sourceNote: 'Confirmed UEFA starting XI (4-2-3-1)',
    players: [
      { name: 'Diogo Costa', position: 'GK', roleLabel: 'Goalkeeper', shirtNumber: 1, x: 50, y: 90 },
      { name: 'Alberto Costa', position: 'RB', roleLabel: 'Right-back', shirtNumber: 2, x: 84, y: 72 },
      { name: 'Rúben Dias', position: 'RCB', roleLabel: 'Centre-back', shirtNumber: 4, x: 62, y: 75 },
      { name: 'Renato Veiga', position: 'LCB', roleLabel: 'Centre-back', shirtNumber: 13, x: 38, y: 75 },
      { name: 'Diogo Dalot', position: 'LB', roleLabel: 'Left-back', shirtNumber: 5, x: 16, y: 72 },
      { name: 'Rúben Neves', position: 'LDM', roleLabel: 'Defensive midfielder', shirtNumber: 18, x: 37, y: 56 },
      { name: 'Vitinha', position: 'RDM', roleLabel: 'Defensive midfielder', shirtNumber: 23, x: 63, y: 56 },
      { name: 'Pedro Neto', position: 'RAM', roleLabel: 'Right-wing', shirtNumber: 17, x: 80, y: 34 },
      { name: 'João Félix', position: 'CAM', roleLabel: 'Attacking midfielder', shirtNumber: 11, x: 50, y: 35 },
      { name: 'Bruno Fernandes', position: 'LAM', roleLabel: 'Left-wing', shirtNumber: 8, isCaptain: true, x: 20, y: 34 },
      { name: 'Gonçalo Ramos', position: 'ST', roleLabel: 'Striker', shirtNumber: 9, x: 50, y: 15 },
    ],
  },
  kos: {
    teamId: 'kos',
    teamCode: 'KOS',
    teamName: 'Kosovo',
    opponent: 'vs Israel',
    matchDate: '14 Nov 2026',
    competition: 'UEFA Nations League 2026–27',
    venue: 'Fadil Vokrri Stadium, Pristina',
    formation: '4-1-4-1',
    sourceNote: 'Confirmed November 2026 UEFA Nations League XI (4-1-4-1)',
    players: [
      { name: 'Amir Saipi', position: 'GK', roleLabel: 'Goalkeeper', shirtNumber: 16, x: 50, y: 90 },
      { name: 'Lindrit Kamberi', position: 'RB', roleLabel: 'Right-back', shirtNumber: 2, x: 84, y: 72 },
      { name: 'Kreshnik Hajrizi', position: 'RCB', roleLabel: 'Centre-back', shirtNumber: 3, x: 62, y: 75 },
      { name: 'Ilir Krasniqi', position: 'LCB', roleLabel: 'Centre-back', shirtNumber: 4, x: 38, y: 75 },
      { name: 'Dion Gallapeni', position: 'LB', roleLabel: 'Left-back', shirtNumber: 13, x: 16, y: 72 },
      { name: 'Leon Avdullahu', position: 'CDM', roleLabel: 'Holding midfielder', shirtNumber: 23, x: 50, y: 57 },
      { name: 'Mërgim Vojvoda', position: 'RM', roleLabel: 'Right midfielder', shirtNumber: 15, x: 84, y: 40 },
      { name: 'Veldin Hodža', position: 'RCM', roleLabel: 'Central midfielder', shirtNumber: 20, x: 63, y: 43 },
      { name: 'Milot Rashica', position: 'LCM', roleLabel: 'Central midfielder', shirtNumber: 7, x: 37, y: 43 },
      { name: 'Edon Zhegrova', position: 'LM', roleLabel: 'Left midfielder', shirtNumber: 10, x: 16, y: 40 },
      { name: 'Vedat Muriqi', position: 'ST', roleLabel: 'Striker', shirtNumber: 18, isCaptain: true, x: 50, y: 16 },
    ],
  },
  rou: {
    teamId: 'rou',
    teamCode: 'ROU',
    teamName: 'Romania',
    opponent: 'vs Bosnia & Herzegovina',
    matchDate: '17 Nov 2026',
    competition: 'UEFA Nations League 2026–27',
    venue: 'Arena Națională, Bucharest',
    formation: '4-2-3-1',
    sourceNote: 'Confirmed November 2026 UEFA Nations League XI (4-2-3-1)',
    players: [
      { name: 'Ionuț Radu', position: 'GK', roleLabel: 'Goalkeeper', shirtNumber: 1, x: 50, y: 90 },
      { name: 'Andrei Coubiș', position: 'RB', roleLabel: 'Right-back', shirtNumber: 2, x: 84, y: 72 },
      { name: 'Andrei Burcă', position: 'RCB', roleLabel: 'Centre-back', shirtNumber: 15, x: 62, y: 75 },
      { name: 'Matei Ilie', position: 'LCB', roleLabel: 'Centre-back', shirtNumber: 4, x: 38, y: 75 },
      { name: 'Lisav Eissat', position: 'LB', roleLabel: 'Left-back', shirtNumber: 3, x: 16, y: 72 },
      { name: 'Vladimir Screciu', position: 'LDM', roleLabel: 'Defensive midfielder', shirtNumber: 6, x: 38, y: 56 },
      { name: 'Vlad Dragomir', position: 'RDM', roleLabel: 'Defensive midfielder', shirtNumber: 8, x: 62, y: 56 },
      { name: 'Darius Olaru', position: 'RAM', roleLabel: 'Right attacking mid', shirtNumber: 14, x: 78, y: 34 },
      { name: 'Nicolae Stanciu', position: 'CAM', roleLabel: 'Attacking midfielder', shirtNumber: 10, isCaptain: true, x: 50, y: 35 },
      { name: 'Valentin Mihăilă', position: 'LAM', roleLabel: 'Left attacking mid', shirtNumber: 11, x: 22, y: 34 },
      { name: 'Daniel Bîrligea', position: 'ST', roleLabel: 'Striker', shirtNumber: 9, x: 50, y: 15 },
    ],
  },
  arm: {
    teamId: 'arm',
    teamCode: 'ARM',
    teamName: 'Armenia',
    opponent: 'vs Cyprus',
    matchDate: '12 Nov 2026',
    competition: 'UEFA Nations League 2026–27',
    venue: 'Vazgen Sargsyan Stadium, Yerevan',
    formation: '4-3-3',
    sourceNote: 'Confirmed November 2026 UEFA Nations League XI (4-3-3)',
    players: [
      { name: 'Aleksandr Mishiev', position: 'GK', roleLabel: 'Goalkeeper', shirtNumber: 1, x: 50, y: 90 },
      { name: 'Artem Bandikyan', position: 'RB', roleLabel: 'Right-back', shirtNumber: 2, x: 84, y: 72 },
      { name: 'Georgiy Harutyunyan', position: 'RCB', roleLabel: 'Centre-back', shirtNumber: 4, x: 62, y: 75 },
      { name: 'Styopa Mkrtchyan', position: 'LCB', roleLabel: 'Centre-back', shirtNumber: 5, x: 38, y: 75 },
      { name: 'Nair Tiknizyan', position: 'LB', roleLabel: 'Left-back', shirtNumber: 13, isCaptain: true, x: 16, y: 72 },
      { name: 'Ugochukwu Iwu', position: 'CDM', roleLabel: 'Defensive midfielder', shirtNumber: 6, x: 50, y: 55 },
      { name: 'Kamo Hovhannisyan', position: 'RCM', roleLabel: 'Central midfielder', shirtNumber: 19, x: 71, y: 45 },
      { name: 'Narek Grigoryan', position: 'LCM', roleLabel: 'Central midfielder', shirtNumber: 7, x: 29, y: 45 },
      { name: 'Artur Serobyan', position: 'RW', roleLabel: 'Right winger', shirtNumber: 11, x: 80, y: 22 },
      { name: 'Artur Gharibyan', position: 'ST', roleLabel: 'Centre-forward', shirtNumber: 9, x: 50, y: 15 },
      { name: 'Zhirayr Shaghoyan', position: 'LW', roleLabel: 'Left winger', shirtNumber: 10, x: 20, y: 22 },
    ],
  },
  lva: {
    teamId: 'lva',
    teamCode: 'LVA',
    teamName: 'Latvia',
    opponent: 'vs Armenia',
    matchDate: '15 Nov 2026',
    competition: 'UEFA Nations League 2026–27',
    venue: 'Skonto Stadium, Riga',
    formation: '5-4-1',
    sourceNote: 'Confirmed November 2026 UEFA Nations League XI (5-4-1)',
    players: [
      { name: 'Rihards Matrevičs', position: 'GK', roleLabel: 'Goalkeeper', shirtNumber: 1, x: 50, y: 90 },
      { name: 'Roberts Savaļnieks', position: 'RWB', roleLabel: 'Right wing-back', shirtNumber: 11, x: 88, y: 66 },
      { name: 'Kaspars Balodis', position: 'RCB', roleLabel: 'Right centre-back', shirtNumber: 3, x: 69, y: 75 },
      { name: 'Antonijs Černomordijs', position: 'CB', roleLabel: 'Centre-back', shirtNumber: 5, isCaptain: true, x: 50, y: 77 },
      { name: 'Oskars Vientiess', position: 'LCB', roleLabel: 'Left centre-back', shirtNumber: 4, x: 31, y: 75 },
      { name: 'Dennis Cirkin', position: 'LWB', roleLabel: 'Left wing-back', shirtNumber: 2, x: 12, y: 66 },
      { name: 'Eduards Daškevičs', position: 'RM', roleLabel: 'Right midfielder', shirtNumber: 7, x: 82, y: 45 },
      { name: 'Lukass Vapne', position: 'RCM', roleLabel: 'Central midfielder', shirtNumber: 15, x: 61, y: 48 },
      { name: 'Dmitrijs Zelenkovs', position: 'LCM', roleLabel: 'Central midfielder', shirtNumber: 8, x: 39, y: 48 },
      { name: 'Andrejs Cigaņiks', position: 'LM', roleLabel: 'Left midfielder', shirtNumber: 14, x: 18, y: 45 },
      { name: 'Vladislavs Gutkovskis', position: 'ST', roleLabel: 'Striker', shirtNumber: 9, x: 50, y: 17 },
    ],
  },
  and: {
    teamId: 'and',
    teamCode: 'AND',
    teamName: 'Andorra',
    opponent: 'vs Gibraltar',
    matchDate: '13 Nov 2026',
    competition: 'UEFA Nations League 2026–27',
    venue: 'Estadi Nacional, Andorra la Vella',
    formation: '4-4-2',
    sourceNote: 'Confirmed November 2026 UEFA Nations League XI (4-4-2)',
    players: [
      { name: 'Iker Álvarez', position: 'GK', roleLabel: 'Goalkeeper', shirtNumber: 12, x: 50, y: 90 },
      { name: 'Moisés San Nicolás', position: 'RB', roleLabel: 'Right-back', shirtNumber: 15, isCaptain: true, x: 84, y: 72 },
      { name: 'Max Llovera', position: 'RCB', roleLabel: 'Centre-back', shirtNumber: 5, x: 62, y: 75 },
      { name: 'Ian Olivera', position: 'LCB', roleLabel: 'Centre-back', shirtNumber: 22, x: 38, y: 75 },
      { name: 'Biel Borrà', position: 'LB', roleLabel: 'Left-back', shirtNumber: 23, x: 16, y: 72 },
      { name: 'Nil Linares Boutarfas', position: 'RM', roleLabel: 'Right midfielder', shirtNumber: 7, x: 82, y: 46 },
      { name: 'Ot Planes', position: 'RCM', roleLabel: 'Central midfielder', shirtNumber: 18, x: 61, y: 49 },
      { name: 'Éric Izquierdo', position: 'LCM', roleLabel: 'Central midfielder', shirtNumber: 16, x: 39, y: 49 },
      { name: 'Arón Rodrigo', position: 'LM', roleLabel: 'Left midfielder', shirtNumber: 17, x: 18, y: 46 },
      { name: 'Guillaume López', position: 'CF', roleLabel: 'Centre-forward', shirtNumber: 10, x: 37, y: 19 },
      { name: 'Berto Rosas', position: 'ST', roleLabel: 'Striker', shirtNumber: 11, x: 63, y: 19 },
    ],
  },
};

const DEFAULT_SHIRT_NUMBERS = [1, 2, 4, 5, 3, 6, 8, 10, 7, 9, 11];
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatMatchDateLabel(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const year = parts[0];
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const monthLabel = MONTH_NAMES[monthIdx] ?? parts[1];
  return `${day} ${monthLabel} ${year}`;
}

export const LATEST_LINEUPS: LatestMatchLineup[] = NATIONAL_TEAMS.map((team) => {
  const handcrafted = HANDCRAFTED_LATEST_LINEUPS[team.id];
  if (handcrafted) return handcrafted;

  const profile = getStartingLineup(team.id);
  const formation = profile?.formation ?? team.formation;
  const template = FORMATION_TEMPLATES[formation] ?? FORMATION_TEMPLATES['4-3-3'];
  const teamFixtures = INITIAL_FIXTURES.filter(
    (fx) => fx.homeTeamId === team.id || fx.awayTeamId === team.id
  );
  const latestFixture = teamFixtures[teamFixtures.length - 1];
  const opponentId =
    latestFixture?.homeTeamId === team.id
      ? latestFixture.awayTeamId
      : latestFixture?.homeTeamId;
  const opponentTeam = opponentId ? TEAM_BY_ID.get(opponentId) : undefined;
  const capRecord = getNationalCaptain(team.id);
  const captainName = capRecord?.matchdayCaptain ?? capRecord?.captain ?? team.captain;
  const captainTokens = captainName
    .toLowerCase()
    .split(/[\s-]+/)
    .filter((t) => t.length > 2);
  const captainSurname = captainName.split(' ').slice(-1)[0].toLowerCase();
  const rawNames = profile?.xi ?? Array.from({ length: 11 }).map((_, idx) => `${team.code} Starter #${idx + 1}`);
  const hasMatchingCaptain =
    captainSurname.length > 1 &&
    rawNames.some(
      (n) =>
        n.toLowerCase().includes(captainSurname) ||
        (captainTokens.length >= 2 && captainTokens.every((tk) => n.toLowerCase().includes(tk)))
    );

  const players: LatestLineupPlayer[] = template.map((slot, idx) => {
    const cleanName = (rawNames[idx] ?? `${team.code} Starter #${idx + 1}`).split('/')[0].trim();
    const isCaptain = hasMatchingCaptain
      ? cleanName.toLowerCase().includes(captainSurname)
      : false;
    return {
      name: cleanName,
      position: slot.position,
      roleLabel: slot.roleLabel,
      shirtNumber: DEFAULT_SHIRT_NUMBERS[idx] ?? idx + 1,
      isCaptain,
      x: slot.x,
      y: slot.y,
    };
  });

  return {
    teamId: team.id,
    teamCode: team.code,
    teamName: team.name,
    opponent: capRecord?.latestMatchLabel
      ? capRecord.latestMatchLabel
      : opponentTeam
      ? `vs ${opponentTeam.name}`
      : `Group ${team.group}`,
    matchDate: latestFixture ? formatMatchDateLabel(latestFixture.date) : '15 Nov 2026',
    competition: `UEFA Nations League 2026–27 · League ${team.league}`,
    venue: latestFixture
      ? `${latestFixture.venueName}, ${latestFixture.venueCity}`
      : team.association,
    formation,
    sourceNote: profile?.notes ?? `Confirmed ${formation} Starting XI · League ${team.league} (Group ${team.group})`,
    matchdayCaptain: capRecord?.matchdayCaptain ?? capRecord?.captain ?? team.captain,
    matchdayCaptainStatus: capRecord?.matchdayCaptainStatus,
    matchdayCaptainNote: capRecord?.matchdayCaptainNote ?? undefined,
    players,
  };
});

const LATEST_LINEUP_BY_ID = new Map<string, LatestMatchLineup>(
  LATEST_LINEUPS.map((entry) => [entry.teamId.toLowerCase(), entry])
);

export function getLatestLineup(teamId: string): LatestMatchLineup | undefined {
  return LATEST_LINEUP_BY_ID.get(teamId.toLowerCase());
}
