import React, { useMemo, useRef, useState } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import {
  Award,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Info,
  MapPin,
  Sparkles,
  Star,
  Trophy,
} from 'lucide-react';
import {
  HISTORICAL_EDITIONS,
  HistoricalFinalScorer,
  parseFinalGoalscorers,
} from '../../data/history';
import { getNationalTeamColors } from '../../data/nationalTeamColors';
import { TEAM_BY_ID } from '../../data/nationalTeams';
import { OFFICIAL_TROPHY_IMAGE } from '../../data/teamPhotos';
import { NationalTeam, SimulatedCycleTrophy } from '../../types/competition';
import { NationalFlag } from '../shared/NationalFlag';
import { PersonPortrait } from '../shared/PersonPortrait';
import { TrophyCabinet3D } from './TrophyCabinet3D';

interface ShelfTrophyItem {
  id: string;
  origin: 'official' | 'simulated';
  edition: string;
  dateLabel: string;
  venue: string;
  winnerId: string;
  winnerCode: string;
  winnerName: string;
  runnerUpId: string;
  runnerUpCode: string;
  runnerUpName: string;
  finalScore: string;
  finalScoreline: string;
  shootoutSummary: string;
  isShootout: boolean;
  shootoutScore?: string;
  goalscorers: HistoricalFinalScorer[];
  finalPotm?: {
    playerName: string;
    teamCode: string;
    teamId: string;
  };
  note: string;
}

const OFFICIAL_SHOOTOUT_BREAKDOWNS: Record<
  string,
  { shootoutScore?: string; shootoutSummary: string; isShootout: boolean }
> = {
  '2018–19': {
    isShootout: false,
    shootoutSummary: 'Decided in 90 minutes (No penalty shootout · Guedes 60\')',
  },
  '2020–21': {
    isShootout: false,
    shootoutSummary: 'Decided in 90 minutes (No penalty shootout · Mbappé 80\' winner)',
  },
  '2022–23': {
    isShootout: true,
    shootoutScore: '5–4 pens',
    shootoutSummary:
      'After 0–0 a.e.t., Spain won 5–4 on penalties (Carvajal Panenka decisive kick)',
  },
  '2024–25': {
    isShootout: true,
    shootoutScore: '5–3 pens',
    shootoutSummary:
      'After 2–2 a.e.t., Portugal won 5–3 on penalties (Diogo Costa saved Morata\'s kick; Neves winner)',
  },
};

interface NationHistoryTrophyShelfProps {
  activeTeam: NationalTeam;
  simulatedCycleTrophies: SimulatedCycleTrophy[];
  onSelectNation: (teamId: string) => void;
  onSimulateCycle?: () => void;
}

export const NationHistoryTrophyShelf: React.FC<NationHistoryTrophyShelfProps> = ({
  activeTeam,
  simulatedCycleTrophies,
  onSelectNation,
  onSimulateCycle,
}) => {
  const [shelfScope, setShelfScope] = useState<'all' | 'active'>('all');
  const [shelfSort, setShelfSort] = useState<'chronological' | 'latest' | 'shootouts'>('chronological');
  const [hoveredTrophyId, setHoveredTrophyId] = useState<string | null>(null);
  const [pinnedTrophyId, setPinnedTrophyId] = useState<string | null>(null);
  const shelfScrollRef = useRef<HTMLDivElement>(null);

  const allTrophies = useMemo<ShelfTrophyItem[]>(() => {
    const officialItems: ShelfTrophyItem[] = HISTORICAL_EDITIONS.filter(
      (ed) => ed.status === 'completed'
    ).map((ed) => {
      const winnerId = ed.championCode.toLowerCase();
      const runnerUpId = ed.runnerUpCode.toLowerCase();
      const shootoutMeta = OFFICIAL_SHOOTOUT_BREAKDOWNS[ed.edition] ?? {
        isShootout: false,
        shootoutSummary: 'Decided in normal time',
      };
      return {
        id: `official-${ed.edition}`,
        origin: 'official',
        edition: ed.edition,
        dateLabel: ed.finalDate ?? ed.years,
        venue: ed.finalVenue,
        winnerId,
        winnerCode: ed.championCode,
        winnerName: ed.champion,
        runnerUpId,
        runnerUpCode: ed.runnerUpCode,
        runnerUpName: ed.runnerUp,
        finalScore: ed.finalScore,
        finalScoreline: ed.finalScoreline ?? `${ed.champion} ${ed.finalScore} ${ed.runnerUp}`,
        shootoutSummary: shootoutMeta.shootoutSummary,
        isShootout: shootoutMeta.isShootout,
        shootoutScore: shootoutMeta.shootoutScore,
        goalscorers: parseFinalGoalscorers(ed.finalGoalscorers),
        finalPotm: ed.finalPotm,
        note: ed.note,
      };
    });

    const simItems: ShelfTrophyItem[] = simulatedCycleTrophies.map((sim) => ({
      id: sim.id,
      origin: 'simulated',
      edition: sim.edition,
      dateLabel: sim.dateLabel,
      venue: sim.venue,
      winnerId: sim.winnerId,
      winnerCode: sim.winnerCode,
      winnerName: sim.winnerName,
      runnerUpId: sim.runnerUpId,
      runnerUpCode: sim.runnerUpCode,
      runnerUpName: sim.runnerUpName,
      finalScore: sim.shootoutScore ? `${sim.regularScore} (${sim.shootoutScore})` : sim.regularScore,
      finalScoreline: sim.finalScoreline,
      shootoutSummary: sim.shootoutSummary,
      isShootout: sim.decidedBy === 'penalties',
      shootoutScore: sim.shootoutScore,
      goalscorers: [],
      finalPotm: {
        playerName: sim.finalPotmName,
        teamCode: sim.winnerCode,
        teamId: sim.winnerId,
      },
      note: `Simulated Cycle #${sim.cycleNumber} (${sim.scenarioTitle}).`,
    }));

    return [...officialItems, ...simItems];
  }, [simulatedCycleTrophies]);

  const activeTeamTrophies = useMemo(
    () => allTrophies.filter((t) => t.winnerId === activeTeam.id),
    [allTrophies, activeTeam.id]
  );

  const visibleTrophies = useMemo(() => {
    const scoped = shelfScope === 'active' ? activeTeamTrophies : allTrophies;
    if (shelfSort === 'latest') {
      return [...scoped].reverse();
    }
    if (shelfSort === 'shootouts') {
      return [...scoped].sort((a, b) => Number(b.isShootout) - Number(a.isShootout));
    }
    return scoped;
  }, [shelfScope, shelfSort, activeTeamTrophies, allTrophies]);

  const inspectedTrophy = useMemo(() => {
    const targetId = hoveredTrophyId ?? pinnedTrophyId;
    if (targetId) {
      const found = visibleTrophies.find((t) => t.id === targetId);
      if (found) return found;
    }
    return (
      visibleTrophies.find((t) => t.winnerId === activeTeam.id) ??
      visibleTrophies[visibleTrophies.length - 1] ??
      null
    );
  }, [hoveredTrophyId, pinnedTrophyId, visibleTrophies, activeTeam.id]);

  const activeTooltipTrophy = useMemo(() => {
    if (!hoveredTrophyId) return null;
    return visibleTrophies.find((t) => t.id === hoveredTrophyId) ?? null;
  }, [hoveredTrophyId, visibleTrophies]);

  const nationPodiumHistory = useMemo(() => {
    return HISTORICAL_EDITIONS.filter((ed) => ed.status === 'completed').map((ed) => {
      const idMap: Record<string, string> = {
        Portugal: 'por',
        Netherlands: 'ned',
        England: 'eng',
        Switzerland: 'sui',
        France: 'fra',
        Spain: 'esp',
        Italy: 'ita',
        Belgium: 'bel',
        Croatia: 'cro',
        Germany: 'ger',
      };
      let placement: string | null = null;
      if (idMap[ed.champion] === activeTeam.id) placement = '1st · Champion';
      else if (idMap[ed.runnerUp] === activeTeam.id) placement = '2nd · Runner-Up';
      else if (idMap[ed.thirdPlace] === activeTeam.id) placement = '3rd Place';
      else if (idMap[ed.fourthPlace] === activeTeam.id) placement = '4th Place';
      return {
        edition: ed.edition,
        placement,
        venue: ed.finalVenue,
        date: ed.finalDate ?? ed.years,
        scoreline: ed.finalScoreline ?? ed.finalScore,
        finalPotmMatch: ed.finalPotm?.teamId === activeTeam.id ? ed.finalPotm.playerName : null,
      };
    });
  }, [activeTeam.id]);

  const scrollShelfBy = (delta: number) => {
    shelfScrollRef.current?.scrollBy({ left: delta, behavior: 'smooth' });
  };

  return (
    <section data-testid="nation-history-panel" className="space-y-5">
      {/* 3D Trophy Cabinet for Selected Nation (Titles + Player of the Finals + Final POTM) */}
      <TrophyCabinet3D
        team={activeTeam}
        simulatedCycleTrophies={simulatedCycleTrophies}
        onSimulateCycle={onSimulateCycle}
      />

      {/* Digital Illuminated Trophy Shelf */}
      <div className="relative rounded-2xl border border-sky-400/25 bg-gradient-to-b from-[#0b132b] via-[#0e1738] to-[#080d20] p-5 text-white shadow-xl overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-white/10">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-amber-400/15 border border-amber-400/35 shrink-0">
              <Trophy className="w-5 h-5 text-[#F5B800]" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-xl font-bold text-white">
                  Digital Trophy Shelf · UEFA Nations League
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-400/15 text-[#F5B800] border border-amber-400/35">
                  {allTrophies.length} TROPHIES ({simulatedCycleTrophies.length} SIMULATED)
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Hover or select any sterling-silver spiral trophy to inspect final scores, shootout results, goalscorers, and Final POTM honours.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <button
              type="button"
              onClick={() => setShelfScope('all')}
              className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer transition-colors ${
                shelfScope === 'all'
                  ? 'bg-[#2B8CE5] text-white shadow-md'
                  : 'bg-white/[0.06] border border-white/15 text-slate-300 hover:text-white'
              }`}
            >
              All Nations ({allTrophies.length})
            </button>
            <button
              type="button"
              onClick={() => setShelfScope('active')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold cursor-pointer transition-colors ${
                shelfScope === 'active'
                  ? 'bg-[#2B8CE5] text-white shadow-md'
                  : 'bg-white/[0.06] border border-white/15 text-slate-300 hover:text-white'
              }`}
            >
              <NationalFlag code={activeTeam.code} shape="diamond" size="xs" />
              <span>
                {activeTeam.code} Cabinet ({activeTeamTrophies.length})
              </span>
            </button>

            <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-white/[0.05] border border-white/12">
              {(
                [
                  { id: 'chronological', label: 'Chronological' },
                  { id: 'latest', label: 'Latest First' },
                  { id: 'shootouts', label: 'Shootouts First' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`shelf-sort-${opt.id}`}
                  onClick={() => setShelfSort(opt.id)}
                  className={`px-2 py-1 rounded-md text-[10px] font-mono font-semibold cursor-pointer transition-colors ${
                    shelfSort === opt.id
                      ? 'bg-sky-500/25 text-sky-200 border border-sky-400/40'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {onSimulateCycle && (
              <button
                type="button"
                data-testid="simulate-cycle-trophy-btn"
                onClick={onSimulateCycle}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#F5B800] to-[#ffd24d] text-[#091026] font-bold cursor-pointer hover:brightness-105 transition-all"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Simulate Cycle Trophy</span>
              </button>
            )}
          </div>
        </div>

        {/* Live Floating Tooltip Dock (never clipped by horizontal scroll!) */}
        <div className="min-h-[68px] pt-3">
          <AnimatePresence mode="wait">
            {activeTooltipTrophy ? (
              <motion.div
                key={`tip-${activeTooltipTrophy.id}`}
                role="tooltip"
                data-testid="trophy-shelf-tooltip"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.14 }}
                className="rounded-xl bg-[#131d44]/95 border border-[#F5B800]/45 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shadow-lg"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <NationalFlag code={activeTooltipTrophy.winnerCode} shape="diamond" size="sm" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white flex flex-wrap items-center gap-2">
                      <span>{activeTooltipTrophy.edition}</span>
                      <span className="text-[#F5B800]">·</span>
                      <span>{activeTooltipTrophy.finalScoreline}</span>
                    </div>
                    <div className="text-[11px] text-sky-200 mt-0.5">
                      <strong>Shootout / Decision:</strong> {activeTooltipTrophy.shootoutSummary}
                    </div>
                  </div>
                </div>
                <div className="text-[11px] font-mono text-slate-300 flex items-center gap-2 shrink-0">
                  <span>{activeTooltipTrophy.dateLabel}</span>
                  <span>·</span>
                  <span>{activeTooltipTrophy.venue}</span>
                </div>
              </motion.div>
            ) : (
              <div className="rounded-xl bg-white/[0.03] border border-white/10 px-4 py-2.5 flex items-center gap-2 text-xs text-slate-300">
                <Info className="w-4 h-4 text-sky-300 shrink-0" />
                <span>
                  Hover or focus any trophy on the digital shelf to reveal its full final scoreline &amp; penalty shootout tooltip.
                </span>
              </div>
            )}
          </AnimatePresence>
        </div>

        {/* Scrollable Digital Shelf Controls + Horizontal Track */}
        <div className="relative pt-3">
          {visibleTrophies.length > 0 ? (
            <>
              <div className="flex items-center justify-end gap-1.5 mb-2">
                <button
                  type="button"
                  onClick={() => scrollShelfBy(-280)}
                  aria-label="Scroll trophy shelf left"
                  className="p-1.5 rounded-lg bg-white/[0.07] hover:bg-white/[0.15] border border-white/12 text-slate-200 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollShelfBy(280)}
                  aria-label="Scroll trophy shelf right"
                  className="p-1.5 rounded-lg bg-white/[0.07] hover:bg-white/[0.15] border border-white/12 text-slate-200 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <LayoutGroup id="nation-history-trophy-shelf">
                <div
                  ref={shelfScrollRef}
                  data-testid="digital-trophy-shelf"
                  className="flex items-stretch gap-4 overflow-x-auto pt-3 pb-4 px-1 snap-x scroll-smooth"
                >
                  <AnimatePresence mode="popLayout">
                    {visibleTrophies.map((item) => {
                      const colors = getNationalTeamColors(item.winnerId);
                      const isActiveNationTrophy = item.winnerId === activeTeam.id;
                      const isSelected = inspectedTrophy?.id === item.id;
                      const isHovered = hoveredTrophyId === item.id;
                      return (
                        <motion.button
                          key={item.id}
                          layout
                          type="button"
                          data-testid={`trophy-shelf-card-${item.id}`}
                          initial={{ opacity: 0, scale: 0.92, y: 8 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.88, y: 8 }}
                          whileHover={{ y: -8, scale: 1.045 }}
                          whileTap={{ scale: 0.98 }}
                          transition={{
                            layout: { type: 'spring', stiffness: 360, damping: 28 },
                            scale: { type: 'spring', stiffness: 420, damping: 24 },
                            y: { type: 'spring', stiffness: 420, damping: 24 },
                            opacity: { duration: 0.2 },
                          }}
                          onMouseEnter={() => setHoveredTrophyId(item.id)}
                          onMouseLeave={() => setHoveredTrophyId(null)}
                          onFocus={() => setHoveredTrophyId(item.id)}
                          onBlur={() => setHoveredTrophyId(null)}
                          onClick={() => setPinnedTrophyId(item.id)}
                          title={`${item.edition}: ${item.finalScoreline} — ${item.shootoutSummary}`}
                          style={{
                            boxShadow: isHovered
                              ? `0 18px 40px -10px ${colors.accent}88, 0 0 26px rgba(245, 184, 0, 0.35)`
                              : isSelected
                              ? '0 12px 32px -12px rgba(245, 184, 0, 0.45)'
                              : undefined,
                          }}
                          className={`group relative shrink-0 w-56 snap-start rounded-2xl border p-4 text-left transition-colors cursor-pointer flex flex-col justify-between bg-gradient-to-b from-[#131d42] to-[#0a1026] ${
                            isHovered
                              ? 'border-[#F5B800] ring-1 ring-[#F5B800]/65'
                              : isSelected
                              ? 'border-[#F5B800] ring-1 ring-[#F5B800]/50'
                              : isActiveNationTrophy
                              ? 'border-sky-400/60 shadow-lg'
                              : 'border-white/12 hover:border-sky-400/50'
                          }`}
                        >
                          {/* Subtle shared active/hover halo */}
                          {(isHovered || isSelected) && (
                            <motion.div
                              layoutId="trophy-shelf-active-halo"
                              aria-hidden="true"
                              transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                              className="pointer-events-none absolute -inset-px rounded-2xl border border-[#F5B800]/75 bg-gradient-to-b from-[#F5B800]/10 via-transparent to-transparent"
                            />
                          )}

                          <div className="relative z-10 flex items-center justify-between gap-2">
                            <span className="font-mono text-[11px] font-bold text-sky-300">
                              {item.edition}
                            </span>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase ${
                                item.origin === 'official'
                                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                                  : 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                              }`}
                            >
                              {item.origin === 'official' ? 'Official' : 'Simulated'}
                            </span>
                          </div>

                          {/* Sterling-Silver Trophy Pedestal with Tactile Hover Scale & Radial Glow */}
                          <div className="relative z-10 my-3 flex flex-col items-center">
                            <motion.div
                              aria-hidden="true"
                              animate={{
                                opacity: isHovered ? 0.95 : isSelected ? 0.55 : 0.15,
                                scale: isHovered ? 1.24 : 0.95,
                              }}
                              transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                              className="pointer-events-none absolute top-1 w-24 h-24 rounded-full blur-xl"
                              style={{
                                background: `radial-gradient(circle, rgba(245,184,0,0.68) 0%, ${colors.accent}88 55%, transparent 78%)`,
                              }}
                            />
                            <motion.div
                              animate={{
                                scale: isHovered ? 1.09 : 1,
                                boxShadow: isHovered
                                  ? `0 0 28px 4px rgba(245, 184, 0, 0.52), 0 14px 28px -8px ${colors.accent}CC`
                                  : `0 10px 24px -10px ${colors.accent}99`,
                              }}
                              transition={{ type: 'spring', stiffness: 380, damping: 22 }}
                              className="relative w-20 h-24 rounded-xl overflow-hidden border border-white/25 flex items-center justify-center bg-[#090f24]"
                            >
                              <img
                                src={OFFICIAL_TROPHY_IMAGE}
                                alt={`${item.edition} UEFA Nations League Trophy`}
                                className="w-full h-full object-cover opacity-95 group-hover:brightness-115 transition-all duration-300"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-[#080d20] via-transparent to-transparent" />
                              <div className="absolute bottom-1 right-1">
                                <NationalFlag code={item.winnerCode} shape="diamond" size="xs" />
                              </div>
                            </motion.div>
                            <motion.div
                              animate={{
                                scaleX: isHovered ? 1.12 : 1,
                                opacity: isHovered ? 1 : 0.85,
                              }}
                              transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                              className="w-28 h-1.5 rounded-full mt-2"
                              style={{ background: colors.gradient }}
                            />
                          </div>

                          <div className="relative z-10 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-display text-base font-bold text-white truncate">
                                {item.winnerName}
                              </span>
                              <span className="font-mono text-[11px] font-bold text-[#F5B800] shrink-0">
                                {item.finalScore}
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-300 truncate">
                              vs {item.runnerUpName} · {item.dateLabel}
                            </div>
                            <div
                              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-mono ${
                                item.isShootout
                                  ? 'bg-amber-500/15 text-amber-200 border border-amber-400/30'
                                  : 'bg-white/[0.06] text-slate-300'
                              }`}
                            >
                              <span>
                                {item.isShootout
                                  ? `Shootout: ${item.shootoutScore ?? 'Penalties'}`
                                  : '90m Decision'}
                              </span>
                            </div>
                          </div>
                        </motion.button>
                      );
                    })}
                  </AnimatePresence>
                </div>
              </LayoutGroup>

              {/* Illuminated Digital Shelf Edge */}
              <div className="h-2 rounded-full bg-gradient-to-r from-sky-500/20 via-[#F5B800]/65 to-sky-500/20 shadow-[0_0_20px_rgba(245,184,0,0.35)]" />
            </>
          ) : (
            <div className="rounded-xl bg-white/[0.04] border border-dashed border-white/20 p-6 text-center space-y-2">
              <Trophy className="w-7 h-7 text-slate-400 mx-auto" />
              <div className="text-sm font-bold text-white">
                {activeTeam.name} has not won a UEFA Nations League trophy yet
              </div>
              <p className="text-xs text-slate-300 max-w-md mx-auto">
                Switch back to &ldquo;All Nations&rdquo; to browse Portugal, France, and Spain&apos;s titles, or simulate a new tournament cycle to try crowning {activeTeam.name}.
              </p>
            </div>
          )}
        </div>

        {/* Selected / Pinned Trophy Inspection Panel */}
        {inspectedTrophy && (
          <div
            data-testid="inspected-trophy-details"
            className="mt-4 rounded-xl bg-white/[0.04] border border-white/12 p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center"
          >
            <div className="lg:col-span-5 space-y-2">
              <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-wider text-amber-300">
                <Trophy className="w-3.5 h-3.5" />
                <span>{inspectedTrophy.edition} Showpiece Details</span>
              </div>
              <div className="text-base font-bold text-white">
                {inspectedTrophy.finalScoreline}
              </div>
              <div className="text-xs text-sky-200 font-medium">
                {inspectedTrophy.shootoutSummary}
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-300 pt-1">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-sky-300" />
                  <span>{inspectedTrophy.dateLabel}</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-emerald-300" />
                  <span>{inspectedTrophy.venue}</span>
                </span>
              </div>
            </div>

            <div className="lg:col-span-4 space-y-1.5">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                Final Goalscorers
              </div>
              {inspectedTrophy.goalscorers.length === 0 ? (
                <div className="text-xs font-mono text-slate-300">
                  {inspectedTrophy.origin === 'official'
                    ? 'None (0–0 after extra time)'
                    : inspectedTrophy.note}
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {inspectedTrophy.goalscorers.map((sc) => (
                    <button
                      key={`shelf-sc-${inspectedTrophy.id}-${sc.playerName}-${sc.minute}`}
                      type="button"
                      onClick={() => onSelectNation(sc.teamId)}
                      className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#0d1532] border border-white/12 hover:border-sky-400 text-[11px] cursor-pointer"
                    >
                      <PersonPortrait
                        name={sc.playerName}
                        teamId={sc.teamId}
                        size="xs"
                        shape="circle"
                      />
                      <span className="text-white font-medium">
                        {sc.playerName} ({sc.minute})
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-3">
              {inspectedTrophy.finalPotm && (
                <button
                  type="button"
                  onClick={() => onSelectNation(inspectedTrophy.finalPotm!.teamId)}
                  className="w-full flex items-center gap-2.5 rounded-xl bg-amber-500/12 border border-amber-400/35 px-3 py-2 text-left hover:border-amber-300 cursor-pointer"
                >
                  <PersonPortrait
                    name={inspectedTrophy.finalPotm.playerName}
                    teamId={inspectedTrophy.finalPotm.teamId}
                    size="xs"
                    shape="circle"
                    roleLabel="POTM"
                  />
                  <div className="min-w-0">
                    <div className="text-[9px] font-mono uppercase text-[#F5B800] font-bold flex items-center gap-1">
                      <Star className="w-3 h-3" />
                      <span>Final POTM</span>
                    </div>
                    <div className="text-xs font-bold text-white truncate">
                      {inspectedTrophy.finalPotm.playerName} ({inspectedTrophy.finalPotm.teamCode})
                    </div>
                  </div>
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Selected Nation Historical Nations League Podiums & Track Record */}
      <div className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-500 dark:text-[#F5B800]" />
            <h4 className="text-base font-bold text-slate-900 dark:text-white">
              {activeTeam.name} · Historical Nations League Record (2018–2027)
            </h4>
          </div>
          <span className="text-xs font-mono text-blue-700 dark:text-sky-300 font-semibold">
            {activeTeam.allTimeUnlRecord}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {nationPodiumHistory.map((item) => (
            <div
              key={`${activeTeam.id}-${item.edition}`}
              className={`rounded-xl border p-3.5 space-y-1.5 ${
                item.placement?.startsWith('1st')
                  ? 'bg-amber-50/80 dark:bg-amber-500/10 border-amber-400/45'
                  : item.placement
                  ? 'bg-blue-50/60 dark:bg-sky-500/10 border-sky-400/35'
                  : 'bg-slate-50 dark:bg-[#0a1024] border-slate-200 dark:border-white/10'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono font-bold text-slate-900 dark:text-white">
                  {item.edition}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    item.placement?.startsWith('1st')
                      ? 'bg-amber-500/20 text-amber-700 dark:text-[#F5B800]'
                      : item.placement
                      ? 'bg-blue-500/15 text-blue-700 dark:text-sky-300'
                      : 'bg-slate-200/70 dark:bg-white/10 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {item.placement ?? 'League Phase'}
                </span>
              </div>
              <div className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                Final: {item.scoreline}
              </div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                {item.date} · {item.venue}
              </div>
              {item.finalPotmMatch && (
                <div className="text-[10px] font-semibold text-amber-700 dark:text-[#F5B800] pt-0.5">
                  Final POTM: {item.finalPotmMatch}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Simulated Cycle Champions Summary */}
        {simulatedCycleTrophies.length > 0 && (
          <div className="pt-2 border-t border-slate-200 dark:border-white/10 space-y-2">
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Simulated Cycle Champions ({simulatedCycleTrophies.length})
            </div>
            <div className="flex flex-wrap gap-2">
              {simulatedCycleTrophies.map((sim) => {
                const winner = TEAM_BY_ID.get(sim.winnerId);
                return (
                  <button
                    key={`sim-pill-${sim.id}`}
                    type="button"
                    onClick={() => onSelectNation(sim.winnerId)}
                    className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 hover:border-blue-400 text-xs cursor-pointer"
                  >
                    <NationalFlag code={sim.winnerCode} shape="diamond" size="xs" />
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {sim.edition}: {winner?.name ?? sim.winnerName}
                    </span>
                    <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                      ({sim.finalScoreline})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
