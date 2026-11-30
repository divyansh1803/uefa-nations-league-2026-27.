import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeftRight, Diamond, Eye, EyeOff, LayoutGrid, List, Sparkles, Table2, TrendingDown, TrendingUp, Trophy } from 'lucide-react';
import { GroupId, GroupStandingRow, LeagueId, ZoneOutcome } from '../../types/competition';
import {
  getAccessibleTextOn,
  getNationalTeamColors,
  getTeamAccentCssVars,
} from '../../data/nationalTeamColors';
import { useDisplayPreferences } from '../../context/DisplayPreferencesContext';
import { NationalFlag } from '../shared/NationalFlag';
import { LEAGUE_BRAND_META, LeagueDiamondBadge } from '../shared/NationsBrand';
import { SimulationActionButton } from '../shared/SimulationProgressBanner';

interface LeagueTablesViewProps {
  standings: Record<GroupId, GroupStandingRow[]>;
  activeThemeTeamId?: string | null;
  onSelectNation: (teamId: string) => void;
  onSimulateRemainingGroupStage?: () => void;
  hasScheduledFixtures?: boolean;
  isSimulatingGroupStage?: boolean;
  simulationProgress?: number;
}

const LEAGUE_GROUPS: Record<LeagueId, GroupId[]> = {
  A: ['A1', 'A2', 'A3', 'A4'],
  B: ['B1', 'B2', 'B3', 'B4'],
  C: ['C1', 'C2', 'C3', 'C4'],
  D: ['D1', 'D2'],
};

const LEAGUE_DESCRIPTIONS: Record<LeagueId, string> = {
  A: 'Top 2 advance to March 2027 Quarter-finals · Top two 3rd-placed stay up; bottom two 3rd-placed + top two 4th-placed enter A/B Play-offs · Bottom two 4th-placed relegated.',
  B: '1st promoted to League A · 2nd enters A/B Play-offs · 3rd remains in League B · 4th enters B/C Play-offs.',
  C: '1st promoted to League B · 2nd enters B/C Play-offs · 3rd & 4th remain in League C under the 2028–29 18-team three-league transition.',
  D: 'Under the 2026–27 → 2028–29 transition arrangement, all 6 League D associations advance into the 18-team League C.',
};

function getZoneStripColor(zone: ZoneOutcome): string {
  switch (zone) {
    case 'quarter_finals':
      return '#F97316';
    case 'promoted':
      return '#22B14C';
    case 'playoff_up':
    case 'playoff_down':
      return '#F5B800';
    case 'relegated':
      return '#E52B2B';
    default:
      return 'transparent';
  }
}

function getMovementIndicator(row: GroupStandingRow): { symbol: '▲' | '▼' | '='; className: string } {
  const last = row.form[row.form.length - 1];
  if (last === 'W' && row.position <= 2) return { symbol: '▲', className: 'text-emerald-600 dark:text-[#2FC85D]' };
  if (last === 'L' && row.position >= 3) return { symbol: '▼', className: 'text-rose-600 dark:text-[#F04444]' };
  return { symbol: '=', className: 'text-slate-400' };
}

export const LeagueTablesView: React.FC<LeagueTablesViewProps> = ({
  standings,
  activeThemeTeamId,
  onSelectNation,
  onSimulateRemainingGroupStage,
  hasScheduledFixtures = false,
  isSimulatingGroupStage = false,
  simulationProgress = 0,
}) => {
  const { showLogos, toggleShowLogos } = useDisplayPreferences();
  const [activeLeague, setActiveLeague] = useState<LeagueId>('A');
  const [viewMode, setViewMode] = useState<'table' | 'list' | 'diamond'>('table');
  const groups = LEAGUE_GROUPS[activeLeague];
  const leagueMeta = LEAGUE_BRAND_META[activeLeague];

  return (
    <div className="space-y-6">
      {/* UEFA Groups Header & Pill Tabs */}
      <div className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
          <div>
            <div className="mb-1.5">
              <LeagueDiamondBadge league={activeLeague} />
            </div>
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center shrink-0">
                <Table2 className="w-5 h-5 text-emerald-600 dark:text-emerald-300" />
              </span>
              <h1 className="font-display text-4xl sm:text-5xl font-bold text-slate-900 dark:text-white tracking-tight">
                Groups
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1.5 max-w-4xl">
              {LEAGUE_DESCRIPTIONS[activeLeague]}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-orange-500/30 bg-orange-500/10 text-orange-700 dark:text-orange-300">
              <Trophy className="w-3.5 h-3.5" />
              <span>Quarter-Finals</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Promotion</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300">
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>Play-offs</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300">
              <TrendingDown className="w-3.5 h-3.5" />
              <span>Relegated</span>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Select Nations League division"
            className="flex flex-wrap items-center gap-2.5"
          >
            {(['A', 'B', 'C', 'D'] as LeagueId[]).map((league) => {
              const m = LEAGUE_BRAND_META[league];
              const selected = activeLeague === league;
              return (
                <button
                  key={league}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveLeague(league)}
                  style={
                    selected
                      ? {
                          borderColor: m.color,
                          color: getAccessibleTextOn(m.color),
                          backgroundColor: m.color,
                          boxShadow: `0 6px 18px -4px ${m.color}66`,
                        }
                      : undefined
                  }
                  className={`px-6 py-2 rounded-full text-xs font-semibold border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    selected
                      ? ''
                      : 'bg-white dark:bg-[#121a36] border-slate-300 dark:border-white/15 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:border-slate-400 dark:hover:border-white/30'
                  }`}
                >
                  League {league}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onSimulateRemainingGroupStage && hasScheduledFixtures && (
              <SimulationActionButton
                testId="tables-simulate-group-stage-btn"
                onClick={onSimulateRemainingGroupStage}
                isRunning={isSimulatingGroupStage}
                progress={simulationProgress}
                idleLabel="Simulate Remaining Group Stage"
                runningLabel="Simulating Group Stage"
                icon={<Sparkles className="w-3.5 h-3.5 text-[#F5B800]" />}
                className="unl-active-tab inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold text-white whitespace-nowrap shrink-0"
              />
            )}
            {/* Table vs DIAMOND Representation Toggle */}
            <div
              data-testid="tables-mode-toggle"
              role="group"
              aria-label="Group representation mode"
              className="inline-flex items-center p-1 rounded-full bg-slate-100 dark:bg-[#0d1530] border border-slate-300 dark:border-white/15"
            >
              <button
                type="button"
                onClick={() => setViewMode('table')}
                aria-pressed={viewMode === 'table'}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  viewMode === 'table'
                    ? 'unl-active-tab text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Table</span>
              </button>
              <button
                type="button"
                data-testid="list-mode-btn"
                onClick={() => setViewMode('list')}
                aria-pressed={viewMode === 'list'}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  viewMode === 'list'
                    ? 'unl-active-tab text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span>List</span>
              </button>
              <button
                type="button"
                data-testid="diamond-mode-btn"
                onClick={() => setViewMode('diamond')}
                aria-pressed={viewMode === 'diamond'}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  viewMode === 'diamond'
                    ? 'unl-active-tab text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Diamond className="w-3.5 h-3.5" />
                <span>DIAMOND</span>
              </button>
            </div>

            <button
              type="button"
              onClick={toggleShowLogos}
              aria-pressed={showLogos}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showLogos
                  ? 'bg-white dark:bg-[#121a36] border-slate-300 dark:border-white/15 text-slate-700 dark:text-slate-200 hover:border-slate-400 dark:hover:border-white/30'
                  : 'bg-blue-50 dark:bg-sky-500/20 border-blue-400 dark:border-sky-400/50 text-blue-700 dark:text-sky-200'
              }`}
            >
              {showLogos ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span>{showLogos ? 'Hide Team Logos' : 'Show Team Logos'}</span>
            </button>
          </div>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {viewMode === 'diamond' ? (
          <motion.section
            key={`diamond-${activeLeague}`}
            data-testid="league-diamond-view"
            initial={{ opacity: 0, scale: 0.97, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -10 }}
            transition={{ duration: 0.25 }}
            className="relative rounded-3xl border border-slate-300 dark:border-sky-400/35 bg-gradient-to-br from-slate-200 via-slate-100 to-slate-200 dark:from-[#161c3d] dark:via-[#111632] dark:to-[#090e24] p-6 sm:p-10 overflow-hidden shadow-xl dark:shadow-[0_24px_60px_-15px_rgba(2,6,23,0.9)]"
          >
            {/* Light Mode Soft Radial Glow */}
            <div
              className="pointer-events-none absolute inset-0 opacity-25 dark:hidden"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 50% 50%, rgba(255,255,255,0.45), transparent 65%)',
              }}
            />

            {/* Dark-Mode Only UEFA Geometric Facet & Radial Diamond Lines */}
            <div
              className="pointer-events-none absolute inset-0 hidden dark:block"
              aria-hidden="true"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 50% 50%, rgba(56,189,248,0.16) 0%, transparent 52%), radial-gradient(circle at 18% 24%, rgba(255,255,255,0.04) 0 85px, transparent 86px), radial-gradient(circle at 82% 76%, rgba(255,255,255,0.04) 0 95px, transparent 96px), linear-gradient(135deg, rgba(255,255,255,0.03) 25%, transparent 25%), linear-gradient(225deg, rgba(255,255,255,0.03) 25%, transparent 25%)',
                backgroundSize: 'auto, auto, auto, 120px 120px, 120px 120px',
              }}
            />
            <div
              className="pointer-events-none hidden dark:block absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[360px] h-[360px] rotate-45 border border-sky-400/15 rounded-3xl"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none hidden dark:block absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rotate-45 border border-white/[0.06] rounded-[40px]"
              aria-hidden="true"
            />

            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              {/* Left Quadrant: Group 1 (Top) & Group 3 (Bottom) */}
              <div className="lg:col-span-4 space-y-8">
                {[groups[0], groups[2]].filter(Boolean).map((gid) => {
                  const rows = standings[gid] ?? [];
                  return (
                    <motion.div key={gid} layout className="space-y-2.5">
                      <div className="text-center font-display text-sm font-extrabold tracking-[0.2em] text-slate-700 dark:text-slate-200 uppercase">
                        GROUP {gid}
                      </div>
                      <div className="space-y-2">
                        {rows.map((row, idx) => {
                          const stripColor = getZoneStripColor(row.zone);
                          return (
                            <motion.button
                              key={row.team.id}
                              layout
                              initial={{ opacity: 0, x: -16 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ duration: 0.2, delay: idx * 0.04 }}
                              type="button"
                              onClick={() => onSelectNation(row.team.id)}
                              className="w-full flex items-center group cursor-pointer"
                            >
                              {showLogos && (
                                <div className="relative z-10 -mr-2.5 shrink-0 transition-transform group-hover:scale-110">
                                  <NationalFlag code={row.team.code} name={row.team.name} shape="diamond" size="sm" />
                                </div>
                              )}
                              <div
                                className="flex-1 h-10 bg-gradient-to-b from-white via-[#f3f6fa] to-[#e1e8f0] dark:from-[#ffffff] dark:via-[#eef3f9] dark:to-[#d7e1ee] text-slate-900 dark:text-[#0f172a] px-4 flex items-center justify-between gap-2 border border-slate-300/80 dark:border-white shadow-md dark:shadow-[0_10px_24px_rgba(0,0,0,0.5)] group-hover:border-blue-500 dark:group-hover:border-sky-300 transition-all"
                                style={{
                                  clipPath:
                                    'polygon(10px 0%, calc(100% - 10px) 0%, 100% 50%, calc(100% - 10px) 100%, 10px 100%, 0% 50%)',
                                }}
                              >
                                <span className="inline-flex items-center gap-2 min-w-0">
                                  <span
                                    className="w-2.5 h-2.5 rounded-full shrink-0 ring-1 ring-black/15"
                                    style={{ backgroundColor: stripColor === 'transparent' ? '#64748b' : stripColor }}
                                  />
                                  <span className="font-mono text-[11px] font-bold text-slate-500 dark:text-slate-600">
                                    {row.position}
                                  </span>
                                  <span className="font-display text-xs sm:text-sm font-extrabold tracking-wide uppercase truncate dark:text-[#0f172a]">
                                    {row.team.name}
                                  </span>
                                </span>
                                <span className="font-mono text-xs font-extrabold text-blue-700 dark:bg-[#151e34] dark:text-sky-300 dark:px-2 dark:py-0.5 dark:rounded-full shrink-0 tabular-nums">
                                  {row.points}p
                                </span>
                              </div>
                            </motion.button>
                          );
                        })}
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              {/* Center Diamond League Emblem */}
              <div className="lg:col-span-4 flex flex-col items-center justify-center py-6">
                <motion.div
                  key={`badge-${activeLeague}`}
                  initial={{ scale: 0.85, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 220, damping: 18 }}
                  className="relative flex flex-col items-center"
                >
                  {/* White Hexagonal "LEAGUE" Banner */}
                  <div
                    className="relative z-20 px-8 py-1.5 bg-white text-slate-900 font-display text-lg font-extrabold tracking-[0.2em] uppercase shadow-lg border border-slate-200 -mb-5"
                    style={{
                      clipPath: 'polygon(12px 0%, calc(100% - 12px) 0%, 100% 50%, calc(100% - 12px) 100%, 12px 100%, 0% 50%)',
                    }}
                  >
                    LEAGUE
                  </div>

                  {/* Rotated Diamond Core */}
                  <div
                    className="w-36 h-36 sm:w-44 sm:h-44 rotate-45 rounded-2xl flex items-center justify-center shadow-[0_20px_50px_rgba(0,0,0,0.35)] dark:shadow-[0_0_55px_rgba(56,189,248,0.4)] border-4 border-white/85 dark:border-white"
                    style={{ backgroundColor: leagueMeta.color }}
                  >
                    <span className="-rotate-45 font-display text-7xl sm:text-8xl font-black text-white leading-none select-none drop-shadow">
                      {activeLeague}
                    </span>
                  </div>
                </motion.div>

                <div className="mt-8 text-center space-y-1">
                  <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-slate-600 dark:text-sky-200">
                    2026–27 Group Formation
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-300">
                    Ordered #1 → #{groups[0] ? (standings[groups[0]]?.length ?? 4) : 4} · Click any plate for dossier
                  </div>
                </div>
              </div>

              {/* Right Quadrant: Group 2 (Top) & Group 4 (Bottom) */}
              <div className="lg:col-span-4 space-y-8">
                {[groups[1], groups[3]].filter(Boolean).map((gid) => {
                  const rows = standings[gid] ?? [];
                  return (
                    <motion.div key={gid} layout className="space-y-2.5">
                      <div className="text-center font-display text-sm font-extrabold tracking-[0.2em] text-slate-700 dark:text-slate-200 uppercase">
                        GROUP {gid}
                      </div>
                      <div className="space-y-2">
                        {rows.map((row, idx) => {
                          const stripColor = getZoneStripColor(row.zone);
                          return (
                            <motion.button
                              key={row.team.id}
                              layout
                              initial={{ opacity: 0, x: 16 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ duration: 0.2, delay: idx * 0.04 }}
                              type="button"
                              onClick={() => onSelectNation(row.team.id)}
                              className="w-full flex flex-row-reverse items-center group cursor-pointer"
                            >
                              {showLogos && (
                                <div className="relative z-10 -ml-2.5 shrink-0 transition-transform group-hover:scale-110">
                                  <NationalFlag code={row.team.code} name={row.team.name} shape="diamond" size="sm" />
                                </div>
                              )}
                              <div
                                className="flex-1 h-10 bg-gradient-to-b from-white via-[#f3f6fa] to-[#e1e8f0] dark:from-[#ffffff] dark:via-[#eef3f9] dark:to-[#d7e1ee] text-slate-900 dark:text-[#0f172a] px-4 flex items-center justify-between gap-2 border border-slate-300/80 dark:border-white shadow-md dark:shadow-[0_10px_24px_rgba(0,0,0,0.5)] group-hover:border-blue-500 dark:group-hover:border-sky-300 transition-all"
                                style={{
                                  clipPath:
                                    'polygon(10px 0%, calc(100% - 10px) 0%, 100% 50%, calc(100% - 10px) 100%, 10px 100%, 0% 50%)',
                                }}
                              >
                                <span className="font-mono text-xs font-extrabold text-blue-700 dark:bg-[#151e34] dark:text-sky-300 dark:px-2 dark:py-0.5 dark:rounded-full shrink-0 tabular-nums">
                                  {row.points}p
                                </span>
                                <span className="inline-flex items-center gap-2 min-w-0">
                                  <span className="font-display text-xs sm:text-sm font-extrabold tracking-wide uppercase truncate dark:text-[#0f172a]">
                                    {row.team.name}
                                  </span>
                                  <span className="font-mono text-[11px] font-bold text-slate-500 dark:text-slate-600">
                                    {row.position}
                                  </span>
                                  <span
                                    className="w-2.5 h-2.5 rounded-full shrink-0 ring-1 ring-black/15"
                                    style={{ backgroundColor: stripColor === 'transparent' ? '#64748b' : stripColor }}
                                  />
                                </span>
                              </div>
                            </motion.button>
                          );
                        })}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </motion.section>
        ) : viewMode === 'list' ? (
          <motion.section
            key={`list-${activeLeague}`}
            data-testid="league-list-view"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-4 sm:p-6 space-y-5"
          >
            {groups.map((groupId) => {
              const rows = standings[groupId] ?? [];
              return (
                <div key={groupId} className="space-y-2">
                  <div className="flex items-center justify-between px-1">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rotate-45 rounded-[2px]"
                        style={{ backgroundColor: leagueMeta.color }}
                      />
                      <span className="font-display text-sm font-extrabold uppercase tracking-wider text-slate-900 dark:text-white">
                        Group {groupId}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      Pos · W-D-L · GD · Pts · Form
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {rows.map((row) => {
                      const stripColor = getZoneStripColor(row.zone);
                      const move = getMovementIndicator(row);
                      return (
                        <button
                          key={row.team.id}
                          type="button"
                          onClick={() => onSelectNation(row.team.id)}
                          className="w-full rounded-xl bg-white dark:bg-[#0d1530] border border-slate-200 dark:border-white/10 hover:border-blue-500 dark:hover:border-sky-400 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className="w-1 h-7 rounded-full shrink-0"
                              style={{ backgroundColor: stripColor === 'transparent' ? '#64748b' : stripColor }}
                            />
                            <span className="font-mono text-xs font-bold text-slate-500 dark:text-slate-400 w-4">
                              #{row.position}
                            </span>
                            <span className={`text-[10px] ${move.className}`}>{move.symbol}</span>
                            {showLogos ? (
                              <NationalFlag code={row.team.code} name={row.team.name} shape="diamond" size="sm" />
                            ) : (
                              <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200">
                                {row.team.code}
                              </span>
                            )}
                            <span className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                              {row.team.name}
                            </span>
                            <span className="hidden sm:inline-block px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 dark:bg-white/8 text-slate-700 dark:text-slate-300">
                              {row.zoneLabel}
                            </span>
                          </div>

                          <div className="flex items-center gap-4 font-mono tabular-nums text-xs shrink-0">
                            <span className="text-slate-600 dark:text-slate-300">
                              {row.won}-{row.drawn}-{row.lost}
                            </span>
                            <span className="text-slate-700 dark:text-slate-200 w-9 text-right">
                              {row.goalDifference >= 0 ? `+${row.goalDifference}` : row.goalDifference}
                            </span>
                            <span className="font-bold text-sm text-slate-900 dark:text-white w-12 text-right">
                              {row.points} pts
                            </span>
                            <div className="hidden md:flex items-center gap-1">
                              {row.form.map((res, idx) => (
                                <span
                                  key={idx}
                                  className={`w-4 h-4 rounded-full text-[9px] font-bold inline-flex items-center justify-center text-white ${
                                    res === 'W' ? 'bg-[#22B14C]' : res === 'D' ? 'bg-slate-500' : 'bg-[#E52B2B]'
                                  }`}
                                >
                                  {res}
                                </span>
                              ))}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </motion.section>
        ) : (
          <motion.div
            key={`table-${activeLeague}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 gap-6"
          >
            {groups.map((groupId) => {
              const rows = standings[groupId] ?? [];
              return (
                <section
                  key={groupId}
                  className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 overflow-hidden"
                >
                  <div className="px-6 py-4 border-b border-slate-200 dark:border-white/10 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span
                        className="w-3 h-3 rotate-45 rounded-[2px]"
                        style={{ backgroundColor: leagueMeta.color }}
                        aria-hidden="true"
                      />
                      <h2 className="text-xl font-bold text-slate-900 dark:text-white">Group {groupId}</h2>
                    </div>
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      {rows.length} Associations · Official Matrix + Live Sim
                    </span>
                  </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-white/10 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      <th className="py-3 pl-6 pr-3 w-52">Nation</th>
                      <th className="py-3 px-2.5 text-center">Played</th>
                      <th className="py-3 px-2.5 text-center">Won</th>
                      <th className="py-3 px-2.5 text-center">Drawn</th>
                      <th className="py-3 px-2.5 text-center">Lost</th>
                      <th className="py-3 px-2.5 text-center hidden sm:table-cell">For</th>
                      <th className="py-3 px-2.5 text-center hidden sm:table-cell">Against</th>
                      <th className="py-3 px-2.5 text-center">Goal difference</th>
                      <th className="py-3 px-2.5 text-center text-slate-900 dark:text-white font-semibold">Points</th>
                      <th className="py-3 pl-3 pr-6 text-right">Form guide</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-white/8 text-sm">
                    {rows.map((row) => {
                      const isThemed = activeThemeTeamId === row.team.id;
                      const rc = getNationalTeamColors(row.team.id);
                      const stripColor = getZoneStripColor(row.zone);
                      const move = getMovementIndicator(row);

                      return (
                        <tr
                          key={row.team.id}
                          style={
                            isThemed
                              ? { backgroundColor: `${rc.accent}1f` }
                              : undefined
                          }
                          className="hover:bg-slate-50 dark:hover:bg-white/[0.04] transition-colors h-16 relative"
                        >
                          <td className="pl-0 pr-3">
                            <div className="flex items-center gap-3">
                              {/* Left vertical qualification / relegation zone strip */}
                              <span
                                className="w-1 h-10 rounded-r-full shrink-0"
                                style={{ backgroundColor: stripColor }}
                                aria-hidden="true"
                              />
                              <span className="font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300 w-4 text-right">
                                {row.position}
                              </span>
                              <span className={`text-[10px] leading-none ${move.className}`}>
                                {move.symbol}
                              </span>
                              <button
                                type="button"
                                onClick={() => onSelectNation(row.team.id)}
                                className="flex items-center gap-2.5 text-left hover:text-blue-700 dark:hover:text-sky-300 transition-colors cursor-pointer"
                              >
                                {showLogos ? (
                                  <NationalFlag
                                    code={row.team.code}
                                    name={row.team.name}
                                    shape="diamond"
                                    size="sm"
                                  />
                                ) : (
                                  <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300">
                                    {row.team.code}
                                  </span>
                                )}
                                <span
                                  className={`font-semibold whitespace-nowrap ${
                                    isThemed ? 'unl-team-accent' : 'text-slate-900 dark:text-slate-100'
                                  }`}
                                  style={
                                    isThemed
                                      ? (getTeamAccentCssVars(row.team.id) as React.CSSProperties)
                                      : undefined
                                  }
                                >
                                  {row.team.name}
                                </span>
                              </button>
                            </div>
                          </td>
                          <td className="px-2.5 text-center font-mono tabular-nums text-xs text-slate-700 dark:text-slate-300">
                            {row.played}
                          </td>
                          <td className="px-2.5 text-center font-mono tabular-nums text-xs text-slate-700 dark:text-slate-300">
                            {row.won}
                          </td>
                          <td className="px-2.5 text-center font-mono tabular-nums text-xs text-slate-700 dark:text-slate-300">
                            {row.drawn}
                          </td>
                          <td className="px-2.5 text-center font-mono tabular-nums text-xs text-slate-700 dark:text-slate-300">
                            {row.lost}
                          </td>
                          <td className="px-2.5 text-center font-mono tabular-nums text-xs text-slate-700 dark:text-slate-300 hidden sm:table-cell">
                            {row.goalsFor}
                          </td>
                          <td className="px-2.5 text-center font-mono tabular-nums text-xs text-slate-700 dark:text-slate-300 hidden sm:table-cell">
                            {row.goalsAgainst}
                          </td>
                          <td className="px-2.5 text-center font-mono tabular-nums text-xs text-slate-800 dark:text-slate-200">
                            {row.goalDifference}
                          </td>
                          <td className="px-2.5 text-center font-mono tabular-nums text-sm font-bold text-slate-900 dark:text-white">
                            {row.points}
                          </td>
                          <td className="pl-3 pr-6 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {row.form.map((res, idx) => {
                                const isLast = idx === row.form.length - 1;
                                const bgClass =
                                  res === 'W'
                                    ? 'bg-[#22B14C] text-white'
                                    : res === 'D'
                                    ? 'bg-slate-400 dark:bg-slate-600 text-white dark:text-slate-100'
                                    : 'bg-[#E52B2B] text-white';
                                return (
                                  <span key={idx} className="flex flex-col items-center">
                                    <span
                                      className={`w-5 h-5 rounded-full text-[10px] font-bold inline-flex items-center justify-center ${bgClass}`}
                                    >
                                      {res}
                                    </span>
                                    {isLast && (
                                      <span
                                        className={`w-3.5 h-0.5 mt-0.5 rounded-full ${
                                          res === 'W'
                                            ? 'bg-[#22B14C]'
                                            : res === 'D'
                                            ? 'bg-slate-400'
                                            : 'bg-[#E52B2B]'
                                        }`}
                                      />
                                    )}
                                  </span>
                                );
                              })}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Bottom Dot Zone Legend matching UEFA Groups card */}
              <div className="px-6 py-3 border-t border-slate-200 dark:border-white/10 bg-slate-100/90 dark:bg-[#0a1024]/70 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-700 dark:text-slate-300">
                <div className="flex flex-wrap items-center gap-4">
                  {activeLeague === 'A' && (
                    <>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#F97316]" />
                        <span>Quarterfinals</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#F5B800]" />
                        <span>A/B Play-offs</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#E52B2B]" />
                        <span>Relegated</span>
                      </span>
                    </>
                  )}
                  {(activeLeague === 'B' || activeLeague === 'C') && (
                    <>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#22B14C]" />
                        <span>Promoted</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#F5B800]" />
                        <span>Promotion / Relegation Play-offs</span>
                      </span>
                    </>
                  )}
                  {activeLeague === 'D' && (
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#22B14C]" />
                      <span>2028–29 Transition to 18-Team League C</span>
                    </span>
                  )}
                </div>
                <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                  Latest result underlined in Form guide
                </span>
              </div>
            </section>
          );
        })}
          </motion.div>
        )}
      </AnimatePresence>

      <section className="unl-glass rounded-xl border border-slate-200 dark:border-white/12 p-5">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-2">
          Official UEFA Article 15 Tie-Breaking &amp; Article 19 2026–27 Transition Rules
        </h3>
        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          Tied teams are ranked sequentially by: (1) Head-to-head points, (2) Head-to-head goal
          difference, (3) Head-to-head goals scored, (4) Overall goal difference, (5) Overall goals
          scored, (6) Away goals scored, (7) Overall wins, and (8) UEFA Nations League ranking.
          Cross-group 3rd/4th-place rankings determine League A’s 2028–29 three-league transition
          cutoffs.
        </p>
      </section>
    </div>
  );
};
