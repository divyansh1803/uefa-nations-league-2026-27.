import React, { useState } from 'react';
import { LeagueId } from '../../types/competition';
import { BRAND_LOGO_IMAGE } from '../../data/teamPhotos';

export const LEAGUE_BRAND_META: Record<
  LeagueId,
  {
    color: string;
    textClass: string;
    borderClass: string;
    softBgClass: string;
    label: string;
  }
> = {
  A: {
    color: '#E52B2B',
    textClass: 'text-rose-600 dark:text-[#F04444]',
    borderClass: 'border-[#E52B2B]/40',
    softBgClass: 'bg-[#E52B2B]/12 dark:bg-[#E52B2B]/15',
    label: 'LEAGUE A',
  },
  B: {
    color: '#2B8CE5',
    textClass: 'text-blue-600 dark:text-[#3B9DF5]',
    borderClass: 'border-[#2B8CE5]/40',
    softBgClass: 'bg-[#2B8CE5]/12 dark:bg-[#2B8CE5]/15',
    label: 'LEAGUE B',
  },
  C: {
    color: '#22B14C',
    textClass: 'text-emerald-700 dark:text-[#2FC85D]',
    borderClass: 'border-[#22B14C]/40',
    softBgClass: 'bg-[#22B14C]/12 dark:bg-[#22B14C]/15',
    label: 'LEAGUE C',
  },
  D: {
    color: '#F5B800',
    textClass: 'text-amber-700 dark:text-[#F7C72C]',
    borderClass: 'border-[#F5B800]/45',
    softBgClass: 'bg-[#F5B800]/15',
    label: 'LEAGUE D',
  },
};

export const NationsLeagueLogo: React.FC<{
  compact?: boolean;
  showSeason?: boolean;
  inverted?: boolean;
  className?: string;
}> = ({ compact = false, showSeason = false, inverted = false, className = '' }) => {
  const [logoImgFailed, setLogoImgFailed] = useState(false);
  const flagWidth = compact ? 32 : 46;
  const flagHeight = compact ? 34 : 50;

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      {!logoImgFailed ? (
        <div
          className={`shrink-0 rounded-lg overflow-hidden border border-slate-900/15 dark:border-sky-300/35 bg-white shadow-[0_4px_14px_rgba(15,23,42,0.16)] dark:shadow-[0_4px_14px_rgba(0,0,0,0.45)] ${
            compact ? 'w-9 h-9' : 'w-12 h-12'
          }`}
        >
          <img
            src={BRAND_LOGO_IMAGE}
            alt="UEFA Nations League emblem"
            onError={() => setLogoImgFailed(true)}
            className="w-full h-full object-cover object-center"
          />
        </div>
      ) : (
        <svg
          width={flagWidth}
          height={flagHeight}
          viewBox="0 0 64 70"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          className="shrink-0 drop-shadow-[0_4px_12px_rgba(0,0,0,0.45)]"
        >
          <path d="M6 12C6 9.8 7.8 8 10 8V66H6V12Z" fill="#FFFFFF" />
          <path
            d="M12 10C22 4 32 4 42 8C49 10.8 55 10.5 60 8.5V43.5C55 45.5 49 45.8 42 43C32 39 22 39 12 45V10Z"
            fill="#FFFFFF"
          />
          <path d="M12 10C18 6.5 23 5.8 27 6.2L20 14L12 10Z" fill="#E52B2B" />
          <path d="M27 6.2C33 6.2 37 7 42 8L33 15L27 6.2Z" fill="#F5B800" />
          <path d="M42 8C48 10.2 54 10.4 60 8.5L51 16L42 8Z" fill="#2B8CE5" />
          <path d="M20 14L27 6.2L33 15L26 21L20 14Z" fill="#182348" />
          <path d="M33 15L42 8L51 16L42 22L33 15Z" fill="#E52B2B" />
          <path d="M12 19L20 14L26 21L18 26L12 19Z" fill="#F5B800" />
          <path d="M26 21L33 15L42 22L34 28L26 21Z" fill="#22B14C" />
          <path d="M42 22L51 16L60 19L51 27L42 22Z" fill="#182348" />
          <path d="M51 16L60 8.5V19L51 16Z" fill="#22B14C" />
          <path d="M12 28L18 26L26 31L18 36L12 28Z" fill="#2B8CE5" />
          <path d="M26 21L34 28L26 35L18 26L26 21Z" fill="#E52B2B" />
          <path d="M34 28L42 22L51 27L42 35L34 28Z" fill="#F5B800" />
          <path d="M51 27L60 19V31L51 27Z" fill="#E52B2B" />
          <path d="M12 37L18 36L26 40C21 40.5 16 42 12 45V37Z" fill="#22B14C" />
          <path d="M26 35L34 28L42 35L34 40.5L26 35Z" fill="#2B8CE5" />
          <path d="M42 35L51 27L60 31V43.5C55 45.2 49 45.2 42 43L42 35Z" fill="#22B14C" />
          <circle cx="34" cy="24.5" r="2.6" fill="#FFFFFF" />
          <circle cx="22.5" cy="18.5" r="2.2" fill="#2B8CE5" />
          <circle cx="46.5" cy="31" r="2.3" fill="#182348" />
        </svg>
      )}

      {/* Stacked UEFA NATIONS LEAGUE wordmark */}
      <div className="leading-none flex flex-col">
        <span
          className={`font-display font-bold tracking-[0.14em] ${
            inverted ? 'text-slate-200' : 'text-slate-600 dark:text-slate-200'
          } ${compact ? 'text-[10px]' : 'text-xs'}`}
        >
          UEFA
        </span>
        <span
          className={`font-display font-bold tracking-[0.04em] ${
            inverted ? 'text-white' : 'text-slate-900 dark:text-white'
          } ${compact ? 'text-sm leading-[0.95]' : 'text-xl leading-[0.95]'}`}
        >
          NATIONS
        </span>
        <div className="flex items-center gap-1.5">
          <span
            className={`font-display font-bold tracking-[0.04em] ${
              inverted ? 'text-white' : 'text-slate-900 dark:text-white'
            } ${compact ? 'text-sm leading-[0.95]' : 'text-xl leading-[0.95]'}`}
          >
            LEAGUE
          </span>
          {showSeason && (
            <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-900/8 dark:bg-white/12 text-slate-800 dark:text-slate-100">
              26/27
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export const LeagueDiamondBadge: React.FC<{
  league: LeagueId;
  showLabel?: boolean;
  size?: 'sm' | 'md';
  className?: string;
}> = ({ league, showLabel = true, size = 'md', className = '' }) => {
  const meta = LEAGUE_BRAND_META[league];
  const dim = size === 'sm' ? 'w-5 h-5 text-[11px]' : 'w-7 h-7 text-sm';

  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      {showLabel && (
        <span
          className={`font-display font-bold tracking-wider ${
            size === 'sm' ? 'text-sm' : 'text-lg'
          }`}
          style={{ color: meta.color }}
        >
          {meta.label}
        </span>
      )}
      <span
        className={`relative inline-flex items-center justify-center shrink-0 rotate-45 rounded-[3px] shadow-sm ${dim}`}
        style={{ backgroundColor: meta.color }}
        aria-hidden={!showLabel}
      >
        <span className="-rotate-45 font-display font-bold text-white leading-none">
          {league}
        </span>
      </span>
    </span>
  );
};

export const MosaicRibbonBar: React.FC<{
  heightClass?: string;
  className?: string;
}> = ({ heightClass = 'h-1.5', className = '' }) => {
  return (
    <div
      className={`w-full overflow-hidden ${heightClass} ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 1200 24"
        preserveAspectRatio="none"
        className="w-full h-full block"
      >
        <defs>
          <pattern id="unl-mosaic-strip" width="120" height="24" patternUnits="userSpaceOnUse">
            <rect width="120" height="24" fill="#FFFFFF" />
            <polygon points="0,0 24,0 12,12" fill="#E52B2B" />
            <polygon points="0,24 24,24 12,12" fill="#2B8CE5" />
            <polygon points="24,0 48,0 36,12" fill="#F5B800" />
            <polygon points="24,24 48,24 36,12" fill="#22B14C" />
            <circle cx="36" cy="12" r="6" fill="#FFFFFF" />
            <polygon points="48,0 72,0 60,12" fill="#181E38" />
            <polygon points="48,24 72,24 60,12" fill="#E52B2B" />
            <polygon points="72,0 96,0 84,12" fill="#22B14C" />
            <polygon points="72,24 96,24 84,12" fill="#F5B800" />
            <circle cx="84" cy="12" r="5.5" fill="#2B8CE5" />
            <polygon points="96,0 120,0 108,12" fill="#2B8CE5" />
            <polygon points="96,24 120,24 108,12" fill="#181E38" />
          </pattern>
        </defs>
        <rect width="1200" height="24" fill="url(#unl-mosaic-strip)" />
      </svg>
    </div>
  );
};
