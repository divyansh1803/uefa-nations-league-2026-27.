import React from 'react';
import { NationalTeam } from '../../types/competition';
import { getAccessibleTextOn, getNationalTeamColors } from '../../data/nationalTeamColors';

interface RadarProps {
  primaryTeam: NationalTeam;
  secondaryTeam?: NationalTeam;
}

const AXES: Array<{ key: keyof NationalTeam['tactical']; label: string }> = [
  { key: 'attack', label: 'ATK' },
  { key: 'midfield', label: 'MID' },
  { key: 'pressing', label: 'PRS' },
  { key: 'defense', label: 'DEF' },
  { key: 'setPieces', label: 'SET' },
  { key: 'possession', label: 'POS' },
];

export const TacticalRadarChart: React.FC<RadarProps> = ({ primaryTeam, secondaryTeam }) => {
  const cx = 150;
  const cy = 140;
  const maxR = 94;
  const priColors = getNationalTeamColors(primaryTeam.id);
  const secColors = secondaryTeam ? getNationalTeamColors(secondaryTeam.id) : undefined;
  const secChartColor =
    secColors && secColors.chart === priColors.chart ? '#F5B800' : secColors?.chart ?? '#F5B800';

  const getPolygonPoints = (team: NationalTeam) =>
    AXES.map((axis, idx) => {
      const angle = (Math.PI * 2 * idx) / AXES.length - Math.PI / 2;
      const ratio = Math.max(0.25, Math.min(1, team.tactical[axis.key] / 100));
      const r = ratio * maxR;
      return `${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`;
    }).join(' ');

  return (
    <div className="w-full flex flex-col items-center">
      <svg viewBox="0 0 300 280" className="w-full max-w-[300px] h-auto" role="img" aria-label="6-axis tactical radar">
        {[0.35, 0.6, 0.8, 1].map((ring) => {
          const pts = AXES.map((_, idx) => {
            const angle = (Math.PI * 2 * idx) / AXES.length - Math.PI / 2;
            const r = ring * maxR;
            return `${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`;
          }).join(' ');
          return (
            <polygon
              key={ring}
              points={pts}
              fill="none"
              stroke="var(--unl-svg-stroke, rgba(255,255,255,0.12))"
              strokeWidth="1"
            />
          );
        })}

        {AXES.map((axis, idx) => {
          const angle = (Math.PI * 2 * idx) / AXES.length - Math.PI / 2;
          const x2 = cx + maxR * Math.cos(angle);
          const y2 = cy + maxR * Math.sin(angle);
          const lx = cx + (maxR + 20) * Math.cos(angle);
          const ly = cy + (maxR + 20) * Math.sin(angle);
          return (
            <g key={axis.key}>
              <line x1={cx} y1={cy} x2={x2} y2={y2} stroke="var(--unl-svg-stroke, rgba(255,255,255,0.12))" strokeWidth="1" />
              <text
                x={lx}
                y={ly + 4}
                textAnchor="middle"
                fill="var(--unl-svg-muted, #94A3B8)"
                fontSize="11"
                fontFamily="JetBrains Mono, monospace"
              >
                {axis.label}
              </text>
            </g>
          );
        })}

        <polygon
          points={getPolygonPoints(primaryTeam)}
          fill={`${priColors.chart}3D`}
          stroke={priColors.chart}
          strokeWidth="2.2"
        />

        {secondaryTeam && (
          <polygon
            points={getPolygonPoints(secondaryTeam)}
            fill={`${secChartColor}33`}
            stroke={secChartColor}
            strokeWidth="2.2"
          />
        )}
      </svg>

      <div className="flex items-center gap-5 text-xs text-slate-700 dark:text-slate-300 mt-1">
        <span className="inline-flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: priColors.chart }} />
          <span>{primaryTeam.name}</span>
        </span>
        {secondaryTeam && (
          <span className="inline-flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: secChartColor }} />
            <span>{secondaryTeam.name}</span>
          </span>
        )}
      </div>
    </div>
  );
};

interface TrendProps {
  primaryTeam: NationalTeam;
}

export const MatchdayTrendChart: React.FC<TrendProps> = ({ primaryTeam }) => {
  const priColors = getNationalTeamColors(primaryTeam.id);
  const base = primaryTeam.eloRating;
  const pts = [
    { md: 'MD1', val: Math.round(base - 18) },
    { md: 'MD2', val: Math.round(base - 6) },
    { md: 'MD3', val: Math.round(base + 4) },
    { md: 'MD4', val: Math.round(base - 2) },
    { md: 'MD5', val: Math.round(base + 9) },
  ];
  const minVal = Math.min(...pts.map((p) => p.val)) - 15;
  const maxVal = Math.max(...pts.map((p) => p.val)) + 15;

  const polyline = pts
    .map((p, i) => {
      const x = 35 + i * 72;
      const y = 115 - ((p.val - minVal) / Math.max(1, maxVal - minVal)) * 85;
      return `${x},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg viewBox="0 0 360 150" className="w-full h-36" role="img" aria-label="Matchday Elo trend">
      <line x1="25" y1="115" x2="340" y2="115" stroke="var(--unl-svg-stroke, rgba(255,255,255,0.12))" />
      <line x1="25" y1="72" x2="340" y2="72" stroke="var(--unl-svg-grid, rgba(255,255,255,0.06))" strokeDasharray="3 3" />
      <line x1="25" y1="30" x2="340" y2="30" stroke="var(--unl-svg-grid, rgba(255,255,255,0.06))" strokeDasharray="3 3" />
      <polyline fill="none" stroke={priColors.chart} strokeWidth="2.5" points={polyline} />
      {pts.map((p, i) => {
        const x = 35 + i * 72;
        const y = 115 - ((p.val - minVal) / Math.max(1, maxVal - minVal)) * 85;
        return (
          <g key={p.md}>
            <circle cx={x} cy={y} r="4.2" fill={priColors.chart} stroke="var(--unl-surface-card, #14192E)" strokeWidth="2" />
            <text
              x={x}
              y={135}
              textAnchor="middle"
              fill="var(--unl-svg-muted, #94A3B8)"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
            >
              {p.md}
            </text>
            <text
              x={x}
              y={y - 9}
              textAnchor="middle"
              fill="var(--unl-svg-text, #E2E8F0)"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
            >
              {p.val}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

export const TACTICAL_FORMATION_PRESETS = [
  '4-3-3',
  '4-2-3-1',
  '3-5-2',
  '3-4-2-1',
  '3-4-1-2',
  '3-4-3',
  '4-4-2',
  '5-3-2',
  '5-4-1',
  '4-1-4-1',
  '3-5-1-1',
  '3-1-4-2',
  '4-5-1',
] as const;

export type TacticalFormationPreset = (typeof TACTICAL_FORMATION_PRESETS)[number];

const FORMATIONS: Record<string, Array<{ role: string; x: number; y: number }>> = {
  '4-3-3': [
    { role: 'GK', x: 50, y: 90 },
    { role: 'LB', x: 16, y: 72 },
    { role: 'LCB', x: 38, y: 75 },
    { role: 'RCB', x: 62, y: 75 },
    { role: 'RB', x: 84, y: 72 },
    { role: 'CDM', x: 50, y: 55 },
    { role: 'LCM', x: 30, y: 46 },
    { role: 'RCM', x: 70, y: 46 },
    { role: 'LW', x: 20, y: 22 },
    { role: 'ST', x: 50, y: 15 },
    { role: 'RW', x: 80, y: 22 },
  ],
  '4-2-3-1': [
    { role: 'GK', x: 50, y: 90 },
    { role: 'LB', x: 16, y: 72 },
    { role: 'LCB', x: 38, y: 75 },
    { role: 'RCB', x: 62, y: 75 },
    { role: 'RB', x: 84, y: 72 },
    { role: 'LDM', x: 38, y: 56 },
    { role: 'RDM', x: 62, y: 56 },
    { role: 'LAM', x: 22, y: 35 },
    { role: 'CAM', x: 50, y: 35 },
    { role: 'RAM', x: 78, y: 35 },
    { role: 'ST', x: 50, y: 15 },
  ],
  '3-5-2': [
    { role: 'GK', x: 50, y: 90 },
    { role: 'LCB', x: 26, y: 73 },
    { role: 'CCB', x: 50, y: 76 },
    { role: 'RCB', x: 74, y: 73 },
    { role: 'LWB', x: 13, y: 49 },
    { role: 'LCM', x: 34, y: 52 },
    { role: 'CDM', x: 50, y: 58 },
    { role: 'RCM', x: 66, y: 52 },
    { role: 'RWB', x: 87, y: 49 },
    { role: 'LS', x: 37, y: 20 },
    { role: 'RS', x: 63, y: 20 },
  ],
  '3-4-2-1': [
    { role: 'GK', x: 50, y: 90 },
    { role: 'LCB', x: 26, y: 74 },
    { role: 'CCB', x: 50, y: 77 },
    { role: 'RCB', x: 74, y: 74 },
    { role: 'LWB', x: 15, y: 52 },
    { role: 'LCM', x: 39, y: 54 },
    { role: 'RCM', x: 61, y: 54 },
    { role: 'RWB', x: 85, y: 52 },
    { role: 'LAM', x: 34, y: 33 },
    { role: 'RAM', x: 66, y: 33 },
    { role: 'ST', x: 50, y: 15 },
  ],
  '3-4-1-2': [
    { role: 'GK', x: 50, y: 90 },
    { role: 'LCB', x: 26, y: 74 },
    { role: 'CCB', x: 50, y: 77 },
    { role: 'RCB', x: 74, y: 74 },
    { role: 'LWB', x: 15, y: 52 },
    { role: 'LCM', x: 39, y: 54 },
    { role: 'RCM', x: 61, y: 54 },
    { role: 'RWB', x: 85, y: 52 },
    { role: 'CAM', x: 50, y: 35 },
    { role: 'LS', x: 37, y: 18 },
    { role: 'RS', x: 63, y: 18 },
  ],
  '3-4-3': [
    { role: 'GK', x: 50, y: 90 },
    { role: 'LCB', x: 26, y: 74 },
    { role: 'CCB', x: 50, y: 77 },
    { role: 'RCB', x: 74, y: 74 },
    { role: 'LWB', x: 14, y: 50 },
    { role: 'LCM', x: 38, y: 52 },
    { role: 'RCM', x: 62, y: 52 },
    { role: 'RWB', x: 86, y: 50 },
    { role: 'LW', x: 21, y: 23 },
    { role: 'ST', x: 50, y: 16 },
    { role: 'RW', x: 79, y: 23 },
  ],
  '4-4-2': [
    { role: 'GK', x: 50, y: 90 },
    { role: 'LB', x: 16, y: 72 },
    { role: 'LCB', x: 38, y: 75 },
    { role: 'RCB', x: 62, y: 75 },
    { role: 'RB', x: 84, y: 72 },
    { role: 'LM', x: 18, y: 47 },
    { role: 'LCM', x: 39, y: 49 },
    { role: 'RCM', x: 61, y: 49 },
    { role: 'RM', x: 82, y: 47 },
    { role: 'LS', x: 38, y: 19 },
    { role: 'RS', x: 62, y: 19 },
  ],
  '5-3-2': [
    { role: 'GK', x: 50, y: 90 },
    { role: 'LWB', x: 12, y: 66 },
    { role: 'LCB', x: 31, y: 75 },
    { role: 'CCB', x: 50, y: 77 },
    { role: 'RCB', x: 69, y: 75 },
    { role: 'RWB', x: 88, y: 66 },
    { role: 'LCM', x: 31, y: 49 },
    { role: 'CDM', x: 50, y: 53 },
    { role: 'RCM', x: 69, y: 49 },
    { role: 'LS', x: 37, y: 20 },
    { role: 'RS', x: 63, y: 20 },
  ],
  '5-4-1': [
    { role: 'GK', x: 50, y: 90 },
    { role: 'LWB', x: 12, y: 67 },
    { role: 'LCB', x: 31, y: 75 },
    { role: 'CCB', x: 50, y: 77 },
    { role: 'RCB', x: 69, y: 75 },
    { role: 'RWB', x: 88, y: 67 },
    { role: 'LM', x: 18, y: 46 },
    { role: 'LCM', x: 39, y: 49 },
    { role: 'RCM', x: 61, y: 49 },
    { role: 'RM', x: 82, y: 46 },
    { role: 'ST', x: 50, y: 18 },
  ],
  '3-5-1-1': [
    { role: 'GK', x: 50, y: 90 },
    { role: 'LCB', x: 26, y: 74 },
    { role: 'CCB', x: 50, y: 77 },
    { role: 'RCB', x: 74, y: 74 },
    { role: 'LWB', x: 13, y: 52 },
    { role: 'LCM', x: 35, y: 53 },
    { role: 'CDM', x: 50, y: 59 },
    { role: 'RCM', x: 65, y: 53 },
    { role: 'RWB', x: 87, y: 52 },
    { role: 'SS', x: 50, y: 31 },
    { role: 'ST', x: 50, y: 15 },
  ],
  '3-1-4-2': [
    { role: 'GK', x: 50, y: 90 },
    { role: 'LCB', x: 26, y: 74 },
    { role: 'CCB', x: 50, y: 77 },
    { role: 'RCB', x: 74, y: 74 },
    { role: 'CDM', x: 50, y: 59 },
    { role: 'LM', x: 15, y: 42 },
    { role: 'LCM', x: 38, y: 44 },
    { role: 'RCM', x: 62, y: 44 },
    { role: 'RM', x: 85, y: 42 },
    { role: 'LS', x: 37, y: 18 },
    { role: 'RS', x: 63, y: 18 },
  ],
  '4-5-1': [
    { role: 'GK', x: 50, y: 90 },
    { role: 'LB', x: 16, y: 72 },
    { role: 'LCB', x: 38, y: 75 },
    { role: 'RCB', x: 62, y: 75 },
    { role: 'RB', x: 84, y: 72 },
    { role: 'LM', x: 14, y: 47 },
    { role: 'LCM', x: 35, y: 49 },
    { role: 'CDM', x: 50, y: 56 },
    { role: 'RCM', x: 65, y: 49 },
    { role: 'RM', x: 86, y: 47 },
    { role: 'ST', x: 50, y: 17 },
  ],
  '4-1-4-1': [
    { role: 'GK', x: 50, y: 90 },
    { role: 'LB', x: 16, y: 72 },
    { role: 'LCB', x: 38, y: 75 },
    { role: 'RCB', x: 62, y: 75 },
    { role: 'RB', x: 84, y: 72 },
    { role: 'CDM', x: 50, y: 58 },
    { role: 'LM', x: 16, y: 41 },
    { role: 'LCM', x: 38, y: 43 },
    { role: 'RCM', x: 62, y: 43 },
    { role: 'RM', x: 84, y: 41 },
    { role: 'ST', x: 50, y: 17 },
  ],
};

export const TacticalPitchBoard: React.FC<{
  team: NationalTeam;
  formationOverride?: string;
}> = ({ team, formationOverride }) => {
  const activeFormation = formationOverride ?? team.formation;
  const nodes = FORMATIONS[activeFormation] ?? FORMATIONS['4-2-3-1'];
  const colors = getNationalTeamColors(team.id);
  const fillColor = colors.kitColors.homePrimary;
  const nodeTextColor = getAccessibleTextOn(fillColor);

  return (
    <div
      className="relative rounded-xl border bg-gradient-to-b from-emerald-950/90 via-emerald-900/75 to-emerald-950/90 aspect-[4/4.3] overflow-hidden"
      style={{ borderColor: colors.border }}
    >
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full opacity-35">
        <rect x="4" y="4" width="92" height="92" fill="none" stroke="#FFFFFF" strokeWidth="0.6" />
        <line x1="4" y1="50" x2="96" y2="50" stroke="#FFFFFF" strokeWidth="0.5" />
        <circle cx="50" cy="50" r="10" fill="none" stroke="#FFFFFF" strokeWidth="0.5" />
        <rect x="26" y="4" width="48" height="16" fill="none" stroke="#FFFFFF" strokeWidth="0.5" />
        <rect x="26" y="80" width="48" height="16" fill="none" stroke="#FFFFFF" strokeWidth="0.5" />
      </svg>

      {nodes.map((node, idx) => (
        <div
          key={idx}
          style={{ left: `${node.x}%`, top: `${node.y}%` }}
          className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1 transition-all duration-300 ease-out"
        >
          <span
            className="w-6 h-6 rounded-full border-2 shadow-md flex items-center justify-center text-[9px] font-bold transition-colors duration-200"
            style={{
              backgroundColor: idx === 0 ? colors.tertiary : fillColor,
              borderColor: idx === 0 ? '#FFFFFF' : colors.accent,
              color: idx === 0 ? getAccessibleTextOn(colors.tertiary) : nodeTextColor,
            }}
          >
            {idx + 1}
          </span>
          <span className="text-[10px] font-mono text-white bg-[#101528]/85 px-1.5 rounded">
            {node.role}
          </span>
        </div>
      ))}
    </div>
  );
};
