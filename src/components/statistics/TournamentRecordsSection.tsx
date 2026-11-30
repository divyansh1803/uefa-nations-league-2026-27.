import React, { useMemo, useState } from 'react';
import { Award, Flame, Goal, ShieldCheck, Trophy, Zap } from 'lucide-react';
import {
  FixtureMatch,
  GroupId,
  GroupStandingRow,
  InternationalStadium,
  NationalTeam,
} from '../../types/competition';
import { getNationalTeamColors } from '../../data/nationalTeamColors';
import { NationalFlag } from '../shared/NationalFlag';
import { useDisplayPreferences } from '../../context/DisplayPreferencesContext';

interface TournamentRecordsSectionProps {
  teams: NationalTeam[];
  fixtures: FixtureMatch[];
  standings?: Record<GroupId, GroupStandingRow[]>;
  stadiums: InternationalStadium[];
  onSelectNation: (teamId: string) => void;
}

type RecordFilter = 'all' | 'historical' | 'cycle';

interface TournamentRecordCard {
  id: string;
  category: 'historical' | 'cycle';
  title: string;
  metric: string;
  team: NationalTeam;
  subtitle: string;
  badge: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface FixtureTeamAggregate {
  team: NationalTeam;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  cleanSheets: number;
  points: number;
  form: Array<'W' | 'D' | 'L'>;
  longestUnbeatenRun: number;
  currentUnbeatenRun: number;
}

function parseUnlWins(record: string): { wins: number; played: number } {
  const m = record.match(/(\d+)W-(\d+)D-(\d+)L/);
  if (!m) return { wins: 0, played: 0 };
  const w = Number(m[1]);
  const d = Number(m[2]);
  const l = Number(m[3]);
  return { wins: w, played: w + d + l };
}

function computeFixtureTeamRecords(
  teams: NationalTeam[],
  orderedFinishedFixtures: FixtureMatch[]
): FixtureTeamAggregate[] {
  const map = new Map<string, FixtureTeamAggregate>();

  for (const team of teams) {
    map.set(team.id, {
      team,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      goalDifference: 0,
      cleanSheets: 0,
      points: 0,
      form: [],
      longestUnbeatenRun: 0,
      currentUnbeatenRun: 0,
    });
  }

  for (const fx of orderedFinishedFixtures) {
    if (fx.homeScore === null || fx.awayScore === null) continue;
    const home = map.get(fx.homeTeamId);
    const away = map.get(fx.awayTeamId);
    if (!home || !away) continue;

    home.played += 1;
    away.played += 1;
    home.goalsFor += fx.homeScore;
    home.goalsAgainst += fx.awayScore;
    away.goalsFor += fx.awayScore;
    away.goalsAgainst += fx.homeScore;

    if (fx.awayScore === 0) home.cleanSheets += 1;
    if (fx.homeScore === 0) away.cleanSheets += 1;

    if (fx.homeScore > fx.awayScore) {
      home.won += 1;
      home.points += 3;
      home.form.push('W');
      home.currentUnbeatenRun += 1;
      home.longestUnbeatenRun = Math.max(home.longestUnbeatenRun, home.currentUnbeatenRun);

      away.lost += 1;
      away.form.push('L');
      away.currentUnbeatenRun = 0;
    } else if (fx.homeScore < fx.awayScore) {
      away.won += 1;
      away.points += 3;
      away.form.push('W');
      away.currentUnbeatenRun += 1;
      away.longestUnbeatenRun = Math.max(away.longestUnbeatenRun, away.currentUnbeatenRun);

      home.lost += 1;
      home.form.push('L');
      home.currentUnbeatenRun = 0;
    } else {
      home.drawn += 1;
      away.drawn += 1;
      home.points += 1;
      away.points += 1;
      home.form.push('D');
      away.form.push('D');
      home.currentUnbeatenRun += 1;
      away.currentUnbeatenRun += 1;
      home.longestUnbeatenRun = Math.max(home.longestUnbeatenRun, home.currentUnbeatenRun);
      away.longestUnbeatenRun = Math.max(away.longestUnbeatenRun, away.currentUnbeatenRun);
    }
  }

  return Array.from(map.values()).map((agg) => ({
    ...agg,
    goalDifference: agg.goalsFor - agg.goalsAgainst,
    form: agg.form.slice(-5),
  }));
}

export const TournamentRecordsSection: React.FC<TournamentRecordsSectionProps> = ({
  teams,
  fixtures,
  stadiums,
  onSelectNation,
}) => {
  const { showLogos } = useDisplayPreferences();
  const [filter, setFilter] = useState<RecordFilter>('all');

  const { records, tierPointLeaders, landmarkScorelines, processedFixtureCount } = useMemo(() => {
    const teamById = new Map(teams.map((t) => [t.id, t]));
    const orderedFinished = fixtures
      .filter((f) => f.status === 'finished' && f.homeScore !== null && f.awayScore !== null)
      .sort((a, b) => a.date.localeCompare(b.date) || a.matchday - b.matchday);

    const finishedCount = orderedFinished.length;
    const teamAggregates = computeFixtureTeamRecords(teams, orderedFinished);

    // 1. Most Goals Scored by a Team (calculated directly from final fixtures)
    const topScoringAgg = [...teamAggregates].sort(
      (a, b) => b.goalsFor - a.goalsFor || b.goalDifference - a.goalDifference || a.played - b.played
    )[0];

    // 2. Best Goal Difference (calculated directly from final fixtures)
    const topGdAgg = [...teamAggregates].sort(
      (a, b) => b.goalDifference - a.goalDifference || b.goalsFor - a.goalsFor
    )[0];

    // 3. Most Clean Sheets (calculated directly from final fixtures)
    const topCleanSheetsAgg = [...teamAggregates].sort(
      (a, b) => b.cleanSheets - a.cleanSheets || a.goalsAgainst - b.goalsAgainst || b.points - a.points
    )[0];

    // 4. Longest Unbeaten Run (chronological scan of final fixtures)
    const unbeatenStreakLeader = [...teamAggregates].sort(
      (a, b) =>
        b.longestUnbeatenRun - a.longestUnbeatenRun ||
        b.points - a.points ||
        b.goalDifference - a.goalDifference
    )[0];

    // 5. All-Time Most UNL Wins Across 54 Associations
    const mostAllTimeWins = [...teams]
      .map((t) => ({ team: t, ...parseUnlWins(t.allTimeUnlRecord) }))
      .sort((a, b) => b.wins - a.wins)[0];

    // 6. All-Time Historical UNL Champions (Portugal — 2 Titles)
    const portugal = teamById.get('por') ?? teams[0];
    // 7. All-Time Longest Unbeaten UNL Streak (Spain 2023–25 run across 12 competitive UNL fixtures)
    const spain = teamById.get('esp') ?? teams[0];
    // 8. Highest Stadium Home Win Rate across 30 National Venues
    const topFortressStadium = [...stadiums].sort(
      (a, b) => b.homeWinRatePct - a.homeWinRatePct
    )[0];
    const fortressTeam = topFortressStadium ? teamById.get(topFortressStadium.teamId) : undefined;

    // Biggest winning margin & highest-scoring match (calculated from final fixtures)
    const matchesByMargin = [...orderedFinished].sort((a, b) => {
      const marginA = Math.abs((a.homeScore ?? 0) - (a.awayScore ?? 0));
      const marginB = Math.abs((b.homeScore ?? 0) - (b.awayScore ?? 0));
      return (
        marginB - marginA ||
        (b.homeScore ?? 0) + (b.awayScore ?? 0) - ((a.homeScore ?? 0) + (a.awayScore ?? 0))
      );
    });
    const biggestMarginMatch = matchesByMargin[0];

    const matchesByTotalGoals = [...orderedFinished].sort(
      (a, b) =>
        (b.homeScore ?? 0) + (b.awayScore ?? 0) - ((a.homeScore ?? 0) + (a.awayScore ?? 0))
    );
    const highestScoringMatch = matchesByTotalGoals[0];

    const list: TournamentRecordCard[] = [
      {
        id: 'all-time-titles',
        category: 'historical',
        title: 'Most Nations League Titles',
        metric: '2 Titles',
        team: portugal,
        subtitle: '2018–19 (Porto) & 2024–25 (Munich) UEFA Nations League Champions',
        badge: 'All-Time UNL Record',
        icon: Trophy,
      },
      {
        id: 'longest-unbeaten-alltime',
        category: 'historical',
        title: 'Longest Unbeaten Run (All-Time UNL)',
        metric: '12 Matches',
        team: spain,
        subtitle: '2022–23 Finals through 2024–25 Semi-Finals without defeat in 90/120 mins',
        badge: 'Verified Historical',
        icon: Flame,
      },
      {
        id: 'most-alltime-wins',
        category: 'historical',
        title: 'Most All-Time UNL Wins (54 Nations)',
        metric: `${mostAllTimeWins.wins} Wins`,
        team: mostAllTimeWins.team,
        subtitle: `All-time ledger ${mostAllTimeWins.team.allTimeUnlRecord} (${mostAllTimeWins.played} matches)`,
        badge: 'All-Time Record',
        icon: Award,
      },
    ];

    if (topScoringAgg) {
      list.push({
        id: 'most-goals-cycle',
        category: 'cycle',
        title: 'Most Goals Scored by a Team',
        metric: `${topScoringAgg.goalsFor} Goals`,
        team: topScoringAgg.team,
        subtitle: `Group ${topScoringAgg.team.group} · ${topScoringAgg.goalsFor}GF / ${topScoringAgg.goalsAgainst}GA across ${topScoringAgg.played} matches (${finishedCount} final fixtures processed)`,
        badge: 'League Phase Record',
        icon: Goal,
      });
    }

    if (topGdAgg) {
      list.push({
        id: 'best-gd',
        category: 'cycle',
        title: 'Best Goal Difference',
        metric: topGdAgg.goalDifference >= 0 ? `+${topGdAgg.goalDifference}` : `${topGdAgg.goalDifference}`,
        team: topGdAgg.team,
        subtitle: `${topGdAgg.goalsFor} scored vs ${topGdAgg.goalsAgainst} conceded across ${topGdAgg.played} final fixtures`,
        badge: 'Net Margin Record',
        icon: Flame,
      });
    }

    if (unbeatenStreakLeader) {
      list.push({
        id: 'active-unbeaten',
        category: 'cycle',
        title: 'Longest Unbeaten Run',
        metric: `${unbeatenStreakLeader.longestUnbeatenRun} Matches`,
        team: unbeatenStreakLeader.team,
        subtitle: `${unbeatenStreakLeader.won}W-${unbeatenStreakLeader.drawn}D-${unbeatenStreakLeader.lost}L (${unbeatenStreakLeader.points} pts · Form ${unbeatenStreakLeader.form.join(' · ')})`,
        badge: '2026–27 League Phase',
        icon: Zap,
      });
    }

    if (topCleanSheetsAgg) {
      list.push({
        id: 'clean-sheets',
        category: 'cycle',
        title: 'Most Clean Sheets (2026–27)',
        metric: `${topCleanSheetsAgg.cleanSheets} Shutouts`,
        team: topCleanSheetsAgg.team,
        subtitle: `Only ${topCleanSheetsAgg.goalsAgainst} conceded in Group ${topCleanSheetsAgg.team.group}`,
        badge: 'Defensive Benchmark',
        icon: ShieldCheck,
      });
    }

    if (biggestMarginMatch) {
      const h = teamById.get(biggestMarginMatch.homeTeamId) ?? teams[0];
      const a = teamById.get(biggestMarginMatch.awayTeamId) ?? teams[0];
      const maxMargin = Math.abs(
        (biggestMarginMatch.homeScore ?? 0) - (biggestMarginMatch.awayScore ?? 0)
      );
      const winner =
        (biggestMarginMatch.homeScore ?? 0) >= (biggestMarginMatch.awayScore ?? 0) ? h : a;
      list.push({
        id: 'biggest-margin',
        category: 'cycle',
        title: `Biggest Winning Margin (${maxMargin} Goals)`,
        metric: `${biggestMarginMatch.homeScore}–${biggestMarginMatch.awayScore}`,
        team: winner,
        subtitle: `${h.name} vs ${a.name} (${biggestMarginMatch.group} · ${biggestMarginMatch.date})`,
        badge: 'Single-Match Record',
        icon: Zap,
      });
    }

    if (highestScoringMatch) {
      const h = teamById.get(highestScoringMatch.homeTeamId) ?? teams[0];
      const a = teamById.get(highestScoringMatch.awayTeamId) ?? teams[0];
      const total = (highestScoringMatch.homeScore ?? 0) + (highestScoringMatch.awayScore ?? 0);
      list.push({
        id: 'most-goals-match',
        category: 'cycle',
        title: 'Most Goals in One Match',
        metric: `${total} Goals`,
        team: h,
        subtitle: `${h.name} ${highestScoringMatch.homeScore}–${highestScoringMatch.awayScore} ${a.name} (${highestScoringMatch.date})`,
        badge: 'High-Scoring Match',
        icon: Flame,
      });
    }

    if (fortressTeam && topFortressStadium) {
      list.push({
        id: 'home-fortress',
        category: 'historical',
        title: 'Highest National Venue Win Rate',
        metric: `${topFortressStadium.homeWinRatePct}%`,
        team: fortressTeam,
        subtitle: `${topFortressStadium.name}, ${topFortressStadium.city} (${topFortressStadium.unlMatchesHosted} UNL matches)`,
        badge: 'Venue Fortress',
        icon: Trophy,
      });
    }

    const tierLeaders = (['A', 'B', 'C', 'D'] as const).map((lg) => {
      const rows = teamAggregates.filter((r) => r.team.league === lg);
      const maxPts = Math.max(...rows.map((r) => r.points), 0);
      const leaders = rows.filter((r) => r.points === maxPts);
      return { league: lg, maxPts, leaders };
    });

    const topScorelineMap = new Map<string, { label: string; match: string; meta: string }>();
    const pushMatchHighlight = (fx: FixtureMatch | undefined, label: string) => {
      if (!fx || topScorelineMap.has(fx.id)) return;
      const h = teamById.get(fx.homeTeamId);
      const a = teamById.get(fx.awayTeamId);
      if (!h || !a) return;
      topScorelineMap.set(fx.id, {
        label,
        match: `${h.name} ${fx.homeScore}–${fx.awayScore} ${a.name}`,
        meta: `Group ${fx.group} · ${fx.date}`,
      });
    };

    pushMatchHighlight(
      highestScoringMatch,
      `Most Goals in One Match (${(highestScoringMatch?.homeScore ?? 0) + (highestScoringMatch?.awayScore ?? 0)})`
    );
    for (const fx of matchesByMargin) {
      if (topScorelineMap.size >= 4) break;
      const margin = Math.abs((fx.homeScore ?? 0) - (fx.awayScore ?? 0));
      const isAwayWin = (fx.awayScore ?? 0) > (fx.homeScore ?? 0);
      pushMatchHighlight(
        fx,
        isAwayWin
          ? `League ${fx.league} Away Margin (+${margin})`
          : `League ${fx.league} Winning Margin (+${margin})`
      );
    }

    return {
      records: list,
      tierPointLeaders: tierLeaders,
      landmarkScorelines: Array.from(topScorelineMap.values()),
      processedFixtureCount: finishedCount,
    };
  }, [teams, fixtures, stadiums]);

  const visibleRecords = useMemo(
    () => (filter === 'all' ? records : records.filter((r) => r.category === filter)),
    [records, filter]
  );

  return (
    <section
      data-testid="tournament-records-section"
      className="unl-glass rounded-2xl border border-amber-500/30 dark:border-amber-400/25 p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-amber-700 dark:text-[#F5B800]">
            <Trophy className="w-4 h-4" />
            <span>
              UEFA Nations League Records Vault · {processedFixtureCount} Final Fixtures Processed
            </span>
          </div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
            Tournament Records
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            All-time UEFA Nations League benchmarks alongside live-calculated 2026–27 league phase records processed from final match fixtures
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 self-start max-w-full">
          {(
            [
              { id: 'all', label: `All Records (${records.length})` },
              { id: 'historical', label: 'All-Time UNL' },
              { id: 'cycle', label: '2026–27 League Phase' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                filter === tab.id ? 'unl-active-tab text-white' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {visibleRecords.map((rec) => {
          const Icon = rec.icon;
          const colors = getNationalTeamColors(rec.team.id);
          return (
            <button
              key={rec.id}
              type="button"
              onClick={() => onSelectNation(rec.team.id)}
              className="group text-left rounded-xl bg-slate-50 dark:bg-[#0a1024]/90 border border-slate-200 dark:border-white/12 p-4 flex flex-col justify-between gap-3 hover:border-amber-500/60 dark:hover:border-amber-400/50 transition-all cursor-pointer"
              style={{
                boxShadow: `inset 0 1px 0 ${colors.accent}22`,
              }}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1.5 font-medium text-sky-700 dark:text-sky-300">
                    <Icon className="w-3.5 h-3.5 text-amber-600 dark:text-[#F5B800]" />
                    <span>{rec.badge}</span>
                  </span>
                  <span className="font-mono text-[10px] text-slate-500">
                    {rec.team.group}
                  </span>
                </div>
                <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">{rec.title}</div>
                <div className="font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-white group-hover:text-amber-700 dark:group-hover:text-amber-300 transition-colors">
                  {rec.metric}
                </div>
              </div>

              <div className="pt-2.5 border-t border-slate-200 dark:border-white/10 space-y-1">
                <div className="flex items-center gap-2">
                  {showLogos && <NationalFlag code={rec.team.code} shape="diamond" size="sm" />}
                  <span className="text-xs font-bold text-slate-900 dark:text-white truncate">{rec.team.name}</span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">{rec.subtitle}</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* League-Tier Point Leaders & Landmark 2026-27 Scorelines */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-2">
        <div className="lg:col-span-6 rounded-xl bg-slate-50 dark:bg-[#0a1024]/85 border border-slate-200 dark:border-white/10 p-4 space-y-3">
          <div className="text-xs font-bold text-slate-900 dark:text-white">Highest Group Points by League (2026–27)</div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {tierPointLeaders.map((item) => (
              <div key={item.league} className="rounded-lg bg-white dark:bg-[#111a38] border border-slate-200 dark:border-white/10 p-2.5 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span>League {item.league}</span>
                  <span className="font-mono font-bold text-amber-700 dark:text-[#F5B800]">{item.maxPts} pts</span>
                </div>
                <div className="space-y-1">
                  {item.leaders.map((l) => (
                    <button
                      key={l.team.id}
                      type="button"
                      onClick={() => onSelectNation(l.team.id)}
                      className="flex items-center gap-1.5 text-xs text-slate-900 dark:text-white hover:text-sky-700 dark:hover:text-sky-300 cursor-pointer w-full text-left"
                    >
                      {showLogos && <NationalFlag code={l.team.code} shape="diamond" size="sm" />}
                      <span className="truncate font-medium">{l.team.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 rounded-xl bg-slate-50 dark:bg-[#0a1024]/85 border border-slate-200 dark:border-white/10 p-4 space-y-2.5">
          <div className="text-xs font-bold text-slate-900 dark:text-white">Landmark 2026–27 League Phase Scorelines</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
            {landmarkScorelines.map((row) => (
              <div key={row.match + row.meta} className="rounded-lg bg-white dark:bg-[#111a38] border border-slate-200 dark:border-white/10 px-3 py-2">
                <div className="text-[10px] text-sky-700 dark:text-sky-300">{row.label}</div>
                <div className="font-semibold text-slate-900 dark:text-white mt-0.5">{row.match}</div>
                <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400">{row.meta}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
