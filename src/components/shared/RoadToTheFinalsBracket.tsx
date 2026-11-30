import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Play, RotateCcw, Trophy } from 'lucide-react';
import { KnockoutTie, NationalTeam } from '../../types/competition';
import { TEAM_BY_ID } from '../../data/nationalTeams';
import { NationalFlag } from './NationalFlag';

interface RoadToTheFinalsBracketProps {
  quarterFinals: KnockoutTie[];
  semiFinals: KnockoutTie[];
  finalTie: KnockoutTie | null;
  onSelectNation: (teamId: string) => void;
  onSimulateKnockouts?: () => void;
  onResetKnockouts?: () => void;
}

function getAggregateScore(tie: KnockoutTie | undefined, side: 'home' | 'away'): number | null {
  if (!tie) return null;
  if (side === 'home') {
    return tie.leg1HomeGoals !== null && tie.leg2AwayGoals !== null
      ? tie.leg1HomeGoals + tie.leg2AwayGoals
      : tie.leg1HomeGoals;
  }
  return tie.leg1AwayGoals !== null && tie.leg2HomeGoals !== null
    ? tie.leg1AwayGoals + tie.leg2HomeGoals
    : tie.leg1AwayGoals;
}

/** Custom SVG lockup matching "ROAD TO THE" + "F[Trophy-I]NALS™" */
const RoadToTheFinalsTitle: React.FC = () => (
  <div className="flex flex-col items-center select-none pointer-events-none">
    <span className="font-display text-xs sm:text-sm md:text-base font-extrabold tracking-[0.28em] text-[#3a4552] uppercase leading-none mb-1">
      ROAD TO THE
    </span>
    <div className="flex items-center justify-center gap-0.5 sm:gap-1 font-display font-bold text-[#3a4552] leading-none">
      <span className="text-4xl sm:text-5xl md:text-[52px] tracking-[0.04em]">F</span>
      {/* Stylized UEFA Nations League Spiral Trophy replacing the letter "I" */}
      <svg
        viewBox="0 0 28 54"
        className="w-5 h-9 sm:w-6 sm:h-11 md:w-[27px] md:h-[49px] -mx-0.5 shrink-0"
        aria-hidden="true"
      >
        <path
          d="M15.8 2.2 L10.2 5.4 L10.2 21.5 L7.4 24.2 L10.4 39.5 L7.8 49.2 L20.2 49.2 L17.6 39.5 L20.4 13.8 L15.8 11.2 Z"
          fill="#3a4552"
        />
        <path
          d="M10.2 12.2 L19.8 17.6 M10.2 20.6 L19.2 25.4 M10.6 29.2 L18.2 33.4"
          stroke="#d7dee7"
          strokeWidth="1.5"
          fill="none"
          strokeLinecap="round"
        />
        <circle cx="14.9" cy="20.4" r="1.7" fill="#d7dee7" />
        <rect x="6.6" y="48.8" width="14.8" height="2.4" rx="0.8" fill="#3a4552" />
      </svg>
      <span className="text-4xl sm:text-5xl md:text-[52px] tracking-[0.05em]">NALS</span>
      <span className="self-start text-[9px] sm:text-[10px] font-sans font-bold text-[#4b5868] mt-1">
        ™
      </span>
    </div>
  </div>
);

/** Crisp wireframe SVG of the UEFA Nations League Spiral Trophy matching the broadcast centerpiece */
const CenterSpiralTrophySvg: React.FC = () => (
  <svg
    viewBox="0 0 110 210"
    className="w-16 h-32 sm:w-20 sm:h-40 md:w-[90px] md:h-[168px] drop-shadow-[0_6px_14px_rgba(15,23,42,0.16)]"
    role="img"
    aria-label="UEFA Nations League Spiral Trophy"
  >
    <defs>
      <linearGradient id="unl-trophy-sheen" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#ffffff" stopOpacity="0.82" />
        <stop offset="48%" stopColor="#e2e8f0" stopOpacity="0.65" />
        <stop offset="100%" stopColor="#cbd5e1" stopOpacity="0.72" />
      </linearGradient>
    </defs>

    {/* Pedestal shadow */}
    <ellipse cx="55" cy="197" rx="28" ry="5.5" fill="#1e293b" fillOpacity="0.14" />

    {/* Outer trophy silhouette */}
    <path
      d="M52 10 L76 26 C79 29 79 34 78 44 L74 106 C73 128 70 155 77 183 C80 190 81 193 77 195 C69 198 41 198 33 195 C29 193 30 190 33 183 C40 155 37 128 36 106 L32 62 C27 56 26 48 31 44 L44 33 L46 15 C46 11 49 8 52 10 Z"
      fill="url(#unl-trophy-sheen)"
      stroke="#1e293b"
      strokeWidth="2.1"
      strokeLinejoin="round"
    />

    {/* Top spiral neck & UEFA diamond crest */}
    <path
      d="M46 15 L63 26 L62 49 L44 33 Z"
      fill="#ffffff"
      fillOpacity="0.55"
      stroke="#1e293b"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path
      d="M51 19 L59 24 M50 25 L59 30 M47 31 L60 39"
      stroke="#334155"
      strokeWidth="1.1"
      strokeLinecap="round"
    />

    {/* Diagonal wrapping spiral ribbons */}
    <path
      d="M31 45 C42 40 60 51 77 65"
      fill="none"
      stroke="#1e293b"
      strokeWidth="1.8"
    />
    <path
      d="M32 63 C46 54 62 67 76 80"
      fill="none"
      stroke="#1e293b"
      strokeWidth="1.7"
    />
    <path
      d="M34 84 C47 93 60 112 73 128"
      fill="none"
      stroke="#1e293b"
      strokeWidth="1.7"
    />
    <path
      d="M37 118 C48 132 58 148 73 166"
      fill="none"
      stroke="#1e293b"
      strokeWidth="1.6"
    />
    <path
      d="M39 149 C49 162 58 174 75 186"
      fill="none"
      stroke="#1e293b"
      strokeWidth="1.5"
    />

    {/* Emblem circle on upper chest */}
    <circle
      cx="60"
      cy="69"
      r="7.2"
      fill="#f8fafc"
      stroke="#1e293b"
      strokeWidth="1.6"
    />

    {/* Subtle etched geometric lines */}
    <path
      d="M44 43 L62 34 M62 56 L75 49 M44 76 L62 94 M43 132 L57 115"
      stroke="#475569"
      strokeWidth="0.9"
      strokeOpacity="0.65"
    />

    {/* Base ring */}
    <path
      d="M33 190 C44 194 66 194 77 190"
      fill="none"
      stroke="#1e293b"
      strokeWidth="1.5"
    />
  </svg>
);

interface HexSlotProps {
  team: NationalTeam | undefined;
  score?: number | null;
  isWinner?: boolean;
  flagSide: 'left' | 'right' | 'none';
  emptyTitle?: string;
  onSelectNation?: (teamId: string) => void;
  compact?: boolean;
}

const BracketHexSlot: React.FC<HexSlotProps> = ({
  team,
  score,
  isWinner = false,
  flagSide,
  emptyTitle,
  onSelectNation,
  compact = false,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const hasScore = score !== null && score !== undefined;

  const bar = (
    <div
      className={`relative w-full ${
        compact ? 'h-9 sm:h-10' : 'h-10 sm:h-[42px]'
      } flex items-center justify-center px-5 transition-all duration-200 ${
        isWinner
          ? 'bg-gradient-to-b from-[#2f455e] via-[#24364a] to-[#1a2736] ring-1 ring-emerald-400/75 shadow-[0_6px_18px_rgba(16,185,129,0.28)]'
          : 'bg-gradient-to-b from-[#2f3845] via-[#262f3b] to-[#1c232d] shadow-[0_4px_12px_rgba(15,23,42,0.28)]'
      }`}
      style={{
        clipPath:
          'polygon(11px 0%, calc(100% - 11px) 0%, 100% 50%, calc(100% - 11px) 100%, 11px 100%, 0% 50%)',
      }}
      title={team ? `${team.name} — Click to inspect nation` : emptyTitle}
    >
      {team ? (
        <div className="flex items-center justify-center gap-2 min-w-0">
          <span
            className={`font-display text-sm sm:text-[15px] font-bold tracking-[0.06em] uppercase ${
              isWinner ? 'text-emerald-200' : 'text-white'
            }`}
          >
            {team.code}
          </span>
          {hasScore && (
            <span className="font-mono tabular-nums text-xs font-extrabold text-sky-300 bg-black/30 px-1.5 py-0.5 rounded">
              {score}
            </span>
          )}
        </div>
      ) : (
        <span className="sr-only">{emptyTitle ?? 'Pending finalist'}</span>
      )}
    </div>
  );

  const wrappedBar =
    team && onSelectNation ? (
      <motion.button
        type="button"
        onClick={() => onSelectNation(team.id)}
        whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }}
        whileTap={prefersReducedMotion ? undefined : { scale: 0.99 }}
        transition={{ duration: 0.14 }}
        className="flex-1 min-w-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded-sm"
      >
        {bar}
      </motion.button>
    ) : (
      <div className="flex-1 min-w-0">{bar}</div>
    );

  if (flagSide === 'none' || !team) {
    return <div className="w-full flex items-center">{wrappedBar}</div>;
  }

  return (
    <div
      className={`w-full flex items-center ${
        flagSide === 'right' ? 'flex-row-reverse' : 'flex-row'
      }`}
    >
      <button
        type="button"
        onClick={onSelectNation ? () => onSelectNation(team.id) : undefined}
        className={`relative z-10 shrink-0 ${
          flagSide === 'left' ? '-mr-4' : '-ml-4'
        } cursor-pointer transition-transform duration-150 hover:scale-105`}
        title={`Inspect ${team.name}`}
      >
        <NationalFlag
          code={team.code}
          name={team.name}
          shape="diamond"
          size="md"
          neonColor={isWinner ? '#22B14C' : undefined}
        />
      </button>
      {wrappedBar}
    </div>
  );
};

export const RoadToTheFinalsBracket: React.FC<RoadToTheFinalsBracketProps> = ({
  quarterFinals = [],
  semiFinals = [],
  finalTie,
  onSelectNation,
  onSimulateKnockouts,
  onResetKnockouts,
}) => {
  const prefersReducedMotion = useReducedMotion();
  // Exact simulation bracket wiring from App.tsx:
  // SF1 = Winner(QF1) vs Winner(QF3) -> Left Wing
  // SF2 = Winner(QF2) vs Winner(QF4) -> Right Wing
  const qfTopLeft = quarterFinals[0];
  const qfBottomLeft = quarterFinals[2];
  const qfTopRight = quarterFinals[1];
  const qfBottomRight = quarterFinals[3];

  const sfLeft = semiFinals[0];
  const sfRight = semiFinals[1];

  const sfLeftTopTeamId = sfLeft?.homeTeamId ?? qfTopLeft?.winnerId ?? null;
  const sfLeftBottomTeamId = sfLeft?.awayTeamId ?? qfBottomLeft?.winnerId ?? null;
  const sfRightTopTeamId = sfRight?.homeTeamId ?? qfTopRight?.winnerId ?? null;
  const sfRightBottomTeamId = sfRight?.awayTeamId ?? qfBottomRight?.winnerId ?? null;

  const champion = finalTie?.winnerId ? TEAM_BY_ID.get(finalTie.winnerId) : undefined;
  const hasSimulation = Boolean(
    quarterFinals.some((q) => q.winnerId) || semiFinals.length > 0 || finalTie?.winnerId
  );

  // Collect QF teams for interactive Road to Victory tracer
  const qfContenderIds = React.useMemo(() => {
    const ids: string[] = [];
    for (const tie of [qfTopLeft, qfTopRight, qfBottomLeft, qfBottomRight]) {
      if (tie?.homeTeamId && !ids.includes(tie.homeTeamId)) ids.push(tie.homeTeamId);
      if (tie?.awayTeamId && !ids.includes(tie.awayTeamId)) ids.push(tie.awayTeamId);
    }
    return ids;
  }, [qfTopLeft, qfTopRight, qfBottomLeft, qfBottomRight]);

  const [manualTracedTeamId, setManualTracedTeamId] = React.useState<string | null>(null);
  const [traceCycle, setTraceCycle] = React.useState(0);

  const tracedTeamId = React.useMemo(() => {
    if (manualTracedTeamId && qfContenderIds.includes(manualTracedTeamId)) {
      return manualTracedTeamId;
    }
    if (champion?.id) return champion.id;
    return qfContenderIds[0] ?? null;
  }, [manualTracedTeamId, champion?.id, qfContenderIds]);

  // Compute exact SVG Road to Victory path through QF -> SF -> Center Trophy
  const roadToVictoryPath = React.useMemo(() => {
    if (!tracedTeamId) return null;

    const slots: Array<{
      tie: KnockoutTie | undefined;
      wing: 'left' | 'right';
      band: 'top' | 'bottom';
    }> = [
      { tie: qfTopLeft, wing: 'left', band: 'top' },
      { tie: qfBottomLeft, wing: 'left', band: 'bottom' },
      { tie: qfTopRight, wing: 'right', band: 'top' },
      { tie: qfBottomRight, wing: 'right', band: 'bottom' },
    ];

    const match = slots.find(
      (s) => s.tie?.homeTeamId === tracedTeamId || s.tie?.awayTeamId === tracedTeamId
    );
    if (!match || !match.tie) return null;

    const isHome = match.tie.homeTeamId === tracedTeamId;
    const isLeft = match.wing === 'left';
    const isTop = match.band === 'top';

    const startX = isLeft ? 244 : 756;
    const startY = isTop ? (isHome ? 143 : 204) : isHome ? 412 : 473;
    const qfMidX = isLeft ? 280 : 720;
    const qfJoinY = isTop ? 173.5 : 442.5;
    const sfDropX = isLeft ? 316 : 684;
    const sfDropEndY = isTop ? 251 : 374;
    const sfSlotX = isLeft ? 376 : 624;
    const sfSlotY = isTop ? 277 : 348;
    const sfMidX = isLeft ? 408 : 592;
    const trophyEdgeX = isLeft ? 465 : 535;
    const trophyCenterX = 500;
    const finalY = 312.5;

    const sfTie = isLeft ? sfLeft : sfRight;
    const wonQf = match.tie.winnerId === tracedTeamId;
    const wonSf = sfTie?.winnerId === tracedTeamId;
    const wonFinal = finalTie?.winnerId === tracedTeamId;

    // Stage 1: QF -> SF entry
    const qfToSfD = `M ${startX} ${startY} L ${qfMidX} ${startY} L ${qfMidX} ${qfJoinY} L ${sfDropX} ${qfJoinY} L ${sfDropX} ${sfDropEndY}`;
    // Stage 2: SF -> Center Final Trophy
    const sfToTrophyD = `M ${sfSlotX} ${sfSlotY} L ${sfMidX} ${sfSlotY} L ${sfMidX} ${finalY} L ${trophyEdgeX} ${finalY} L ${trophyCenterX} 296`;
    // Combined full journey path
    const fullPathD = `${qfToSfD} L ${sfSlotX} ${sfSlotY} L ${sfMidX} ${sfSlotY} L ${sfMidX} ${finalY} L ${trophyCenterX} ${finalY}`;

    const stageLabel = wonFinal
      ? 'Champion Journey Completed'
      : wonSf
      ? 'Reached 2027 Final'
      : wonQf
      ? 'Reached Semi-Finals'
      : hasSimulation
      ? 'Quarter-Final Contender'
      : 'Projected Road to Victory';

    return {
      team: TEAM_BY_ID.get(tracedTeamId),
      fullPathD,
      qfToSfD,
      sfToTrophyD,
      startPt: { x: startX, y: startY },
      sfPt: { x: sfSlotX, y: sfSlotY },
      trophyPt: { x: trophyCenterX, y: finalY },
      wonQf,
      wonSf,
      wonFinal,
      stageLabel,
    };
  }, [tracedTeamId, qfTopLeft, qfBottomLeft, qfTopRight, qfBottomRight, sfLeft, sfRight, finalTie, hasSimulation]);

  const renderDesktopWingQf = (
    tie: KnockoutTie | undefined,
    flagSide: 'left' | 'right',
    topPct: string,
    leftPct: string,
    widthPct: string
  ) => {
    if (!tie) return null;
    const homeTeam = tie.homeTeamId ? TEAM_BY_ID.get(tie.homeTeamId) : undefined;
    const awayTeam = tie.awayTeamId ? TEAM_BY_ID.get(tie.awayTeamId) : undefined;
    const hasTwoLegScores =
      tie.leg1HomeGoals !== null &&
      tie.leg1AwayGoals !== null &&
      tie.leg2HomeGoals !== null &&
      tie.leg2AwayGoals !== null;
    return (
      <div
        className="absolute flex flex-col justify-between"
        style={{
          top: topPct,
          left: leftPct,
          width: widthPct,
          height: '18.2%',
        }}
      >
        <BracketHexSlot
          team={homeTeam}
          score={getAggregateScore(tie, 'home')}
          isWinner={Boolean(tie.winnerId && tie.winnerId === tie.homeTeamId)}
          flagSide={flagSide}
          emptyTitle={tie.homeSeedLabel}
          onSelectNation={onSelectNation}
        />
        <BracketHexSlot
          team={awayTeam}
          score={getAggregateScore(tie, 'away')}
          isWinner={Boolean(tie.winnerId && tie.winnerId === tie.awayTeamId)}
          flagSide={flagSide}
          emptyTitle={tie.awaySeedLabel}
          onSelectNation={onSelectNation}
        />
        {hasTwoLegScores && (
          <div className="text-center text-[9px] font-mono font-bold text-[#334155] mt-0.5 whitespace-nowrap">
            L1 {tie.leg1HomeGoals}–{tie.leg1AwayGoals} · L2 {tie.leg2HomeGoals}–{tie.leg2AwayGoals}
          </div>
        )}
      </div>
    );
  };

  return (
    <section
      data-testid="road-to-the-finals-bracket"
      className="relative rounded-2xl overflow-hidden border border-slate-300 dark:border-white/20 shadow-xl bg-[#d4dce6]"
    >
      {/* Frosted UEFA Broadcast Stadium & Geometric Lattice Backdrop */}
      <div
        className="relative w-full overflow-hidden"
        style={{
          background:
            'radial-gradient(ellipse at 50% 44%, #eff3f8 0%, #dce3ec 48%, #c7d0dc 100%)',
        }}
      >
        {/* Subtle stadium concentric rings & diamond lattice texture */}
        <svg
          viewBox="0 0 1000 560"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 w-full h-full pointer-events-none select-none"
          aria-hidden="true"
        >
          {/* Faint stadium bowl / pitch outline */}
          <g stroke="#94a3b8" strokeOpacity="0.24" fill="none">
            <ellipse cx="500" cy="285" rx="410" ry="200" strokeWidth="1.2" />
            <ellipse cx="500" cy="285" rx="330" ry="152" strokeWidth="1" />
            <rect x="290" y="190" width="420" height="210" rx="6" strokeWidth="1.1" />
            <line x1="500" y1="190" x2="500" y2="400" strokeWidth="1" />
            <circle cx="500" cy="295" r="44" strokeWidth="1" />
          </g>

          {/* Subtle geometric diamond/circle watermark pattern */}
          <g stroke="#ffffff" strokeOpacity="0.34" fill="none" strokeWidth="1">
            <circle cx="135" cy="95" r="42" />
            <circle cx="220" cy="95" r="42" />
            <circle cx="780" cy="95" r="42" />
            <circle cx="865" cy="95" r="42" />
            <polygon points="180,35 235,90 180,145 125,90" />
            <polygon points="820,35 875,90 820,145 765,90" />
            <polygon points="500,145 640,285 500,425 360,285" />
          </g>

          {/* Top-right dark broadcast frame wedge matching UEFA graphic */}
          <polygon points="895,0 1000,0 1000,115" fill="#18202c" fillOpacity="0.92" />
          <polygon points="940,0 1000,0 1000,68" fill="#0f172a" fillOpacity="0.95" />
        </svg>

        {/* Top controls & Road to Victory selector */}
        <div className="relative z-20 flex flex-col gap-2 px-4 sm:px-6 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-mono font-semibold text-slate-600">
              {hasSimulation
                ? 'Simulated Path · Click any flag or trace Road to Victory below'
                : '26–31 Mar 2027 Quarter-Finals → 9–13 Jun 2027 Finals'}
            </span>
            <div className="flex items-center gap-2">
              {onSimulateKnockouts && (
                <button
                  type="button"
                  onClick={() => {
                    setTraceCycle((c) => c + 1);
                    onSimulateKnockouts();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#232c37] hover:bg-[#151c24] text-white text-xs font-semibold transition-colors cursor-pointer shadow-sm"
                >
                  <Play className="w-3 h-3" />
                  <span>{hasSimulation ? 'Re-Simulate' : 'Simulate Finals'}</span>
                </button>
              )}
              {onResetKnockouts && hasSimulation && (
                <button
                  type="button"
                  onClick={onResetKnockouts}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/80 hover:bg-white border border-slate-300 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>

          {qfContenderIds.length > 0 && (
            <div
              data-testid="road-to-victory-tracer-bar"
              className="flex flex-wrap items-center gap-1.5 bg-white/65 backdrop-blur-sm border border-slate-300/80 rounded-xl px-3 py-1.5"
            >
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-700 mr-1">
                Road to Victory Path:
              </span>
              {qfContenderIds.map((tid) => {
                const t = TEAM_BY_ID.get(tid);
                if (!t) return null;
                const active = tracedTeamId === tid;
                const isChamp = champion?.id === tid;
                return (
                  <button
                    key={tid}
                    type="button"
                    data-testid={`trace-path-${tid}`}
                    onClick={() => {
                      setManualTracedTeamId(tid);
                      setTraceCycle((c) => c + 1);
                    }}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold transition-all cursor-pointer ${
                      active
                        ? 'bg-emerald-600 text-white shadow-sm ring-1 ring-amber-300'
                        : 'bg-white/90 text-slate-700 hover:bg-slate-100 border border-slate-300/70'
                    }`}
                  >
                    <span>{t.code}</span>
                    {isChamp && <Trophy className="w-2.5 h-2.5 text-amber-300" />}
                  </button>
                );
              })}
              {roadToVictoryPath?.team && (
                <span className="ml-auto text-[10px] font-mono font-bold text-emerald-800">
                  {roadToVictoryPath.team.code}: {roadToVictoryPath.stageLabel}
                </span>
              )}
            </div>
          )}
        </div>

        {/* DESKTOP SYMMETRICAL BRACKET CANVAS (lg+) */}
        <div className="hidden lg:block relative w-full max-w-[1060px] mx-auto aspect-[1000/540]">
          {/* Header Lockup: ROAD TO THE FINALS */}
          <div className="absolute inset-x-0 top-[2.5%] z-10 flex justify-center">
            <RoadToTheFinalsTitle />
          </div>

          {/* Exact Orthogonal Bracket Tree Lines + Animated Road to Victory Overlay */}
          <svg
            viewBox="0 0 1000 540"
            className="absolute inset-0 w-full h-full pointer-events-none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="rtv-gold-emerald" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#10B981" />
                <stop offset="50%" stopColor="#22C55E" />
                <stop offset="100%" stopColor="#F59E0B" />
              </linearGradient>
              <filter id="rtv-glow" x="-15%" y="-15%" width="130%" height="130%">
                <feGaussianBlur stdDeviation="2.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            <g
              stroke="#334155"
              strokeWidth="1.5"
              fill="none"
              strokeLinecap="square"
              strokeLinejoin="miter"
            >
              {/* TOP-LEFT QF -> LEFT TOP SF */}
              <polyline points="244,143 280,143 280,204 244,204" />
              <polyline points="280,173.5 316,173.5 316,251" />

              {/* BOTTOM-LEFT QF -> LEFT BOTTOM SF */}
              <polyline points="244,412 280,412 280,473 244,473" />
              <polyline points="280,442.5 316,442.5 316,374" />

              {/* LEFT SEMI-FINALS -> CENTER TICK */}
              <polyline points="376,277 408,277 408,348 376,348" />
              <line x1="408" y1="312.5" x2="418" y2="312.5" />

              {/* TOP-RIGHT QF -> RIGHT TOP SF */}
              <polyline points="756,143 720,143 720,204 756,204" />
              <polyline points="720,173.5 684,173.5 684,251" />

              {/* BOTTOM-RIGHT QF -> RIGHT BOTTOM SF */}
              <polyline points="756,412 720,412 720,473 756,473" />
              <polyline points="720,442.5 684,442.5 684,374" />

              {/* RIGHT SEMI-FINALS -> CENTER TICK */}
              <polyline points="624,277 592,277 592,348 624,348" />
              <line x1="592" y1="312.5" x2="582" y2="312.5" />
            </g>

            {/* Animated Road to Victory Connector Lines */}
            {roadToVictoryPath && (
              <g data-testid="road-to-victory-svg-overlay">
                <motion.path
                  key={`rtv-full-${tracedTeamId}-${traceCycle}`}
                  d={roadToVictoryPath.fullPathD}
                  fill="none"
                  stroke="url(#rtv-gold-emerald)"
                  strokeWidth="3.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray={roadToVictoryPath.wonFinal ? undefined : '6 5'}
                  filter="url(#rtv-glow)"
                  initial={prefersReducedMotion ? { pathLength: 1 } : { pathLength: 0, opacity: 0.35 }}
                  animate={{ pathLength: 1, opacity: 0.95 }}
                  transition={{ duration: prefersReducedMotion ? 0 : 0.95, ease: [0.16, 1, 0.3, 1] }}
                />

                <motion.circle
                  cx={roadToVictoryPath.startPt.x}
                  cy={roadToVictoryPath.startPt.y}
                  r="4.5"
                  fill="#10B981"
                  stroke="#ffffff"
                  strokeWidth="1.5"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ duration: 0.25 }}
                />
                <motion.circle
                  cx={roadToVictoryPath.sfPt.x}
                  cy={roadToVictoryPath.sfPt.y}
                  r="4.5"
                  fill={roadToVictoryPath.wonQf ? '#22C55E' : '#94A3B8'}
                  stroke="#ffffff"
                  strokeWidth="1.5"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ duration: 0.25, delay: 0.25 }}
                />
                <motion.circle
                  cx={roadToVictoryPath.trophyPt.x}
                  cy={roadToVictoryPath.trophyPt.y}
                  r={roadToVictoryPath.wonFinal ? 6 : 4.5}
                  fill={roadToVictoryPath.wonFinal ? '#F59E0B' : '#CBD5E1'}
                  stroke="#ffffff"
                  strokeWidth="1.6"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ duration: 0.25, delay: 0.45 }}
                />
              </g>
            )}
          </svg>

          {/* LEFT WING QFs */}
          {renderDesktopWingQf(qfTopLeft, 'left', '22.5%', '3.2%', '20.6%')}
          {renderDesktopWingQf(qfBottomLeft, 'left', '72.4%', '3.2%', '20.6%')}

          {/* LEFT SEMI-FINAL SLOTS (QF1 Winner & QF3 Winner) */}
          <div
            className="absolute flex flex-col justify-between"
            style={{ top: '47.2%', left: '9.4%', width: '27.6%', height: '21.1%' }}
          >
            <BracketHexSlot
              team={sfLeftTopTeamId ? TEAM_BY_ID.get(sfLeftTopTeamId) : undefined}
              score={sfLeft?.leg1HomeGoals}
              isWinner={Boolean(sfLeft?.winnerId && sfLeft.winnerId === sfLeftTopTeamId)}
              flagSide={sfLeftTopTeamId ? 'left' : 'none'}
              emptyTitle="Winner Quarter-final 1"
              onSelectNation={onSelectNation}
            />
            <BracketHexSlot
              team={sfLeftBottomTeamId ? TEAM_BY_ID.get(sfLeftBottomTeamId) : undefined}
              score={sfLeft?.leg1AwayGoals}
              isWinner={Boolean(sfLeft?.winnerId && sfLeft.winnerId === sfLeftBottomTeamId)}
              flagSide={sfLeftBottomTeamId ? 'left' : 'none'}
              emptyTitle="Winner Quarter-final 3"
              onSelectNation={onSelectNation}
            />
          </div>

          {/* CENTERPIECE TROPHY & CHAMPION CALLOUT */}
          <div
            className="absolute left-1/2 -translate-x-1/2 flex flex-col items-center justify-center"
            style={{ top: '39.5%', width: '16%' }}
          >
            <CenterSpiralTrophySvg />
            {champion ? (
              <button
                type="button"
                onClick={() => onSelectNation(champion.id)}
                className="mt-2 inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-[#232c37] hover:bg-[#141a22] text-white text-xs font-bold shadow-md cursor-pointer transition-transform hover:scale-105 whitespace-nowrap"
              >
                <NationalFlag code={champion.code} name={champion.name} shape="diamond" size="xs" />
                <span>
                  {champion.name}
                  {finalTie?.decidedBy === 'penalties'
                    ? ' (Pens)'
                    : finalTie?.decidedBy === 'extra_time'
                    ? ' (AET)'
                    : ''}
                </span>
              </button>
            ) : (
              <span className="mt-2 text-[10px] font-mono font-bold uppercase tracking-[0.18em] text-[#4b5868] whitespace-nowrap">
                9–13 June 2027
              </span>
            )}
          </div>

          {/* RIGHT SEMI-FINAL SLOTS (QF2 Winner & QF4 Winner) */}
          <div
            className="absolute flex flex-col justify-between"
            style={{ top: '47.2%', left: '63.0%', width: '27.6%', height: '21.1%' }}
          >
            <BracketHexSlot
              team={sfRightTopTeamId ? TEAM_BY_ID.get(sfRightTopTeamId) : undefined}
              score={sfRight?.leg1HomeGoals}
              isWinner={Boolean(sfRight?.winnerId && sfRight.winnerId === sfRightTopTeamId)}
              flagSide={sfRightTopTeamId ? 'right' : 'none'}
              emptyTitle="Winner Quarter-final 2"
              onSelectNation={onSelectNation}
            />
            <BracketHexSlot
              team={sfRightBottomTeamId ? TEAM_BY_ID.get(sfRightBottomTeamId) : undefined}
              score={sfRight?.leg1AwayGoals}
              isWinner={Boolean(sfRight?.winnerId && sfRight.winnerId === sfRightBottomTeamId)}
              flagSide={sfRightBottomTeamId ? 'right' : 'none'}
              emptyTitle="Winner Quarter-final 4"
              onSelectNation={onSelectNation}
            />
          </div>

          {/* RIGHT WING QFs */}
          {renderDesktopWingQf(qfTopRight, 'right', '22.5%', '76.2%', '20.6%')}
          {renderDesktopWingQf(qfBottomRight, 'right', '72.4%', '76.2%', '20.6%')}
        </div>

        {/* MOBILE & TABLET RESPONSIVE BRACKET (< lg) */}
        <div className="lg:hidden relative z-10 px-4 pb-6 pt-3 space-y-6">
          <RoadToTheFinalsTitle />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {[
              { tie: qfTopLeft, side: 'left' as const, sfHint: 'Feeds Semi-Final 1' },
              { tie: qfTopRight, side: 'right' as const, sfHint: 'Feeds Semi-Final 2' },
              { tie: qfBottomLeft, side: 'left' as const, sfHint: 'Feeds Semi-Final 1' },
              { tie: qfBottomRight, side: 'right' as const, sfHint: 'Feeds Semi-Final 2' },
            ].map(({ tie, side, sfHint }, idx) =>
              tie ? (
                <div key={tie.id} className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-mono text-slate-600 px-1">
                    <span className="font-bold">
                      {tie.label}
                      {tie.leg1HomeGoals !== null ? ` · L1 ${tie.leg1HomeGoals}–${tie.leg1AwayGoals} · L2 ${tie.leg2HomeGoals}–${tie.leg2AwayGoals}` : ''}
                    </span>
                    <span>{sfHint}</span>
                  </div>
                  <div className="space-y-2">
                    <BracketHexSlot
                      compact
                      team={tie.homeTeamId ? TEAM_BY_ID.get(tie.homeTeamId) : undefined}
                      score={getAggregateScore(tie, 'home')}
                      isWinner={Boolean(tie.winnerId && tie.winnerId === tie.homeTeamId)}
                      flagSide={side}
                      emptyTitle={tie.homeSeedLabel}
                      onSelectNation={onSelectNation}
                    />
                    <BracketHexSlot
                      compact
                      team={tie.awayTeamId ? TEAM_BY_ID.get(tie.awayTeamId) : undefined}
                      score={getAggregateScore(tie, 'away')}
                      isWinner={Boolean(tie.winnerId && tie.winnerId === tie.awayTeamId)}
                      flagSide={side}
                      emptyTitle={tie.awaySeedLabel}
                      onSelectNation={onSelectNation}
                    />
                  </div>
                </div>
              ) : (
                <div key={idx} />
              )
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-400/35">
            <div className="space-y-2">
              <div className="text-[11px] font-mono font-bold text-slate-600 uppercase text-center">
                Semi-Final 1 · 9 June 2027
              </div>
              <BracketHexSlot
                compact
                team={sfLeftTopTeamId ? TEAM_BY_ID.get(sfLeftTopTeamId) : undefined}
                score={sfLeft?.leg1HomeGoals}
                isWinner={Boolean(sfLeft?.winnerId && sfLeft.winnerId === sfLeftTopTeamId)}
                flagSide={sfLeftTopTeamId ? 'left' : 'none'}
                emptyTitle="Winner QF1"
                onSelectNation={onSelectNation}
              />
              <BracketHexSlot
                compact
                team={sfLeftBottomTeamId ? TEAM_BY_ID.get(sfLeftBottomTeamId) : undefined}
                score={sfLeft?.leg1AwayGoals}
                isWinner={Boolean(sfLeft?.winnerId && sfLeft.winnerId === sfLeftBottomTeamId)}
                flagSide={sfLeftBottomTeamId ? 'left' : 'none'}
                emptyTitle="Winner QF3"
                onSelectNation={onSelectNation}
              />
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-mono font-bold text-slate-600 uppercase text-center">
                Semi-Final 2 · 10 June 2027
              </div>
              <BracketHexSlot
                compact
                team={sfRightTopTeamId ? TEAM_BY_ID.get(sfRightTopTeamId) : undefined}
                score={sfRight?.leg1HomeGoals}
                isWinner={Boolean(sfRight?.winnerId && sfRight.winnerId === sfRightRightOrLeft(sfRightTopTeamId))}
                flagSide={sfRightTopTeamId ? 'right' : 'none'}
                emptyTitle="Winner QF2"
                onSelectNation={onSelectNation}
              />
              <BracketHexSlot
                compact
                team={sfRightBottomTeamId ? TEAM_BY_ID.get(sfRightBottomTeamId) : undefined}
                score={sfRight?.leg1AwayGoals}
                isWinner={Boolean(sfRight?.winnerId && sfRight.winnerId === sfRightBottomTeamId)}
                flagSide={sfRightBottomTeamId ? 'right' : 'none'}
                emptyTitle="Winner QF4"
                onSelectNation={onSelectNation}
              />
            </div>
          </div>

          <div className="flex flex-col items-center justify-center pt-2 gap-2">
            <CenterSpiralTrophySvg />
            {champion ? (
              <button
                type="button"
                onClick={() => onSelectNation(champion.id)}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-[#232c37] text-white text-xs font-bold shadow cursor-pointer"
              >
                <Trophy className="w-3.5 h-3.5 text-amber-400" />
                <span>
                  {champion.name} (
                  {finalTie?.decidedBy === 'penalties'
                    ? 'Pens'
                    : finalTie?.decidedBy === 'extra_time'
                    ? 'AET'
                    : 'SIM'}
                  )
                </span>
              </button>
            ) : (
              <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-slate-600">
                13 June 2027 Final
              </span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

function sfRightRightOrLeft(id: string | null): string | null {
  return id;
}
