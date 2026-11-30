import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { AlertTriangle, ArrowDownRight, Flame, ShieldAlert, ShieldCheck, TrendingDown } from 'lucide-react';
import { GroupId, GroupStandingRow, LeagueId, PlayoffTie } from '../../types/competition';
import { NationalFlag } from '../shared/NationalFlag';
import { LEAGUE_BRAND_META } from '../shared/NationsBrand';
import { March2027SchedulePanel } from '../shared/March2027SchedulePanel';

interface RelegationViewProps {
  standings: Record<GroupId, GroupStandingRow[]>;
  playoffs: PlayoffTie[];
  onSelectNation: (teamId: string) => void;
}

interface RelegationEntry {
  row: GroupStandingRow;
  currentLeague: LeagueId;
  destinationLeague: string;
  severity: 'relegated' | 'playoff_down';
  statusText: string;
}

const ALL_GROUP_IDS: GroupId[] = [
  'A1',
  'A2',
  'A3',
  'A4',
  'B1',
  'B2',
  'B3',
  'B4',
  'C1',
  'C2',
  'C3',
  'C4',
  'D1',
  'D2',
];

export const RelegationView: React.FC<RelegationViewProps> = ({
  standings,
  playoffs,
  onSelectNation,
}) => {
  const [leagueFilter, setLeagueFilter] = useState<'ALL' | 'A' | 'B' | 'C'>('ALL');

  const entries = useMemo<RelegationEntry[]>(() => {
    const items: RelegationEntry[] = [];

    for (const gid of ALL_GROUP_IDS) {
      const rows = standings[gid] ?? [];
      for (const row of rows) {
        if (row.zone === 'relegated' || row.zone === 'playoff_down') {
          const cur = row.team.league;
          const dest =
            cur === 'A'
              ? row.zone === 'relegated'
                ? 'League B'
                : 'League B (Play-off Risk)'
              : cur === 'B'
              ? 'League C (B/C Play-off)'
              : 'League C';

          const matchingPo = playoffs.find(
            (p) => p.higherSeedTeamId === row.team.id || p.lowerSeedTeamId === row.team.id
          );
          const isPoLoser =
            matchingPo?.winnerId && matchingPo.winnerId !== row.team.id;

          items.push({
            row,
            currentLeague: cur,
            destinationLeague: isPoLoser
              ? cur === 'A'
                ? 'League B (Play-off Lost)'
                : 'League C (Play-off Lost)'
              : dest,
            severity: isPoLoser || row.zone === 'relegated' ? 'relegated' : 'playoff_down',
            statusText: isPoLoser
              ? 'Relegated via Play-off'
              : row.zone === 'relegated'
              ? 'Automatic Relegation'
              : row.zoneLabel,
          });
        }
      }
    }

    return items.sort((a, b) => {
      if (a.severity !== b.severity) return a.severity === 'relegated' ? -1 : 1;
      if (a.currentLeague !== b.currentLeague) return a.currentLeague.localeCompare(b.currentLeague);
      return a.row.points - b.row.points;
    });
  }, [standings, playoffs]);

  const filtered = useMemo(
    () =>
      leagueFilter === 'ALL'
        ? entries
        : entries.filter((e) => e.currentLeague === leagueFilter),
    [entries, leagueFilter]
  );

  const autoRelegatedCount = entries.filter((e) => e.severity === 'relegated').length;
  const playoffRiskCount = entries.filter((e) => e.severity === 'playoff_down').length;

  return (
    <div data-testid="relegation-view" className="space-y-6">
      {/* Header Banner with Red Relegation Aesthetic */}
      <section className="rounded-2xl border border-rose-500/35 bg-gradient-to-br from-rose-50 via-white to-rose-50/60 dark:from-[#260d18] dark:via-[#12182d] dark:to-[#0d1328] p-6 space-y-4 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-rose-600 dark:text-[#F04444]">
              <Flame className="w-4 h-4" />
              <span>Relegation &amp; Drop-Zone Tracker · Leagues A–D</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
              Relegation Watch &amp; Play-off Danger Zone
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-3xl">
              Live synchronization with the tournament standings engine tracking automatic 4th-place League A relegation, bottom 3rd/4th-place A/B Play-offs, and League B/C Play-off relegation danger under the 2028–29 transition format.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(['ALL', 'A', 'B', 'C'] as const).map((lg) => (
              <button
                key={lg}
                type="button"
                onClick={() => setLeagueFilter(lg)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                  leagueFilter === lg
                    ? 'bg-rose-600 text-white border-rose-500 shadow-sm'
                    : 'bg-white dark:bg-[#0a1024] border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-300 hover:border-rose-400'
                }`}
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>{lg === 'ALL' ? 'All Divisions' : `League ${lg}`}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="rounded-xl bg-white/90 dark:bg-[#0a1024]/90 border border-rose-500/30 p-3.5 flex items-center justify-between">
            <div>
              <div className="text-slate-500 dark:text-slate-400">Direct Relegation Zone</div>
              <div className="text-xl font-mono font-bold text-rose-600 dark:text-[#F04444] mt-0.5">
                {autoRelegatedCount} Nations
              </div>
            </div>
            <span className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center">
              <TrendingDown className="w-5 h-5 text-rose-500" />
            </span>
          </div>

          <div className="rounded-xl bg-white/90 dark:bg-[#0a1024]/90 border border-amber-500/30 p-3.5 flex items-center justify-between">
            <div>
              <div className="text-slate-500 dark:text-slate-400">Play-off Drop Risk (A/B &amp; B/C)</div>
              <div className="text-xl font-mono font-bold text-amber-600 dark:text-[#F5B800] mt-0.5">
                {playoffRiskCount} Nations
              </div>
            </div>
            <span className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
            </span>
          </div>

          <div className="rounded-xl bg-white/90 dark:bg-[#0a1024]/90 border border-emerald-500/30 p-3.5 flex items-center justify-between">
            <div>
              <div className="text-slate-500 dark:text-slate-400">Leagues C &amp; D Drop-offs</div>
              <div className="text-sm font-bold text-emerald-700 dark:text-[#2FC85D] mt-0.5">
                0 Relegated (2028–29 Reform)
              </div>
            </div>
            <span className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-emerald-500" />
            </span>
          </div>
        </div>
      </section>

      {/* Relegation Team Cards Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((entry, idx) => {
          const { row, currentLeague, destinationLeague, severity, statusText } = entry;
          const isAuto = severity === 'relegated';
          const curMeta = LEAGUE_BRAND_META[currentLeague];

          return (
            <motion.button
              key={row.team.id}
              type="button"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, delay: idx * 0.03 }}
              onClick={() => onSelectNation(row.team.id)}
              className={`text-left rounded-2xl border p-4 space-y-3 transition-all hover:-translate-y-0.5 cursor-pointer ${
                isAuto
                  ? 'bg-rose-50/75 dark:bg-[#230e19]/85 border-rose-500/45 hover:border-rose-500'
                  : 'bg-amber-50/50 dark:bg-[#191628]/85 border-amber-500/40 hover:border-amber-400'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <NationalFlag code={row.team.code} name={row.team.name} shape="diamond" size="md" />
                  <div className="min-w-0">
                    <div className="text-base font-bold text-slate-900 dark:text-white truncate">
                      {row.team.name}
                    </div>
                    <div className="text-[11px] font-mono text-slate-600 dark:text-slate-300">
                      Group {row.team.group} · Pos #{row.position} · {row.points} pts (GD{' '}
                      {row.goalDifference >= 0 ? `+${row.goalDifference}` : row.goalDifference})
                    </div>
                  </div>
                </div>

                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold shrink-0 ${
                    isAuto
                      ? 'bg-rose-600 text-white'
                      : 'bg-amber-500/20 text-amber-800 dark:text-amber-200 border border-amber-500/40'
                  }`}
                >
                  <TrendingDown className="w-3 h-3" />
                  <span>{isAuto ? 'RELEGATED' : 'PLAY-OFF'}</span>
                </span>
              </div>

              {/* Current League -> Destination League Indicator Bar */}
              <div className="rounded-xl bg-white/90 dark:bg-[#0a1024]/85 border border-slate-200 dark:border-white/10 px-3 py-2.5 flex items-center justify-between gap-2 text-xs">
                <span
                  className="font-mono font-bold px-2 py-0.5 rounded text-white text-[11px]"
                  style={{ backgroundColor: curMeta.color }}
                >
                  League {currentLeague}
                </span>

                <span className="inline-flex items-center gap-1 text-rose-600 dark:text-[#F04444] font-mono font-bold">
                  <ArrowDownRight className="w-4 h-4" />
                  <span className="text-[11px]">{statusText}</span>
                </span>

                <span className="font-mono font-bold text-rose-700 dark:text-rose-300 text-[11px] text-right">
                  {destinationLeague}
                </span>
              </div>
            </motion.button>
          );
        })}
      </section>

      <March2027SchedulePanel
        playoffs={playoffs}
        onSelectNation={onSelectNation}
        defaultStageFilter="Play-off"
        title="March 2027 Promotion / Relegation Play-off Fixtures"
      />
    </div>
  );
};
