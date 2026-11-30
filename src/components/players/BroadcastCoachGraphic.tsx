import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { NationalTeam, LeagueId } from '../../types/competition';
import {
  getPlayerPortraitUrl,
  resolvePlayerPortraitWithFallback,
} from '../../services/playerImageService';
import { NationalFlag } from '../shared/NationalFlag';

export const NEW_LEAGUE_A_COACH_IDS = [
  'ger', // Jürgen Klopp
  'ned', // Xavi Hernández
  'fra', // Zinédine Zidane
  'por', // Jorge Jesus
  'ita', // Roberto Mancini
  'bel', // Mark van Bommel
  'cro', // Slaven Bilić
  'cze', // Santi Denia
] as const;

export type BroadcastCoachCohort =
  | 'new-league-a'
  | 'A'
  | 'B'
  | 'C'
  | 'D'
  | 'all';

interface BroadcastCoachGraphicProps {
  teams: NationalTeam[];
  selectedTeamId?: string;
  activeCohort?: BroadcastCoachCohort;
  onCohortChange?: (cohort: BroadcastCoachCohort) => void;
  onSelectCoach: (team: NationalTeam) => void;
  showCohortControls?: boolean;
  compactHeader?: boolean;
}

const LEAGUE_ACCENT_HEX: Record<LeagueId | 'ALL', string> = {
  A: '#E30613',
  B: '#1E7AD9',
  C: '#1B9A4A',
  D: '#D49200',
  ALL: '#E30613',
};

function splitCoachNameTwoLines(fullName: string): [string, string] {
  const cleaned = fullName.replace(/\s*\(caretaker\)/i, '').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length <= 1) {
    return [cleaned.toUpperCase(), 'HEAD COACH'];
  }
  if (parts.length === 2) {
    return [parts[0].toUpperCase(), parts[1].toUpperCase()];
  }
  // Keep multi-word surnames/particles on line 1 like "MARK VAN / BOMMEL"
  return [
    parts.slice(0, parts.length - 1).join(' ').toUpperCase(),
    parts[parts.length - 1].toUpperCase(),
  ];
}

interface BroadcastCoachCellProps {
  team: NationalTeam;
  accentHex: string;
  isSelected?: boolean;
  index: number;
  onSelect: (team: NationalTeam) => void;
}

const BroadcastCoachCell: React.FC<BroadcastCoachCellProps> = ({
  team,
  accentHex,
  isSelected = false,
  index,
  onSelect,
}) => {
  const staticUrl = getPlayerPortraitUrl(team.manager);
  const [portraitUrl, setPortraitUrl] = useState<string | undefined>(staticUrl);
  const [imgFailed, setImgFailed] = useState(false);
  const [objectPos, setObjectPos] = useState<string>('50% 50%');

  useEffect(() => {
    let active = true;
    setImgFailed(false);
    setObjectPos('50% 50%');
    setPortraitUrl(staticUrl);
    if (!staticUrl && team.manager) {
      resolvePlayerPortraitWithFallback(team.manager).then((url) => {
        if (active && url) setPortraitUrl(url);
      });
    }
    return () => {
      active = false;
    };
  }, [team.manager, staticUrl]);

  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const { naturalWidth, naturalHeight } = e.currentTarget;
    if (!naturalWidth || !naturalHeight) return;
    const ratio = naturalHeight / naturalWidth;
    if (ratio >= 1.38) {
      // Tall torso portraits: keep head centered inside the widest upper-middle band of the diamond
      setObjectPos('50% 22%');
    } else if (ratio >= 1.1) {
      // Standard portrait headshots: slightly above vertical midpoint so face aligns with diamond center
      setObjectPos('50% 34%');
    } else {
      // Square or landscape photos: exact geometric center inside the diamond frame
      setObjectPos('50% 50%');
    }
  };

  const handleImageError = () => {
    if (portraitUrl === staticUrl && team.manager) {
      resolvePlayerPortraitWithFallback(team.manager, { bypassStatic: true }).then((url) => {
        if (url && url !== portraitUrl) {
          setPortraitUrl(url);
          setImgFailed(false);
        } else {
          setImgFailed(true);
        }
      });
    } else {
      setImgFailed(true);
    }
  };

  const [line1, line2] = splitCoachNameTwoLines(team.manager);
  const initials = team.manager
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <motion.button
      type="button"
      data-testid={`broadcast-coach-card-${team.id}`}
      aria-pressed={isSelected}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, delay: Math.min(index * 0.03, 0.24), ease: [0.16, 1, 0.3, 1] }}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.99 }}
      onClick={() => onSelect(team)}
      title={`${team.manager} · ${team.name} (${team.formation} · ${team.managerWinPct}% Win Rate)`}
      className={`group relative flex items-center text-left w-full max-w-[400px] mx-auto py-1.5 px-1 rounded-2xl cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1C1F3E] transition-transform ${
        isSelected ? 'ring-2 ring-[#1C1F3E]/55 bg-white/35' : ''
      }`}
    >
      {/* Left: Unrotated Clip-Path Diamond Portrait Frame + Bottom-Left Overlapping Diamond Flag */}
      <div className="relative z-20 shrink-0 w-[122px] h-[122px] sm:w-[144px] sm:h-[144px] flex items-center justify-center">
        {/* Crisp White Bevel Diamond + Inner Clipped Portrait Diamond */}
        <div
          className="relative w-[114px] h-[114px] sm:w-[136px] sm:h-[136px] flex items-center justify-center transition-transform duration-200 group-hover:scale-[1.03]"
          style={{
            filter: 'drop-shadow(0 10px 20px rgba(20,25,52,0.24))',
          }}
        >
          <div
            className="absolute inset-0 bg-white/95 pointer-events-none"
            style={{
              clipPath: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)',
            }}
          />
          <div
            className="absolute inset-1 overflow-hidden flex items-center justify-center"
            style={{
              clipPath: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)',
              background: 'linear-gradient(155deg, #eef2f8 0%, #d4dbe9 55%, #bcc6da 100%)',
            }}
          >
            {portraitUrl && !imgFailed ? (
              <img
                src={portraitUrl}
                alt={team.manager}
                referrerPolicy="no-referrer"
                loading="eager"
                onLoad={handleImageLoad}
                onError={handleImageError}
                style={{ objectPosition: objectPos }}
                className="block w-full h-full min-w-full min-h-full object-cover object-center select-none"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-b from-[#cfd6e5] to-[#aeb9cf] text-[#1C1F3E]">
                <span className="font-display text-2xl font-black tracking-wider">{initials}</span>
              </div>
            )}
          </div>
        </div>

        {/* Bottom-Left Overlapping Diamond Nation Flag */}
        <div className="absolute bottom-0.5 -left-0.5 sm:bottom-1 sm:left-0 z-30 drop-shadow-[0_4px_8px_rgba(15,23,42,0.32)]">
          <NationalFlag
            code={team.code}
            name={team.name}
            shape="diamond"
            size="md"
          />
        </div>
      </div>

      {/* Right: Two-Tier Broadcast Name Chevron + Red/Accent Country Ribbon */}
      <div className="relative z-10 -ml-9 sm:-ml-11 flex-1 min-w-0 flex flex-col items-start">
        {/* Upper Dark Navy Directional Chevron Banner */}
        <div
          className="w-full min-h-[56px] sm:min-h-[64px] flex flex-col justify-center pl-11 sm:pl-14 pr-6 sm:pr-7 py-2 text-white shadow-[0_8px_18px_rgba(18,22,48,0.26)] transition-all duration-200 group-hover:brightness-110"
          style={{
            background: 'linear-gradient(90deg, #1b1e3f 0%, #22264d 68%, #161936 100%)',
            clipPath:
              'polygon(0% 0%, calc(100% - 17px) 0%, 100% 50%, calc(100% - 17px) 100%, 0% 100%)',
          }}
        >
          <span className="font-display font-bold uppercase text-[16px] sm:text-[20px] leading-[1.03] tracking-[0.04em] text-white truncate">
            {line1}
          </span>
          <span className="font-display font-bold uppercase text-[16px] sm:text-[20px] leading-[1.03] tracking-[0.04em] text-white truncate">
            {line2}
          </span>
        </div>

        {/* Lower Accent Slanted Country Bar */}
        <div
          className="-mt-[1px] pl-11 sm:pl-14 pr-6 sm:pr-7 py-[3px] min-w-[168px] sm:min-w-[192px] max-w-[88%] shadow-[0_4px_10px_rgba(18,22,48,0.18)]"
          style={{
            background: `linear-gradient(90deg, ${accentHex} 0%, ${accentHex}ee 100%)`,
            clipPath: 'polygon(0% 0%, 100% 0%, calc(100% - 12px) 100%, 0% 100%)',
          }}
        >
          <span className="block font-display font-bold uppercase text-[11px] sm:text-[12px] tracking-[0.12em] text-white whitespace-nowrap truncate">
            {team.name}
          </span>
        </div>
      </div>
    </motion.button>
  );
};

export const BroadcastCoachGraphic: React.FC<BroadcastCoachGraphicProps> = ({
  teams,
  selectedTeamId,
  activeCohort = 'new-league-a',
  onCohortChange,
  onSelectCoach,
  showCohortControls = true,
  compactHeader = false,
}) => {
  const [internalCohort, setInternalCohort] = useState<BroadcastCoachCohort>(activeCohort);
  const cohort = onCohortChange ? activeCohort : internalCohort;
  const setCohort = (next: BroadcastCoachCohort) => {
    if (onCohortChange) onCohortChange(next);
    else setInternalCohort(next);
  };

  useEffect(() => {
    setInternalCohort(activeCohort);
  }, [activeCohort]);

  const displayTeams = useMemo(() => {
    if (cohort === 'new-league-a') {
      const byId = new Map(teams.map((t) => [t.id, t]));
      const ordered = NEW_LEAGUE_A_COACH_IDS.map((id) => byId.get(id)).filter(
        (t): t is NationalTeam => Boolean(t)
      );
      return ordered.length > 0 ? ordered : teams.filter((t) => t.league === 'A').slice(0, 8);
    }
    if (cohort === 'all') {
      return teams;
    }
    return teams.filter((t) => t.league === cohort);
  }, [teams, cohort]);

  const badgeLeague: LeagueId | 'ALL' =
    cohort === 'new-league-a' || cohort === 'A'
      ? 'A'
      : cohort === 'B' || cohort === 'C' || cohort === 'D'
      ? cohort
      : 'ALL';

  const accentHex = LEAGUE_ACCENT_HEX[badgeLeague];
  const isNewCohort = cohort === 'new-league-a';

  return (
    <section
      data-testid="broadcast-coach-representation"
      aria-label="UEFA Nations League Broadcast Coach Representation"
      className="space-y-3"
    >
      {showCohortControls && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'new-league-a' as const, label: 'New League A (8)' },
                { id: 'A' as const, label: 'League A (16)' },
                { id: 'B' as const, label: 'League B (16)' },
                { id: 'C' as const, label: 'League C (16)' },
                { id: 'D' as const, label: 'League D (6)' },
                { id: 'all' as const, label: `All Shown (${teams.length})` },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                data-testid={`broadcast-cohort-${opt.id}`}
                onClick={() => setCohort(opt.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  cohort === opt.id
                    ? 'bg-[#1C1F3E] text-white border border-[#1C1F3E] shadow-sm dark:bg-sky-500 dark:text-slate-950 dark:border-sky-400'
                    : 'bg-slate-100 dark:bg-[#0a1024] border border-slate-300 dark:border-white/12 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
            Click any coach graphic to inspect full tactical dossier
          </span>
        </div>
      )}

      {/* Exact Broadcast Graphic Plate */}
      <div
        className="relative overflow-hidden rounded-2xl border border-slate-300/80 dark:border-white/20 shadow-[0_24px_60px_-24px_rgba(15,23,42,0.55)] select-none"
        style={{
          background: 'linear-gradient(155deg, #f1f3f8 0%, #e4e8f2 48%, #d7dceb 100%)',
        }}
      >
        {/* UEFA Nations League Geometric Faceted & Circular Arc Backdrop */}
        <svg
          viewBox="0 0 1000 1160"
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none absolute inset-0 w-full h-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="unl-coach-bg-base" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#f3f5f9" />
              <stop offset="55%" stopColor="#e5e9f2" />
              <stop offset="100%" stopColor="#d4dae8" />
            </linearGradient>
          </defs>
          <rect width="1000" height="1160" fill="url(#unl-coach-bg-base)" />
          {/* Large overlapping soft geometric circles & triangles matching broadcast plate */}
          <circle cx="500" cy="60" r="245" fill="#ffffff" fillOpacity="0.46" />
          <circle cx="240" cy="360" r="210" fill="#c7cfe2" fillOpacity="0.34" />
          <circle cx="775" cy="380" r="225" fill="#bec7dc" fillOpacity="0.32" />
          <circle cx="480" cy="560" r="240" fill="#eef1f8" fillOpacity="0.48" />
          <circle cx="810" cy="790" r="250" fill="#bec7dc" fillOpacity="0.34" />
          <circle cx="220" cy="860" r="245" fill="#ffffff" fillOpacity="0.4" />
          <polygon points="0,0 440,0 220,235" fill="#d9dfec" fillOpacity="0.45" />
          <polygon points="1000,0 560,0 780,235" fill="#d9dfec" fillOpacity="0.45" />
          <polygon points="0,380 420,380 0,800" fill="#c9d1e4" fillOpacity="0.32" />
          <polygon points="1000,320 520,560 1000,820" fill="#c4cde1" fillOpacity="0.32" />
          <polygon points="140,1160 500,840 860,1160" fill="#e8ecf5" fillOpacity="0.52" />
        </svg>

        {/* Main Content Layer */}
        <div
          className={`relative z-10 max-w-4xl mx-auto px-4 sm:px-8 ${
            compactHeader ? 'py-6 sm:py-8 space-y-6' : 'py-8 sm:py-11 space-y-8'
          }`}
        >
          {/* Broadcast Header Lockup: NEW LEAGUE [◆ A] / COACHES */}
          <header className="text-center space-y-1">
            <div className="inline-flex items-center justify-center gap-2 sm:gap-2.5">
              <span className="font-display font-bold uppercase text-xl sm:text-[28px] tracking-[0.06em] text-[#1C1F3E] leading-none">
                {isNewCohort ? 'NEW' : '2026–27'}
              </span>
              <span
                className="font-display font-bold uppercase text-xl sm:text-[28px] tracking-[0.06em] leading-none"
                style={{ color: accentHex }}
              >
                {badgeLeague === 'ALL' ? 'UEFA' : 'LEAGUE'}
              </span>
              <span
                className="inline-flex items-center justify-center w-6 h-6 sm:w-7 sm:h-7 rotate-45 shadow-sm ml-0.5"
                style={{ backgroundColor: accentHex }}
              >
                <span className="-rotate-45 font-display font-extrabold text-xs sm:text-sm text-white leading-none">
                  {badgeLeague === 'ALL' ? '54' : badgeLeague}
                </span>
              </span>
            </div>

            <h2
              className={`font-display font-extrabold uppercase tracking-[0.04em] text-[#1C1F3E] leading-[0.95] ${
                compactHeader
                  ? 'text-4xl sm:text-5xl'
                  : 'text-4xl sm:text-[54px] md:text-[60px]'
              }`}
            >
              COACHES
            </h2>
          </header>

          {/* 2-Column Broadcast Coach Grid */}
          {displayTeams.length === 0 ? (
            <div className="py-10 text-center text-sm font-medium text-[#1C1F3E]/75">
              No head coaches match the current filter.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 lg:gap-x-10 gap-y-4 sm:gap-y-5">
              {displayTeams.map((team, idx) => (
                <BroadcastCoachCell
                  key={team.id}
                  team={team}
                  accentHex={LEAGUE_ACCENT_HEX[team.league]}
                  isSelected={selectedTeamId === team.id}
                  index={idx}
                  onSelect={onSelectCoach}
                />
              ))}
            </div>
          )}

          {/* Bottom Official Wordmark */}
          <footer className="pt-2 text-center">
            <span className="font-display font-bold uppercase text-sm sm:text-base tracking-[0.08em] text-[#505777]">
              UEFA NATIONS LEAGUE™
            </span>
          </footer>
        </div>
      </div>
    </section>
  );
};
