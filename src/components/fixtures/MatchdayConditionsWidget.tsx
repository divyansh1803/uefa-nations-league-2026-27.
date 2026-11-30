import React from 'react';
import {
  Cloud,
  CloudRain,
  Droplets,
  Shield,
  Snowflake,
  Sun,
  Thermometer,
  Wind,
} from 'lucide-react';
import { InternationalStadium, NationalTeam } from '../../types/competition';
import {
  WeatherMode,
  WeatherToggles,
  applyWeatherPreset,
  buildSimulatedStadiumWeather,
  computeMatchWeatherImpact,
} from '../../services/weatherService';
import {
  UefaWeatherBug,
  formatLocalKickoffLabel,
  getWeekdayFromIsoDate,
} from '../shared/UefaWeatherBug';

export type MatchdayConditionPreset = 'venue' | 'clear' | 'rain' | 'wind' | 'snow' | 'fog';

interface MatchdayConditionsWidgetProps {
  stadium?: InternationalStadium;
  homeTeam: NationalTeam;
  awayTeam: NationalTeam;
  matchDate?: string;
  kickoffUtc?: string;
  preset: MatchdayConditionPreset;
  onChangePreset: (preset: MatchdayConditionPreset) => void;
}

export function deriveWeatherTogglesFromCondition(
  preset: MatchdayConditionPreset,
  stadium?: InternationalStadium
): WeatherToggles {
  if (preset === 'clear') return { rain: false, snow: false, humidity: false, wind: false };
  if (preset === 'rain') return { rain: true, snow: false, humidity: true, wind: false };
  if (preset === 'snow') return { rain: false, snow: true, humidity: false, wind: true };
  if (preset === 'wind') return { rain: false, snow: false, humidity: false, wind: true };
  if (preset === 'fog') return { rain: false, snow: false, humidity: true, wind: false };

  // 'venue' default: derive from stadium weatherSim
  if (!stadium) return { rain: false, snow: false, humidity: false, wind: false };
  const sim = stadium.weatherSim;
  return {
    rain: /rain|storm/i.test(sim.condition),
    snow: sim.temperatureC <= 1,
    humidity: sim.humidityPct >= 82 || /fog|mist/i.test(sim.condition),
    wind: sim.windKmh >= 24,
  };
}

export const MatchdayConditionsWidget: React.FC<MatchdayConditionsWidgetProps> = ({
  stadium,
  homeTeam,
  awayTeam,
  matchDate,
  kickoffUtc,
  preset,
  onChangePreset,
}) => {
  const telemetry = React.useMemo(() => {
    if (!stadium) {
      return {
        conditionLabel: 'Simulated Matchday',
        temperatureC: 12,
        windKmh: 14,
        precipitationMm: 0.4,
        humidityPct: 64,
        pitchSurfaceState: 'Fast / Dry' as const,
        roofMitigated: false,
        advisoryNote: 'Standard European evening conditions.',
      };
    }
    if (preset === 'venue') {
      return buildSimulatedStadiumWeather(stadium);
    }
    return applyWeatherPreset(
      stadium,
      preset as Exclude<WeatherMode, 'live' | 'simulated'>
    );
  }, [stadium, preset]);

  const toggles = React.useMemo(
    () => deriveWeatherTogglesFromCondition(preset, stadium),
    [preset, stadium]
  );

  const impact = React.useMemo(
    () =>
      computeMatchWeatherImpact(
        homeTeam.eloRating,
        awayTeam.eloRating,
        homeTeam.tactical.possession,
        awayTeam.tactical.possession,
        toggles,
        telemetry.roofMitigated
      ),
    [homeTeam, awayTeam, toggles, telemetry.roofMitigated]
  );

  const presetButtons: Array<{
    id: MatchdayConditionPreset;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'venue', label: 'Venue', icon: Cloud },
    { id: 'clear', label: 'Clear', icon: Sun },
    { id: 'rain', label: 'Rain', icon: CloudRain },
    { id: 'wind', label: 'Wind', icon: Wind },
    { id: 'snow', label: 'Snow', icon: Snowflake },
    { id: 'fog', label: 'Fog', icon: Droplets },
  ];

  return (
    <div
      data-testid="matchday-conditions-widget"
      className="rounded-xl bg-slate-50 dark:bg-[#0b132b]/85 border border-slate-200 dark:border-sky-400/25 p-4 space-y-3 text-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
          <CloudRain className="w-4 h-4 text-sky-500" />
          <span>Matchday Conditions &amp; Sim Modifiers</span>
        </div>
        <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-amber-500/15 text-amber-800 dark:text-amber-200 font-semibold">
          SIMULATED WEATHER
        </span>
      </div>

      {/* Condition Presets */}
      <div className="flex flex-wrap items-center gap-1">
        {presetButtons.map((btn) => {
          const Icon = btn.icon;
          const active = preset === btn.id;
          return (
            <button
              key={btn.id}
              type="button"
              data-testid={`mc-weather-preset-${btn.id}`}
              onClick={() => onChangePreset(btn.id)}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-semibold border transition-colors cursor-pointer ${
                active
                  ? 'unl-active-tab text-white border-sky-400'
                  : 'bg-white dark:bg-[#080f24] border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-sky-400'
              }`}
            >
              <Icon className="w-3 h-3" />
              <span>{btn.label}</span>
            </button>
          );
        })}
      </div>

      {/* Official UEFA Broadcast Weather Bug */}
      <UefaWeatherBug
        variant="compact"
        city={stadium?.city ?? homeTeam.name}
        country={stadium?.country ?? homeTeam.name}
        dayLabel={getWeekdayFromIsoDate(matchDate)}
        localTimeLabel={formatLocalKickoffLabel(kickoffUtc, stadium?.country ?? homeTeam.name)}
        temperatureC={telemetry.temperatureC}
        conditionLabel={telemetry.conditionLabel}
        windKmh={telemetry.windKmh}
        humidityPct={telemetry.humidityPct}
        pitchSurfaceState={telemetry.pitchSurfaceState}
        roofMitigated={telemetry.roofMitigated}
      />

      {/* Telemetry Readout: Temp, Wind, Precipitation */}
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-lg bg-white dark:bg-[#080f24] border border-slate-200 dark:border-white/10 p-2">
          <div className="inline-flex items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400">
            <Thermometer className="w-3 h-3 text-amber-500" />
            <span>Temp</span>
          </div>
          <div
            data-testid="mc-weather-temp"
            className="font-mono text-sm font-extrabold text-slate-900 dark:text-white tabular-nums mt-0.5"
          >
            {telemetry.temperatureC}°C
          </div>
        </div>
        <div className="rounded-lg bg-white dark:bg-[#080f24] border border-slate-200 dark:border-white/10 p-2">
          <div className="inline-flex items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400">
            <Wind className="w-3 h-3 text-sky-500" />
            <span>Wind</span>
          </div>
          <div
            data-testid="mc-weather-wind"
            className="font-mono text-sm font-extrabold text-slate-900 dark:text-white tabular-nums mt-0.5"
          >
            {telemetry.windKmh} km/h
          </div>
        </div>
        <div className="rounded-lg bg-white dark:bg-[#080f24] border border-slate-200 dark:border-white/10 p-2">
          <div className="inline-flex items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400">
            <CloudRain className="w-3 h-3 text-blue-500" />
            <span>Precip</span>
          </div>
          <div
            data-testid="mc-weather-precip"
            className="font-mono text-sm font-extrabold text-slate-900 dark:text-white tabular-nums mt-0.5"
          >
            {telemetry.precipitationMm} mm
          </div>
        </div>
      </div>

      {/* Pitch & Team Performance Modifiers */}
      <div className="rounded-lg bg-white dark:bg-[#080f24] border border-slate-200 dark:border-white/10 p-2.5 space-y-2">
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-slate-600 dark:text-slate-300 font-medium">
            {telemetry.conditionLabel} · {telemetry.pitchSurfaceState}
          </span>
          {telemetry.roofMitigated && (
            <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-300 font-mono text-[10px]">
              <Shield className="w-3 h-3" />
              Roof Shield
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2 text-[11px] font-mono tabular-nums pt-1 border-t border-slate-200 dark:border-white/10">
          <div className="flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400">{homeTeam.code} Mod:</span>
            <span
              className={`font-bold ${
                impact.homeEloDelta >= 0
                  ? 'text-emerald-600 dark:text-[#2FC85D]'
                  : 'text-rose-600 dark:text-[#F04444]'
              }`}
            >
              {impact.homeEloDelta >= 0 ? `+${impact.homeEloDelta}` : impact.homeEloDelta} Elo
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400">{awayTeam.code} Mod:</span>
            <span
              className={`font-bold ${
                impact.awayEloDelta >= 0
                  ? 'text-emerald-600 dark:text-[#2FC85D]'
                  : 'text-rose-600 dark:text-[#F04444]'
              }`}
            >
              {impact.awayEloDelta >= 0 ? `+${impact.awayEloDelta}` : impact.awayEloDelta} Elo
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400">xG Mult:</span>
            <span className="font-bold text-blue-700 dark:text-sky-300">
              {impact.expectedGoalsMultiplier}×
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400">Pass Cap:</span>
            <span className="font-bold text-slate-900 dark:text-white">
              {impact.passCompletionPct}%
            </span>
          </div>
        </div>
      </div>

      <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed">
        {impact.summaryText} Applied dynamically when you click &ldquo;Simulate This Fixture&rdquo;.
      </p>
    </div>
  );
};
