import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, Play, ShieldAlert, Target, XCircle } from 'lucide-react';
import {
  FixtureMatch,
  KnockoutTie,
  NationalTeam,
  PlayoffTie,
  SimulatedCycleTrophy,
} from '../../types/competition';
import { getNationalTeamColors } from '../../data/nationalTeamColors';
import { computeNationShootoutHistory } from '../../engine/statsEngine';
import { NationalFlag } from '../shared/NationalFlag';

interface ShootoutHistoryViewProps {
  team: NationalTeam;
  quarterFinals?: KnockoutTie[];
  semiFinals?: KnockoutTie[];
  thirdPlaceTie?: KnockoutTie | null;
  finalTie?: KnockoutTie | null;
  playoffs?: PlayoffTie[];
  simulatedCycleTrophies?: SimulatedCycleTrophy[];
  fixtures?: FixtureMatch[];
  onSelectNation?: (teamId: string) => void;
  onSimulateCycle?: () => void;
}

export const ShootoutHistoryView: React.FC<ShootoutHistoryViewProps> = ({
  team,
  quarterFinals = [],
  semiFinals = [],
  thirdPlaceTie = null,
  finalTie = null,
  playoffs = [],
  simulatedCycleTrophies = [],
  fixtures = [],
  onSelectNation,
  onSimulateCycle,
}) => {
  const [includeGroupDraws, setIncludeGroupDraws] = useState(true);
  const colors = getNationalTeamColors(team.id);

  const summary = useMemo(
    () =>
      computeNationShootoutHistory({
        teamId: team.id,
        quarterFinals,
        semiFinals,
        thirdPlaceTie,
        finalTie,
        playoffs,
        simulatedCycleTrophies,
        fixtures,
        includeGroupDraws,
      }),
    [
      team.id,
      quarterFinals,
      semiFinals,
      thirdPlaceTie,
      finalTie,
      playoffs,
      simulatedCycleTrophies,
      fixtures,
      includeGroupDraws,
    ]
  );

  return (
    <section
      data-testid="shootout-history-view"
      aria-label="Penalty Shootout History"
      className="unl-glass rounded-2xl border p-5 sm:p-6 space-y-5"
      style={{ borderColor: colors.border }}
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            <NationalFlag code={team.code} shape="diamond" size="xs" />
            <span className="font-semibold text-blue-700 dark:text-sky-300 inline-flex items-center gap-1">
              <Target className="w-3.5 h-3.5 text-amber-500 dark:text-[#F5B800]" />
              <span>2026–27 Tournament Shootout Log</span>
            </span>
          </div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            {team.name} — Penalty Shootout History
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Tracks simulated knockout/play-off shootouts and drawn group match tie-breakers in the 2026–27 tournament run.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl p-0.5 bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-xs">
            <button
              type="button"
              data-testid="shootout-filter-all"
              onClick={() => setIncludeGroupDraws(true)}
              className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer transition-colors ${
                includeGroupDraws
                  ? 'unl-active-tab text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              All Shootouts (Incl. Draw Tie-Breakers)
            </button>
            <button
              type="button"
              data-testid="shootout-filter-ko"
              onClick={() => setIncludeGroupDraws(false)}
              className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer transition-colors ${
                !includeGroupDraws
                  ? 'unl-active-tab text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Knockout &amp; Finals Only
            </button>
          </div>

          {onSimulateCycle && (
            <button
              type="button"
              onClick={onSimulateCycle}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#2B8CE5] hover:bg-[#3B9DF5] text-white text-xs font-semibold cursor-pointer shadow-sm"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Simulate Knockouts</span>
            </button>
          )}
        </div>
      </div>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3.5">
          <div className="text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Shootout Wins</span>
          </div>
          <div
            data-testid="shootout-wins-count"
            className="font-mono tabular-nums text-2xl font-bold text-emerald-700 dark:text-emerald-300 mt-1"
          >
            {summary.shootoutWins}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Total shootouts: {summary.rows.length}
          </div>
        </div>

        <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3.5">
          <div className="text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
            <XCircle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
            <span>Shootout Losses</span>
          </div>
          <div
            data-testid="shootout-losses-count"
            className="font-mono tabular-nums text-2xl font-bold text-rose-700 dark:text-rose-300 mt-1"
          >
            {summary.shootoutLosses}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Win rate{' '}
            {summary.rows.length > 0
              ? Math.round((summary.shootoutWins / summary.rows.length) * 100)
              : 0}
            %
          </div>
        </div>

        <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3.5">
          <div className="text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
            <Target className="w-3.5 h-3.5 text-blue-600 dark:text-sky-300" />
            <span>Total Kicks Taken</span>
          </div>
          <div
            data-testid="shootout-total-kicks"
            className="font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-white mt-1"
          >
            {summary.totalKicksTaken}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            {summary.totalKicksScored} converted
          </div>
        </div>

        <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3.5">
          <div className="text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5 text-amber-500 dark:text-[#F5B800]" />
            <span>Conversion %</span>
          </div>
          <div
            data-testid="shootout-conversion-pct"
            className="font-mono tabular-nums text-2xl font-bold text-blue-700 dark:text-sky-300 mt-1"
          >
            {summary.overallConversionPct}%
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Spot-kick efficiency
          </div>
        </div>
      </div>

      {/* Detailed Shootout Table or Empty State */}
      {summary.rows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-white/15 bg-slate-50/70 dark:bg-[#0a1024]/60 p-8 text-center space-y-3">
          <ShieldAlert className="w-8 h-8 text-slate-400 mx-auto" />
          <div className="text-sm font-bold text-slate-900 dark:text-white">
            No Penalty Shootouts Recorded in Current Filter for {team.name}
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            {includeGroupDraws
              ? `${team.name} did not contest any drawn group fixtures or simulated knockout penalty ties yet.`
              : `No knockout or simulated final ties went to penalties for ${team.name} yet. Run a knockout simulation or include drawn group tie-breakers.`}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            {!includeGroupDraws && (
              <button
                type="button"
                onClick={() => setIncludeGroupDraws(true)}
                className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#101835] text-xs font-semibold text-slate-800 dark:text-white cursor-pointer"
              >
                Include Draw Tie-Breakers
              </button>
            )}
            {onSimulateCycle && (
              <button
                type="button"
                onClick={onSimulateCycle}
                className="unl-active-tab px-4 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer"
              >
                Simulate Tournament Knockouts
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0a1024]/80">
          <table className="w-full text-xs text-left" data-testid="shootout-history-table">
            <thead>
              <tr className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0d1633]">
                <th className="py-2.5 px-3 font-semibold">Match / Stage</th>
                <th className="py-2.5 px-3 font-semibold">Date</th>
                <th className="py-2.5 px-3 font-semibold">Opponent</th>
                <th className="py-2.5 px-3 font-semibold text-right">FT / Agg</th>
                <th className="py-2.5 px-3 font-semibold text-right">Pens</th>
                <th className="py-2.5 px-3 font-semibold text-right">Total Kicks</th>
                <th className="py-2.5 px-3 font-semibold text-right">{team.code} Kicks</th>
                <th className="py-2.5 px-3 font-semibold text-right">Conv %</th>
                <th className="py-2.5 px-3 font-semibold text-right">Result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-white/[0.06] tabular-nums">
              {summary.rows.map((row) => (
                <tr
                  key={row.id}
                  className="hover:bg-slate-50 dark:hover:bg-white/[0.03] transition-colors"
                >
                  <td className="py-2.5 px-3">
                    <div className="font-semibold text-slate-900 dark:text-white">
                      {row.stageLabel}
                    </div>
                    <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                      {row.sourceType}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 font-mono text-slate-600 dark:text-slate-300 whitespace-nowrap">
                    {row.dateLabel}
                  </td>
                  <td className="py-2.5 px-3">
                    <button
                      type="button"
                      onClick={() => onSelectNation?.(row.opponentId)}
                      className="inline-flex items-center gap-2 font-semibold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-sky-300 cursor-pointer"
                    >
                      <NationalFlag code={row.opponentCode} shape="diamond" size="xs" />
                      <span>{row.opponentName}</span>
                    </button>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-slate-700 dark:text-slate-300">
                    {row.regularScore}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900 dark:text-white">
                    {row.shootoutScore}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-slate-700 dark:text-slate-300">
                    {row.totalKicks}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-slate-700 dark:text-slate-200">
                    {row.teamKicksScored}/{row.teamKicksTaken}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-semibold text-blue-700 dark:text-sky-300">
                    {row.conversionPct}%
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold">
                    <span
                      className={
                        row.outcome === 'WIN'
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : 'text-rose-700 dark:text-rose-300'
                      }
                    >
                      {row.outcome}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
