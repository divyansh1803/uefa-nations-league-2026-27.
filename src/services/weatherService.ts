import { InternationalStadium } from '../types/competition';
import { getClimateBaseline } from '../data/stadiumWeatherData';

export type WeatherMode = 'simulated' | 'live' | 'clear' | 'rain' | 'snow' | 'fog' | 'wind';

export function applyWeatherPreset(
  stadium: InternationalStadium,
  preset: Exclude<WeatherMode, 'live' | 'simulated'>
): StadiumWeatherTelemetry {
  const base = getClimateBaseline(stadium);
  const roofMitigated = /retractable|dome/i.test(stadium.roof);

  const presetValues: Record<
    Exclude<WeatherMode, 'live' | 'simulated'>,
    {
      label: string;
      tempC: number;
      humidity: number;
      wind: number;
      precip: number;
      snow: number;
      vis: number;
    }
  > = {
    clear: { label: 'Clear Match Night', tempC: 14, humidity: 56, wind: 10, precip: 0, snow: 0, vis: 20 },
    rain: { label: 'Heavy Rain Front', tempC: 8, humidity: 91, wind: 24, precip: 5.4, snow: 0, vis: 7 },
    snow: { label: 'Sub-Zero Snowfall', tempC: -2, humidity: 88, wind: 21, precip: 1.1, snow: 3.2, vis: 4 },
    fog: { label: 'Dense Evening Fog', tempC: 6, humidity: 95, wind: 6, precip: 0.4, snow: 0, vis: 2 },
    wind: { label: 'High Crosswind Alert', tempC: 11, humidity: 64, wind: 42, precip: 0, snow: 0, vis: 14 },
  };

  const p = presetValues[preset];
  const effectivePrecip = roofMitigated ? 0 : p.precip;
  const effectiveSnow = roofMitigated ? 0 : p.snow;
  const effectiveWind = roofMitigated ? Math.round(p.wind * 0.25) : p.wind;

  const pitchMoisturePct = roofMitigated
    ? 44
    : Math.min(97, Math.max(32, Math.round(p.humidity * 0.7 + effectivePrecip * 8 + effectiveSnow * 11)));

  const pitchSurfaceState: StadiumWeatherTelemetry['pitchSurfaceState'] =
    effectivePrecip >= 3.5 || effectiveSnow >= 1.5
      ? 'Heavy / Waterlogged'
      : effectivePrecip > 0.3
      ? 'Slick / Wet'
      : p.tempC <= 3
      ? 'Firm / Cold'
      : 'Fast / Dry';

  const passingAccuracyDeltaPct = roofMitigated
    ? 0.5
    : Number(
        (
          -(effectivePrecip * 0.9) -
          effectiveSnow * 2.1 -
          Math.max(0, effectiveWind - 16) * 0.15 +
          (preset === 'clear' ? 0.6 : 0)
        ).toFixed(1)
      );

  const sprintGripRating = roofMitigated
    ? 96
    : Math.max(52, Math.min(98, Math.round(95 - effectivePrecip * 5.8 - effectiveSnow * 12)));

  const longBallVariancePct = roofMitigated
    ? 3
    : Math.min(40, Math.round(4 + effectiveWind * 0.75 + effectivePrecip * 2.2));

  return {
    sourceMode: 'simulated',
    conditionLabel: roofMitigated ? `${p.label} (Roof Shielded)` : p.label,
    temperatureC: p.tempC,
    feelsLikeC: Math.round(p.tempC - p.wind * 0.14),
    humidityPct: p.humidity,
    windKmh: p.wind,
    windGustKmh: Math.round(p.wind * 1.4),
    precipitationMm: p.precip,
    snowfallCm: p.snow,
    visibilityKm: p.vis,
    pitchMoisturePct,
    pitchSurfaceState,
    passingAccuracyDeltaPct,
    sprintGripRating,
    longBallVariancePct,
    roofMitigated,
    updatedAtIso: new Date().toISOString(),
    advisoryNote: roofMitigated
      ? `${stadium.roof} mitigates external ${p.label.toLowerCase()} effects on the hybrid turf.`
      : `Simulated ${p.label.toLowerCase()} impact on ${stadium.surface} (${base.drainageGrade}).`,
  };
}

export interface StadiumWeatherTelemetry {
  sourceMode: WeatherMode;
  conditionLabel: string;
  temperatureC: number;
  feelsLikeC: number;
  humidityPct: number;
  windKmh: number;
  windGustKmh: number;
  precipitationMm: number;
  snowfallCm: number;
  visibilityKm: number;
  pitchMoisturePct: number;
  pitchSurfaceState: 'Fast / Dry' | 'Slick / Wet' | 'Heavy / Waterlogged' | 'Firm / Cold';
  passingAccuracyDeltaPct: number;
  sprintGripRating: number; // 0-100
  longBallVariancePct: number;
  roofMitigated: boolean;
  updatedAtIso: string;
  advisoryNote: string;
}

export interface WeatherToggles {
  rain: boolean;
  snow: boolean;
  humidity: boolean;
  wind: boolean;
}

function wmoCodeToLabel(code: number): string {
  if (code === 0) return 'Clear Sky';
  if (code <= 3) return 'Partly Cloudy';
  if (code <= 48) return 'Mist / Fog';
  if (code <= 67) return 'Rain';
  if (code <= 77) return 'Snowfall';
  if (code <= 82) return 'Rain Showers';
  if (code <= 99) return 'Storm Front';
  return 'Variable';
}

export function buildSimulatedStadiumWeather(stadium: InternationalStadium): StadiumWeatherTelemetry {
  const base = getClimateBaseline(stadium);
  const sim = stadium.weatherSim;
  const roofMitigated = /retractable|dome/i.test(stadium.roof);

  const precipitationMm =
    sim.condition === 'Light Rain' ? (roofMitigated ? 0 : 2.4) : sim.condition === 'Mist / Fog' ? 0.3 : 0;
  const snowfallCm = sim.temperatureC <= 1 && !roofMitigated ? 0.6 : 0;

  const pitchMoisturePct = roofMitigated
    ? 44
    : Math.min(94, Math.max(32, Math.round(sim.humidityPct * 0.72 + precipitationMm * 9)));

  const pitchSurfaceState: StadiumWeatherTelemetry['pitchSurfaceState'] =
    precipitationMm >= 4
      ? 'Heavy / Waterlogged'
      : precipitationMm > 0.6 || sim.condition === 'Light Rain'
      ? 'Slick / Wet'
      : sim.temperatureC <= 4
      ? 'Firm / Cold'
      : 'Fast / Dry';

  const passingAccuracyDeltaPct = roofMitigated
    ? 0.8
    : Number(
        (
          -(precipitationMm * 0.9) -
          Math.max(0, sim.windKmh - 18) * 0.14 -
          snowfallCm * 1.8 +
          (sim.condition === 'Clear' ? 0.5 : 0)
        ).toFixed(1)
      );

  const sprintGripRating = roofMitigated
    ? 96
    : Math.max(58, Math.min(97, Math.round(94 - precipitationMm * 6 - snowfallCm * 10 - (sim.humidityPct > 84 ? 4 : 0))));

  const longBallVariancePct = roofMitigated
    ? 3
    : Math.min(34, Math.round(4 + sim.windKmh * 0.75 + precipitationMm * 2.2));

  return {
    sourceMode: 'simulated',
    conditionLabel: roofMitigated && precipitationMm === 0 ? `${sim.condition} (Roof Shielded)` : sim.condition,
    temperatureC: sim.temperatureC,
    feelsLikeC: Math.round(sim.temperatureC - sim.windKmh * 0.12),
    humidityPct: sim.humidityPct,
    windKmh: sim.windKmh,
    windGustKmh: Math.round(sim.windKmh * 1.45),
    precipitationMm,
    snowfallCm,
    visibilityKm: sim.visibilityKm,
    pitchMoisturePct,
    pitchSurfaceState,
    passingAccuracyDeltaPct,
    sprintGripRating,
    longBallVariancePct,
    roofMitigated,
    updatedAtIso: new Date().toISOString(),
    advisoryNote: roofMitigated
      ? `${stadium.roof} maintains controlled indoor pitch conditions regardless of external ${base.climateZone} weather.`
      : `${base.drainageGrade} installed (${base.elevationM}m elevation, ${base.climateZone}).`,
  };
}

export async function fetchLiveStadiumWeather(
  stadium: InternationalStadium,
  signal?: AbortSignal
): Promise<StadiumWeatherTelemetry> {
  const base = getClimateBaseline(stadium);
  const roofMitigated = /retractable|dome/i.test(stadium.roof);
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${stadium.lat}&longitude=${stadium.lon}` +
    `&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,snowfall,weather_code,wind_speed_10m,wind_gusts_10m`;

  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error(`Open-Meteo HTTP ${response.status}`);
  }
  const data = await response.json();
  const c = data?.current;
  if (!c) {
    throw new Error('Missing current weather payload');
  }

  const tempC = Math.round(Number(c.temperature_2m ?? stadium.weatherSim.temperatureC));
  const feelsLikeC = Math.round(Number(c.apparent_temperature ?? tempC));
  const humidityPct = Math.round(Number(c.relative_humidity_2m ?? stadium.weatherSim.humidityPct));
  const rawPrecip = Number(c.precipitation ?? 0);
  const rawSnow = Number(c.snowfall ?? 0);
  const windKmh = Math.round(Number(c.wind_speed_10m ?? stadium.weatherSim.windKmh));
  const windGustKmh = Math.round(Number(c.wind_gusts_10m ?? windKmh * 1.3));
  const code = Number(c.weather_code ?? 0);

  const effectivePrecip = roofMitigated ? 0 : rawPrecip;
  const effectiveSnow = roofMitigated ? 0 : rawSnow;
  const effectiveWind = roofMitigated ? Math.round(windKmh * 0.25) : windKmh;

  const pitchMoisturePct = roofMitigated
    ? 44
    : Math.min(96, Math.max(30, Math.round(humidityPct * 0.72 + effectivePrecip * 10 + effectiveSnow * 12)));

  const pitchSurfaceState: StadiumWeatherTelemetry['pitchSurfaceState'] =
    effectivePrecip >= 3.5 || effectiveSnow >= 1.5
      ? 'Heavy / Waterlogged'
      : effectivePrecip > 0.3
      ? 'Slick / Wet'
      : tempC <= 3
      ? 'Firm / Cold'
      : 'Fast / Dry';

  const passingAccuracyDeltaPct = roofMitigated
    ? 0.6
    : Number(
        (
          -(effectivePrecip * 0.95) -
          effectiveSnow * 2.1 -
          Math.max(0, effectiveWind - 18) * 0.15 +
          (code === 0 ? 0.4 : 0)
        ).toFixed(1)
      );

  const sprintGripRating = roofMitigated
    ? 96
    : Math.max(54, Math.min(98, Math.round(95 - effectivePrecip * 6 - effectiveSnow * 12)));

  const longBallVariancePct = roofMitigated
    ? 3
    : Math.min(38, Math.round(4 + effectiveWind * 0.78 + effectivePrecip * 2.5));

  return {
    sourceMode: 'live',
    conditionLabel: `${wmoCodeToLabel(code)}${roofMitigated ? ' (Roof Shield)' : ''}`,
    temperatureC: tempC,
    feelsLikeC,
    humidityPct,
    windKmh,
    windGustKmh,
    precipitationMm: Number(rawPrecip.toFixed(1)),
    snowfallCm: Number(rawSnow.toFixed(1)),
    visibilityKm: code >= 45 && code <= 48 ? 4 : effectivePrecip > 2 ? 7 : 18,
    pitchMoisturePct,
    pitchSurfaceState,
    passingAccuracyDeltaPct,
    sprintGripRating,
    longBallVariancePct,
    roofMitigated,
    updatedAtIso: String(c.time ?? new Date().toISOString()),
    advisoryNote: `Live Open-Meteo telemetry for ${stadium.city} (${base.climateZone}, ${base.drainageGrade}).`,
  };
}

/**
 * Pure simulation helper for the Match Weather Lab (D3 Elo & Performance Impact).
 */
export function computeMatchWeatherImpact(
  homeElo: number,
  awayElo: number,
  homePossessionStyle: number,
  awayPossessionStyle: number,
  toggles: WeatherToggles,
  roofMitigated: boolean
): {
  adjustedHomeElo: number;
  adjustedAwayElo: number;
  homeEloDelta: number;
  awayEloDelta: number;
  passCompletionPct: number;
  expectedGoalsMultiplier: number;
  sprintIntensityPct: number;
  longBallSharePct: number;
  summaryText: string;
} {
  const activeCount = Number(toggles.rain) + Number(toggles.snow) + Number(toggles.humidity) + Number(toggles.wind);
  const mitigation = roofMitigated ? 0.28 : 1;

  // High-possession technical sides lose slight precision in heavy rain/snow/wind, favoring physical/direct counters
  const homeStylePenalty =
    ((toggles.rain ? 14 : 0) +
      (toggles.snow ? 22 : 0) +
      (toggles.wind ? 12 : 0) +
      (toggles.humidity ? 6 : 0)) *
    ((homePossessionStyle - 65) / 30) *
    mitigation;

  const awayStylePenalty =
    ((toggles.rain ? 14 : 0) +
      (toggles.snow ? 22 : 0) +
      (toggles.wind ? 12 : 0) +
      (toggles.humidity ? 6 : 0)) *
    ((awayPossessionStyle - 65) / 30) *
    mitigation;

  // Home ground familiarity provides small resilience bonus under severe conditions
  const familiarityBonus = activeCount > 0 ? Math.round((4 + activeCount * 2.5) * mitigation) : 0;

  const homeEloDelta = Math.round(familiarityBonus - homeStylePenalty);
  const awayEloDelta = Math.round(-awayStylePenalty - activeCount * 2 * mitigation);

  const passDrop =
    ((toggles.rain ? 3.8 : 0) + (toggles.snow ? 6.4 : 0) + (toggles.wind ? 3.2 : 0) + (toggles.humidity ? 1.4 : 0)) *
    mitigation;

  const passCompletionPct = Number(Math.max(66, Math.min(89, 85.2 - passDrop)).toFixed(1));
  const expectedGoalsMultiplier = Number(
    Math.max(
      0.72,
      Math.min(
        1.14,
        1 +
          (toggles.rain ? 0.05 : 0) -
          (toggles.snow ? 0.14 : 0) -
          (toggles.wind ? 0.08 : 0) -
          (toggles.humidity ? 0.04 : 0)
      )
    ).toFixed(2)
  );
  const sprintIntensityPct = Math.round(
    Math.max(71, 96 - ((toggles.humidity ? 9 : 0) + (toggles.snow ? 11 : 0) + (toggles.rain ? 4 : 0)) * mitigation)
  );
  const longBallSharePct = Math.round(
    Math.min(34, 11 + ((toggles.wind ? 8 : 0) + (toggles.snow ? 9 : 0) + (toggles.rain ? 5 : 0)) * mitigation)
  );

  const summaryText =
    activeCount === 0
      ? 'Baseline neutral matchday forecast (no weather stress modifiers active).'
      : roofMitigated
      ? 'Retractable dome dampens external conditions by 72%, preserving technical possession cadence.'
      : `Simulated ${activeCount} weather stress factor(s): passing drops ${passDrop.toFixed(1)}% while long-ball share rises to ${longBallSharePct}%.`;

  return {
    adjustedHomeElo: Math.round(homeElo + homeEloDelta),
    adjustedAwayElo: Math.round(awayElo + awayEloDelta),
    homeEloDelta,
    awayEloDelta,
    passCompletionPct,
    expectedGoalsMultiplier,
    sprintIntensityPct,
    longBallSharePct,
    summaryText,
  };
}
