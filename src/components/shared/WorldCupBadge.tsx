import React from 'react';
import { motion } from 'motion/react';
import { Trophy } from 'lucide-react';
import {
  RODRI_WORLD_CHAMPIONS_BADGE_URL,
  WORLD_CUP_TROPHY_ICON_URL,
} from '../../data/federationCrests';

export interface WorldCupHonoreeRecord {
  id:
    | 'luis_de_la_fuente'
    | 'rodri'
    | 'xavi'
    | 'zidane'
    | 'mbappe'
    | 'griezmann'
    | 'muller'
    | 'deschamps'
    | 'dembele';
  canonicalName: string;
  roleTitle: string;
  worldCupYears: number[];
  worldCupNation: string;
  worldCupNationCode: string;
  summary: string;
  emblemImageUrl: string;
}

const WORLD_CUP_HONOREES: Record<WorldCupHonoreeRecord['id'], WorldCupHonoreeRecord> = {
  luis_de_la_fuente: {
    id: 'luis_de_la_fuente',
    canonicalName: 'Luis de la Fuente',
    roleTitle: '2026 FIFA World Cup-Winning Manager',
    worldCupYears: [2026],
    worldCupNation: 'Spain',
    worldCupNationCode: 'ESP',
    summary:
      '2026 FIFA World Cup-winning head coach — guided Spain to victory against Argentina on July 19, 2026, at MetLife Stadium, completing an unprecedented Euro 2024 & World Cup 2026 double.',
    emblemImageUrl: WORLD_CUP_TROPHY_ICON_URL,
  },
  rodri: {
    id: 'rodri',
    canonicalName: 'Rodri',
    roleTitle: 'World Cup-Winning Captain',
    worldCupYears: [2026],
    worldCupNation: 'Spain',
    worldCupNationCode: 'ESP',
    summary:
      '2026 FIFA World Cup-winning captain — captained Spain to victory against Argentina on July 19, 2026, at MetLife Stadium.',
    emblemImageUrl: RODRI_WORLD_CHAMPIONS_BADGE_URL,
  },
  xavi: {
    id: 'xavi',
    canonicalName: 'Xavi Hernández',
    roleTitle: '2010 FIFA World Cup Champion',
    worldCupYears: [2010],
    worldCupNation: 'Spain',
    worldCupNationCode: 'ESP',
    summary:
      '2010 FIFA World Cup winner with Spain — midfield orchestrator of La Roja’s world title in South Africa; appointed Netherlands head coach on August 12, 2026.',
    emblemImageUrl: WORLD_CUP_TROPHY_ICON_URL,
  },
  zidane: {
    id: 'zidane',
    canonicalName: 'Zinédine Zidane',
    roleTitle: '1998 FIFA World Cup Champion',
    worldCupYears: [1998],
    worldCupNation: 'France',
    worldCupNationCode: 'FRA',
    summary:
      '1998 FIFA World Cup winner as a player with France — scored twice in the Saint-Denis final vs Brazil; appointed France head coach in July 2026.',
    emblemImageUrl: WORLD_CUP_TROPHY_ICON_URL,
  },
  mbappe: {
    id: 'mbappe',
    canonicalName: 'Kylian Mbappé',
    roleTitle: '2018 FIFA World Cup Champion',
    worldCupYears: [2018],
    worldCupNation: 'France',
    worldCupNationCode: 'FRA',
    summary:
      '2018 FIFA World Cup winner with France — scored in the Moscow final against Croatia and won the FIFA Young Player Award.',
    emblemImageUrl: WORLD_CUP_TROPHY_ICON_URL,
  },
  griezmann: {
    id: 'griezmann',
    canonicalName: 'Antoine Griezmann',
    roleTitle: '2018 FIFA World Cup Champion',
    worldCupYears: [2018],
    worldCupNation: 'France',
    worldCupNationCode: 'FRA',
    summary:
      '2018 FIFA World Cup winner with France — Man of the Match in the Moscow final and Bronze Ball laureate.',
    emblemImageUrl: WORLD_CUP_TROPHY_ICON_URL,
  },
  muller: {
    id: 'muller',
    canonicalName: 'Thomas Müller',
    roleTitle: '2014 FIFA World Cup Champion',
    worldCupYears: [2014],
    worldCupNation: 'Germany',
    worldCupNationCode: 'GER',
    summary:
      '2014 FIFA World Cup winner with Germany — scored five goals en route to lifting the trophy at the Maracanã.',
    emblemImageUrl: WORLD_CUP_TROPHY_ICON_URL,
  },
  deschamps: {
    id: 'deschamps',
    canonicalName: 'Didier Deschamps',
    roleTitle: '1998 & 2018 FIFA World Cup Champion',
    worldCupYears: [1998, 2018],
    worldCupNation: 'France',
    worldCupNationCode: 'FRA',
    summary:
      'Lifted the FIFA World Cup both as France’s 1998 winning captain and 2018 winning head coach.',
    emblemImageUrl: WORLD_CUP_TROPHY_ICON_URL,
  },
  dembele: {
    id: 'dembele',
    canonicalName: 'Ousmane Dembélé',
    roleTitle: '2018 FIFA World Cup Champion',
    worldCupYears: [2018],
    worldCupNation: 'France',
    worldCupNationCode: 'FRA',
    summary:
      '2018 FIFA World Cup winner with France — part of Les Bleus’ world champion squad in Russia.',
    emblemImageUrl: WORLD_CUP_TROPHY_ICON_URL,
  },
};

function normalizeHonoreeKey(value?: string | null): string {
  if (!value) return '';
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

export function getWorldCupWinnerInfo(
  nameOrId?: string | null
): WorldCupHonoreeRecord | undefined {
  const key = normalizeHonoreeKey(nameOrId);
  if (!key) return undefined;

  if (
    key === 'luis de la fuente' ||
    key === 'de la fuente' ||
    key === 'luis_de_la_fuente' ||
    key === 'luis de la fuente castillo'
  ) {
    return WORLD_CUP_HONOREES.luis_de_la_fuente;
  }

  if (
    key === 'rodri' ||
    key === 'rodrigo hernandez' ||
    key === 'rodri hernandez' ||
    key === 'rodrigo hernandez cascante'
  ) {
    return WORLD_CUP_HONOREES.rodri;
  }

  // Explicitly avoid matching other players named Xavi (e.g., Xavi Simons).
  if (
    key === 'xavi' ||
    key === 'xavi hernandez' ||
    key === 'xavier hernandez' ||
    key === 'xavier hernandez creus'
  ) {
    return WORLD_CUP_HONOREES.xavi;
  }

  if (key === 'zidane' || key === 'zinedine zidane') {
    return WORLD_CUP_HONOREES.zidane;
  }

  if (key === 'mbappe' || key === 'kylian mbappe') {
    return WORLD_CUP_HONOREES.mbappe;
  }

  if (key === 'griezmann' || key === 'antoine griezmann') {
    return WORLD_CUP_HONOREES.griezmann;
  }

  if (key === 'muller' || key === 'thomas muller') {
    return WORLD_CUP_HONOREES.muller;
  }

  if (key === 'deschamps' || key === 'didier deschamps') {
    return WORLD_CUP_HONOREES.deschamps;
  }

  if (key === 'dembele' || key === 'ousmane dembele') {
    return WORLD_CUP_HONOREES.dembele;
  }

  return undefined;
}

export function hasWonWorldCup(nameOrId?: string | null): boolean {
  return Boolean(getWorldCupWinnerInfo(nameOrId));
}

export interface WorldCupBadgeProps {
  person?: string | null;
  personId?: string | null;
  variant?: 'inline' | 'banner';
  size?: 'sm' | 'md';
  className?: string;
}

export const WorldCupBadge: React.FC<WorldCupBadgeProps> = ({
  person,
  personId,
  variant = 'inline',
  size = 'sm',
  className = '',
}) => {
  const record = getWorldCupWinnerInfo(person) ?? getWorldCupWinnerInfo(personId);
  if (!record) return null;

  const yearsLabel = record.worldCupYears.join(', ');
  const tooltip = `${record.canonicalName} · World Cup Winner (${record.worldCupNation}, ${yearsLabel})`;

  if (variant === 'banner') {
    return (
      <motion.div
        key={`wc-banner-${record.id}`}
        initial={{ opacity: 0, scale: 0.94, y: 4 }}
        animate={{ opacity: 1, scale: [0.94, 1.02, 1], y: 0 }}
        transition={{
          duration: 0.35,
          times: [0, 0.6, 1],
          ease: [0.16, 1, 0.3, 1],
        }}
        title={tooltip}
        data-testid={`world-cup-badge-banner-${record.id}`}
        className={`rounded-xl border border-amber-500/45 bg-gradient-to-r from-amber-500/15 via-yellow-500/10 to-amber-500/5 px-3.5 py-2.5 flex items-center gap-3 ${className}`}
      >
        <div className="w-11 h-12 rounded-lg overflow-hidden border border-amber-400/70 bg-[#0b1022] shadow-[0_0_14px_rgba(245,184,0,0.3)] shrink-0 flex items-center justify-center">
          <img
            src={record.emblemImageUrl}
            alt={`FIFA World Cup ${yearsLabel} Trophy Emblem`}
            className={
              record.id === 'rodri'
                ? 'w-full h-full object-cover'
                : 'w-8 h-8 object-contain'
            }
          />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-extrabold uppercase tracking-wider text-amber-700 dark:text-[#F5B800]">
              FIFA World Cup Winner
            </span>
            <span className="text-[10px] font-mono text-slate-600 dark:text-amber-200/85 tabular-nums">
              {record.worldCupNation} · {yearsLabel}
            </span>
          </div>
          <p className="text-[11px] text-slate-700 dark:text-slate-200 leading-snug mt-0.5">
            {record.summary}
          </p>
        </div>
      </motion.div>
    );
  }

  const isMd = size === 'md';

  return (
    <motion.span
      key={`wc-inline-${record.id}`}
      initial={{ opacity: 0, scale: 0.72, y: 2 }}
      animate={{ opacity: 1, scale: [0.72, 1.09, 1], y: 0 }}
      whileHover={{ scale: 1.04 }}
      transition={{
        duration: 0.34,
        times: [0, 0.62, 1],
        ease: [0.16, 1, 0.3, 1],
      }}
      title={tooltip}
      aria-label={tooltip}
      data-testid={`world-cup-badge-${record.id}`}
      className={`inline-flex items-center gap-1.5 rounded-md bg-gradient-to-r from-amber-500/20 to-yellow-500/15 border border-amber-500/60 font-bold text-amber-800 dark:text-amber-300 shadow-[0_2px_10px_rgba(245,184,0,0.18)] shrink-0 whitespace-nowrap select-none ${
        isMd ? 'px-2.5 py-1 text-[11px]' : 'px-2 py-0.5 text-[10px]'
      } ${className}`}
    >
      {record.emblemImageUrl ? (
        <img
          src={record.emblemImageUrl}
          alt={`FIFA World Cup ${yearsLabel}`}
          className={
            record.id === 'rodri'
              ? `${isMd ? 'w-4.5 h-4.5' : 'w-4 h-4'} object-cover rounded-[3px] border border-amber-400/60 shrink-0`
              : `${isMd ? 'w-4 h-4' : 'w-3.5 h-3.5'} object-contain shrink-0`
          }
        />
      ) : (
        <Trophy className={`${isMd ? 'w-3.5 h-3.5' : 'w-3 h-3'} text-amber-500 shrink-0`} />
      )}
      <span>World Cup Winner</span>
      <span className={`font-mono font-semibold opacity-85 tabular-nums ${isMd ? 'text-[10px]' : 'text-[9px]'}`}>
        {yearsLabel}
      </span>
    </motion.span>
  );
};
