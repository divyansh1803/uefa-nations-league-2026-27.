import { FixtureMatch, GroupId, LeagueId } from '../types/competition';
import { getStartingLineup } from './startingLineups';
import { TEAM_BY_ID } from './nationalTeams';

export interface TopScorerRow {
  rank: number;
  player: string;
  shortName: string;
  teamId: string;
  teamCode: string;
  teamName: string;
  position: 'Forward' | 'Midfielder' | 'Defender';
  goals: number;
}

export const OFFICIAL_2026_TOP_SCORERS: TopScorerRow[] = [
  { rank: 1, player: 'Harry Kane', shortName: 'Kane', teamId: 'eng', teamCode: 'ENG', teamName: 'England', position: 'Forward', goals: 8 },
  { rank: 2, player: 'Viktor Gyökeres', shortName: 'Gyökeres', teamId: 'swe', teamCode: 'SWE', teamName: 'Sweden', position: 'Forward', goals: 6 },
  { rank: 2, player: 'Troy Parrott', shortName: 'Parrott', teamId: 'irl', teamCode: 'IRL', teamName: 'Republic of Ireland', position: 'Forward', goals: 6 },
  { rank: 2, player: 'Andri Gudjohnsen', shortName: 'A. Gudjohnsen', teamId: 'isl', teamCode: 'ISL', teamName: 'Iceland', position: 'Forward', goals: 6 },
  { rank: 2, player: 'Rasmus Højlund', shortName: 'Højlund', teamId: 'den', teamCode: 'DEN', teamName: 'Denmark', position: 'Forward', goals: 6 },
  { rank: 2, player: 'Erling Haaland', shortName: 'Haaland', teamId: 'nor', teamCode: 'NOR', teamName: 'Norway', position: 'Forward', goals: 6 },
  { rank: 7, player: 'Leo Walta', shortName: 'Walta', teamId: 'fin', teamCode: 'FIN', teamName: 'Finland', position: 'Midfielder', goals: 5 },
  { rank: 7, player: 'Joel Pohjanpalo', shortName: 'Pohjanpalo', teamId: 'fin', teamCode: 'FIN', teamName: 'Finland', position: 'Forward', goals: 5 },
  { rank: 7, player: 'Pio Esposito', shortName: 'P. Esposito', teamId: 'ita', teamCode: 'ITA', teamName: 'Italy', position: 'Forward', goals: 5 },
];

export interface TopAssistRow {
  rank: number;
  player: string;
  shortName?: string;
  teamId: string;
  teamCode: string;
  teamName: string;
  position?: 'Forward' | 'Midfielder' | 'Defender';
  assists: number;
}

export const OFFICIAL_2026_TOP_ASSISTS: TopAssistRow[] = [
  { rank: 1, player: 'Jude Bellingham', shortName: 'Ju. Bellingham', teamId: 'eng', teamCode: 'ENG', teamName: 'England', position: 'Midfielder', assists: 6 },
  { rank: 2, player: 'Martin Ødegaard', shortName: 'Ødegaard', teamId: 'nor', teamCode: 'NOR', teamName: 'Norway', position: 'Midfielder', assists: 5 },
  { rank: 3, player: 'Orri Óskarsson', shortName: 'Óskarsson', teamId: 'isl', teamCode: 'ISL', teamName: 'Iceland', position: 'Forward', assists: 4 },
  { rank: 3, player: 'Rei Manaj', shortName: 'Manaj', teamId: 'alb', teamCode: 'ALB', teamName: 'Albania', position: 'Forward', assists: 4 },
  { rank: 5, player: 'Kerim Alajbegović', shortName: 'Alajbegović', teamId: 'bih', teamCode: 'BIH', teamName: 'Bosnia and Herzegovina', position: 'Midfielder', assists: 3 },
  { rank: 5, player: 'Mikkel Damsgaard', shortName: 'Damsgaard', teamId: 'den', teamCode: 'DEN', teamName: 'Denmark', position: 'Forward', assists: 3 },
  { rank: 5, player: 'Hákon Arnar Haraldsson', shortName: 'Haraldsson', teamId: 'isl', teamCode: 'ISL', teamName: 'Iceland', position: 'Midfielder', assists: 3 },
  { rank: 5, player: 'Kirill Pechenin', shortName: 'Pechenin', teamId: 'blr', teamCode: 'BLR', teamName: 'Belarus', position: 'Defender', assists: 3 },
  { rank: 5, player: 'Dani Olmo', shortName: 'Olmo', teamId: 'esp', teamCode: 'ESP', teamName: 'Spain', position: 'Midfielder', assists: 3 },
  { rank: 5, player: 'Dan Ndoye', shortName: 'Ndoye', teamId: 'sui', teamCode: 'SUI', teamName: 'Switzerland', position: 'Forward', assists: 3 },
];

export const NOTABLE_TWO_ASSIST_PROVIDERS: TopAssistRow[] = [
  { rank: 11, player: 'Charles De Ketelaere', teamId: 'bel', teamCode: 'BEL', teamName: 'Belgium', position: 'Forward', assists: 2 },
  { rank: 11, player: 'Nikola Krstović', teamId: 'mne', teamCode: 'MNE', teamName: 'Montenegro', position: 'Forward', assists: 2 },
  { rank: 11, player: 'Rayan Cherki', teamId: 'fra', teamCode: 'FRA', teamName: 'France', position: 'Midfielder', assists: 2 },
  { rank: 11, player: 'Michael Olise', teamId: 'fra', teamCode: 'FRA', teamName: 'France', position: 'Forward', assists: 2 },
  { rank: 11, player: 'Lamine Yamal', teamId: 'esp', teamCode: 'ESP', teamName: 'Spain', position: 'Forward', assists: 2 },
  { rank: 11, player: 'Leo Walta', teamId: 'fin', teamCode: 'FIN', teamName: 'Finland', position: 'Midfielder', assists: 2 },
  { rank: 11, player: 'Kevin De Bruyne', teamId: 'bel', teamCode: 'BEL', teamName: 'Belgium', position: 'Midfielder', assists: 2 },
  { rank: 11, player: 'Bruno Fernandes', teamId: 'por', teamCode: 'POR', teamName: 'Portugal', position: 'Midfielder', assists: 2 },
];

export interface LeagueATeamGoalsRow {
  teamId: string;
  code: string;
  team: string;
  gf: number;
  ga: number;
  gd: number;
}

export const OFFICIAL_LEAGUE_A_TEAM_GOALS: LeagueATeamGoalsRow[] = [
  { teamId: 'eng', code: 'ENG', team: 'England', gf: 19, ga: 6, gd: 13 },
  { teamId: 'esp', code: 'ESP', team: 'Spain', gf: 16, ga: 8, gd: 8 },
  { teamId: 'ned', code: 'NED', team: 'Netherlands', gf: 14, ga: 10, gd: 4 },
  { teamId: 'por', code: 'POR', team: 'Portugal', gf: 13, ga: 10, gd: 3 },
  { teamId: 'den', code: 'DEN', team: 'Denmark', gf: 13, ga: 11, gd: 2 },
  { teamId: 'bel', code: 'BEL', team: 'Belgium', gf: 12, ga: 7, gd: 5 },
  { teamId: 'nor', code: 'NOR', team: 'Norway', gf: 12, ga: 11, gd: 1 },
  { teamId: 'ita', code: 'ITA', team: 'Italy', gf: 12, ga: 10, gd: 2 },
  { teamId: 'ger', code: 'GER', team: 'Germany', gf: 11, ga: 3, gd: 8 },
  { teamId: 'fra', code: 'FRA', team: 'France', gf: 10, ga: 6, gd: 4 },
];

export interface ConfirmedRedCardIncident {
  id: string;
  date: string;
  match: string;
  player: string;
  teamId: string;
  teamCode: string;
  teamName: string;
  minute: string;
  type: 'Direct (VAR)' | 'Direct (VAR upgrade)' | 'Direct (DOGSO)' | 'Second yellow' | 'Confirmed';
  notes: string;
  isDogso: boolean;
  league: LeagueId;
}

export const CONFIRMED_RED_CARD_INCIDENTS: ConfirmedRedCardIncident[] = [
  {
    id: 'rc-cakir',
    date: '25 Sep 2026',
    match: 'Türkiye 0–1 France',
    player: 'Uğurcan Çakır',
    teamId: 'tur',
    teamCode: 'TUR',
    teamName: 'Türkiye',
    minute: "86–87'",
    type: 'Direct (VAR)',
    notes: 'Handled outside box (DOGSO)',
    isDogso: true,
    league: 'A',
  },
  {
    id: 'rc-sulc',
    date: '29 Sep 2026',
    match: 'Czechia 0–2 England',
    player: 'Pavel Šulc',
    teamId: 'cze',
    teamCode: 'CZE',
    teamName: 'Czechia',
    minute: "25'",
    type: 'Direct (VAR upgrade)',
    notes: 'High/late challenge on Anderson',
    isDogso: false,
    league: 'A',
  },
  {
    id: 'rc-hendry',
    date: '29 Sep 2026',
    match: 'Scotland 0–3 Switzerland',
    player: 'Jack Hendry',
    teamId: 'sco',
    teamCode: 'SCO',
    teamName: 'Scotland',
    minute: 'Early',
    type: 'Direct (VAR)',
    notes: 'Early red reduced Scotland to 10 men',
    isDogso: false,
    league: 'B',
  },
  {
    id: 'rc-dragusin',
    date: '2 Oct 2026',
    match: 'Poland 6–0 Romania',
    player: 'Radu Drăgușin',
    teamId: 'rou',
    teamCode: 'ROU',
    teamName: 'Romania',
    minute: "22'",
    type: 'Direct (DOGSO)',
    notes: 'Fouled Lewandowski in box (penalty awarded)',
    isDogso: true,
    league: 'B',
  },
  {
    id: 'rc-upamecano',
    date: '2 Oct 2026',
    match: 'France 1–1 Italy',
    player: 'Dayot Upamecano',
    teamId: 'fra',
    teamCode: 'FRA',
    teamName: 'France',
    minute: "~85'",
    type: 'Second yellow',
    notes: 'Late tactical caution (second booking)',
    isDogso: false,
    league: 'A',
  },
  {
    id: 'rc-krejci-1',
    date: '3 Oct 2026',
    match: 'Spain 3–1 Czechia',
    player: 'Ladislav Krejčí',
    teamId: 'cze',
    teamCode: 'CZE',
    teamName: 'Czechia',
    minute: "85'",
    type: 'Second yellow',
    notes: 'Oviedo · Second yellow in 85\' after earlier booking for dissent (Red #1 vs Spain)',
    isDogso: false,
    league: 'A',
  },
  {
    id: 'rc-krejci-2',
    date: '12 Nov 2026',
    match: 'Czechia 0–2 Spain',
    player: 'Ladislav Krejčí',
    teamId: 'cze',
    teamCode: 'CZE',
    teamName: 'Czechia',
    minute: "69–72'",
    type: 'Direct (VAR upgrade)',
    notes: 'Prague / Letná · Yellow for pulling down Roberto Fernández as last defender upgraded to straight red via VAR (~40 days apart)',
    isDogso: true,
    league: 'A',
  },
  {
    id: 'rc-dragojevic',
    date: '13 Nov 2026',
    match: 'Serbia 1–3 Germany',
    player: 'Vanja Dragojević',
    teamId: 'srb',
    teamCode: 'SRB',
    teamName: 'Serbia',
    minute: 'Late',
    type: 'Confirmed',
    notes: 'Sent off alongside Živković in MD5 defeat',
    isDogso: false,
    league: 'A',
  },
  {
    id: 'rc-zivkovic',
    date: '13 Nov 2026',
    match: 'Serbia 1–3 Germany',
    player: 'Andrija Živković',
    teamId: 'srb',
    teamCode: 'SRB',
    teamName: 'Serbia',
    minute: 'Late',
    type: 'Confirmed',
    notes: 'Second Serbian dismissal in match',
    isDogso: false,
    league: 'A',
  },
  {
    id: 'rc-anderson',
    date: '15 Nov 2026',
    match: 'Spain 2–3 England',
    player: 'Elliot Anderson',
    teamId: 'eng',
    teamCode: 'ENG',
    teamName: 'England',
    minute: "63'",
    type: 'Direct (DOGSO)',
    notes: 'Last-man foul on Yamal + pen · Misses QF Leg 1 (vs NOR)',
    isDogso: true,
    league: 'A',
  },
  {
    id: 'rc-neto',
    date: '17 Nov 2026',
    match: 'Wales 2–3 Portugal',
    player: 'Pedro Neto',
    teamId: 'por',
    teamCode: 'POR',
    teamName: 'Portugal',
    minute: "~74'",
    type: 'Second yellow',
    notes: 'Two yellows within ~2 minutes',
    isDogso: false,
    league: 'A',
  },
];

export interface AdditionalRedCardEntry {
  player: string;
  teamId: string;
  teamCode: string;
  teamName: string;
  note: string;
}

export const OTHER_CONFIRMED_RED_PLAYERS: AdditionalRedCardEntry[] = [
  { player: 'Scott McKenna', teamId: 'sco', teamCode: 'SCO', teamName: 'Scotland', note: 'League B dismissal (Scotland)' },
  { player: 'Luka Lochoshvili', teamId: 'geo', teamCode: 'GEO', teamName: 'Georgia', note: "90' second yellow vs Ukraine (17 Nov)" },
  { player: 'Karel Mustmaa', teamId: 'est', teamCode: 'EST', teamName: 'Estonia', note: "86' / 90+1' second yellow" },
  { player: 'Torbjørn Heggem', teamId: 'nor', teamCode: 'NOR', teamName: 'Norway', note: 'Direct red (DOGSO)' },
  { player: 'Aliaksandr Svirepa', teamId: 'blr', teamCode: 'BLR', teamName: 'Belarus', note: 'League C dismissal' },
  { player: 'Miro Tenho', teamId: 'fin', teamCode: 'FIN', teamName: 'Finland', note: 'League C dismissal' },
  { player: 'Saied Abu Farchi', teamId: 'isr', teamCode: 'ISR', teamName: 'Israel', note: 'Second yellow (celebration)' },
  { player: 'Nikita Stoinov', teamId: 'isr', teamCode: 'ISR', teamName: 'Israel', note: 'League B dismissal' },
  { player: 'Maksim Samorodov', teamId: 'kaz', teamCode: 'KAZ', teamName: 'Kazakhstan', note: '7 fouls committed' },
  { player: 'Christian Rivera', teamId: 'and', teamCode: 'AND', teamName: 'Andorra', note: 'League D dismissal' },
  { player: 'Matteo Vitaioli', teamId: 'smr', teamCode: 'SMR', teamName: 'San Marino', note: 'League C dismissal' },
  { player: 'Jón Dagur Þorsteinsson', teamId: 'isl', teamCode: 'ISL', teamName: 'Iceland', note: 'League C dismissal' },
];

export interface RedCardFoulLeader {
  player: string;
  teamId: string;
  teamCode: string;
  teamName: string;
  position: 'Goalkeeper' | 'Defender' | 'Midfielder' | 'Forward';
  foulsCommitted: number;
  yellows: number;
  red: number;
  redNote: string;
}

export const RED_CARD_FOUL_LEADERS: RedCardFoulLeader[] = [
  { player: 'Elliot Anderson', teamId: 'eng', teamCode: 'ENG', teamName: 'England', position: 'Midfielder', foulsCommitted: 12, yellows: 0, red: 1, redNote: 'Direct (DOGSO) vs ESP · Suspended QF L1' },
  { player: 'Pedro Neto', teamId: 'por', teamCode: 'POR', teamName: 'Portugal', position: 'Forward', foulsCommitted: 11, yellows: 2, red: 1, redNote: 'Second yellow vs WAL' },
  { player: 'Luka Lochoshvili', teamId: 'geo', teamCode: 'GEO', teamName: 'Georgia', position: 'Defender', foulsCommitted: 10, yellows: 2, red: 1, redNote: "90' second yellow vs UKR" },
  { player: 'Karel Mustmaa', teamId: 'est', teamCode: 'EST', teamName: 'Estonia', position: 'Forward', foulsCommitted: 7, yellows: 2, red: 1, redNote: "86'/90+1' second yellow" },
  { player: 'Maksim Samorodov', teamId: 'kaz', teamCode: 'KAZ', teamName: 'Kazakhstan', position: 'Midfielder', foulsCommitted: 7, yellows: 3, red: 1, redNote: 'League C dismissal' },
  { player: 'Ladislav Krejčí', teamId: 'cze', teamCode: 'CZE', teamName: 'Czechia', position: 'Defender', foulsCommitted: 6, yellows: 3, red: 2, redNote: '2 reds vs Spain (~40 days apart): 3 Oct Oviedo 85\' (2nd YC) & 12 Nov Prague/Letná 69–72\' (VAR upgrade)' },
  { player: 'Torbjørn Heggem', teamId: 'nor', teamCode: 'NOR', teamName: 'Norway', position: 'Defender', foulsCommitted: 6, yellows: 0, red: 1, redNote: 'Direct red (DOGSO)' },
  { player: 'Jack Hendry', teamId: 'sco', teamCode: 'SCO', teamName: 'Scotland', position: 'Defender', foulsCommitted: 6, yellows: 0, red: 1, redNote: 'Early Direct/VAR red vs SUI' },
  { player: 'Armandas Kučys', teamId: 'ltu', teamCode: 'LTU', teamName: 'Lithuania', position: 'Forward', foulsCommitted: 5, yellows: 0, red: 1, redNote: 'Direct dismissal' },
  { player: 'Sergiy Malyy', teamId: 'kaz', teamCode: 'KAZ', teamName: 'Kazakhstan', position: 'Defender', foulsCommitted: 5, yellows: 0, red: 1, redNote: 'League C dismissal' },
  { player: 'Martin Agnarsson', teamId: 'fro', teamCode: 'FRO', teamName: 'Faroe Islands', position: 'Defender', foulsCommitted: 5, yellows: 2, red: 1, redNote: 'Second yellow dismissal' },
  { player: 'Alessandro Golinucci', teamId: 'smr', teamCode: 'SMR', teamName: 'San Marino', position: 'Midfielder', foulsCommitted: 5, yellows: 1, red: 1, redNote: 'League D/C dismissal' },
  { player: 'Stefan Lončar', teamId: 'mne', teamCode: 'MNE', teamName: 'Montenegro', position: 'Midfielder', foulsCommitted: 5, yellows: 0, red: 1, redNote: 'Direct dismissal' },
  { player: 'Dayot Upamecano', teamId: 'fra', teamCode: 'FRA', teamName: 'France', position: 'Defender', foulsCommitted: 5, yellows: 3, red: 1, redNote: 'Second yellow vs ITA' },
  { player: 'Ivan Perišić', teamId: 'cro', teamCode: 'CRO', teamName: 'Croatia', position: 'Midfielder', foulsCommitted: 5, yellows: 2, red: 1, redNote: 'Second yellow dismissal' },
  { player: 'David Møller Wolfe', teamId: 'nor', teamCode: 'NOR', teamName: 'Norway', position: 'Defender', foulsCommitted: 4, yellows: 2, red: 1, redNote: 'Second yellow dismissal' },
  { player: 'Veldin Hodža', teamId: 'kos', teamCode: 'KOS', teamName: 'Kosovo', position: 'Midfielder', foulsCommitted: 4, yellows: 2, red: 1, redNote: 'Second yellow dismissal' },
  { player: 'Radu Drăgușin', teamId: 'rou', teamCode: 'ROU', teamName: 'Romania', position: 'Defender', foulsCommitted: 4, yellows: 1, red: 1, redNote: '22\' Direct (DOGSO) vs POL' },
  { player: 'Aliaksandr Svirepa', teamId: 'blr', teamCode: 'BLR', teamName: 'Belarus', position: 'Defender', foulsCommitted: 4, yellows: 2, red: 1, redNote: 'Second yellow dismissal' },
  { player: 'Scott McKenna', teamId: 'sco', teamCode: 'SCO', teamName: 'Scotland', position: 'Defender', foulsCommitted: 4, yellows: 1, red: 1, redNote: 'League B dismissal (Scotland)' },
  { player: 'Kreshnik Hajrizi', teamId: 'kos', teamCode: 'KOS', teamName: 'Kosovo', position: 'Defender', foulsCommitted: 3, yellows: 0, red: 1, redNote: 'Direct dismissal' },
  { player: 'Miro Tenho', teamId: 'fin', teamCode: 'FIN', teamName: 'Finland', position: 'Defender', foulsCommitted: 3, yellows: 0, red: 1, redNote: 'League C dismissal' },
  { player: 'Pavel Šulc', teamId: 'cze', teamCode: 'CZE', teamName: 'Czechia', position: 'Midfielder', foulsCommitted: 2, yellows: 0, red: 1, redNote: '25\' Direct (VAR) vs ENG' },
  { player: 'Stefan Savić', teamId: 'mne', teamCode: 'MNE', teamName: 'Montenegro', position: 'Defender', foulsCommitted: 2, yellows: 2, red: 1, redNote: 'Second yellow dismissal' },
  { player: 'Kostas Pileas', teamId: 'cyp', teamCode: 'CYP', teamName: 'Cyprus', position: 'Defender', foulsCommitted: 2, yellows: 0, red: 1, redNote: 'Direct dismissal' },
  { player: 'Oleksandr Nazarenko', teamId: 'ukr', teamCode: 'UKR', teamName: 'Ukraine', position: 'Midfielder', foulsCommitted: 2, yellows: 2, red: 1, redNote: 'Second yellow dismissal' },
  { player: 'Francisco Conceição', teamId: 'por', teamCode: 'POR', teamName: 'Portugal', position: 'Forward', foulsCommitted: 1, yellows: 2, red: 1, redNote: 'Second yellow dismissal' },
  { player: 'Vanja Dragojević', teamId: 'srb', teamCode: 'SRB', teamName: 'Serbia', position: 'Midfielder', foulsCommitted: 1, yellows: 0, red: 1, redNote: 'Dismissal vs GER' },
  { player: 'Uğurcan Çakır', teamId: 'tur', teamCode: 'TUR', teamName: 'Türkiye', position: 'Goalkeeper', foulsCommitted: 1, yellows: 0, red: 1, redNote: '86–87\' Direct (VAR) DOGSO vs FRA' },
  { player: 'Etrit Berisha', teamId: 'alb', teamCode: 'ALB', teamName: 'Albania', position: 'Goalkeeper', foulsCommitted: 1, yellows: 0, red: 1, redNote: 'Goalkeeper dismissal' },
  { player: 'Andrija Živković', teamId: 'srb', teamCode: 'SRB', teamName: 'Serbia', position: 'Forward', foulsCommitted: 0, yellows: 1, red: 1, redNote: 'Dismissal vs GER' },
  { player: 'Saied / Sayed Abu Farchi', teamId: 'isr', teamCode: 'ISR', teamName: 'Israel', position: 'Forward', foulsCommitted: 0, yellows: 2, red: 1, redNote: 'Second yellow (celebration)' },
];

export interface SubstitutionGraphicSample {
  teamId: string;
  teamCode: string;
  teamName: string;
  minute: string;
  playerOffNumber: number;
  playerOffName: string;
  playerOnNumber: number;
  playerOnName: string;
}

const KNOWN_SUB_PAIRS: Record<string, SubstitutionGraphicSample> = {
  ita: {
    teamId: 'ita',
    teamCode: 'ITA',
    teamName: 'Italy',
    minute: "67'",
    playerOffNumber: 11,
    playerOffName: 'DIMARCO',
    playerOnNumber: 19,
    playerOnName: 'CAMBIAGHI',
  },
  esp: {
    teamId: 'esp',
    teamCode: 'ESP',
    teamName: 'Spain',
    minute: "72'",
    playerOffNumber: 15,
    playerOffName: 'ÁLEX BAENA',
    playerOnNumber: 10,
    playerOnName: 'DANI OLMO',
  },
  eng: {
    teamId: 'eng',
    teamCode: 'ENG',
    teamName: 'England',
    minute: "70'",
    playerOffNumber: 17,
    playerOffName: 'GORDON',
    playerOnNumber: 7,
    playerOnName: 'SAKA',
  },
  fra: {
    teamId: 'fra',
    teamCode: 'FRA',
    teamName: 'France',
    minute: "65'",
    playerOffNumber: 18,
    playerOffName: 'CHERKI',
    playerOnNumber: 11,
    playerOnName: 'OLISE',
  },
  ger: {
    teamId: 'ger',
    teamCode: 'GER',
    teamName: 'Germany',
    minute: "68'",
    playerOffNumber: 19,
    playerOffName: 'GRUDA',
    playerOnNumber: 10,
    playerOnName: 'MUSIALA',
  },
};

export function getSubstitutionForTeam(teamId: string, minute = "68'"): SubstitutionGraphicSample {
  const known = KNOWN_SUB_PAIRS[teamId];
  if (known) return known;
  const team = TEAM_BY_ID.get(teamId);
  const xi = getStartingLineup(teamId)?.xi ?? [];
  const offRaw = xi[7] ?? `${team?.code ?? 'NT'} Midfielder`;
  const onRaw = xi[9] ?? `${team?.code ?? 'NT'} Forward`;
  const cleanUpper = (raw: string) => raw.split('/')[0].trim().split(' ').slice(-1)[0].toUpperCase();
  return {
    teamId,
    teamCode: team?.code ?? teamId.toUpperCase(),
    teamName: team?.name ?? teamId.toUpperCase(),
    minute,
    playerOffNumber: 8,
    playerOffName: cleanUpper(offRaw),
    playerOnNumber: 19,
    playerOnName: cleanUpper(onRaw),
  };
}

export interface RefereeAppointmentDossier {
  name: string;
  association: string;
  associationCode: string;
  assistantOne: string;
  assistantTwo: string;
  fourthOfficial: string;
  varOfficial: string;
  avarOfficial: string;
  tierLabel: string;
  avgCardsPerMatch: string;
  penaltiesAwardedRate: string;
  varInterventionNote: string;
}

export interface UefaRefereeEntry {
  name: string;
  country: string;
  code: string;
  label: string;
}

const ASSOCIATION_CODE_MAP: Record<string, string> = {
  Germany: 'GER',
  France: 'FRA',
  Italy: 'ITA',
  England: 'ENG',
  Spain: 'ESP',
  Netherlands: 'NED',
  Poland: 'POL',
  Romania: 'ROU',
  Sweden: 'SWE',
  Norway: 'NOR',
  Switzerland: 'SUI',
  Portugal: 'POR',
  Slovenia: 'SVN',
  Slovakia: 'SVK',
  Serbia: 'SRB',
  Türkiye: 'TUR',
  Turkey: 'TUR',
  Belgium: 'BEL',
  Austria: 'AUT',
  Denmark: 'DEN',
  Croatia: 'CRO',
  Scotland: 'SCO',
  Czechia: 'CZE',
  'Czech Republic': 'CZE',
  Greece: 'GRE',
  Hungary: 'HUN',
  Bosnia: 'BIH',
  'Bosnia and Herzegovina': 'BIH',
  Lithuania: 'LTU',
  Montenegro: 'MNE',
  Israel: 'ISR',
  Ukraine: 'UKR',
  Azerbaijan: 'AZE',
  Albania: 'ALB',
  Bulgaria: 'BUL',
  Georgia: 'GEO',
  Malta: 'MLT',
  Latvia: 'LVA',
  Estonia: 'EST',
  Finland: 'FIN',
  Cyprus: 'CYP',
  Kosovo: 'KOS',
  'Republic of Ireland': 'IRL',
  Ireland: 'IRL',
};

const REFEREE_ALIAS_MAP: Record<string, string> = {
  'chris kavanagh': 'Christopher Kavanagh',
  'nick walsh': 'Nicholas Walsh',
  'sam barrott': 'Samuel Barrott',
  'morten krogh': 'Morten Krogh Hansen',
  'luis godinho': 'Luís Godinho',
  'gustavo correia': 'Gustavo Fernandes Correia',
  'vassilis fotias': 'Vasilios Fotias',
  'oleksiy derevinskyi': 'Oleksii Derevinskyi',
};

export function canonicalizeRefereeName(raw: string): {
  name: string;
  country: string;
  code: string;
  label: string;
} {
  const match = raw.match(/^(.+?)\s*\(([^)]+)\)$/);
  const baseRaw = (match ? match[1] : raw).trim();
  const canonicalName = REFEREE_ALIAS_MAP[baseRaw.toLowerCase()] ?? baseRaw;
  const rosterEntry = UEFA_REFEREE_ROSTER.find(
    (r) => r.name.toLowerCase() === canonicalName.toLowerCase()
  );
  const rawCountry = match ? match[2].trim() : rosterEntry?.country ?? 'UEFA Elite';
  const country = rawCountry === 'Turkey' ? 'Türkiye' : rosterEntry?.country ?? rawCountry;
  const code =
    ASSOCIATION_CODE_MAP[country] ??
    rosterEntry?.code ??
    (country.length <= 3 ? country.toUpperCase() : country.slice(0, 3).toUpperCase());
  return {
    name: canonicalName,
    country,
    code,
    label: `${canonicalName} (${country})`,
  };
}

const RAW_UEFA_REFEREES: Array<[string, string]> = [
  ['Alejandro Hernández Hernández', 'Spain'],
  ['Anastasios Papapetrou', 'Greece'],
  ['Ante Čulina', 'Croatia'],
  ['Christopher Kavanagh', 'England'],
  ['Daniel Schlager', 'Germany'],
  ['Daniel Siebert', 'Germany'],
  ['Daniele Chiffi', 'Italy'],
  ['Davide Massa', 'Italy'],
  ['Donatas Rumšas', 'Lithuania'],
  ['Elchin Masiyev', 'Azerbaijan'],
  ['Enea Jorgji', 'Albania'],
  ['Espen Eskås', 'Norway'],
  ['Felix Zwayer', 'Germany'],
  ['Georgi Kabakov', 'Bulgaria'],
  ['Giorgi Kruashvili', 'Georgia'],
  ['Glenn Nyberg', 'Sweden'],
  ['Goga Kikacheishvili', 'Georgia'],
  ['Gustavo Fernandes Correia', 'Portugal'],
  ['Horațiu Feșnic', 'Romania'],
  ['Igor Pajač', 'Croatia'],
  ['Ishmael Barbara', 'Malta'],
  ['István Kovács', 'Romania'],
  ['Jarred Gillett', 'England'],
  ['Jérôme Brisard', 'France'],
  ['João Pinheiro', 'Portugal'],
  ['Juxhin Xhaja', 'Albania'],
  ['Lawrence Visser', 'Belgium'],
  ['Luís Godinho', 'Portugal'],
  ['Manfredas Lukjančukas', 'Lithuania'],
  ['Martin Matoša', 'Slovenia'],
  ['Miloš Milanović', 'Serbia'],
  ['Morten Krogh Hansen', 'Denmark'],
  ['Nathan Verboomen', 'Belgium'],
  ['Nicholas Walsh', 'Scotland'],
  ['Nikola Dabanović', 'Montenegro'],
  ['Ondřej Berka', 'Czech Republic'],
  ['Orel Grinfeld', 'Israel'],
  ['Samuel Barrott', 'England'],
  ['Sander van der Eijk', 'Netherlands'],
  ['Sandro Schärer', 'Switzerland'],
  ['Sebastian Gishamer', 'Austria'],
  ['Simone Sozza', 'Italy'],
  ['Szymon Marciniak', 'Poland'],
  ['Tobias Stieler', 'Germany'],
  ['Vasilios Fotias', 'Greece'],
];

export const UEFA_REFEREE_ROSTER: UefaRefereeEntry[] = RAW_UEFA_REFEREES.map(([name, country]) => ({
  name,
  country,
  code: ASSOCIATION_CODE_MAP[country] ?? country.slice(0, 3).toUpperCase(),
  label: `${name} (${country})`,
}));

export function getRefereeAppointmentDossier(refereeString: string): RefereeAppointmentDossier {
  const canon = canonicalizeRefereeName(refereeString);
  const name = canon.name;
  const assoc = canon.country;
  const associationCode = canon.code;

  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) % 1000;
  }

  const varPool = [
    'Marco Di Bello (ITA)',
    'Bastian Dankert (GER)',
    'Stuart Attwell (ENG)',
    'Pol van Boekel (NED)',
    'Carlos del Cerro Grande (ESP)',
    'Jérôme Brisard (FRA)',
    'Tomasz Kwiatkowski (POL)',
    'Tiago Martins (POR)',
  ];
  const fourthPool = [
    'Daniel Schlager (GER)',
    'Rohit Saggi (NOR)',
    'Glenn Nyberg (SWE)',
    'Maurizio Mariani (ITA)',
    'Clément Turpin (FRA)',
    'István Kovács (ROU)',
  ];
  const assistantPool = [
    ['Stefan Lupp', 'Robert Kempter'],
    ['Nicolas Danos', 'Benjamin Pages'],
    ['Ciro Carbone', 'Alessandro Giallatini'],
    ['Gary Beswick', 'Adam Nunn'],
    ['Iñigo Prieto', 'José Naranjo'],
    ['Erwin Zeinstra', 'Johan Balder'],
  ];

  const isZwayer = name.toLowerCase().includes('zwayer');
  const assistants = isZwayer ? assistantPool[0] : assistantPool[hash % assistantPool.length];
  const varOfficial = isZwayer ? 'Bastian Dankert (GER)' : varPool[hash % varPool.length];
  const avarOfficial = isZwayer ? 'Christian Dingert (GER)' : varPool[(hash + 3) % varPool.length];
  const fourthOfficial = isZwayer ? 'Daniel Schlager (GER)' : fourthPool[(hash + 1) % fourthPool.length];

  return {
    name,
    association: assoc,
    associationCode,
    assistantOne: `${assistants[0]} (${associationCode})`,
    assistantTwo: `${assistants[1]} (${associationCode})`,
    fourthOfficial,
    varOfficial,
    avarOfficial,
    tierLabel: 'UEFA Elite Category · FIFA International',
    avgCardsPerMatch: (3.4 + (hash % 18) * 0.1).toFixed(1),
    penaltiesAwardedRate: `${22 + (hash % 14)}%`,
    varInterventionNote:
      hash % 3 === 0
        ? 'High DOGSO / penalty-area review threshold aligned with 2026–27 UEFA guidelines'
        : 'Prompt offside SAOT & clear-and-obvious check protocol active',
  };
}

export interface RefereeCardSummary {
  canonicalName: string;
  label: string;
  country: string;
  code: string;
  matches: number;
  yellowCards: number;
  redCards: number;
  homeYellowCards: number;
  awayYellowCards: number;
  homeRedCards: number;
  awayRedCards: number;
  simulatedMatches: number;
  officialMatches: number;
  simulatedHomeCards: number;
  simulatedAwayCards: number;
  totalCards: number;
  disciplinePoints: number;
  avgCardsPerMatch: number;
  avgYellowsPerMatch: number;
  penaltiesAwarded: number;
  leagues: LeagueId[];
  fixtureIds: string[];
  confirmedRedIncidents: ConfirmedRedCardIncident[];
  isUefaRoster: boolean;
}

export function buildRefereeAnalytics(
  fixtures: FixtureMatch[],
  leagueFilter: 'ALL' | LeagueId = 'ALL'
): RefereeCardSummary[] {
  const rosterKeys = new Set(UEFA_REFEREE_ROSTER.map((r) => r.name.toLowerCase()));
  const map = new Map<string, RefereeCardSummary>();

  for (const fx of fixtures) {
    if (fx.status !== 'finished') continue;
    if (leagueFilter !== 'ALL' && fx.league !== leagueFilter) continue;

    const canon = canonicalizeRefereeName(fx.referee);
    const key = canon.name.toLowerCase();

    let entry = map.get(key);
    if (!entry) {
      entry = {
        canonicalName: canon.name,
        label: canon.label,
        country: canon.country,
        code: canon.code,
        matches: 0,
        yellowCards: 0,
        redCards: 0,
        homeYellowCards: 0,
        awayYellowCards: 0,
        homeRedCards: 0,
        awayRedCards: 0,
        simulatedMatches: 0,
        officialMatches: 0,
        simulatedHomeCards: 0,
        simulatedAwayCards: 0,
        totalCards: 0,
        disciplinePoints: 0,
        avgCardsPerMatch: 0,
        avgYellowsPerMatch: 0,
        penaltiesAwarded: 0,
        leagues: [],
        fixtureIds: [],
        confirmedRedIncidents: [],
        isUefaRoster: rosterKeys.has(key),
      };
      map.set(key, entry);
    }

    const hy = fx.stats?.homeYellowCards ?? 0;
    const ay = fx.stats?.awayYellowCards ?? 0;
    const hr = fx.stats?.homeRedCards ?? 0;
    const ar = fx.stats?.awayRedCards ?? 0;
    const pens = (fx.goalEvents ?? []).filter((g) => g.goalType === 'pen').length;

    entry.matches += 1;
    entry.yellowCards += hy + ay;
    entry.redCards += hr + ar;
    entry.homeYellowCards += hy;
    entry.awayYellowCards += ay;
    entry.homeRedCards += hr;
    entry.awayRedCards += ar;
    if (fx.isSimulated || fx.dataOrigin === 'simulated' || fx.dataOrigin === 'user_prediction') {
      entry.simulatedMatches += 1;
      entry.simulatedHomeCards += hy + hr;
      entry.simulatedAwayCards += ay + ar;
    } else {
      entry.officialMatches += 1;
    }
    entry.totalCards = entry.yellowCards + entry.redCards;
    entry.disciplinePoints = entry.yellowCards + entry.redCards * 3;
    entry.penaltiesAwarded += pens;
    entry.fixtureIds.push(fx.id);
    if (!entry.leagues.includes(fx.league)) {
      entry.leagues.push(fx.league);
    }

    // Match confirmed red card incidents to fixtures involving both teams on/around matchdate
    const homeTeam = TEAM_BY_ID.get(fx.homeTeamId);
    const awayTeam = TEAM_BY_ID.get(fx.awayTeamId);
    if (homeTeam && awayTeam) {
      for (const inc of CONFIRMED_RED_CARD_INCIDENTS) {
        const matchesTeams =
          inc.match.includes(homeTeam.name) && inc.match.includes(awayTeam.name);
        if (
          matchesTeams &&
          !entry.confirmedRedIncidents.some((existing) => existing.id === inc.id)
        ) {
          entry.confirmedRedIncidents.push(inc);
        }
      }
    }
  }

  for (const entry of map.values()) {
    entry.avgCardsPerMatch =
      entry.matches > 0 ? Number((entry.totalCards / entry.matches).toFixed(2)) : 0;
    entry.avgYellowsPerMatch =
      entry.matches > 0 ? Number((entry.yellowCards / entry.matches).toFixed(2)) : 0;
    entry.leagues.sort();
  }

  return Array.from(map.values()).sort(
    (a, b) =>
      b.totalCards - a.totalCards ||
      b.redCards - a.redCards ||
      b.avgCardsPerMatch - a.avgCardsPerMatch ||
      a.canonicalName.localeCompare(b.canonicalName)
  );
}

export const GROUP_LEAGUE_COLOR: Record<GroupId, { bg: string; text: string; league: LeagueId }> = {
  A1: { bg: '#E52B2B', text: '#FFFFFF', league: 'A' },
  A2: { bg: '#E52B2B', text: '#FFFFFF', league: 'A' },
  A3: { bg: '#E52B2B', text: '#FFFFFF', league: 'A' },
  A4: { bg: '#E52B2B', text: '#FFFFFF', league: 'A' },
  B1: { bg: '#2B8CE5', text: '#FFFFFF', league: 'B' },
  B2: { bg: '#2B8CE5', text: '#FFFFFF', league: 'B' },
  B3: { bg: '#2B8CE5', text: '#FFFFFF', league: 'B' },
  B4: { bg: '#2B8CE5', text: '#FFFFFF', league: 'B' },
  C1: { bg: '#22B14C', text: '#FFFFFF', league: 'C' },
  C2: { bg: '#22B14C', text: '#FFFFFF', league: 'C' },
  C3: { bg: '#22B14C', text: '#FFFFFF', league: 'C' },
  C4: { bg: '#22B14C', text: '#FFFFFF', league: 'C' },
  D1: { bg: '#F5B800', text: '#0F172A', league: 'D' },
  D2: { bg: '#F5B800', text: '#0F172A', league: 'D' },
};

export type March2027FixtureStage = 'Quarter-final' | 'Play-off';

export interface March2027MatchdayMeta {
  dayKey: string;
  dayLabel: string;
  shortDay: string;
  subtitle: string;
}

export interface March2027ScheduledMatch {
  id: string;
  dayKey: string;
  dayLabel: string;
  shortDay: string;
  stage: March2027FixtureStage;
  leg: 1 | 2;
  stageLabel: string;
  stageDetail: string;
  tierContext: 'League A QF' | 'League A/B Play-off' | 'League B/C Play-off';
  homeTeamId: string;
  awayTeamId: string;
  kickoffTime: string;
  kickoffTimeIst: string;
  dateIstLabel: string;
  kickoffUtc: string;
  venueName: string;
  venueCity: string;
  venueConfirmed: boolean;
}

export const MARCH_2027_MATCHDAYS: March2027MatchdayMeta[] = [
  {
    dayKey: '2027-03-26',
    dayLabel: 'Friday, 26 March 2027 — First Leg (IST)',
    shortDay: 'Fri 26 Mar',
    subtitle: 'Valencia (Estadio Mestalla) & Opening First-Leg Ties',
  },
  {
    dayKey: '2027-03-27',
    dayLabel: 'Saturday, 27 March 2027 (IST)',
    shortDay: 'Sat 27 Mar',
    subtitle: 'First Leg · Oslo (Ullevaal Stadion), Tórshavn & Tallinn',
  },
  {
    dayKey: '2027-03-28',
    dayLabel: 'Sunday, 28 March 2027 (IST)',
    shortDay: 'Sun 28 Mar',
    subtitle: 'Dublin (Aviva Stadium), Split First Legs & Early 2nd Legs',
  },
  {
    dayKey: '2027-03-29',
    dayLabel: 'Monday, 29 March 2027 (IST)',
    shortDay: 'Mon 29 Mar',
    subtitle: 'Saint-Denis (Stade de France) & Quarter-final / Play-off 2nd Legs',
  },
  {
    dayKey: '2027-03-30',
    dayLabel: 'Tuesday, 30 March 2027 (IST)',
    shortDay: 'Tue 30 Mar',
    subtitle: 'League B/C Play-off Second Leg',
  },
  {
    dayKey: '2027-03-31',
    dayLabel: 'Wednesday, 31 March 2027 (IST)',
    shortDay: 'Wed 31 Mar',
    subtitle: 'Wembley, Split (Stadion Poljud) & Deciding 2nd Legs',
  },
];

export const MARCH_2027_KNOCKOUT_SCHEDULE: March2027ScheduledMatch[] = [
  // Friday, 26 March 2027 — First Leg
  {
    id: 'mar27-hun-srb-1',
    dayKey: '2027-03-26',
    dayLabel: 'Friday, 26 March 2027 — First Leg (IST)',
    shortDay: 'Fri 26 Mar',
    stage: 'Play-off',
    leg: 1,
    stageLabel: 'Play-off',
    stageDetail: 'League A/B Play-Off (1st Leg)',
    tierContext: 'League A/B Play-off',
    homeTeamId: 'hun',
    awayTeamId: 'srb',
    kickoffTime: '01:15',
    kickoffTimeIst: '01:15 AM IST',
    dateIstLabel: '26 March · 01:15 AM',
    kickoffUtc: '19:45 UTC',
    venueName: 'Puskás Aréna',
    venueCity: 'Budapest, Hungary',
    venueConfirmed: false,
  },
  {
    id: 'mar27-blr-isr-1',
    dayKey: '2027-03-26',
    dayLabel: 'Friday, 26 March 2027 — First Leg (IST)',
    shortDay: 'Fri 26 Mar',
    stage: 'Play-off',
    leg: 1,
    stageLabel: 'Play-off',
    stageDetail: 'League B/C Play-Off (1st Leg)',
    tierContext: 'League B/C Play-off',
    homeTeamId: 'blr',
    awayTeamId: 'isr',
    kickoffTime: '01:15',
    kickoffTimeIst: '01:15 AM IST',
    dateIstLabel: '26 March · 01:15 AM',
    kickoffUtc: '19:45 UTC',
    venueName: 'Illovszky Rudolf Stadion',
    venueCity: 'Budapest (Neutral)',
    venueConfirmed: false,
  },
  {
    id: 'mar27-bih-den-1',
    dayKey: '2027-03-26',
    dayLabel: 'Friday, 26 March 2027 — First Leg (IST)',
    shortDay: 'Fri 26 Mar',
    stage: 'Play-off',
    leg: 1,
    stageLabel: 'Play-off',
    stageDetail: 'League A/B Play-Off (1st Leg)',
    tierContext: 'League A/B Play-off',
    homeTeamId: 'bih',
    awayTeamId: 'den',
    kickoffTime: '01:15',
    kickoffTimeIst: '01:15 AM IST',
    dateIstLabel: '26 March · 01:15 AM',
    kickoffUtc: '19:45 UTC',
    venueName: 'Stadion Bilino Polje',
    venueCity: 'Zenica, Bosnia and Herzegovina',
    venueConfirmed: false,
  },
  {
    id: 'mar27-esp-fra-1',
    dayKey: '2027-03-26',
    dayLabel: 'Friday, 26 March 2027 — First Leg (IST)',
    shortDay: 'Fri 26 Mar',
    stage: 'Quarter-final',
    leg: 1,
    stageLabel: 'Quarter-final',
    stageDetail: 'Quarter-Final (1st Leg)',
    tierContext: 'League A QF',
    homeTeamId: 'esp',
    awayTeamId: 'fra',
    kickoffTime: '01:15',
    kickoffTimeIst: '01:15 AM IST',
    dateIstLabel: '26 March · 01:15 AM',
    kickoffUtc: '19:45 UTC',
    venueName: 'Estadio Mestalla',
    venueCity: 'Valencia, Spain',
    venueConfirmed: true,
  },
  {
    id: 'mar27-bel-ger-1',
    dayKey: '2027-03-26',
    dayLabel: 'Friday, 26 March 2027 — First Leg (IST)',
    shortDay: 'Fri 26 Mar',
    stage: 'Quarter-final',
    leg: 1,
    stageLabel: 'Quarter-final',
    stageDetail: 'Quarter-Final (1st Leg)',
    tierContext: 'League A QF',
    homeTeamId: 'bel',
    awayTeamId: 'ger',
    kickoffTime: '01:15',
    kickoffTimeIst: '01:15 AM IST',
    dateIstLabel: '26 March · 01:15 AM',
    kickoffUtc: '19:45 UTC',
    venueName: 'King Baudouin Stadium',
    venueCity: 'Brussels, Belgium',
    venueConfirmed: false,
  },

  // Saturday, 27 March 2027
  {
    id: 'mar27-fro-geo-1',
    dayKey: '2027-03-27',
    dayLabel: 'Saturday, 27 March 2027 (IST)',
    shortDay: 'Sat 27 Mar',
    stage: 'Play-off',
    leg: 1,
    stageLabel: 'Play-off',
    stageDetail: 'League B/C Play-Off (1st Leg)',
    tierContext: 'League B/C Play-off',
    homeTeamId: 'fro',
    awayTeamId: 'geo',
    kickoffTime: '19:30',
    kickoffTimeIst: '07:30 PM IST',
    dateIstLabel: '27 March · 07:30 PM',
    kickoffUtc: '14:00 UTC',
    venueName: 'Tórsvøllur',
    venueCity: 'Tórshavn, Faroe Islands',
    venueConfirmed: false,
  },
  {
    id: 'mar27-est-rou-1',
    dayKey: '2027-03-27',
    dayLabel: 'Saturday, 27 March 2027 (IST)',
    shortDay: 'Sat 27 Mar',
    stage: 'Play-off',
    leg: 1,
    stageLabel: 'Play-off',
    stageDetail: 'League B/C Play-Off (1st Leg)',
    tierContext: 'League B/C Play-off',
    homeTeamId: 'est',
    awayTeamId: 'rou',
    kickoffTime: '22:30',
    kickoffTimeIst: '10:30 PM IST',
    dateIstLabel: '27 March · 10:30 PM',
    kickoffUtc: '17:00 UTC',
    venueName: 'A. Le Coq Arena (Lilleküla Stadium)',
    venueCity: 'Tallinn, Estonia',
    venueConfirmed: false,
  },
  {
    id: 'mar27-nor-eng-1',
    dayKey: '2027-03-27',
    dayLabel: 'Saturday, 27 March 2027 (IST)',
    shortDay: 'Sat 27 Mar',
    stage: 'Quarter-final',
    leg: 1,
    stageLabel: 'Quarter-final',
    stageDetail: 'Quarter-Final (1st Leg)',
    tierContext: 'League A QF',
    homeTeamId: 'nor',
    awayTeamId: 'eng',
    kickoffTime: '22:30',
    kickoffTimeIst: '10:30 PM IST',
    dateIstLabel: '27 March · 10:30 PM',
    kickoffUtc: '17:00 UTC',
    venueName: 'Ullevaal Stadion',
    venueCity: 'Oslo, Norway',
    venueConfirmed: true,
  },

  // Sunday, 28 March 2027
  {
    id: 'mar27-irl-cro-1',
    dayKey: '2027-03-28',
    dayLabel: 'Sunday, 28 March 2027 (IST)',
    shortDay: 'Sun 28 Mar',
    stage: 'Play-off',
    leg: 1,
    stageLabel: 'Play-off',
    stageDetail: 'League A/B Play-Off (1st Leg)',
    tierContext: 'League A/B Play-off',
    homeTeamId: 'irl',
    awayTeamId: 'cro',
    kickoffTime: '01:15',
    kickoffTimeIst: '01:15 AM IST',
    dateIstLabel: '28 March · 01:15 AM',
    kickoffUtc: '19:45 UTC',
    venueName: 'Aviva Stadium',
    venueCity: 'Dublin, Republic of Ireland',
    venueConfirmed: true,
  },
  {
    id: 'mar27-svn-wal-1',
    dayKey: '2027-03-28',
    dayLabel: 'Sunday, 28 March 2027 (IST)',
    shortDay: 'Sun 28 Mar',
    stage: 'Play-off',
    leg: 1,
    stageLabel: 'Play-off',
    stageDetail: 'League A/B Play-Off (1st Leg)',
    tierContext: 'League A/B Play-off',
    homeTeamId: 'svn',
    awayTeamId: 'wal',
    kickoffTime: '01:15',
    kickoffTimeIst: '01:15 AM IST',
    dateIstLabel: '28 March · 01:15 AM',
    kickoffUtc: '19:45 UTC',
    venueName: 'Stadion Stožice',
    venueCity: 'Ljubljana, Slovenia',
    venueConfirmed: false,
  },
  {
    id: 'mar27-ned-por-1',
    dayKey: '2027-03-28',
    dayLabel: 'Sunday, 28 March 2027 (IST)',
    shortDay: 'Sun 28 Mar',
    stage: 'Quarter-final',
    leg: 1,
    stageLabel: 'Quarter-final',
    stageDetail: 'Quarter-Final (1st Leg)',
    tierContext: 'League A QF',
    homeTeamId: 'ned',
    awayTeamId: 'por',
    kickoffTime: '01:15',
    kickoffTimeIst: '01:15 AM IST',
    dateIstLabel: '28 March · 01:15 AM',
    kickoffUtc: '19:45 UTC',
    venueName: 'Johan Cruijff ArenA',
    venueCity: 'Amsterdam, Netherlands',
    venueConfirmed: false,
  },
  {
    id: 'mar27-mkd-cyp-2',
    dayKey: '2027-03-28',
    dayLabel: 'Sunday, 28 March 2027 (IST)',
    shortDay: 'Sun 28 Mar',
    stage: 'Play-off',
    leg: 2,
    stageLabel: 'Play-off 2nd leg',
    stageDetail: 'League B/C Play-Off (2nd Leg)',
    tierContext: 'League B/C Play-off',
    homeTeamId: 'mkd',
    awayTeamId: 'cyp',
    kickoffTime: '18:30',
    kickoffTimeIst: '06:30 PM IST',
    dateIstLabel: '28 March · 06:30 PM',
    kickoffUtc: '13:00 UTC',
    venueName: 'Toše Proeski Arena',
    venueCity: 'Skopje, North Macedonia',
    venueConfirmed: false,
  },
  {
    id: 'mar27-srb-hun-2',
    dayKey: '2027-03-28',
    dayLabel: 'Sunday, 28 March 2027 (IST)',
    shortDay: 'Sun 28 Mar',
    stage: 'Play-off',
    leg: 2,
    stageLabel: 'Play-off 2nd leg',
    stageDetail: 'League A/B Play-Off (2nd Leg)',
    tierContext: 'League A/B Play-off',
    homeTeamId: 'srb',
    awayTeamId: 'hun',
    kickoffTime: '21:30',
    kickoffTimeIst: '09:30 PM IST',
    dateIstLabel: '28 March · 09:30 PM',
    kickoffUtc: '16:00 UTC',
    venueName: 'Stadion Rajko Mitić',
    venueCity: 'Belgrade, Serbia',
    venueConfirmed: false,
  },

  // Monday, 29 March 2027
  {
    id: 'mar27-den-bih-2',
    dayKey: '2027-03-29',
    dayLabel: 'Monday, 29 March 2027 (IST)',
    shortDay: 'Mon 29 Mar',
    stage: 'Play-off',
    leg: 2,
    stageLabel: 'Play-off 2nd leg',
    stageDetail: 'League A/B Play-Off (2nd Leg)',
    tierContext: 'League A/B Play-off',
    homeTeamId: 'den',
    awayTeamId: 'bih',
    kickoffTime: '00:15',
    kickoffTimeIst: '12:15 AM IST',
    dateIstLabel: '29 March · 12:15 AM',
    kickoffUtc: '18:45 UTC',
    venueName: 'Parken Stadium',
    venueCity: 'Copenhagen, Denmark',
    venueConfirmed: false,
  },
  {
    id: 'mar27-isr-blr-2',
    dayKey: '2027-03-29',
    dayLabel: 'Monday, 29 March 2027 (IST)',
    shortDay: 'Mon 29 Mar',
    stage: 'Play-off',
    leg: 2,
    stageLabel: 'Play-off 2nd leg',
    stageDetail: 'League B/C Play-Off (2nd Leg)',
    tierContext: 'League B/C Play-off',
    homeTeamId: 'isr',
    awayTeamId: 'blr',
    kickoffTime: '00:15',
    kickoffTimeIst: '12:15 AM IST',
    dateIstLabel: '29 March · 12:15 AM',
    kickoffUtc: '18:45 UTC',
    venueName: 'Nagyerdei Stadion',
    venueCity: 'Debrecen (Neutral)',
    venueConfirmed: false,
  },
  {
    id: 'mar27-ger-bel-2',
    dayKey: '2027-03-29',
    dayLabel: 'Monday, 29 March 2027 (IST)',
    shortDay: 'Mon 29 Mar',
    stage: 'Quarter-final',
    leg: 2,
    stageLabel: 'Quarter-final 2nd leg',
    stageDetail: 'Quarter-Final (2nd Leg)',
    tierContext: 'League A QF',
    homeTeamId: 'ger',
    awayTeamId: 'bel',
    kickoffTime: '00:15',
    kickoffTimeIst: '12:15 AM IST',
    dateIstLabel: '29 March · 12:15 AM',
    kickoffUtc: '18:45 UTC',
    venueName: 'Munich Football Arena',
    venueCity: 'Munich, Germany',
    venueConfirmed: false,
  },
  {
    id: 'mar27-fra-esp-2',
    dayKey: '2027-03-29',
    dayLabel: 'Monday, 29 March 2027 (IST)',
    shortDay: 'Mon 29 Mar',
    stage: 'Quarter-final',
    leg: 2,
    stageLabel: 'Quarter-final 2nd leg',
    stageDetail: 'Quarter-Final (2nd Leg)',
    tierContext: 'League A QF',
    homeTeamId: 'fra',
    awayTeamId: 'esp',
    kickoffTime: '00:15',
    kickoffTimeIst: '12:15 AM IST',
    dateIstLabel: '29 March · 12:15 AM',
    kickoffUtc: '18:45 UTC',
    venueName: 'Stade de France',
    venueCity: 'Saint-Denis, France',
    venueConfirmed: true,
  },

  // Tuesday, 30 March 2027
  {
    id: 'mar27-geo-fro-2',
    dayKey: '2027-03-30',
    dayLabel: 'Tuesday, 30 March 2027 (IST)',
    shortDay: 'Tue 30 Mar',
    stage: 'Play-off',
    leg: 2,
    stageLabel: 'Play-off 2nd leg',
    stageDetail: 'League B/C Play-Off (2nd Leg)',
    tierContext: 'League B/C Play-off',
    homeTeamId: 'geo',
    awayTeamId: 'fro',
    kickoffTime: '21:30',
    kickoffTimeIst: '09:30 PM IST',
    dateIstLabel: '30 March · 09:30 PM',
    kickoffUtc: '16:00 UTC',
    venueName: 'Boris Paichadze Dinamo Arena',
    venueCity: 'Tbilisi, Georgia',
    venueConfirmed: false,
  },

  // Wednesday, 31 March 2027
  {
    id: 'mar27-cro-irl-2',
    dayKey: '2027-03-31',
    dayLabel: 'Wednesday, 31 March 2027 (IST)',
    shortDay: 'Wed 31 Mar',
    stage: 'Play-off',
    leg: 2,
    stageLabel: 'Play-off 2nd leg',
    stageDetail: 'League A/B Play-Off (2nd Leg)',
    tierContext: 'League A/B Play-off',
    homeTeamId: 'cro',
    awayTeamId: 'irl',
    kickoffTime: '00:15',
    kickoffTimeIst: '12:15 AM IST',
    dateIstLabel: '31 March · 12:15 AM',
    kickoffUtc: '18:45 UTC',
    venueName: 'Stadion Poljud',
    venueCity: 'Split, Croatia',
    venueConfirmed: true,
  },
  {
    id: 'mar27-wal-svn-2',
    dayKey: '2027-03-31',
    dayLabel: 'Wednesday, 31 March 2027 (IST)',
    shortDay: 'Wed 31 Mar',
    stage: 'Play-off',
    leg: 2,
    stageLabel: 'Play-off 2nd leg',
    stageDetail: 'League A/B Play-Off (2nd Leg)',
    tierContext: 'League A/B Play-off',
    homeTeamId: 'wal',
    awayTeamId: 'svn',
    kickoffTime: '00:15',
    kickoffTimeIst: '12:15 AM IST',
    dateIstLabel: '31 March · 12:15 AM',
    kickoffUtc: '18:45 UTC',
    venueName: 'Cardiff City Stadium',
    venueCity: 'Cardiff, Wales',
    venueConfirmed: false,
  },
  {
    id: 'mar27-rou-est-2',
    dayKey: '2027-03-31',
    dayLabel: 'Wednesday, 31 March 2027 (IST)',
    shortDay: 'Wed 31 Mar',
    stage: 'Play-off',
    leg: 2,
    stageLabel: 'Play-off 2nd leg',
    stageDetail: 'League B/C Play-Off (2nd Leg)',
    tierContext: 'League B/C Play-off',
    homeTeamId: 'rou',
    awayTeamId: 'est',
    kickoffTime: '00:15',
    kickoffTimeIst: '12:15 AM IST',
    dateIstLabel: '31 March · 12:15 AM',
    kickoffUtc: '18:45 UTC',
    venueName: 'Arena Națională',
    venueCity: 'Bucharest, Romania',
    venueConfirmed: false,
  },
  {
    id: 'mar27-eng-nor-2',
    dayKey: '2027-03-31',
    dayLabel: 'Wednesday, 31 March 2027 (IST)',
    shortDay: 'Wed 31 Mar',
    stage: 'Quarter-final',
    leg: 2,
    stageLabel: 'Quarter-final 2nd leg',
    stageDetail: 'Quarter-Final (2nd Leg)',
    tierContext: 'League A QF',
    homeTeamId: 'eng',
    awayTeamId: 'nor',
    kickoffTime: '00:15',
    kickoffTimeIst: '12:15 AM IST',
    dateIstLabel: '31 March · 12:15 AM',
    kickoffUtc: '18:45 UTC',
    venueName: 'Wembley Stadium',
    venueCity: 'London, England',
    venueConfirmed: true,
  },
  {
    id: 'mar27-por-ned-2',
    dayKey: '2027-03-31',
    dayLabel: 'Wednesday, 31 March 2027 (IST)',
    shortDay: 'Wed 31 Mar',
    stage: 'Quarter-final',
    leg: 2,
    stageLabel: 'Quarter-final 2nd leg',
    stageDetail: 'Quarter-Final (2nd Leg)',
    tierContext: 'League A QF',
    homeTeamId: 'por',
    awayTeamId: 'ned',
    kickoffTime: '00:15',
    kickoffTimeIst: '12:15 AM IST',
    dateIstLabel: '31 March · 12:15 AM',
    kickoffUtc: '18:45 UTC',
    venueName: 'Estádio da Luz',
    venueCity: 'Lisbon, Portugal',
    venueConfirmed: false,
  },
];

export function findMarch2027FixtureMeta(
  homeTeamId: string | null | undefined,
  awayTeamId: string | null | undefined,
  leg: 1 | 2,
  stage?: March2027FixtureStage
): March2027ScheduledMatch | undefined {
  if (!homeTeamId || !awayTeamId) return undefined;
  return MARCH_2027_KNOCKOUT_SCHEDULE.find(
    (m) =>
      m.homeTeamId === homeTeamId &&
      m.awayTeamId === awayTeamId &&
      m.leg === leg &&
      (stage ? m.stage === stage : true)
  );
}


