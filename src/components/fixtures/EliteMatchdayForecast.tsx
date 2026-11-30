import React, { useMemo, useState } from 'react';
import { CalendarClock, Sparkles, TrendingUp } from 'lucide-react';
import { FixtureMatch, NationalTeam } from '../../types/competition';
import { TEAM_BY_ID } from '../../data/nationalTeams';
import { getNationalTeamColors } from '../../data/nationalTeamColors';
import { MARCH_2027_KNOCKOUT_SCHEDULE } from '../../data/tournamentAnalyticsData';
import { computeEliteForecastProbabilities } from '../../engine/statsEngine';
import { useDisplayPreferences } from '../../context/DisplayPreferencesContext';
import { NationalFlag } from '../shared/NationalFlag';
import { DerbyHistoryTag } from './DerbyHistoryTag';

interface EliteMatchdayForecastProps {
  fixtures: FixtureMatch[];
  onSelectFixture?: (fixtureId: string) => void;
  onSelectNation?: (teamId: string) => void;
}

type ForecastStageFilter = 'ALL' | 'Quarter-final' | 'Play-off' | 'Scheduled';

interface UpcomingForecastItem {
  id: string;
  stageBadge: string;
  stageType: 'Quarter-final' | 'Play-off' | 'Scheduled';
  dateLabel: string;
  kickoffTime: string;
  venueLabel?: string;
  venueConfirmed?: boolean;
  home: NationalTeam;
  away: NationalTeam;
  relatedFixtureId?: string;
}

export const EliteMatchdayForecast: React.FC<EliteMatchdayForecastProps> = ({
  fixtures,
  onSelectFixture,
  onSelectNation,
}) => {
  const { showLogos } = useDisplayPreferences();
  const [stageFilter, setStageFilter] = useState<ForecastStageFilter>('ALL');
  const [expandedAll, setExpandedAll] = useState(false);

  const upcomingItems = useMemo<UpcomingForecastItem[]>(() => {
    const items: UpcomingForecastItem[] = [];

    // Include any unplayed/scheduled league-phase fixtures first
    for (const fx of fixtures) {
      if (fx.status !== 'scheduled') continue;
      const home = TEAM_BY_ID.get(fx.homeTeamId);
      const away = TEAM_BY_ID.get(fx.awayTeamId);
      if (!home || !away) continue;
      items.push({
        id: `sched-${fx.id}`,
        stageBadge: `Group ${fx.group} · MD${fx.matchday}`,
        stageType: 'Scheduled',
        dateLabel: fx.date,
        kickoffTime: fx.kickoffUtc,
        home,
        away,
        relatedFixtureId: fx.id,
      });
    }

    // Include official March 2027 Quarter-final & Play-off ties
    for (const m of MARCH_2027_KNOCKOUT_SCHEDULE) {
      const home = TEAM_BY_ID.get(m.homeTeamId);
      const away = TEAM_BY_ID.get(m.awayTeamId);
      if (!home || !away) continue;

      const matchingGroupFixture = fixtures.find(
        (f) =>
          (f.homeTeamId === home.id && f.awayTeamId === away.id) ||
          (f.homeTeamId === away.id && f.awayTeamId === home.id)
      );

      items.push({
        id: m.id,
        stageBadge: m.stageDetail,
        stageType: m.stage,
        dateLabel: m.shortDay,
        kickoffTime: m.kickoffTimeIst,
        venueLabel: `${m.venueName}, ${m.venueCity}`,
        venueConfirmed: m.venueConfirmed,
        home,
        away,
        relatedFixtureId: matchingGroupFixture?.id,
      });
    }

    return items;
  }, [fixtures]);

  const filteredItems = useMemo(() => {
    if (stageFilter === 'ALL') return upcomingItems;
    return upcomingItems.filter((item) => item.stageType === stageFilter);
  }, [upcomingItems, stageFilter]);

  const visibleItems = expandedAll ? filteredItems : filteredItems.slice(0, 6);
  const scheduledCount = upcomingItems.filter((i) => i.stageType === 'Scheduled').length;

  return (
    <section
      data-testid="elite-matchday-forecast"
      aria-label="Elite Matchday Forecast"
      className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-blue-700 dark:text-sky-300 font-semibold">
            <Sparkles className="w-3.5 h-3.5 text-amber-500 dark:text-[#F5B800]" />
            <span>Elite Matchday Forecast · 54-Nation Historical &amp; Form Model (Simulated)</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Upcoming Matchday Win Probability Outlook
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Blends all-time Nations League win records across all 54 associations, Elo strength, home advantage, and 2026–27 MD1–MD6 form.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Filter upcoming forecast stage"
            className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12"
          >
            {(
              [
                { id: 'ALL', label: `All Upcoming (${upcomingItems.length})` },
                { id: 'Quarter-final', label: 'Quarter-finals' },
                { id: 'Play-off', label: 'Play-offs' },
                ...(scheduledCount > 0
                  ? [{ id: 'Scheduled' as const, label: `Group Scheduled (${scheduledCount})` }]
                  : []),
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={stageFilter === tab.id}
                onClick={() => setStageFilter(tab.id as ForecastStageFilter)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  stageFilter === tab.id
                    ? 'unl-active-tab text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {filteredItems.length > 6 && (
            <button
              type="button"
              onClick={() => setExpandedAll((v) => !v)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0a1024] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-400 dark:hover:border-sky-400 cursor-pointer whitespace-nowrap"
            >
              {expandedAll ? 'Show Top 6' : `Show All ${filteredItems.length}`}
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
        {visibleItems.map((item) => {
          const forecast = computeEliteForecastProbabilities(item.home, item.away, fixtures);
          const homeColors = getNationalTeamColors(item.home.id);
          const awayColors = getNationalTeamColors(item.away.id);

          return (
            <article
              key={item.id}
              data-testid={`forecast-card-${item.id}`}
              className="rounded-2xl border border-slate-200 dark:border-white/12 bg-white dark:bg-[#0e1633]/90 p-4 space-y-3 hover:border-blue-400 dark:hover:border-sky-400/50 transition-colors"
            >
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-mono font-semibold text-blue-700 dark:text-sky-300 truncate">
                    {item.stageBadge}
                  </span>
                  <DerbyHistoryTag
                    homeTeam={item.home}
                    awayTeam={item.away}
                    fixtures={fixtures}
                  />
                </div>
                <span className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-500 dark:text-slate-400 shrink-0 tabular-nums">
                  <CalendarClock className="w-3 h-3" />
                  <span>
                    {item.dateLabel} · {item.kickoffTime}
                  </span>
                </span>
              </div>
              {item.venueLabel && (
                <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 truncate -mt-1.5">
                  {item.venueConfirmed ? 'Confirmed Venue: ' : 'Projected Host: '}
                  <span className="text-slate-700 dark:text-slate-200 font-semibold">
                    {item.venueLabel}
                  </span>
                </div>
              )}

              {/* Matchup Teams & Historical Win% */}
              <div className="grid grid-cols-11 items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSelectNation?.(item.home.id)}
                  className="col-span-5 flex items-center gap-2 text-left min-w-0 hover:opacity-85 cursor-pointer"
                >
                  {showLogos ? (
                    <NationalFlag code={item.home.code} shape="diamond" size="sm" />
                  ) : (
                    <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200 shrink-0">
                      {item.home.code}
                    </span>
                  )}
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {item.home.name}
                    </div>
                    <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      Hist {forecast.homeHistoricalWinPct}% · {forecast.homeFormString}
                    </div>
                  </div>
                </button>

                <div className="col-span-1 text-center font-mono text-[10px] font-bold text-slate-400 dark:text-slate-500">
                  vs
                </div>

                <button
                  type="button"
                  onClick={() => onSelectNation?.(item.away.id)}
                  className="col-span-5 flex items-center justify-end gap-2 text-right min-w-0 hover:opacity-85 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {item.away.name}
                    </div>
                    <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      Hist {forecast.awayHistoricalWinPct}% · {forecast.awayFormString}
                    </div>
                  </div>
                  {showLogos ? (
                    <NationalFlag code={item.away.code} shape="diamond" size="sm" />
                  ) : (
                    <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200 shrink-0">
                      {item.away.code}
                    </span>
                  )}
                </button>
              </div>

              {/* Dynamic Win Probability Bar */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                  <span className="font-bold text-slate-900 dark:text-white">
                    {item.home.code} {forecast.homeWinPct}%
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">
                    Draw {forecast.drawPct}%
                  </span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {item.away.code} {forecast.awayWinPct}%
                  </span>
                </div>
                <div
                  className="h-2.5 w-full rounded-full overflow-hidden flex bg-slate-200 dark:bg-white/10"
                  role="img"
                  aria-label={`Win probability: ${item.home.name} ${forecast.homeWinPct}%, Draw ${forecast.drawPct}%, ${item.away.name} ${forecast.awayWinPct}%`}
                >
                  <div
                    className="h-full transition-all duration-500"
                    style={{
                      width: `${forecast.homeWinPct}%`,
                      backgroundColor: homeColors.primary,
                    }}
                  />
                  <div
                    className="h-full bg-slate-400/70 dark:bg-slate-500/70 transition-all duration-500"
                    style={{ width: `${forecast.drawPct}%` }}
                  />
                  <div
                    className="h-full transition-all duration-500"
                    style={{
                      width: `${forecast.awayWinPct}%`,
                      backgroundColor: awayColors.accent,
                    }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-white/8 text-[10px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <TrendingUp className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                  <span>
                    xG Est: {forecast.expectedHomeGoals}–{forecast.expectedAwayGoals}
                  </span>
                </span>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    {forecast.modelEdgeLabel}
                  </span>
                  {item.relatedFixtureId && onSelectFixture && (
                    <button
                      type="button"
                      onClick={() => onSelectFixture(item.relatedFixtureId!)}
                      className="text-blue-700 dark:text-sky-300 font-semibold hover:underline cursor-pointer"
                    >
                      Inspect →
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
