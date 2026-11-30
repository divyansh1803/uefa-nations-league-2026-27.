import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AudioLines,
  DownloadCloud,
  ExternalLink,
  Flame,
  Loader2,
  Music2,
  Pause,
  Play,
  Radio,
  RefreshCw,
  Search,
  Square,
  Volume2,
  Waves,
  Zap,
} from 'lucide-react';
import {
  FixtureMatch,
  KnockoutTie,
  LeagueId,
  NationalTeam,
  PlayoffTie,
} from '../../types/competition';
import { getNationAnthemMeta } from '../../data/nationAnthems';
import { getNationSoundscape } from '../../data/nationSoundscapes';
import { getAccessibleTextOn, getNationalTeamColors } from '../../data/nationalTeamColors';
import { NationalFlag } from '../shared/NationalFlag';
import {
  batchFetchAll54Anthems,
  getAllCachedNationRecordings,
  NationRecordingLookup,
  searchNationAnthemRecording,
  selectAlternativeRecording,
  subscribeAnthemSearchCache,
} from '../../services/anthemRecordingSearchService';
import {
  anthemPulseEngine,
  AnthemPulseState,
  formatPulseClock,
  getIntensityTierLabel,
  MAX_ANTHEM_PULSE_SECONDS,
} from '../../services/anthemPulseEngine';

interface AnthemFanPulseLibraryProps {
  teams: NationalTeam[];
  activeTeam: NationalTeam;
  fixtures?: FixtureMatch[];
  quarterFinals?: KnockoutTie[];
  semiFinals?: KnockoutTie[];
  finalTie?: KnockoutTie | null;
  playoffs?: PlayoffTie[];
  isSimulationActive?: boolean;
  simulationProgressPct?: number;
  simulationStageLabel?: string;
  onSelectTeamId: (id: string) => void;
}

interface ComputedMatchIntensity {
  value: number;
  contextLabel: string;
}

function computeMatchSimulationIntensity(
  team: NationalTeam,
  fixtures: FixtureMatch[],
  quarterFinals: KnockoutTie[],
  semiFinals: KnockoutTie[],
  finalTie: KnockoutTie | null,
  playoffs: PlayoffTie[],
  isSimulationActive: boolean,
  simulationProgressPct: number,
  simulationStageLabel?: string
): ComputedMatchIntensity {
  if (isSimulationActive) {
    const liveVal = Math.min(100, Math.round(74 + simulationProgressPct * 0.26));
    return {
      value: liveVal,
      contextLabel: simulationStageLabel
        ? `Live Sim · ${simulationStageLabel}`
        : `Live Match Simulation (${Math.round(simulationProgressPct)}%)`,
    };
  }

  let base = team.league === 'A' ? 54 : team.league === 'B' ? 48 : team.league === 'C' ? 42 : 36;
  let contextLabel = `League ${team.league} Baseline`;

  if (finalTie && (finalTie.homeTeamId === team.id || finalTie.awayTeamId === team.id)) {
    base = 96;
    contextLabel = 'June 2027 Finalist';
  } else if (semiFinals.some((t) => t.homeTeamId === team.id || t.awayTeamId === team.id)) {
    base = 88;
    contextLabel = 'UNL Semi-Finalist';
  } else if (quarterFinals.some((t) => t.homeTeamId === team.id || t.awayTeamId === team.id)) {
    base = 79;
    contextLabel = 'Quarter-Final Tie';
  } else if (playoffs.some((p) => p.higherSeedTeamId === team.id || p.lowerSeedTeamId === team.id)) {
    base = 74;
    contextLabel = 'Promotion / Relegation Play-off';
  }

  const teamFixtures = fixtures.filter(
    (f) => f.homeTeamId === team.id || f.awayTeamId === team.id
  );
  const finished = teamFixtures.filter(
    (f) => f.status === 'finished' && f.homeScore !== null && f.awayScore !== null
  );

  if (finished.length > 0) {
    const latest = finished[finished.length - 1];
    const hs = latest.homeScore ?? 0;
    const as = latest.awayScore ?? 0;
    const totalGoals = hs + as;
    const diff = Math.abs(hs - as);
    const goalBoost = Math.min(10, totalGoals * 2);
    const closeBoost = diff <= 1 ? 6 : 0;
    base = Math.min(100, Math.max(base, 52) + goalBoost + closeBoost - (finalTie ? 6 : 0));
    if (base < 85 && contextLabel.startsWith('League')) {
      contextLabel = `MD${latest.matchday} (${hs}–${as}) · Recent Form`;
    }
  }

  return {
    value: Math.min(100, Math.max(18, Math.round(base))),
    contextLabel,
  };
}

function formatSizeKb(bytes: number): string {
  if (!bytes || bytes <= 0) return 'Stream';
  if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export const AnthemFanPulseLibrary: React.FC<AnthemFanPulseLibraryProps> = ({
  teams,
  activeTeam,
  fixtures = [],
  quarterFinals = [],
  semiFinals = [],
  finalTie = null,
  playoffs = [],
  isSimulationActive = false,
  simulationProgressPct = 0,
  simulationStageLabel,
  onSelectTeamId,
}) => {
  const [pulseState, setPulseState] = useState<AnthemPulseState>(() =>
    anthemPulseEngine.getState()
  );
  const [recordingsByNation, setRecordingsByNation] = useState<
    Record<string, NationRecordingLookup>
  >(() => getAllCachedNationRecordings());
  const [intensityMode, setIntensityMode] = useState<'auto' | 'manual'>('auto');
  const [manualIntensity, setManualIntensity] = useState<number>(64);
  const [librarySearch, setLibrarySearch] = useState('');
  const [customCommonsQuery, setCustomCommonsQuery] = useState('');
  const [leagueFilter, setLeagueFilter] = useState<'ALL' | LeagueId>('ALL');
  const [batchProgress, setBatchProgress] = useState<{
    running: boolean;
    completed: number;
    total: number;
  }>({ running: false, completed: 0, total: teams.length || 54 });

  const batchAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const unsubAudio = anthemPulseEngine.subscribe(setPulseState);
    const unsubCache = subscribeAnthemSearchCache(() => {
      setRecordingsByNation(getAllCachedNationRecordings());
    });
    return () => {
      unsubAudio();
      unsubCache();
      batchAbortRef.current?.abort();
    };
  }, []);

  // Automatically look up authentic Wikimedia Commons recording when viewing a nation
  useEffect(() => {
    const cached = recordingsByNation[activeTeam.id];
    if (!cached || cached.status === 'idle') {
      void searchNationAnthemRecording(activeTeam.id, { countryName: activeTeam.name });
    }
  }, [activeTeam.id, activeTeam.name, recordingsByNation]);

  const syncedTargetTeam = useMemo(() => {
    const targetId = pulseState.isPlaying && pulseState.activeNationId ? pulseState.activeNationId : activeTeam.id;
    return teams.find((t) => t.id === targetId) ?? activeTeam;
  }, [pulseState.isPlaying, pulseState.activeNationId, activeTeam, teams]);

  const liveSimIntensity = useMemo(
    () =>
      computeMatchSimulationIntensity(
        syncedTargetTeam,
        fixtures,
        quarterFinals,
        semiFinals,
        finalTie,
        playoffs,
        isSimulationActive,
        simulationProgressPct,
        simulationStageLabel
      ),
    [
      syncedTargetTeam,
      fixtures,
      quarterFinals,
      semiFinals,
      finalTie,
      playoffs,
      isSimulationActive,
      simulationProgressPct,
      simulationStageLabel,
    ]
  );

  // Sync effective intensity into playback engine in real time
  useEffect(() => {
    const nextIntensity = intensityMode === 'auto' ? liveSimIntensity.value : manualIntensity;
    anthemPulseEngine.setIntensity(nextIntensity);
  }, [intensityMode, liveSimIntensity.value, manualIntensity]);

  const activeMeta = getNationAnthemMeta(activeTeam.id);
  const activeSoundscape = getNationSoundscape(activeTeam.id);
  const activeLookup = recordingsByNation[activeTeam.id];
  const colorProfile = getNationalTeamColors(activeTeam.id);
  const playBtnText = getAccessibleTextOn(colorProfile.primary);

  const isActiveTeamPlaying =
    pulseState.isPlaying && pulseState.activeNationId === activeTeam.id;
  const isActiveTeamPausedHere =
    !pulseState.isPlaying &&
    pulseState.activeNationId === activeTeam.id &&
    pulseState.currentTime > 0;

  const readyCount = useMemo(
    () =>
      teams.filter((t) => recordingsByNation[t.id]?.status === 'ready' && recordingsByNation[t.id]?.selected)
        .length,
    [teams, recordingsByNation]
  );

  const handleTapPlayNation = useCallback(
    async (team: NationalTeam) => {
      if (team.id !== activeTeam.id) {
        onSelectTeamId(team.id);
      }

      const currentState = anthemPulseEngine.getState();
      if (currentState.activeNationId === team.id) {
        if (currentState.isPlaying) {
          anthemPulseEngine.pause();
          return;
        }
        if (currentState.currentTime > 0 && currentState.currentTime < MAX_ANTHEM_PULSE_SECONDS) {
          const resumed = await anthemPulseEngine.resume();
          if (resumed) return;
        }
      }

      // Immediately enter playback / loading with cached hit if available, or fetch live first
      let lookup = recordingsByNation[team.id];
      if (!lookup || lookup.status === 'idle') {
        // Trigger immediate feedback in engine while searching
        lookup = await searchNationAnthemRecording(team.id, { countryName: team.name });
      }
      await anthemPulseEngine.playNation(team.id, lookup?.selected ?? null);
    },
    [activeTeam.id, onSelectTeamId, recordingsByNation]
  );

  const handleCustomSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = customCommonsQuery.trim();
    if (!q) return;
    const result = await searchNationAnthemRecording(activeTeam.id, {
      customQuery: q,
      forceRefresh: true,
      countryName: activeTeam.name,
    });
    if (pulseState.isPlaying && pulseState.activeNationId === activeTeam.id) {
      await anthemPulseEngine.playNation(activeTeam.id, result.selected);
    }
  };

  const handleBatchFetchAll54 = async () => {
    if (batchProgress.running) {
      batchAbortRef.current?.abort();
      setBatchProgress((prev) => ({ ...prev, running: false }));
      return;
    }
    const controller = new AbortController();
    batchAbortRef.current = controller;
    const allIds = teams.map((t) => t.id);
    setBatchProgress({ running: true, completed: readyCount, total: allIds.length });
    try {
      await batchFetchAll54Anthems(
        allIds,
        (completed, total) => {
          setBatchProgress({ running: true, completed, total });
        },
        controller.signal
      );
    } finally {
      setBatchProgress((prev) => ({ ...prev, running: false }));
    }
  };

  const filteredLibraryTeams = useMemo(() => {
    const q = librarySearch.trim().toLowerCase();
    return teams.filter((team) => {
      if (leagueFilter !== 'ALL' && team.league !== leagueFilter) return false;
      if (!q) return true;
      const meta = getNationAnthemMeta(team.id);
      const cached = recordingsByNation[team.id];
      return (
        team.name.toLowerCase().includes(q) ||
        team.code.toLowerCase().includes(q) ||
        (meta?.anthemTitle.toLowerCase().includes(q) ?? false) ||
        (meta?.nativeTitle.toLowerCase().includes(q) ?? false) ||
        (meta?.composer.toLowerCase().includes(q) ?? false) ||
        (cached?.selected?.displayTitle.toLowerCase().includes(q) ?? false)
      );
    });
  }, [teams, leagueFilter, librarySearch, recordingsByNation]);

  const effectiveIntensity =
    intensityMode === 'auto' ? liveSimIntensity.value : manualIntensity;
  const effectiveTier = getIntensityTierLabel(effectiveIntensity);
  const progressPct = Math.min(
    100,
    Math.max(0, (pulseState.currentTime / MAX_ANTHEM_PULSE_SECONDS) * 100)
  );

  return (
    <section
      data-testid="anthem-fan-pulse-library"
      className="unl-glass rounded-2xl border p-5 sm:p-6 space-y-5"
      style={{ borderColor: colorProfile.border }}
    >
      {/* Section Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-white/10">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: colorProfile.gradient, color: playBtnText }}
            >
              <AudioLines className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                Anthem &amp; Fan Pulse
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                54-nation Wikimedia Commons recording search · 60-second capped playback · Match simulation intensity sync
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300 px-2">
            Indexed via Search: <strong className="text-slate-900 dark:text-white">{readyCount}/{teams.length}</strong>
          </div>
          <button
            type="button"
            data-testid="fetch-all-54-anthems-btn"
            onClick={handleBatchFetchAll54}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-slate-100 dark:bg-[#0a1024] hover:bg-slate-200 dark:hover:bg-white/10 text-xs font-semibold text-slate-900 dark:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {batchProgress.running ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-400" />
                <span className="tabular-nums">
                  Searching {batchProgress.completed}/{batchProgress.total} · Stop
                </span>
              </>
            ) : (
              <>
                <DownloadCloud className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
                <span>Fetch All 54 via Search</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Primary Deck: Active Nation 60s Player + Match Simulation Intensity Sync */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left 7 Cols: Active Nation Anthem Player */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-white/12 bg-slate-50/90 dark:bg-[#091024] p-4 sm:p-5 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <NationalFlag code={activeTeam.code} shape="diamond" size="md" />
              <div className="min-w-0">
                <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 flex-wrap">
                  <span>{activeTeam.name}</span>
                  <span aria-hidden="true">·</span>
                  <span>League {activeTeam.league}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{activeMeta?.tempoBpm ?? 108} BPM</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeMeta?.musicalKey ?? 'Major'}</span>
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white truncate mt-0.5">
                  {activeMeta?.anthemTitle ?? `${activeTeam.name} National Anthem`}
                </h3>
                <div className="text-xs text-slate-600 dark:text-slate-300 truncate">
                  {activeMeta?.nativeTitle} · {activeMeta?.composer} ({activeMeta?.adoptedYear})
                </div>
              </div>
            </div>

            {/* Tap-to-Play Primary Action */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                data-testid="anthem-pulse-play-btn"
                onClick={() => void handleTapPlayNation(activeTeam)}
                style={{ background: colorProfile.gradient, color: playBtnText }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold shadow-md hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shrink-0"
              >
                {pulseState.isLoading && pulseState.activeNationId === activeTeam.id ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : isActiveTeamPlaying ? (
                  <Pause className="w-4 h-4 fill-current" />
                ) : (
                  <Play className="w-4 h-4 fill-current" />
                )}
                <span>
                  {isActiveTeamPlaying
                    ? 'Pause Pulse'
                    : isActiveTeamPausedHere
                    ? 'Resume 60s'
                    : 'Tap to Play (60s)'}
                </span>
              </button>

              {(pulseState.isPlaying || pulseState.currentTime > 0) && (
                <button
                  type="button"
                  data-testid="anthem-pulse-stop-btn"
                  onClick={() => anthemPulseEngine.stop()}
                  aria-label="Stop anthem playback"
                  className="inline-flex items-center justify-center p-2.5 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#111938] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <Square className="w-4 h-4 fill-current" />
                </button>
              )}
            </div>
          </div>

          {/* 16-Band Spectrum + 60-Second Timeline Scrubber */}
          <div className="space-y-2.5">
            <div
              className="h-14 rounded-xl bg-slate-900/95 border border-white/10 px-3 flex items-end gap-1.5 py-2.5 overflow-hidden"
              aria-hidden="true"
            >
              {pulseState.pulseLevels.map((lvl, idx) => {
                const isThisPlaying = isActiveTeamPlaying;
                const heightPct = Math.round((isThisPlaying ? lvl : 0.16 + ((idx % 4) * 0.06)) * 100);
                return (
                  <div
                    key={idx}
                    className="flex-1 rounded-t-sm transition-transform duration-75"
                    style={{
                      height: '100%',
                      transform: `scaleY(${Math.max(0.14, heightPct / 100)})`,
                      transformOrigin: 'bottom',
                      background: isThisPlaying
                        ? colorProfile.accent
                        : 'rgba(148, 163, 184, 0.35)',
                    }}
                  />
                );
              })}
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-300">
                <span>
                  {pulseState.activeNationId === activeTeam.id
                    ? formatPulseClock(pulseState.currentTime)
                    : '0:00'}
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  {pulseState.isPlaying && pulseState.activeNationId === activeTeam.id
                    ? `${pulseState.sourceMode === 'authentic-recording' ? 'Authentic Recording' : 'Ceremonial Synth'} · ${pulseState.playbackRate.toFixed(2)}x`
                    : `60-Second Capped Engine · ${activeSoundscape.supporterGroup}`}
                </span>
                <span>1:00 MAX</span>
              </div>

              <div className="relative flex items-center">
                <input
                  type="range"
                  min={0}
                  max={MAX_ANTHEM_PULSE_SECONDS}
                  step={0.5}
                  aria-label="Anthem 60-second playback position"
                  value={
                    pulseState.activeNationId === activeTeam.id ? pulseState.currentTime : 0
                  }
                  onChange={(e) => {
                    const sec = Number(e.target.value);
                    if (pulseState.activeNationId === activeTeam.id) {
                      anthemPulseEngine.seek(sec);
                    }
                  }}
                  className="w-full h-1.5 rounded-lg appearance-none cursor-pointer bg-slate-300 dark:bg-white/15 accent-blue-600 dark:accent-sky-400"
                  style={{
                    background:
                      pulseState.activeNationId === activeTeam.id
                        ? `linear-gradient(to right, ${colorProfile.accent} ${progressPct}%, rgba(148,163,184,0.28) ${progressPct}%)`
                        : undefined,
                  }}
                />
              </div>
            </div>
          </div>

          {/* Searched Recording Attribution & Alternate Selector */}
          <div className="pt-3 border-t border-slate-200 dark:border-white/10 space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                {activeLookup?.status === 'searching' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-400 shrink-0" />
                ) : (
                  <Radio className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                )}
                <span className="font-semibold text-slate-900 dark:text-white truncate">
                  {activeLookup?.status === 'searching'
                    ? `Searching Wikimedia Commons for ${activeTeam.name} anthem...`
                    : activeLookup?.selected
                    ? activeLookup.selected.displayTitle
                    : 'Ceremonial Web Audio Anthem Synthesis Ready'}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    void searchNationAnthemRecording(activeTeam.id, {
                      forceRefresh: true,
                      countryName: activeTeam.name,
                    })
                  }
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 dark:text-sky-300 hover:underline cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Re-search</span>
                </button>
                {activeLookup?.selected && (
                  <a
                    href={activeLookup.selected.commonsPageUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white whitespace-nowrap"
                  >
                    <span>Commons File</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>

            {activeLookup?.selected && (
              <div className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>Source: Wikimedia Commons</span>
                <span aria-hidden="true">·</span>
                <span>License: {activeLookup.selected.license}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{activeLookup.selected.mime}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {formatSizeKb(activeLookup.selected.sizeBytes)}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {activeLookup.selected.playableInBrowser
                    ? 'Direct stream ready'
                    : 'Browser codec fallback -> Web Audio'}
                </span>
              </div>
            )}

            {activeLookup && activeLookup.alternatives.length > 1 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 mr-1">
                  Search Hits:
                </span>
                {activeLookup.alternatives.slice(0, 4).map((alt, idx) => {
                  const isSelected = activeLookup.selected?.audioUrl === alt.audioUrl;
                  return (
                    <button
                      key={alt.audioUrl}
                      type="button"
                      onClick={() => {
                        selectAlternativeRecording(activeTeam.id, alt.audioUrl);
                        if (pulseState.isPlaying && pulseState.activeNationId === activeTeam.id) {
                          void anthemPulseEngine.playNation(activeTeam.id, alt);
                        }
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer max-w-[190px] truncate ${
                        isSelected
                          ? 'bg-slate-900 dark:bg-sky-500/20 text-white dark:text-sky-200 border border-slate-700 dark:border-sky-400/50'
                          : 'bg-white dark:bg-white/5 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-white/10 hover:text-slate-900 dark:hover:text-white'
                      }`}
                      title={alt.displayTitle}
                    >
                      #{idx + 1} {alt.displayTitle}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Custom Wikimedia Search Query for Current Nation */}
            <form onSubmit={handleCustomSearchSubmit} className="flex items-center gap-2 pt-1">
              <div className="relative flex-1 min-w-0">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={customCommonsQuery}
                  onChange={(e) => setCustomCommonsQuery(e.target.value)}
                  placeholder={`Search Wikimedia audio for ${activeTeam.name} (e.g. instrumental, choir)...`}
                  aria-label="Custom Wikimedia Commons audio search"
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-white dark:bg-[#0e1733] border border-slate-300 dark:border-white/12 text-xs text-slate-900 dark:text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500 dark:focus:border-sky-400"
                />
              </div>
              <button
                type="submit"
                className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-white/10 hover:bg-slate-800 dark:hover:bg-white/20 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
              >
                Search Audio
              </button>
            </form>
          </div>
        </div>

        {/* Right 5 Cols: Match Simulation Intensity Sync Panel */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-white/12 bg-slate-50/90 dark:bg-[#091024] p-4 sm:p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-amber-500 dark:text-[#F5B800]" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Match Simulation Intensity
                </h3>
              </div>

              <div className="inline-flex rounded-lg bg-slate-200 dark:bg-[#101835] p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setIntensityMode('auto')}
                  className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer whitespace-nowrap ${
                    intensityMode === 'auto'
                      ? 'bg-white dark:bg-[#1e2d5e] text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Auto Sim Sync
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setManualIntensity(effectiveIntensity);
                    setIntensityMode('manual');
                  }}
                  className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer whitespace-nowrap ${
                    intensityMode === 'manual'
                      ? 'bg-white dark:bg-[#1e2d5e] text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Manual
                </button>
              </div>
            </div>

            <div className="flex items-baseline justify-between gap-2">
              <div>
                <div className="text-3xl font-display font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                  {effectiveIntensity}%
                </div>
                <div className="text-xs font-semibold text-blue-700 dark:text-sky-300">
                  {effectiveTier}
                </div>
              </div>
              <div className="text-right text-[11px] text-slate-600 dark:text-slate-400">
                <div>{intensityMode === 'auto' ? liveSimIntensity.contextLabel : 'Manual Override Active'}</div>
                <div className="font-mono tabular-nums">
                  Tempo {pulseState.playbackRate.toFixed(2)}x · Crowd Pulse {effectiveIntensity >= 55 ? 'High' : 'Ambient'}
                </div>
              </div>
            </div>

            {/* Intensity Progress / Control Bar */}
            <div className="space-y-1.5">
              <div className="h-2.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-200"
                  style={{
                    width: `${effectiveIntensity}%`,
                    background:
                      effectiveIntensity >= 85
                        ? 'linear-gradient(90deg, #f59e0b, #ef4444)'
                        : effectiveIntensity >= 55
                        ? 'linear-gradient(90deg, #0ea5e9, #f59e0b)'
                        : 'linear-gradient(90deg, #38bdf8, #3b82f6)',
                  }}
                />
              </div>

              <input
                type="range"
                min={0}
                max={100}
                value={effectiveIntensity}
                aria-label="Match simulation intensity"
                onChange={(e) => {
                  setIntensityMode('manual');
                  setManualIntensity(Number(e.target.value));
                }}
                className="w-full h-1.5 rounded-lg appearance-none cursor-pointer bg-slate-300 dark:bg-white/15 accent-amber-500"
              />
            </div>

            {/* Match Intensity Scenarios */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-1.5">
              {(
                [
                  { label: 'Walkout 35%', val: 35 },
                  { label: 'Group Push 60%', val: 60 },
                  { label: 'Derby Heat 82%', val: 82 },
                  { label: 'Finals Climax 100%', val: 100 },
                ] as const
              ).map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setIntensityMode('manual');
                    setManualIntensity(preset.val);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                    effectiveIntensity === preset.val && intensityMode === 'manual'
                      ? 'border-amber-400 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                      : 'border-slate-200 dark:border-white/10 bg-white dark:bg-[#0e1733] text-slate-700 dark:text-slate-300 hover:border-slate-400 dark:hover:border-white/25'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
            <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 min-w-0">
              <Waves className="w-3.5 h-3.5 shrink-0 text-sky-400" />
              <span className="truncate">{pulseState.statusMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => anthemPulseEngine.triggerSurgeBurst()}
              disabled={!pulseState.isPlaying}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 disabled:opacity-45 border border-amber-500/40 text-amber-700 dark:text-amber-300 text-xs font-semibold cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Crowd Surge</span>
            </button>
          </div>
        </div>
      </div>

      {/* 54-Nation Searchable Library Grid */}
      <div className="space-y-3 pt-2">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
            <Music2 className="w-4 h-4 text-blue-600 dark:text-sky-400" />
            <span>All 54 UEFA Nation Anthems · Tap Play on Any Nation (60s Max)</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={librarySearch}
                onChange={(e) => setLibrarySearch(e.target.value)}
                placeholder="Filter 54 nations or anthems..."
                aria-label="Filter 54 nation anthems"
                className="pl-8 pr-3 py-1.5 rounded-lg bg-slate-100 dark:bg-[#0a1024] border border-slate-300 dark:border-white/15 text-xs text-slate-900 dark:text-white placeholder:text-slate-500 w-56 focus:outline-none focus:border-blue-500 dark:focus:border-sky-400"
              />
            </div>

            <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12">
              {(['ALL', 'A', 'B', 'C', 'D'] as const).map((lg) => (
                <button
                  key={lg}
                  type="button"
                  onClick={() => setLeagueFilter(lg)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                    leagueFilter === lg
                      ? 'bg-slate-900 dark:bg-sky-500/25 text-white dark:text-sky-200'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {lg === 'ALL' ? 'All 54' : `Lg ${lg}`}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[420px] overflow-y-auto pr-1">
          {filteredLibraryTeams.map((team) => {
            const meta = getNationAnthemMeta(team.id);
            const lookup = recordingsByNation[team.id];
            const tc = getNationalTeamColors(team.id);
            const isSelected = team.id === activeTeam.id;
            const isThisPlaying =
              pulseState.isPlaying && pulseState.activeNationId === team.id;
            const isSearching = lookup?.status === 'searching';
            const hasRecording = Boolean(lookup?.selected);

            return (
              <div
                key={team.id}
                onClick={() => onSelectTeamId(team.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectTeamId(team.id);
                  }
                }}
                style={isSelected ? { borderColor: tc.accent } : undefined}
                className={`rounded-xl border p-3 flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-blue-50/70 dark:bg-[#111d42] border-2'
                    : 'bg-white dark:bg-[#0b1228] border-slate-200 dark:border-white/10 hover:border-slate-400 dark:hover:border-white/25'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <NationalFlag code={team.code} shape="diamond" size="xs" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {team.name}
                    </div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                      {meta?.anthemTitle ?? 'National Anthem'}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate flex items-center gap-1">
                      <span>Lg {team.league}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {isSearching
                          ? 'Searching...'
                          : hasRecording
                          ? lookup!.selected!.mime.replace('application/', '').replace('audio/', '').toUpperCase()
                          : 'Tap Play to Fetch'}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  data-testid={`anthem-play-nation-${team.id}`}
                  aria-label={
                    isThisPlaying
                      ? `Pause ${team.name} anthem`
                      : `Play ${team.name} anthem (60 seconds)`
                  }
                  onClick={(e) => {
                    e.stopPropagation();
                    void handleTapPlayNation(team);
                  }}
                  style={
                    isThisPlaying
                      ? { background: tc.gradient, color: getAccessibleTextOn(tc.primary) }
                      : undefined
                  }
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-transform active:scale-95 cursor-pointer ${
                    isThisPlaying
                      ? 'shadow-md'
                      : 'bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 text-slate-900 dark:text-white'
                  }`}
                >
                  {isSearching ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : isThisPlaying ? (
                    <Pause className="w-4 h-4 fill-current" />
                  ) : (
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  )}
                </button>
              </div>
            );
          })}
        </div>

        {filteredLibraryTeams.length === 0 && (
          <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
            No UEFA nation or anthem matched &ldquo;{librarySearch}&rdquo;.
          </div>
        )}
      </div>

      {/* Footer note */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-white/10 text-[11px] text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-1.5">
          <Volume2 className="w-3.5 h-3.5 shrink-0" />
          <span>
            Playback automatically fades and stops at 60.0s. Wikimedia Commons recordings fall back to Web Audio ceremonial synthesis if offline or codec-restricted.
          </span>
        </div>
        <div className="flex items-center gap-1 font-mono tabular-nums shrink-0">
          <Flame className="w-3.5 h-3.5 text-amber-500" />
          <span>Sync: {effectiveIntensity}% ({effectiveTier})</span>
        </div>
      </div>
    </section>
  );
};
