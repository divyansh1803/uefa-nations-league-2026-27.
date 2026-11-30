import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { GoalEvent, NationalTeam } from '../../types/competition';
import { NationalFlag } from './NationalFlag';

interface BroadcastMatchdayRibbonProps {
  homeTeam: NationalTeam;
  awayTeam: NationalTeam;
  homeScore: number | null;
  awayScore: number | null;
  statusText?: string;
  goalEvents?: GoalEvent[];
  caption?: string;
  compact?: boolean;
}

export const BroadcastMatchdayRibbon: React.FC<BroadcastMatchdayRibbonProps> = ({
  homeTeam,
  awayTeam,
  homeScore,
  awayScore,
  statusText = 'FULL TIME',
  goalEvents = [],
  caption = 'UEFA NATIONS LEAGUE',
  compact = false,
}) => {
  const homeScorers = goalEvents.filter((g) => g.teamSide === 'home');
  const awayScorers = goalEvents.filter((g) => g.teamSide === 'away');
  const hasScorers = homeScorers.length > 0 || awayScorers.length > 0;

  return (
    <motion.div
      key={`${homeTeam.id}-${awayTeam.id}-${homeScore ?? 'v'}-${awayScore ?? 'v'}`}
      initial={{ opacity: 0.75, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      data-testid="broadcast-matchday-ribbon"
      className="w-full max-w-2xl mx-auto select-none"
    >
      {/* Top Dark Scorers & Match Status Drawer */}
      {(hasScorers || !compact) && (
        <div className="mx-6 sm:mx-10 rounded-t-lg bg-[#151e29]/95 border border-b-0 border-white/15 px-4 py-2 text-[11px] font-semibold tracking-wide text-white shadow-lg">
          <div className="grid grid-cols-11 items-start gap-2">
            <div className="col-span-4 space-y-0.5 text-left">
              {homeScorers.length > 0 ? (
                homeScorers.slice(0, 3).map((ev, i) => (
                  <div key={i} className="truncate uppercase">
                    {ev.playerName.split(' ').slice(-1)[0]}{' '}
                    <span className="text-sky-300 font-mono">
                      {ev.minute}
                      {ev.goalType === 'og' ? ' (OG)' : ev.goalType === 'pen' ? ' (P)' : ''}
                    </span>
                  </div>
                ))
              ) : (
                <div className="text-slate-400 font-mono text-[10px]">{homeTeam.code} · {homeTeam.formation}</div>
              )}
            </div>

            <div className="col-span-3 text-center self-center">
              <span className="inline-block px-2 py-0.5 rounded bg-white/10 font-mono text-[10px] font-bold tracking-widest text-white uppercase">
                {statusText}
              </span>
            </div>

            <div className="col-span-4 space-y-0.5 text-right">
              {awayScorers.length > 0 ? (
                awayScorers.slice(0, 3).map((ev, i) => (
                  <div key={i} className="truncate uppercase">
                    {ev.playerName.split(' ').slice(-1)[0]}{' '}
                    <span className="text-amber-300 font-mono">
                      {ev.minute}
                      {ev.goalType === 'og' ? ' (OG)' : ev.goalType === 'pen' ? ' (P)' : ''}
                    </span>
                  </div>
                ))
              ) : (
                <div className="text-slate-400 font-mono text-[10px]">{awayTeam.code} · {awayTeam.formation}</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Lower Silver Chevron Bar + Diamond Flags + Score Hexagon */}
      <div className="relative flex items-center justify-between px-2 py-1">
        <div className="relative z-10 -mr-2">
          <NationalFlag code={homeTeam.code} name={homeTeam.name} shape="diamond" size="md" />
        </div>

        <div
          className="flex-1 h-10 bg-gradient-to-b from-[#ffffff] via-[#eef2f6] to-[#d9e1eb] text-[#141c2c] shadow-[0_8px_22px_rgba(0,0,0,0.4)] flex items-center justify-between px-4 sm:px-8 border-y border-white/80"
          style={{
            clipPath: 'polygon(12px 0%, calc(100% - 12px) 0%, 100% 50%, calc(100% - 12px) 100%, 12px 100%, 0% 50%)',
          }}
        >
          <span className="font-display text-sm sm:text-base font-extrabold tracking-wider uppercase truncate">
            {homeTeam.name}
          </span>

          <div
            className="mx-2 px-4 sm:px-5 h-9 bg-gradient-to-b from-[#253042] to-[#121927] text-white font-mono tabular-nums text-base sm:text-lg font-extrabold flex items-center justify-center shadow-inner border-x border-white/20 shrink-0"
            style={{
              clipPath: 'polygon(10px 0%, calc(100% - 10px) 0%, 100% 50%, calc(100% - 10px) 100%, 10px 100%, 0% 50%)',
            }}
          >
            {homeScore !== null && awayScore !== null ? `${homeScore} - ${awayScore}` : 'VS'}
          </div>

          <span className="font-display text-sm sm:text-base font-extrabold tracking-wider uppercase truncate text-right">
            {awayTeam.name}
          </span>
        </div>

        <div className="relative z-10 -ml-2">
          <NationalFlag code={awayTeam.code} name={awayTeam.name} shape="diamond" size="md" />
        </div>
      </div>

      <div className="text-center text-[10px] font-display font-bold tracking-[0.28em] text-slate-600 dark:text-slate-300 uppercase mt-0.5">
        {caption}
      </div>
    </motion.div>
  );
};

interface BroadcastLiveClockBarProps {
  clockText: string;
  homeCode: string;
  awayCode: string;
  homeScore: number;
  awayScore: number;
  label?: string;
}

export const BroadcastLiveClockBar: React.FC<BroadcastLiveClockBarProps> = ({
  clockText,
  homeCode,
  awayCode,
  homeScore,
  awayScore,
  label = 'UEFA NATIONS LEAGUE',
}) => {
  return (
    <div data-testid="broadcast-live-clock-bar" className="inline-flex flex-col select-none">
      <span className="text-[10px] font-display font-bold tracking-[0.2em] text-slate-600 dark:text-white/90 uppercase pl-1 mb-0.5">
        {label}
      </span>
      <div className="inline-flex items-center shadow-lg">
        <div className="h-8 px-3 bg-gradient-to-b from-[#2c3849] to-[#1a222f] text-white font-mono tabular-nums text-sm font-extrabold flex items-center justify-center rounded-l-md border border-white/15">
          {clockText}
        </div>
        <div className="relative z-10 -ml-1.5 -mr-1.5">
          <NationalFlag code={homeCode} shape="diamond" size="sm" />
        </div>
        <div className="h-8 px-4 bg-gradient-to-b from-[#ffffff] to-[#dfe6ef] text-[#111827] font-display font-bold text-sm tracking-wide flex items-center gap-2 border-y border-slate-300 dark:border-white/70">
          <span>{homeCode}</span>
          <span className="font-mono tabular-nums font-extrabold text-base">
            {homeScore} - {awayScore}
          </span>
          <span>{awayCode}</span>
        </div>
        <div className="relative z-10 -ml-1.5">
          <NationalFlag code={awayCode} shape="diamond" size="sm" />
        </div>
      </div>
    </div>
  );
};

export interface PenaltyKickSlot {
  scored: boolean;
}

export interface GeneratedPenaltyShootout {
  teamAKicks: PenaltyKickSlot[];
  teamBKicks: PenaltyKickSlot[];
  teamAScore: number;
  teamBScore: number;
  winnerBannerText: string;
}

const WIN_SEQUENCES: Array<[boolean[], boolean[]]> = [
  [
    [true, true, false, true, true],
    [true, false, true, true, false],
  ], // 4-3
  [
    [true, false, true, true, true],
    [true, true, false, false],
  ], // 4-2
  [
    [true, true, true, true, true],
    [true, true, false, true, true],
  ], // 5-4
  [
    [true, true, true, false, true],
    [true, true, false, true, false],
  ], // 4-3 alt
];

export function buildPenaltyShootoutData(
  tieId: string,
  teamAId: string,
  teamBId: string,
  winnerId: string | null | undefined,
  winnerName: string
): GeneratedPenaltyShootout {
  let hash = 0;
  const key = `${tieId}-${teamAId}-${teamBId}-${winnerId ?? ''}`;
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) % 997;
  }
  const [winFlags, loseFlags] = WIN_SEQUENCES[hash % WIN_SEQUENCES.length];
  const aWon = winnerId === teamAId || (!winnerId && hash % 2 === 0);
  const teamAKicks = (aWon ? winFlags : loseFlags).map((scored) => ({ scored }));
  const teamBKicks = (aWon ? loseFlags : winFlags).map((scored) => ({ scored }));
  const teamAScore = teamAKicks.filter((k) => k.scored).length;
  const teamBScore = teamBKicks.filter((k) => k.scored).length;
  const wScore = Math.max(teamAScore, teamBScore);
  const lScore = Math.min(teamAScore, teamBScore);

  return {
    teamAKicks,
    teamBKicks,
    teamAScore,
    teamBScore,
    winnerBannerText: `${winnerName} win ${wScore}–${lScore} on penalties`,
  };
}

export interface ShootoutGridLayout {
  totalRounds: number;
  columnsPerRow: number;
  rowCount: number;
  slotSizePx: number;
  gapPx: number;
  cardMaxWidthPx: number;
}

/**
 * Dynamically computes grid width, column count, and icon dimensions for
 * PenaltyShootoutCard so penalty kick accumulation stays centered and balanced
 * without lopsided horizontal overflow regardless of attempt count.
 */
export function computeShootoutGridLayout(totalRounds: number): ShootoutGridLayout {
  const rounds = Math.max(5, totalRounds);
  const rowCount = rounds <= 10 ? 1 : Math.ceil(rounds / 10);
  const columnsPerRow = Math.ceil(rounds / rowCount);
  const slotSizePx = rounds <= 5 ? 28 : rounds <= 7 ? 26 : 22;
  const gapPx = rounds <= 6 ? 5 : 4;
  const slotsTrackWidth = columnsPerRow * slotSizePx + Math.max(0, columnsPerRow - 1) * gapPx;
  const cardMaxWidthPx = Math.min(720, Math.max(440, 58 + slotsTrackWidth + 24 + 34 + 44));

  return {
    totalRounds: rounds,
    columnsPerRow,
    rowCount,
    slotSizePx,
    gapPx,
    cardMaxWidthPx,
  };
}

interface PenaltyShootoutCardProps {
  title?: string;
  teamACode: string;
  teamBCode: string;
  teamAKicks: PenaltyKickSlot[];
  teamBKicks: PenaltyKickSlot[];
  teamAScore?: number;
  teamBScore?: number;
  maxSlots?: number;
  winnerBannerText?: string;
}

export const PenaltyShootoutCard: React.FC<PenaltyShootoutCardProps> = ({
  title = 'UEFA NATIONS LEAGUE FINALS',
  teamACode,
  teamBCode,
  teamAKicks,
  teamBKicks,
  teamAScore,
  teamBScore,
  maxSlots = 5,
  winnerBannerText,
}) => {
  const totalRounds = Math.max(maxSlots, teamAKicks.length, teamBKicks.length);
  const layout = computeShootoutGridLayout(totalRounds);
  const scoreA = teamAScore ?? teamAKicks.filter((k) => k.scored).length;
  const scoreB = teamBScore ?? teamBKicks.filter((k) => k.scored).length;

  const renderRow = (code: string, kicks: PenaltyKickSlot[], total: number) => (
    <div className="grid grid-cols-[58px_minmax(0,1fr)_34px_44px] items-center bg-[#1c2330] text-white border-t border-white/10">
      <div className="h-full px-2 py-2 font-display font-bold text-base tracking-wider text-center bg-[#151c27] flex items-center justify-center">
        {code}
      </div>
      <div
        data-testid={`shootout-icons-grid-${code}`}
        className="px-2.5 py-2 grid justify-center justify-items-center items-center mx-auto w-full"
        style={{
          gridTemplateColumns: `repeat(${layout.columnsPerRow}, minmax(0, ${layout.slotSizePx}px))`,
          gap: `${layout.gapPx}px`,
        }}
      >
        {Array.from({ length: totalRounds }).map((_, idx) => {
          const kick = kicks[idx];
          const boxStyle = {
            width: `${layout.slotSizePx}px`,
            height: `${layout.slotSizePx}px`,
          };
          if (!kick) {
            return (
              <span
                key={idx}
                style={boxStyle}
                className="rounded-[3px] bg-[#2a3342]/70 border border-white/10 inline-flex items-center justify-center text-white/30 text-[11px] font-mono shrink-0"
                aria-label="Pending kick"
              >
                ·
              </span>
            );
          }
          return kick.scored ? (
            <motion.span
              key={`k-${idx}-goal`}
              style={boxStyle}
              initial={{ scale: 0.35, opacity: 0, rotate: -18 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 440, damping: 22 }}
              className="rounded-[3px] bg-gradient-to-b from-[#17a34a] to-[#0e7c35] border border-emerald-300/45 inline-flex items-center justify-center shadow-[0_0_10px_rgba(34,177,76,0.35)] shrink-0"
              title={`Round ${idx + 1}: Penalty Scored`}
              aria-label="Penalty Scored"
            >
              <span
                className="rounded-full border-2 border-white/95"
                style={{
                  width: `${Math.round(layout.slotSizePx * 0.56)}px`,
                  height: `${Math.round(layout.slotSizePx * 0.56)}px`,
                }}
              />
            </motion.span>
          ) : (
            <motion.span
              key={`k-${idx}-miss`}
              style={boxStyle}
              initial={{ scale: 0.35, opacity: 0, rotate: 18 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 440, damping: 22 }}
              className="rounded-[3px] bg-gradient-to-b from-[#b91c1c] to-[#881313] border border-rose-300/45 inline-flex items-center justify-center shadow-[0_0_10px_rgba(240,68,68,0.3)] text-white font-bold text-xs shrink-0"
              title={`Round ${idx + 1}: Penalty Missed`}
              aria-label="Penalty Missed"
            >
              ×
            </motion.span>
          );
        })}
      </div>
      <div
        title="Attempts taken"
        className="h-full bg-[#242c3c] font-mono tabular-nums text-xs text-slate-300 flex items-center justify-center border-l border-white/10"
      >
        {kicks.length}
      </div>
      <div className="h-full bg-gradient-to-b from-[#ffffff] to-[#e2e8f0] text-[#0f172a] font-mono tabular-nums text-base font-extrabold flex items-center justify-center overflow-hidden">
        <motion.span
          key={`${code}-${total}`}
          initial={{ y: -8, scale: 1.25, opacity: 0.5 }}
          animate={{ y: 0, scale: 1, opacity: 1 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        >
          {total}
        </motion.span>
      </div>
    </div>
  );

  return (
    <div
      className="w-full mx-auto flex flex-col items-center select-none transition-all duration-300"
      style={{ maxWidth: `${layout.cardMaxWidthPx}px` }}
    >
      <div
        data-testid="penalty-shootout-card"
        className="w-full rounded-lg overflow-hidden shadow-xl border border-slate-300/70 dark:border-white/15"
      >
        <div className="bg-[#0e1525] px-3 py-1 flex items-center justify-between gap-2 text-[10px] font-display font-bold tracking-[0.18em] text-slate-200 uppercase">
          <span className="truncate">{title}</span>
          {totalRounds > 5 && (
            <span className="font-mono text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/30 shrink-0">
              SUDDEN DEATH · {totalRounds} RDS
            </span>
          )}
        </div>
        <div className="bg-gradient-to-b from-[#ffffff] via-[#eef2f7] to-[#d9e2ec] text-[#111827] text-center py-1 font-display font-extrabold text-sm tracking-[0.2em] uppercase">
          PENALTIES
        </div>
        {renderRow(teamACode, teamAKicks, scoreA)}
        {renderRow(teamBCode, teamBKicks, scoreB)}
      </div>

      <AnimatePresence>
        {winnerBannerText && (
          <motion.div
            key={winnerBannerText}
            data-testid="penalty-winner-banner"
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full mt-1.5 overflow-hidden rounded-sm border-x border-b border-white/15 bg-gradient-to-b from-[#252d30]/95 via-[#1c2326]/95 to-[#141a1d]/95 shadow-[0_10px_24px_rgba(0,0,0,0.45)]"
          >
            {/* Crisp top white broadcast bevel edges framing the upper card notch */}
            <div className="relative flex items-center justify-between h-[3px] w-full overflow-hidden">
              <div
                className="h-full flex-1 bg-gradient-to-r from-white/85 via-white to-white"
                style={{ clipPath: 'polygon(0 0, 100% 0, calc(100% - 4px) 100%, 0 100%)' }}
              />
              <div className="w-10 sm:w-14 h-full bg-[#3a4448]/70 shrink-0" />
              <div
                className="h-full flex-1 bg-gradient-to-l from-white/85 via-white to-white"
                style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 4px 100%)' }}
              />
              <motion.div
                initial={{ x: '-100%' }}
                animate={{ x: '220%' }}
                transition={{ duration: 1.1, ease: 'easeOut', delay: 0.12 }}
                className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-sky-300/80 to-transparent"
              />
            </div>
            <motion.div
              initial={{ opacity: 0, letterSpacing: '0.14em' }}
              animate={{ opacity: 1, letterSpacing: '0.07em' }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="px-4 sm:px-6 py-2.5 text-center font-display text-sm sm:text-base font-medium text-white uppercase tabular-nums"
            >
              {winnerBannerText}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
