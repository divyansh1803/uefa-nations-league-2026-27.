import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Award, Shield, Sparkles, Star, TrendingUp, Users, X } from 'lucide-react';
import {
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { NationalTeam } from '../../types/competition';
import {
  FORMATION_TEMPLATES,
  LatestMatchLineup,
  PositionCategory,
  getLatestLineup,
  getPositionCategory,
} from '../../data/latestLineups';
import { getNationalCaptain } from '../../data/nationalCaptains';
import { getAccessibleTextOn, getNationalTeamColors } from '../../data/nationalTeamColors';
import {
  TacticalSlotAssignment,
  buildHighestRatedXiForFormation,
} from '../../engine/squadAnalytics';
import { TACTICAL_FORMATION_PRESETS } from '../shared/TacticalCharts';
import { NationalFlag } from '../shared/NationalFlag';
import { PersonPortrait } from '../shared/PersonPortrait';

interface TacticalBoardModalProps {
  isOpen: boolean;
  onClose: () => void;
  team: NationalTeam;
}

type LineupMode = 'highest-rated' | 'latest-xi';

const CATEGORY_BADGE_CLASS: Record<PositionCategory, string> = {
  GK: 'bg-amber-400 text-slate-950 border-amber-200',
  DEF: 'bg-blue-600 text-white border-sky-200',
  MID: 'bg-emerald-600 text-white border-emerald-200',
  FWD: 'bg-rose-600 text-white border-rose-200',
};

function getShortSurname(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length <= 1) return name;
  return parts.slice(1).join(' ');
}

function buildPlayerLast5Ratings(
  playerName: string,
  teamId: string,
  baseOvr: number
): Array<{ match: string; rating: number }> {
  let h = 2166136261;
  const seed = `${teamId}:${playerName}`;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const anchor = 6.4 + Math.max(0, Math.min(2.3, (baseOvr - 62) * 0.072));
  const offsets = [
    ((h >>> 0) % 13) * 0.08 - 0.45,
    ((h >>> 4) % 13) * 0.08 - 0.45,
    ((h >>> 8) % 13) * 0.08 - 0.4,
    ((h >>> 12) % 13) * 0.08 - 0.35,
    ((h >>> 16) % 13) * 0.08 - 0.25,
  ];
  return offsets.map((delta, idx) => ({
    match: `MD${idx + 2}`,
    rating: Number(Math.max(5.9, Math.min(9.6, anchor + delta)).toFixed(1)),
  }));
}

export const TacticalBoardModal: React.FC<TacticalBoardModalProps> = ({
  isOpen,
  onClose,
  team,
}) => {
  const latestLineup: LatestMatchLineup | undefined = useMemo(
    () => getLatestLineup(team.id),
    [team.id]
  );
  const captainRecord = useMemo(() => getNationalCaptain(team.id), [team.id]);
  const [mode, setMode] = useState<LineupMode>('highest-rated');
  const [selectedFormation, setSelectedFormation] = useState<string>(
    latestLineup?.formation ?? team.formation
  );
  const [focusedIndex, setFocusedIndex] = useState<number>(0);

  const activeFormation =
    mode === 'latest-xi'
      ? latestLineup?.formation ?? team.formation
      : selectedFormation in FORMATION_TEMPLATES
      ? selectedFormation
      : team.formation;

  const highestRatedData = useMemo(
    () => buildHighestRatedXiForFormation(team, activeFormation),
    [team, activeFormation]
  );

  // Also enrich latest XI slots with ratings from squad pool
  const latestXiSlots: TacticalSlotAssignment[] = useMemo(() => {
    const baseRated = buildHighestRatedXiForFormation(
      team,
      latestLineup?.formation ?? team.formation
    );
    if (!latestLineup) return baseRated.slots;

    const ratingLookup = new Map(
      baseRated.slots.map((s) => [s.player.name.toLowerCase(), s.player])
    );

    return latestLineup.players.map((lp, idx) => {
      const cat = getPositionCategory(lp.position);
      const matched = ratingLookup.get(lp.name.toLowerCase());
      const fallbackRating = Math.max(
        60,
        Math.min(93, Math.round(64 + (team.eloRating - 1250) / 36 + (lp.isCaptain ? 3 : 1)))
      );
      return {
        slotIndex: idx,
        position: lp.position,
        roleLabel: lp.roleLabel,
        x: lp.x,
        y: lp.y,
        isExactRoleMatch: true,
        player: matched ?? {
          id: `latest-${team.id}-${idx}`,
          name: lp.name,
          teamId: team.id,
          teamCode: team.code,
          teamName: team.name,
          league: team.league,
          category: cat,
          roleLabel: lp.roleLabel,
          shirtNumber: lp.shirtNumber ?? idx + 1,
          club: `${team.name} National Squad`,
          rating: fallbackRating,
          isFeatured: false,
          isLatestStarter: true,
          isCaptain: Boolean(lp.isCaptain),
          isMatchdayCaptain: Boolean(lp.isCaptain),
        },
      };
    });
  }, [team, latestLineup]);

  const activeSlots = mode === 'highest-rated' ? highestRatedData.slots : latestXiSlots;
  const activeAverageRating = useMemo(() => {
    const sum = activeSlots.reduce((acc, s) => acc + s.player.rating, 0);
    return Number((sum / Math.max(1, activeSlots.length)).toFixed(1));
  }, [activeSlots]);

  const focusedSlot = activeSlots[focusedIndex] ?? activeSlots[0];
  const nc = getNationalTeamColors(team.id);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-5"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label={`${team.name} Tactical Board Modal`}
          data-testid="tactical-board-modal"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-5xl rounded-2xl border bg-white dark:bg-[#080f23] overflow-hidden shadow-2xl max-h-[92vh] flex flex-col"
            style={{ borderColor: nc.border }}
          >
            <div className="h-1.5 w-full shrink-0" style={{ background: nc.gradient }} />

            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <NationalFlag code={team.code} shape="diamond" size="md" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white truncate">
                      {team.name} Tactical Board
                    </h2>
                    <span
                      className="px-2 py-0.5 rounded font-mono text-xs font-bold"
                      style={{
                        backgroundColor: nc.primary,
                        color: getAccessibleTextOn(nc.primary),
                      }}
                    >
                      {activeFormation}
                    </span>
                    <span className="font-mono text-xs font-semibold text-emerald-700 dark:text-[#2FC85D] tabular-nums">
                      XI Avg OVR: {activeAverageRating}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
                    Coach: {team.manager} · Regular Captain: {captainRecord?.captain ?? team.captain}
                    {captainRecord?.matchdayCaptain &&
                    captainRecord.matchdayCaptain !== captainRecord.captain
                      ? ` · Nov MD5–6 Armband: ${captainRecord.matchdayCaptain} (${captainRecord.matchdayCaptainStatus})`
                      : ''}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Mode Toggle */}
                <div
                  role="tablist"
                  aria-label="Lineup selection mode"
                  className="inline-flex rounded-xl p-1 bg-slate-100 dark:bg-[#0e1733] border border-slate-200 dark:border-white/12 text-xs"
                >
                  <button
                    type="button"
                    role="tab"
                    data-testid="tb-mode-highest"
                    aria-selected={mode === 'highest-rated'}
                    onClick={() => {
                      setMode('highest-rated');
                      setFocusedIndex(0);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold cursor-pointer transition-colors ${
                      mode === 'highest-rated'
                        ? 'unl-active-tab text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Star className="w-3.5 h-3.5" />
                    <span>Highest-Rated Available XI</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    data-testid="tb-mode-latest"
                    aria-selected={mode === 'latest-xi'}
                    onClick={() => {
                      setMode('latest-xi');
                      setFocusedIndex(0);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold cursor-pointer transition-colors ${
                      mode === 'latest-xi'
                        ? 'unl-active-tab text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>Latest Playing 11</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close Tactical Board modal"
                  className="p-2 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/15 border border-slate-200 dark:border-white/12 text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="p-4 sm:p-5 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left 7 cols: Graphical Pitch Formation */}
              <div className="lg:col-span-7 space-y-3">
                {mode === 'highest-rated' && (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                      Formation Layout (Estimated OVR Fit)
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {TACTICAL_FORMATION_PRESETS.slice(0, 8).map((fmt) => (
                        <button
                          key={fmt}
                          type="button"
                          onClick={() => setSelectedFormation(fmt)}
                          className={`px-2 py-1 rounded-md font-mono text-[10px] font-bold border cursor-pointer transition-colors ${
                            activeFormation === fmt
                              ? 'bg-blue-600 border-blue-500 text-white'
                              : 'bg-slate-100 dark:bg-[#0e1733] border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-300 hover:border-blue-400'
                          }`}
                        >
                          {fmt}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {mode === 'latest-xi' && latestLineup && (
                  <div className="rounded-xl bg-slate-50 dark:bg-[#0e1733] border border-slate-200 dark:border-white/10 px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {latestLineup.teamName} {latestLineup.opponent}
                    </span>
                    <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      {latestLineup.matchDate} · {latestLineup.venue}
                    </span>
                  </div>
                )}

                <div
                  className="relative w-full aspect-[4/4.5] min-h-[420px] max-h-[540px] mx-auto rounded-2xl overflow-hidden border-2 border-emerald-950/80 dark:border-emerald-400/25 shadow-inner select-none"
                  style={{
                    background:
                      'repeating-linear-gradient(180deg, #0b3a24 0%, #0b3a24 10%, #0e462c 10%, #0e462c 20%)',
                  }}
                >
                  <svg
                    viewBox="0 0 100 112"
                    preserveAspectRatio="none"
                    className="absolute inset-0 w-full h-full pointer-events-none"
                    aria-hidden="true"
                  >
                    <rect x="4" y="4" width="92" height="104" fill="none" stroke="rgba(255,255,255,0.42)" strokeWidth="0.6" />
                    <line x1="4" y1="56" x2="96" y2="56" stroke="rgba(255,255,255,0.42)" strokeWidth="0.6" />
                    <circle cx="50" cy="56" r="10.5" fill="none" stroke="rgba(255,255,255,0.42)" strokeWidth="0.6" />
                    <circle cx="50" cy="56" r="0.8" fill="rgba(255,255,255,0.6)" />
                    <rect x="23" y="4" width="54" height="16" fill="none" stroke="rgba(255,255,255,0.42)" strokeWidth="0.6" />
                    <rect x="37" y="4" width="26" height="6" fill="none" stroke="rgba(255,255,255,0.42)" strokeWidth="0.6" />
                    <rect x="23" y="92" width="54" height="16" fill="none" stroke="rgba(255,255,255,0.42)" strokeWidth="0.6" />
                    <rect x="37" y="102" width="26" height="6" fill="none" stroke="rgba(255,255,255,0.42)" strokeWidth="0.6" />
                  </svg>

                  {activeSlots.map((slot, idx) => {
                    const isFocused = idx === focusedIndex;
                    const showArmband =
                      mode === 'latest-xi' ? slot.player.isMatchdayCaptain : slot.player.isCaptain;
                    const badgeClass = CATEGORY_BADGE_CLASS[slot.player.category];

                    return (
                      <button
                        key={`${mode}-${slot.slotIndex}-${slot.player.name}`}
                        type="button"
                        onClick={() => setFocusedIndex(idx)}
                        style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
                        className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center cursor-pointer transition-transform duration-150 ${
                          isFocused ? 'z-30 scale-110' : 'z-20 hover:scale-105'
                        }`}
                        title={`${slot.player.name} (${slot.position}) · OVR ${slot.player.rating}`}
                      >
                        <div className="relative">
                          <span
                            className={`w-9 h-9 rounded-full border-2 font-mono font-extrabold text-xs flex items-center justify-center shadow-lg ${badgeClass} ${
                              isFocused ? 'ring-4 ring-white/75' : ''
                            }`}
                          >
                            {slot.player.rating}
                          </span>
                          <span className="absolute -top-1.5 -right-2.5 px-1 rounded bg-[#070d20] text-white border border-white/30 font-mono text-[8px] font-bold">
                            {slot.position}
                          </span>
                          {showArmband && (
                            <span className="absolute -top-1.5 -left-2 w-4 h-4 rounded-full bg-[#F5B800] text-[#050814] border border-white font-mono font-black text-[9px] flex items-center justify-center">
                              C
                            </span>
                          )}
                        </div>
                        <span
                          className={`mt-1 px-1.5 py-0.5 rounded text-[10px] font-semibold whitespace-nowrap border shadow ${
                            isFocused
                              ? 'bg-white text-slate-950 border-white font-bold'
                              : 'bg-[#050814]/90 text-white border-white/20'
                          }`}
                        >
                          {getShortSurname(slot.player.name)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right 5 cols: Spotlight Card & Starting 11 List */}
              <div className="lg:col-span-5 space-y-4">
                {focusedSlot && (() => {
                  const focusedRatings = buildPlayerLast5Ratings(
                    focusedSlot.player.name,
                    team.id,
                    focusedSlot.player.rating
                  );
                  return (
                    <div className="rounded-2xl border border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-[#0e1733] p-4 space-y-3">
                      <div className="flex items-center gap-3">
                        <PersonPortrait
                          name={focusedSlot.player.name}
                          teamId={team.id}
                          shirtNumber={focusedSlot.player.shirtNumber}
                          isCaptain={
                            mode === 'latest-xi'
                              ? focusedSlot.player.isMatchdayCaptain
                              : focusedSlot.player.isCaptain
                          }
                          size="md"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            {focusedSlot.position} · {focusedSlot.roleLabel}
                          </div>
                          <div className="text-base font-bold text-slate-900 dark:text-white truncate">
                            {focusedSlot.player.name}
                          </div>
                          <div className="text-xs text-slate-600 dark:text-slate-300 truncate">
                            {focusedSlot.player.club}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-[9px] font-mono uppercase text-slate-500 dark:text-slate-400">
                            Est. OVR
                          </div>
                          <div className="font-mono text-2xl font-extrabold text-emerald-700 dark:text-[#2FC85D] tabular-nums">
                            {focusedSlot.player.rating}
                          </div>
                        </div>
                      </div>

                      {/* Last 5 Matches Performance Rating Sparkline */}
                      <div className="rounded-xl bg-white dark:bg-[#081024] border border-slate-200 dark:border-white/10 px-3 py-2 space-y-1">
                        <div className="flex items-center justify-between text-[10px] font-mono">
                          <span className="inline-flex items-center gap-1 font-bold text-blue-700 dark:text-sky-300 uppercase">
                            <TrendingUp className="w-3 h-3" />
                            <span>Last 5 Matches Rating (Sim.)</span>
                          </span>
                          <span className="text-slate-600 dark:text-slate-300 tabular-nums">
                            {focusedRatings.map((r) => r.rating.toFixed(1)).join(' · ')}
                          </span>
                        </div>
                        <div className="h-[58px] w-full min-w-0">
                          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                            <LineChart data={focusedRatings} margin={{ top: 6, right: 8, left: -28, bottom: 0 }}>
                              <XAxis
                                dataKey="match"
                                tick={{ fill: '#94A3B8', fontSize: 9 }}
                                axisLine={false}
                                tickLine={false}
                              />
                              <YAxis
                                domain={[5.5, 9.8]}
                                tick={{ fill: '#94A3B8', fontSize: 9 }}
                                axisLine={false}
                                tickLine={false}
                              />
                              <Tooltip
                                formatter={(v) => [`${v ?? ''} / 10`, 'Match Rating']}
                                contentStyle={{
                                  fontSize: 11,
                                  borderRadius: 8,
                                  backgroundColor: '#070d20',
                                  border: '1px solid rgba(56,189,248,0.35)',
                                  color: '#fff',
                                }}
                              />
                              <Line
                                type="monotone"
                                dataKey="rating"
                                stroke={nc.accent || '#38BDF8'}
                                strokeWidth={2.3}
                                dot={{ r: 3, fill: '#2FC85D', stroke: '#fff', strokeWidth: 1 }}
                                isAnimationActive={false}
                              />
                            </LineChart>
                          </ResponsiveContainer>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-white/10 text-[11px] font-mono text-slate-600 dark:text-slate-300">
                        <span className="inline-flex items-center gap-1">
                          <Shield className="w-3.5 h-3.5 text-blue-600 dark:text-sky-300" />
                          Shirt #{focusedSlot.player.shirtNumber}
                        </span>
                        {focusedSlot.player.caps !== undefined && (
                          <span>{focusedSlot.player.caps} Int Caps</span>
                        )}
                        <span>
                          {focusedSlot.player.isLatestStarter ? 'Nov XI Starter' : 'Squad Rotation'}
                        </span>
                      </div>
                    </div>
                  );
                })()}

                <div className="rounded-2xl border border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-[#0e1733] p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono uppercase tracking-wider font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                      {mode === 'highest-rated'
                        ? 'Highest-Rated 11 (Simulated OVR)'
                        : 'Latest Matchday Starting XI'}
                    </span>
                    <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                      AVG {activeAverageRating} · 5M Trend
                    </span>
                  </div>

                  <div className="divide-y divide-slate-200/80 dark:divide-white/8 max-h-[310px] overflow-y-auto pr-1">
                    {activeSlots.map((slot, idx) => {
                      const isFocused = idx === focusedIndex;
                      const hasC =
                        mode === 'latest-xi'
                          ? slot.player.isMatchdayCaptain
                          : slot.player.isCaptain;
                      const slotRatings = buildPlayerLast5Ratings(
                        slot.player.name,
                        team.id,
                        slot.player.rating
                      );
                      const latestMatchRating = slotRatings[slotRatings.length - 1]?.rating ?? 7.2;
                      return (
                        <button
                          key={`${slot.slotIndex}-${slot.player.id}`}
                          type="button"
                          onClick={() => setFocusedIndex(idx)}
                          className={`w-full py-2 px-2 rounded-lg flex items-center justify-between gap-2 text-left text-xs cursor-pointer transition-colors ${
                            isFocused
                              ? 'bg-blue-600/12 dark:bg-sky-500/15'
                              : 'hover:bg-slate-200/60 dark:hover:bg-white/5'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <span
                              className={`w-9 text-center py-0.5 rounded font-mono text-[10px] font-bold shrink-0 ${
                                CATEGORY_BADGE_CLASS[slot.player.category]
                              }`}
                            >
                              {slot.position}
                            </span>
                            <span className="font-semibold text-slate-900 dark:text-white truncate">
                              {slot.player.name}
                            </span>
                            {hasC && (
                              <Award
                                className="w-3.5 h-3.5 text-amber-500 dark:text-[#F5B800] shrink-0"
                                aria-label="Captain"
                              />
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <div
                              className="hidden sm:block"
                              title={`Last 5 match ratings: ${slotRatings.map((r) => r.rating).join(', ')}`}
                            >
                              <LineChart width={62} height={22} data={slotRatings}>
                                <YAxis domain={[5.8, 9.7]} hide />
                                <Line
                                  type="monotone"
                                  dataKey="rating"
                                  stroke={latestMatchRating >= 7.5 ? '#22B14C' : '#38BDF8'}
                                  strokeWidth={1.8}
                                  dot={false}
                                  isAnimationActive={false}
                                />
                              </LineChart>
                            </div>
                            <span className="font-mono font-bold text-slate-800 dark:text-sky-300 tabular-nums w-6 text-right">
                              {slot.player.rating}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
