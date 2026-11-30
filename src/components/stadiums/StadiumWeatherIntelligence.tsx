import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  CloudRain,
  Droplets,
  Gauge,
  RefreshCw,
  Shield,
  Thermometer,
  Wind,
} from 'lucide-react';
import { FixtureMatch, InternationalStadium } from '../../types/competition';
import { TEAM_BY_ID } from '../../data/nationalTeams';
import { getClimateBaseline } from '../../data/stadiumWeatherData';
import {
  applyWeatherPreset,
  buildSimulatedStadiumWeather,
  fetchLiveStadiumWeather,
  StadiumWeatherTelemetry,
  WeatherMode,
} from '../../services/weatherService';
import { NationalFlag } from '../shared/NationalFlag';
import {
  UefaWeatherBug,
  formatLocalKickoffLabel,
  getWeekdayFromIsoDate,
} from '../shared/UefaWeatherBug';

interface StadiumWeatherIntelligenceProps {
  stadium: InternationalStadium;
  fixtures?: FixtureMatch[];
}

const WEATHER_PRESETS: Array<{ id: WeatherMode; label: string }> = [
  { id: 'live', label: 'API Live' },
  { id: 'simulated', label: 'Baseline' },
  { id: 'clear', label: 'Clear' },
  { id: 'rain', label: 'Rain' },
  { id: 'snow', label: 'Snow' },
  { id: 'fog', label: 'Fog' },
  { id: 'wind', label: 'Wind' },
];

export const StadiumWeatherIntelligence: React.FC<StadiumWeatherIntelligenceProps> = ({
  stadium,
  fixtures = [],
}) => {
  const [mode, setMode] = useState<WeatherMode>('simulated');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [liveTelemetry, setLiveTelemetry] = useState<StadiumWeatherTelemetry | null>(null);

  const baseline = useMemo(() => getClimateBaseline(stadium), [stadium]);
  const simulatedTelemetry = useMemo(
    () => buildSimulatedStadiumWeather(stadium),
    [stadium]
  );

  // Identify host nation's next scheduled league fixture (or latest finished match if completed)
  const nextVenueFixture = useMemo(() => {
    const venueOrTeamFixtures = fixtures
      .filter(
        (f) =>
          f.stadiumId === stadium.id ||
          f.homeTeamId === stadium.teamId ||
          f.awayTeamId === stadium.teamId
      )
      .sort((a, b) => a.matchday - b.matchday);

    return (
      venueOrTeamFixtures.find((f) => f.status === 'scheduled' && f.stadiumId === stadium.id) ??
      venueOrTeamFixtures.find((f) => f.status === 'scheduled') ??
      venueOrTeamFixtures[venueOrTeamFixtures.length - 1]
    );
  }, [fixtures, stadium.id, stadium.teamId]);

  const nextHome = nextVenueFixture ? TEAM_BY_ID.get(nextVenueFixture.homeTeamId) : undefined;
  const nextAway = nextVenueFixture ? TEAM_BY_ID.get(nextVenueFixture.awayTeamId) : undefined;

  const loadLiveWeather = async (signal?: AbortSignal) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const live = await fetchLiveStadiumWeather(stadium, signal);
      setLiveTelemetry(live);
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        setErrorMsg('Live Open-Meteo telemetry temporarily unreachable — showing Simulated baseline.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLiveTelemetry(null);
    setErrorMsg(null);
    if (mode !== 'live') return;
    const ctrl = new AbortController();
    loadLiveWeather(ctrl.signal);
    return () => ctrl.abort();
  }, [stadium.id, mode]);

  const activeData = useMemo(() => {
    if (mode === 'live') {
      return liveTelemetry ?? simulatedTelemetry;
    }
    if (mode === 'simulated') {
      return simulatedTelemetry;
    }
    return applyWeatherPreset(stadium, mode);
  }, [mode, liveTelemetry, simulatedTelemetry, stadium]);

  // Recalculate Expected Next-Fixture Pass Accuracy & Tactical Impact
  const homeBasePass = nextHome
    ? Number((72 + nextHome.tactical.midfield * 0.14 + nextHome.tactical.possession * 0.06).toFixed(1))
    : 84.5;
  const awayBasePass = nextAway
    ? Number((71 + nextAway.tactical.midfield * 0.14 + nextAway.tactical.possession * 0.06).toFixed(1))
    : 81.8;

  const homeAdjustedPass = Number(
    Math.max(64, Math.min(94, homeBasePass + activeData.passingAccuracyDeltaPct)).toFixed(1)
  );
  const awayAdjustedPass = Number(
    Math.max(62, Math.min(93, awayBasePass + activeData.passingAccuracyDeltaPct * 1.12)).toFixed(1)
  );
  const tempoDeltaPct = Number(
    (activeData.passingAccuracyDeltaPct * 0.85 - (activeData.pitchMoisturePct > 78 ? 1.4 : 0)).toFixed(1)
  );

  return (
    <section className="unl-glass rounded-2xl border border-sky-400/25 p-5 sm:p-6 space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-sky-700 dark:text-sky-300">
            <CloudRain className="w-3.5 h-3.5" />
            <span>Stadium Weather Intelligence</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
            {stadium.name} ({stadium.city}) — Pitch &amp; Fixture Telemetry
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {baseline.climateZone} · {baseline.elevationM}m elevation · Drainage: {baseline.drainageGrade}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex flex-wrap items-center gap-1 rounded-xl p-1 bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/15">
            {WEATHER_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setMode(preset.id)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  mode === preset.id ? 'unl-active-tab text-white' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              if (mode !== 'live') {
                setMode('live');
              } else {
                loadLiveWeather();
              }
            }}
            disabled={loading}
            aria-label="Sync Weather API"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-[#0a1024] border border-sky-500/35 dark:border-sky-400/35 text-xs font-semibold text-sky-700 dark:text-sky-200 hover:text-slate-900 dark:hover:text-white whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{loading ? 'Syncing...' : 'Sync Weather API'}</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-200 flex items-center justify-between gap-3">
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() => loadLiveWeather()}
            className="underline font-semibold cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* Official UEFA Broadcast Weather Graphic */}
      <UefaWeatherBug
        variant="wide"
        city={stadium.city}
        country={stadium.country}
        dayLabel={getWeekdayFromIsoDate(nextVenueFixture?.date)}
        localTimeLabel={formatLocalKickoffLabel(nextVenueFixture?.kickoffUtc, stadium.country)}
        temperatureC={activeData.temperatureC}
        conditionLabel={activeData.conditionLabel}
        windKmh={activeData.windKmh}
        humidityPct={activeData.humidityPct}
        pitchSurfaceState={activeData.pitchSurfaceState}
        roofMitigated={activeData.roofMitigated}
      />

      {/* Telemetry Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3.5">
          <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
            <Thermometer className="w-3.5 h-3.5 text-sky-600 dark:text-sky-300" />
            <span>Temperature</span>
          </div>
          <div className="font-mono text-xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
            {activeData.temperatureC}°C
          </div>
          <div className="text-[10px] text-slate-500 dark:text-slate-400">Feels {activeData.feelsLikeC}°C</div>
        </div>

        <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3.5">
          <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
            <Wind className="w-3.5 h-3.5 text-sky-600 dark:text-sky-300" />
            <span>Wind / Gusts</span>
          </div>
          <div className="font-mono text-xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
            {activeData.windKmh} km/h
          </div>
          <div className="text-[10px] text-slate-500 dark:text-slate-400">Gusts {activeData.windGustKmh} km/h</div>
        </div>

        <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3.5">
          <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
            <Droplets className="w-3.5 h-3.5 text-sky-600 dark:text-sky-300" />
            <span>Humidity / Moisture</span>
          </div>
          <div className="font-mono text-xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
            {activeData.humidityPct}%
          </div>
          <div className="text-[10px] text-slate-500 dark:text-slate-400">Pitch Moisture {activeData.pitchMoisturePct}%</div>
        </div>

        <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3.5">
          <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
            <Gauge className="w-3.5 h-3.5 text-emerald-600 dark:text-[#2FC85D]" />
            <span>Sprint Grip</span>
          </div>
          <div className="font-mono text-xl font-bold text-emerald-700 dark:text-[#2FC85D] mt-1 tabular-nums">
            {activeData.sprintGripRating}/100
          </div>
          <div className="text-[10px] text-slate-500 dark:text-slate-400">{activeData.pitchSurfaceState}</div>
        </div>

        <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3.5">
          <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
            <Activity className="w-3.5 h-3.5 text-amber-600 dark:text-[#F5B800]" />
            <span>Passing Delta</span>
          </div>
          <div className="font-mono text-xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
            {activeData.passingAccuracyDeltaPct > 0
              ? `+${activeData.passingAccuracyDeltaPct}%`
              : `${activeData.passingAccuracyDeltaPct}%`}
          </div>
          <div className="text-[10px] text-slate-500 dark:text-slate-400">Long-Ball Var {activeData.longBallVariancePct}%</div>
        </div>

        <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3.5">
          <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
            <Shield className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-300" />
            <span>Canopy Protection</span>
          </div>
          <div className="text-sm font-bold text-slate-900 dark:text-white mt-1 truncate">
            {activeData.roofMitigated ? 'Retractable Shield' : 'Open Bowl'}
          </div>
          <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{activeData.conditionLabel}</div>
        </div>
      </div>

      {/* Venue Engineering + Next Scheduled International Fixture Pass Accuracy Impact */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 rounded-xl bg-slate-50 dark:bg-[#0a1024]/85 border border-slate-200 dark:border-white/10 p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-900 dark:text-white">Pitch &amp; Turf Advisory</span>
            <span className="font-mono text-[10px] text-sky-700 dark:text-sky-300">
              {mode === 'live' && liveTelemetry
                ? 'LIVE OPEN-METEO'
                : mode === 'simulated'
                ? 'SIMULATED BASELINE'
                : `PRESET · ${mode.toUpperCase()}`}
            </span>
          </div>
          <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{activeData.advisoryNote}</p>
          <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
            Nov Normals: {baseline.avgNovTempC}°C · Rain Prob {baseline.rainProbabilityPct}% · Ball Roll:{' '}
            {activeData.pitchSurfaceState}
          </div>
        </div>

        <div className="lg:col-span-6 rounded-xl bg-slate-50 dark:bg-[#0a1024]/85 border border-slate-200 dark:border-white/10 p-4 space-y-3">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-sky-700 dark:text-sky-300">
              {nextVenueFixture?.status === 'finished'
                ? 'Latest League Fixture Weather-Adjusted Pass Model'
                : 'Next League Fixture Weather-Adjusted Pass Forecast'}
            </span>
            {nextVenueFixture && (
              <span className="font-mono text-slate-500 dark:text-slate-400">
                Group {nextVenueFixture.group} · MD{nextVenueFixture.matchday}
              </span>
            )}
          </div>

          {nextVenueFixture && nextHome && nextAway ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <NationalFlag code={nextHome.code} shape="diamond" size="sm" />
                  <span className="text-xs font-bold text-slate-900 dark:text-white truncate">{nextHome.name}</span>
                </div>
                <div className="text-center shrink-0 font-mono text-xs font-bold text-sky-700 dark:text-sky-300 tabular-nums">
                  {nextVenueFixture.status === 'finished'
                    ? `${nextVenueFixture.homeScore}–${nextVenueFixture.awayScore}`
                    : nextVenueFixture.kickoffUtc}
                </div>
                <div className="flex items-center gap-2 min-w-0 justify-end">
                  <span className="text-xs font-bold text-slate-900 dark:text-white truncate">{nextAway.name}</span>
                  <NationalFlag code={nextAway.code} shape="diamond" size="sm" />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200 dark:border-white/10 text-[11px] font-mono tabular-nums">
                <div>
                  <div className="text-slate-500 dark:text-slate-400">{nextHome.code} Pass Forecast</div>
                  <div className="text-slate-900 dark:text-white font-bold">
                    {homeBasePass}% → <span className="text-sky-700 dark:text-sky-300">{homeAdjustedPass}%</span>
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 dark:text-slate-400">{nextAway.code} Pass Forecast</div>
                  <div className="text-slate-900 dark:text-white font-bold">
                    {awayBasePass}% → <span className="text-amber-700 dark:text-amber-300">{awayAdjustedPass}%</span>
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 dark:text-slate-400">Tempo / Long-Ball</div>
                  <div className="text-slate-900 dark:text-white font-bold">
                    {tempoDeltaPct >= 0 ? `+${tempoDeltaPct}%` : `${tempoDeltaPct}%`} · +{activeData.longBallVariancePct}%
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Official Category 4 host stadium for {stadium.country} home internationals.
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
