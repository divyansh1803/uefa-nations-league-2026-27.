import React from 'react';
import {
  getEuropeanWorldCupRecord,
  RODRI_WORLD_CHAMPIONS_BADGE_URL,
  WORLD_CUP_TROPHY_ICON_URL,
} from '../../data/federationCrests';

interface WorldCupWinnerBadgeProps {
  teamIdOrCode: string;
  variant?: 'icon' | 'compact' | 'detailed';
  size?: 'xs' | 'sm' | 'md';
  className?: string;
}

export const WorldCupWinnerBadge: React.FC<WorldCupWinnerBadgeProps> = ({
  teamIdOrCode,
  variant = 'icon',
  size = 'sm',
  className = '',
}) => {
  const record = getEuropeanWorldCupRecord(teamIdOrCode);
  if (!record) return null;

  const titleTooltip = `${record.name} · FIFA World Cup Winner (${record.titles}×): ${record.years.join(', ')}`;

  const imgSizeClass =
    size === 'xs' ? 'w-4 h-4' : size === 'md' ? 'w-7 h-7' : 'w-5 h-5';

  if (variant === 'icon') {
    return (
      <span
        title={titleTooltip}
        aria-label={titleTooltip}
        className={`inline-flex items-center justify-center rounded-md bg-black/80 border border-amber-400/60 p-0.5 shadow-[0_0_10px_rgba(250,204,21,0.35)] shrink-0 ${className}`}
      >
        <img
          src={WORLD_CUP_TROPHY_ICON_URL}
          alt={`FIFA World Cup Winner (${record.years.join(', ')})`}
          className={`${imgSizeClass} object-contain rounded-[2px]`}
        />
      </span>
    );
  }

  if (variant === 'compact') {
    return (
      <span
        title={titleTooltip}
        aria-label={titleTooltip}
        className={`inline-flex items-center gap-1 rounded-md bg-[#0b1022]/90 border border-amber-400/55 px-1.5 py-0.5 text-[10px] font-mono font-bold text-amber-300 shadow-sm shrink-0 whitespace-nowrap ${className}`}
      >
        <img
          src={WORLD_CUP_TROPHY_ICON_URL}
          alt="FIFA World Cup Trophy"
          className="w-3.5 h-3.5 object-contain rounded-[2px]"
        />
        <span>{record.titles}×</span>
      </span>
    );
  }

  return (
    <span
      title={titleTooltip}
      aria-label={titleTooltip}
      className={`inline-flex items-center gap-1.5 rounded-lg bg-[#0b1022]/95 border border-amber-400/60 px-2 py-1 text-[11px] font-mono font-semibold text-amber-200 shadow-[0_0_14px_rgba(250,204,21,0.22)] shrink-0 ${className}`}
    >
      <img
        src={WORLD_CUP_TROPHY_ICON_URL}
        alt="FIFA World Cup Trophy"
        className="w-4 h-4 object-contain rounded-[2px] shrink-0"
      />
      <span className="text-amber-300 font-bold">{record.titles}× World Cup</span>
      <span className="text-slate-300 font-normal">({record.years.join(', ')})</span>
    </span>
  );
};

interface RodriWorldChampionBadgeProps {
  variant?: 'inline' | 'banner';
  className?: string;
}

export const RodriWorldChampionBadge: React.FC<RodriWorldChampionBadgeProps> = ({
  variant = 'inline',
  className = '',
}) => {
  const caption =
    'Rodri — 2026 FIFA World Cup Winning Captain · Spain vs Argentina (July 19, 2026, MetLife Stadium)';

  if (variant === 'banner') {
    return (
      <div
        title={caption}
        className={`rounded-xl border border-amber-500/45 bg-gradient-to-r from-amber-500/15 via-yellow-500/10 to-amber-500/5 px-3.5 py-2.5 flex items-center gap-3 ${className}`}
      >
        <div className="w-11 h-12 rounded-lg overflow-hidden border border-amber-400/70 bg-[#0b1022] shadow-[0_0_14px_rgba(245,184,0,0.3)] shrink-0">
          <img
            src={RODRI_WORLD_CHAMPIONS_BADGE_URL}
            alt="FIFA World Champions 2026 Golden Shield Badge"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-extrabold uppercase tracking-wider text-amber-700 dark:text-[#F5B800]">
              World Cup Winner
            </span>
            <span className="text-[10px] font-mono text-slate-600 dark:text-amber-200/80">
              FIFA World Champions 2026
            </span>
          </div>
          <p className="text-[11px] text-slate-700 dark:text-slate-200 leading-snug mt-0.5">
            Official World Cup-winning captain — captained Spain to victory against Argentina on July 19, 2026, at MetLife Stadium.
          </p>
        </div>
      </div>
    );
  }

  return (
    <span
      title={caption}
      data-testid="rodri-world-cup-winner-badge"
      className={`inline-flex items-center gap-1.5 rounded-md bg-gradient-to-r from-amber-500/20 to-yellow-500/15 border border-amber-500/55 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 dark:text-amber-300 shadow-sm shrink-0 whitespace-nowrap ${className}`}
    >
      <img
        src={RODRI_WORLD_CHAMPIONS_BADGE_URL}
        alt="FIFA World Champions 2026 Badge"
        className="w-4 h-4 object-cover rounded-[3px] border border-amber-400/60 shrink-0"
      />
      <span>World Cup Winner</span>
    </span>
  );
};
