import React from 'react';
import { Clock, Flag, Maximize2, Minimize2, RotateCcw, Target } from 'lucide-react';
import { DataOrigin, GoalEvent, NationalTeam } from '../../types/competition';

interface MatchTimelineProps {
  events: GoalEvent[];
  homeTeam: NationalTeam;
  awayTeam: NationalTeam;
  homeScore: number;
  awayScore: number;
  dataOrigin?: DataOrigin;
  variant?: 'compact' | 'detailed';
  isExpanded?: boolean;
  onToggleExpand?: () => void;
}

const GoalBallIcon: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="9.5" />
    <polygon
      points="12,7.4 16.3,10.5 14.7,15.4 9.3,15.4 7.7,10.5"
      fill="currentColor"
      fillOpacity="0.22"
    />
    <path d="M12 7.4V2.8M16.3 10.5l4.4-1.4M14.7 15.4l2.7 3.8M9.3 15.4l-2.7 3.8M7.7 10.5L3.3 9.1" />
  </svg>
);

function renderGoalTypeIcon(goalType?: GoalEvent['goalType']) {
  if (goalType === 'pen') {
    return <Target className="w-3.5 h-3.5" aria-hidden="true" />;
  }
  if (goalType === 'og') {
    return <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />;
  }
  return <GoalBallIcon className="w-3.5 h-3.5" />;
}

export const MatchTimeline: React.FC<MatchTimelineProps> = ({
  events,
  homeTeam,
  awayTeam,
  homeScore,
  awayScore,
  dataOrigin,
  variant = 'detailed',
  isExpanded = false,
  onToggleExpand,
}) => {
  const sorted = [...events].sort((a, b) => a.minuteSort - b.minuteSort);
  const hasPendingTbc = sorted.some((e) => e.minute === 'TBC' || !e.isVerifiedScorer);
  const allVerified = sorted.length > 0 && sorted.every((e) => e.isVerifiedScorer && e.minute !== 'TBC');
  const hasAnyVerified = sorted.some((e) => e.isVerifiedScorer);

  // Compute chronological running score at each goal event
  let runningHome = 0;
  let runningAway = 0;
  const steps = sorted.map((ev) => {
    if (ev.teamSide === 'home') runningHome += 1;
    else runningAway += 1;
    return {
      ...ev,
      scoreAfter: `${runningHome}–${runningAway}`,
    };
  });

  if (variant === 'compact') {
    return (
      <div
        data-testid="match-timeline-compact"
        className="mt-3 pt-2.5 border-t border-slate-200/80 dark:border-white/10 space-y-2"
      >
        <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3 h-3 text-blue-600 dark:text-sky-400" />
            <span>Match Timeline</span>
          </span>
          <span className="font-mono tabular-nums">
            {sorted.length} {sorted.length === 1 ? 'goal' : 'goals'}
          </span>
        </div>

        {steps.length === 0 ? (
          <div className="relative pl-5 py-0.5 text-[11px] font-mono text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <span
              className="absolute left-1.5 top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-slate-300 dark:bg-slate-600 border border-white dark:border-[#121a36]"
              aria-hidden="true"
            />
            <span>0–0 · Goalless draw (FT)</span>
          </div>
        ) : (
          <ol className="relative pl-5 space-y-1.5 before:content-[''] before:absolute before:left-[9px] before:top-2 before:bottom-2 before:w-px before:bg-slate-200 dark:before:bg-white/15">
            {steps.map((ev, idx) => {
              const isHome = ev.teamSide === 'home';
              const team = isHome ? homeTeam : awayTeam;
              const isOwnGoal = ev.goalType === 'og';
              const isPenalty = ev.goalType === 'pen';
              const nodeClass = isOwnGoal
                ? 'bg-rose-100 text-rose-700 border-rose-300 dark:bg-rose-500/20 dark:text-rose-300 dark:border-rose-400/50'
                : isHome
                ? 'bg-emerald-100 text-emerald-700 border-emerald-300 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-400/50'
                : 'bg-amber-100 text-amber-700 border-amber-300 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-400/50';

              return (
                <li
                  key={`${ev.playerName}-${ev.minute}-${idx}`}
                  className="relative flex items-center justify-between gap-2 text-[11px]"
                >
                  <span
                    className={`absolute -left-5 top-0.5 w-[19px] h-[19px] rounded-full border flex items-center justify-center shadow-xs ${nodeClass}`}
                    title={
                      isPenalty ? 'Penalty Goal' : isOwnGoal ? 'Own Goal' : 'Goal'
                    }
                  >
                    <span className="scale-75">{renderGoalTypeIcon(ev.goalType)}</span>
                  </span>

                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white shrink-0">
                      {ev.minute}
                    </span>
                    <span className="font-mono text-[9px] px-1 py-[1px] rounded bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 shrink-0">
                      {team.code}
                    </span>
                    <span className="font-medium text-slate-800 dark:text-slate-100 truncate">
                      {ev.playerName}
                      {isPenalty ? ' (P)' : isOwnGoal ? ' (OG)' : ''}
                    </span>
                  </div>

                  <span className="font-mono tabular-nums text-[10px] text-slate-500 dark:text-slate-400 shrink-0">
                    {ev.scoreAfter}
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    );
  }

  return (
    <div
      data-testid="match-timeline-detailed"
      className="rounded-xl bg-slate-50 dark:bg-[#0b132b]/90 border border-slate-200 dark:border-white/10 p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
          <Clock className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
          <span>Match Timeline</span>
        </span>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-slate-200/80 dark:bg-white/10 text-slate-700 dark:text-slate-300">
            {allVerified
              ? 'Official Match Events'
              : hasAnyVerified && hasPendingTbc && dataOrigin === 'official'
              ? 'Official Events · Detail TBC'
              : hasAnyVerified
              ? 'Verified Scorer · Model Timeline Est.'
              : dataOrigin === 'user_prediction'
              ? 'User Prediction Timeline'
              : 'Model Timeline Est.'}
          </span>
          {onToggleExpand && (
            <button
              type="button"
              data-testid="match-timeline-full-view-btn"
              onClick={onToggleExpand}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-600/10 hover:bg-blue-600/20 dark:bg-sky-400/15 dark:hover:bg-sky-400/25 text-blue-700 dark:text-sky-300 font-mono text-[10px] font-semibold cursor-pointer transition-colors"
            >
              {isExpanded ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
              <span>{isExpanded ? 'Split View' : 'Full View'}</span>
            </button>
          )}
        </div>
      </div>

      {steps.length === 0 ? (
        <div className="text-center text-xs text-slate-600 dark:text-slate-400 py-2 font-mono">
          {homeScore} – {awayScore} Goalless draw · Clean sheets recorded
        </div>
      ) : (
        <ol
          className={
            isExpanded
              ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3'
              : "relative pl-7 space-y-3 before:content-[''] before:absolute before:left-[12px] before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200 dark:before:bg-white/12"
          }
        >
          {steps.map((ev, idx) => {
            const isHome = ev.teamSide === 'home';
            const team = isHome ? homeTeam : awayTeam;
            const isOwnGoal = ev.goalType === 'og';
            const isPenalty = ev.goalType === 'pen';
            const nodeStyle = isOwnGoal
              ? 'bg-rose-100 text-rose-700 border-rose-300 dark:bg-rose-500/20 dark:text-rose-300 dark:border-rose-400/50'
              : isHome
              ? 'bg-emerald-100 text-emerald-700 border-emerald-300 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-400/50'
              : 'bg-amber-100 text-amber-700 border-amber-300 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-400/50';

            return (
              <li
                key={`${ev.playerName}-${ev.minute}-${idx}`}
                className={
                  isExpanded
                    ? 'relative flex items-start justify-between gap-3 rounded-xl bg-white dark:bg-[#131d3f]/90 border border-slate-200 dark:border-white/10 p-3'
                    : 'relative flex items-start justify-between gap-3'
                }
              >
                <span
                  className={
                    isExpanded
                      ? `w-6 h-6 rounded-full border flex items-center justify-center shadow-sm shrink-0 ${nodeStyle}`
                      : `absolute -left-7 top-0.5 w-6 h-6 rounded-full border flex items-center justify-center shadow-sm ${nodeStyle}`
                  }
                  title={isPenalty ? 'Penalty Goal' : isOwnGoal ? 'Own Goal' : 'Goal'}
                >
                  {renderGoalTypeIcon(ev.goalType)}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="font-mono tabular-nums font-bold px-1.5 py-0.5 rounded bg-blue-50 dark:bg-sky-500/15 text-blue-700 dark:text-sky-300">
                      {ev.minute}
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {ev.playerName}
                    </span>
                    {isPenalty && (
                      <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded bg-purple-100 dark:bg-purple-500/20 text-purple-700 dark:text-purple-300">
                        PEN
                      </span>
                    )}
                    {isOwnGoal && (
                      <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300">
                        OG
                      </span>
                    )}
                    <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      · {team.name}
                    </span>
                  </div>

                  {ev.note && (
                    <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">
                      {ev.note}
                    </div>
                  )}
                </div>

                <span className="font-mono tabular-nums text-xs font-bold px-2 py-0.5 rounded bg-white dark:bg-[#131d3f] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white shrink-0">
                  {ev.scoreAfter}
                </span>
              </li>
            );
          })}

          <li
            className={
              isExpanded
                ? 'relative flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 rounded-xl bg-white/70 dark:bg-[#131d3f]/60 border border-slate-200 dark:border-white/10 p-3'
                : 'relative flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-0.5'
            }
          >
            <span
              className={
                isExpanded
                  ? 'w-6 h-6 rounded-full border border-slate-300 dark:border-white/15 bg-white dark:bg-[#131d3f] flex items-center justify-center shrink-0'
                  : 'absolute -left-7 top-0.5 w-6 h-6 rounded-full border border-slate-300 dark:border-white/15 bg-white dark:bg-[#131d3f] flex items-center justify-center'
              }
            >
              <Flag className="w-3 h-3 text-slate-500 dark:text-slate-400" />
            </span>
            <span className="font-medium">Full-time whistle</span>
            <span className="font-mono tabular-nums font-bold text-slate-800 dark:text-slate-200">
              {homeScore}–{awayScore}
            </span>
          </li>
        </ol>
      )}
    </div>
  );
};
