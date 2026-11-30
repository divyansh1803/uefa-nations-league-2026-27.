import React, { useState } from 'react';
import { getWikiFlagUrl } from '../../data/flagRegistry';

interface NationalFlagProps {
  code: string;
  name?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl';
  shape?: 'rect' | 'diamond';
  neonColor?: string;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<NationalFlagProps['size']>, string> = {
  xs: 'w-6 h-4 rounded-[3px]',
  sm: 'w-8 h-[22px] rounded-[3px]',
  md: 'w-11 h-[30px] rounded-[4px]',
  lg: 'w-14 h-10 rounded-[5px]',
  xl: 'w-16 h-11 rounded-[6px]',
  '2xl': 'w-20 h-14 rounded-[7px]',
  '3xl': 'w-24 h-16 rounded-[8px]',
};

const DIAMOND_SIZE_CLASSES: Record<NonNullable<NationalFlagProps['size']>, string> = {
  xs: 'w-7 h-7',
  sm: 'w-9 h-9',
  md: 'w-12 h-12',
  lg: 'w-16 h-16',
  xl: 'w-20 h-20',
  '2xl': 'w-24 h-24',
  '3xl': 'w-32 h-32',
};

type FlagSpec =
  | { kind: 'h3'; colors: [string, string, string] }
  | { kind: 'h2'; colors: [string, string] }
  | { kind: 'v3'; colors: [string, string, string] }
  | { kind: 'nordic'; bg: string; cross: string; inner?: string }
  | { kind: 'custom'; id: string };

const FLAG_SPECS: Record<string, FlagSpec> = {
  ESP: { kind: 'custom', id: 'ESP' },
  CRO: { kind: 'custom', id: 'CRO' },
  ITA: { kind: 'v3', colors: ['#008C45', '#F4F5F0', '#CD212A'] },
  NED: { kind: 'h3', colors: ['#AE1C28', '#FFFFFF', '#21468B'] },
  FRA: { kind: 'v3', colors: ['#002395', '#FFFFFF', '#ED2939'] },
  POR: { kind: 'custom', id: 'POR' },
  BEL: { kind: 'v3', colors: ['#000000', '#FAE042', '#ED2939'] },
  DEN: { kind: 'nordic', bg: '#C60C30', cross: '#FFFFFF' },
  GER: { kind: 'h3', colors: ['#000000', '#DD0000', '#FFCE00'] },
  ENG: { kind: 'custom', id: 'ENG' },
  SUI: { kind: 'custom', id: 'SUI' },
  AUT: { kind: 'h3', colors: ['#ED2939', '#FFFFFF', '#ED2939'] },
  NOR: { kind: 'nordic', bg: '#BA0C2F', cross: '#FFFFFF', inner: '#00205B' },
  TUR: { kind: 'custom', id: 'TUR' },
  CZE: { kind: 'custom', id: 'CZE' },
  SRB: { kind: 'h3', colors: ['#C6363C', '#0C4076', '#FFFFFF'] },
  SCO: { kind: 'custom', id: 'SCO' },
  POL: { kind: 'h2', colors: ['#FFFFFF', '#DC143C'] },
  HUN: { kind: 'h3', colors: ['#CE2939', '#FFFFFF', '#477050'] },
  ISR: { kind: 'custom', id: 'ISR' },
  UKR: { kind: 'h2', colors: ['#005BBB', '#FFD500'] },
  GRE: { kind: 'custom', id: 'GRE' },
  WAL: { kind: 'custom', id: 'WAL' },
  GEO: { kind: 'custom', id: 'GEO' },
  IRL: { kind: 'v3', colors: ['#169B62', '#FFFFFF', '#FF883E'] },
  SVN: { kind: 'custom', id: 'SVN' },
  SWE: { kind: 'nordic', bg: '#006AA7', cross: '#FECC00' },
  ROU: { kind: 'v3', colors: ['#002B7F', '#FCD116', '#CE1126'] },
  FIN: { kind: 'custom', id: 'FIN' },
  BIH: { kind: 'custom', id: 'BIH' },
  MKD: { kind: 'custom', id: 'MKD' },
  NIR: { kind: 'custom', id: 'GBR' },
  SVK: { kind: 'h3', colors: ['#FFFFFF', '#0B4EA2', '#EE1C25'] },
  ISL: { kind: 'nordic', bg: '#02529C', cross: '#FFFFFF', inner: '#DC1E35' },
  ALB: { kind: 'custom', id: 'ALB' },
  MNE: { kind: 'custom', id: 'MNE' },
  BUL: { kind: 'h3', colors: ['#FFFFFF', '#00966E', '#D62612'] },
  KOS: { kind: 'custom', id: 'KOS' },
  ARM: { kind: 'h3', colors: ['#D90012', '#0033A0', '#F2A800'] },
  KAZ: { kind: 'custom', id: 'KAZ' },
  LUX: { kind: 'h3', colors: ['#EA141D', '#FFFFFF', '#51ADDA'] },
  AZE: { kind: 'h3', colors: ['#00B5E2', '#EF3340', '#509E2F'] },
  EST: { kind: 'h3', colors: ['#0072CE', '#000000', '#FFFFFF'] },
  CYP: { kind: 'custom', id: 'CYP' },
  FRO: { kind: 'nordic', bg: '#FFFFFF', cross: '#005EB8', inner: '#EF3340' },
  LVA: { kind: 'custom', id: 'LVA' },
  LTU: { kind: 'h3', colors: ['#FDB913', '#006A44', '#C1272D'] },
  BLR: { kind: 'custom', id: 'BLR' },
  MDA: { kind: 'v3', colors: ['#003DA5', '#FFD200', '#CC092F'] },
  MLT: { kind: 'custom', id: 'MLT' },
  GIB: { kind: 'custom', id: 'GIB' },
  SMR: { kind: 'h2', colors: ['#FFFFFF', '#5EB6E4'] },
  LIE: { kind: 'h2', colors: ['#002B7F', '#CE1126'] },
  AND: { kind: 'v3', colors: ['#10069F', '#FEDD00', '#D50032'] },
};

function renderCustomFlag(id: string, shape: 'rect' | 'diamond' = 'rect'): React.ReactNode {
  switch (id) {
    case 'ESP':
      return (
        <>
          <rect width="30" height="5" y="0" fill="#AA151B" />
          <rect width="30" height="10" y="5" fill="#F1BF00" />
          <rect width="30" height="5" y="15" fill="#AA151B" />
          <rect x="6.5" y="7.5" width="3.5" height="5" rx="0.8" fill="#AA151B" />
        </>
      );
    case 'POR':
      return (
        <>
          <rect width="12" height="20" x="0" fill="#006600" />
          <rect width="18" height="20" x="12" fill="#FF0000" />
          <circle cx="12" cy="10" r="3.6" fill="#FFCC00" />
          <circle cx="12" cy="10" r="2.2" fill="#FFFFFF" />
        </>
      );
    case 'ENG':
      return (
        <>
          <rect width="30" height="20" fill="#FFFFFF" />
          <rect x="13" width="4" height="20" fill="#CE1124" />
          <rect y="8" width="30" height="4" fill="#CE1124" />
        </>
      );
    case 'SCO':
      return (
        <>
          <rect width="30" height="20" fill="#005EB8" />
          <line x1="0" y1="0" x2="30" y2="20" stroke="#FFFFFF" strokeWidth="3.8" />
          <line x1="30" y1="0" x2="0" y2="20" stroke="#FFFFFF" strokeWidth="3.8" />
        </>
      );
    case 'GBR':
      return (
        <>
          <rect width="30" height="20" fill="#012169" />
          <line x1="0" y1="0" x2="30" y2="20" stroke="#FFFFFF" strokeWidth="4" />
          <line x1="30" y1="0" x2="0" y2="20" stroke="#FFFFFF" strokeWidth="4" />
          <line x1="0" y1="0" x2="30" y2="20" stroke="#C8102E" strokeWidth="1.8" />
          <line x1="30" y1="0" x2="0" y2="20" stroke="#C8102E" strokeWidth="1.8" />
          <rect x="12" width="6" height="20" fill="#FFFFFF" />
          <rect y="7" width="30" height="6" fill="#FFFFFF" />
          <rect x="13.2" width="3.6" height="20" fill="#C8102E" />
          <rect y="8.2" width="30" height="3.6" fill="#C8102E" />
        </>
      );
    case 'SUI':
      return (
        <>
          <rect width="30" height="20" fill="#DA291C" />
          <rect x="13" y="4" width="4" height="12" fill="#FFFFFF" />
          <rect x="9" y="8" width="12" height="4" fill="#FFFFFF" />
        </>
      );
    case 'TUR':
      return (
        <>
          <rect width="30" height="20" fill="#E30A17" />
          <circle cx="11.5" cy="10" r="4.8" fill="#FFFFFF" />
          <circle cx="12.8" cy="10" r="3.8" fill="#E30A17" />
          <circle cx="17.5" cy="10" r="1.4" fill="#FFFFFF" />
        </>
      );
    case 'CZE':
      return (
        <>
          <rect width="30" height="10" y="0" fill="#FFFFFF" />
          <rect width="30" height="10" y="10" fill="#D7141A" />
          <polygon points="0,0 14,10 0,20" fill="#11457E" />
        </>
      );
    case 'CRO':
      return (
        <>
          <rect width="30" height="6.7" y="0" fill="#FF0000" />
          <rect width="30" height="6.7" y="6.65" fill="#FFFFFF" />
          <rect width="30" height="6.7" y="13.3" fill="#171796" />
          <rect x="12" y="6" width="6" height="7" fill="#FF0000" />
          <rect x="14" y="6" width="2" height="2.3" fill="#FFFFFF" />
          <rect x="12" y="8.3" width="2" height="2.3" fill="#FFFFFF" />
          <rect x="16" y="8.3" width="2" height="2.3" fill="#FFFFFF" />
        </>
      );
    case 'GRE':
      return (
        <>
          <rect width="30" height="20" fill="#0D5EAF" />
          <rect y="2.2" width="30" height="2.2" fill="#FFFFFF" />
          <rect y="6.6" width="30" height="2.2" fill="#FFFFFF" />
          <rect y="11" width="30" height="2.2" fill="#FFFFFF" />
          <rect y="15.4" width="30" height="2.2" fill="#FFFFFF" />
          <rect width="11" height="11" fill="#0D5EAF" />
          <rect x="4.5" width="2" height="11" fill="#FFFFFF" />
          <rect y="4.5" width="11" height="2" fill="#FFFFFF" />
        </>
      );
    case 'WAL':
      return (
        <>
          <rect width="30" height="10" y="0" fill="#FFFFFF" />
          <rect width="30" height="10" y="10" fill="#00AD36" />
          <ellipse cx="15" cy="10" rx="6" ry="3.5" fill="#D30731" />
        </>
      );
    case 'FIN':
      return shape === 'diamond' ? (
        <>
          <rect width="30" height="20" fill="#FFFFFF" />
          <rect x="10.8" width="4.4" height="20" fill="#003580" />
          <rect y="7.8" width="30" height="4.4" fill="#003580" />
        </>
      ) : (
        <>
          <rect width="30" height="20" fill="#FFFFFF" />
          <rect x="9" width="4.6" height="20" fill="#003580" />
          <rect y="7.7" width="30" height="4.6" fill="#003580" />
        </>
      );
    case 'GEO': {
      const crossCenters =
        shape === 'diamond'
          ? [
              { cx: 11.15, cy: 6.15 },
              { cx: 18.85, cy: 6.15 },
              { cx: 11.15, cy: 13.85 },
              { cx: 18.85, cy: 13.85 },
            ]
          : [
              { cx: 7.5, cy: 4.5 },
              { cx: 22.5, cy: 4.5 },
              { cx: 7.5, cy: 15.5 },
              { cx: 22.5, cy: 15.5 },
            ];
      const barSize = shape === 'diamond' ? 3.5 : 4;
      const barHalf = barSize / 2;
      const bolnisiScale = shape === 'diamond' ? 0.78 : 0.9;
      return (
        <>
          <rect width="30" height="20" fill="#FFFFFF" />
          <rect x={15 - barHalf} width={barSize} height="20" fill="#E4002B" />
          <rect y={10 - barHalf} width="30" height={barSize} fill="#E4002B" />
          {crossCenters.map((pt, idx) => (
            <g key={idx} transform={`translate(${pt.cx}, ${pt.cy}) scale(${bolnisiScale})`}>
              <path
                d="M-0.75,-2.1 L0.75,-2.1 L0.55,-0.55 L2.1,-0.75 L2.1,0.75 L0.55,0.55 L0.75,2.1 L-0.75,2.1 L-0.55,0.55 L-2.1,0.75 L-2.1,-0.75 L-0.55,-0.55 Z"
                fill="#E4002B"
              />
            </g>
          ))}
        </>
      );
    }
    case 'ISR':
      return (
        <>
          <rect width="30" height="20" fill="#FFFFFF" />
          <rect y="2" width="30" height="2.8" fill="#0038B8" />
          <rect y="15.2" width="30" height="2.8" fill="#0038B8" />
          <polygon points="15,6.3 18,11.8 12,11.8" fill="none" stroke="#0038B8" strokeWidth="1" />
          <polygon points="15,13.7 18,8.2 12,8.2" fill="none" stroke="#0038B8" strokeWidth="1" />
        </>
      );
    case 'BIH':
      return (
        <>
          <rect width="30" height="20" fill="#002395" />
          <polygon points="7,0 24,0 24,20" fill="#FECB00" />
        </>
      );
    case 'MKD':
      return (
        <>
          <rect width="30" height="20" fill="#D20000" />
          <polygon points="0,0 4,0 15,10 0,3" fill="#FFE600" />
          <polygon points="30,0 26,0 15,10 30,3" fill="#FFE600" />
          <polygon points="0,20 4,20 15,10 0,17" fill="#FFE600" />
          <polygon points="30,20 26,20 15,10 30,17" fill="#FFE600" />
          <circle cx="15" cy="10" r="3.2" fill="#FFE600" />
        </>
      );
    case 'ALB':
      return (
        <>
          <rect width="30" height="20" fill="#E41E20" />
          <ellipse cx="15" cy="10" rx="3.2" ry="4.5" fill="#111111" />
        </>
      );
    case 'MNE':
      return (
        <>
          <rect width="30" height="20" fill="#C40308" />
          <rect x="1" y="1" width="28" height="18" fill="none" stroke="#D4AF37" strokeWidth="1.5" />
          <circle cx="15" cy="10" r="3" fill="#D4AF37" />
        </>
      );
    case 'KOS':
      return (
        <>
          <rect width="30" height="20" fill="#244AA5" />
          <polygon points="12,7 18,7 17,13 13,15" fill="#D0A650" />
        </>
      );
    case 'KAZ':
      return (
        <>
          <rect width="30" height="20" fill="#00AFCA" />
          <circle cx="15" cy="10" r="3.4" fill="#FEC50C" />
        </>
      );
    case 'CYP':
      return (
        <>
          <rect width="30" height="20" fill="#FFFFFF" />
          <ellipse cx="15" cy="9.5" rx="4.5" ry="2.6" fill="#D57800" />
          <rect x="11" y="14" width="8" height="1.2" fill="#4E5B31" />
        </>
      );
    case 'LVA':
      return (
        <>
          <rect width="30" height="20" fill="#9E3039" />
          <rect y="8" width="30" height="4" fill="#FFFFFF" />
        </>
      );
    case 'BLR': {
      const stripX = shape === 'diamond' ? 5.45 : 0;
      const stripW = shape === 'diamond' ? 4.1 : 4.5;
      const motifX = stripX + stripW / 2;
      const motifYs = shape === 'diamond' ? [6.9, 10.0, 13.1] : [2.4, 6.2, 10.0, 13.8, 17.6];
      return (
        <>
          <rect width="30" height="13.2" y="0" fill="#C8313E" />
          <rect width="30" height="6.8" y="13.2" fill="#4AA657" />
          <rect x={stripX} y="0" width={stripW} height="20" fill="#FFFFFF" />
          <rect x={stripX} y="0" width="0.45" height="20" fill="#C8313E" />
          <rect x={stripX + stripW - 0.45} y="0" width="0.45" height="20" fill="#C8313E" />
          {motifYs.map((cy, idx) => (
            <g key={idx} transform={`translate(${motifX}, ${cy})`}>
              <polygon points="0,-1.45 1.35,0 0,1.45 -1.35,0" fill="#C8313E" />
              <polygon points="0,-0.68 0.62,0 0,0.68 -0.62,0" fill="#FFFFFF" />
              <circle cx="0" cy="0" r="0.26" fill="#C8313E" />
            </g>
          ))}
        </>
      );
    }
    case 'MLT': {
      const crossTx = shape === 'diamond' ? 10.65 : 5.5;
      const crossTy = shape === 'diamond' ? 8.75 : 5.2;
      const crossScale = shape === 'diamond' ? 0.78 : 0.85;
      return (
        <>
          <rect width="15" height="20" x="0" fill="#FFFFFF" />
          <rect width="15" height="20" x="15" fill="#CF142B" />
          <g transform={`translate(${crossTx}, ${crossTy}) scale(${crossScale})`}>
            <path
              d="M-1.25,-3.6 L1.25,-3.6 L1.25,-1.25 L3.6,-1.25 L3.6,1.25 L1.25,1.25 L1.25,3.6 L-1.25,3.6 L-1.25,1.25 L-3.6,1.25 L-3.6,-1.25 L-1.25,-1.25 Z"
              fill="#CBD5E1"
              stroke="#CF142B"
              strokeWidth="0.58"
            />
            <circle cx="0" cy="0" r="1.35" fill="#E2E8F0" stroke="#64748B" strokeWidth="0.38" />
            <circle cx="0" cy="0" r="0.55" fill="#94A3B8" />
          </g>
        </>
      );
    }
    case 'GIB':
      return (
        <>
          <rect width="30" height="13" y="0" fill="#FFFFFF" />
          <rect width="30" height="7" y="13" fill="#DA000C" />
          <rect x="12" y="5" width="6" height="7" fill="#DA000C" />
        </>
      );
    case 'SVN':
      return (
        <>
          <rect width="30" height="6.8" y="0" fill="#FFFFFF" />
          <rect width="30" height="6.8" y="6.6" fill="#005DA4" />
          <rect width="30" height="6.8" y="13.3" fill="#ED1C24" />
          {/* Official Slovenia Triglav Coat of Arms positioned cleanly for rect & diamond frames */}
          <g transform="translate(8.4, 2.2)">
            <path
              d="M0.4,0 L5.8,0 L5.8,4.6 C5.8,6.7 3.1,8.1 3.1,8.1 C3.1,8.1 0.4,6.7 0.4,4.6 Z"
              fill="#005DA4"
              stroke="#ED1C24"
              strokeWidth="0.45"
            />
            {/* Three gold six-pointed stars */}
            <circle cx="2.0" cy="1.7" r="0.38" fill="#FFD100" />
            <circle cx="4.2" cy="1.7" r="0.38" fill="#FFD100" />
            <circle cx="3.1" cy="2.7" r="0.4" fill="#FFD100" />
            {/* White three-peaked Mount Triglav */}
            <polygon points="0.8,5.5 1.85,3.7 2.45,4.45 3.1,3.25 3.75,4.45 4.35,3.7 5.4,5.5" fill="#FFFFFF" />
            {/* Blue Adriatic & rivers wavy bottom */}
            <path d="M0.9,5.55 Q2.0,6.25 3.1,5.75 Q4.2,6.25 5.3,5.55 L5.3,6.4 C4.7,7.0 3.7,7.6 3.1,7.85 C2.5,7.6 1.5,7.0 0.9,6.4 Z" fill="#FFFFFF" />
            <path d="M1.1,6.05 Q2.05,6.45 3.1,6.05 Q4.15,6.45 5.1,6.05" fill="none" stroke="#005DA4" strokeWidth="0.4" />
            <path d="M1.45,6.75 Q2.25,7.1 3.1,6.75 Q3.95,7.1 4.75,6.75" fill="none" stroke="#005DA4" strokeWidth="0.4" />
          </g>
        </>
      );
    default:
      return <rect width="30" height="20" fill="#1E293B" />;
  }
}

export const NationalFlag: React.FC<NationalFlagProps> = ({
  code,
  name,
  size = 'md',
  shape = 'rect',
  neonColor,
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const upperCode = code.toUpperCase();
  const wikiFlagUrl = getWikiFlagUrl(upperCode);
  const spec = FLAG_SPECS[upperCode];

  const fallbackSvg = (
    <svg
      viewBox="0 0 30 20"
      preserveAspectRatio="xMidYMid slice"
      className="w-full h-full block"
      role="img"
      aria-hidden="true"
    >
      {!spec && <rect width="30" height="20" fill="#334155" />}
      {spec?.kind === 'h3' && (
        <>
          <rect width="30" height="6.8" y="0" fill={spec.colors[0]} />
          <rect width="30" height="6.8" y="6.6" fill={spec.colors[1]} />
          <rect width="30" height="6.8" y="13.3" fill={spec.colors[2]} />
        </>
      )}
      {spec?.kind === 'h2' && (
        <>
          <rect width="30" height="10" y="0" fill={spec.colors[0]} />
          <rect width="30" height="10" y="10" fill={spec.colors[1]} />
        </>
      )}
      {spec?.kind === 'v3' && (
        <>
          <rect width="10.2" height="20" x="0" fill={spec.colors[0]} />
          <rect width="10.2" height="20" x="9.9" fill={spec.colors[1]} />
          <rect width="10.2" height="20" x="19.9" fill={spec.colors[2]} />
        </>
      )}
      {spec?.kind === 'nordic' && (
        <>
          <rect width="30" height="20" fill={spec.bg} />
          <rect x="8.5" width="4.2" height="20" fill={spec.cross} />
          <rect y="7.9" width="30" height="4.2" fill={spec.cross} />
          {spec.inner && (
            <>
              <rect x="9.6" width="2" height="20" fill={spec.inner} />
              <rect y="9" width="30" height="2" fill={spec.inner} />
            </>
          )}
        </>
      )}
      {spec?.kind === 'custom' && renderCustomFlag(spec.id, shape)}
    </svg>
  );

  const preferCustomFlag = ['SVN', 'BLR', 'FIN', 'MLT', 'GEO'].includes(upperCode);

  const flagVisual =
    wikiFlagUrl && !imgFailed && !preferCustomFlag ? (
      <img
        src={wikiFlagUrl}
        alt={name ? `${name} flag` : `${upperCode} flag`}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setImgFailed(true)}
        className="w-full h-full object-cover object-center block select-none"
      />
    ) : (
      fallbackSvg
    );

  if (shape === 'diamond') {
    const diamondBorder =
      size === 'xl' || size === '2xl' || size === '3xl' ? 'border-2' : 'border';
    const diamondStyle: React.CSSProperties | undefined = neonColor
      ? {
          borderColor: '#FFFFFF',
          boxShadow: `0 0 12px ${neonColor}, 0 0 26px ${neonColor}cc, 0 0 46px ${neonColor}88`,
        }
      : undefined;

    return (
      <span
        className={`relative inline-flex shrink-0 items-center justify-center transition-transform duration-200 ${DIAMOND_SIZE_CLASSES[size]} ${className}`}
        title={name ?? upperCode}
        aria-label={name ? `${name} flag` : `${upperCode} flag`}
      >
        <span
          style={diamondStyle}
          className={`w-[74%] h-[74%] rotate-45 overflow-hidden ${diamondBorder} border-slate-900/20 dark:border-white/80 bg-slate-100 dark:bg-slate-900 shadow-[0_4px_12px_rgba(15,23,42,0.20)] dark:shadow-[0_4px_12px_rgba(0,0,0,0.45)] transition-all duration-200 flex items-center justify-center`}
        >
          <span className="-rotate-45 scale-[1.48] w-full h-full flex items-center justify-center">
            {flagVisual}
          </span>
        </span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex shrink-0 overflow-hidden border border-slate-900/15 dark:border-white/15 bg-slate-100 dark:bg-slate-900 ${SIZE_CLASSES[size]} ${className}`}
      title={name ?? upperCode}
      aria-label={name ? `${name} flag` : `${upperCode} flag`}
    >
      {flagVisual}
    </span>
  );
};
