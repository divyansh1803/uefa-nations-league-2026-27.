import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeftRight,
  Award,
  Calendar,
  FileText,
  LayoutGrid,
  MapPin,
  Search,
  Shield,
  Trophy,
  Users,
} from 'lucide-react';
import { FixtureMatch, InternationalPlayer, LeagueId, NationalTeam } from '../../types/competition';
import { TEAM_BY_ID } from '../../data/nationalTeams';
import { INITIAL_FIXTURES } from '../../data/fixtures';
import {
  NATIONAL_CAPTAINS,
  NationalCaptain,
} from '../../data/nationalCaptains';
import { getNationalTeamColors, getTeamAccentCssVars } from '../../data/nationalTeamColors';
import { getCoachNationality } from '../../data/coachNationalities';
import {
  LATEST_LINEUPS,
  LatestLineupPlayer,
  LatestMatchLineup,
  POSITION_ABBREVIATIONS_BY_CATEGORY,
  PositionCategory,
  getPositionCategory,
} from '../../data/latestLineups';
import { NationalFlag } from '../shared/NationalFlag';
import { PersonPortrait } from '../shared/PersonPortrait';
import { WorldCupBadge, getWorldCupWinnerInfo, hasWonWorldCup } from '../shared/WorldCupBadge';
import { getPlayerPortraitSourceKind } from '../../services/playerImageService';
import {
  CaptainRosterCard,
  CoachRosterCard,
  RosterDossierModal,
} from '../players/RosterDossierCards';
import {
  BroadcastCoachCohort,
  BroadcastCoachGraphic,
} from '../players/BroadcastCoachGraphic';
import { PlayerOfTheMatchDashboard } from '../players/PlayerOfTheMatchDashboard';
import { SquadDepthHeatmap } from '../players/SquadDepthHeatmap';
import { CaptaincyReportSection } from '../players/CaptaincyReportSection';

interface PlayerHubViewProps {
  players: InternationalPlayer[];
  teams: NationalTeam[];
  fixtures?: FixtureMatch[];
  onSelectNation: (teamId: string) => void;
}

type PlayerSubTab = 'players' | 'captains' | 'captaincy-report' | 'coaches' | 'potm' | 'lineups';
type CaptainStatusFilter = 'ALL' | NationalCaptain['captaincyStatus'];

const POSITION_CATEGORY_STYLES: Record<
  PositionCategory,
  {
    label: string;
    shortLabel: string;
    hex: string;
    markerBg: string;
    markerRing: string;
    abbrChip: string;
    rowBadge: string;
    dotBg: string;
  }
> = {
  GK: {
    label: 'Goalkeeper',
    shortLabel: 'GK',
    hex: '#F59E0B',
    markerBg: 'bg-amber-400 text-slate-950 border-amber-100',
    markerRing: 'ring-amber-300/80',
    abbrChip: 'bg-amber-500/95 text-slate-950 border-amber-200',
    rowBadge: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40',
    dotBg: 'bg-amber-400',
  },
  DEF: {
    label: 'Defenders',
    shortLabel: 'DEF',
    hex: '#3B82F6',
    markerBg: 'bg-blue-600 text-white border-sky-200',
    markerRing: 'ring-sky-300/80',
    abbrChip: 'bg-blue-700/95 text-white border-sky-300/80',
    rowBadge: 'bg-blue-500/15 text-blue-700 dark:text-sky-300 border-blue-500/40',
    dotBg: 'bg-blue-500',
  },
  MID: {
    label: 'Midfielders',
    shortLabel: 'MID',
    hex: '#10B981',
    markerBg: 'bg-emerald-600 text-white border-emerald-200',
    markerRing: 'ring-emerald-300/80',
    abbrChip: 'bg-emerald-700/95 text-white border-emerald-300/80',
    rowBadge: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40',
    dotBg: 'bg-emerald-500',
  },
  FWD: {
    label: 'Forwards',
    shortLabel: 'FWD',
    hex: '#EF4444',
    markerBg: 'bg-rose-600 text-white border-rose-200',
    markerRing: 'ring-rose-300/80',
    abbrChip: 'bg-rose-700/95 text-white border-rose-300/80',
    rowBadge: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/40',
    dotBg: 'bg-rose-500',
  },
};

function getShortPitchSurname(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length <= 1) return fullName;
  if (parts.length === 2) return parts[1];
  return parts.slice(1).join(' ');
}

interface LatestLineupsPitchBoardProps {
  leagueFilter: 'ALL' | LeagueId;
  search: string;
  onResetFilters: () => void;
  onSelectNation: (teamId: string) => void;
}

export const LatestLineupsPitchBoard: React.FC<LatestLineupsPitchBoardProps> = ({
  leagueFilter,
  search,
  onResetFilters,
  onSelectNation,
}) => {
  const filteredLineups = useMemo(() => {
    const q = search.trim().toLowerCase();
    return LATEST_LINEUPS.filter((lineup) => {
      if (leagueFilter !== 'ALL') {
        const teamMeta = TEAM_BY_ID.get(lineup.teamId);
        if (teamMeta && teamMeta.league !== leagueFilter) return false;
      }
      if (!q) return true;
      return (
        lineup.teamName.toLowerCase().includes(q) ||
        lineup.teamCode.toLowerCase().includes(q) ||
        lineup.opponent.toLowerCase().includes(q) ||
        lineup.venue.toLowerCase().includes(q) ||
        lineup.formation.toLowerCase().includes(q) ||
        lineup.players.some(
          (pl) =>
            pl.name.toLowerCase().includes(q) ||
            pl.position.toLowerCase().includes(q) ||
            pl.roleLabel.toLowerCase().includes(q)
        )
      );
    });
  }, [leagueFilter, search]);

  const [selectedTeamId, setSelectedTeamId] = useState<string>(LATEST_LINEUPS[0].teamId);
  const [selectedPlayerName, setSelectedPlayerName] = useState<string | null>(null);
  const [highlightedCategory, setHighlightedCategory] = useState<PositionCategory | null>(null);

  const activeLineup: LatestMatchLineup | undefined =
    filteredLineups.find((l) => l.teamId === selectedTeamId) ?? filteredLineups[0];

  const activePlayer: LatestLineupPlayer | undefined = useMemo(() => {
    if (!activeLineup) return undefined;
    if (selectedPlayerName) {
      const match = activeLineup.players.find((p) => p.name === selectedPlayerName);
      if (match) return match;
    }
    return activeLineup.players.find((p) => p.isCaptain) ?? activeLineup.players[0];
  }, [activeLineup, selectedPlayerName]);

  const categoryCounts = useMemo(() => {
    const counts: Record<PositionCategory, number> = { GK: 0, DEF: 0, MID: 0, FWD: 0 };
    if (!activeLineup) return counts;
    for (const pl of activeLineup.players) {
      counts[getPositionCategory(pl.position)] += 1;
    }
    return counts;
  }, [activeLineup]);

  const deployedAbbreviations = useMemo(() => {
    if (!activeLineup) return new Set<string>();
    return new Set(activeLineup.players.map((p) => p.position.toUpperCase()));
  }, [activeLineup]);

  if (!activeLineup) {
    return (
      <div className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-10 text-center space-y-3">
        <p className="text-sm text-slate-600 dark:text-slate-300">
          No November 2026 confirmed matchday lineups match your active league or search filter.
        </p>
        <button
          type="button"
          onClick={onResetFilters}
          className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-500 transition-colors cursor-pointer"
        >
          Show All {LATEST_LINEUPS.length} Confirmed Lineups
        </button>
      </div>
    );
  }

  const teamColors = getNationalTeamColors(activeLineup.teamId);
  const activeTeamMeta = TEAM_BY_ID.get(activeLineup.teamId);
  const activeManagerWonWc = hasWonWorldCup(activeTeamMeta?.manager);

  return (
    <section
      className="space-y-4"
      data-testid="latest-lineups-pitch-board"
      aria-label="Latest Confirmed Lineups Pitch Tactical Board"
    >
      {/* Nation Selector Bar */}
      <div className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <LayoutGrid className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Latest Confirmed Starting XIs — All {LATEST_LINEUPS.length} UEFA Nations</span>
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Interactive tactical boards for all {LATEST_LINEUPS.length} UEFA Nations League squads ({filteredLineups.length} shown) with position-coded markers.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Quick select nation lineup"
              value={activeLineup.teamId}
              onChange={(e) => {
                setSelectedTeamId(e.target.value);
                setSelectedPlayerName(null);
              }}
              className="bg-slate-100 dark:bg-[#0a1024] border border-slate-300 dark:border-white/15 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-900 dark:text-white"
            >
              {filteredLineups.map((l) => (
                <option key={l.teamId} value={l.teamId}>
                  {l.teamName} ({l.formation})
                </option>
              ))}
            </select>
            <div className="flex flex-wrap items-center gap-1.5">
              {(['GK', 'DEF', 'MID', 'FWD'] as const).map((cat) => {
                const st = POSITION_CATEGORY_STYLES[cat];
                const isFocused = highlightedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setHighlightedCategory((prev) => (prev === cat ? null : cat))}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer transition-all whitespace-nowrap shrink-0 ${
                      isFocused
                        ? `${st.rowBadge} ring-1 ring-current`
                        : 'bg-slate-100 dark:bg-[#0a1024] border-slate-300 dark:border-white/12 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <span className={`w-2.5 h-2.5 rounded-full ${st.dotBg}`} />
                    <span>{st.shortLabel}</span>
                    <span className="font-mono opacity-80">({categoryCounts[cat]})</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 xl:grid-cols-9 gap-1.5 max-h-56 overflow-y-auto pr-1">
          {filteredLineups.map((lineup) => {
            const isSelected = lineup.teamId === activeLineup.teamId;
            const nc = getNationalTeamColors(lineup.teamId);
            return (
              <button
                key={lineup.teamId}
                type="button"
                data-testid={`lineup-team-btn-${lineup.teamId}`}
                onClick={() => {
                  setSelectedTeamId(lineup.teamId);
                  setSelectedPlayerName(null);
                }}
                style={isSelected ? { borderColor: nc.accent } : undefined}
                className={`rounded-xl px-2.5 py-2 border text-left transition-all cursor-pointer flex items-center gap-2 ${
                  isSelected
                    ? 'bg-slate-900 text-white dark:bg-[#111936] shadow-md'
                    : 'bg-slate-50 dark:bg-[#0a1024] border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-200 hover:border-slate-400 dark:hover:border-white/25'
                }`}
              >
                <NationalFlag code={lineup.teamCode} shape="rect" size="xs" />
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-bold truncate">{lineup.teamName}</div>
                  <div
                    className={`text-[9px] font-mono truncate ${
                      isSelected ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {lineup.formation}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Tactical Board + Starting XI Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Interactive Football Pitch */}
        <div className="lg:col-span-7 unl-glass rounded-2xl border border-slate-200 dark:border-white/12 overflow-hidden">
          <div className="h-1.5 w-full" style={{ background: teamColors.gradient }} />

          <div className="p-4 border-b border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <NationalFlag code={activeLineup.teamCode} shape="diamond" size="md" />
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                    {activeLineup.teamName} {activeLineup.opponent}
                  </h3>
                  <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/40 text-emerald-700 dark:text-emerald-300 font-mono text-xs font-bold">
                    {activeLineup.formation}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {activeLineup.matchDate}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    {activeLineup.venue}
                  </span>
                  {activeTeamMeta?.manager && (
                    <span className="inline-flex items-center gap-1.5 flex-wrap text-slate-700 dark:text-slate-200 font-medium">
                      <span>Head Coach: {activeTeamMeta.manager}</span>
                      {activeManagerWonWc && (
                        <WorldCupBadge
                          person={activeTeamMeta.manager}
                          variant="inline"
                          size="md"
                        />
                      )}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSelectNation(activeLineup.teamId)}
              className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-[#0a1024] border border-slate-300 dark:border-white/15 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-blue-500 dark:hover:border-sky-400 transition-colors cursor-pointer shrink-0"
            >
              Open Nation Dossier
            </button>
          </div>

          <div className="p-3 sm:p-4">
            <div
              className="relative w-full aspect-[3/4] min-h-[470px] max-h-[660px] mx-auto rounded-2xl overflow-hidden border-2 border-emerald-950/80 dark:border-emerald-400/25 shadow-inner select-none"
              style={{
                background:
                  'repeating-linear-gradient(180deg, #0b3a24 0%, #0b3a24 9.09%, #0e462c 9.09%, #0e462c 18.18%)',
              }}
            >
              {/* Pitch SVG Markings */}
              <svg
                viewBox="0 0 100 133"
                preserveAspectRatio="none"
                className="absolute inset-0 w-full h-full pointer-events-none"
                aria-hidden="true"
              >
                {/* Outer touchline & goal lines */}
                <rect
                  x="4"
                  y="4"
                  width="92"
                  height="125"
                  fill="none"
                  stroke="rgba(255,255,255,0.42)"
                  strokeWidth="0.6"
                />
                {/* Halfway line */}
                <line
                  x1="4"
                  y1="66.5"
                  x2="96"
                  y2="66.5"
                  stroke="rgba(255,255,255,0.42)"
                  strokeWidth="0.6"
                />
                {/* Center circle & spot */}
                <circle
                  cx="50"
                  cy="66.5"
                  r="11.5"
                  fill="none"
                  stroke="rgba(255,255,255,0.42)"
                  strokeWidth="0.6"
                />
                <circle cx="50" cy="66.5" r="0.8" fill="rgba(255,255,255,0.6)" />

                {/* Top (Attacking) Penalty Area & Goal Area */}
                <rect
                  x="22"
                  y="4"
                  width="56"
                  height="19"
                  fill="none"
                  stroke="rgba(255,255,255,0.42)"
                  strokeWidth="0.6"
                />
                <rect
                  x="36"
                  y="4"
                  width="28"
                  height="7"
                  fill="none"
                  stroke="rgba(255,255,255,0.42)"
                  strokeWidth="0.6"
                />
                <circle cx="50" cy="16.5" r="0.7" fill="rgba(255,255,255,0.6)" />
                <path
                  d="M 40.5 23 A 11.5 11.5 0 0 0 59.5 23"
                  fill="none"
                  stroke="rgba(255,255,255,0.42)"
                  strokeWidth="0.6"
                />

                {/* Bottom (Defending) Penalty Area & Goal Area */}
                <rect
                  x="22"
                  y="110"
                  width="56"
                  height="19"
                  fill="none"
                  stroke="rgba(255,255,255,0.42)"
                  strokeWidth="0.6"
                />
                <rect
                  x="36"
                  y="122"
                  width="28"
                  height="7"
                  fill="none"
                  stroke="rgba(255,255,255,0.42)"
                  strokeWidth="0.6"
                />
                <circle cx="50" cy="116.5" r="0.7" fill="rgba(255,255,255,0.6)" />
                <path
                  d="M 40.5 110 A 11.5 11.5 0 0 1 59.5 110"
                  fill="none"
                  stroke="rgba(255,255,255,0.42)"
                  strokeWidth="0.6"
                />

                {/* Corner arcs */}
                <path d="M 4 6.5 A 2.5 2.5 0 0 0 6.5 4" fill="none" stroke="rgba(255,255,255,0.42)" strokeWidth="0.55" />
                <path d="M 93.5 4 A 2.5 2.5 0 0 0 96 6.5" fill="none" stroke="rgba(255,255,255,0.42)" strokeWidth="0.55" />
                <path d="M 4 126.5 A 2.5 2.5 0 0 1 6.5 129" fill="none" stroke="rgba(255,255,255,0.42)" strokeWidth="0.55" />
                <path d="M 93.5 129 A 2.5 2.5 0 0 1 96 126.5" fill="none" stroke="rgba(255,255,255,0.42)" strokeWidth="0.55" />
              </svg>

              {/* Attacking Direction Watermark */}
              <div className="absolute top-2 left-3 text-[9px] font-mono uppercase tracking-[0.2em] text-emerald-200/70 pointer-events-none">
                Attack ▲
              </div>

              {/* Player Position Markers */}
              {activeLineup.players.map((pl) => {
                const cat = getPositionCategory(pl.position);
                const catStyle = POSITION_CATEGORY_STYLES[cat];
                const isActive = activePlayer?.name === pl.name;
                const dimmed =
                  highlightedCategory !== null && highlightedCategory !== cat && !isActive;

                return (
                  <button
                    key={`${activeLineup.teamId}-${pl.name}-${pl.position}`}
                    type="button"
                    data-testid={`pitch-marker-${pl.position}`}
                    onClick={() => setSelectedPlayerName(pl.name)}
                    onMouseEnter={() => setSelectedPlayerName(pl.name)}
                    style={{ left: `${pl.x}%`, top: `${pl.y}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center group cursor-pointer transition-all duration-150 focus:outline-none ${
                      isActive ? 'z-30 scale-110' : 'z-20 hover:scale-105 hover:z-30'
                    } ${dimmed ? 'opacity-35' : 'opacity-100'}`}
                    title={`${pl.name} · ${pl.position} (${pl.roleLabel})`}
                  >
                    <div className="relative flex items-center justify-center">
                      <span
                        className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full border-2 font-mono font-extrabold text-xs sm:text-sm flex items-center justify-center shadow-[0_6px_16px_rgba(0,0,0,0.45)] transition-shadow ${
                          catStyle.markerBg
                        } ${isActive ? `ring-4 ${catStyle.markerRing}` : ''}`}
                      >
                        {pl.shirtNumber ?? pl.position}
                      </span>
                      <span
                        className={`absolute -top-1.5 -right-2.5 px-1 py-px rounded text-[8px] font-mono font-extrabold border shadow ${catStyle.abbrChip}`}
                      >
                        {pl.position}
                      </span>
                      {pl.isCaptain && (
                        <span className="absolute -top-1.5 -left-2 w-4 h-4 rounded-full bg-[#F5B800] text-[#050814] border border-white font-mono font-black text-[9px] flex items-center justify-center shadow">
                          C
                        </span>
                      )}
                    </div>
                    <span
                      className={`mt-1 px-1.5 py-0.5 rounded text-[10px] sm:text-[11px] font-semibold whitespace-nowrap border shadow-md transition-colors ${
                        isActive
                          ? 'bg-white text-slate-950 border-white font-bold'
                          : 'bg-[#050814]/90 text-white border-white/20 group-hover:bg-[#0c142e]'
                      }`}
                    >
                      {getShortPitchSurname(pl.name)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Selected Player Focus + Full Starting XI + Position Abbreviations Key */}
        <div className="lg:col-span-5 space-y-4">
          {/* Active Player Inspection Box */}
          {activePlayer && (
            <div className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-4 space-y-2.5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Selected Tactical Assignment
                  </div>
                  <div className="flex items-center gap-2 flex-wrap mt-0.5">
                    <span className="text-base font-bold text-slate-900 dark:text-white">
                      {activePlayer.name}
                    </span>
                    <WorldCupBadge person={activePlayer.name} variant="inline" size="md" />
                    {activePlayer.isCaptain && (
                      <span className="px-1.5 py-0.5 rounded bg-[#F5B800]/20 border border-[#F5B800]/55 text-amber-700 dark:text-[#F5B800] text-[10px] font-mono font-bold">
                        CAPTAIN
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                    {activePlayer.roleLabel}
                    {activePlayer.shirtNumber ? ` · Shirt #${activePlayer.shirtNumber}` : ''}
                  </div>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-lg border font-mono text-xs font-extrabold shrink-0 ${
                    POSITION_CATEGORY_STYLES[getPositionCategory(activePlayer.position)].rowBadge
                  }`}
                >
                  {activePlayer.position} ·{' '}
                  {POSITION_CATEGORY_STYLES[getPositionCategory(activePlayer.position)].shortLabel}
                </span>
              </div>
              {hasWonWorldCup(activePlayer.name) && (
                <WorldCupBadge person={activePlayer.name} variant="banner" />
              )}
              <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-200 dark:border-white/10">
                {activeLineup.sourceNote}
              </div>
            </div>
          )}

          {/* Starting XI Interactive List */}
          <div className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-mono uppercase tracking-wider font-bold text-slate-700 dark:text-slate-200">
                Starting XI ({activeLineup.players.length})
              </h4>
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                Click any player to spotlight
              </span>
            </div>
            <div className="divide-y divide-slate-200/80 dark:divide-white/8">
              {activeLineup.players.map((pl) => {
                const cat = getPositionCategory(pl.position);
                const catStyle = POSITION_CATEGORY_STYLES[cat];
                const isActive = activePlayer?.name === pl.name;
                return (
                  <button
                    key={`${activeLineup.teamId}-row-${pl.name}`}
                    type="button"
                    onClick={() => setSelectedPlayerName(pl.name)}
                    className={`w-full py-2 px-2.5 -mx-1 rounded-lg flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-slate-200/80 dark:bg-white/10'
                        : 'hover:bg-slate-100 dark:hover:bg-white/5'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-6 text-center font-mono text-xs font-bold text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                        {pl.shirtNumber ?? '—'}
                      </span>
                      <span
                        className={`w-11 text-center py-0.5 rounded border font-mono text-[10px] font-bold shrink-0 ${catStyle.rowBadge}`}
                      >
                        {pl.position}
                      </span>
                      <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {pl.name}
                      </span>
                      {getWorldCupWinnerInfo(pl.name) && (
                        <WorldCupBadge person={pl.name} variant="inline" />
                      )}
                      {pl.isCaptain && (
                        <span className="text-[10px] font-mono font-bold text-amber-600 dark:text-[#F5B800] shrink-0">
                          (C)
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[120px] shrink-0">
                      {pl.roleLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Position Abbreviations Color Key */}
          <div className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-mono uppercase tracking-wider font-bold text-slate-700 dark:text-slate-200">
                Position Abbreviations &amp; Color Key
              </h4>
              {highlightedCategory && (
                <button
                  type="button"
                  onClick={() => setHighlightedCategory(null)}
                  className="text-[11px] font-semibold text-blue-600 dark:text-sky-300 hover:underline cursor-pointer"
                >
                  Reset Highlight
                </button>
              )}
            </div>

            <div className="space-y-2.5">
              {(['GK', 'DEF', 'MID', 'FWD'] as const).map((cat) => {
                const st = POSITION_CATEGORY_STYLES[cat];
                const abbrs = POSITION_ABBREVIATIONS_BY_CATEGORY[cat];
                return (
                  <div key={cat} className="space-y-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-800 dark:text-slate-200">
                      <span className={`w-2.5 h-2.5 rounded-full ${st.dotBg}`} />
                      <span>{st.label}</span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {abbrs.map((abbr) => {
                        const isDeployed = deployedAbbreviations.has(abbr);
                        return (
                          <span
                            key={abbr}
                            className={`px-1.5 py-0.5 rounded font-mono text-[10px] border ${
                              isDeployed
                                ? `${st.rowBadge} font-bold`
                                : 'bg-slate-100/80 dark:bg-[#0a1024] border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {abbr}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

const GLOBAL_NON_EUROPEAN_CLUBS = new Set([
  'Al-Nassr',
  'Al-Hilal',
  'Al-Ahli',
  'Al-Qadsiah',
  'Al-Ittihad',
  'Al-Shabab',
  'Al-Diriyah',
  'Al-Rayyan',
  'Al-Sadd',
  'Al-Duhail',
  'Al Jazira',
  'Orlando City',
  'Chicago Fire',
  'Los Angeles FC',
  'LA Galaxy',
  'New England Revolution',
  'New York Red Bulls',
  'Vancouver Whitecaps',
  'Corinthians',
  'Belgrano',
  'Dalian Yingbo',
  'Esteghlal',
  'Incheon United',
]);

export const PlayerHubView: React.FC<PlayerHubViewProps> = ({
  players,
  teams,
  fixtures = INITIAL_FIXTURES,
  onSelectNation,
}) => {
  const [subTab, setSubTab] = useState<PlayerSubTab>('players');
  const [leagueFilter, setLeagueFilter] = useState<'ALL' | LeagueId>('ALL');
  const [posFilter, setPosFilter] = useState<'ALL' | 'GK' | 'DEF' | 'MID' | 'FWD'>('ALL');
  const [globalClubsOnly, setGlobalClubsOnly] = useState(false);
  const [foreignCoachesOnly, setForeignCoachesOnly] = useState(false);
  const [captainStatusFilter, setCaptainStatusFilter] = useState<CaptainStatusFilter>('ALL');
  const [search, setSearch] = useState('');
  const [compareA, setCompareA] = useState('mbappe');
  const [compareB, setCompareB] = useState('haaland');
  const [selectedPlayerId, setSelectedPlayerId] = useState<string>('rodri');
  const [selectedCoachTeamId, setSelectedCoachTeamId] = useState<string>('ger');
  const [coachViewMode, setCoachViewMode] = useState<'both' | 'broadcast' | 'cards'>('both');
  const [coachBroadcastCohort, setCoachBroadcastCohort] =
    useState<BroadcastCoachCohort>('new-league-a');
  const [dossierState, setDossierState] = useState<{
    mode: 'coach' | 'captain';
    team?: NationalTeam;
    captain?: NationalCaptain;
  } | null>(null);

  const captainCounts = useMemo(() => {
    let verified = 0;
    let matchOnly = 0;
    let pending = 0;
    for (const c of NATIONAL_CAPTAINS) {
      if (c.captaincyStatus === 'verified') verified += 1;
      else if (c.captaincyStatus === 'match-captain-only') matchOnly += 1;
      else pending += 1;
    }
    return { verified, matchOnly, pending };
  }, []);

  const captainsList = useMemo(() => {
    const q = search.trim().toLowerCase();
    const statusPriority: Record<NationalCaptain['captaincyStatus'], number> = {
      verified: 0,
      'match-captain-only': 1,
      pending: 2,
    };

    return NATIONAL_CAPTAINS.filter((c) =>
      leagueFilter === 'ALL' ? true : c.league === leagueFilter
    )
      .filter((c) =>
        captainStatusFilter === 'ALL' ? true : c.captaincyStatus === captainStatusFilter
      )
      .filter((c) => {
        if (!q) return true;
        return (
          c.country.toLowerCase().includes(q) ||
          c.group.toLowerCase().includes(q) ||
          (c.captain ?? '').toLowerCase().includes(q) ||
          (c.currentClub ?? '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const rankDiff = statusPriority[a.captaincyStatus] - statusPriority[b.captaincyStatus];
        if (rankDiff !== 0) return rankDiff;
        return a.country.localeCompare(b.country);
      });
  }, [leagueFilter, captainStatusFilter, search]);

  const filteredPlayers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return players
      .filter((p) => (leagueFilter === 'ALL' ? true : p.league === leagueFilter))
      .filter((p) => (posFilter === 'ALL' ? true : p.position === posFilter))
      .filter((p) => (!globalClubsOnly ? true : GLOBAL_NON_EUROPEAN_CLUBS.has(p.club)))
      .filter((p) =>
        !q
          ? true
          : p.name.toLowerCase().includes(q) ||
            p.teamName.toLowerCase().includes(q) ||
            p.club.toLowerCase().includes(q)
      )
      .sort((a, b) => b.unlGoals + b.unlAssists - (a.unlGoals + a.unlAssists));
  }, [players, leagueFilter, posFilter, globalClubsOnly, search]);

  const coachNationalityStats = useMemo(() => {
    let foreign = 0;
    for (const t of teams) {
      if (getCoachNationality(t.id, t.code, t.name).code !== t.code) {
        foreign += 1;
      }
    }
    return {
      total: teams.length,
      foreign,
      domestic: teams.length - foreign,
    };
  }, [teams]);

  const coachesList = useMemo(() => {
    const q = search.trim().toLowerCase();
    return teams
      .filter((t) => (leagueFilter === 'ALL' ? true : t.league === leagueFilter))
      .filter((t) => {
        if (!foreignCoachesOnly) return true;
        return getCoachNationality(t.id, t.code, t.name).code !== t.code;
      })
      .filter((t) => {
        if (!q) return true;
        const nat = getCoachNationality(t.id, t.code, t.name);
        return (
          t.manager.toLowerCase().includes(q) ||
          t.name.toLowerCase().includes(q) ||
          t.playingStyle.toLowerCase().includes(q) ||
          nat.country.toLowerCase().includes(q) ||
          nat.demonym.toLowerCase().includes(q) ||
          nat.code.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.managerWinPct - a.managerWinPct);
  }, [teams, leagueFilter, foreignCoachesOnly, search]);

  const playerA = players.find((p) => p.id === compareA) ?? players[0];
  const playerB = players.find((p) => p.id === compareB) ?? players[1];

  const selectedPlayer = useMemo(
    () =>
      filteredPlayers.find((p) => p.id === selectedPlayerId) ??
      players.find((p) => p.id === selectedPlayerId) ??
      filteredPlayers[0] ??
      players[0],
    [filteredPlayers, players, selectedPlayerId]
  );

  const selectedCoachTeam = useMemo(
    () =>
      coachesList.find((t) => t.id === selectedCoachTeamId) ??
      teams.find((t) => t.id === selectedCoachTeamId) ??
      TEAM_BY_ID.get(selectedCoachTeamId) ??
      coachesList[0] ??
      teams[0],
    [coachesList, teams, selectedCoachTeamId]
  );

  return (
    <div className="space-y-6">
      {/* Header & Sub-Tabs */}
      <div className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-5 space-y-4">
        <div className="flex flex-col gap-3">
          <div>
            <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
              International Players, 54 Captains &amp; 54 Head Coaches
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              Complete UEFA Nations League squad stars, verified 2026–27 national captains registry, and 54-nation head coaches roster
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'players' as const, label: `International Players (${players.length})`, icon: Users },
              { id: 'lineups' as const, label: `Latest Lineups (${LATEST_LINEUPS.length})`, icon: LayoutGrid },
              { id: 'potm' as const, label: 'Player of the Match Awards', icon: Trophy },
              { id: 'captains' as const, label: `Captains Corner (54)`, icon: Award },
              { id: 'captaincy-report' as const, label: `Captaincy Report (54)`, icon: FileText },
              { id: 'coaches' as const, label: `Head Coaches Roster (54)`, icon: Shield },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  data-testid={`player-hub-tab-${t.id}`}
                  onClick={() => setSubTab(t.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    subTab === t.id
                      ? 'unl-active-tab text-white'
                      : 'bg-slate-100 dark:bg-[#0a1024] border border-slate-300 dark:border-white/12 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-200 dark:border-white/10">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-500 dark:text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter name, nation, club or style..."
              aria-label="Filter players captains or coaches"
              className="pl-9 pr-3 py-2 rounded-lg bg-slate-100 dark:bg-[#0a1024] border border-slate-300 dark:border-white/15 text-xs text-slate-900 dark:text-white placeholder:text-slate-500 w-64 focus:outline-none focus:border-blue-500 dark:focus:border-sky-400"
            />
          </div>

          {(['ALL', 'A', 'B', 'C', 'D'] as const).map((lg) => (
            <button
              key={lg}
              type="button"
              onClick={() => setLeagueFilter(lg)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                leagueFilter === lg
                  ? 'bg-blue-600 dark:bg-sky-500/25 border border-blue-600 dark:border-sky-400 text-white'
                  : 'bg-slate-100 dark:bg-[#0a1024] border border-slate-300 dark:border-white/12 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {lg === 'ALL' ? 'All Leagues' : `League ${lg}`}
            </button>
          ))}

          {subTab === 'players' && (
            <>
              {(['ALL', 'GK', 'DEF', 'MID', 'FWD'] as const).map((pos) => (
                <button
                  key={pos}
                  type="button"
                  onClick={() => setPosFilter(pos)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-mono cursor-pointer ${
                    posFilter === pos
                      ? 'bg-[#F5B800] text-[#091026] font-bold'
                      : 'bg-slate-100 dark:bg-[#0a1024] border border-slate-300 dark:border-white/12 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {pos}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setGlobalClubsOnly((v) => !v)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                  globalClubsOnly
                    ? 'bg-emerald-600 text-white border border-emerald-500'
                    : 'bg-slate-100 dark:bg-[#0a1024] border border-slate-300 dark:border-white/12 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Global Clubs (Non-UEFA)
              </button>
            </>
          )}

          {subTab === 'captains' && (
            <div className="flex flex-wrap items-center gap-1.5 ml-auto">
              {[
                { id: 'ALL' as const, label: `All (${NATIONAL_CAPTAINS.length})` },
                { id: 'verified' as const, label: `Verified (${captainCounts.verified})` },
                { id: 'match-captain-only' as const, label: `Match Captain (${captainCounts.matchOnly})` },
                { id: 'pending' as const, label: `Pending (${captainCounts.pending})` },
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setCaptainStatusFilter(st.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                    captainStatusFilter === st.id
                      ? 'bg-[#F5B800] text-[#091026] font-bold'
                      : 'bg-slate-100 dark:bg-[#0a1024] border border-slate-300 dark:border-white/12 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          )}

          {subTab === 'coaches' && (
            <div className="flex flex-wrap items-center gap-2 ml-auto">
              <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0a1024] border border-slate-300 dark:border-white/12">
                {(
                  [
                    { id: 'both' as const, label: 'Broadcast + Cards' },
                    { id: 'broadcast' as const, label: 'Broadcast Only' },
                    { id: 'cards' as const, label: 'Cards Only' },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    data-testid={`coach-view-mode-${mode.id}`}
                    onClick={() => setCoachViewMode(mode.id)}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      coachViewMode === mode.id
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setForeignCoachesOnly((v) => !v)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  foreignCoachesOnly
                    ? 'bg-[#F5B800] text-[#091026] font-bold border border-[#F5B800]'
                    : 'bg-slate-100 dark:bg-[#0a1024] border border-slate-300 dark:border-white/12 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Foreign Coaches Only ({coachNationalityStats.foreign})
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Player Comparison Drawer (shown on Players tab) */}
      {subTab === 'players' && playerA && playerB && (
        <section className="unl-glass rounded-2xl border border-slate-200 dark:border-sky-400/25 p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ArrowLeftRight className="w-4 h-4 text-blue-600 dark:text-sky-300" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Head-to-Head Player Analytics Comparison
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <select
                aria-label="Select first player to compare"
                value={playerA.id}
                onChange={(e) => setCompareA(e.target.value)}
                className="bg-slate-100 dark:bg-[#0a1024] border border-slate-300 dark:border-white/15 rounded-lg px-2.5 py-1.5 text-slate-900 dark:text-white"
              >
                {players.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.teamCode})
                  </option>
                ))}
              </select>
              <span className="text-slate-500 dark:text-slate-400">vs</span>
              <select
                aria-label="Select second player to compare"
                value={playerB.id}
                onChange={(e) => setCompareB(e.target.value)}
                className="bg-slate-100 dark:bg-[#0a1024] border border-slate-300 dark:border-white/15 rounded-lg px-2.5 py-1.5 text-slate-900 dark:text-white"
              >
                {players.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.teamCode})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <motion.div
            key={`${playerA.id}-${playerB.id}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center text-xs"
          >
            <div
              className="flex items-center gap-3 bg-slate-50 dark:bg-[#0a1024] border rounded-xl p-3"
              style={{ borderColor: getNationalTeamColors(playerA.teamId).border }}
            >
              <PersonPortrait
                name={playerA.name}
                teamId={playerA.teamId}
                shirtNumber={playerA.shirtNumber}
                isCaptain={playerA.isCaptain}
                size="sm"
              />
              <NationalFlag code={playerA.teamCode} shape="diamond" size="sm" />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-bold text-sm text-slate-900 dark:text-white truncate">
                    {playerA.name}
                  </span>
                  <WorldCupBadge person={playerA.name} personId={playerA.id} variant="inline" size="md" />
                </div>
                <div className="text-slate-600 dark:text-slate-400 truncate">
                  {playerA.teamName} · {playerA.position} #{playerA.shirtNumber}
                </div>
              </div>
            </div>

            <div className="space-y-2 font-mono tabular-nums">
              {[
                { label: 'Caps', a: playerA.caps, b: playerB.caps },
                { label: 'Int Goals', a: playerA.internationalGoals, b: playerB.internationalGoals },
                { label: 'UNL Goals', a: playerA.unlGoals, b: playerB.unlGoals },
                { label: 'UNL Assists', a: playerA.unlAssists, b: playerB.unlAssists },
              ].map((m) => (
                <div key={m.label} className="flex items-center justify-between gap-2">
                  <span
                    style={
                      m.a >= m.b
                        ? (getTeamAccentCssVars(playerA.teamId) as React.CSSProperties)
                        : undefined
                    }
                    className={m.a >= m.b ? 'font-bold unl-team-accent' : 'text-slate-500 dark:text-slate-400'}
                  >
                    {m.a}
                  </span>
                  <span className="text-slate-600 dark:text-slate-400 text-[11px]">{m.label}</span>
                  <span
                    style={
                      m.b >= m.a
                        ? (getTeamAccentCssVars(playerB.teamId) as React.CSSProperties)
                        : undefined
                    }
                    className={m.b >= m.a ? 'font-bold unl-team-accent' : 'text-slate-500 dark:text-slate-400'}
                  >
                    {m.b}
                  </span>
                </div>
              ))}
            </div>

            <div
              className="flex items-center justify-end gap-3 bg-slate-50 dark:bg-[#0a1024] border rounded-xl p-3 text-right"
              style={{ borderColor: getNationalTeamColors(playerB.teamId).border }}
            >
              <div className="min-w-0">
                <div className="flex items-center justify-end gap-1.5 flex-wrap">
                  <WorldCupBadge person={playerB.name} personId={playerB.id} variant="inline" size="md" />
                  <span className="font-bold text-sm text-slate-900 dark:text-white truncate">
                    {playerB.name}
                  </span>
                </div>
                <div className="text-slate-600 dark:text-slate-400 truncate">
                  {playerB.teamName} · {playerB.position} #{playerB.shirtNumber}
                </div>
              </div>
              <NationalFlag code={playerB.teamCode} shape="diamond" size="sm" />
              <PersonPortrait
                name={playerB.name}
                teamId={playerB.teamId}
                shirtNumber={playerB.shirtNumber}
                isCaptain={playerB.isCaptain}
                size="sm"
              />
            </div>
          </motion.div>
        </section>
      )}

      {/* Sub-tab Content */}
      <AnimatePresence mode="wait">
      {subTab === 'players' && (
        <motion.section
          key="players-tab"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.16 }}
          className="space-y-6"
        >
          <SquadDepthHeatmap
            teams={teams}
            players={players}
            leagueFilter={leagueFilter}
            searchQuery={search}
            onSelectNation={onSelectNation}
          />

          {selectedPlayer && (() => {
            const selColors = getNationalTeamColors(selectedPlayer.teamId);
            const playerWonWorldCup =
              hasWonWorldCup(selectedPlayer.name) || hasWonWorldCup(selectedPlayer.id);
            return (
              <div
                data-testid="selected-player-spotlight"
                style={{ borderColor: selColors.border }}
                className="unl-glass rounded-2xl border overflow-hidden"
              >
                <div className="h-1.5 w-full" style={{ background: selColors.gradient }} />
                <div className="p-4 sm:p-5 space-y-3">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex items-center gap-4 min-w-0">
                      <PersonPortrait
                        name={selectedPlayer.name}
                        teamId={selectedPlayer.teamId}
                        shirtNumber={selectedPlayer.shirtNumber}
                        isCaptain={selectedPlayer.isCaptain}
                        size="lg"
                      />
                      <div className="min-w-0 space-y-1">
                        <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Selected Player Spotlight
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                            {selectedPlayer.name}
                          </h3>
                          {playerWonWorldCup && (
                            <WorldCupBadge
                              person={selectedPlayer.name}
                              personId={selectedPlayer.id}
                              variant="inline"
                              size="md"
                            />
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                          <button
                            type="button"
                            onClick={() => onSelectNation(selectedPlayer.teamId)}
                            style={getTeamAccentCssVars(selectedPlayer.teamId) as React.CSSProperties}
                            className="inline-flex items-center gap-1.5 font-semibold unl-team-accent hover:opacity-80 cursor-pointer"
                          >
                            <NationalFlag code={selectedPlayer.teamCode} shape="diamond" size="xs" />
                            <span>{selectedPlayer.teamName}</span>
                          </button>
                          <span>·</span>
                          <span>{selectedPlayer.club}</span>
                          <span>·</span>
                          <span className="font-mono font-bold">
                            {selectedPlayer.position} #{selectedPlayer.shirtNumber}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      <div className="grid grid-cols-4 gap-2 text-center font-mono tabular-nums bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs">
                        <div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400">Caps</div>
                          <div className="font-bold text-slate-900 dark:text-white">{selectedPlayer.caps}</div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400">Int G</div>
                          <div className="font-bold text-slate-900 dark:text-white">{selectedPlayer.internationalGoals}</div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400">UNL G</div>
                          <div className="font-bold text-emerald-700 dark:text-[#2FC85D]">{selectedPlayer.unlGoals}</div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400">UNL A</div>
                          <div className="font-bold text-amber-600 dark:text-[#F5B800]">{selectedPlayer.unlAssists}</div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCompareA(selectedPlayer.id)}
                        className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-[#0a1024] border border-slate-300 dark:border-white/15 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-blue-500 dark:hover:border-sky-400 transition-colors cursor-pointer"
                      >
                        Compare as A
                      </button>
                    </div>
                  </div>

                  {playerWonWorldCup && (
                    <WorldCupBadge
                      person={selectedPlayer.name}
                      personId={selectedPlayer.id}
                      variant="banner"
                    />
                  )}
                </div>
              </div>
            );
          })()}

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredPlayers.map((p) => {
            const colors = getNationalTeamColors(p.teamId);
            const isSelected = p.id === selectedPlayer?.id;
            return (
              <motion.div
                key={p.id}
                whileHover={{ y: -3 }}
                transition={{ duration: 0.14 }}
                onClick={() => setSelectedPlayerId(p.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedPlayerId(p.id);
                  }
                }}
                style={{ borderColor: isSelected ? colors.accent : colors.border }}
                className={`unl-glass rounded-2xl border overflow-hidden transition-colors cursor-pointer ${
                  isSelected ? 'ring-2 ring-amber-400/50 shadow-lg' : ''
                }`}
              >
                <div className="h-1.5 w-full" style={{ background: colors.gradient }} />
                <div className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <PersonPortrait
                        name={p.name}
                        teamId={p.teamId}
                        shirtNumber={p.shirtNumber}
                        isCaptain={p.isCaptain}
                        size="md"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-sm text-slate-900 dark:text-white truncate">
                            {p.name}
                          </span>
                          <WorldCupBadge person={p.name} personId={p.id} variant="inline" />
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectNation(p.teamId);
                          }}
                          style={getTeamAccentCssVars(p.teamId) as React.CSSProperties}
                          className="inline-flex items-center gap-2 text-xs font-semibold unl-team-accent hover:opacity-80 cursor-pointer mt-0.5"
                        >
                          <NationalFlag code={p.teamCode} shape="diamond" size="sm" />
                          <span>{p.teamName}</span>
                        </button>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{p.club}</div>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-100 dark:bg-[#0a1024] border border-slate-300 dark:border-white/12 text-slate-800 dark:text-slate-200">
                        {p.position}
                      </span>
                      <span className="text-[9px] font-mono text-slate-500 dark:text-slate-400">
                        {getPlayerPortraitSourceKind(p.name) === 'wikimedia-hires'
                          ? 'Wikimedia HD'
                          : 'Kit Fallback'}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-2 text-center font-mono tabular-nums bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/5 rounded-xl p-2.5 text-xs">
                    <div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">Caps</div>
                      <div className="font-bold text-slate-900 dark:text-white">{p.caps}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">Int G</div>
                      <div className="font-bold text-slate-900 dark:text-white">{p.internationalGoals}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">UNL G</div>
                      <div className="font-bold text-emerald-700 dark:text-[#2FC85D]">{p.unlGoals}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">UNL A</div>
                      <div className="font-bold text-amber-600 dark:text-[#F5B800]">{p.unlAssists}</div>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
          </div>
        </motion.section>
      )}

      {subTab === 'captains' && (
        <motion.div
          key="captains-tab"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.16 }}
          className="space-y-4"
        >
          <div className="unl-glass rounded-xl border border-slate-200 dark:border-white/12 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-700 dark:text-slate-300">
              Official accuracy policy: only federation-verified permanent captains and UEFA match-report captains are named; remaining associations remain pending confirmation.
            </span>
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-amber-600 dark:text-[#F5B800] font-semibold">
                {captainCounts.verified} Verified · {captainCounts.matchOnly} Match-Captain · {captainCounts.pending} Pending
              </span>
              <button
                type="button"
                onClick={() => setSubTab('captaincy-report')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-700 dark:text-[#F5B800] font-semibold cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Nov 2026 Captaincy Report</span>
              </button>
            </div>
          </div>

          {captainsList.length === 0 ? (
            <div className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-10 text-center text-sm text-slate-600 dark:text-slate-400">
              No national captains match your active league, status, or search filter.
            </div>
          ) : (
            <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
              {captainsList.map((cap) => (
                <CaptainRosterCard
                  key={cap.countryId}
                  cap={cap}
                  team={TEAM_BY_ID.get(cap.countryId)}
                  onOpenDossier={(selectedCap) =>
                    setDossierState({
                      mode: 'captain',
                      captain: selectedCap,
                      team: TEAM_BY_ID.get(selectedCap.countryId),
                    })
                  }
                />
              ))}
            </section>
          )}
        </motion.div>
      )}

      {subTab === 'captaincy-report' && (
        <motion.div
          key="captaincy-report-tab"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.16 }}
        >
          <CaptaincyReportSection
            leagueFilter={leagueFilter}
            searchQuery={search}
            onSelectNation={onSelectNation}
            onOpenDossier={(selectedCap, selectedTeam) =>
              setDossierState({
                mode: 'captain',
                captain: selectedCap,
                team: selectedTeam,
              })
            }
          />
        </motion.div>
      )}

      {subTab === 'coaches' && (
        <motion.div
          key="coaches-tab"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.16 }}
          className="space-y-4"
        >
          <div className="unl-glass rounded-xl border border-slate-200 dark:border-white/12 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-700 dark:text-slate-300">
              Each dossier retains the managed nation&apos;s official federation crest alongside the head coach&apos;s personal nationality flag (e.g., Thomas Tuchel — German managing England).
            </span>
            <span className="font-mono text-blue-700 dark:text-sky-300 font-semibold">
              {coachNationalityStats.domestic} Domestic · {coachNationalityStats.foreign} Foreign Nationality Coaches
            </span>
          </div>

          {coachViewMode !== 'cards' && (
            <BroadcastCoachGraphic
              teams={search.trim() || foreignCoachesOnly || leagueFilter !== 'ALL' ? coachesList : teams}
              selectedTeamId={selectedCoachTeamId}
              activeCohort={
                search.trim() || foreignCoachesOnly
                  ? 'all'
                  : leagueFilter !== 'ALL'
                  ? leagueFilter
                  : coachBroadcastCohort
              }
              onCohortChange={(next) => {
                setCoachBroadcastCohort(next);
                if (next === 'new-league-a' || next === 'all') {
                  setLeagueFilter('ALL');
                } else {
                  setLeagueFilter(next);
                }
              }}
              onSelectCoach={(selectedTeam) => {
                setSelectedCoachTeamId(selectedTeam.id);
                setDossierState({ mode: 'coach', team: selectedTeam });
              }}
              showCohortControls={!search.trim() && !foreignCoachesOnly}
            />
          )}

          {coachViewMode !== 'broadcast' && selectedCoachTeam && (() => {
            const coachColors = getNationalTeamColors(selectedCoachTeam.id);
            const coachNat = getCoachNationality(
              selectedCoachTeam.id,
              selectedCoachTeam.code,
              selectedCoachTeam.name
            );
            const managerWonWorldCup = hasWonWorldCup(selectedCoachTeam.manager);
            return (
              <div
                data-testid="selected-manager-spotlight"
                style={{ borderColor: coachColors.border }}
                className="unl-glass rounded-2xl border overflow-hidden"
              >
                <div className="h-1.5 w-full" style={{ background: coachColors.gradient }} />
                <div className="p-4 sm:p-5 space-y-3">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex items-center gap-4 min-w-0">
                      <PersonPortrait
                        name={selectedCoachTeam.manager}
                        teamId={selectedCoachTeam.id}
                        roleLabel="HC"
                        size="lg"
                      />
                      <div className="min-w-0 space-y-1">
                        <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Selected Head Coach Spotlight
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                            {selectedCoachTeam.manager}
                          </h3>
                          {managerWonWorldCup && (
                            <WorldCupBadge
                              person={selectedCoachTeam.manager}
                              variant="inline"
                              size="md"
                            />
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                          <button
                            type="button"
                            onClick={() => onSelectNation(selectedCoachTeam.id)}
                            style={getTeamAccentCssVars(selectedCoachTeam.id) as React.CSSProperties}
                            className="inline-flex items-center gap-1.5 font-semibold unl-team-accent hover:opacity-80 cursor-pointer"
                          >
                            <NationalFlag code={selectedCoachTeam.code} shape="diamond" size="xs" />
                            <span>{selectedCoachTeam.name}</span>
                          </button>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1.5">
                            <NationalFlag code={coachNat.code} shape="rect" size="xs" />
                            <span>{coachNat.demonym}</span>
                          </span>
                          <span>·</span>
                          <span>{selectedCoachTeam.playingStyle}</span>
                          <span>·</span>
                          <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                            {selectedCoachTeam.managerWinPct}% Win Rate
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <select
                        aria-label="Select head coach spotlight"
                        value={selectedCoachTeam.id}
                        onChange={(e) => setSelectedCoachTeamId(e.target.value)}
                        className="bg-slate-100 dark:bg-[#0a1024] border border-slate-300 dark:border-white/15 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 dark:text-white"
                      >
                        {teams.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.manager} ({t.name})
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => setDossierState({ mode: 'coach', team: selectedCoachTeam })}
                        className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-[#0a1024] border border-slate-300 dark:border-white/15 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-blue-500 dark:hover:border-sky-400 transition-colors cursor-pointer"
                      >
                        Full Tactical Dossier
                      </button>
                    </div>
                  </div>

                  {managerWonWorldCup && (
                    <WorldCupBadge person={selectedCoachTeam.manager} variant="banner" />
                  )}
                </div>
              </div>
            );
          })()}

          {coachViewMode !== 'broadcast' &&
            (coachesList.length === 0 ? (
              <div className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-10 text-center text-sm text-slate-600 dark:text-slate-400">
                No national head coaches match your active league or search filter.
              </div>
            ) : (
              <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
                {coachesList.map((team) => (
                  <CoachRosterCard
                    key={team.id}
                    team={team}
                    captainName={team.captain}
                    onOpenDossier={(selectedTeam) => {
                      setSelectedCoachTeamId(selectedTeam.id);
                      setDossierState({ mode: 'coach', team: selectedTeam });
                    }}
                  />
                ))}
              </section>
            ))}
        </motion.div>
      )}
      {subTab === 'potm' && (
        <motion.div
          key="potm-tab"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.16 }}
        >
          <PlayerOfTheMatchDashboard
            fixtures={fixtures}
            players={players}
            teams={teams}
            leagueFilter={leagueFilter}
            search={search}
            onSelectNation={onSelectNation}
          />
        </motion.div>
      )}
      {subTab === 'lineups' && (
        <motion.div
          key="lineups-tab"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.16 }}
        >
          <LatestLineupsPitchBoard
            leagueFilter={leagueFilter}
            search={search}
            onResetFilters={() => {
              setLeagueFilter('ALL');
              setSearch('');
            }}
            onSelectNation={onSelectNation}
          />
        </motion.div>
      )}
      </AnimatePresence>

      {dossierState && (
        <RosterDossierModal
          mode={dossierState.mode}
          team={dossierState.team}
          captain={dossierState.captain}
          onClose={() => setDossierState(null)}
          onOpenNationHub={onSelectNation}
        />
      )}
    </div>
  );
};
