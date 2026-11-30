import { geoCentroid, geoGraticule10, geoPath } from 'd3';
import { feature, mesh } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type {
  Feature,
  FeatureCollection,
  GeoJsonProperties,
  Geometry,
  MultiLineString,
  MultiPolygon,
  Polygon,
  Position,
} from 'geojson';
import countriesAtlas from 'world-atlas/countries-50m.json';
import { europeConicProjection } from '../engine/geoUtils';

interface CountryProps {
  name?: string;
}

const ISO_OR_NAME_TO_TEAM_IDS: Record<string, string[]> = {
  '008': ['alb'], // Albania
  '020': ['and'], // Andorra
  '040': ['aut'], // Austria
  '051': ['arm'], // Armenia
  '031': ['aze'], // Azerbaijan
  '056': ['bel'], // Belgium
  '070': ['bih'], // Bosnia and Herz.
  '100': ['bul'], // Bulgaria
  '112': ['blr'], // Belarus
  '191': ['cro'], // Croatia
  '196': ['cyp'], // Cyprus
  '203': ['cze'], // Czechia
  '208': ['den'], // Denmark
  '233': ['est'], // Estonia
  '234': ['fro'], // Faroe Is.
  '246': ['fin'], // Finland
  '250': ['fra'], // France
  '268': ['geo'], // Georgia
  '276': ['ger'], // Germany
  '300': ['gre'], // Greece
  '348': ['hun'], // Hungary
  '352': ['isl'], // Iceland
  '372': ['irl'], // Ireland
  '376': ['isr'], // Israel
  '380': ['ita'], // Italy
  '398': ['kaz'], // Kazakhstan
  '428': ['lva'], // Latvia
  '438': ['lie'], // Liechtenstein
  '440': ['ltu'], // Lithuania
  '442': ['lux'], // Luxembourg
  '470': ['mlt'], // Malta
  '498': ['mda'], // Moldova
  '499': ['mne'], // Montenegro
  '528': ['ned'], // Netherlands
  '578': ['nor'], // Norway
  '616': ['pol'], // Poland
  '620': ['por'], // Portugal
  '642': ['rou'], // Romania
  '674': ['smr'], // San Marino
  '688': ['srb'], // Serbia
  '703': ['svk'], // Slovakia
  '705': ['svn'], // Slovenia
  '724': ['esp'], // Spain
  '752': ['swe'], // Sweden
  '756': ['sui'], // Switzerland
  '792': ['tur'], // Turkey
  '804': ['ukr'], // Ukraine
  '807': ['mkd'], // North Macedonia
  '826': ['eng', 'sco', 'wal', 'nir'], // United Kingdom -> Split into Home Nations below
  name_Kosovo: ['kos'],
};

const EXTRA_CONTEXT_ISO = new Set([
  '012', // Algeria
  '400', // Jordan
  '414', // Kuwait
  '422', // Lebanon
  '434', // Libya
  '504', // Morocco
  '643', // Russia (context neighbor)
  '760', // Syria
  '788', // Tunisia
  '818', // Egypt
  '831', // Guernsey
  '832', // Jersey
  '833', // Isle of Man
  '860', // Uzbekistan
  '795', // Turkmenistan
  '364', // Iran
  '368', // Iraq
  '682', // Saudi Arabia
]);

/**
 * Geographic border polylines used to subdivide Great Britain (Natural Earth 50m ISO 826)
 * into England, Scotland, and Wales with zero gaps or overlaps.
 */
const WALES_ENGLAND_INTERIOR_WAYPOINTS: Position[] = [
  [-2.94, 53.17], // Saltney / Chester border
  [-2.85, 53.04], // River Dee / Holt-Farndon
  [-2.83, 52.96], // Bangor-on-Dee
  [-3.04, 52.89], // Chirk / Oswestry border
  [-3.07, 52.71], // Llanymynech
  [-3.03, 52.53], // Montgomery / Church Stoke
  [-3.04, 52.35], // Knighton / Offa's Dyke
  [-2.99, 52.18], // Presteigne / Kington
  [-3.12, 52.07], // Hay-on-Wye
  [-3.01, 51.90], // Black Mountains / Llanthony
  [-2.74, 51.82], // Monmouth
  [-2.69, 51.72], // Lower Wye Valley / Tintern
];

const SCOTLAND_ENGLAND_INTERIOR_WAYPOINTS: Position[] = [
  [-2.07, 55.76], // River Tweed west of Berwick
  [-2.24, 55.66], // Coldstream
  [-2.20, 55.54], // Cheviot Hills / Kirk Yetholm
  [-2.42, 55.34], // Carter Bar
  [-2.75, 55.18], // Kershopefoot / Liddesdale
  [-2.95, 55.02], // Longtown / River Sark
  [-3.06, 54.99], // Gretna
];

function findClosestVertexIndex(ring: Position[], targetLon: number, targetLat: number): number {
  let bestIdx = 0;
  let bestDist = Infinity;
  for (let i = 0; i < ring.length; i++) {
    const dx = ring[i][0] - targetLon;
    const dy = ring[i][1] - targetLat;
    const d = dx * dx + dy * dy;
    if (d < bestDist) {
      bestDist = d;
      bestIdx = i;
    }
  }
  return bestIdx;
}

function getRingCentroidApprox(ring: Position[]): [number, number] {
  let sumLon = 0;
  let sumLat = 0;
  for (const pt of ring) {
    sumLon += pt[0];
    sumLat += pt[1];
  }
  return [sumLon / ring.length, sumLat / ring.length];
}

export interface SplitUkResult {
  territories: Array<{
    key: string;
    name: string;
    teamIds: string[];
    feature: Feature<Polygon | MultiPolygon, CountryProps>;
  }>;
  internalBorders: MultiLineString;
}

/**
 * Splits ISO 826 (United Kingdom) from Natural Earth 50m into separate
 * Scotland, England, Wales, and Northern Ireland GeoJSON features while
 * preserving exact coastal geometry and shared land borders.
 */
export function splitUnitedKingdomFeature(
  ukFeature: Feature<Geometry, GeoJsonProperties>
): SplitUkResult | null {
  const geom = ukFeature.geometry;
  if (!geom || geom.type !== 'MultiPolygon') return null;

  const polys = geom.coordinates;
  // Locate mainland Great Britain polygon (largest ring)
  let gbIdx = 0;
  for (let i = 1; i < polys.length; i++) {
    if (polys[i][0].length > polys[gbIdx][0].length) {
      gbIdx = i;
    }
  }
  const gbRing = polys[gbIdx][0];
  if (gbRing.length < 200) return null;

  // Locate coastal border anchors dynamically around GB coastline
  const wyeIdx = 0; // [-2.6694, 51.6224] Severn / Wye mouth
  const deeIdx = findClosestVertexIndex(gbRing, -3.098, 53.259); // Dee Estuary
  const solwayIdx = findClosestVertexIndex(gbRing, -3.037, 54.954); // Solway Firth
  const berwickIdx = findClosestVertexIndex(gbRing, -2.018, 55.808); // Berwick-upon-Tweed

  if (!(wyeIdx < deeIdx && deeIdx < solwayIdx && solwayIdx < berwickIdx)) {
    return null;
  }

  const walesEnglandBorderNtoS: Position[] = [
    gbRing[deeIdx],
    ...WALES_ENGLAND_INTERIOR_WAYPOINTS,
    gbRing[wyeIdx],
  ];
  const scotlandEnglandBorderEtoW: Position[] = [
    gbRing[berwickIdx],
    ...SCOTLAND_ENGLAND_INTERIOR_WAYPOINTS,
    gbRing[solwayIdx],
  ];

  // Closed clockwise coastal+border rings matching Natural Earth d3-geo winding
  const walesMainRing: Position[] = [
    ...gbRing.slice(wyeIdx, deeIdx + 1),
    ...walesEnglandBorderNtoS.slice(1),
  ];
  const scotlandMainRing: Position[] = [
    ...gbRing.slice(solwayIdx, berwickIdx + 1),
    ...scotlandEnglandBorderEtoW.slice(1),
  ];
  const englandMainRing: Position[] = [
    ...gbRing.slice(deeIdx, solwayIdx + 1),
    ...[...scotlandEnglandBorderEtoW].reverse().slice(1),
    ...gbRing.slice(berwickIdx + 1),
    ...[...walesEnglandBorderNtoS].reverse().slice(1),
  ];

  const walesPolys: Position[][][] = [[walesMainRing]];
  const scotlandPolys: Position[][][] = [[scotlandMainRing]];
  const englandPolys: Position[][][] = [[englandMainRing]];
  const nirPolys: Position[][][] = [];

  for (let i = 0; i < polys.length; i++) {
    if (i === gbIdx) continue;
    const poly = polys[i];
    const [cLon, cLat] = getRingCentroidApprox(poly[0]);

    if (cLon < -5.3 && cLat >= 53.9 && cLat <= 55.4) {
      nirPolys.push(poly);
    } else if (cLon >= -4.8 && cLon <= -3.9 && cLat >= 53.0 && cLat <= 53.5) {
      // Anglesey
      walesPolys.push(poly);
    } else if (cLat >= 55.4) {
      // Hebrides, Orkney, Shetland, Arran, Islay, Mull, Skye
      scotlandPolys.push(poly);
    } else {
      // Isle of Wight & English coastal islands
      englandPolys.push(poly);
    }
  }

  const makeFeature = (
    name: string,
    coords: Position[][][]
  ): Feature<Polygon | MultiPolygon, CountryProps> => ({
    type: 'Feature',
    properties: { name },
    geometry:
      coords.length === 1
        ? { type: 'Polygon', coordinates: coords[0] }
        : { type: 'MultiPolygon', coordinates: coords },
  });

  const territories: SplitUkResult['territories'] = [
    {
      key: '826-sco',
      name: 'Scotland',
      teamIds: ['sco'],
      feature: makeFeature('Scotland', scotlandPolys),
    },
    {
      key: '826-eng',
      name: 'England',
      teamIds: ['eng'],
      feature: makeFeature('England', englandPolys),
    },
    {
      key: '826-wal',
      name: 'Wales',
      teamIds: ['wal'],
      feature: makeFeature('Wales', walesPolys),
    },
  ];

  if (nirPolys.length > 0) {
    territories.push({
      key: '826-nir',
      name: 'Northern Ireland',
      teamIds: ['nir'],
      feature: makeFeature('Northern Ireland', nirPolys),
    });
  }

  return {
    territories,
    internalBorders: {
      type: 'MultiLineString',
      coordinates: [scotlandEnglandBorderEtoW, walesEnglandBorderNtoS],
    },
  };
}

function isRingInUefaWindow(ring: number[][]): boolean {
  if (!ring || ring.length === 0) return false;
  let sumLon = 0;
  let sumLat = 0;
  for (const pt of ring) {
    sumLon += pt[0];
    sumLat += pt[1];
  }
  const lon = sumLon / ring.length;
  const lat = sumLat / ring.length;
  return lon >= -28 && lon <= 84 && lat >= 27 && lat <= 73;
}

function clipFeatureToEuropeRegion(
  f: Feature<Geometry, CountryProps>
): Feature<Geometry, CountryProps> | null {
  const geom = f.geometry;
  if (!geom) return null;

  if (geom.type === 'Polygon') {
    if (!isRingInUefaWindow(geom.coordinates[0])) return null;
    return f;
  }

  if (geom.type === 'MultiPolygon') {
    const filteredPolys = geom.coordinates.filter((poly) => isRingInUefaWindow(poly[0]));
    if (filteredPolys.length === 0) return null;
    const nextGeom: MultiPolygon | Polygon =
      filteredPolys.length === 1
        ? { type: 'Polygon', coordinates: filteredPolys[0] }
        : { type: 'MultiPolygon', coordinates: filteredPolys };
    return {
      ...f,
      geometry: nextGeom,
    };
  }

  const centroid = geoCentroid(f);
  if (centroid[0] < -28 || centroid[0] > 84 || centroid[1] < 27 || centroid[1] > 73) {
    return null;
  }
  return f;
}

export function createGibraltarFeature(): Feature<Polygon, CountryProps> {
  return {
    type: 'Feature',
    properties: { name: 'Gibraltar' },
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [-5.39, 36.16],
          [-5.29, 36.16],
          [-5.28, 36.08],
          [-5.35, 36.04],
          [-5.40, 36.09],
          [-5.39, 36.16],
        ],
      ],
    },
  };
}

export interface EuropeCountryVector {
  key: string;
  name: string;
  pathD: string;
  teamIds: string[];
  isUefaMember: boolean;
  centroid: [number, number];
  bounds: [[number, number], [number, number]];
  maxDim: number;
}

export interface EuropeNaturalEarthData {
  countries: EuropeCountryVector[];
  sharedBordersPathD: string;
  graticulePathD: string;
}

let cachedEuropeData: EuropeNaturalEarthData | null = null;

function buildCountryVectorMeta(
  pathGen: ReturnType<typeof geoPath>,
  geomFeature: Feature<Geometry, CountryProps>
): {
  centroid: [number, number];
  bounds: [[number, number], [number, number]];
  maxDim: number;
} {
  const rawCentroid = pathGen.centroid(geomFeature);
  const rawBounds = pathGen.bounds(geomFeature);
  const b0x = Number.isFinite(rawBounds[0][0]) ? rawBounds[0][0] : 360;
  const b0y = Number.isFinite(rawBounds[0][1]) ? rawBounds[0][1] : 230;
  const b1x = Number.isFinite(rawBounds[1][0]) ? rawBounds[1][0] : 360;
  const b1y = Number.isFinite(rawBounds[1][1]) ? rawBounds[1][1] : 230;
  const cx = Number.isFinite(rawCentroid[0]) ? rawCentroid[0] : (b0x + b1x) / 2;
  const cy = Number.isFinite(rawCentroid[1]) ? rawCentroid[1] : (b0y + b1y) / 2;
  const maxDim = Math.max(Math.abs(b1x - b0x), Math.abs(b1y - b0y));
  return {
    centroid: [cx, cy],
    bounds: [
      [b0x, b0y],
      [b1x, b1y],
    ],
    maxDim,
  };
}

export function getEuropeNaturalEarthData(): EuropeNaturalEarthData {
  if (cachedEuropeData) return cachedEuropeData;

  const topology = countriesAtlas as unknown as Topology<{
    countries: GeometryCollection<CountryProps>;
  }>;

  const fc = feature(topology, topology.objects.countries) as unknown as FeatureCollection<
    Geometry,
    CountryProps
  >;

  const pathGen = geoPath(europeConicProjection);
  const countries: EuropeCountryVector[] = [];
  let ukInternalBorders: MultiLineString | null = null;

  for (const rawFeature of fc.features) {
    const rawId = rawFeature.id !== undefined ? String(rawFeature.id).padStart(3, '0') : '';
    const name = rawFeature.properties?.name ?? '';

    if (rawId === '826') {
      const splitUk = splitUnitedKingdomFeature(rawFeature);
      if (splitUk) {
        ukInternalBorders = splitUk.internalBorders;
        for (const territory of splitUk.territories) {
          const pathD = pathGen(territory.feature);
          if (!pathD || pathD.includes('NaN')) continue;
          const meta = buildCountryVectorMeta(pathGen, territory.feature);
          countries.push({
            key: territory.key,
            name: territory.name,
            pathD,
            teamIds: territory.teamIds,
            isUefaMember: true,
            ...meta,
          });
        }
        continue;
      }
    }

    const teamIds =
      ISO_OR_NAME_TO_TEAM_IDS[rawId] ??
      (name === 'Kosovo' ? ISO_OR_NAME_TO_TEAM_IDS.name_Kosovo : undefined);

    const isUefaMember = Boolean(teamIds && teamIds.length > 0);
    if (!isUefaMember && !EXTRA_CONTEXT_ISO.has(rawId)) {
      continue;
    }

    const clipped = clipFeatureToEuropeRegion(rawFeature);
    if (!clipped) continue;

    const pathD = pathGen(clipped);
    if (!pathD || pathD.includes('NaN')) continue;

    const meta = buildCountryVectorMeta(pathGen, clipped);
    countries.push({
      key: rawId || `name-${name}`,
      name,
      pathD,
      teamIds: teamIds ?? [],
      isUefaMember,
      ...meta,
    });
  }

  // Natural Earth 50m omits Gibraltar; add synthetic peninsula at Strait of Gibraltar
  const gibFeature = createGibraltarFeature();
  const gibPathD = pathGen(gibFeature);
  if (gibPathD && !gibPathD.includes('NaN')) {
    const meta = buildCountryVectorMeta(pathGen, gibFeature);
    countries.push({
      key: '292',
      name: 'Gibraltar',
      pathD: gibPathD,
      teamIds: ['gib'],
      isUefaMember: true,
      ...meta,
    });
  }

  const sharedBorders = mesh(topology, topology.objects.countries, (a, b) => a !== b);
  const baseBordersPathD = pathGen(sharedBorders) ?? '';
  const internalUkPathD = ukInternalBorders ? pathGen(ukInternalBorders) ?? '' : '';
  const sharedBordersPathD = [baseBordersPathD, internalUkPathD].filter(Boolean).join(' ');
  const graticulePathD = pathGen(geoGraticule10()) ?? '';

  cachedEuropeData = {
    countries,
    sharedBordersPathD,
    graticulePathD,
  };
  return cachedEuropeData;
}
