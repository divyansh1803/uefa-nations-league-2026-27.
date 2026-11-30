import { InternationalStadium } from '../types/competition';

export interface StadiumClimateBaseline {
  stadiumId: string;
  climateZone: 'Atlantic Maritime' | 'Continental Alpine' | 'Mediterranean' | 'Nordic Boreal' | 'Steppe Continental';
  elevationM: number;
  drainageGrade: 'Sub-Air Vacuum' | 'Heated Hybrid Grid' | 'Standard Perimeter Drain';
  avgNovTempC: number;
  avgNovHumidityPct: number;
  avgNovWindKmh: number;
  rainProbabilityPct: number;
  snowRiskPct: number;
}

export const STADIUM_CLIMATE_BASELINES: Record<string, StadiumClimateBaseline> = {
  'stade-de-france': { stadiumId: 'stade-de-france', climateZone: 'Atlantic Maritime', elevationM: 38, drainageGrade: 'Sub-Air Vacuum', avgNovTempC: 9, avgNovHumidityPct: 79, avgNovWindKmh: 16, rainProbabilityPct: 38, snowRiskPct: 2 },
  'san-siro': { stadiumId: 'san-siro', climateZone: 'Continental Alpine', elevationM: 122, drainageGrade: 'Heated Hybrid Grid', avgNovTempC: 8, avgNovHumidityPct: 83, avgNovWindKmh: 9, rainProbabilityPct: 34, snowRiskPct: 4 },
  'king-baudouin': { stadiumId: 'king-baudouin', climateZone: 'Atlantic Maritime', elevationM: 68, drainageGrade: 'Standard Perimeter Drain', avgNovTempC: 7, avgNovHumidityPct: 85, avgNovWindKmh: 20, rainProbabilityPct: 46, snowRiskPct: 4 },
  'ataturk-olympic': { stadiumId: 'ataturk-olympic', climateZone: 'Mediterranean', elevationM: 112, drainageGrade: 'Standard Perimeter Drain', avgNovTempC: 12, avgNovHumidityPct: 71, avgNovWindKmh: 26, rainProbabilityPct: 31, snowRiskPct: 1 },
  'munich-arena': { stadiumId: 'munich-arena', climateZone: 'Continental Alpine', elevationM: 504, drainageGrade: 'Sub-Air Vacuum', avgNovTempC: 4, avgNovHumidityPct: 80, avgNovWindKmh: 13, rainProbabilityPct: 33, snowRiskPct: 18 },
  'johan-cruyff-arena': { stadiumId: 'johan-cruyff-arena', climateZone: 'Atlantic Maritime', elevationM: 2, drainageGrade: 'Sub-Air Vacuum', avgNovTempC: 7, avgNovHumidityPct: 86, avgNovWindKmh: 22, rainProbabilityPct: 48, snowRiskPct: 3 },
  'rajko-mitic': { stadiumId: 'rajko-mitic', climateZone: 'Continental Alpine', elevationM: 128, drainageGrade: 'Heated Hybrid Grid', avgNovTempC: 8, avgNovHumidityPct: 74, avgNovWindKmh: 14, rainProbabilityPct: 29, snowRiskPct: 8 },
  'karaiskakis': { stadiumId: 'karaiskakis', climateZone: 'Mediterranean', elevationM: 6, drainageGrade: 'Standard Perimeter Drain', avgNovTempC: 16, avgNovHumidityPct: 64, avgNovWindKmh: 15, rainProbabilityPct: 22, snowRiskPct: 0 },
  'santiago-bernabeu': { stadiumId: 'santiago-bernabeu', climateZone: 'Mediterranean', elevationM: 697, drainageGrade: 'Sub-Air Vacuum', avgNovTempC: 11, avgNovHumidityPct: 61, avgNovWindKmh: 10, rainProbabilityPct: 24, snowRiskPct: 1 },
  'maksimir': { stadiumId: 'maksimir', climateZone: 'Continental Alpine', elevationM: 125, drainageGrade: 'Heated Hybrid Grid', avgNovTempC: 7, avgNovHumidityPct: 79, avgNovWindKmh: 12, rainProbabilityPct: 35, snowRiskPct: 9 },
  'wembley': { stadiumId: 'wembley', climateZone: 'Atlantic Maritime', elevationM: 34, drainageGrade: 'Sub-Air Vacuum', avgNovTempC: 8, avgNovHumidityPct: 84, avgNovWindKmh: 19, rainProbabilityPct: 45, snowRiskPct: 2 },
  'fortuna-arena': { stadiumId: 'fortuna-arena', climateZone: 'Continental Alpine', elevationM: 220, drainageGrade: 'Heated Hybrid Grid', avgNovTempC: 4, avgNovHumidityPct: 81, avgNovWindKmh: 14, rainProbabilityPct: 31, snowRiskPct: 14 },
  'estadio-da-luz': { stadiumId: 'estadio-da-luz', climateZone: 'Mediterranean', elevationM: 58, drainageGrade: 'Sub-Air Vacuum', avgNovTempC: 15, avgNovHumidityPct: 70, avgNovWindKmh: 16, rainProbabilityPct: 28, snowRiskPct: 0 },
  'parken': { stadiumId: 'parken', climateZone: 'Nordic Boreal', elevationM: 11, drainageGrade: 'Sub-Air Vacuum', avgNovTempC: 5, avgNovHumidityPct: 84, avgNovWindKmh: 24, rainProbabilityPct: 44, snowRiskPct: 11 },
  'ullevaal': { stadiumId: 'ullevaal', climateZone: 'Nordic Boreal', elevationM: 88, drainageGrade: 'Heated Hybrid Grid', avgNovTempC: 1, avgNovHumidityPct: 82, avgNovWindKmh: 13, rainProbabilityPct: 34, snowRiskPct: 32 },
  'cardiff-city-stadium': { stadiumId: 'cardiff-city-stadium', climateZone: 'Atlantic Maritime', elevationM: 12, drainageGrade: 'Sub-Air Vacuum', avgNovTempC: 9, avgNovHumidityPct: 87, avgNovWindKmh: 23, rainProbabilityPct: 52, snowRiskPct: 2 },
  'hampden-park': { stadiumId: 'hampden-park', climateZone: 'Atlantic Maritime', elevationM: 21, drainageGrade: 'Heated Hybrid Grid', avgNovTempC: 6, avgNovHumidityPct: 86, avgNovWindKmh: 25, rainProbabilityPct: 54, snowRiskPct: 6 },
  'st-jakob-park': { stadiumId: 'st-jakob-park', climateZone: 'Continental Alpine', elevationM: 266, drainageGrade: 'Heated Hybrid Grid', avgNovTempC: 6, avgNovHumidityPct: 79, avgNovWindKmh: 11, rainProbabilityPct: 36, snowRiskPct: 11 },
  'puskas-arena': { stadiumId: 'puskas-arena', climateZone: 'Continental Alpine', elevationM: 118, drainageGrade: 'Sub-Air Vacuum', avgNovTempC: 6, avgNovHumidityPct: 76, avgNovWindKmh: 13, rainProbabilityPct: 28, snowRiskPct: 9 },
  'ernst-happel': { stadiumId: 'ernst-happel', climateZone: 'Continental Alpine', elevationM: 159, drainageGrade: 'Heated Hybrid Grid', avgNovTempC: 5, avgNovHumidityPct: 78, avgNovWindKmh: 17, rainProbabilityPct: 30, snowRiskPct: 12 },
  'aviva-stadium': { stadiumId: 'aviva-stadium', climateZone: 'Atlantic Maritime', elevationM: 8, drainageGrade: 'Sub-Air Vacuum', avgNovTempC: 8, avgNovHumidityPct: 86, avgNovWindKmh: 26, rainProbabilityPct: 51, snowRiskPct: 2 },
  'pge-narodowy': { stadiumId: 'pge-narodowy', climateZone: 'Continental Alpine', elevationM: 89, drainageGrade: 'Sub-Air Vacuum', avgNovTempC: 4, avgNovHumidityPct: 82, avgNovWindKmh: 15, rainProbabilityPct: 32, snowRiskPct: 18 },
  'strawberry-arena': { stadiumId: 'strawberry-arena', climateZone: 'Nordic Boreal', elevationM: 19, drainageGrade: 'Sub-Air Vacuum', avgNovTempC: 2, avgNovHumidityPct: 83, avgNovWindKmh: 14, rainProbabilityPct: 35, snowRiskPct: 28 },
  'arena-nationala': { stadiumId: 'arena-nationala', climateZone: 'Continental Alpine', elevationM: 85, drainageGrade: 'Sub-Air Vacuum', avgNovTempC: 7, avgNovHumidityPct: 75, avgNovWindKmh: 12, rainProbabilityPct: 27, snowRiskPct: 8 },
  'air-albania': { stadiumId: 'air-albania', climateZone: 'Mediterranean', elevationM: 110, drainageGrade: 'Heated Hybrid Grid', avgNovTempC: 13, avgNovHumidityPct: 68, avgNovWindKmh: 10, rainProbabilityPct: 34, snowRiskPct: 0 },
  'helsinki-olympic': { stadiumId: 'helsinki-olympic', climateZone: 'Nordic Boreal', elevationM: 17, drainageGrade: 'Heated Hybrid Grid', avgNovTempC: 1, avgNovHumidityPct: 85, avgNovWindKmh: 18, rainProbabilityPct: 37, snowRiskPct: 35 },
  'astana-arena': { stadiumId: 'astana-arena', climateZone: 'Steppe Continental', elevationM: 347, drainageGrade: 'Sub-Air Vacuum', avgNovTempC: -5, avgNovHumidityPct: 74, avgNovWindKmh: 22, rainProbabilityPct: 12, snowRiskPct: 62 },
  'laugardalsvollur': { stadiumId: 'laugardalsvollur', climateZone: 'Nordic Boreal', elevationM: 14, drainageGrade: 'Heated Hybrid Grid', avgNovTempC: 2, avgNovHumidityPct: 81, avgNovWindKmh: 31, rainProbabilityPct: 48, snowRiskPct: 31 },
  'ta-qali': { stadiumId: 'ta-qali', climateZone: 'Mediterranean', elevationM: 96, drainageGrade: 'Standard Perimeter Drain', avgNovTempC: 18, avgNovHumidityPct: 71, avgNovWindKmh: 16, rainProbabilityPct: 24, snowRiskPct: 0 },
  'tofig-bahramov': { stadiumId: 'tofig-bahramov', climateZone: 'Steppe Continental', elevationM: 12, drainageGrade: 'Standard Perimeter Drain', avgNovTempC: 12, avgNovHumidityPct: 69, avgNovWindKmh: 25, rainProbabilityPct: 21, snowRiskPct: 2 },
};

export function getClimateBaseline(stadium: InternationalStadium): StadiumClimateBaseline {
  return (
    STADIUM_CLIMATE_BASELINES[stadium.id] ?? {
      stadiumId: stadium.id,
      climateZone: 'Continental Alpine',
      elevationM: 90,
      drainageGrade: 'Heated Hybrid Grid',
      avgNovTempC: stadium.weatherSim.temperatureC,
      avgNovHumidityPct: stadium.weatherSim.humidityPct,
      avgNovWindKmh: stadium.weatherSim.windKmh,
      rainProbabilityPct: 30,
      snowRiskPct: 8,
    }
  );
}
