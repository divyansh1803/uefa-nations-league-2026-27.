import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Calendar, Clock, Filter, MapPin, Search } from 'lucide-react';
import { KnockoutTie, PlayoffTie } from '../../types/competition';
import { TEAM_BY_ID } from '../../data/nationalTeams';
import {
  MARCH_2027_KNOCKOUT_SCHEDULE,
  MARCH_2027_MATCHDAYS,
  March2027ScheduledMatch,
} from '../../data/tournamentAnalyticsData';
import { NationalFlag } from './NationalFlag';

interface March2027SchedulePanelProps {
  quarterFinals?: KnockoutTie[];
  playoffs?: PlayoffTie[];
  onSelectNation: (teamId: string) => void;
  defaultStageFilter?: 'all' | 'Quarter-final' | 'Play-off';
  title?: string;
}

type StageFilter = 'all' | 'Quarter-final' | 'Play-off';
type LegFilter = 'all' | '1' | '2';

function findSimulatedLegScore(
  match: March2027ScheduledMatch,
  quarterFinals: KnockoutTie[],
  playoffs: PlayoffTie[]
): { homeGoals: number; awayGoals: number } | null {
  if (match.stage === 'Quarter-final') {
    const tie = quarterFinals.find(
      (qf) =>
        (qf.homeTeamId === match.homeTeamId && qf.awayTeamId === match.awayTeamId) ||
        (qf.homeTeamId === match.awayTeamId && qf.awayTeamId === match.homeTeamId)
    );
    if (!tie) return null;
    if (match.leg === 1 && tie.leg1HomeGoals !== null && tie.leg1AwayGoals !== null) {
      return tie.homeTeamId === match.homeTeamId
        ? { homeGoals: tie.leg1HomeGoals, awayGoals: tie.leg1AwayGoals }
        : { homeGoals: tie.leg1AwayGoals, awayGoals: tie.leg1HomeGoals };
    }
    if (match.leg === 2 && tie.leg2HomeGoals !== null && tie.leg2AwayGoals !== null) {
      return tie.awayTeamId === match.homeTeamId
        ? { homeGoals: tie.leg2HomeGoals, awayGoals: tie.leg2AwayGoals }
        : { homeGoals: tie.leg2AwayGoals, awayGoals: tie.leg2HomeGoals };
    }
    return null;
  }

  const po = playoffs.find(
    (p) =>
      (p.higherSeedTeamId === match.homeTeamId && p.lowerSeedTeamId === match.awayTeamId) ||
      (p.higherSeedTeamId === match.awayTeamId && p.lowerSeedTeamId === match.homeTeamId)
  );
  if (!po) return null;
  if (match.leg === 1 && po.leg1HomeGoals !== null && po.leg1AwayGoals !== null) {
    return po.higherSeedTeamId === match.homeTeamId
      ? { homeGoals: po.leg1HomeGoals, awayGoals: po.leg1AwayGoals }
      : { homeGoals: po.leg1AwayGoals, awayGoals: po.leg1HomeGoals };
  }
  if (match.leg === 2 && po.leg2HomeGoals !== null && po.leg2AwayGoals !== null) {
    return po.lowerSeedTeamId === match.homeTeamId
      ? { homeGoals: po.leg2HomeGoals, awayGoals: po.leg2AwayGoals }
      : { homeGoals: po.leg2AwayGoals, awayGoals: po.leg2HomeGoals };
  }
  return null;
}

export const March2027SchedulePanel: React.FC<March2027SchedulePanelProps> = ({
  quarterFinals = [],
  playoffs = [],
  onSelectNation,
  defaultStageFilter = 'all',
  title = 'March 2027 Quarter-Finals & Play-offs Matchday Calendar',
}) => {
  const [selectedDay, setSelectedDay] = useState<string>('all');
  const [stageFilter, setStageFilter] = useState<StageFilter>(defaultStageFilter);
  const [legFilter, setLegFilter] = useState<LegFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const filteredMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return MARCH_2027_KNOCKOUT_SCHEDULE.filter((m) => {
      if (selectedDay !== 'all' && m.dayKey !== selectedDay) return false;
      if (stageFilter !== 'all' && m.stage !== stageFilter) return false;
      if (legFilter !== 'all' && String(m.leg) !== legFilter) return false;
      if (q) {
        const home = TEAM_BY_ID.get(m.homeTeamId);
        const away = TEAM_BY_ID.get(m.awayTeamId);
        const hay = `${home?.name ?? ''} ${home?.code ?? ''} ${away?.name ?? ''} ${away?.code ?? ''} ${m.stageLabel} ${m.stageDetail} ${m.tierContext} ${m.venueName} ${m.venueCity}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [selectedDay, stageFilter, legFilter, searchQuery]);

  const dayGroups = useMemo(() => {
    const map = new Map<string, March2027ScheduledMatch[]>();
    for (const m of filteredMatches) {
      const list = map.get(m.dayKey) ?? [];
      list.push(m);
      map.set(m.dayKey, list);
    }
    return MARCH_2027_MATCHDAYS.filter((d) => map.has(d.dayKey)).map((meta) => ({
      meta,
      matches: map.get(meta.dayKey)!,
    }));
  }, [filteredMatches]);

  const qfCount = useMemo(
    () => MARCH_2027_KNOCKOUT_SCHEDULE.filter((m) => m.stage === 'Quarter-final').length,
    []
  );
  const poCount = useMemo(
    () => MARCH_2027_KNOCKOUT_SCHEDULE.filter((m) => m.stage === 'Play-off').length,
    []
  );

  return (
    <section
      data-testid="march-2027-schedule-panel"
      className="rounded-2xl border border-slate-200 dark:border-sky-400/20 bg-white dark:bg-[#111936] p-5 sm:p-6 space-y-5 shadow-sm dark:shadow-xl"
    >
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-[11px] font-mono font-bold uppercase tracking-widest text-blue-700 dark:text-sky-300">
            <Calendar className="w-3.5 h-3.5" />
            <span>26–31 March 2027 International Window · 23 Scheduled Ties</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            {title}
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Two-legged March 2027 schedule (IST kick-off times) across League A Quarter-finals and League A/B &amp; B/C Play-offs, highlighting confirmed UEFA host venues.
          </p>
        </div>

        {/* Search Input */}
        <div className="relative w-full lg:w-64 shrink-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter nation (e.g. Spain, Norway)..."
            aria-label="Filter March 2027 schedule by nation"
            className="w-full pl-9 pr-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-[#0a1024] border border-slate-300 dark:border-white/15 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {/* Matchday Strip + Stage/Leg Filters */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedDay('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
              selectedDay === 'all'
                ? 'unl-active-tab text-white border-transparent shadow-sm'
                : 'bg-slate-50 dark:bg-[#0a1024] border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-300 hover:border-blue-400'
            }`}
          >
            All Days ({MARCH_2027_KNOCKOUT_SCHEDULE.length})
          </button>
          {MARCH_2027_MATCHDAYS.map((d) => {
            const count = MARCH_2027_KNOCKOUT_SCHEDULE.filter((m) => m.dayKey === d.dayKey).length;
            const active = selectedDay === d.dayKey;
            return (
              <button
                key={d.dayKey}
                type="button"
                onClick={() => setSelectedDay(d.dayKey)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                  active
                    ? 'unl-active-tab text-white border-transparent shadow-sm'
                    : 'bg-slate-50 dark:bg-[#0a1024] border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-300 hover:border-blue-400'
                }`}
              >
                {d.shortDay} <span className="opacity-75 font-mono">({count})</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-200 dark:border-white/10">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-500 dark:text-slate-400 mr-1">
              <Filter className="w-3 h-3" /> Stage:
            </span>
            {(
              [
                { id: 'all', label: `All (${MARCH_2027_KNOCKOUT_SCHEDULE.length})` },
                { id: 'Quarter-final', label: `Quarter-finals (${qfCount})` },
                { id: 'Play-off', label: `Play-offs (${poCount})` },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStageFilter(opt.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                  stageFilter === opt.id
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950 border-transparent'
                    : 'bg-white dark:bg-[#0a1024] border-slate-200 dark:border-white/12 text-slate-600 dark:text-slate-300 hover:border-slate-400'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'Both Legs' },
                { id: '1', label: '1st Leg' },
                { id: '2', label: '2nd Leg' },
              ] as const
            ).map((legOpt) => (
              <button
                key={legOpt.id}
                type="button"
                onClick={() => setLegFilter(legOpt.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold border cursor-pointer transition-colors ${
                  legFilter === legOpt.id
                    ? 'bg-sky-600 text-white border-sky-500'
                    : 'bg-white dark:bg-[#0a1024] border-slate-200 dark:border-white/12 text-slate-600 dark:text-slate-300 hover:border-sky-400'
                }`}
              >
                {legOpt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Chronological Day Groups */}
      {dayGroups.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-white/15 py-10 text-center text-xs text-slate-500 dark:text-slate-400">
          No scheduled March 2027 matches match the selected filters.
        </div>
      ) : (
        <div className="space-y-5">
          {dayGroups.map(({ meta, matches }) => (
            <div
              key={meta.dayKey}
              className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/75 dark:bg-[#0b1228]/90 overflow-hidden"
            >
              {/* Matchday Banner */}
              <div className="px-4 py-2.5 bg-slate-100/90 dark:bg-[#172146] border-b border-slate-200 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#2B8CE5]" />
                  <span className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white tracking-wide">
                    {meta.dayLabel}
                  </span>
                </div>
                <span className="text-[11px] font-mono text-slate-600 dark:text-sky-200/80">
                  {meta.subtitle} · {matches.length} {matches.length === 1 ? 'Match' : 'Matches'}
                </span>
              </div>

              {/* Fixtures List */}
              <div className="divide-y divide-slate-200/80 dark:divide-white/8">
                {matches.map((m, idx) => {
                  const home = TEAM_BY_ID.get(m.homeTeamId);
                  const away = TEAM_BY_ID.get(m.awayTeamId);
                  if (!home || !away) return null;
                  const simScore = findSimulatedLegScore(m, quarterFinals, playoffs);
                  const isQf = m.stage === 'Quarter-final';
                  const isBc = m.tierContext === 'League B/C Play-off';

                  return (
                    <motion.div
                      key={m.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.16, delay: Math.min(idx * 0.03, 0.2) }}
                      className="px-4 py-3 grid grid-cols-1 md:grid-cols-12 items-center gap-3 hover:bg-white dark:hover:bg-white/[0.03] transition-colors"
                    >
                      {/* Stage & Leg Tag */}
                      <div className="md:col-span-3 flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase tracking-wider ${
                            isQf
                              ? 'bg-[#E52B2B] text-white'
                              : isBc
                              ? 'bg-[#22B14C] text-white'
                              : 'bg-[#2B8CE5] text-white'
                          }`}
                        >
                          {m.stageDetail}
                        </span>
                        {m.venueConfirmed && (
                          <span className="text-[10px] font-mono font-semibold text-emerald-700 dark:text-emerald-300">
                            · Confirmed
                          </span>
                        )}
                      </div>

                      {/* Home vs Away Broadcast Matchup + Confirmed Venue */}
                      <div className="md:col-span-6 space-y-1.5 min-w-0">
                        <div className="flex items-center justify-between sm:justify-center gap-2 sm:gap-4 min-w-0">
                          <button
                            type="button"
                            onClick={() => onSelectNation(home.id)}
                            className="flex-1 flex items-center justify-end gap-2 min-w-0 text-right group cursor-pointer"
                          >
                            <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-sky-300 truncate">
                              {home.name}
                            </span>
                            <NationalFlag code={home.code} name={home.name} shape="diamond" size="sm" />
                          </button>

                          <div className="px-2.5 py-1 rounded-lg bg-slate-200/80 dark:bg-[#1a2448] border border-slate-300/70 dark:border-white/15 font-mono text-[11px] font-extrabold text-slate-800 dark:text-white shrink-0">
                            {simScore ? `${simScore.homeGoals} – ${simScore.awayGoals}` : 'vs'}
                          </div>

                          <button
                            type="button"
                            onClick={() => onSelectNation(away.id)}
                            className="flex-1 flex items-center justify-start gap-2 min-w-0 text-left group cursor-pointer"
                          >
                            <NationalFlag code={away.code} name={away.name} shape="diamond" size="sm" />
                            <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-sky-300 truncate">
                              {away.name}
                            </span>
                          </button>
                        </div>

                        <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300 min-w-0">
                          <MapPin
                            className={`w-3 h-3 shrink-0 ${
                              m.venueConfirmed
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-slate-400 dark:text-slate-500'
                            }`}
                          />
                          <span className="truncate font-medium">
                            {m.venueName}, {m.venueCity}
                          </span>
                        </div>
                      </div>

                      {/* Kickoff Time (IST) & UTC */}
                      <div className="md:col-span-3 flex flex-col items-start md:items-end justify-center gap-1">
                        <div className="flex items-center gap-2">
                          {simScore && (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                              SIM
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-[#141d3c] border border-slate-200 dark:border-white/12 font-mono text-xs font-bold text-slate-900 dark:text-sky-200 tabular-nums whitespace-nowrap">
                            <Clock className="w-3 h-3 text-blue-600 dark:text-sky-400 shrink-0" />
                            <span>{m.dateIstLabel} IST</span>
                          </span>
                        </div>
                        <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                          {m.kickoffUtc} · {m.venueConfirmed ? 'Confirmed Venue' : `Host: ${home.name}`}
                        </span>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
