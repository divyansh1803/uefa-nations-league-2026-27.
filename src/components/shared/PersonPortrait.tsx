import React, { useEffect, useState } from 'react';
import {
  getPlayerPortraitUrl,
  resolvePlayerPortraitWithFallback,
} from '../../services/playerImageService';
import { getNationalTeamColors } from '../../data/nationalTeamColors';

interface PersonPortraitProps {
  name: string;
  teamId: string;
  shirtNumber?: number;
  isCaptain?: boolean;
  roleLabel?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  shape?: 'rounded' | 'circle';
  neutralPlaceholder?: boolean;
}

const FRAME_SIZES: Record<NonNullable<PersonPortraitProps['size']>, string> = {
  xs: 'w-9 h-9',
  sm: 'w-11 h-11',
  md: 'w-14 h-14',
  lg: 'w-16 h-16',
};

export const PersonPortrait: React.FC<PersonPortraitProps> = ({
  name,
  teamId,
  shirtNumber = 10,
  isCaptain = false,
  roleLabel,
  size = 'md',
  shape = 'rounded',
  neutralPlaceholder = false,
}) => {
  const staticPortraitUrl = getPlayerPortraitUrl(name);
  const [resolvedUrl, setResolvedUrl] = useState<string | undefined>(staticPortraitUrl);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setImgFailed(false);
    setResolvedUrl(staticPortraitUrl);

    if (!staticPortraitUrl && name) {
      resolvePlayerPortraitWithFallback(name).then((fallbackUrl) => {
        if (active && fallbackUrl) {
          setResolvedUrl(fallbackUrl);
        }
      });
    }

    return () => {
      active = false;
    };
  }, [name, staticPortraitUrl]);

  const handleImageError = () => {
    if (resolvedUrl === staticPortraitUrl && name) {
      resolvePlayerPortraitWithFallback(name, { bypassStatic: true }).then((fallbackUrl) => {
        if (fallbackUrl && fallbackUrl !== resolvedUrl) {
          setResolvedUrl(fallbackUrl);
          setImgFailed(false);
        } else {
          setImgFailed(true);
        }
      });
    } else {
      setImgFailed(true);
    }
  };

  const colors = getNationalTeamColors(teamId);
  const baseFill = colors.kitColors.homePrimary === '#FFFFFF' ? '#1E3A8A' : colors.kitColors.homePrimary;
  const trimFill = colors.kitColors.homeSecondary === baseFill ? '#FFFFFF' : colors.kitColors.homeSecondary;

  const badgeText = isCaptain ? 'C' : roleLabel ?? `#${shirtNumber}`;
  const shapeClass = shape === 'circle' ? 'rounded-full' : 'rounded-2xl';

  return (
    <div
      className={`relative ${FRAME_SIZES[size]} ${shapeClass} overflow-hidden border-2 bg-slate-100 dark:bg-[#0a1024] shrink-0 flex items-center justify-center shadow-lg`}
      style={{
        borderColor: colors.accent,
        boxShadow: `0 6px 18px -6px ${colors.accent}66`,
      }}
    >
      {resolvedUrl && !imgFailed ? (
        <img
          src={resolvedUrl}
          alt={name}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={handleImageError}
          className="w-full h-full object-cover object-top"
        />
      ) : neutralPlaceholder ? (
        <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
          <rect width="48" height="48" fill="#131C3A" />
          <circle cx="24" cy="17" r="8" fill="#64748B" />
          <path d="M10 44 C10 33 16 28 24 28 C32 28 38 33 38 44 Z" fill="#475569" />
        </svg>
      ) : (
        <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id={`kit-${teamId}-${shirtNumber}-${size}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={baseFill} />
              <stop offset="100%" stopColor={colors.tertiary} />
            </linearGradient>
          </defs>
          <rect width="48" height="48" fill="#0d1530" />
          <path
            d="M11 16 L18 11 L30 11 L37 16 L34 24 L31 22 L31 44 L17 44 L17 22 L14 24 Z"
            fill={`url(#kit-${teamId}-${shirtNumber}-${size})`}
            stroke={trimFill}
            strokeWidth="1.5"
          />
          <text
            x="24"
            y="30"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="10"
            fontWeight="700"
            fontFamily="JetBrains Mono, monospace"
          >
            {roleLabel ?? shirtNumber}
          </text>
        </svg>
      )}

      {size !== 'xs' && (
        <span
          className={`absolute bottom-0.5 right-0.5 px-1 h-4 min-w-[16px] rounded text-[9px] font-mono font-bold flex items-center justify-center border border-[#091026]/80 ${
            isCaptain ? 'bg-[#F5B800] text-[#091026]' : 'bg-[#091026]/90 text-white'
          }`}
        >
          {badgeText}
        </span>
      )}
    </div>
  );
};
