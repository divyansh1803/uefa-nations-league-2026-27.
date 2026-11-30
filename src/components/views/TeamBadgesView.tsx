import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Award, ArrowRight, Camera, LayoutGrid, Search, Shield, Sparkles, Tv, X } from 'lucide-react';
import { KnockoutTie, LeagueId, NationalTeam } from '../../types/competition';
import { getAccessibleTextOn, getNationalTeamColors } from '../../data/nationalTeamColors';
import { getNationalCaptain } from '../../data/nationalCaptains';
import { STADIUM_BY_ID } from '../../data/stadiums';
import { TEAM_STARTING_XI_PHOTOS } from '../../data/teamPhotos';
import { NationalFlag } from '../shared/NationalFlag';
import { CrestSize, NationCrest, NeonGlowIntensity } from '../shared/NationCrest';
import { NationalHeaderBanner } from '../shared/NationalHeaderBanner';
import { LeagueDiamondBadge, MosaicRibbonBar } from '../shared/NationsBrand';
import { NationLogosShowcase } from '../nations/NationLogosShowcase';
import { getFederationCrest } from '../../data/federationCrests';
import { WorldCupWinnerBadge } from '../shared/WorldCupWinnerBadge';

interface TeamBadgesViewProps {
  teams: NationalTeam[];
  onSelectNation: (teamId: string) => void;
  quarterFinals?: KnockoutTie[];
  semiFinals?: KnockoutTie[];
  finalTie?: KnockoutTie | null;
  onSimulateKnockouts?: () => void;
  onResetKnockouts?: () => void;
}

function getHexLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0');
  const num = parseInt(full, 16);
  const r = ((num >> 16) & 255) / 255;
  const g = ((num >> 8) & 255) / 255;
  const b = (num & 255) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function getTeamNeonColor(team: NationalTeam): string {
  const colors = getNationalTeamColors(team.id);
  const lum = getHexLuminance(colors.primary);
  // Guard near-black or near-white primary colors so neon shadows stay vivid on dark UI
  if (lum < 0.045 || lum > 0.88) {
    const secLum = getHexLuminance(colors.secondary);
    if (secLum >= 0.08 && secLum <= 0.85) return colors.secondary;
    return colors.accent;
  }
  return colors.primary;
}

export const TeamBadgesView: React.FC<TeamBadgesViewProps> = ({
  teams,
  onSelectNation,
  quarterFinals = [],
  semiFinals = [],
  finalTie = null,
  onSimulateKnockouts,
  onResetKnockouts,
}) => {
  const [leagueFilter, setLeagueFilter] = useState<'ALL' | LeagueId>('ALL');
  const [search, setSearch] = useState('');
  const [litTeamId, setLitTeamId] = useState<string>('por');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'logos' | 'banners' | 'neon' | 'broadcast'>('logos');
  const [neonCrestSize, setNeonCrestSize] = useState<'md' | 'lg' | 'xl' | 'jumbo'>('xl');
  const [neonAlwaysLit, setNeonAlwaysLit] = useState<boolean>(true);
  const [neonIntensity, setNeonIntensity] = useState<NeonGlowIntensity>('vivid');
  const [neonDisplayType, setNeonDisplayType] = useState<'crest' | 'flag'>('crest');
  const [xiModalTeam, setXiModalTeam] = useState<NationalTeam | null>(null);

  const sortedTeams = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...teams]
      .filter((t) => (leagueFilter === 'ALL' ? true : t.league === leagueFilter))
      .filter((t) =>
        !q
          ? true
          : t.name.toLowerCase().includes(q) ||
            t.code.toLowerCase().includes(q) ||
            t.group.toLowerCase().includes(q)
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [teams, leagueFilter, search]);

  const activeTeam =
    teams.find((t) => t.id === (hoveredId ?? litTeamId)) ?? sortedTeams[0] ?? teams[0];
  const activeColors = getNationalTeamColors(activeTeam.id);
  const activeNeon = getTeamNeonColor(activeTeam);
  const activeStadium = STADIUM_BY_ID.get(activeTeam.homeStadiumId);
  const activeXiPhoto = TEAM_STARTING_XI_PHOTOS[activeTeam.id];

  return (
    <div className="space-y-6">
      {/* Header matching Teams -> League phase structure */}
      <section className="unl-glass rounded-2xl border border-sky-400/25 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-sky-700 dark:text-sky-300 mb-1">
              <Sparkles className="w-3.5 h-3.5 text-sky-600 dark:text-[#38BDF8]" />
              <span>UEFA Nations League 2026–27</span>
            </div>
            <h1 className="font-display text-4xl sm:text-5xl font-bold text-slate-900 dark:text-white leading-none">
              Nation Logos, Crests &amp; Banners
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5">
              Official football association crests, knockout crest bracket &amp; country-coloured banners across all 54 UEFA nations
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex flex-wrap rounded-xl p-1 bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/15">
              <button
                type="button"
                data-testid="nation-logos-tab-btn"
                onClick={() => setViewMode('logos')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'logos' ? 'unl-active-tab text-white' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Award className="w-3.5 h-3.5" />
                <span>Nation Logos (54)</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('banners')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'banners' ? 'unl-active-tab text-white' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Shield className="w-3.5 h-3.5" />
                <span>Nation Banners (54)</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('neon')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'neon' ? 'unl-active-tab text-white' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Neon Crests</span>
              </button>
              <button
                type="button"
                data-testid="clubbadge-broadcast-mode-btn"
                onClick={() => setViewMode('broadcast')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'broadcast' ? 'unl-active-tab text-white' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Tv className="w-3.5 h-3.5" />
                <span>Broadcast Mode</span>
              </button>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search 54 nations..."
                aria-label="Search 54 team badges"
                className="pl-9 pr-3 py-2 rounded-lg bg-white dark:bg-[#0a1024] border border-slate-200 dark:border-white/15 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 w-48 focus:outline-none focus:border-sky-500 dark:focus:border-sky-400"
              />
            </div>

            {(['ALL', 'A', 'B', 'C', 'D'] as const).map((lg) => (
              <button
                key={lg}
                type="button"
                onClick={() => setLeagueFilter(lg)}
                className={`px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  leagueFilter === lg
                    ? 'unl-active-tab text-white'
                    : 'bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {lg === 'ALL' ? 'All 54 (A–Z)' : `League ${lg}`}
              </button>
            ))}
          </div>
        </div>

        {/* Illuminated Selected / Touched Spotlight in Nation Banner Style */}
        <AnimatePresence mode="wait">
        <motion.div
          key={activeTeam.id}
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.16 }}
          className="rounded-2xl border overflow-hidden"
          style={{
            borderColor: activeNeon,
            boxShadow: `0 0 24px ${activeNeon}66`,
          }}
        >
          <NationalHeaderBanner
            team={activeTeam}
            subtitleExtra={`Group ${activeTeam.group} · Coach: ${activeTeam.manager} · Captain: ${getNationalCaptain(activeTeam.id)?.captain ?? 'Pending confirmation'} · ${activeStadium?.city ?? activeTeam.name}`}
            rightSlot={
              <div className="flex flex-wrap items-center gap-2">
                {activeXiPhoto && (
                  <button
                    type="button"
                    onClick={() => setXiModalTeam(activeTeam)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-black/35 hover:bg-black/55 border border-white/30 text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Starting XI Pose</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onSelectNation(activeTeam.id)}
                  style={{
                    backgroundColor: activeColors.accent,
                    color: getAccessibleTextOn(activeColors.accent),
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer shadow-lg transition-transform hover:scale-[1.03]"
                >
                  <span>Open Full Dossier</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            }
          />
        </motion.div>
        </AnimatePresence>
      </section>

      <AnimatePresence>
      {xiModalTeam && TEAM_STARTING_XI_PHOTOS[xiModalTeam.id] && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`${xiModalTeam.name} Starting XI Pose`}
          onClick={() => setXiModalTeam(null)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.18 }}
            className="max-w-3xl w-full rounded-2xl border border-sky-400/35 bg-white dark:bg-[#0b132b] overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3 border-b border-slate-200 dark:border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <NationalFlag code={xiModalTeam.code} shape="diamond" size="sm" />
                <span className="font-bold text-slate-900 dark:text-white text-sm">
                  {xiModalTeam.name} — Starting XI Pre-Match Lineup Pose
                </span>
              </div>
              <button
                type="button"
                onClick={() => setXiModalTeam(null)}
                className="p-1.5 rounded-lg bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={TEAM_STARTING_XI_PHOTOS[xiModalTeam.id]}
              alt={`${xiModalTeam.name} Starting XI Pose`}
              className="w-full max-h-[70vh] object-cover"
            />
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
      {viewMode === 'logos' ? (
        <motion.div
          key="logos-view"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.18 }}
        >
          <NationLogosShowcase
            teams={teams}
            quarterFinals={quarterFinals}
            semiFinals={semiFinals}
            finalTie={finalTie}
            searchQuery={search}
            leagueFilter={leagueFilter}
            activeTeamId={activeTeam.id}
            onHighlightTeam={setLitTeamId}
            onSelectNation={onSelectNation}
            onSimulateKnockouts={onSimulateKnockouts}
            onResetKnockouts={onResetKnockouts}
          />
        </motion.div>
      ) : viewMode === 'banners' ? (
        /* Portugal-style UEFA Country-Coloured Banner Cards for All 54 Teams */
        <motion.section
          key="banners-view"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.18 }}
          className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 overflow-hidden"
        >
          <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {sortedTeams.map((team) => {
              const tc = getNationalTeamColors(team.id);
              const neon = getTeamNeonColor(team);
              const isLit = hoveredId === team.id || litTeamId === team.id;
              return (
                <div
                  key={team.id}
                  onMouseEnter={() => setHoveredId(team.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onFocus={() => setLitTeamId(team.id)}
                  className="rounded-2xl border overflow-hidden transition-all duration-200 hover:-translate-y-0.5"
                  style={{
                    borderColor: isLit ? neon : tc.border,
                    boxShadow: isLit ? `0 0 22px ${neon}77` : undefined,
                  }}
                >
                  <NationalHeaderBanner
                    team={team}
                    compact
                    subtitleExtra={`Grp ${team.group} · #${team.fifaRank}`}
                    onClick={() => {
                      setLitTeamId(team.id);
                      onSelectNation(team.id);
                    }}
                    rightSlot={
                      <span className="font-mono text-[11px] font-bold px-2 py-1 rounded bg-black/25 border border-white/25">
                        {team.code}
                      </span>
                    }
                  />
                </div>
              );
            })}
          </div>
          {sortedTeams.length === 0 && (
            <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
              No national banners match &ldquo;{search}&rdquo;.
            </div>
          )}
          <MosaicRibbonBar heightClass="h-1.5" />
        </motion.section>
      ) : viewMode === 'broadcast' ? (
        /* Enlarged TV Broadcast Mode Club/Nation Crest Representation */
        <motion.section
          key="broadcast-view"
          data-testid="clubbadge-broadcast-grid"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.18 }}
          className="rounded-2xl border border-sky-400/25 bg-[#0e1532] text-white overflow-hidden shadow-2xl"
        >
          <div className="px-5 sm:px-6 pt-5 pb-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-[#162048] via-[#1b295b] to-[#12193a]">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-sky-300">
                UEFA TV BROADCAST CREST REPRESENTATION · ENLARGED SCALE
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-black uppercase tracking-wide">
                On-Air Enlarged Nation Crests ({sortedTeams.length})
              </h2>
            </div>
            <span className="text-[11px] font-mono text-slate-300">
              Click to spotlight · Double-click or button for full dossier
            </span>
          </div>

          <div className="p-5 sm:p-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {sortedTeams.map((team) => {
              const isLit = hoveredId === team.id || litTeamId === team.id;
              const neon = getTeamNeonColor(team);
              const tc = getNationalTeamColors(team.id);
              const xiPhoto = TEAM_STARTING_XI_PHOTOS[team.id];

              return (
                <div
                  key={team.id}
                  onMouseEnter={() => setHoveredId(team.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => setLitTeamId(team.id)}
                  onDoubleClick={() => onSelectNation(team.id)}
                  style={{
                    borderColor: isLit ? neon : 'rgba(255,255,255,0.14)',
                    boxShadow: isLit
                      ? `0 0 28px ${neon}66, inset 0 0 28px ${neon}24`
                      : undefined,
                  }}
                  className="group relative rounded-2xl border bg-gradient-to-b from-[#16224a] via-[#111938] to-[#0a1026] overflow-hidden p-5 flex flex-col items-center gap-4 transition-all duration-200 hover:-translate-y-1 cursor-pointer"
                >
                  {xiPhoto && (
                    <img
                      src={xiPhoto}
                      alt=""
                      aria-hidden="true"
                      className="absolute inset-0 w-full h-full object-cover opacity-15 group-hover:opacity-25 transition-opacity"
                    />
                  )}
                  <div className="relative z-10 w-full flex items-center justify-between text-[10px] font-mono">
                    <span className="inline-flex items-center gap-1.5 text-sky-200">
                      <LeagueDiamondBadge league={team.league} size="sm" />
                      <span>GRP {team.group}</span>
                    </span>
                    <div className="flex items-center gap-1.5">
                      <WorldCupWinnerBadge teamIdOrCode={team.id} variant="compact" size="xs" />
                      <span className="px-2 py-0.5 rounded bg-white/10 border border-white/15 font-bold text-white">
                        FIFA #{team.fifaRank}
                      </span>
                    </div>
                  </div>

                  {/* Oversized Enlarged Broadcast Diamond Crest */}
                  <div className="relative z-10 py-2 flex items-center justify-center">
                    <NationalFlag
                      code={team.code}
                      name={team.name}
                      shape="diamond"
                      size="3xl"
                      neonColor={isLit ? neon : tc.accent}
                      className="scale-105 group-hover:scale-115 transition-transform duration-200"
                    />
                  </div>

                  {/* Chamfered UEFA Broadcast Name Ribbon */}
                  <div className="relative z-10 w-full space-y-2">
                    <div
                      className="w-full h-9 bg-gradient-to-b from-white via-[#f1f5fa] to-[#dce4ef] text-[#111936] flex items-center justify-between px-4 shadow-lg"
                      style={{
                        clipPath:
                          'polygon(8px 0%, calc(100% - 8px) 0%, 100% 50%, calc(100% - 8px) 100%, 8px 100%, 0% 50%)',
                      }}
                    >
                      <span className="font-display text-sm font-black uppercase tracking-wider truncate">
                        {team.name}
                      </span>
                      <span className="font-mono text-[11px] font-extrabold text-blue-700 shrink-0 ml-2">
                        {team.code}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-slate-300 px-1">
                      <span className="truncate">Coach: {team.manager}</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectNation(team.id);
                        }}
                        className="font-bold text-sky-300 hover:text-white underline shrink-0 ml-2 cursor-pointer"
                      >
                        Dossier →
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {sortedTeams.length === 0 && (
            <div className="py-12 text-center text-sm text-slate-400">
              No national crests match &ldquo;{search}&rdquo;.
            </div>
          )}

          <MosaicRibbonBar heightClass="h-1.5" />
        </motion.section>
      ) : (
        /* Neon Crests Arena: Glowing Neon Nation Logos + Adjustable Logo Size */
        <motion.section
          key="neon-view"
          data-testid="neon-crests-arena"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.18 }}
          className="rounded-2xl border border-slate-800 dark:border-white/12 bg-[#0c0f18] text-white overflow-hidden shadow-2xl"
        >
          {/* Neon Controls Bar */}
          <div className="px-5 sm:px-6 py-4 border-b border-white/10 bg-[#121624] flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-sky-300">
                Glowing Neon Nation Logos · Custom Silhouette Illumination
              </div>
              <h2 className="font-display text-2xl font-bold text-white mt-0.5">
                Neon Crest Arena ({sortedTeams.length})
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Crest vs Diamond Flag switch */}
              <div className="inline-flex rounded-xl p-1 bg-[#080a11] border border-white/12">
                <button
                  type="button"
                  onClick={() => setNeonDisplayType('crest')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                    neonDisplayType === 'crest' ? 'unl-active-tab text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Nation Logos
                </button>
                <button
                  type="button"
                  onClick={() => setNeonDisplayType('flag')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                    neonDisplayType === 'flag' ? 'unl-active-tab text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Diamond Flags
                </button>
              </div>

              {/* Neon Glow Mode */}
              <div className="inline-flex rounded-xl p-1 bg-[#080a11] border border-white/12">
                {(
                  [
                    { id: 'soft', label: 'Soft Glow', allLit: true, intensity: 'soft' as NeonGlowIntensity },
                    { id: 'vivid', label: 'Neon All', allLit: true, intensity: 'vivid' as NeonGlowIntensity },
                    { id: 'max', label: 'Arena Max', allLit: true, intensity: 'max' as NeonGlowIntensity },
                    { id: 'focus', label: 'Focus Only', allLit: false, intensity: 'max' as NeonGlowIntensity },
                  ] as const
                ).map((mode) => {
                  const active =
                    mode.id === 'focus'
                      ? !neonAlwaysLit
                      : neonAlwaysLit && neonIntensity === mode.intensity;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => {
                        setNeonAlwaysLit(mode.allLit);
                        setNeonIntensity(mode.intensity);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                        active ? 'unl-active-tab text-white' : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {mode.label}
                    </button>
                  );
                })}
              </div>

              {/* Nation Logo Size Selector */}
              <div className="inline-flex rounded-xl p-1 bg-[#080a11] border border-white/12">
                {(
                  [
                    { id: 'md', label: 'M' },
                    { id: 'lg', label: 'L' },
                    { id: 'xl', label: 'XL' },
                    { id: 'jumbo', label: 'Jumbo' },
                  ] as const
                ).map((sz) => (
                  <button
                    key={sz.id}
                    type="button"
                    data-testid={`neon-size-${sz.id}-btn`}
                    onClick={() => setNeonCrestSize(sz.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                      neonCrestSize === sz.id ? 'unl-active-tab text-white' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {sz.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div
            className={`p-5 sm:p-7 grid gap-4 sm:gap-5 ${
              neonCrestSize === 'md'
                ? 'grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8'
                : neonCrestSize === 'lg'
                  ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6'
                  : neonCrestSize === 'xl'
                    ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5'
                    : 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4'
            }`}
          >
            {sortedTeams.map((team) => {
              const isSpotlight = hoveredId === team.id || litTeamId === team.id;
              const isGlowActive = neonAlwaysLit || isSpotlight;
              const neon = getTeamNeonColor(team);
              const crestMeta = getFederationCrest(team.id);
              const crestSizeMap: Record<'md' | 'lg' | 'xl' | 'jumbo', CrestSize> = {
                md: 'lg',
                lg: 'xl',
                xl: '2xl',
                jumbo: '4xl',
              };
              const flagSizeMap: Record<'md' | 'lg' | 'xl' | 'jumbo', 'lg' | 'xl' | '2xl' | '3xl'> = {
                md: 'lg',
                lg: 'xl',
                xl: '2xl',
                jumbo: '3xl',
              };

              return (
                <button
                  key={team.id}
                  type="button"
                  onMouseEnter={() => setHoveredId(team.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onTouchStart={() => setLitTeamId(team.id)}
                  onFocus={() => setLitTeamId(team.id)}
                  onClick={() => setLitTeamId(team.id)}
                  onDoubleClick={() => onSelectNation(team.id)}
                  aria-pressed={litTeamId === team.id}
                  style={
                    isSpotlight
                      ? {
                          borderColor: neon,
                          boxShadow: `0 0 22px ${neon}aa, 0 0 48px ${neon}55, inset 0 0 22px ${neon}33`,
                          background: `radial-gradient(circle at 50% 40%, ${neon}30, rgba(9, 13, 24, 0.96) 74%)`,
                        }
                      : isGlowActive
                        ? {
                            borderColor: `${neon}66`,
                            boxShadow: `0 0 14px ${neon}40, inset 0 0 14px ${neon}1c`,
                            background: `radial-gradient(circle at 50% 42%, ${neon}1a, rgba(11, 15, 28, 0.94) 76%)`,
                          }
                        : undefined
                  }
                  className={`group relative rounded-2xl border px-3 py-5 flex flex-col items-center justify-start gap-4 text-center transition-all duration-200 cursor-pointer select-none ${
                    isSpotlight
                      ? '-translate-y-1 scale-[1.02]'
                      : isGlowActive
                        ? 'hover:-translate-y-0.5'
                        : 'border-white/10 bg-[#111524] hover:border-sky-400/50'
                  }`}
                >
                  <div className="absolute top-2.5 right-2.5 z-10">
                    <WorldCupWinnerBadge teamIdOrCode={team.id} variant="compact" size="xs" />
                  </div>
                  <div className="py-1 flex items-center justify-center">
                    {neonDisplayType === 'crest' ? (
                      <NationCrest
                        code={team.code}
                        name={team.name}
                        size={crestSizeMap[neonCrestSize]}
                        neonColor={isGlowActive ? neon : undefined}
                        neonIntensity={isSpotlight ? 'max' : neonIntensity}
                        className={isSpotlight ? 'scale-105' : 'group-hover:scale-105'}
                      />
                    ) : (
                      <NationalFlag
                        code={team.code}
                        name={team.name}
                        shape="diamond"
                        size={flagSizeMap[neonCrestSize]}
                        neonColor={isGlowActive ? neon : undefined}
                        className={isSpotlight ? 'scale-105' : 'group-hover:scale-105'}
                      />
                    )}
                  </div>

                  <div className="space-y-0.5 w-full">
                    <div
                      className="text-sm font-semibold leading-snug text-white truncate"
                      style={isGlowActive ? { textShadow: `0 0 12px ${neon}` } : undefined}
                    >
                      {team.name}
                    </div>
                    <div className="text-[11px] font-mono tabular-nums text-slate-300">
                      {crestMeta?.acronym ?? team.code} · {team.group} · #{team.fifaRank}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {sortedTeams.length === 0 && (
            <div className="py-12 text-center text-sm text-slate-400">
              No national crests match &ldquo;{search}&rdquo;.
            </div>
          )}

          <MosaicRibbonBar heightClass="h-1.5" />
        </motion.section>
      )}
      </AnimatePresence>
    </div>
  );
};

