import React, { useMemo, useState } from 'react';
import { Flame, Swords, Trophy } from 'lucide-react';
import { FixtureMatch, NationalTeam } from '../../types/competition';
import { getDerbyMatchMetadata } from '../../engine/statsEngine';

interface DerbyHistoryTagProps {
  homeTeam: NationalTeam;
  awayTeam: NationalTeam;
  fixtures: FixtureMatch[];
  align?: 'left' | 'right';
}

export const DerbyHistoryTag: React.FC<DerbyHistoryTagProps> = ({
  homeTeam,
  awayTeam,
  fixtures,
  align = 'left',
}) => {
  const [open, setOpen] = useState(false);

  const meta = useMemo(
    () => getDerbyMatchMetadata(homeTeam.id, awayTeam.id, fixtures),
    [homeTeam.id, awayTeam.id, fixtures]
  );

  if (!meta.isDerby) return null;

  const tooltipId = `derby-tooltip-${homeTeam.id}-${awayTeam.id}`;

  return (
    <div
      className="relative inline-flex items-center"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        data-testid={`derby-tag-${homeTeam.id}-${awayTeam.id}`}
        aria-describedby={open ? tooltipId : undefined}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300 transition-colors cursor-help whitespace-nowrap"
      >
        <Flame className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" />
        <span>Derby</span>
      </button>

      {open && (
        <div
          id={tooltipId}
          role="tooltip"
          data-testid="derby-history-tooltip"
          className={`absolute bottom-full mb-2 z-50 w-72 sm:w-80 rounded-xl border border-amber-500/40 bg-white/98 dark:bg-[#091229]/98 backdrop-blur-xl p-3.5 shadow-2xl text-left text-xs space-y-2.5 pointer-events-none ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          <div className="flex items-start justify-between gap-2 border-b border-slate-200 dark:border-white/10 pb-2">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                <Swords className="w-3 h-3 shrink-0" />
                <span>Derby History</span>
              </div>
              <div className="font-bold text-slate-900 dark:text-white text-xs mt-0.5 leading-snug">
                {meta.derbyTitle}
              </div>
            </div>
            <span className="font-mono text-[10px] font-semibold text-slate-500 dark:text-slate-400 shrink-0">
              {meta.derbyTier}
            </span>
          </div>

          <div className="rounded-lg bg-slate-50 dark:bg-[#0f1a3a] border border-slate-200 dark:border-white/10 p-2.5 space-y-1.5">
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
              2026–27 Tournament Run H2H
            </div>
            {meta.tournamentMeetings > 0 ? (
              <div className="flex items-center justify-between gap-2 font-mono tabular-nums text-xs font-bold text-slate-900 dark:text-white">
                <span>
                  {homeTeam.code} {meta.teamAWins}W · {meta.draws}D · {meta.teamBWins}W{' '}
                  {awayTeam.code}
                </span>
                <span className="text-[11px] font-semibold text-blue-700 dark:text-sky-300">
                  Goals {meta.teamAGoals}–{meta.teamBGoals}
                </span>
              </div>
            ) : (
              <div className="text-[11px] text-slate-600 dark:text-slate-300">
                First meeting between {homeTeam.code} and {awayTeam.code} in this 2026–27 cycle.
              </div>
            )}
          </div>

          <div className="rounded-lg bg-amber-50/75 dark:bg-amber-500/10 border border-amber-300/60 dark:border-amber-400/25 p-2.5 space-y-1">
            <div className="inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-wider text-amber-800 dark:text-amber-300 font-semibold">
              <Trophy className="w-3 h-3 shrink-0" />
              <span>Biggest Margin in 2026–27 Run</span>
            </div>
            {meta.biggestMargin ? (
              <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-900 dark:text-white tabular-nums">
                <span className="font-mono">{meta.biggestMargin.scoreline}</span>
                <span className="font-mono text-amber-800 dark:text-amber-200">
                  +{meta.biggestMargin.margin} {meta.biggestMargin.margin === 1 ? 'goal' : 'goals'} ·{' '}
                  {meta.biggestMargin.matchLabel}
                </span>
              </div>
            ) : (
              <div className="text-[11px] text-slate-600 dark:text-slate-300">
                {meta.tournamentMeetings > 0
                  ? 'All 2026–27 tournament meetings finished level.'
                  : 'No decisive margin recorded yet in 2026–27.'}
              </div>
            )}
          </div>

          {meta.allTimeNote && (
            <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 pt-0.5">
              {meta.allTimeNote}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
