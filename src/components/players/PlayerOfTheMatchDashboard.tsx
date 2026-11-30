import React, { useMemo, useState } from 'react';
import * as d3 from 'd3';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Award, BarChart3, Flame, RotateCcw, Sparkles, Trophy, X } from 'lucide-react';
import { FixtureMatch, InternationalPlayer, LeagueId, NationalTeam } from '../../types/competition';
import { TEAM_BY_ID } from '../../data/nationalTeams';
import { POTM_TROPHY_IMAGE } from '../../data/teamPhotos';
import { getNationalTeamColors } from '../../data/nationalTeamColors';
import {
  buildPotmDashboardData,
  HISTORICAL_UNL_FINALS_POTM,
  PlayerPotmSummary,
  TrophyFrequencyBin,
} from '../../data/potmAwardsData';
import { NationalFlag } from '../shared/NationalFlag';
import { NationCrest } from '../shared/NationCrest';
import { PersonPortrait } from '../shared/PersonPortrait';

interface PlayerOfTheMatchDashboardProps {
  fixtures: FixtureMatch[];
  players: InternationalPlayer[];
  teams: NationalTeam[];
  leagueFilter: 'ALL' | LeagueId;
  search: string;
  onSelectNation: (teamId: string) => void;
}

const TrophyAcquisitionCharts: React.FC<{
  leaders: PlayerPotmSummary[];
  frequencyBins: TrophyFrequencyBin[];
  onCelebratePlayer: (player: PlayerPotmSummary) => void;
}> = ({ leaders, frequencyBins, onCelebratePlayer }) => {
  const [hoveredLeaderKey, setHoveredLeaderKey] = useState<string | null>(null);
  const topCollectors = leaders.slice(0, 10);

  const maxCount = Math.max(2, ...topCollectors.map((p) => p.potmCount));
  const maxPlayersInBin = Math.max(1, ...frequencyBins.map((b) => b.playerCount));

  // D3 linear scale for top trophy collectors bar widths
  const barScale = useMemo(
    () => d3.scaleLinear().domain([0, maxCount]).range([0, 100]),
    [maxCount]
  );

  // D3 linear scale for frequency distribution column heights
  const histScale = useMemo(
    () => d3.scaleLinear().domain([0, maxPlayersInBin]).range([6, 132]),
    [maxPlayersInBin]
  );

  return (
    <section
      data-testid="potm-frequency-charts"
      className="grid grid-cols-1 xl:grid-cols-12 gap-5"
    >
      {/* Left: Top Trophy Collectors (Horizontal Bar Visualization via D3 scale) */}
      <div className="xl:col-span-7 unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-amber-600 dark:text-[#F5B800]">
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Trophy Acquisition Leaderboard</span>
            </div>
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white mt-0.5">
              Most 2026–27 Player of the Match Awards
            </h3>
          </div>
          <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
            Click multi-award winners (2+) to launch celebration
          </span>
        </div>

        {topCollectors.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
            No finished matches match the current league/search filter.
          </div>
        ) : (
          <div className="space-y-2.5">
            {topCollectors.map((p, idx) => {
              const tc = getNationalTeamColors(p.teamId);
              const widthPct = barScale(p.potmCount);
              const isHovered = hoveredLeaderKey === p.key;

              return (
                <div
                  key={p.key}
                  onMouseEnter={() => setHoveredLeaderKey(p.key)}
                  onMouseLeave={() => setHoveredLeaderKey(null)}
                  className={`rounded-xl border px-3 py-2 transition-colors ${
                    isHovered
                      ? 'border-amber-400/60 bg-amber-50/70 dark:bg-amber-500/10'
                      : 'border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-[#0b132b]/75'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-5 text-[11px] font-mono font-bold text-slate-400 tabular-nums shrink-0">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <NationCrest
                        code={p.teamCode}
                        name={p.teamName}
                        size="xs"
                        neonColor={tc.accent}
                        neonIntensity="soft"
                      />
                      <NationalFlag code={p.teamCode} name={p.teamName} shape="rect" size="xs" />
                      <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                        {p.playerName}
                      </span>
                      <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 shrink-0">
                        {p.teamCode} · Avg {p.avgRating.toFixed(1)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {p.isMultiAward && (
                        <button
                          type="button"
                          onClick={() => onCelebratePlayer(p)}
                          data-testid={`celebrate-leader-${p.key}`}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/50 text-[10px] font-mono font-bold text-amber-700 dark:text-amber-300 transition-colors cursor-pointer"
                        >
                          <Sparkles className="w-3 h-3" />
                          <span>Celebrate ×{p.potmCount}</span>
                        </button>
                      )}
                      <span className="font-mono text-xs font-extrabold text-slate-900 dark:text-amber-300 tabular-nums w-8 text-right">
                        {p.potmCount}×
                      </span>
                    </div>
                  </div>

                  <div className="mt-2 h-2 rounded-full bg-slate-200 dark:bg-[#141d3c] overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.max(10, widthPct)}%` }}
                      transition={{ duration: 0.45, delay: idx * 0.03 }}
                      className="h-full rounded-full"
                      style={{
                        background: p.isMultiAward
                          ? `linear-gradient(90deg, ${tc.accent}, #F5B800)`
                          : tc.accent,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Right: Trophy Acquisition Frequency Distribution (SVG D3 Vertical Histogram) */}
      <div className="xl:col-span-5 unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-5 flex flex-col justify-between space-y-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-blue-600 dark:text-sky-300">
            <Trophy className="w-3.5 h-3.5" />
            <span>Trophy Acquisition Frequency</span>
          </div>
          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white mt-0.5">
            Player Award Multiplicity Breakdown
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            Distribution of how frequently players capture 1, 2, 3, or 4+ POTM prism trophies across the tournament.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#091026] p-4">
          <div
            className="grid gap-3 items-end h-44 pt-4"
            style={{
              gridTemplateColumns: `repeat(${Math.max(1, frequencyBins.length)}, minmax(0, 1fr))`,
            }}
          >
            {frequencyBins.map((bin, idx) => {
              const barPx = histScale(bin.playerCount);
              const isMulti = bin.awardsPerPlayer >= 2;

              return (
                <div key={bin.bucket} className="flex flex-col items-center justify-end h-full gap-1.5">
                  <span className="font-mono text-xs font-extrabold text-slate-900 dark:text-white tabular-nums">
                    {bin.playerCount}
                  </span>
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: `${barPx}px` }}
                    transition={{ duration: 0.45, delay: idx * 0.06 }}
                    className={`w-full max-w-[56px] rounded-t-lg border border-b-0 ${
                      isMulti
                        ? 'bg-gradient-to-t from-[#2B8CE5] via-[#60A5FA] to-[#F5B800] border-amber-300/60 shadow-[0_0_16px_rgba(245,184,0,0.28)]'
                        : 'bg-gradient-to-t from-slate-400 to-sky-500 dark:from-[#1f2e5d] dark:to-[#2B8CE5] border-sky-400/40'
                    }`}
                  />
                  <div className="text-center pt-1 border-t border-slate-200 dark:border-white/10 w-full">
                    <div className="text-[10px] font-bold text-slate-800 dark:text-slate-200">
                      {bin.bucket}
                    </div>
                    <div className="text-[9px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      {bin.totalTrophies} awards
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 flex items-center justify-between pt-1">
          <span>Model-derived from official goalscorers</span>
          <span className="text-amber-600 dark:text-amber-300 font-bold">
            {leaders.filter((p) => p.isMultiAward).length} repeat winners
          </span>
        </div>
      </div>
    </section>
  );
};

export const PlayerOfTheMatchDashboard: React.FC<PlayerOfTheMatchDashboardProps> = ({
  fixtures,
  players,
  teams,
  leagueFilter,
  search,
  onSelectNation,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [selectedTeamId, setSelectedTeamId] = useState<string>('all');
  const [celebratingPlayer, setCelebratingPlayer] = useState<PlayerPotmSummary | null>(null);
  const [celebrationBurstKey, setCelebrationBurstKey] = useState(0);

  const dashboard = useMemo(
    () => buildPotmDashboardData(fixtures, players),
    [fixtures, players]
  );

  const filteredLeaders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return dashboard.playerLeaders.filter((p) => {
      if (leagueFilter !== 'ALL' && p.league !== leagueFilter) return false;
      if (selectedTeamId !== 'all' && p.teamId !== selectedTeamId) return false;
      if (q) {
        const hay = `${p.playerName} ${p.teamName} ${p.teamCode} ${p.club}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [dashboard.playerLeaders, leagueFilter, selectedTeamId, search]);

  const filteredTeamHistories = useMemo(() => {
    const q = search.trim().toLowerCase();
    return dashboard.teamHistories.filter((th) => {
      if (leagueFilter !== 'ALL' && th.league !== leagueFilter) return false;
      if (selectedTeamId !== 'all' && th.teamId !== selectedTeamId) return false;
      if (q) {
        const matchesTeam =
          th.teamName.toLowerCase().includes(q) || th.teamCode.toLowerCase().includes(q);
        const matchesWinner = th.awards.some((a) => a.playerName.toLowerCase().includes(q));
        const matchesHist = th.historicalFinalsAwards.some((h) =>
          h.playerName.toLowerCase().includes(q)
        );
        if (!matchesTeam && !matchesWinner && !matchesHist) return false;
      }
      return th.totalAwards > 0 || th.historicalFinalsAwards.length > 0;
    });
  }, [dashboard.teamHistories, leagueFilter, selectedTeamId, search]);

  const filteredBins = useMemo<TrophyFrequencyBin[]>(() => {
    const counts = new Map<number, number>();
    for (const p of filteredLeaders) {
      const cap = p.potmCount >= 4 ? 4 : p.potmCount;
      counts.set(cap, (counts.get(cap) ?? 0) + 1);
    }
    return [1, 2, 3, 4]
      .filter((n) => (counts.get(n) ?? 0) > 0 || n <= 3)
      .map((n) => ({
        bucket: n === 4 ? '4+ Trophies' : n === 1 ? '1 Trophy' : `${n} Trophies`,
        awardsPerPlayer: n,
        playerCount: counts.get(n) ?? 0,
        totalTrophies: filteredLeaders
          .filter((p) => (n === 4 ? p.potmCount >= 4 : p.potmCount === n))
          .reduce((acc, p) => acc + p.potmCount, 0),
      }));
  }, [filteredLeaders]);

  const topMultiWinner =
    filteredLeaders.find((p) => p.isMultiAward) ?? dashboard.multiAwardWinners[0] ?? null;

  const openCelebration = (player: PlayerPotmSummary) => {
    setCelebratingPlayer(player);
    setCelebrationBurstKey((k) => k + 1);
  };

  return (
    <div data-testid="potm-dashboard" className="space-y-6">
      {/* 1. Official POTM Prism Trophy Showcase + KPI Strip */}
      <section className="relative rounded-2xl overflow-hidden border border-amber-400/35 bg-[#0d1532] text-white shadow-xl">
        <div
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 18% 20%, rgba(245,184,0,0.45), transparent 50%), radial-gradient(circle at 85% 80%, rgba(43,140,229,0.45), transparent 50%)',
          }}
        />
        <div className="relative p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Official Trophy Photo Frame */}
          <div className="lg:col-span-3 flex items-center gap-4">
            <div className="w-24 h-36 sm:w-28 sm:h-40 rounded-2xl overflow-hidden border-2 border-amber-300/60 shadow-[0_10px_30px_rgba(245,184,0,0.32)] bg-[#080d20] shrink-0">
              <img
                src={POTM_TROPHY_IMAGE}
                alt="UEFA Nations League Player of the Match Trophy"
                className="w-full h-full object-cover object-center"
              />
            </div>
            <div className="space-y-1.5 lg:hidden">
              <div className="text-[11px] font-mono uppercase tracking-widest text-amber-300">
                Official POTM Award
              </div>
              <h2 className="font-display text-2xl font-extrabold uppercase tracking-wide">
                Player of the Match Hub
              </h2>
            </div>
          </div>

          {/* Center Summary & Multi-Award Spotlight CTA */}
          <div className="lg:col-span-5 space-y-3">
            <div className="hidden lg:flex items-center gap-2 text-[11px] font-mono font-bold uppercase tracking-widest text-amber-300">
              <Trophy className="w-3.5 h-3.5" />
              <span>UEFA Nations League · Player of the Match Honour Roll</span>
            </div>
            <h2 className="hidden lg:block font-display text-2xl sm:text-3xl font-extrabold text-white leading-tight">
              Trophy Acquisition &amp; Team POTM History
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Combines the official 2019–2025 UEFA Nations League Finals MVP archive with{' '}
              <strong className="text-amber-300">simulated 2026–27 match POTM selections</strong>{' '}
              derived consistently from verified goalscorers and fixture outcomes.
            </p>

            <div className="grid grid-cols-3 gap-2.5 pt-1 font-mono tabular-nums">
              <div className="rounded-xl bg-white/8 border border-white/12 px-3 py-2">
                <div className="text-[9px] text-slate-300 uppercase">Finished POTMs</div>
                <div className="text-lg font-extrabold text-white">
                  {dashboard.matchAwards.length}
                </div>
              </div>
              <div className="rounded-xl bg-white/8 border border-white/12 px-3 py-2">
                <div className="text-[9px] text-slate-300 uppercase">Multi-Winners (2+)</div>
                <div className="text-lg font-extrabold text-[#F5B800]">
                  {dashboard.multiAwardWinners.length}
                </div>
              </div>
              <div className="rounded-xl bg-white/8 border border-white/12 px-3 py-2">
                <div className="text-[9px] text-slate-300 uppercase">Leader Count</div>
                <div className="text-lg font-extrabold text-sky-300">
                  {dashboard.playerLeaders[0]?.potmCount ?? 0}×
                </div>
              </div>
            </div>

            {topMultiWinner && (
              <div className="pt-1">
                <button
                  type="button"
                  data-testid="launch-potm-celebration-btn"
                  onClick={() => openCelebration(topMultiWinner)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#F5B800] to-[#ffd24d] text-[#091026] font-bold text-xs shadow-lg hover:brightness-105 transition-all cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>
                    Celebrate Multi-Award Leader: {topMultiWinner.playerName} (×{topMultiWinner.potmCount})
                  </span>
                </button>
              </div>
            )}
          </div>

          {/* Right: Official Historical Finals POTM & MVP Roll (2019–2025) */}
          <div className="lg:col-span-4 rounded-xl bg-[#0a1026]/90 border border-white/12 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider">
              <span className="text-sky-300 font-bold">Official Finals POTM &amp; MVP Roll</span>
              <span className="text-emerald-300">2019–2025</span>
            </div>
            <div className="space-y-2">
              {HISTORICAL_UNL_FINALS_POTM.map((hist) => (
                <button
                  key={hist.id}
                  type="button"
                  onClick={() => onSelectNation(hist.finalPotmTeamId)}
                  className="w-full flex items-center justify-between gap-2.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] border border-white/8 px-2.5 py-2 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <PersonPortrait
                      name={hist.finalPotmPlayerName}
                      teamId={hist.finalPotmTeamId}
                      size="xs"
                      shape="circle"
                      roleLabel="POTM"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">
                        {hist.finalPotmPlayerName}
                        <span className="text-[10px] font-mono text-amber-300 ml-1.5">
                          ({hist.finalPotmTeamCode})
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 truncate">
                        {hist.edition} · {hist.finalDate} · {hist.hostCity}
                      </div>
                      {hist.playerName !== hist.finalPotmPlayerName && (
                        <div className="text-[10px] text-sky-300/90 truncate">
                          Finals MVP: {hist.playerName}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <NationalFlag
                      code={hist.finalPotmTeamCode}
                      name={hist.finalPotmTeamCode}
                      shape="rect"
                      size="xs"
                    />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Multi-Award Winner Spotlight Strip */}
      {dashboard.multiAwardWinners.length > 0 && (
        <section className="unl-glass rounded-2xl border border-amber-400/30 p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Flame className="w-4 h-4 text-amber-500 dark:text-[#F5B800]" />
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Multi-Award POTM Winners (2+ Trophies)
              </h3>
            </div>
            <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
              Select any card to trigger trophy celebration overlay
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {filteredLeaders
              .filter((p) => p.isMultiAward)
              .slice(0, 8)
              .map((winner) => {
                const tc = getNationalTeamColors(winner.teamId);
                return (
                  <motion.button
                    key={winner.key}
                    type="button"
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.99 }}
                    onClick={() => openCelebration(winner)}
                    data-testid={`multi-potm-card-${winner.key}`}
                    className="text-left rounded-xl border border-amber-400/35 bg-white dark:bg-[#111936] p-3.5 hover:border-amber-400 transition-colors cursor-pointer space-y-2.5 shadow-sm"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="rounded-xl p-0.5 border border-amber-300/40 shrink-0"
                        style={{ boxShadow: `0 0 16px ${tc.accent}44` }}
                      >
                        <PersonPortrait name={winner.playerName} teamId={winner.teamId} size="sm" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                            {winner.playerName}
                          </span>
                          <span className="font-mono text-xs font-black text-amber-600 dark:text-[#F5B800] shrink-0">
                            ×{winner.potmCount}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                          <NationCrest
                            code={winner.teamCode}
                            name={winner.teamName}
                            size="xs"
                            neonColor={tc.accent}
                            neonIntensity="soft"
                          />
                          <span className="truncate font-medium">{winner.teamName}</span>
                        </div>
                      </div>
                      <div className="w-10 h-10 rounded-xl bg-[#10162b] border border-white/15 flex items-center justify-center p-1 shrink-0">
                        <NationCrest
                          code={winner.teamCode}
                          name={winner.teamName}
                          size="sm"
                          neonColor={tc.accent}
                          neonIntensity="vivid"
                        />
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200 dark:border-white/10">
                      <span>Avg Rating {winner.avgRating.toFixed(1)}</span>
                      <span className="text-amber-600 dark:text-amber-300 font-bold inline-flex items-center gap-1">
                        <Sparkles className="w-3 h-3" /> Celebrate
                      </span>
                    </div>
                  </motion.button>
                );
              })}
          </div>
        </section>
      )}

      {/* 3. Trophy Acquisition Frequency Visualizations */}
      <TrophyAcquisitionCharts
        leaders={filteredLeaders}
        frequencyBins={filteredBins}
        onCelebratePlayer={openCelebration}
      />

      {/* 4. Historical & 2026–27 POTM Winners Per Team */}
      <section className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-blue-600 dark:text-sky-300">
              <Award className="w-3.5 h-3.5" />
              <span>Team-by-Team Archive</span>
            </div>
            <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white mt-0.5">
              POTM Winners Per National Team ({filteredTeamHistories.length} Nations)
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="potm-team-filter" className="text-xs font-mono text-slate-500 dark:text-slate-400">
              Team:
            </label>
            <select
              id="potm-team-filter"
              value={selectedTeamId}
              onChange={(e) => setSelectedTeamId(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-[#0a1024] border border-slate-300 dark:border-white/15 text-xs font-semibold text-slate-900 dark:text-white"
            >
              <option value="all">All Nations</option>
              {teams
                .filter((t) => (leagueFilter === 'ALL' ? true : t.league === leagueFilter))
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.code})
                  </option>
                ))}
            </select>
          </div>
        </div>

        {filteredTeamHistories.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
            No POTM team records match your filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredTeamHistories.map((th) => {
              const team = TEAM_BY_ID.get(th.teamId);
              const tc = getNationalTeamColors(th.teamId);

              return (
                <div
                  key={th.teamId}
                  data-testid={`team-potm-card-${th.teamId}`}
                  className="rounded-2xl border border-slate-200 dark:border-white/12 bg-white dark:bg-[#111936] overflow-hidden flex flex-col"
                >
                  <div className="h-1 w-full" style={{ backgroundColor: tc.accent }} />
                  <div className="p-4 space-y-3 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectNation(th.teamId)}
                        className="flex items-center gap-3 text-left group cursor-pointer min-w-0"
                      >
                        <div
                          className="w-11 h-11 rounded-xl bg-[#10162b] border border-white/15 flex items-center justify-center p-1.5 shrink-0"
                          style={{ boxShadow: `0 0 14px ${tc.accent}33` }}
                        >
                          <NationCrest
                            code={th.teamCode}
                            name={th.teamName}
                            size="sm"
                            neonColor={tc.accent}
                            neonIntensity="vivid"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <NationalFlag code={th.teamCode} name={th.teamName} shape="rect" size="xs" />
                            <span className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-sky-300 truncate">
                              {th.teamName}
                            </span>
                          </div>
                          <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                            League {th.league} · Group {th.group}
                          </div>
                        </div>
                      </button>

                      <div className="text-right font-mono shrink-0">
                        <div className="text-sm font-extrabold text-amber-600 dark:text-[#F5B800] tabular-nums">
                          {th.totalAwards} {th.totalAwards === 1 ? 'POTM' : 'POTMs'}
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400">
                          {th.uniqueWinnersCount} players
                        </div>
                      </div>
                    </div>

                    {/* Official Finals Historical Note if Portugal or Spain */}
                    {th.historicalFinalsAwards.length > 0 && (
                      <div className="rounded-lg bg-amber-50 dark:bg-amber-500/10 border border-amber-300/60 dark:border-amber-400/30 px-2.5 py-2 space-y-1">
                        <div className="text-[9px] font-mono font-bold uppercase text-amber-700 dark:text-amber-300">
                          Official Finals Player of the Tournament
                        </div>
                        {th.historicalFinalsAwards.map((ha) => (
                          <div key={ha.id} className="text-[11px] text-slate-800 dark:text-slate-100 flex items-center justify-between gap-2">
                            <span className="font-bold">{ha.playerName}</span>
                            <span className="font-mono text-[10px] text-slate-500 dark:text-slate-300">
                              {ha.year} ({ha.hostCity})
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* 2026–27 Simulated Match POTM Log */}
                    <div className="space-y-1.5">
                      {th.awards.length === 0 ? (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 italic">
                          {team?.name ?? th.teamName} has no 2026–27 finished match POTMs yet.
                        </div>
                      ) : (
                        th.awards.map((award) => {
                          const playerSummary = dashboard.playerLeaders.find(
                            (pl) =>
                              pl.teamId === award.winnerTeamId &&
                              pl.playerName.toLowerCase() === award.playerName.toLowerCase()
                          );
                          return (
                            <div
                              key={award.fixtureId}
                              className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 dark:bg-[#0b132b] border border-slate-200/80 dark:border-white/8 px-2.5 py-1.5 text-xs"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-semibold text-slate-900 dark:text-white truncate">
                                    {award.playerName}
                                  </span>
                                  {playerSummary?.isMultiAward && (
                                    <button
                                      type="button"
                                      onClick={() => openCelebration(playerSummary)}
                                      className="font-mono text-[9px] font-bold text-amber-600 dark:text-[#F5B800] hover:underline cursor-pointer shrink-0"
                                      title="Open multi-award celebration"
                                    >
                                      ×{playerSummary.potmCount}
                                    </button>
                                  )}
                                </div>
                                <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                                  MD{award.matchday} · {award.scoreLine} vs {award.opponentTeamCode}
                                </div>
                              </div>
                              <span className="font-mono text-[11px] font-bold text-amber-600 dark:text-amber-300 tabular-nums shrink-0">
                                {award.rating}
                              </span>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 5. Multi-Award Celebratory Animation Overlay */}
      <AnimatePresence>
        {celebratingPlayer && (
          <motion.div
            key="potm-celebration-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCelebratingPlayer(null)}
            data-testid="potm-celebration-overlay"
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4"
          >
            <motion.div
              key={`${celebratingPlayer.key}-${celebrationBurstKey}`}
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.88, y: 20 }}
              animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 12 }}
              transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-2xl rounded-3xl overflow-hidden border-2 border-amber-400/60 bg-[#0b132b] text-white shadow-[0_24px_80px_rgba(245,184,0,0.35)]"
            >
              {/* Animated Radial Shimmer & Particle Bursts */}
              {!prefersReducedMotion && (
                <div className="absolute inset-0 pointer-events-none overflow-hidden">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 16, repeat: Infinity, ease: 'linear' }}
                    className="absolute -inset-24 opacity-25"
                    style={{
                      background:
                        'conic-gradient(from 0deg, transparent 0deg, rgba(245,184,0,0.6) 40deg, transparent 80deg, rgba(43,140,229,0.5) 180deg, transparent 220deg)',
                    }}
                  />
                  {[...Array(14)].map((_, idx) => {
                    const angle = (idx / 14) * Math.PI * 2;
                    const dist = 120 + (idx % 3) * 45;
                    return (
                      <motion.span
                        key={idx}
                        initial={{ opacity: 0.95, x: 0, y: 0, scale: 0.4 }}
                        animate={{
                          opacity: [0.95, 1, 0],
                          x: Math.cos(angle) * dist,
                          y: Math.sin(angle) * dist,
                          scale: [0.4, 1.1, 0.2],
                        }}
                        transition={{ duration: 1.4, delay: (idx % 4) * 0.06, ease: 'easeOut' }}
                        className="absolute left-1/2 top-1/3 w-2 h-2 rounded-full"
                        style={{
                          backgroundColor: idx % 2 === 0 ? '#F5B800' : '#38BDF8',
                        }}
                      />
                    );
                  })}
                </div>
              )}

              <div className="relative p-6 sm:p-7 space-y-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="inline-flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-widest text-amber-300">
                    <Sparkles className="w-4 h-4" />
                    <span>Multi-Award POTM Celebration</span>
                  </div>
                  <button
                    type="button"
                    aria-label="Close POTM celebration overlay"
                    onClick={() => setCelebratingPlayer(null)}
                    className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-5">
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="relative">
                      <div className="p-1 rounded-2xl border-2 border-amber-300/70 shadow-[0_0_28px_rgba(245,184,0,0.45)]">
                        <PersonPortrait
                          name={celebratingPlayer.playerName}
                          teamId={celebratingPlayer.teamId}
                          size="lg"
                        />
                      </div>
                      <div className="absolute -bottom-2 -right-2 w-10 h-10 rounded-xl bg-[#0b132b] border border-amber-300/60 flex items-center justify-center p-1 shadow-lg">
                        <NationCrest
                          code={celebratingPlayer.teamCode}
                          name={celebratingPlayer.teamName}
                          size="sm"
                          neonColor={getNationalTeamColors(celebratingPlayer.teamId).accent}
                          neonIntensity="max"
                        />
                      </div>
                    </div>

                    <motion.div
                      initial={prefersReducedMotion ? undefined : { rotate: -8, scale: 0.85 }}
                      animate={prefersReducedMotion ? undefined : { rotate: 0, scale: 1 }}
                      transition={{ duration: 0.45, ease: 'easeOut' }}
                      className="w-16 h-24 rounded-xl overflow-hidden border border-amber-300/60 shadow-[0_8px_24px_rgba(245,184,0,0.4)] bg-[#080d20]"
                    >
                      <img
                        src={POTM_TROPHY_IMAGE}
                        alt="Player of the Match Prism Trophy"
                        className="w-full h-full object-cover object-center"
                      />
                    </motion.div>
                  </div>

                  <div className="space-y-2 text-center sm:text-left min-w-0 flex-1">
                    <div className="font-mono text-xs font-extrabold uppercase tracking-widest text-[#F5B800]">
                      {celebratingPlayer.potmCount}× Player of the Match Winner
                    </div>
                    <h3 className="font-display text-3xl font-black uppercase tracking-wide text-white truncate">
                      {celebratingPlayer.playerName}
                    </h3>
                    <p className="text-xs text-slate-300 inline-flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                      <NationalFlag code={celebratingPlayer.teamCode} name={celebratingPlayer.teamName} shape="rect" size="xs" />
                      <span>
                        {celebratingPlayer.teamName} · {celebratingPlayer.club} · Avg Rating{' '}
                        <strong className="text-amber-300 font-mono">
                          {celebratingPlayer.avgRating.toFixed(2)}
                        </strong>
                      </span>
                    </p>
                    <div className="flex flex-wrap justify-center sm:justify-start gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setCelebrationBurstKey((k) => k + 1)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 border border-amber-300/50 text-xs font-semibold text-amber-200 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Replay Celebration</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectNation(celebratingPlayer.teamId);
                          setCelebratingPlayer(null);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/50 text-xs font-semibold text-sky-200 cursor-pointer"
                      >
                        <span>Open {celebratingPlayer.teamCode} Dossier</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Match Trophy Breakdown */}
                <div className="space-y-2 pt-2 border-t border-white/12">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-slate-300">
                    Awarded Fixtures Breakdown (Simulated 2026–27 Match POTMs)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                    {celebratingPlayer.matches.map((m) => (
                      <div
                        key={m.fixtureId}
                        className="rounded-xl bg-white/8 border border-white/12 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-white truncate">
                            MD{m.matchday} · {m.winnerTeamCode} {m.scoreLine} vs {m.opponentTeamCode}
                          </div>
                          <div className="text-[10px] text-slate-300 truncate">{m.date}</div>
                        </div>
                        <div className="text-right font-mono shrink-0">
                          <div className="text-amber-300 font-extrabold">{m.rating}</div>
                          <div className="text-[10px] text-emerald-300">
                            {m.goalsInMatch}G · {m.assistsInMatch}A
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
