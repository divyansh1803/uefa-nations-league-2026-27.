import React, { useState } from 'react';
import { getFederationCrest, FederationCrestShape } from '../../data/federationCrests';
import { getAccessibleTextOn, getNationalTeamColors } from '../../data/nationalTeamColors';
import { useDisplayPreferences } from '../../context/DisplayPreferencesContext';

export type CrestSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl';
export type NeonGlowIntensity = 'soft' | 'vivid' | 'max';

interface NationCrestProps {
  code: string;
  name?: string;
  size?: CrestSize;
  neonColor?: string;
  neonIntensity?: NeonGlowIntensity;
  showHalo?: boolean;
  className?: string;
  showShadow?: boolean;
  eager?: boolean;
}

const SIZE_CLASSES: Record<CrestSize, string> = {
  xs: 'w-6 h-6',
  sm: 'w-8 h-8',
  md: 'w-12 h-12',
  lg: 'w-16 h-16',
  xl: 'w-20 h-20',
  '2xl': 'w-24 h-24',
  '3xl': 'w-28 h-28 sm:w-32 sm:h-32',
  '4xl': 'w-32 h-32 sm:w-40 sm:h-40',
};

function buildNeonFilter(neonColor?: string, intensity: NeonGlowIntensity = 'vivid', showShadow = true): string | undefined {
  if (!neonColor) {
    return showShadow ? 'drop-shadow(0 6px 14px rgba(0, 0, 0, 0.55))' : undefined;
  }
  switch (intensity) {
    case 'soft':
      return `drop-shadow(0 0 8px ${neonColor}aa) drop-shadow(0 0 18px ${neonColor}55)`;
    case 'max':
      return `drop-shadow(0 0 7px rgba(255,255,255,0.65)) drop-shadow(0 0 18px ${neonColor}) drop-shadow(0 0 40px ${neonColor}cc) drop-shadow(0 0 64px ${neonColor}66)`;
    case 'vivid':
    default:
      return `drop-shadow(0 0 5px rgba(255,255,255,0.45)) drop-shadow(0 0 14px ${neonColor}dd) drop-shadow(0 0 30px ${neonColor}88)`;
  }
}

const FallbackHeraldicSvg: React.FC<{
  code: string;
  acronym: string;
  shape: FederationCrestShape;
  stars: number;
  primary: string;
  secondary: string;
  accent: string;
  style?: React.CSSProperties;
}> = ({ code, acronym, shape, stars, primary, secondary, accent, style }) => {
  const textFill = getAccessibleTextOn(primary);
  const starPositions =
    stars === 1
      ? [50]
      : stars === 2
        ? [41, 59]
        : stars === 3
          ? [33, 50, 67]
          : stars >= 4
            ? [26, 42, 58, 74]
            : [];

  return (
    <svg viewBox="0 0 100 116" className="w-full h-full relative z-10" style={style} aria-hidden="true">
      {starPositions.map((sx, idx) => (
        <polygon
          key={idx}
          points={`${sx},3 ${sx + 2.4},9.2 ${sx + 8.8},9.4 ${sx + 3.8},13.2 ${sx + 5.6},19.4 ${sx},15.8 ${sx - 5.6},19.4 ${sx - 3.8},13.2 ${sx - 8.8},9.4 ${sx - 2.4},9.2`}
          fill="#E5B94C"
        />
      ))}

      {shape === 'roundel' && (
        <>
          <circle cx="50" cy="66" r="40" fill={primary} stroke={accent} strokeWidth="4" />
          <circle cx="50" cy="66" r="32" fill="none" stroke={secondary} strokeWidth="2" strokeOpacity="0.8" />
        </>
      )}

      {shape === 'hexagon' && (
        <>
          <polygon
            points="50,22 86,42 86,86 50,108 14,86 14,42"
            fill={primary}
            stroke={accent}
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <polygon
            points="50,28 80,45 80,83 50,101 20,83 20,45"
            fill="none"
            stroke={secondary}
            strokeWidth="1.8"
            strokeOpacity="0.7"
          />
        </>
      )}

      {shape === 'cross' && (
        <>
          <path
            d="M36 22 H64 V42 H84 V70 H64 V92 L50 108 L36 92 V70 H16 V42 H36 Z"
            fill={primary}
            stroke={accent}
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <path
            d="M32 46 H68 V74 C68 85 50 96 50 96 C50 96 32 85 32 74 Z"
            fill={secondary}
            fillOpacity="0.22"
            stroke="#FFFFFF"
            strokeWidth="1.5"
          />
        </>
      )}

      {shape === 'crown' && (
        <>
          <path d="M33 22 L40 12 L50 19 L60 12 L67 22 Z" fill="#E5B94C" />
          <path
            d="M22 26 H78 V74 C78 92 50 108 50 108 C50 108 22 92 22 74 Z"
            fill={primary}
            stroke="#E5B94C"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
        </>
      )}

      {shape === 'shield' && (
        <>
          <path
            d="M20 26 Q50 19 80 26 V70 C80 90 50 108 50 108 C50 108 20 90 20 70 Z"
            fill={primary}
            stroke={accent}
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path
            d="M26 32 Q50 26 74 32 V68 C74 84 50 99 50 99 C50 99 26 84 26 68 Z"
            fill="none"
            stroke={secondary}
            strokeWidth="1.8"
            strokeOpacity="0.75"
          />
        </>
      )}

      <text
        x="50"
        y="64"
        textAnchor="middle"
        fill={textFill}
        fontSize="20"
        fontWeight="800"
        fontFamily="ui-sans-serif, system-ui, sans-serif"
        letterSpacing="1"
      >
        {acronym.slice(0, 5)}
      </text>
      <text
        x="50"
        y="83"
        textAnchor="middle"
        fill={textFill}
        fillOpacity="0.82"
        fontSize="11"
        fontWeight="700"
        fontFamily="ui-monospace, SFMono-Regular, monospace"
        letterSpacing="1.5"
      >
        {code.toUpperCase()}
      </text>
    </svg>
  );
};

export const NationCrest: React.FC<NationCrestProps> = ({
  code,
  name,
  size = 'lg',
  neonColor,
  neonIntensity = 'vivid',
  showHalo = true,
  className = '',
  showShadow = true,
  eager = false,
}) => {
  const { showLogos } = useDisplayPreferences();
  const [imgError, setImgError] = useState(false);

  const upperCode = code.toUpperCase();
  const crestMeta = getFederationCrest(upperCode);
  const colors = getNationalTeamColors(crestMeta?.teamId ?? upperCode.toLowerCase());
  const sizeClass = SIZE_CLASSES[size];
  const filterCss = buildNeonFilter(neonColor, neonIntensity, showShadow);

  if (!showLogos) {
    return (
      <span
        className={`inline-flex items-center justify-center rounded-lg border border-slate-300 dark:border-white/20 bg-slate-100 dark:bg-white/10 font-mono text-[10px] font-bold text-slate-800 dark:text-white shrink-0 ${sizeClass} ${className}`}
        style={
          neonColor
            ? {
                borderColor: neonColor,
                boxShadow: `0 0 14px ${neonColor}aa`,
              }
            : undefined
        }
        title={name ?? upperCode}
      >
        {crestMeta?.acronym ?? upperCode}
      </span>
    );
  }

  return (
    <span
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${sizeClass} ${className}`}
      title={crestMeta ? `${name ?? upperCode} · ${crestMeta.associationName}` : (name ?? upperCode)}
    >
      {neonColor && showHalo && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-2.5 rounded-full blur-md transition-opacity duration-200"
          style={{
            background:
              neonIntensity === 'max'
                ? `radial-gradient(circle, ${neonColor}7a 0%, ${neonColor}33 48%, transparent 74%)`
                : neonIntensity === 'soft'
                  ? `radial-gradient(circle, ${neonColor}40 0%, transparent 70%)`
                  : `radial-gradient(circle, ${neonColor}5c 0%, ${neonColor}22 50%, transparent 72%)`,
          }}
        />
      )}
      {crestMeta?.crestUrl && !imgError ? (
        <img
          src={crestMeta.crestUrl}
          alt={`${name ?? upperCode} football association crest`}
          referrerPolicy="no-referrer"
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          onError={() => setImgError(true)}
          style={filterCss ? { filter: filterCss } : undefined}
          className="relative z-10 w-full h-full object-contain transition-[filter,transform] duration-200"
        />
      ) : (
        <FallbackHeraldicSvg
          code={upperCode}
          acronym={crestMeta?.acronym ?? upperCode}
          shape={crestMeta?.crestShape ?? 'shield'}
          stars={crestMeta?.worldCups ?? 0}
          primary={colors.primary}
          secondary={colors.secondary}
          accent={colors.accent}
          style={filterCss ? { filter: filterCss } : undefined}
        />
      )}
    </span>
  );
};
