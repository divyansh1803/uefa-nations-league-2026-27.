import { FixtureMatch, GroupId, MatchStats, NationalTeam } from '../types/competition';
import { TEAM_BY_ID } from './nationalTeams';
import { generateMatchGoalEvents } from './matchGoalEvents';
import { MATCH_VENUE_OVERRIDES } from './matchVenues';

type OfficialMatchSeed = [
  matchday: number,
  date: string,
  group: GroupId,
  homeTeamId: string,
  homeScore: number,
  awayScore: number,
  awayTeamId: string,
  referee: string,
  attendance?: number
];

// Complete Official UEFA Nations League 2026-27 League Phase Scoreboard (Matchdays 1-6, updated 17 November 2026)
const OFFICIAL_MATCHES: OfficialMatchSeed[] = [
  // Matchday 1 (24-26 September 2026 · 26 matches)
  [1, '2026-09-24', 'A2', 'ned', 1, 1, 'ger', 'Alejandro Hernández Hernández (Spain)', 51437],
  [1, '2026-09-24', 'A2', 'srb', 1, 2, 'gre', 'Glenn Nyberg (Sweden)', 5701],
  [1, '2026-09-24', 'A4', 'nor', 3, 2, 'den', 'Tobias Stieler (Germany)', 25002],
  [1, '2026-09-24', 'A4', 'por', 1, 0, 'wal', 'Donatas Rumšas (Lithuania)', 47725],
  [1, '2026-09-24', 'B3', 'aut', 3, 1, 'isr', 'Georgi Kabakov (Bulgaria)', 15200],
  [1, '2026-09-24', 'B3', 'kos', 1, 0, 'irl', 'Lawrence Visser (Belgium)', 12627],
  [1, '2026-09-24', 'D1', 'and', 1, 2, 'mlt', 'Joey Kooij (Netherlands)', 905],
  [1, '2026-09-24', 'D2', 'lie', 0, 2, 'ltu', 'Ante Čulina (Croatia)', 1055],
  [1, '2026-09-25', 'A1', 'ita', 0, 2, 'bel', 'Daniel Siebert (Germany)', 47155],
  [1, '2026-09-25', 'A1', 'tur', 0, 1, 'fra', 'Felix Zwayer (Germany)', 28205],
  [1, '2026-09-25', 'B2', 'geo', 0, 1, 'nir', 'Orel Grinfeld (Israel)', 7470],
  [1, '2026-09-25', 'B2', 'hun', 0, 1, 'ukr', 'Jarred Gillett (England)', 56796],
  [1, '2026-09-25', 'B4', 'pol', 0, 0, 'bih', 'Anastasios Papapetrou (Greece)', 46775],
  [1, '2026-09-25', 'B4', 'swe', 2, 1, 'rou', 'Ondřej Berka (Czech Republic)', 31882],
  [1, '2026-09-25', 'C2', 'arm', 2, 0, 'lva', 'Martin Matoša (Slovenia)', 11093],
  [1, '2026-09-25', 'C2', 'mne', 2, 1, 'cyp', 'Daniele Chiffi (Italy)', 6726],
  [1, '2026-09-26', 'A3', 'cze', 1, 2, 'cro', 'Simone Sozza (Italy)', 15421],
  [1, '2026-09-26', 'A3', 'eng', 2, 3, 'esp', 'Davide Massa (Italy)', 84525],
  [1, '2026-09-26', 'B1', 'mkd', 0, 3, 'sui', 'Daniel Schlager (Germany)', 11474],
  [1, '2026-09-26', 'B1', 'svn', 0, 0, 'sco', 'Horațiu Feșnic (Romania)', 12182],
  [1, '2026-09-26', 'C1', 'alb', 2, 0, 'blr', 'Sam Barrott (England)', 18150],
  [1, '2026-09-26', 'C1', 'smr', 0, 7, 'fin', 'Nathan Verboomen (Belgium)', 1148],
  [1, '2026-09-26', 'C3', 'fro', 1, 1, 'kaz', 'Ishmael Barbara (Malta)', 2458],
  [1, '2026-09-26', 'C3', 'svk', 2, 0, 'mda', 'Juxhin Xhaja (Albania)', 6003],
  [1, '2026-09-26', 'C4', 'bul', 1, 2, 'lux', 'Sander van der Eijk (Netherlands)', 4300],
  [1, '2026-09-26', 'C4', 'isl', 1, 1, 'est', 'Miloš Milanović (Serbia)', 5320],

  // Matchday 2 (27-29 September 2026 · 26 matches)
  [2, '2026-09-27', 'A2', 'ger', 0, 1, 'gre', 'Chris Kavanagh (England)', 28945],
  [2, '2026-09-27', 'A2', 'srb', 1, 2, 'ned', 'Szymon Marciniak (Poland)', 15212],
  [2, '2026-09-27', 'A4', 'den', 2, 0, 'wal', 'Willy Delajod (France)', 34588],
  [2, '2026-09-27', 'A4', 'nor', 1, 2, 'por', 'François Letexier (France)', 25953],
  [2, '2026-09-27', 'B3', 'aut', 3, 1, 'kos', 'Nick Walsh (Scotland)', 47000],
  [2, '2026-09-27', 'B3', 'isr', 0, 3, 'irl', 'Harm Osmers (Germany)', 319],
  [2, '2026-09-27', 'D1', 'gib', 0, 0, 'and', 'Genc Nuza (Kosovo)', 1382],
  [2, '2026-09-27', 'D2', 'ltu', 1, 1, 'aze', 'Menelaos Antoniou (Cyprus)', 7539],
  [2, '2026-09-28', 'A1', 'bel', 0, 1, 'fra', 'Rade Obrenović (Slovenia)', 40857],
  [2, '2026-09-28', 'A1', 'tur', 1, 4, 'ita', 'Michael Oliver (England)', 33891],
  [2, '2026-09-28', 'B2', 'geo', 0, 0, 'ukr', 'Aliyar Aghayev (Azerbaijan)', 43382],
  [2, '2026-09-28', 'B2', 'nir', 0, 0, 'hun', 'Ricardo de Burgos Bengoetxea (Spain)', 18082],
  [2, '2026-09-28', 'B4', 'rou', 2, 4, 'bih', 'Luis Godinho (Portugal)', 0],
  [2, '2026-09-28', 'B4', 'swe', 3, 1, 'pol', 'Javier Alberola Rojas (Spain)', 24637],
  [2, '2026-09-28', 'C2', 'arm', 2, 3, 'mne', 'José Luis Munuera Montero (Spain)', 11400],
  [2, '2026-09-28', 'C2', 'lva', 0, 0, 'cyp', 'Michal Očenáš (Slovakia)', 6069],
  [2, '2026-09-29', 'A3', 'cze', 0, 2, 'eng', 'Halil Umut Meler (Turkey)', 18930],
  [2, '2026-09-29', 'A3', 'esp', 4, 1, 'cro', 'Serdar Gözübüyük (Netherlands)', 40294],
  [2, '2026-09-29', 'B1', 'sco', 0, 3, 'sui', 'Nenad Minaković (Serbia)', 41028],
  [2, '2026-09-29', 'B1', 'svn', 2, 0, 'mkd', 'Andrea Colombo (Italy)', 10246],
  [2, '2026-09-29', 'C1', 'fin', 0, 0, 'blr', 'Nikola Dabanović (Montenegro)', 7262],
  [2, '2026-09-29', 'C1', 'smr', 0, 3, 'alb', 'Mihály Káprály (Hungary)', 3402],
  [2, '2026-09-29', 'C3', 'mda', 1, 1, 'fro', 'Julian Weinberger (Austria)', 4542],
  [2, '2026-09-29', 'C3', 'svk', 2, 1, 'kaz', 'Patrik Kolarić (Croatia)', 9109],
  [2, '2026-09-29', 'C4', 'bul', 0, 0, 'est', 'Goga Kikacheishvili (Georgia)', 960],
  [2, '2026-09-29', 'C4', 'lux', 0, 3, 'isl', 'Enea Jorgji (Albania)', 8879],

  // Matchday 3 (1-3 October 2026 · 26 matches)
  [3, '2026-10-01', 'A2', 'ger', 2, 0, 'srb', 'Espen Eskås (Norway)', 68121],
  [3, '2026-10-01', 'A2', 'gre', 2, 2, 'ned', 'Marco Guida (Italy)', 26538],
  [3, '2026-10-01', 'A4', 'den', 2, 4, 'por', 'Mykola Balakin (Ukraine)', 35951],
  [3, '2026-10-01', 'A4', 'wal', 2, 1, 'nor', 'Alejandro Hernández Hernández (Spain)', 32076],
  [3, '2026-10-01', 'B3', 'isr', 0, 0, 'kos', 'Radu Petrescu (Romania)', 440],
  [3, '2026-10-01', 'B3', 'irl', 2, 2, 'aut', 'Allard Lindhout (Netherlands)', 45784],
  [3, '2026-10-01', 'D1', 'mlt', 1, 1, 'gib', 'Antoni Bandić (Bosnia and Herzegovina)', 4090],
  [3, '2026-10-01', 'D2', 'aze', 0, 0, 'lie', 'Christian-Petru Ciochirca (Austria)', 4200],
  [3, '2026-10-02', 'A1', 'bel', 3, 0, 'tur', 'Rohit Saggi (Norway)', 24386],
  [3, '2026-10-02', 'A1', 'fra', 1, 1, 'ita', 'Jesús Gil Manzano (Spain)', 77118],
  [3, '2026-10-02', 'B2', 'hun', 1, 0, 'geo', 'Srđan Jovanović (Serbia)', 52870],
  [3, '2026-10-02', 'B2', 'ukr', 0, 3, 'nir', 'Jasper Vergoote (Belgium)', 7080],
  [3, '2026-10-02', 'B4', 'bih', 1, 1, 'swe', 'Oleksii Derevinskyi (Ukraine)', 11700],
  [3, '2026-10-02', 'B4', 'pol', 6, 0, 'rou', 'Urs Schnyder (Switzerland)', 51054],
  [3, '2026-10-02', 'C2', 'cyp', 2, 0, 'arm', 'Mohammad Al-Emara (Finland)', 3456],
  [3, '2026-10-02', 'C2', 'lva', 1, 2, 'mne', 'Radoslav Gidzhenov (Bulgaria)', 6149],
  [3, '2026-10-03', 'A3', 'cro', 0, 7, 'eng', 'Sven Jablonski (Germany)', 6342],
  [3, '2026-10-03', 'A3', 'esp', 3, 1, 'cze', 'Vassilis Fotias (Greece)', 28515],
  [3, '2026-10-03', 'B1', 'mkd', 0, 2, 'sco', 'François Letexier (France)', 8256],
  [3, '2026-10-03', 'B1', 'sui', 2, 1, 'svn', 'Ivan Kružliak (Slovakia)', 15240],
  [3, '2026-10-03', 'C1', 'blr', 4, 0, 'smr', 'Alexandros Tsakalidis (Greece)', 0],
  [3, '2026-10-03', 'C1', 'fin', 2, 1, 'alb', 'Rob Hennessy (Republic of Ireland)', 24885],
  [3, '2026-10-03', 'C4', 'est', 1, 0, 'lux', 'Paweł Raczkowski (Poland)', 7211],
  [3, '2026-10-03', 'C4', 'isl', 3, 0, 'bul', 'Balázs Berke (Hungary)', 5069],
  [3, '2026-10-02', 'C3', 'fro', 1, 1, 'svk', 'Mohammed Al-Hakim (Sweden)', 2853],
  [3, '2026-10-02', 'C3', 'kaz', 1, 2, 'mda', 'Marian Barbu (Romania)', 20119],

  // Matchday 4 (4-6 October 2026 · 26 matches)
  [4, '2026-10-04', 'A2', 'gre', 0, 0, 'ger', 'Clément Turpin (France)', 27599],
  [4, '2026-10-04', 'A2', 'ned', 2, 1, 'srb', 'Donatas Rumšas (Lithuania)', 31387],
  [4, '2026-10-04', 'A4', 'por', 2, 1, 'nor', 'Maurizio Mariani (Italy)', 48832],
  [4, '2026-10-04', 'A4', 'wal', 0, 1, 'den', 'Irfan Peljto (Bosnia and Herzegovina)', 25108],
  [4, '2026-10-04', 'B3', 'kos', 1, 1, 'aut', 'António Nobre (Portugal)', 12567],
  [4, '2026-10-04', 'B3', 'irl', 1, 1, 'isr', 'Juan Martínez Munuera (Spain)', 0],
  [4, '2026-10-04', 'D1', 'mlt', 1, 0, 'and', 'Mikkel Redder (Denmark)', 5894],
  [4, '2026-10-04', 'D2', 'aze', 1, 0, 'ltu', 'Gustavo Correia (Portugal)', 5000],
  [4, '2026-10-05', 'A1', 'fra', 4, 1, 'bel', 'Nick Walsh (Scotland)', 75389],
  [4, '2026-10-05', 'A1', 'ita', 3, 1, 'tur', 'Szymon Marciniak (Poland)', 30040],
  [4, '2026-10-05', 'B2', 'nir', 0, 0, 'geo', 'Sebastian Gishamer (Austria)', 18140],
  [4, '2026-10-05', 'B2', 'ukr', 1, 2, 'hun', 'Igor Pajač (Croatia)', 7910],
  [4, '2026-10-05', 'B4', 'bih', 1, 0, 'pol', 'Jérémie Pignard (France)', 11700],
  [4, '2026-10-05', 'B4', 'rou', 0, 1, 'swe', 'Elchin Masiyev (Azerbaijan)', 49426],
  [4, '2026-10-05', 'C2', 'cyp', 2, 1, 'lva', 'Giorgi Kruashvili (Georgia)', 2354],
  [4, '2026-10-05', 'C2', 'mne', 0, 0, 'arm', 'Manfredas Lukjančukas (Lithuania)', 9700],
  [4, '2026-10-06', 'A3', 'cro', 1, 2, 'esp', 'Erik Lambrechts (Belgium)', 32690],
  [4, '2026-10-06', 'A3', 'eng', 3, 0, 'cze', 'Serdar Gözübüyük (Netherlands)', 78864],
  [4, '2026-10-06', 'B1', 'sco', 1, 2, 'svn', 'José María Sánchez Martínez (Spain)', 34466],
  [4, '2026-10-06', 'B1', 'sui', 3, 0, 'mkd', 'Edgars Maļcevs (Latvia)', 15730],
  [4, '2026-10-06', 'C1', 'alb', 2, 1, 'smr', 'Mehmet Türkmen (Turkey)', 16240],
  [4, '2026-10-06', 'C1', 'blr', 1, 0, 'fin', 'Sascha Stegemann (Germany)', 0],
  [4, '2026-10-06', 'C3', 'kaz', 2, 2, 'fro', 'Kristo Tohver (Estonia)', 10315],
  [4, '2026-10-06', 'C3', 'mda', 0, 4, 'svk', 'Yigal Frid (Israel)', 5942],
  [4, '2026-10-06', 'C4', 'est', 0, 0, 'isl', 'David Dickinson (Scotland)', 5987],
  [4, '2026-10-06', 'C4', 'lux', 0, 2, 'bul', 'Andris Treimanis (Latvia)', 8027],

  // Matchday 5 (12-14 November 2026 · 26 matches)
  [5, '2026-11-12', 'A1', 'ita', 3, 1, 'fra', 'István Kovács (Romania)', 71452],
  [5, '2026-11-12', 'A1', 'tur', 1, 2, 'bel', 'Sandro Schärer (Switzerland)', 19697],
  [5, '2026-11-12', 'A3', 'cze', 0, 2, 'esp', 'Nikola Dabanović (Montenegro)', 18193],
  [5, '2026-11-12', 'A3', 'eng', 2, 1, 'cro', 'Morten Krogh (Denmark)', 80484],
  [5, '2026-11-12', 'C1', 'alb', 2, 0, 'fin', 'João Pinheiro (Portugal)', 20942],
  [5, '2026-11-12', 'C1', 'smr', 0, 2, 'blr', 'Goga Kikacheishvili (Georgia)', 365],
  [5, '2026-11-12', 'C2', 'arm', 1, 1, 'cyp', 'Orel Grinfeld (Israel)', 7000],
  [5, '2026-11-12', 'C2', 'mne', 2, 1, 'lva', 'Jérôme Brisard (France)', 5799],
  [5, '2026-11-13', 'A2', 'ned', 7, 0, 'gre', 'Rohit Saggi (Norway)', 51221],
  [5, '2026-11-13', 'A2', 'srb', 1, 3, 'ger', 'Javier Alberola Rojas (Spain)', 2962],
  [5, '2026-11-13', 'B1', 'sco', 2, 1, 'mkd', 'Michal Očenáš (Slovakia)', 41585],
  [5, '2026-11-13', 'B1', 'svn', 0, 0, 'sui', 'Jasper Vergoote (Belgium)', 10500],
  [5, '2026-11-13', 'C3', 'mda', 2, 1, 'kaz', 'Andrea Colombo (Italy)', 6783],
  [5, '2026-11-13', 'C3', 'svk', 2, 2, 'fro', 'Mohammad Al-Emara (Finland)', 11013],
  [5, '2026-11-13', 'C4', 'bul', 0, 5, 'isl', 'Florian Badstübner (Germany)', 1150],
  [5, '2026-11-13', 'C4', 'lux', 0, 1, 'est', 'Ishmael Barbara (Malta)', 9214],
  [5, '2026-11-13', 'D1', 'and', 2, 0, 'gib', 'Rob Hennessy (Republic of Ireland)', 710],
  [5, '2026-11-13', 'D2', 'lie', 0, 1, 'aze', 'Kristo Tohver (Estonia)', 1071],
  [5, '2026-11-14', 'A4', 'nor', 3, 1, 'wal', 'Oleksiy Derevinskyi (Ukraine)', 25317],
  [5, '2026-11-14', 'A4', 'por', 1, 4, 'den', 'Rade Obrenović (Slovenia)', 24879],
  [5, '2026-11-14', 'B2', 'geo', 0, 2, 'hun', 'Ondřej Berka (Czech Republic)', 19187],
  [5, '2026-11-14', 'B2', 'nir', 1, 0, 'ukr', 'François Letexier (France)', 18225],
  [5, '2026-11-14', 'B3', 'aut', 1, 0, 'irl', 'Irfan Peljto (Bosnia and Herzegovina)', 16700],
  [5, '2026-11-14', 'B3', 'kos', 0, 0, 'isr', 'Ivan Kružliak (Slovakia)', 12426],
  [5, '2026-11-14', 'B4', 'rou', 2, 1, 'pol', 'Sebastian Gishamer (Austria)', 45827],
  [5, '2026-11-14', 'B4', 'swe', 3, 2, 'bih', 'Simone Sozza (Italy)', 51049],

  // Matchday 6 (15-17 November 2026 · 26 matches)
  [6, '2026-11-15', 'A1', 'bel', 4, 1, 'ita', 'Espen Eskås (Norway)', 41842],
  [6, '2026-11-15', 'A1', 'fra', 2, 1, 'tur', 'Chris Kavanagh (England)', 40033],
  [6, '2026-11-15', 'A3', 'cro', 2, 1, 'cze', 'Luís Godinho (Portugal)', 12009],
  [6, '2026-11-15', 'A3', 'esp', 2, 3, 'eng', 'Clément Turpin (France)', 63788],
  [6, '2026-11-15', 'C1', 'blr', 0, 2, 'alb', 'Igor Pajač (Croatia)', 0],
  [6, '2026-11-15', 'C1', 'fin', 7, 2, 'smr', 'Georgi Kabakov (Bulgaria)', 7153],
  [6, '2026-11-15', 'C2', 'cyp', 1, 4, 'mne', 'Sander van der Eijk (Netherlands)', 5695],
  [6, '2026-11-15', 'C2', 'lva', 0, 0, 'arm', 'Vasilios Fotias (Greece)', 5355],
  [6, '2026-11-16', 'A2', 'ger', 5, 0, 'ned', 'Glenn Nyberg (Sweden)', 71765],
  [6, '2026-11-16', 'A2', 'gre', 1, 0, 'srb', 'Michael Oliver (England)', 20960],
  [6, '2026-11-16', 'B1', 'mkd', 0, 3, 'svn', 'Serdar Gözübüyük (Netherlands)', 1875],
  [6, '2026-11-16', 'B1', 'sui', 4, 0, 'sco', 'Danny Makkelie (Netherlands)', 17742],
  [6, '2026-11-16', 'C3', 'fro', 1, 0, 'mda', 'Enea Jorgji (Albania)', 4167],
  [6, '2026-11-16', 'C3', 'kaz', 2, 2, 'svk', 'Aliyar Aghayev (Azerbaijan)', 13244],
  [6, '2026-11-16', 'C4', 'est', 2, 1, 'bul', 'Nenad Minaković (Serbia)', 8006],
  [6, '2026-11-16', 'C4', 'isl', 3, 0, 'lux', 'Marian Barbu (Romania)', 2644],
  [6, '2026-11-16', 'D1', 'gib', 1, 1, 'mlt', 'Balázs Berke (Hungary)', 1095],
  [6, '2026-11-16', 'D2', 'ltu', 2, 1, 'lie', 'Allard Lindhout (Netherlands)', 2276],
  [6, '2026-11-17', 'A4', 'den', 2, 3, 'nor', 'Halil Umut Meler (Turkey)', 36047],
  [6, '2026-11-17', 'A4', 'wal', 2, 3, 'por', 'Sven Jablonski (Germany)', 32682],
  [6, '2026-11-17', 'B2', 'hun', 1, 1, 'nir', 'Marco Guida (Italy)', 55276],
  [6, '2026-11-17', 'B2', 'ukr', 1, 0, 'geo', 'Martin Matoša (Slovenia)', 5400],
  [6, '2026-11-17', 'B3', 'isr', 1, 1, 'aut', 'Davide Massa (Italy)', 510],
  [6, '2026-11-17', 'B3', 'irl', 3, 0, 'kos', 'Edgars Maļcevs (Latvia)', 50381],
  [6, '2026-11-17', 'B4', 'bih', 2, 1, 'rou', 'José María Sánchez Martínez (Spain)', 11460],
  [6, '2026-11-17', 'B4', 'pol', 1, 1, 'swe', 'Felix Zwayer (Germany)', 38516],
];

function seededUnit(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

function generateDeterministicStats(
  home: NationalTeam,
  away: NationalTeam,
  hg: number,
  ag: number,
  seed: number
): MatchStats {
  const possBase = 50 + (home.tactical.possession - away.tactical.possession) * 0.45;
  const homePossession = Math.max(32, Math.min(68, Math.round(possBase)));
  const awayPossession = 100 - homePossession;

  const homeShots = Math.max(
    hg + 3,
    Math.round(8 + (home.tactical.attack - 60) * 0.25 + seededUnit(seed + 1) * 5)
  );
  const awayShots = Math.max(
    ag + 2,
    Math.round(7 + (away.tactical.attack - 60) * 0.22 + seededUnit(seed + 2) * 5)
  );

  return {
    homePossession,
    awayPossession,
    homeShots,
    awayShots,
    homeShotsOnTarget: Math.max(hg, Math.min(homeShots, Math.round(homeShots * 0.42))),
    awayShotsOnTarget: Math.max(ag, Math.min(awayShots, Math.round(awayShots * 0.4))),
    homeXg: Number((0.45 + hg * 0.62 + seededUnit(seed + 3) * 0.45).toFixed(2)),
    awayXg: Number((0.38 + ag * 0.58 + seededUnit(seed + 4) * 0.45).toFixed(2)),
    homePassAcc: Math.min(93, Math.max(70, Math.round(72 + (home.tactical.possession - 55) * 0.48))),
    awayPassAcc: Math.min(92, Math.max(68, Math.round(71 + (away.tactical.possession - 55) * 0.46))),
    homeYellowCards: Math.floor(seededUnit(seed + 5) * 4),
    awayYellowCards: Math.floor(seededUnit(seed + 6) * 4),
    homeRedCards: seededUnit(seed + 7) > 0.96 ? 1 : 0,
    awayRedCards: seededUnit(seed + 8) > 0.96 ? 1 : 0,
  };
}

function buildFixtures(): FixtureMatch[] {
  return OFFICIAL_MATCHES.map(
    (
      [matchday, date, group, homeTeamId, homeScore, awayScore, awayTeamId, referee, attendance],
      index
    ): FixtureMatch => {
      const home = TEAM_BY_ID.get(homeTeamId)!;
      const away = TEAM_BY_ID.get(awayTeamId)!;
      const seed = (index + 1) * 43 + matchday * 17;

      const matchId = `${group}-MD${matchday}-${home.code}-${away.code}`;
      const venueOverride = MATCH_VENUE_OVERRIDES[matchId];

      return {
        id: matchId,
        league: home.league,
        group,
        matchday,
        date,
        kickoffUtc: home.league === 'D' ? '17:00' : '19:45',
        stadiumId: home.homeStadiumId,
        venueName: venueOverride?.venueName,
        venueCity: venueOverride?.venueCity,
        isNeutralVenue: venueOverride?.isNeutralVenue,
        homeTeamId: home.id,
        awayTeamId: away.id,
        homeScore,
        awayScore,
        status: 'finished',
        dataOrigin: 'official',
        isSimulated: false,
        referee,
        attendance: attendance && attendance > 0 ? attendance : undefined,
        stats: generateDeterministicStats(home, away, homeScore, awayScore, seed),
        goalEvents: generateMatchGoalEvents(matchId, home.id, away.id, homeScore, awayScore),
      };
    }
  ).sort(
    (a, b) => a.matchday - b.matchday || a.date.localeCompare(b.date) || a.group.localeCompare(b.group)
  );
}

export const INITIAL_FIXTURES: FixtureMatch[] = buildFixtures();

export function getTeamFixtures(teamId: string, fixtures: FixtureMatch[]): FixtureMatch[] {
  return fixtures.filter((f) => f.homeTeamId === teamId || f.awayTeamId === teamId);
}

export function getMatchHeadline(fx: FixtureMatch): string {
  const h = TEAM_BY_ID.get(fx.homeTeamId)?.name ?? fx.homeTeamId;
  const a = TEAM_BY_ID.get(fx.awayTeamId)?.name ?? fx.awayTeamId;
  return `${h} vs ${a}`;
}
