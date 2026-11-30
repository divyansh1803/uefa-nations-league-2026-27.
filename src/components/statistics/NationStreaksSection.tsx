import React, { useMemo, useState } from 'react';
import { Flame, ShieldCheck, TrendingUp } from 'lucide-react';
import { FixtureMatch, LeagueId, NationalTeam } from '../../types/competition';
import { computeNationStreaks, StreakResult } from '../../engine/statsEngine';
import { getNationalTeamColors } from '../../data/nationalTeamColors';
import { NationalFlag } from '../shared/NationalFlag';

interface NationStreaksSectionProps {
  fixtures: FixtureMatch[];
  teams: NationalTeam[];
  leagueFilter: 'ALL' | LeagueId;
  selectedNationId: string;
  showLogos: boolean;
  onSelectNation: (teamId: string) => void;
}

type StreakFilter = 'ALL' | StreakResult | 'UNBEATEN';

export const NationStreaksSection: React.FC<NationStreaksSectionProps> = ({
  fixtures,
  teams,
  leagueFilter,
  selectedNationId,
  showLogos,
  onSelectNation,
}) => {
  const [streakFilter, setStreakFilter] = useState<StreakFilter>('ALL');

  const summary = useMemo(
    () => computeNationStreaks(fixtures, teams, leagueFilter),
    [fixtures, teams, leagueFilter]
  );

  const visibleRows = useMemo(() => {
    return summary.rows
      .filter((r) => (selectedNationId === 'ALL' ? true : r.teamId === selectedNationId))
      .filter((r) => {
        if (streakFilter === 'ALL') return true;
        if (streakFilter === 'UNBEATEN') return r.currentUnbeatenRun > 0;
        return r.currentStreakType === streakFilter;
      });
  }, [summary.rows, selectedNationId, streakFilter]);

  const counts = useMemo(() => {
    let w = 0;
    let d = 0;
    let l = 0;
    for (const r of summary.rows) {
      if (r.currentStreakType === 'W') w += 1;
      else if (r.currentStreakType === 'D') d += 1;
      else if (r.currentStreakType === 'L') l += 1;
    }
    return { w, d, l };
  }, [summary.rows]);

  const leaderTeams = summary.longestActiveUnbeatenTeams;
  const primaryLeader = leaderTeams[0];

  return (
    <section
      data-testid="nation-streaks-section"
      className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-5 space-y-4"
      aria-label="Nation Streaks and Longest Active Unbeaten Run"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-[#2FC85D]">
            <Flame className="w-4 h-4" />
            <span>Active Win / Draw / Loss Momentum Across All {summary.rows.length} Nations</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
            Nation Streaks &amp; Active Unbeaten Runs
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-xs">
          {(
            [
              { id: 'ALL', label: `All (${summary.rows.length})` },
              { id: 'UNBEATEN', label: 'Unbeaten' },
              { id: 'W', label: `Winning (${counts.w})` },
              { id: 'D', label: `Drawing (${counts.d})` },
              { id: 'L', label: `Losing (${counts.l})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStreakFilter(tab.id)}
              className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                streakFilter === tab.id
                  ? 'unl-active-tab text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Longest Active Unbeaten Run Spotlight */}
      {primaryLeader && (
        <div
          data-testid="longest-active-unbeaten-banner"
          className="rounded-2xl border p-4 bg-gradient-to-r from-emerald-500/15 via-sky-500/10 to-transparent flex flex-col md:flex-row md:items-center justify-between gap-3"
          style={{ borderColor: getNationalTeamColors(primaryLeader.teamId).border }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-md">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-mono uppercase tracking-wider font-bold text-emerald-700 dark:text-[#2FC85D]">
                Longest Active Unbeaten Run ({summary.longestActiveUnbeatenRun} Matches)
              </div>
              <div className="flex flex-wrap items-center gap-2 mt-1">
                {leaderTeams.map((lt) => (
                  <button
                    key={lt.teamId}
                    type="button"
                    onClick={() => onSelectNation(lt.teamId)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/90 dark:bg-[#0a1024] border border-slate-200 dark:border-white/15 text-xs font-bold text-slate-900 dark:text-white hover:border-emerald-400 cursor-pointer"
                  >
                    {showLogos && <NationalFlag code={lt.teamCode} shape="diamond" size="xs" />}
                    <span>{lt.teamName}</span>
                    <span className="font-mono text-emerald-700 dark:text-[#2FC85D]">
                      {lt.wins}W-{lt.draws}D-{lt.losses}L
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 font-mono tabular-nums">
            <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-[#2FC85D]" />
            <span className="text-2xl font-extrabold text-emerald-700 dark:text-[#2FC85D]">
              {summary.longestActiveUnbeatenRun}
            </span>
            <span className="text-[11px] text-slate-600 dark:text-slate-300 uppercase">
              Unbeaten
            </span>
          </div>
        </div>
      )}

      {/* 54-Team Streaks Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 max-h-[460px] overflow-y-auto pr-1">
        {visibleRows.map((row) => {
          const isTopUnbeaten =
            row.currentUnbeatenRun > 0 &&
            row.currentUnbeatenRun === summary.longestActiveUnbeatenRun;

          const streakBadge =
            row.currentStreakType === 'W'
              ? {
                  label: `${row.currentStreakCount}W Streak`,
                  cls: 'bg-emerald-500/15 text-emerald-700 dark:text-[#2FC85D] border-emerald-500/40',
                }
              : row.currentStreakType === 'D'
              ? {
                  label: `${row.currentStreakCount}D Streak`,
                  cls: 'bg-amber-500/15 text-amber-700 dark:text-[#F5B800] border-amber-500/40',
                }
              : row.currentStreakType === 'L'
              ? {
                  label: `${row.currentStreakCount}L Streak`,
                  cls: 'bg-rose-500/15 text-rose-700 dark:text-[#F04444] border-rose-500/40',
                }
              : {
                  label: 'No Match Yet',
                  cls: 'bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-white/15',
                };

          return (
            <button
              key={row.teamId}
              type="button"
              data-testid={`nation-streak-card-${row.teamId}`}
              onClick={() => onSelectNation(row.teamId)}
              className={`rounded-xl border p-3.5 text-left cursor-pointer transition-all space-y-2.5 ${
                isTopUnbeaten
                  ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-500/50 shadow-sm'
                  : 'bg-slate-50 dark:bg-[#0a1024] border-slate-200 dark:border-white/10 hover:border-blue-400 dark:hover:border-sky-400/50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  {showLogos && <NationalFlag code={row.teamCode} shape="diamond" size="sm" />}
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 dark:text-white truncate flex items-center gap-1.5">
                      <span>{row.teamName}</span>
                      {isTopUnbeaten && (
                        <span className="text-[9px] font-mono uppercase px-1.5 py-px rounded bg-emerald-600 text-white">
                          Best Run
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                      Group {row.group} · Active Unbeaten: {row.currentUnbeatenRun} · Best: {row.longestUnbeatenRun}
                    </div>
                  </div>
                </div>

                <span
                  className={`px-2 py-0.5 rounded border font-mono text-[10px] font-bold shrink-0 ${streakBadge.cls}`}
                >
                  {streakBadge.label}
                </span>
              </div>

              <div className="flex items-center gap-1">
                {row.recentSequence.map((res, idx) => (
                  <span
                    key={idx}
                    className={`flex-1 text-center py-0.5 rounded font-mono text-[10px] font-bold ${
                      res === 'W'
                        ? 'bg-[#22B14C]/20 text-emerald-800 dark:text-[#2FC85D]'
                        : res === 'D'
                        ? 'bg-amber-500/20 text-amber-800 dark:text-[#F5B800]'
                        : 'bg-rose-500/20 text-rose-700 dark:text-[#F04444]'
                    }`}
                  >
                    {res}
                  </span>
                ))}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
