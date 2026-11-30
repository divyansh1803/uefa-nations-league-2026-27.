import React from 'react';
import { NationalTeam } from '../../types/competition';
import { getAccessibleTextOn, getNationalTeamColors } from '../../data/nationalTeamColors';
import { NationalFlag } from './NationalFlag';
import { LeagueDiamondBadge } from './NationsBrand';
import { WorldCupWinnerBadge } from './WorldCupWinnerBadge';

interface NationalHeaderBannerProps {
  team: NationalTeam;
  compact?: boolean;
  subtitleExtra?: string;
  rightSlot?: React.ReactNode;
  onClick?: () => void;
  className?: string;
}

/**
 * Resolves a rich, high-contrast solid banner fill from the nation's verified palette.
 * Nations whose primary shirt/flag field is pure white use their secondary federation colour
 * (e.g. England -> #CE1124 / #11224D navy, Georgia -> #B91C1C, Bulgaria -> #007A57).
 */
export function resolveBannerFill(teamId: string): string {
  const profile = getNationalTeamColors(teamId);
  if (profile.primary.toUpperCase() === '#FFFFFF') {
    if (profile.secondary.toUpperCase() !== '#FFFFFF') {
      return profile.secondary;
    }
    return '#132452';
  }
  return profile.primary;
}

export const NationalHeaderBanner: React.FC<NationalHeaderBannerProps> = ({
  team,
  compact = false,
  subtitleExtra,
  rightSlot,
  onClick,
  className = '',
}) => {
  const colors = getNationalTeamColors(team.id);
  const bgColor = resolveBannerFill(team.id);
  const textColor = getAccessibleTextOn(bgColor);
  const mutedTextColor =
    textColor === '#091026' ? 'rgba(9, 16, 38, 0.78)' : 'rgba(248, 250, 252, 0.86)';

  const inner = (
    <div
      className={`relative overflow-hidden flex flex-wrap items-center justify-between gap-x-6 gap-y-4 ${
        compact ? 'px-4 py-3.5' : 'px-6 py-5 sm:px-8 sm:py-7'
      } ${className}`}
      style={{
        background: `linear-gradient(125deg, ${bgColor} 0%, ${bgColor} 78%, ${colors.tertiary}dd 100%)`,
        color: textColor,
      }}
    >
      {/* Subtle watermark diamond / crest motif */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-8 -top-10 w-64 h-64 rotate-45 border-[18px] rounded-2xl opacity-[0.07]"
        style={{ borderColor: textColor }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-12 -bottom-16 w-48 h-48 rotate-45 border-[12px] rounded-2xl opacity-[0.06]"
        style={{ borderColor: textColor }}
      />

      <div className="relative z-10 flex items-center gap-4 sm:gap-5 min-w-[240px] flex-1">
        <NationalFlag
          code={team.code}
          name={team.name}
          shape="diamond"
          size={compact ? 'lg' : '2xl'}
          className="drop-shadow-[0_8px_20px_rgba(0,0,0,0.45)]"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-x-3 gap-y-2 flex-wrap">
            <h2
              className={`font-sans font-extrabold tracking-tight leading-[1.06] ${
                compact ? 'text-xl sm:text-2xl' : 'text-3xl sm:text-4xl lg:text-[2.65rem]'
              }`}
              style={{ color: textColor }}
            >
              {team.name}
            </h2>
            <WorldCupWinnerBadge
              teamIdOrCode={team.id}
              variant={compact ? 'compact' : 'detailed'}
              size={compact ? 'xs' : 'sm'}
            />
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs sm:text-sm font-medium">
            <span style={{ color: mutedTextColor }}>League</span>
            <LeagueDiamondBadge league={team.league} showLabel={false} size="sm" />
            {subtitleExtra && (
              <span className="font-mono text-[11px] opacity-90" style={{ color: mutedTextColor }}>
                · {subtitleExtra}
              </span>
            )}
          </div>
        </div>
      </div>

      {rightSlot && <div className="relative z-10 max-w-full">{rightSlot}</div>}
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="w-full text-left cursor-pointer transition-transform hover:scale-[1.01] focus:outline-none"
      >
        {inner}
      </button>
    );
  }

  return inner;
};
