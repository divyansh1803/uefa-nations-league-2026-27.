import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, Loader2, Sparkles, Trophy } from 'lucide-react';
import { MosaicRibbonBar } from './NationsBrand';

export interface SimulationProgressState {
  isRunning: boolean;
  actionType: 'group_stage' | 'knockouts' | null;
  title: string;
  stageLabel: string;
  progress: number;
  completed: boolean;
}

interface SimulationProgressBannerProps {
  state: SimulationProgressState;
}

const GROUP_STEPS = ['Elo & Modifiers', 'Group Fixtures', 'Article 19 Tables', 'Cycle Archive'];
const KNOCKOUT_STEPS = ['QF & Play-off Seeds', 'Two-Leg Ties', 'Finals & Shootouts', 'Cycle Archive'];

export const SimulationProgressBanner: React.FC<SimulationProgressBannerProps> = ({ state }) => {
  const visible = state.isRunning || state.completed;
  const steps = state.actionType === 'group_stage' ? GROUP_STEPS : KNOCKOUT_STEPS;
  const clamped = Math.max(0, Math.min(100, Math.round(state.progress)));
  const activeStepIdx = clamped >= 95 ? 3 : clamped >= 65 ? 2 : clamped >= 30 ? 1 : 0;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="sim-progress-banner"
          data-testid="simulation-progress-banner"
          initial={{ opacity: 0, y: 18, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 14, scale: 0.97 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="fixed bottom-4 right-4 left-4 sm:left-auto sm:w-[430px] z-50 rounded-2xl overflow-hidden border border-sky-400/40 bg-white/95 dark:bg-[#09122b]/95 backdrop-blur-xl shadow-[0_24px_54px_-16px_rgba(29,99,235,0.55)] text-slate-900 dark:text-white"
        >
          <MosaicRibbonBar heightClass="h-1" />
          <div className="p-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                    state.completed
                      ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-600 dark:text-[#2FC85D]'
                      : 'bg-blue-500/15 border-sky-400/35 text-blue-600 dark:text-sky-300'
                  }`}
                >
                  {state.completed ? (
                    <CheckCircle2 className="w-5 h-5" />
                  ) : state.actionType === 'knockouts' ? (
                    <Trophy className="w-4.5 h-4.5 animate-pulse" />
                  ) : (
                    <Sparkles className="w-4.5 h-4.5 animate-pulse" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.16em] text-blue-600 dark:text-sky-300 font-bold">
                    {!state.completed && <Loader2 className="w-3 h-3 animate-spin" />}
                    <span>{state.completed ? 'Simulation Complete' : 'UEFA Engine Running'}</span>
                  </div>
                  <div className="font-display text-base font-bold leading-tight truncate">
                    {state.title}
                  </div>
                </div>
              </div>

              <span className="font-mono text-sm font-extrabold tabular-nums px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-white/10 text-blue-700 dark:text-[#F5B800] shrink-0">
                {clamped}%
              </span>
            </div>

            {/* Animated Progress Bar Track */}
            <div
              role="progressbar"
              aria-label={state.title}
              aria-valuenow={clamped}
              aria-valuemin={0}
              aria-valuemax={100}
              data-testid="simulation-progress-bar"
              className="relative h-2.5 w-full rounded-full overflow-hidden bg-slate-200 dark:bg-slate-800/90 border border-slate-300/70 dark:border-white/10"
            >
              <motion.div
                className={`relative h-full rounded-full overflow-hidden ${
                  state.completed
                    ? 'bg-gradient-to-r from-[#22B14C] via-[#2FC85D] to-[#38BDF8]'
                    : 'bg-gradient-to-r from-[#1D63EB] via-[#2B8CE5] to-[#2FC85D]'
                }`}
                initial={{ width: '0%' }}
                animate={{ width: `${clamped}%` }}
                transition={{ duration: 0.14, ease: 'easeOut' }}
              >
                {!state.completed && (
                  <motion.div
                    aria-hidden="true"
                    className="absolute inset-0 w-1/2 bg-gradient-to-r from-transparent via-white/45 to-transparent"
                    animate={{ x: ['-120%', '240%'] }}
                    transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }}
                  />
                )}
              </motion.div>
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-medium text-slate-600 dark:text-slate-300 truncate">
                {state.stageLabel}
              </div>

              <div className="grid grid-cols-4 gap-1">
                {steps.map((step, idx) => {
                  const done = state.completed || idx < activeStepIdx;
                  const active = !state.completed && idx === activeStepIdx;
                  return (
                    <div
                      key={step}
                      className={`px-1.5 py-1 rounded-md text-[9px] font-mono font-semibold text-center truncate border transition-colors ${
                        done
                          ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-700 dark:text-emerald-300'
                          : active
                          ? 'bg-blue-500/15 border-sky-400/45 text-blue-700 dark:text-sky-200'
                          : 'bg-slate-100 dark:bg-white/[0.04] border-slate-200 dark:border-white/8 text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {step}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

interface SimulationActionButtonProps {
  onClick: () => void;
  isRunning?: boolean;
  progress?: number;
  idleLabel: string;
  runningLabel?: string;
  icon?: React.ReactNode;
  className?: string;
  testId?: string;
  disabled?: boolean;
}

export const SimulationActionButton: React.FC<SimulationActionButtonProps> = ({
  onClick,
  isRunning = false,
  progress = 0,
  idleLabel,
  runningLabel = 'Simulating',
  icon,
  className = '',
  testId,
  disabled = false,
}) => {
  const pct = Math.max(0, Math.min(100, Math.round(progress)));
  return (
    <button
      type="button"
      data-testid={testId}
      onClick={onClick}
      disabled={disabled || isRunning}
      aria-busy={isRunning}
      className={`relative overflow-hidden disabled:opacity-90 ${
        isRunning ? 'cursor-wait' : 'cursor-pointer'
      } ${className}`}
    >
      {isRunning && (
        <>
          <motion.span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 bg-white/20"
            initial={{ width: '0%' }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.14, ease: 'easeOut' }}
          />
          <motion.span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-0 h-[3px] bg-gradient-to-r from-[#F5B800] via-[#2FC85D] to-white"
            initial={{ width: '0%' }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.14, ease: 'easeOut' }}
          />
        </>
      )}
      <span className="relative z-10 inline-flex items-center gap-1.5">
        {isRunning ? <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" /> : icon}
        <span>{isRunning ? `${runningLabel} · ${pct}%` : idleLabel}</span>
      </span>
    </button>
  );
};

