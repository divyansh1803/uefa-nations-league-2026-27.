import { GroupId, LeagueId, NationalTeam } from '../types/competition';
import { NATIONAL_TEAMS } from './nationalTeams';
import { STADIUM_BY_ID } from './stadiums';
import { getPersonPortraitUrl } from './portraitRegistry';
import { getNationalCaptain } from './nationalCaptains';
import { getNationalTeamColors } from './nationalTeamColors';
import { projectEuropePoint } from '../engine/geoUtils';

export interface NationalMapCoordinate {
  teamId: string;
  city: string;
  homeVenueName: string;
  lat: number;
  lon: number;
}

/**
 * Verified national home football venues & capital coordinates for all 54 UEFA associations
 * participating in the 2026–27 UEFA Nations League.
 */
export const ALL_54_NATION_COORDINATES: NationalMapCoordinate[] = [
  // League A
  { teamId: 'fra', city: 'Saint-Denis (Paris)', homeVenueName: 'Stade de France', lat: 48.9245, lon: 2.3602 },
  { teamId: 'ita', city: 'Milan / Rome', homeVenueName: 'Stadio Giuseppe Meazza', lat: 45.4781, lon: 9.124 },
  { teamId: 'bel', city: 'Brussels', homeVenueName: 'King Baudouin Stadium', lat: 50.8957, lon: 4.3341 },
  { teamId: 'tur', city: 'Istanbul / Ankara', homeVenueName: 'Atatürk Olympic Stadium', lat: 41.0745, lon: 28.7657 },
  { teamId: 'ger', city: 'Munich / Berlin', homeVenueName: 'Munich Football Arena', lat: 48.2188, lon: 11.6247 },
  { teamId: 'ned', city: 'Amsterdam', homeVenueName: 'Johan Cruijff ArenA', lat: 52.3144, lon: 4.9419 },
  { teamId: 'srb', city: 'Belgrade', homeVenueName: 'Stadion Rajko Mitić', lat: 44.7832, lon: 20.4649 },
  { teamId: 'gre', city: 'Piraeus (Athens)', homeVenueName: 'Georgios Karaiskakis Stadium', lat: 37.9464, lon: 23.6644 },
  { teamId: 'esp', city: 'Madrid / Seville', homeVenueName: 'Estadio Santiago Bernabéu', lat: 40.453, lon: -3.6883 },
  { teamId: 'cro', city: 'Zagreb', homeVenueName: 'Stadion Maksimir', lat: 45.8188, lon: 16.0179 },
  { teamId: 'eng', city: 'London', homeVenueName: 'Wembley Stadium', lat: 51.556, lon: -0.2796 },
  { teamId: 'cze', city: 'Prague', homeVenueName: 'Fortuna Arena', lat: 50.0676, lon: 14.4719 },
  { teamId: 'por', city: 'Lisbon', homeVenueName: 'Estádio da Luz', lat: 38.7527, lon: -9.1847 },
  { teamId: 'den', city: 'Copenhagen', homeVenueName: 'Parken Stadium', lat: 55.7027, lon: 12.5723 },
  { teamId: 'nor', city: 'Oslo', homeVenueName: 'Ullevaal Stadion', lat: 59.949, lon: 10.7343 },
  { teamId: 'wal', city: 'Cardiff', homeVenueName: 'Cardiff City Stadium', lat: 51.4728, lon: -3.2031 },

  // League B
  { teamId: 'sco', city: 'Glasgow', homeVenueName: 'Hampden Park', lat: 55.8258, lon: -4.252 },
  { teamId: 'sui', city: 'Basel / Bern', homeVenueName: 'St. Jakob-Park', lat: 47.5416, lon: 7.62 },
  { teamId: 'svn', city: 'Ljubljana', homeVenueName: 'Stadion Stožice', lat: 46.0804, lon: 14.5243 },
  { teamId: 'mkd', city: 'Skopje', homeVenueName: 'Toše Proeski Arena', lat: 42.0056, lon: 21.4254 },
  { teamId: 'hun', city: 'Budapest', homeVenueName: 'Puskás Aréna', lat: 47.5032, lon: 19.0981 },
  { teamId: 'ukr', city: 'Kyiv (Neutral UNL Host)', homeVenueName: 'NSC Olimpiyskiy / Budapest Host', lat: 50.4334, lon: 30.5218 },
  { teamId: 'geo', city: 'Tbilisi', homeVenueName: 'Boris Paichadze Dinamo Arena', lat: 41.723, lon: 44.7897 },
  { teamId: 'nir', city: 'Belfast', homeVenueName: 'Windsor Park', lat: 54.5827, lon: -5.9553 },
  { teamId: 'isr', city: 'Tel Aviv / Jerusalem', homeVenueName: 'Bloomfield Stadium', lat: 32.0518, lon: 34.7615 },
  { teamId: 'aut', city: 'Vienna', homeVenueName: 'Ernst-Happel-Stadion', lat: 48.2072, lon: 16.4209 },
  { teamId: 'irl', city: 'Dublin', homeVenueName: 'Aviva Stadium', lat: 53.3352, lon: -6.2285 },
  { teamId: 'kos', city: 'Pristina', homeVenueName: 'Fadil Vokrri Stadium', lat: 42.6629, lon: 21.157 },
  { teamId: 'pol', city: 'Warsaw', homeVenueName: 'PGE Narodowy', lat: 52.2396, lon: 21.0458 },
  { teamId: 'bih', city: 'Zenica / Sarajevo', homeVenueName: 'Stadion Bilino Polje', lat: 44.2058, lon: 17.907 },
  { teamId: 'rou', city: 'Bucharest', homeVenueName: 'Arena Națională', lat: 44.4372, lon: 26.1525 },
  { teamId: 'swe', city: 'Solna (Stockholm)', homeVenueName: 'Strawberry Arena', lat: 59.3726, lon: 18.0002 },

  // League C
  { teamId: 'alb', city: 'Tirana', homeVenueName: 'Arena Kombëtare', lat: 41.3183, lon: 19.824 },
  { teamId: 'fin', city: 'Helsinki', homeVenueName: 'Helsinki Olympic Stadium', lat: 60.1869, lon: 24.9272 },
  { teamId: 'blr', city: 'Minsk', homeVenueName: 'Dinamo National Olympic Stadium', lat: 53.8951, lon: 27.5603 },
  { teamId: 'smr', city: 'Serravalle', homeVenueName: 'San Marino Stadium', lat: 43.9715, lon: 12.4767 },
  { teamId: 'mne', city: 'Podgorica', homeVenueName: 'Podgorica City Stadium', lat: 42.4447, lon: 19.2642 },
  { teamId: 'arm', city: 'Yerevan', homeVenueName: 'Vazgen Sargsyan Republican Stadium', lat: 40.1719, lon: 44.5256 },
  { teamId: 'cyp', city: 'Nicosia / Larnaca', homeVenueName: 'GSP Stadium', lat: 35.1144, lon: 33.3627 },
  { teamId: 'lva', city: 'Riga', homeVenueName: 'Daugava Stadium', lat: 56.9547, lon: 24.159 },
  { teamId: 'kaz', city: 'Astana', homeVenueName: 'Astana Arena', lat: 51.1082, lon: 71.4027 },
  { teamId: 'svk', city: 'Bratislava', homeVenueName: 'Tehelné pole', lat: 48.1635, lon: 17.1369 },
  { teamId: 'fro', city: 'Tórshavn', homeVenueName: 'Tórsvøllur', lat: 62.0191, lon: -6.7785 },
  { teamId: 'mda', city: 'Chișinău', homeVenueName: 'Zimbru Stadium', lat: 46.9803, lon: 28.8671 },
  { teamId: 'isl', city: 'Reykjavík', homeVenueName: 'Laugardalsvöllur', lat: 64.1436, lon: -21.8794 },
  { teamId: 'bul', city: 'Sofia', homeVenueName: 'Vasil Levski National Stadium', lat: 42.6875, lon: 23.3353 },
  { teamId: 'est', city: 'Tallinn', homeVenueName: 'A. Le Coq Arena', lat: 59.4214, lon: 24.7322 },
  { teamId: 'lux', city: 'Luxembourg City', homeVenueName: 'Stade de Luxembourg', lat: 49.5766, lon: 6.1157 },

  // League D
  { teamId: 'gib', city: 'Gibraltar', homeVenueName: 'Europa Point Sports Complex', lat: 36.1128, lon: -5.3441 },
  { teamId: 'mlt', city: 'Ta’ Qali', homeVenueName: 'National Stadium Ta’ Qali', lat: 35.8947, lon: 14.4152 },
  { teamId: 'and', city: 'Andorra la Vella', homeVenueName: 'Estadi Nacional', lat: 42.5047, lon: 1.5177 },
  { teamId: 'ltu', city: 'Kaunas', homeVenueName: 'Darius and Girėnas Stadium', lat: 54.8961, lon: 23.9373 },
  { teamId: 'aze', city: 'Baku', homeVenueName: 'Tofiq Bahramov Republican Stadium', lat: 40.3976, lon: 49.8525 },
  { teamId: 'lie', city: 'Vaduz', homeVenueName: 'Rheinpark Stadion', lat: 47.1404, lon: 9.5105 },
];

export const NATION_COORDINATE_BY_ID: Map<string, NationalMapCoordinate> = new Map(
  ALL_54_NATION_COORDINATES.map((coord) => [coord.teamId, coord])
);

export interface NationalMapEntry {
  team: NationalTeam;
  lat: number;
  lon: number;
  x: number;
  y: number;
  city: string;
  homeVenueName: string;
  coachPortraitUrl: string | undefined;
  captainPortraitUrl: string | undefined;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  borderColor: string;
  gradient: string;
}

export function buildNationalMapEntries(teams: NationalTeam[] = NATIONAL_TEAMS): NationalMapEntry[] {
  return teams
    .map((team) => {
      const coord = NATION_COORDINATE_BY_ID.get(team.id);
      const stadium = STADIUM_BY_ID.get(team.homeStadiumId);
      const lat = coord?.lat ?? stadium?.lat ?? 48.5;
      const lon = coord?.lon ?? stadium?.lon ?? 12.0;
      const { x, y } = projectEuropePoint(lat, lon);
      const colors = getNationalTeamColors(team.id);

      return {
        team,
        lat,
        lon,
        x,
        y,
        city: coord?.city ?? stadium?.city ?? team.name,
        homeVenueName: stadium?.name ?? coord?.homeVenueName ?? `${team.name} National Stadium`,
        coachPortraitUrl: getPersonPortraitUrl(team.manager),
        captainPortraitUrl: (() => {
          const cap = getNationalCaptain(team.id)?.captain;
          return cap ? getPersonPortraitUrl(cap) : undefined;
        })(),
        primaryColor: colors.primary,
        secondaryColor: colors.secondary,
        accentColor: colors.accent,
        borderColor: colors.border,
        gradient: colors.gradient,
      };
    });
}

export interface MapFilterOptions {
  league: 'ALL' | LeagueId;
  group: 'ALL' | GroupId;
  countryQuery: string;
  coachQuery: string;
}

export function filterNationalMapEntries(
  entries: NationalMapEntry[],
  filters: MapFilterOptions
): NationalMapEntry[] {
  const cq = filters.countryQuery.trim().toLowerCase();
  const hq = filters.coachQuery.trim().toLowerCase();

  return entries.filter((entry) => {
    if (filters.league !== 'ALL' && entry.team.league !== filters.league) return false;
    if (filters.group !== 'ALL' && entry.team.group !== filters.group) return false;
    if (
      cq &&
      !entry.team.name.toLowerCase().includes(cq) &&
      !entry.team.code.toLowerCase().includes(cq) &&
      !entry.city.toLowerCase().includes(cq)
    ) {
      return false;
    }
    if (hq && !entry.team.manager.toLowerCase().includes(hq)) return false;
    return true;
  });
}

export interface NationalMapCluster {
  id: string;
  x: number;
  y: number;
  entries: NationalMapEntry[];
}

/**
 * Spatial clustering algorithm for dense European nations:
 * merges markers closer than `thresholdPx` in screen-scaled SVG pixels
 * so crowded regions remain readable until the user zooms in or clicks a cluster.
 */
export function clusterNationalMapNodes(
  entries: NationalMapEntry[],
  zoom: number,
  thresholdPx = 28
): NationalMapCluster[] {
  if (zoom >= 1.9) {
    return entries.map((entry) => ({
      id: entry.team.id,
      x: entry.x,
      y: entry.y,
      entries: [entry],
    }));
  }

  const effectiveRadius = thresholdPx / Math.max(1, zoom);
  const visited = new Set<string>();
  const clusters: NationalMapCluster[] = [];

  for (const seed of entries) {
    if (visited.has(seed.team.id)) continue;
    visited.add(seed.team.id);

    const group: NationalMapEntry[] = [seed];
    for (const candidate of entries) {
      if (visited.has(candidate.team.id)) continue;
      const dist = Math.hypot(seed.x - candidate.x, seed.y - candidate.y);
      if (dist <= effectiveRadius) {
        visited.add(candidate.team.id);
        group.push(candidate);
      }
    }

    const avgX = group.reduce((s, item) => s + item.x, 0) / group.length;
    const avgY = group.reduce((s, item) => s + item.y, 0) / group.length;

    clusters.push({
      id: group.map((g) => g.team.id).join('+'),
      x: avgX,
      y: avgY,
      entries: group,
    });
  }

  return clusters;
}
