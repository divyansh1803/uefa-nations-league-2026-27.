import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AudioLines, Award, Calendar, Camera, Loader2, Maximize2, Palette, Pause, Play, Search, Shield, Sparkles, Swords, Users } from 'lucide-react';
import {
  FixtureMatch,
  KnockoutTie,
  LeagueId,
  NationalTeam,
  PlayoffTie,
  SimulatedCycleTrophy,
} from '../../types/competition';
import { TEAM_BY_ID } from '../../data/nationalTeams';
import { STADIUM_BY_ID } from '../../data/stadiums';
import { INTERNATIONAL_RIVALRIES } from '../../data/history';
import { getNationalCaptain } from '../../data/nationalCaptains';
import { getStartingLineup } from '../../data/startingLineups';
import { TEAM_STARTING_XI_PHOTOS } from '../../data/teamPhotos';
import {
  getAccessibleTextOn,
  getNationalTeamColors,
  getTeamAccentCssVars,
} from '../../data/nationalTeamColors';
import { getNationColors } from '../../data/NationColors';
import { getCoachNationality } from '../../data/coachNationalities';
import { NationalFlag } from '../shared/NationalFlag';
import { NationCrest } from '../shared/NationCrest';
import { NationalHeaderBanner } from '../shared/NationalHeaderBanner';
import { PersonPortrait } from '../shared/PersonPortrait';
import { WorldCupWinnerBadge } from '../shared/WorldCupWinnerBadge';
import { WorldCupBadge } from '../shared/WorldCupBadge';
import { EliteXiFullscreenModal, UefaStartingXiBroadcast } from '../shared/UefaBroadcastSuite';
import { HeadToHeadComparison } from '../nations/HeadToHeadComparison';
import { MatchdayPredictorModal } from '../nations/MatchdayPredictorModal';
import { AnalyticalInsightsDashboard } from '../nations/AnalyticalInsightsDashboard';
import { TacticalBoard } from '../nations/TacticalBoard';
import { TacticalBoardModal } from '../nations/TacticalBoardModal';
import { DraggableTacticalBoard } from '../nations/DraggableTacticalBoard';
import { TeamComparisonModal } from '../nations/TeamComparisonModal';
import { PlayerInjuryStatus } from '../../engine/injuryEngine';
import { NationHistoryTrophyShelf } from '../nations/NationHistoryTrophyShelf';
import { TeamSpiritWidget } from '../nations/TeamSpiritWidget';
import { ShootoutHistoryView } from '../nations/ShootoutHistoryView';
import { TeamFormSparkline } from '../nations/TeamFormSparkline';
import { TrophyCabinet3D } from '../nations/TrophyCabinet3D';
import { AnthemFanPulseLibrary } from '../nations/AnthemFanPulseLibrary';
import { anthemPulseEngine, AnthemPulseState, MAX_ANTHEM_PULSE_SECONDS } from '../../services/anthemPulseEngine';
import { getCachedNationRecording, searchNationAnthemRecording } from '../../services/anthemRecordingSearchService';

interface NationsHubViewProps {
  teams: NationalTeam[];
  selectedTeamId: string;
  onSelectTeamId: (id: string) => void;
  activeThemeTeamId?: string | null;
  onApplyTheme?: (teamId: string | null) => void;
  fixtures?: FixtureMatch[];
  onUpdateScore?: (fixtureId: string, homeScore: number, awayScore: number) => void;
  onOpenNationLogos?: () => void;
  simulatedCycleTrophies?: SimulatedCycleTrophy[];
  quarterFinals?: KnockoutTie[];
  semiFinals?: KnockoutTie[];
  thirdPlaceTie?: KnockoutTie | null;
  finalTie?: KnockoutTie | null;
  playoffs?: PlayoffTie[];
  onSimulateCycle?: () => void;
  playerInjuries?: Record<string, PlayerInjuryStatus>;
  onTriggerFitnessScan?: (teamId: string, starterIds: string[]) => void;
  onToggleRestPlayer?: (playerId: string) => void;
  isSimulationActive?: boolean;
  simulationProgressPct?: number;
  simulationStageLabel?: string;
}

export const NationsHubView: React.FC<NationsHubViewProps> = ({
  teams,
  selectedTeamId,
  onSelectTeamId,
  activeThemeTeamId,
  onApplyTheme,
  fixtures = [],
  onUpdateScore,
  onOpenNationLogos,
  simulatedCycleTrophies = [],
  quarterFinals = [],
  semiFinals = [],
  thirdPlaceTie = null,
  finalTie = null,
  playoffs = [],
  onSimulateCycle,
  playerInjuries = {},
  onTriggerFitnessScan,
  onToggleRestPlayer,
  isSimulationActive = false,
  simulationProgressPct = 0,
  simulationStageLabel,
}) => {
  const [leagueFilter, setLeagueFilter] = useState<'ALL' | LeagueId>('ALL');
  const [search, setSearch] = useState('');
  const [compareTeamId, setCompareTeamId] = useState<string>('fra');
  const [predictorOpen, setPredictorOpen] = useState(false);
  const [tacticalModalOpen, setTacticalModalOpen] = useState(false);
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [dossierTab, setDossierTab] = useState<'dossier' | 'anthem' | 'analytics' | 'shootouts' | 'h2h' | 'history'>('dossier');
  const [xiViewMode, setXiViewMode] = useState<'broadcast' | 'photo'>('broadcast');
  const [fullscreenXiOpen, setFullscreenXiOpen] = useState(false);
  const [pulseState, setPulseState] = useState<AnthemPulseState>(() => anthemPulseEngine.getState());
  const anthemSectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return anthemPulseEngine.subscribe(setPulseState);
  }, []);

  const filteredTeams = useMemo(() => {
    return teams.filter((t) => {
      if (leagueFilter !== 'ALL' && t.league !== leagueFilter) return false;
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.code.toLowerCase().includes(q) ||
        t.manager.toLowerCase().includes(q) ||
        t.captain.toLowerCase().includes(q) ||
        t.group.toLowerCase().includes(q)
      );
    });
  }, [teams, leagueFilter, search]);

  const activeTeam = teams.find((t) => t.id === selectedTeamId) ?? teams[0];
  const homeVenue = STADIUM_BY_ID.get(activeTeam.homeStadiumId);
  const colorProfile = getNationalTeamColors(activeTeam.id);
  const nationConfig = getNationColors(activeTeam.id);
  const accentColor = colorProfile.accent;
  const themeBtnText = getAccessibleTextOn(colorProfile.primary);
  const verifiedStartingXi = getStartingLineup(activeTeam.id);
  const isBannerAnthemPlaying = pulseState.isPlaying && pulseState.activeNationId === activeTeam.id;

  const handleQuickHeaderPlayAnthem = async () => {
    const st = anthemPulseEngine.getState();
    if (st.activeNationId === activeTeam.id) {
      if (st.isPlaying) {
        anthemPulseEngine.pause();
        return;
      }
      if (st.currentTime > 0 && st.currentTime < MAX_ANTHEM_PULSE_SECONDS) {
        const resumed = await anthemPulseEngine.resume();
        if (resumed) return;
      }
    }
    let cached = getCachedNationRecording(activeTeam.id);
    if (!cached || cached.status === 'idle') {
      cached = await searchNationAnthemRecording(activeTeam.id, { countryName: activeTeam.name });
    }
    await anthemPulseEngine.playNation(activeTeam.id, cached?.selected ?? null);
  };

  const teamCalendarWindows = useMemo(() => {
    const teamFixtures = fixtures
      .filter((f) => f.homeTeamId === activeTeam.id || f.awayTeamId === activeTeam.id)
      .sort((a, b) => a.matchday - b.matchday);
    const byMd = new Map<number, FixtureMatch>();
    for (const fx of teamFixtures) {
      byMd.set(fx.matchday, fx);
    }
    const windowLabels = [
      'MD1 · Sep 2026',
      'MD2 · Sep 2026',
      'MD3 · Oct 2026',
      'MD4 · Oct 2026',
      'MD5 · Nov 2026',
      'MD6 · Nov 2026',
    ];
    return [1, 2, 3, 4, 5, 6].map((md, idx) => ({
      md,
      windowLabel: windowLabels[idx],
      fixture: byMd.get(md) ?? null,
    }));
  }, [fixtures, activeTeam.id]);

  return (
    <div className="space-y-6">
      {/* Header & Filter Bar */}
      <div
        className="unl-glass rounded-2xl border p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-colors"
        style={{ borderColor: colorProfile.border }}
      >
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
            Nations Hub · All 54 UEFA Member Associations
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            Official 2026–27 group allocation, national head coach &amp; captain dossiers, formation boards, and tactical comparison
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-500 dark:text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search nation, coach, captain..."
              aria-label="Search 54 national teams"
              className="pl-9 pr-3 py-2 rounded-lg bg-slate-100 dark:bg-[#0a1024] border border-slate-300 dark:border-white/15 text-xs text-slate-900 dark:text-white placeholder:text-slate-500 w-56 focus:outline-none focus:border-blue-500 dark:focus:border-sky-400"
            />
          </div>

          {(['ALL', 'A', 'B', 'C', 'D'] as const).map((lg) => (
            <button
              key={lg}
              type="button"
              onClick={() => setLeagueFilter(lg)}
              style={
                leagueFilter === lg
                  ? {
                      background: colorProfile.gradient,
                      color: themeBtnText,
                      borderColor: accentColor,
                    }
                  : undefined
              }
              className={`px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                leagueFilter === lg
                  ? 'border shadow-lg'
                  : 'bg-slate-100 dark:bg-[#0a1024] border border-slate-300 dark:border-white/12 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {lg === 'ALL' ? 'All 54' : `League ${lg}`}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split: 54 Nation Selector List + Full National Intelligence Dossier */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div
          className="xl:col-span-4 unl-glass rounded-2xl border p-3 max-h-[700px] overflow-y-auto space-y-1.5"
          style={{ borderColor: colorProfile.border }}
        >
          {filteredTeams.map((team) => {
            const selected = team.id === activeTeam.id;
            const tc = getNationalTeamColors(team.id);
            return (
              <button
                key={team.id}
                type="button"
                onClick={() => onSelectTeamId(team.id)}
                style={
                  selected
                    ? {
                        background: tc.gradient,
                        color: getAccessibleTextOn(tc.primary),
                        borderColor: tc.accent,
                      }
                    : { borderColor: `${tc.primary}33` }
                }
                className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-left border transition-all cursor-pointer ${
                  selected
                    ? 'shadow-lg'
                    : 'bg-white dark:bg-[#0c142e]/80 hover:bg-slate-50 dark:hover:bg-white/[0.06] text-slate-900 dark:text-slate-200'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <NationalFlag code={team.code} shape="diamond" size="sm" />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold truncate flex items-center gap-1.5">
                      <span className="truncate">{team.name}</span>
                      <WorldCupWinnerBadge teamIdOrCode={team.id} variant="icon" size="xs" />
                    </div>
                    <div className="text-[11px] opacity-80 truncate">
                      {team.manager} · {team.formation}
                    </div>
                  </div>
                </div>
                <div className="text-right font-mono tabular-nums shrink-0">
                  <div className="text-xs font-bold">{team.group}</div>
                  <div className="text-[10px] opacity-80">Elo {team.eloRating}</div>
                </div>
              </button>
            );
          })}
          {filteredTeams.length === 0 && (
            <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
              No national team matched &ldquo;{search}&rdquo;.
            </div>
          )}
        </div>

        {/* Selected National Team Dossier */}
        <div className="xl:col-span-8 space-y-5">
          <AnimatePresence mode="wait">
          <motion.div
            key={activeTeam.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="unl-glass rounded-2xl border overflow-hidden"
            style={{
              borderColor: colorProfile.border,
              boxShadow: `0 20px 50px -24px ${accentColor}66`,
            }}
          >
            <NationalHeaderBanner
              team={activeTeam}
              subtitleExtra={`Group ${activeTeam.group} · FIFA #${activeTeam.fifaRank}`}
              rightSlot={
                <div className="flex flex-col items-start sm:items-end gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1.5 bg-black/25 backdrop-blur-sm px-2.5 py-1.5 rounded-xl border border-white/20">
                      {[nationConfig.primary, nationConfig.secondary, nationConfig.tertiary].map(
                        (hex, idx) => (
                          <span
                            key={`${hex}-${idx}`}
                            className="w-4 h-4 rounded border border-white/40"
                            style={{ backgroundColor: hex }}
                            title={hex}
                          />
                        )
                      )}
                    </div>
                    {onApplyTheme && (
                      <button
                        type="button"
                        onClick={() =>
                          onApplyTheme(activeThemeTeamId === activeTeam.id ? null : activeTeam.id)
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer transition-transform hover:scale-[1.03] whitespace-nowrap"
                        style={{
                          borderColor: '#FFFFFF55',
                          backgroundColor:
                            activeThemeTeamId === activeTeam.id
                              ? colorProfile.accent
                              : 'rgba(9, 16, 38, 0.72)',
                          color:
                            activeThemeTeamId === activeTeam.id
                              ? getAccessibleTextOn(colorProfile.accent)
                              : '#FFFFFF',
                        }}
                      >
                        {activeThemeTeamId === activeTeam.id ? (
                          <Sparkles className="w-3.5 h-3.5" />
                        ) : (
                          <Palette className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {activeThemeTeamId === activeTeam.id ? 'Theme Applied' : 'Apply Theme'}
                        </span>
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      data-testid="banner-play-anthem-btn"
                      onClick={() => void handleQuickHeaderPlayAnthem()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-amber-300/60 bg-amber-500/25 hover:bg-amber-500/40 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
                    >
                      {pulseState.isLoading && pulseState.activeNationId === activeTeam.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : isBannerAnthemPlaying ? (
                        <Pause className="w-3.5 h-3.5 fill-current" />
                      ) : (
                        <Play className="w-3.5 h-3.5 fill-current" />
                      )}
                      <span>{isBannerAnthemPlaying ? 'Pause Anthem' : 'Play Anthem (60s)'}</span>
                    </button>
                    <button
                      type="button"
                      data-testid="open-team-comparison-btn"
                      onClick={() => setCompareModalOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-white/40 bg-black/35 hover:bg-black/55 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
                    >
                      <Swords className="w-3.5 h-3.5" />
                      <span>Compare Teams</span>
                    </button>
                    <button
                      type="button"
                      data-testid="open-tactical-board-btn"
                      onClick={() => setTacticalModalOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-white/40 bg-black/35 hover:bg-black/55 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
                    >
                      <Shield className="w-3.5 h-3.5" />
                      <span>Tactical Board</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPredictorOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-white/40 bg-black/35 hover:bg-black/55 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      <span>Predict Matchday</span>
                    </button>
                  </div>
                </div>
              }
            />

            <div className="p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-white/10 text-xs text-slate-600 dark:text-slate-300">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-[#161922] border border-slate-300/60 dark:border-white/15 flex items-center justify-center p-1 shrink-0">
                    <NationCrest code={activeTeam.code} name={activeTeam.name} size="sm" />
                  </div>
                  <div className="min-w-0">
                    <strong className="text-slate-900 dark:text-white">{activeTeam.association}</strong> · UNL Seed #{activeTeam.unlRank}
                    <span className="mx-2 text-slate-400 dark:text-slate-500">·</span>
                    <span
                      className="font-mono font-semibold unl-team-accent"
                      style={getTeamAccentCssVars(activeTeam.id) as React.CSSProperties}
                    >
                      {nationConfig.primary} / {nationConfig.secondary}
                    </span>
                    {onOpenNationLogos && (
                      <button
                        type="button"
                        onClick={onOpenNationLogos}
                        className="ml-3 text-[11px] font-semibold text-blue-700 dark:text-sky-300 hover:underline cursor-pointer"
                      >
                        View All 54 Nation Logos →
                      </button>
                    )}
                  </div>
                </div>

                <div
                  className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12"
                  role="tablist"
                  aria-label="National team dossier views"
                >
                  {(
                    [
                      { id: 'dossier', label: 'Team Dossier' },
                      { id: 'anthem', label: 'Anthem & Fan Pulse' },
                      { id: 'analytics', label: 'Analytical Insights' },
                      { id: 'shootouts', label: 'Shootout History' },
                      { id: 'h2h', label: 'Head-to-Head' },
                      { id: 'history', label: 'Nation History' },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      role="tab"
                      data-testid={`nation-tab-${t.id}`}
                      aria-selected={dossierTab === t.id}
                      onClick={() => {
                        setDossierTab(t.id);
                        if (t.id === 'anthem') {
                          setTimeout(() => {
                            anthemSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                          }, 60);
                        }
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                        dossierTab === t.id
                          ? 'unl-active-tab text-white'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {t.id === 'anthem' && <AudioLines className="w-3.5 h-3.5" />}
                      <span>{t.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div
                  className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border p-3 flex items-center justify-between gap-2.5"
                  style={{ borderColor: colorProfile.border }}
                >
                  {(() => {
                    const coachNat = getCoachNationality(activeTeam.id, activeTeam.code, activeTeam.name);
                    return (
                      <>
                        <div className="flex items-center gap-3 min-w-0">
                          <PersonPortrait name={activeTeam.manager} teamId={activeTeam.id} roleLabel="HC" size="sm" />
                          <div className="min-w-0">
                            <div className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5 text-[11px]">
                              <Users
                                className="w-3 h-3 unl-team-accent shrink-0"
                                style={getTeamAccentCssVars(activeTeam.id) as React.CSSProperties}
                              />
                              <span>Head Coach</span>
                              <span className="text-slate-400">·</span>
                              <NationalFlag
                                code={coachNat.code}
                                name={coachNat.country}
                                shape="rect"
                                size="xs"
                              />
                              <span className="font-medium text-slate-700 dark:text-slate-200 truncate">
                                {coachNat.demonym}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-semibold text-slate-900 dark:text-white truncate">{activeTeam.manager}</span>
                              <WorldCupBadge person={activeTeam.manager} variant="inline" />
                            </div>
                            <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                              Since {activeTeam.managerAppointed} · {activeTeam.managerWinPct}% win
                            </div>
                          </div>
                        </div>
                        <div
                          className="w-9 h-9 rounded-lg bg-[#12182d] border border-white/15 flex items-center justify-center p-1 shrink-0"
                          title={`${activeTeam.name} Association Crest`}
                        >
                          <NationCrest code={activeTeam.code} name={activeTeam.name} size="xs" neonColor={accentColor} neonIntensity="soft" />
                        </div>
                      </>
                    );
                  })()}
                </div>

                <div
                  className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border p-3 flex items-center justify-between gap-2.5"
                  style={{ borderColor: colorProfile.border }}
                >
                  {(() => {
                    const capRecord = getNationalCaptain(activeTeam.id);
                    if (capRecord?.captain) {
                      return (
                        <>
                          <div className="flex items-center gap-3 min-w-0">
                            <PersonPortrait
                              name={capRecord.captain}
                              teamId={activeTeam.id}
                              shirtNumber={capRecord.shirtNumber ?? undefined}
                              isCaptain
                              neutralPlaceholder
                              size="sm"
                            />
                            <div className="min-w-0">
                              <div className="text-slate-500 dark:text-slate-400 flex items-center gap-1 text-[11px]">
                                <Award className="w-3 h-3 text-amber-500 dark:text-[#F5B800]" />
                                <span>
                                  {capRecord.captaincyStatus === 'verified'
                                    ? 'Verified Captain'
                                    : 'Match Captain'}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-semibold text-slate-900 dark:text-white truncate">{capRecord.captain}</span>
                                <WorldCupBadge person={capRecord.captain} variant="inline" />
                              </div>
                              <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                                {capRecord.currentClub ?? `Formation ${activeTeam.formation}`}
                              </div>
                            </div>
                          </div>
                          <div className="w-9 h-9 rounded-lg bg-[#12182d] border border-white/15 flex items-center justify-center p-1 shrink-0">
                            <NationCrest code={activeTeam.code} name={activeTeam.name} size="xs" neonColor={accentColor} neonIntensity="soft" />
                          </div>
                        </>
                      );
                    }
                    return (
                      <>
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className="w-11 h-11 rounded-2xl border-2 bg-slate-200 dark:bg-[#131C3A] shrink-0 flex items-center justify-center"
                            style={{ borderColor: accentColor }}
                          >
                            <Award className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-slate-500 dark:text-slate-400 flex items-center gap-1 text-[11px]">
                              <Award className="w-3 h-3 text-slate-400" />
                              <span>National Captain</span>
                            </div>
                            <div className="font-semibold text-slate-800 dark:text-slate-200 truncate">Pending confirmation</div>
                            <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                              Formation {activeTeam.formation}
                            </div>
                          </div>
                        </div>
                        <div className="w-9 h-9 rounded-lg bg-[#12182d] border border-white/15 flex items-center justify-center p-1 shrink-0">
                          <NationCrest code={activeTeam.code} name={activeTeam.name} size="xs" neonColor={accentColor} neonIntensity="soft" />
                        </div>
                      </>
                    );
                  })()}
                </div>

                <div
                  className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border p-3.5"
                  style={{ borderColor: colorProfile.border }}
                >
                  <div className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mb-1">
                    <Shield
                      className="w-3.5 h-3.5 unl-team-accent"
                      style={getTeamAccentCssVars(activeTeam.id) as React.CSSProperties}
                    />
                    <span>Home Venue</span>
                  </div>
                  <div className="font-semibold text-slate-900 dark:text-white truncate">
                    {homeVenue?.name ?? 'National Stadium'}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {homeVenue?.city ?? activeTeam.name} ({homeVenue?.capacity.toLocaleString() ?? 'N/A'})
                  </div>
                </div>

                <div
                  className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border p-3.5"
                  style={{ borderColor: colorProfile.border }}
                >
                  <div className="text-slate-500 dark:text-slate-400 mb-1">Kit &amp; Track Record</div>
                  <div className="font-semibold text-slate-900 dark:text-white truncate">{activeTeam.allTimeUnlRecord}</div>
                  <div
                    className="text-[11px] font-mono font-semibold mt-0.5 unl-team-accent"
                    style={getTeamAccentCssVars(activeTeam.id) as React.CSSProperties}
                  >
                    Elo {activeTeam.eloRating} · {colorProfile.primary}
                  </div>
                </div>
              </div>

              {/* Pre-Match Starting XI Broadcast Card + Lineup Pose + Full-Screen Elite XI */}
              <div
                className="rounded-xl border overflow-hidden bg-slate-50 dark:bg-[#0a1024]"
                style={{ borderColor: colorProfile.border }}
              >
                <div className="px-4 py-2.5 border-b border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-900 dark:text-white inline-flex items-center gap-2">
                    <Camera className="w-3.5 h-3.5 text-blue-600 dark:text-sky-300" />
                    <span>{activeTeam.name} — Starting XI Broadcast &amp; Squad Pose</span>
                  </span>
                  <div className="flex items-center gap-2">
                    <div className="inline-flex rounded-lg bg-slate-200/80 dark:bg-white/10 p-0.5 text-[10px]">
                      <button
                        type="button"
                        onClick={() => setXiViewMode('broadcast')}
                        className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer ${
                          xiViewMode === 'broadcast'
                            ? 'bg-white dark:bg-[#17254d] text-slate-900 dark:text-white shadow-sm'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        Broadcast XI
                      </button>
                      <button
                        type="button"
                        onClick={() => setXiViewMode('photo')}
                        className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer ${
                          xiViewMode === 'photo'
                            ? 'bg-white dark:bg-[#17254d] text-slate-900 dark:text-white shadow-sm'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        Squad Pose
                      </button>
                    </div>
                    <button
                      type="button"
                      data-testid="nations-fullscreen-xi-btn"
                      onClick={() => setFullscreenXiOpen(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#2B8CE5] hover:bg-[#3B9DF5] text-white text-[10px] font-bold cursor-pointer"
                    >
                      <Maximize2 className="w-3 h-3" />
                      <span>Full Screen Elite XI</span>
                    </button>
                  </div>
                </div>
                {xiViewMode === 'broadcast' ? (
                  <div className="p-3">
                    <UefaStartingXiBroadcast
                      team={activeTeam}
                      onOpenFullscreen={() => setFullscreenXiOpen(true)}
                    />
                  </div>
                ) : TEAM_STARTING_XI_PHOTOS[activeTeam.id] ? (
                  <div className="relative h-56 sm:h-64 overflow-hidden">
                    <img
                      src={TEAM_STARTING_XI_PHOTOS[activeTeam.id]}
                      alt={`${activeTeam.name} Starting XI Pose`}
                      className="w-full h-full object-cover object-center"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#080f24]/85 via-transparent to-transparent" />
                    <div className="absolute bottom-3 left-4 text-xs text-slate-200 font-medium">
                      {activeTeam.name} ({activeTeam.formation}) · Captain: {getNationalCaptain(activeTeam.id)?.captain ?? activeTeam.captain}
                    </div>
                  </div>
                ) : (
                  <div
                    className="h-36 flex flex-col items-center justify-center gap-2 text-center p-4"
                    style={{ background: colorProfile.gradient }}
                  >
                    <NationalFlag code={activeTeam.code} shape="diamond" size="md" />
                    <div className="text-xs font-bold text-white">
                      {activeTeam.name} Lineup Photo Pending
                    </div>
                    <div className="text-[11px] text-white/85">
                      Formation {activeTeam.formation} · Captain {getNationalCaptain(activeTeam.id)?.captain ?? activeTeam.captain}
                    </div>
                  </div>
                )}
                {verifiedStartingXi && (
                  <div
                    data-testid="verified-starting-xi-list"
                    className="p-4 border-t border-slate-200 dark:border-white/10 space-y-2"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-slate-900 dark:text-white">
                        Starting XI Roster ({verifiedStartingXi.formation})
                      </span>
                      <span className="font-mono text-blue-700 dark:text-sky-300">
                        11 Call-Ups Listed
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 text-xs">
                      {verifiedStartingXi.xi.map((playerName, idx) => (
                        <motion.div
                          key={`${verifiedStartingXi.teamId}-${idx}`}
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.18, delay: idx * 0.025 }}
                          className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10"
                        >
                          <span className="font-mono text-[10px] font-bold text-blue-700 dark:text-sky-300 w-4 text-right shrink-0">
                            {idx + 1}
                          </span>
                          <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
                            {playerName}
                          </span>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Interactive Nation Fixture Calendar (MD1-MD6 + Mar 2027) */}
              <div
                data-testid="nation-fixture-calendar"
                className="rounded-xl border bg-slate-50 dark:bg-[#0a1024] p-4 space-y-3"
                style={{ borderColor: colorProfile.border }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                    <Calendar className="w-4 h-4 text-blue-600 dark:text-sky-300" />
                    <span>{activeTeam.name} · 2026–27 International Fixture Calendar</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPredictorOpen(true)}
                    className="text-[11px] font-semibold text-blue-700 dark:text-sky-300 hover:underline cursor-pointer"
                  >
                    Predict / Edit Scores →
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2 text-xs">
                  {teamCalendarWindows.map(({ md, windowLabel, fixture }) => {
                    if (!fixture) {
                      return (
                        <div
                          key={md}
                          className="rounded-xl border border-dashed border-slate-300 dark:border-white/15 bg-white/60 dark:bg-[#0e1733] p-2.5 flex flex-col justify-between gap-1 text-left"
                        >
                          <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                            {windowLabel}
                          </div>
                          <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                            Bye Window
                          </div>
                          <div className="text-[10px] font-mono text-slate-400">3-team group</div>
                        </div>
                      );
                    }
                    const isHome = fixture.homeTeamId === activeTeam.id;
                    const oppId = isHome ? fixture.awayTeamId : fixture.homeTeamId;
                    const opp = TEAM_BY_ID.get(oppId);
                    const scoreStr =
                      fixture.status === 'finished'
                        ? isHome
                          ? `${fixture.homeScore}–${fixture.awayScore}`
                          : `${fixture.awayScore}–${fixture.homeScore}`
                        : fixture.kickoffUtc;

                    return (
                      <button
                        key={md}
                        type="button"
                        onClick={() => setPredictorOpen(true)}
                        className="rounded-xl border border-slate-200 dark:border-white/12 bg-white dark:bg-[#101835] hover:border-blue-500 dark:hover:border-sky-400 p-2.5 flex flex-col justify-between gap-1.5 text-left transition-colors cursor-pointer"
                      >
                        <div className="flex items-center justify-between w-full text-[10px] font-mono">
                          <span className="text-slate-500 dark:text-slate-400">{windowLabel}</span>
                          <span className="font-bold text-blue-700 dark:text-sky-300">
                            {isHome ? 'H' : 'A'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 min-w-0">
                          {opp && <NationalFlag code={opp.code} shape="diamond" size="xs" />}
                          <span className="font-bold text-slate-900 dark:text-white truncate">
                            {opp?.code ?? oppId.toUpperCase()}
                          </span>
                        </div>
                        <div className="flex items-center justify-between w-full font-mono text-[10px]">
                          <span className="font-bold text-slate-900 dark:text-white">{scoreStr}</span>
                          <span className="text-slate-500 dark:text-slate-400">
                            {fixture.status === 'finished'
                              ? fixture.dataOrigin === 'official'
                                ? 'FT'
                                : 'SIM'
                              : 'SCH'}
                          </span>
                        </div>
                      </button>
                    );
                  })}

                  {/* 7th Calendar Tile: March 2027 QF / Play-off Window */}
                  <button
                    type="button"
                    onClick={() => setPredictorOpen(true)}
                    className="rounded-xl border border-amber-500/35 bg-amber-50/70 dark:bg-amber-500/10 p-2.5 flex flex-col justify-between gap-1 text-left cursor-pointer hover:border-amber-400"
                  >
                    <div className="text-[10px] font-mono font-bold text-amber-700 dark:text-[#F5B800]">
                      26–31 Mar 2027
                    </div>
                    <div className="text-[11px] font-bold text-slate-900 dark:text-white">
                      {activeTeam.league === 'A' ? 'QF / A–B PO' : 'Play-off Window'}
                    </div>
                    <div className="text-[10px] font-mono text-slate-600 dark:text-slate-300">
                      Two-legged tie
                    </div>
                  </button>
                </div>
              </div>

              <div
                className="text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-[#0a1024]/70 border rounded-xl px-4 py-3"
                style={{ borderColor: colorProfile.border }}
              >
                <span className="font-semibold text-slate-900 dark:text-white">Tactical Identity: </span>
                {activeTeam.playingStyle}
              </div>

              {/* Draggable Tactical Board with Framer Motion Layout Animations, Injury Rotation & Starting XI Overlay */}
              <DraggableTacticalBoard
                team={activeTeam}
                injuries={playerInjuries}
                onTriggerFitnessScan={onTriggerFitnessScan ?? (() => {})}
                onToggleRestPlayer={onToggleRestPlayer}
              />

              {/* Interactive Tactical Board: Formation Presets + Simulated Match Impact */}
              <TacticalBoard
                team={activeTeam}
                teams={teams}
                compareTeamId={compareTeamId}
                onChangeCompareTeamId={setCompareTeamId}
                onOpenModal={() => setTacticalModalOpen(true)}
              />
            </div>
          </motion.div>
          </AnimatePresence>

          <div ref={anthemSectionRef}>
            <AnimatePresence mode="wait">
              <motion.div
                key={`${activeTeam.id}-${dossierTab}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16 }}
                className="space-y-5"
              >
                {dossierTab === 'anthem' ? (
                  <AnthemFanPulseLibrary
                    teams={teams}
                    activeTeam={activeTeam}
                    fixtures={fixtures}
                    quarterFinals={quarterFinals}
                    semiFinals={semiFinals}
                    finalTie={finalTie}
                    playoffs={playoffs}
                    isSimulationActive={isSimulationActive}
                    simulationProgressPct={simulationProgressPct}
                    simulationStageLabel={simulationStageLabel}
                    onSelectTeamId={onSelectTeamId}
                  />
                ) : dossierTab === 'history' ? (
                  <NationHistoryTrophyShelf
                    activeTeam={activeTeam}
                    simulatedCycleTrophies={simulatedCycleTrophies}
                    onSelectNation={onSelectTeamId}
                    onSimulateCycle={onSimulateCycle}
                  />
                ) : dossierTab === 'shootouts' ? (
                  <ShootoutHistoryView
                    team={activeTeam}
                    quarterFinals={quarterFinals}
                    semiFinals={semiFinals}
                    thirdPlaceTie={thirdPlaceTie}
                    finalTie={finalTie}
                    playoffs={playoffs}
                    simulatedCycleTrophies={simulatedCycleTrophies}
                    fixtures={fixtures}
                    onSelectNation={onSelectTeamId}
                    onSimulateCycle={onSimulateCycle}
                  />
                ) : dossierTab === 'analytics' ? (
                  <div className="space-y-5">
                    <TeamFormSparkline
                      team={activeTeam}
                      fixtures={fixtures}
                      onSelectNation={onSelectTeamId}
                    />
                    <TeamSpiritWidget
                      team={activeTeam}
                      teams={teams}
                      fixtures={fixtures}
                      onSelectTeamId={onSelectTeamId}
                    />
                    <AnalyticalInsightsDashboard
                      team={activeTeam}
                      fixtures={fixtures}
                      teams={teams}
                      onSelectTeamId={onSelectTeamId}
                    />
                  </div>
                ) : dossierTab === 'h2h' ? (
                  <HeadToHeadComparison
                    teams={teams}
                    fixtures={fixtures}
                    initialTeamAId={activeTeam.id}
                    initialTeamBId={compareTeamId}
                    onSelectNation={onSelectTeamId}
                  />
                ) : (
                  <>
                    {/* 54-Nation Anthem & Fan Pulse Library (Wikimedia Commons Search + 60s Simulation Synced Engine) */}
                    <AnthemFanPulseLibrary
                      teams={teams}
                      activeTeam={activeTeam}
                      fixtures={fixtures}
                      quarterFinals={quarterFinals}
                      semiFinals={semiFinals}
                      finalTie={finalTie}
                      playoffs={playoffs}
                      isSimulationActive={isSimulationActive}
                      simulationProgressPct={simulationProgressPct}
                      simulationStageLabel={simulationStageLabel}
                      onSelectTeamId={onSelectTeamId}
                    />

                    {/* Crazy & Marvellous Recharts 5-Match Team Form Sparkline */}
                    <TeamFormSparkline
                      team={activeTeam}
                      fixtures={fixtures}
                      onSelectNation={onSelectTeamId}
                    />

                    {/* 3D Trophy Cabinet for Selected Nation */}
                    <TrophyCabinet3D
                      team={activeTeam}
                      simulatedCycleTrophies={simulatedCycleTrophies}
                      onSimulateCycle={onSimulateCycle}
                    />

                    {/* Team Spirit Recharts Radar Widget */}
                    <TeamSpiritWidget
                      team={activeTeam}
                      teams={teams}
                      fixtures={fixtures}
                      onSelectTeamId={onSelectTeamId}
                    />

                    {/* Inline Recharts Analytical Insights Preview */}
                    <AnalyticalInsightsDashboard
                      team={activeTeam}
                      fixtures={fixtures}
                      teams={teams}
                      onSelectTeamId={onSelectTeamId}
                      compact
                      onExpandFull={() => setDossierTab('analytics')}
                    />

                    {/* Interactive D3 Head-to-Head Comparison Grid */}
                    <HeadToHeadComparison
                      teams={teams}
                      fixtures={fixtures}
                      initialTeamAId={activeTeam.id}
                      initialTeamBId={compareTeamId}
                      onSelectNation={onSelectTeamId}
                    />
                  </>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Classic International Rivalries Archive */}
          <div className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Swords className="w-4 h-4 text-amber-500 dark:text-[#F5B800]" />
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">International Football Rivalries</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {INTERNATIONAL_RIVALRIES.map((riv) => {
                const a = teams.find((t) => t.id === riv.teamAId);
                const b = teams.find((t) => t.id === riv.teamBId);
                if (!a || !b) return null;
                return (
                  <div
                    key={riv.id}
                    className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0a1024]/85 p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-900 dark:text-white">{riv.title}</span>
                      <span className="font-mono text-blue-700 dark:text-sky-300">{riv.tier}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-800 dark:text-slate-200">
                      <button
                        type="button"
                        onClick={() => onSelectTeamId(a.id)}
                        className="inline-flex items-center gap-2 hover:text-blue-600 dark:hover:text-sky-300 cursor-pointer font-medium"
                      >
                        <NationalFlag code={a.code} size="sm" />
                        <span>{a.name} ({riv.teamAWins}W)</span>
                      </button>
                      <span className="font-mono text-slate-500 dark:text-slate-400">{riv.draws}D</span>
                      <button
                        type="button"
                        onClick={() => onSelectTeamId(b.id)}
                        className="inline-flex items-center gap-2 hover:text-blue-600 dark:hover:text-sky-300 cursor-pointer font-medium"
                      >
                        <span>({riv.teamBWins}W) {b.name}</span>
                        <NationalFlag code={b.code} size="sm" />
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">{riv.summary}</p>
                    <div className="text-[10px] font-mono text-slate-500">
                      {riv.meetings} meetings ({riv.unlMeetings} in UNL) · Last: {riv.lastMeeting}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <MatchdayPredictorModal
        isOpen={predictorOpen}
        onClose={() => setPredictorOpen(false)}
        team={activeTeam}
        fixtures={fixtures}
        onSavePrediction={onUpdateScore}
      />

      <EliteXiFullscreenModal
        isOpen={fullscreenXiOpen}
        onClose={() => setFullscreenXiOpen(false)}
        team={activeTeam}
      />

      <TacticalBoardModal
        isOpen={tacticalModalOpen}
        onClose={() => setTacticalModalOpen(false)}
        team={activeTeam}
      />

      <TeamComparisonModal
        isOpen={compareModalOpen}
        onClose={() => setCompareModalOpen(false)}
        teams={teams}
        fixtures={fixtures}
        initialTeamAId={activeTeam.id}
        initialTeamBId={compareTeamId}
        onSelectNation={onSelectTeamId}
      />
    </div>
  );
};
