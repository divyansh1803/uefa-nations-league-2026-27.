import React from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeftRight,
  Calendar,
  CheckCircle2,
  Crown,
  Eye,
  EyeOff,
  Layers,
  Shield,
  Swords,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  GroupId,
  GroupStandingRow,
  PlayoffTie,
  Transition2028Allocation,
} from '../../types/competition';
import { compareCrossGroupRows } from '../../engine/standingsEngine';
import { TEAM_BY_ID } from '../../data/nationalTeams';
import { NationalFlag } from '../shared/NationalFlag';
import { LeagueDiamondBadge } from '../shared/NationsBrand';
import { March2027SchedulePanel } from '../shared/March2027SchedulePanel';
import { useDisplayPreferences } from '../../context/DisplayPreferencesContext';

interface TransitionCentreViewProps {
  standings: Record<GroupId, GroupStandingRow[]>;
  playoffs: PlayoffTie[];
  allocation2028: Transition2028Allocation;
  onSelectNation: (teamId: string) => void;
}

export const TransitionCentreView: React.FC<TransitionCentreViewProps> = ({
  standings,
  playoffs,
  allocation2028,
  onSelectNation,
}) => {
  const { showLogos, toggleShowLogos } = useDisplayPreferences();
  const aGroups: GroupId[] = ['A1', 'A2', 'A3', 'A4'];

  const aThirdRankings = aGroups
    .map((g) => standings[g][2])
    .filter(Boolean)
    .sort(compareCrossGroupRows);

  const aFourthRankings = aGroups
    .map((g) => standings[g][3])
    .filter(Boolean)
    .sort(compareCrossGroupRows);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center shrink-0 mt-1">
            <ArrowLeftRight className="w-5 h-5 text-emerald-600 dark:text-emerald-300" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
              2026–27 → 2028–29 Transition Centre
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-3xl">
              Live structural projection moving UEFA’s 54 member associations from the 2026–27 four-tier
              structure into the 2028–29 three-league format (18 League A · 18 League B · 18 League C).
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={toggleShowLogos}
          aria-pressed={!showLogos}
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition-colors self-start sm:self-auto shrink-0 cursor-pointer ${
            showLogos
              ? 'bg-white dark:bg-[#1A213B] border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/10'
              : 'bg-sky-50 dark:bg-sky-500/15 border-sky-500/40 text-sky-700 dark:text-sky-200'
          }`}
        >
          {showLogos ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          <span>{showLogos ? 'Hide Team Logos' : 'Show Team Logos'}</span>
        </button>
      </div>

      {/* Structural Summary Cards */}
      <section className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, delay: 0 }}
          whileHover={{ y: -2 }}
          className="rounded-xl border border-slate-200 dark:border-white/12 bg-white dark:bg-[#1A213B] p-5 shadow-sm dark:shadow-none"
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-rose-600 dark:text-[#F04444] font-semibold">
              2028–29 League A
            </span>
            <Crown className="w-4 h-4 text-rose-500 dark:text-[#F04444]" />
          </div>
          <div className="text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {allocation2028.leagueA.length}
          </div>
          <div className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            8 QFs + 2 best 3rd + 4 B1 winners + 4 A/B PO winners
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, delay: 0.05 }}
          whileHover={{ y: -2 }}
          className="rounded-xl border border-slate-200 dark:border-white/12 bg-white dark:bg-[#1A213B] p-5 shadow-sm dark:shadow-none"
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-blue-700 dark:text-[#3B9DF5] font-semibold">
              2028–29 League B
            </span>
            <Shield className="w-4 h-4 text-blue-600 dark:text-[#3B9DF5]" />
          </div>
          <div className="text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {allocation2028.leagueB.length}
          </div>
          <div className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            2 A rel + 4 A/B PO losers + 4 B3 + 4 C1 + 4 B/C PO
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, delay: 0.1 }}
          whileHover={{ y: -2 }}
          className="rounded-xl border border-slate-200 dark:border-white/12 bg-white dark:bg-[#1A213B] p-5 shadow-sm dark:shadow-none"
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-emerald-700 dark:text-[#2FC85D] font-semibold">
              2028–29 League C
            </span>
            <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-[#2FC85D]" />
          </div>
          <div className="text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {allocation2028.leagueC.length}
          </div>
          <div className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            4 B/C PO losers + 8 C 3rd/4th + all 6 League D teams
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, delay: 0.15 }}
          whileHover={{ y: -2 }}
          className="rounded-xl border border-slate-200 dark:border-white/12 bg-white dark:bg-[#1A213B] p-5 shadow-sm dark:shadow-none"
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold">
              Total Allocated
            </span>
            <Layers className="w-4 h-4 text-sky-500 dark:text-sky-300" />
          </div>
          <div className="text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {allocation2028.leagueA.length +
              allocation2028.leagueB.length +
              allocation2028.leagueC.length}{' '}
            / 54
          </div>
          <div className="text-xs text-slate-600 dark:text-slate-400 mt-1 inline-flex items-center gap-1">
            <Calendar className="w-3 h-3 text-amber-500 shrink-0" />
            <span>Play-off ties scheduled 26–31 March 2027</span>
          </div>
        </motion.div>
      </section>

      {/* Cross-Group League A Cutoffs */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-200 dark:border-white/12 bg-white dark:bg-[#1A213B] overflow-hidden shadow-sm dark:shadow-none">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-white/10 flex items-center gap-3">
            <span className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-300" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                League A 3rd-Place Cutoff
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                Top 2 stay automatically in League A · Bottom 2 enter A/B Play-offs
              </p>
            </div>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-white/8">
            {aThirdRankings.map((row, idx) => (
              <motion.button
                key={row.team.id}
                type="button"
                whileHover={{ x: 3 }}
                transition={{ duration: 0.12 }}
                onClick={() => onSelectNation(row.team.id)}
                className="w-full px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-white/[0.03] text-left cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono text-xs text-slate-500 dark:text-slate-400 w-5">
                    {idx + 1}.
                  </span>
                  {showLogos ? (
                    <NationalFlag code={row.team.code} size="md" />
                  ) : (
                    <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/10 font-mono text-[10px] font-bold text-slate-700 dark:text-slate-200 shrink-0">
                      {row.team.code}
                    </span>
                  )}
                  <span className="text-sm font-medium text-slate-900 dark:text-white truncate">
                    {row.team.name}
                  </span>
                  <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                    ({row.team.group})
                  </span>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  <span className="font-mono tabular-nums text-xs text-slate-700 dark:text-slate-300">
                    {row.points} pts · GD{' '}
                    {row.goalDifference >= 0 ? `+${row.goalDifference}` : row.goalDifference}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-semibold ${
                      idx < 2
                        ? 'text-emerald-700 dark:text-[#2FC85D]'
                        : 'text-amber-600 dark:text-[#F7C72C]'
                    }`}
                  >
                    {idx < 2 ? <CheckCircle2 className="w-3.5 h-3.5" /> : <ArrowLeftRight className="w-3.5 h-3.5" />}
                    <span>{idx < 2 ? 'Remains in A' : 'A/B Play-off'}</span>
                  </span>
                </div>
              </motion.button>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-white/12 bg-white dark:bg-[#1A213B] overflow-hidden shadow-sm dark:shadow-none">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-white/10 flex items-center gap-3">
            <span className="w-8 h-8 rounded-lg bg-rose-500/15 border border-rose-400/30 flex items-center justify-center shrink-0">
              <TrendingDown className="w-4 h-4 text-rose-600 dark:text-rose-300" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                League A 4th-Place Cutoff
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                Top 2 enter A/B Play-offs · Bottom 2 relegated automatically to League B
              </p>
            </div>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-white/8">
            {aFourthRankings.map((row, idx) => (
              <motion.button
                key={row.team.id}
                type="button"
                whileHover={{ x: 3 }}
                transition={{ duration: 0.12 }}
                onClick={() => onSelectNation(row.team.id)}
                className="w-full px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-white/[0.03] text-left cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono text-xs text-slate-500 dark:text-slate-400 w-5">
                    {idx + 1}.
                  </span>
                  {showLogos ? (
                    <NationalFlag code={row.team.code} size="md" />
                  ) : (
                    <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/10 font-mono text-[10px] font-bold text-slate-700 dark:text-slate-200 shrink-0">
                      {row.team.code}
                    </span>
                  )}
                  <span className="text-sm font-medium text-slate-900 dark:text-white truncate">
                    {row.team.name}
                  </span>
                  <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                    ({row.team.group})
                  </span>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  <span className="font-mono tabular-nums text-xs text-slate-700 dark:text-slate-300">
                    {row.points} pts · GD{' '}
                    {row.goalDifference >= 0 ? `+${row.goalDifference}` : row.goalDifference}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-semibold ${
                      idx < 2
                        ? 'text-amber-600 dark:text-[#F7C72C]'
                        : 'text-rose-600 dark:text-[#F04444]'
                    }`}
                  >
                    {idx < 2 ? <ArrowLeftRight className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                    <span>{idx < 2 ? 'A/B Play-off' : 'Relegated to B'}</span>
                  </span>
                </div>
              </motion.button>
            ))}
          </div>
        </div>
      </section>

      {/* Play-off Pairings */}
      <section className="space-y-4">
        <div className="flex items-center gap-3">
          <span className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/35 flex items-center justify-center shrink-0">
            <Swords className="w-4 h-4 text-amber-600 dark:text-amber-300" />
          </span>
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              Projected Promotion / Relegation Play-offs
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Two-legged ties on 26–31 March 2027 (Knockout &amp; Play-off Draw on 20 November 2026)
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {playoffs.map((po) => {
            const hi = TEAM_BY_ID.get(po.higherSeedTeamId);
            const lo = TEAM_BY_ID.get(po.lowerSeedTeamId);
            if (!hi || !lo) return null;
            return (
              <div
                key={po.id}
                className="rounded-xl border border-slate-200 dark:border-white/12 bg-white dark:bg-[#1A213B] p-4 space-y-2.5 shadow-sm dark:shadow-none"
              >
                <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="font-medium text-slate-800 dark:text-slate-200">{po.tierLabel}</span>
                  <span className="font-mono">{po.id}</span>
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between px-2.5 py-1.5 rounded bg-slate-50 dark:bg-[#12182D] border border-slate-200 dark:border-white/8">
                    <button
                      type="button"
                      onClick={() => onSelectNation(hi.id)}
                      className="flex items-center gap-2 text-xs text-slate-900 dark:text-white font-medium hover:text-blue-600 dark:hover:text-[#3B9DF5] cursor-pointer"
                    >
                      {showLogos && <NationalFlag code={hi.code} size="sm" />}
                      <span>{hi.name}</span>
                    </button>
                    <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      {po.higherSeedLabel}
                    </span>
                  </div>
                  <div className="flex items-center justify-between px-2.5 py-1.5 rounded bg-slate-50 dark:bg-[#12182D] border border-slate-200 dark:border-white/8">
                    <button
                      type="button"
                      onClick={() => onSelectNation(lo.id)}
                      className="flex items-center gap-2 text-xs text-slate-900 dark:text-white font-medium hover:text-blue-600 dark:hover:text-[#3B9DF5] cursor-pointer"
                    >
                      {showLogos && <NationalFlag code={lo.code} size="sm" />}
                      <span>{lo.name}</span>
                    </button>
                    <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      {po.lowerSeedLabel}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <March2027SchedulePanel
          playoffs={playoffs}
          onSelectNation={onSelectNation}
          defaultStageFilter="Play-off"
          title="March 2027 Promotion / Relegation Play-off Matchday Schedule"
        />
      </section>

      {/* Projected 2028-29 Three-League Rosters */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {(
          [
            { league: 'A' as const, teams: allocation2028.leagueA },
            { league: 'B' as const, teams: allocation2028.leagueB },
            { league: 'C' as const, teams: allocation2028.leagueC },
          ] as const
        ).map((col) => (
          <div
            key={col.league}
            className="rounded-xl border border-slate-200 dark:border-white/12 bg-white dark:bg-[#1A213B] overflow-hidden shadow-sm dark:shadow-none"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-white/10 flex items-center justify-between">
              <LeagueDiamondBadge league={col.league} size="sm" />
              <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                2028–29 · {col.teams.length} Teams
              </span>
            </div>
            <div className="p-4 grid grid-cols-2 gap-2">
              {col.teams.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onSelectNation(t.id)}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded bg-slate-50 dark:bg-[#12182D] border border-slate-200/80 dark:border-transparent hover:bg-slate-100 dark:hover:bg-white/[0.05] text-left text-xs text-slate-800 dark:text-slate-200 cursor-pointer"
                >
                  {showLogos ? (
                    <NationalFlag code={t.code} size="sm" />
                  ) : (
                    <span className="font-mono text-[10px] font-bold text-slate-500 dark:text-slate-400 shrink-0">
                      {t.code}
                    </span>
                  )}
                  <span className="truncate font-medium">{t.name}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
};
