import { geoConicConformal } from 'd3';
import { InternationalStadium } from '../types/competition';

const EARTH_RADIUS_KM = 6371;

export const EUROPE_VIEWBOX_WIDTH = 720;
export const EUROPE_VIEWBOX_HEIGHT = 460;

/**
 * Conic conformal projection (Lambert Conformal Conic) tuned to frame all 54 UEFA
 * member associations from Iceland & Portugal to Israel, Caucasus, and Kazakhstan.
 */
export const europeConicProjection = geoConicConformal()
  .center([0, 50])
  .rotate([-16, 0])
  .parallels([38, 62])
  .scale(530)
  .translate([330, 235]);

export function calculateHaversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_KM * c);
}

export function findNearestStadiums(
  target: InternationalStadium,
  allStadiums: InternationalStadium[],
  count = 3
): Array<{ stadium: InternationalStadium; distanceKm: number }> {
  return allStadiums
    .filter((s) => s.id !== target.id)
    .map((s) => ({
      stadium: s,
      distanceKm: calculateHaversineKm(target.lat, target.lon, s.lat, s.lon),
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, count);
}

// Project European lat/lon into conic-conformal SVG coordinates (720x460 viewport)
export function projectEuropePoint(lat: number, lon: number): { x: number; y: number } {
  const pt = europeConicProjection([lon, lat]);
  if (!pt) {
    return { x: EUROPE_VIEWBOX_WIDTH / 2, y: EUROPE_VIEWBOX_HEIGHT / 2 };
  }
  return {
    x: Number(pt[0].toFixed(2)),
    y: Number(pt[1].toFixed(2)),
  };
}

// Orthographic projection for interactive 3D Earth Globe (360x360 viewport, R=145)
export function projectOrthographicPoint(
  lat: number,
  lon: number,
  centerLat: number,
  centerLon: number,
  radius = 145,
  cx = 180,
  cy = 180
): { x: number; y: number; visible: boolean } {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const phi = toRad(lat);
  const lambda = toRad(lon);
  const phi0 = toRad(centerLat);
  const lambda0 = toRad(centerLon);

  const cosc =
    Math.sin(phi0) * Math.sin(phi) +
    Math.cos(phi0) * Math.cos(phi) * Math.cos(lambda - lambda0);

  const x = cx + radius * Math.cos(phi) * Math.sin(lambda - lambda0);
  const y =
    cy -
    radius *
      (Math.cos(phi0) * Math.sin(phi) -
        Math.sin(phi0) * Math.cos(phi) * Math.cos(lambda - lambda0));

  return { x, y, visible: cosc > 0 };
}
