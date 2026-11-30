import React from 'react';
import { Shield } from 'lucide-react';

export type UefaWeatherIconKind =
  | 'partly-cloudy'
  | 'clear-sun'
  | 'crisp-night'
  | 'rain'
  | 'snow'
  | 'fog'
  | 'wind'
  | 'storm';

const UTC_OFFSET_BY_COUNTRY: Record<string, number> = {
  England: 0,
  Scotland: 0,
  Wales: 0,
  'Northern Ireland': 0,
  'Republic of Ireland': 0,
  Portugal: 0,
  Iceland: 0,
  'Faroe Islands': 0,
  Ukraine: 2,
  Greece: 2,
  Romania: 2,
  Bulgaria: 2,
  Finland: 2,
  Estonia: 2,
  Latvia: 2,
  Lithuania: 2,
  Cyprus: 2,
  Moldova: 2,
  Israel: 2,
  'Türkiye': 3,
  Turkey: 3,
  Belarus: 3,
  Georgia: 4,
  Armenia: 4,
  Azerbaijan: 4,
  Kazakhstan: 5,
};

export function celsiusToFahrenheit(tempC: number): number {
  return Math.round((tempC * 9) / 5 + 32);
}

export function getWeekdayFromIsoDate(dateStr?: string): string {
  if (dateStr && /^\d{4}-\d{2}-\d{2}/.test(dateStr)) {
    const parsed = new Date(`${dateStr.slice(0, 10)}T12:00:00Z`);
    if (!Number.isNaN(parsed.getTime())) {
      const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      return days[parsed.getUTCDay()] ?? 'Matchday';
    }
  }
  const nowDays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return nowDays[new Date().getDay()] ?? 'Matchday';
}

export function formatLocalKickoffLabel(
  kickoffUtc: string | undefined,
  country: string
): string {
  const raw = kickoffUtc?.trim() || '19:45';
  const match = raw.match(/(\d{1,2}):(\d{2})/);
  const baseHour = match ? Number(match[1]) : 19;
  const baseMin = match ? Number(match[2]) : 45;

  const isCetInput = /cet/i.test(raw);
  const utcMinutes = (isCetInput ? baseHour - 1 : baseHour) * 60 + baseMin;
  const offsetHours = UTC_OFFSET_BY_COUNTRY[country] ?? 1;
  const totalMinutes = ((utcMinutes + offsetHours * 60) % 1440 + 1440) % 1440;

  const localHour24 = Math.floor(totalMinutes / 60);
  const localMin = totalMinutes % 60;
  const period = localHour24 >= 12 ? 'P.M.' : 'A.M.';
  const hour12 = localHour24 % 12 === 0 ? 12 : localHour24 % 12;
  const minPad = localMin < 10 ? `0${localMin}` : `${localMin}`;

  return `${hour12}:${minPad} ${period} LOCAL`;
}

export function inferUefaWeatherIcon(conditionLabel: string): UefaWeatherIconKind {
  const c = conditionLabel.toLowerCase();
  if (/storm|thunder/.test(c)) return 'storm';
  if (/snow|sleet|ice|sub-zero/.test(c)) return 'snow';
  if (/rain|shower|drizzle|wet/.test(c)) return 'rain';
  if (/fog|mist|haze/.test(c)) return 'fog';
  if (/wind|breeze|gale|gust/.test(c)) return 'wind';
  if (/crisp night|night/.test(c)) return 'crisp-night';
  if (/partly|cloud|variable|overcast/.test(c)) return 'partly-cloudy';
  if (/clear|sun|fair/.test(c)) return 'partly-cloudy';
  return 'partly-cloudy';
}

export const UefaWeatherLineIcon: React.FC<{
  kind: UefaWeatherIconKind;
  className?: string;
}> = ({ kind, className = 'w-12 h-12' }) => {
  const stroke = '#18222e';

  switch (kind) {
    case 'clear-sun':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="12" stroke={stroke} strokeWidth="2.4" />
          <path
            d="M32 9v6M32 49v6M9 32h6M49 32h6M15.7 15.7l4.3 4.3M44 44l4.3 4.3M48.3 15.7L44 20M20 44l-4.3 4.3"
            stroke={stroke}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'crisp-night':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path
            d="M40.5 14.5a16 16 0 1 0 10.8 25.7 13.5 13.5 0 0 1-10.8-25.7Z"
            stroke={stroke}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d="M47 16v5M44.5 18.5h5M52 25v3M50.5 26.5h3"
            stroke={stroke}
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'rain':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path
            d="M20 38h25a9 9 0 0 0 1.4-17.9A13 13 0 0 0 21.5 18a10 10 0 0 0-1.5 20Z"
            stroke={stroke}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d="M23 44l-3 8M33 44l-3 8M43 44l-3 8"
            stroke="#1e76c6"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'snow':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path
            d="M20 36h25a8.5 8.5 0 0 0 1.3-16.9A12.5 12.5 0 0 0 21.5 17a9.5 9.5 0 0 0-1.5 19Z"
            stroke={stroke}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d="M24 43v8M20.5 45l7 4M27.5 45l-7 4M40 43v8M36.5 45l7 4M43.5 45l-7 4"
            stroke="#1e76c6"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'fog':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path
            d="M19 32h26a8 8 0 0 0 1.2-15.9A12 12 0 0 0 21 15a9 9 0 0 0-2 17Z"
            stroke={stroke}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d="M14 39h36M18 45h28M15 51h32"
            stroke={stroke}
            strokeWidth="2.3"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'wind':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path
            d="M11 25h31a6 6 0 1 0-5.4-8.6M11 34h39a5.5 5.5 0 1 1-4.9 8M14 43h22a4.5 4.5 0 1 1-4 6.5"
            stroke={stroke}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'storm':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path
            d="M20 36h25a8.5 8.5 0 0 0 1.3-16.9A12.5 12.5 0 0 0 21.5 17a9.5 9.5 0 0 0-1.5 19Z"
            stroke={stroke}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d="M34 39l-6 9h7l-5 9"
            stroke="#1e76c6"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'partly-cloudy':
    default:
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          {/* 8-ray sun matching classic UEFA broadcast weather bug */}
          <path
            d="M27 11v5M27 45v5M8 28h5M13.5 14.5l3.6 3.6M40.5 14.5l-3.6 3.6M13.5 41.5l3.6-3.6"
            stroke={stroke}
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          <path
            d="M36.8 29.5A10.5 10.5 0 1 0 26.5 38.5"
            stroke={stroke}
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          {/* Foreground crisp cloud */}
          <path
            d="M31 44h19.5a6.5 6.5 0 0 0 1-12.9A9.2 9.2 0 0 0 33.5 29a7.5 7.5 0 0 0-2.5 15Z"
            fill="#e8eff6"
            stroke={stroke}
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
};

export interface UefaWeatherBugProps {
  city: string;
  country: string;
  dayLabel?: string;
  localTimeLabel?: string;
  temperatureC: number;
  conditionLabel: string;
  windKmh?: number;
  humidityPct?: number;
  pitchSurfaceState?: string;
  roofMitigated?: boolean;
  variant?: 'broadcast' | 'wide' | 'compact';
  className?: string;
}

export const UefaWeatherBug: React.FC<UefaWeatherBugProps> = ({
  city,
  country,
  dayLabel = 'Saturday',
  localTimeLabel = '8:45 P.M. LOCAL',
  temperatureC,
  conditionLabel,
  windKmh,
  humidityPct,
  pitchSurfaceState,
  roofMitigated = false,
  variant = 'broadcast',
  className = '',
}) => {
  const tempF = celsiusToFahrenheit(temperatureC);
  const iconKind = inferUefaWeatherIcon(conditionLabel);
  const isCompact = variant === 'compact';
  const isWide = variant === 'wide';

  return (
    <div
      data-testid="uefa-weather-bug"
      aria-label={`UEFA Broadcast Weather: ${dayLabel}, ${city}, ${country}, ${localTimeLabel}, ${temperatureC} degrees Celsius (${tempF} degrees Fahrenheit), ${conditionLabel}`}
      className={`overflow-hidden rounded-sm border border-slate-300/60 dark:border-white/15 shadow-[0_12px_28px_-10px_rgba(2,8,23,0.55)] select-none ${
        isWide ? 'w-full' : isCompact ? 'w-full' : 'w-full max-w-[340px]'
      } ${className}`}
    >
      {/* Upper Dark UEFA Broadcast Header Band: "Saturday; Kyiv, Ukraine" */}
      <div
        className={`flex items-center justify-between gap-3 bg-gradient-to-r from-[#111c2c] via-[#17273c] to-[#111c2c] text-white border-b border-white/15 ${
          isCompact ? 'px-3 py-1.5 text-xs' : 'px-3.5 py-1.5 text-sm'
        }`}
      >
        <span className="font-sans font-normal tracking-[0.015em] truncate">
          {dayLabel}; {city}, {country}
        </span>
        {roofMitigated && (
          <span
            title="Retractable canopy active"
            className="inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-wider text-sky-300 shrink-0"
          >
            <Shield className="w-3 h-3" />
            <span>Roof</span>
          </span>
        )}
      </div>

      {/* Lower Frosted Silver-Ice Broadcast Body */}
      <div
        className={`relative bg-gradient-to-b from-[#edf3f8] via-[#e2ebf3] to-[#d4e0ec] text-[#141c24] ${
          isWide
            ? 'px-4 py-3 grid grid-cols-1 sm:grid-cols-[auto_1fr] items-center gap-4'
            : isCompact
              ? 'px-3 py-2 flex items-center justify-between gap-3'
              : 'px-3.5 py-2.5 flex items-center justify-between gap-3'
        }`}
      >
        {/* Left Weather Line Icon + Local Time & Dual °C/°F Stack */}
        <div
          className={`flex items-center ${
            isWide ? 'gap-4 sm:pr-5 sm:border-r sm:border-[#18222e]/20' : 'w-full justify-between gap-3 pr-2.5 border-r border-[#18222e]/25'
          }`}
        >
          <UefaWeatherLineIcon
            kind={iconKind}
            className={isCompact ? 'w-11 h-11 shrink-0' : 'w-14 h-14 shrink-0'}
          />

          <div className={isWide ? 'text-left' : 'text-right'}>
            <div
              className={`font-sans font-medium uppercase tracking-[0.03em] text-[#18222e] tabular-nums ${
                isCompact ? 'text-[11px]' : 'text-[13px]'
              }`}
            >
              {localTimeLabel}
            </div>
            <div
              data-testid="uefa-weather-temp"
              className={`font-sans font-semibold tracking-tight text-[#1e78c8] tabular-nums leading-tight ${
                isCompact ? 'text-xl' : 'text-2xl sm:text-[26px]'
              }`}
            >
              {temperatureC}°C/{tempF}°F
            </div>
          </div>
        </div>

        {/* Wide Mode Auxiliary Pitch & Atmospheric Strip (Clean Unboxed Typography) */}
        {isWide && (
          <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-1.5 text-xs text-[#223042]">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-[#4b5d73]">
                Matchday Sky &amp; Turf
              </div>
              <div className="font-semibold text-[#111c2c]">
                {conditionLabel}
                {pitchSurfaceState ? ` · ${pitchSurfaceState}` : ''}
              </div>
            </div>
            {(windKmh !== undefined || humidityPct !== undefined) && (
              <div className="font-mono text-[11px] tabular-nums text-[#2c3d52] flex items-center gap-2">
                {windKmh !== undefined && <span>Wind {windKmh} km/h</span>}
                {windKmh !== undefined && humidityPct !== undefined && (
                  <span aria-hidden="true">·</span>
                )}
                {humidityPct !== undefined && <span>RH {humidityPct}%</span>}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Slim Bottom UEFA Nations League Broadcast Strip (Non-Wide Modes when details provided) */}
      {!isWide && (conditionLabel || pitchSurfaceState) && (
        <div className="bg-[#0e192b] px-3 py-1 flex items-center justify-between gap-2 text-[10px] font-mono text-slate-200 border-t border-[#18222e]/15 tabular-nums">
          <span className="truncate">{conditionLabel}</span>
          <span className="text-sky-300 shrink-0">
            {[
              windKmh !== undefined ? `${windKmh} km/h` : null,
              pitchSurfaceState ?? null,
            ]
              .filter(Boolean)
              .join(' · ')}
          </span>
        </div>
      )}
    </div>
  );
};
