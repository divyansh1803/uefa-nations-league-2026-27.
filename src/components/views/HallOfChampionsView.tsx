import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Award,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Crown,
  MapPin,
  Search,
  Trophy,
  Users,
} from 'lucide-react';
import { HistoricalEdition, NationalTeam } from '../../types/competition';
import { HISTORICAL_EDITIONS } from '../../data/history';
import { TEAM_BY_ID } from '../../data/nationalTeams';
import { getNationalTeamColors } from '../../data/nationalTeamColors';
import { NationalFlag } from '../shared/NationalFlag';
import { NationCrest } from '../shared/NationCrest';
import { MosaicRibbonBar, NationsLeagueLogo } from '../shared/NationsBrand';

interface HallOfChampionsViewProps {
  teams: NationalTeam[];
  onSelectNation: (teamId: string) => void;
}

type DecadeFilter = 'ALL' | '2010s' | '2020s';

function formatEditionSlash(edition: string): string {
  return edition.replace('–', '/');
}

function getEditionDecade(edition: string): '2010s' | '2020s' {
  return edition.startsWith('201') ? '2010s' : '2020s';
}

export const HallOfChampionsView: React.FC<HallOfChampionsViewProps> = ({
  teams: _teams,
  onSelectNation,
}) => {
  const completedEditions = useMemo(
    () => HISTORICAL_EDITIONS.filter((ed) => ed.status === 'completed'),
    []
  );
  const ongoingEdition = useMemo(
    () => HISTORICAL_EDITIONS.find((ed) => ed.status === 'ongoing') ?? null,
    []
  );

  const [nationFilter, setNationFilter] = useState<string>('ALL');
  const [decadeFilter, setDecadeFilter] = useState<DecadeFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEditionId, setSelectedEditionId] = useState<string>(
    completedEditions[0]?.edition ?? '2018–19'
  );

  const titleCountsByTeam = useMemo(() => {
    const counts = new Map<string, number>();
    for (const ed of completedEditions) {
      const code = ed.championCode.toUpperCase();
      counts.set(code, (counts.get(code) ?? 0) + 1);
    }
    return counts;
  }, [completedEditions]);

  const leaderboard = useMemo(() => {
    const map = new Map<
      string,
      {
        teamId: string;
        code: string;
        name: string;
        titles: number;
        editions: string[];
        runnerUpCount: number;
      }
    >();

    for (const ed of completedEditions) {
      const champCode = ed.championCode.toUpperCase();
      const champId = champCode.toLowerCase();
      const existing = map.get(champCode) ?? {
        teamId: champId,
        code: champCode,
        name: ed.champion,
        titles: 0,
        editions: [],
        runnerUpCount: 0,
      };
      existing.titles += 1;
      existing.editions.push(formatEditionSlash(ed.edition));
      map.set(champCode, existing);
    }

    for (const ed of completedEditions) {
      const ruCode = ed.runnerUpCode.toUpperCase();
      const rec = map.get(ruCode);
      if (rec) rec.runnerUpCount += 1;
    }

    return Array.from(map.values()).sort(
      (a, b) => b.titles - a.titles || b.runnerUpCount - a.runnerUpCount || a.name.localeCompare(b.name)
    );
  }, [completedEditions]);

  const championNationsList = useMemo(
    () =>
      leaderboard.map((item) => ({
        code: item.code,
        name: item.name,
        titles: item.titles,
      })),
    [leaderboard]
  );

  const filteredEditions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return completedEditions
      .filter((ed) => (nationFilter === 'ALL' ? true : ed.championCode.toUpperCase() === nationFilter))
      .filter((ed) => (decadeFilter === 'ALL' ? true : getEditionDecade(ed.edition) === decadeFilter))
      .filter((ed) => {
        if (!q) return true;
        return (
          ed.edition.toLowerCase().includes(q) ||
          formatEditionSlash(ed.edition).toLowerCase().includes(q) ||
          ed.champion.toLowerCase().includes(q) ||
          ed.runnerUp.toLowerCase().includes(q) ||
          ed.finalsHost.toLowerCase().includes(q) ||
          ed.finalVenue.toLowerCase().includes(q) ||
          ed.winningCoach.toLowerCase().includes(q) ||
          ed.winningCaptain.toLowerCase().includes(q)
        );
      });
  }, [completedEditions, nationFilter, decadeFilter, searchQuery]);

  const activeEdition: HistoricalEdition | undefined = useMemo(
    () =>
      filteredEditions.find((e) => e.edition === selectedEditionId) ??
      filteredEditions[0] ??
      completedEditions[0],
    [filteredEditions, selectedEditionId, completedEditions]
  );

  const activeIndex = useMemo(
    () =>
      activeEdition
        ? filteredEditions.findIndex((e) => e.edition === activeEdition.edition)
        : -1,
    [filteredEditions, activeEdition]
  );

  const handleStepEdition = (delta: -1 | 1) => {
    if (filteredEditions.length === 0) return;
    const base = activeIndex >= 0 ? activeIndex : 0;
    const next = (base + delta + filteredEditions.length) % filteredEditions.length;
    setSelectedEditionId(filteredEditions[next].edition);
  };

  const activeChampTeamId = activeEdition?.championCode.toLowerCase() ?? 'por';
  const activeChampTeam = TEAM_BY_ID.get(activeChampTeamId);
  const activeChampColors = getNationalTeamColors(activeChampTeamId);
  const activeRunnerUpTeamId = activeEdition?.runnerUpCode.toLowerCase() ?? 'ned';

  return (
    <div data-testid="hall-of-champions-view" className="space-y-6">
      {/* Header & Interactive Controls */}
      <section className="unl-glass rounded-2xl border border-slate-200 dark:border-sky-400/25 p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2.5">
              <Crown className="w-5 h-5 shrink-0 text-amber-500 dark:text-[#F5B800]" />
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight">
                HALL OF CHAMPIONS
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
              The Legacy of European International Football — Verified archive of all{' '}
              <span className="font-mono font-semibold text-slate-900 dark:text-white">
                {completedEditions.length}
              </span>{' '}
              completed UEFA Nations League editions (2018/19 – 2024/25).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="champions-prev-btn"
              onClick={() => handleStepEdition(-1)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-[#0a1024] border border-slate-300 dark:border-white/15 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-blue-500 dark:hover:border-sky-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ChevronLeft className="w-4 h-4 shrink-0" />
              <span>Previous Edition</span>
            </button>
            <button
              type="button"
              data-testid="champions-next-btn"
              onClick={() => handleStepEdition(1)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-[#0a1024] border border-slate-300 dark:border-white/15 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-blue-500 dark:hover:border-sky-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Next Edition</span>
              <ChevronRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>

        {/* Search, Nation Filter, Decade Filter */}
        <div className="pt-4 border-t border-slate-200 dark:border-white/10 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-500 dark:text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search champion, opponent, venue..."
                aria-label="Search historical champions archive"
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-100 dark:bg-[#0a1024] border border-slate-300 dark:border-white/15 text-xs text-slate-900 dark:text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500 dark:focus:border-sky-400"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setNationFilter('ALL')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                  nationFilter === 'ALL'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 dark:bg-[#0a1024] border border-slate-300 dark:border-white/12 text-slate-700 dark:text-slate-300'
                }`}
              >
                All Nations ({completedEditions.length})
              </button>
              {championNationsList.map((cn) => (
                <button
                  key={cn.code}
                  type="button"
                  onClick={() => setNationFilter(cn.code)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                    nationFilter === cn.code
                      ? 'bg-[#F5B800] text-[#091026]'
                      : 'bg-slate-100 dark:bg-[#0a1024] border border-slate-300 dark:border-white/12 text-slate-700 dark:text-slate-300 hover:border-blue-500'
                  }`}
                >
                  <NationalFlag code={cn.code} shape="diamond" size="xs" />
                  <span>{cn.name}</span>
                  <span className="font-mono tabular-nums opacity-80">({cn.titles})</span>
                </button>
              ))}
            </div>
          </div>

          <div className="inline-flex items-center self-start xl:self-auto gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 shrink-0">
            {(['ALL', '2010s', '2020s'] as const).map((dec) => (
              <button
                key={dec}
                type="button"
                onClick={() => setDecadeFilter(dec)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                  decadeFilter === dec
                    ? 'unl-active-tab text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {dec === 'ALL' ? 'All Eras' : dec}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Main Wall of Champions Graphic (Reference Image 2 Layout) */}
      <section className="relative rounded-2xl overflow-hidden border border-sky-400/35 bg-gradient-to-br from-[#040c3d] via-[#091c75] to-[#040c3a] shadow-[0_28px_70px_-24px_rgba(29,78,216,0.65)] flex">
        {/* Left Vertical Accent Strip matching Reference 2 */}
        <div className="hidden sm:flex w-[111px] shrink-0 bg-gradient-to-b from-[#1d4ed8] via-[#0284c7] to-[#1e40af] border-r border-sky-300/30 flex-col items-center justify-between py-6 select-none">
          <NationsLeagueLogo compact />
          <span
            className="font-display h-[252.363px] w-[27px] pt-[2px] text-[24px] leading-[21px] text-center font-extrabold tracking-[0.28em] text-white uppercase whitespace-nowrap"
            style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
          >
            HALL OF CHAMPIONS
          </span>
          <Trophy className="w-5 h-5 text-amber-300" />
        </div>

        {/* Main Wall Grid */}
        <div className="flex-1 min-w-0 p-5 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-white/15 pb-4">
            <div className="min-w-0">
              <div className="text-[11px] font-mono uppercase tracking-[0.25em] text-sky-300">
                UEFA NATIONS LEAGUE ARCHIVE · OFFICIAL ROLL OF HONOUR
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-white tracking-wide uppercase mt-1">
                HALL OF CHAMPIONS
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-sky-200 tabular-nums shrink-0">
              <span>{completedEditions.length} Completed Editions</span>
              <span aria-hidden="true">·</span>
              <span>Click any nation for match dossier</span>
            </div>
          </div>

          {filteredEditions.length === 0 ? (
            <div className="py-12 text-center space-y-3 text-slate-200">
              <p className="text-sm">No historical Nations League editions match your active filters.</p>
              <button
                type="button"
                onClick={() => {
                  setNationFilter('ALL');
                  setDecadeFilter('ALL');
                  setSearchQuery('');
                }}
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
              >
                Show All Completed Editions
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 items-stretch">
              {filteredEditions.map((ed) => {
                const isSelected = activeEdition?.edition === ed.edition;
                const champCode = ed.championCode.toUpperCase();
                const champId = champCode.toLowerCase();
                const champColors = getNationalTeamColors(champId);

                return (
                  <motion.button
                    key={ed.edition}
                    type="button"
                    data-testid={`champion-wall-card-${ed.edition}`}
                    whileHover={{ y: -4, scale: 1.015 }}
                    transition={{ duration: 0.16 }}
                    onClick={() => setSelectedEditionId(ed.edition)}
                    className={`min-w-0 h-full rounded-2xl p-5 flex flex-col items-center justify-between text-center gap-4 transition-all cursor-pointer border ${
                      isSelected
                        ? 'bg-[#0b237a]/95 border-[#F5B800] ring-2 ring-[#F5B800]/45 shadow-[0_0_32px_rgba(245,184,0,0.3)]'
                        : 'bg-[#040d3a]/70 border-white/10 hover:border-sky-300/50 hover:bg-[#071656]/80'
                    }`}
                  >
                    {/* Primary Visual: National Flag */}
                    <div className="py-2 flex items-center justify-center">
                      <NationalFlag
                        code={champCode}
                        name={ed.champion}
                        shape="diamond"
                        size="3xl"
                        neonColor={isSelected ? '#FACC15' : champColors.accent}
                      />
                    </div>

                    <div className="w-full min-w-0 space-y-1.5">
                      <div className="font-display text-3xl sm:text-4xl font-extrabold text-white tracking-tight tabular-nums leading-none">
                        {formatEditionSlash(ed.edition)}
                      </div>

                      {/* Secondary Logo paired next to Champion Nation Name */}
                      <div className="flex items-center justify-center gap-2 min-w-0 pt-0.5">
                        <NationCrest
                          code={champCode}
                          name={ed.champion}
                          size="xs"
                          showHalo={false}
                          showShadow={false}
                        />
                        <span className="font-display text-lg font-bold text-[#F5B800] uppercase tracking-wide truncate">
                          {ed.champion}
                        </span>
                      </div>

                      <div className="text-[11px] font-mono text-slate-300 tabular-nums">
                        vs {ed.runnerUp} · {ed.finalScore}
                      </div>
                      <div className="text-[11px] text-sky-300/90">
                        Host: {ed.finalsHost}
                      </div>
                    </div>
                  </motion.button>
                );
              })}

              {/* Future-Ready 2026/27 Architecture Slot (Never Fabricates Winner) */}
              {ongoingEdition && (
                <div
                  data-testid="champion-wall-upcoming-slot"
                  className="min-w-0 h-full rounded-2xl p-5 flex flex-col items-center justify-between text-center gap-4 border border-dashed border-sky-300/35 bg-[#040d3a]/40"
                >
                  <div className="py-2 flex items-center justify-center">
                    <div className="w-28 h-28 rounded-full border border-sky-300/30 bg-sky-500/10 flex items-center justify-center">
                      <Trophy className="w-11 h-11 text-sky-300/80" />
                    </div>
                  </div>
                  <div className="w-full min-w-0 space-y-1.5">
                    <div className="font-display text-3xl sm:text-4xl font-extrabold text-sky-200 tracking-tight tabular-nums leading-none">
                      {formatEditionSlash(ongoingEdition.edition)}
                    </div>
                    <div className="text-xs font-bold uppercase tracking-wider text-sky-300 pt-0.5">
                      Cycle In Progress
                    </div>
                    <div className="text-[11px] text-slate-300">
                      Finals: June 2027 · Winner Pending
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Bottom Split: Selected Champion Detail Panel + Championship Leaderboard */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Champion Detail Panel */}
        {activeEdition && (
          <AnimatePresence mode="wait">
            <motion.div
              key={activeEdition.edition}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              data-testid="champion-detail-panel"
              style={{ borderColor: activeChampColors.border }}
              className="lg:col-span-7 min-w-0 unl-glass rounded-2xl border overflow-hidden flex flex-col justify-between"
            >
              <div className="h-1.5 w-full" style={{ background: activeChampColors.gradient }} />
              <div className="p-5 sm:p-6 space-y-5 flex-1">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    {/* Primary Visual: Champion Flag */}
                    <div className="shrink-0 p-1">
                      <NationalFlag
                        code={activeEdition.championCode}
                        name={activeEdition.champion}
                        shape="diamond"
                        size="2xl"
                        neonColor={activeChampColors.accent}
                      />
                    </div>

                    <div className="min-w-0 space-y-1">
                      <div className="text-[11px] font-mono uppercase tracking-wider text-amber-600 dark:text-[#F5B800] font-bold">
                        {formatEditionSlash(activeEdition.edition)} UEFA Nations League Champion
                      </div>
                      <div className="flex items-center gap-2.5 flex-wrap min-w-0">
                        <h3 className="font-display text-3xl font-bold text-slate-900 dark:text-white leading-none">
                          {activeEdition.champion}
                        </h3>
                        {/* Secondary Logo */}
                        <NationCrest
                          code={activeEdition.championCode}
                          name={activeEdition.champion}
                          size="sm"
                          showHalo={false}
                          showShadow={false}
                        />
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-300 font-mono tabular-nums">
                        Historical Nations League Titles:{' '}
                        <strong className="text-slate-900 dark:text-white">
                          {titleCountsByTeam.get(activeEdition.championCode.toUpperCase()) ?? 1}
                        </strong>
                        {activeChampTeam ? ` · ${activeChampTeam.association}` : ''}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectNation(activeChampTeamId)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-[#0a1024] border border-slate-300 dark:border-white/15 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-blue-500 dark:hover:border-sky-400 transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
                  >
                    <span>Nation Dossier</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Final Match Summary */}
                <div className="rounded-xl bg-slate-50 dark:bg-[#081026] border border-slate-200 dark:border-white/10 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 shrink-0 text-blue-600 dark:text-sky-300" />
                      <span>{activeEdition.finalDate ?? activeEdition.years}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 shrink-0 text-blue-600 dark:text-sky-300" />
                      <span>{activeEdition.finalVenue}</span>
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-white/10">
                    <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                      <div className="inline-flex items-center gap-2">
                        <NationalFlag
                          code={activeEdition.championCode}
                          name={activeEdition.champion}
                          shape="diamond"
                          size="sm"
                        />
                        <span className="font-bold text-slate-900 dark:text-white">
                          {activeEdition.champion}
                        </span>
                        <NationCrest
                          code={activeEdition.championCode}
                          name={activeEdition.champion}
                          size="xs"
                          showHalo={false}
                          showShadow={false}
                        />
                      </div>

                      <span className="font-mono tabular-nums font-extrabold text-base px-2.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-[#F5B800]">
                        {activeEdition.finalScore}
                      </span>

                      <div className="inline-flex items-center gap-2">
                        <NationalFlag
                          code={activeEdition.runnerUpCode}
                          name={activeEdition.runnerUp}
                          shape="diamond"
                          size="sm"
                        />
                        <span className="font-semibold text-slate-700 dark:text-slate-200">
                          {activeEdition.runnerUp}
                        </span>
                        <NationCrest
                          code={activeEdition.runnerUpCode}
                          name={activeEdition.runnerUp}
                          size="xs"
                          showHalo={false}
                          showShadow={false}
                        />
                      </div>
                    </div>
                    <span className="text-xs font-mono text-slate-500 dark:text-slate-400 shrink-0">
                      Host: {activeEdition.finalsHost}
                    </span>
                  </div>

                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    {activeEdition.note}
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 min-w-0">
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">Winning Coach</div>
                    <div className="font-semibold text-slate-900 dark:text-white mt-0.5 truncate" title={activeEdition.winningCoach}>
                      {activeEdition.winningCoach}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 min-w-0">
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">Winning Captain</div>
                    <div className="font-semibold text-slate-900 dark:text-white mt-0.5 truncate" title={activeEdition.winningCaptain}>
                      {activeEdition.winningCaptain}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 min-w-0">
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">Final POTM</div>
                    <div className="font-semibold text-slate-900 dark:text-white mt-0.5 truncate" title={activeEdition.finalPotm?.playerName ?? '—'}>
                      {activeEdition.finalPotm?.playerName ?? '—'}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 min-w-0">
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">Attendance</div>
                    <div className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white mt-0.5">
                      {activeEdition.finalAttendance}
                    </div>
                  </div>
                </div>
              </div>
              <MosaicRibbonBar heightClass="h-1" />
            </motion.div>
          </AnimatePresence>
        )}

        {/* Championship Leaderboard */}
        <div
          data-testid="champions-leaderboard"
          className="lg:col-span-5 min-w-0 unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-5 sm:p-6 flex flex-col justify-between gap-4"
        >
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-white/10">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 shrink-0 text-amber-500 dark:text-[#F5B800]" />
                <h3 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                  Championship Leaderboard
                </h3>
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {completedEditions.length} Titles Awarded
              </span>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-white/10">
              {leaderboard.map((row, idx) => (
                <button
                  key={row.code}
                  type="button"
                  onClick={() => setNationFilter(nationFilter === row.code ? 'ALL' : row.code)}
                  className="w-full py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-white/[0.03] px-2.5 -mx-2.5 rounded-xl transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-5 shrink-0 font-mono tabular-nums text-xs font-bold text-slate-500 dark:text-slate-400">
                      #{idx + 1}
                    </span>
                    {/* Primary: Flag */}
                    <NationalFlag code={row.code} name={row.name} shape="diamond" size="md" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 font-bold text-sm text-slate-900 dark:text-white">
                        <span className="truncate">{row.name}</span>
                        {/* Secondary: Logo */}
                        <NationCrest
                          code={row.code}
                          name={row.name}
                          size="xs"
                          showHalo={false}
                          showShadow={false}
                        />
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums truncate">
                        Editions: {row.editions.join(' · ')}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="font-mono tabular-nums text-xl font-extrabold text-amber-600 dark:text-[#F5B800]">
                      {row.titles} {row.titles === 1 ? 'Title' : 'Titles'}
                    </div>
                    <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                      {row.runnerUpCount}× Runner-up
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 shrink-0 text-blue-600 dark:text-sky-300" />
              <span>Most successful nation: Portugal (2 titles)</span>
            </span>
            <button
              type="button"
              onClick={() => onSelectNation(activeRunnerUpTeamId)}
              className="text-blue-700 dark:text-sky-300 hover:underline font-semibold cursor-pointer"
            >
              Inspect {activeEdition?.runnerUp ?? 'Runner-up'} →
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};

