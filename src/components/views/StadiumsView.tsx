import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Box,
  Camera,
  ChevronLeft,
  ChevronRight,
  CloudRain,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Search,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  FixtureMatch,
  GroupId,
  GroupStandingRow,
  InternationalStadium,
  NationalTeam,
} from '../../types/competition';
import { TEAM_BY_ID } from '../../data/nationalTeams';
import { getNationalCaptain } from '../../data/nationalCaptains';
import { getNationalTeamColors } from '../../data/nationalTeamColors';
import { TEAM_STARTING_XI_PHOTOS } from '../../data/teamPhotos';
import { NationalFlag } from '../shared/NationalFlag';
import { TacticalPitchBoard } from '../shared/TacticalCharts';
import {
  EuropeanNationalVenueMap,
  InternationalEarthGlobe,
} from '../shared/EuropeanMapAndGlobe';
import { InternationalStadiumGallery } from '../stadiums/InternationalStadiumGallery';
import { HistoricalTimeline } from '../stadiums/HistoricalTimeline';
import { StadiumWeatherIntelligence } from '../stadiums/StadiumWeatherIntelligence';
import { Stadium3DOrbitStage } from '../stadiums/Stadium3DOrbitStage';

interface StadiumsViewProps {
  stadiums: InternationalStadium[];
  teams: NationalTeam[];
  standings?: Record<GroupId, GroupStandingRow[]>;
  fixtures?: FixtureMatch[];
  onSelectNation: (teamId: string) => void;
}

type StadiumTab =
  | 'Stadium View'
  | 'Pitch View'
  | 'Top View of Stadium'
  | 'Starting XI Pose';

const STADIUM_TABS: StadiumTab[] = [
  'Stadium View',
  'Pitch View',
  'Top View of Stadium',
  'Starting XI Pose',
];

export const StadiumsView: React.FC<StadiumsViewProps> = ({
  stadiums,
  standings,
  fixtures = [],
  onSelectNation,
}) => {
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(stadiums[0]?.id ?? 'stade-de-france');
  const [activeTab, setActiveTab] = useState<StadiumTab>('Stadium View');
  const [zoom, setZoom] = useState(1);
  const [autoSlide, setAutoSlide] = useState(false);
  const [cleanView, setCleanView] = useState(false);
  const [stageImgError, setStageImgError] = useState(false);
  const [crowdAudioActive, setCrowdAudioActive] = useState(false);
  const [hoveredStadiumId, setHoveredStadiumId] = useState<string | null>(null);
  const [is3DTourOpen, setIs3DTourOpen] = useState(false);

  const stageContainerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioRef = useRef<{
    ctx: AudioContext;
    gain: GainNode;
    rafId: number;
    oscA: OscillatorNode;
    oscB: OscillatorNode;
  } | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return stadiums;
    return stadiums.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.city.toLowerCase().includes(q) ||
        s.country.toLowerCase().includes(q)
    );
  }, [stadiums, search]);

  const activeStadium =
    stadiums.find((s) => s.id === selectedId) ?? stadiums[0];
  const hostTeam = activeStadium ? TEAM_BY_ID.get(activeStadium.teamId) : undefined;
  const hostColors = activeStadium ? getNationalTeamColors(activeStadium.teamId) : undefined;
  const hostXiPhoto = hostTeam ? TEAM_STARTING_XI_PHOTOS[hostTeam.id] : undefined;

  useEffect(() => {
    if (!autoSlide) return;
    const id = window.setInterval(() => {
      setActiveTab((prev) => {
        const idx = STADIUM_TABS.indexOf(prev);
        return STADIUM_TABS[(idx + 1) % STADIUM_TABS.length];
      });
    }, 3500);
    return () => window.clearInterval(id);
  }, [autoSlide]);

  useEffect(() => {
    setStageImgError(false);
  }, [activeStadium?.id, activeTab]);

  // Ambient Crowd-Chant Audio Visualizer inside Pitch View
  useEffect(() => {
    if (activeTab !== 'Pitch View') {
      if (audioRef.current) {
        cancelAnimationFrame(audioRef.current.rafId);
        audioRef.current.ctx.close().catch(() => {});
        audioRef.current = null;
      }
      setCrowdAudioActive(false);
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx2d = canvas.getContext('2d');
    if (!ctx2d) return;

    let rafId = 0;
    let phase = 0;

    const drawAmbientBars = (analyser?: AnalyserNode) => {
      const w = canvas.width;
      const h = canvas.height;
      ctx2d.clearRect(0, 0, w, h);

      const barCount = 32;
      const barWidth = (w - (barCount - 1) * 3) / barCount;
      const dataArr = analyser ? new Uint8Array(analyser.frequencyBinCount) : null;
      if (analyser && dataArr) {
        analyser.getByteFrequencyData(dataArr);
      }

      phase += crowdAudioActive ? 0.14 : 0.06;

      for (let i = 0; i < barCount; i++) {
        let amp =
          0.22 +
          0.18 * Math.sin(phase + i * 0.45) +
          0.12 * Math.cos(phase * 1.7 + i * 0.28);

        if (crowdAudioActive && dataArr) {
          const sample = dataArr[i % dataArr.length] / 255;
          amp = Math.max(amp, 0.25 + sample * 0.72);
        }

        const barH = Math.max(4, Math.min(h - 4, amp * (h - 6)));
        const x = i * (barWidth + 3);
        const y = h - barH;
        ctx2d.fillStyle = crowdAudioActive
          ? i % 3 === 0
            ? '#38BDF8'
            : '#2FC85D'
          : 'rgba(148, 163, 184, 0.45)';
        ctx2d.fillRect(x, y, barWidth, barH);
      }

      rafId = requestAnimationFrame(() => drawAmbientBars(analyser));
    };

    if (crowdAudioActive) {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtor) {
        const audioCtx = new AudioCtor();
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 64;

        const gain = audioCtx.createGain();
        gain.gain.value = 0.04;

        // Low stadium crowd hum + chant chord pulse
        const oscA = audioCtx.createOscillator();
        oscA.type = 'sawtooth';
        oscA.frequency.value = 110;

        const oscB = audioCtx.createOscillator();
        oscB.type = 'triangle';
        oscB.frequency.value = 164.81;

        const filter = audioCtx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 340;

        oscA.connect(filter);
        oscB.connect(filter);
        filter.connect(gain);
        gain.connect(analyser);
        analyser.connect(audioCtx.destination);

        oscA.start();
        oscB.start();

        drawAmbientBars(analyser);
        audioRef.current = { ctx: audioCtx, gain, rafId, oscA, oscB };

        return () => {
          cancelAnimationFrame(rafId);
          oscA.stop();
          oscB.stop();
          audioCtx.close().catch(() => {});
          audioRef.current = null;
        };
      }
    }

    drawAmbientBars();
    return () => cancelAnimationFrame(rafId);
  }, [activeTab, crowdAudioActive]);

  const stepStadium = (delta: number) => {
    const idx = stadiums.findIndex((s) => s.id === activeStadium.id);
    const nextIdx = (idx + delta + stadiums.length) % stadiums.length;
    setSelectedId(stadiums[nextIdx].id);
  };

  const launch3DVirtualTour = () => {
    setIs3DTourOpen(true);
    window.requestAnimationFrame(() => {
      stageContainerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  };

  return (
    <div className="space-y-6">
      {/* Header & Guided Tour Controls */}
      <div className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
            International Stadium Intelligence Hub ({stadiums.length} Venues)
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            4-perspective stadium inspector, crowd-chant pitch visualizer, chronological timeline, live Open-Meteo weather &amp; European venue map
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search venue or city..."
              aria-label="Search international stadiums"
              className="pl-9 pr-3 py-2 rounded-lg bg-white dark:bg-[#0a1024] border border-slate-200 dark:border-white/15 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 w-44 focus:outline-none focus:border-sky-500 dark:focus:border-sky-400"
            />
          </div>

          <button
            type="button"
            onClick={() => stepStadium(-1)}
            aria-label="Previous stadium"
            className="p-2 rounded-lg bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/10 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => stepStadium(1)}
            aria-label="Next stadium"
            className="p-2 rounded-lg bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/10 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setAutoSlide((s) => !s)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium cursor-pointer ${
              autoSlide
                ? 'unl-active-tab text-white'
                : 'bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/10'
            }`}
          >
            {autoSlide ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{autoSlide ? 'Pause Tour' : 'Auto Tour'}</span>
          </button>
          <button
            type="button"
            onClick={() => (is3DTourOpen ? setIs3DTourOpen(false) : launch3DVirtualTour())}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
              is3DTourOpen
                ? 'bg-sky-600 text-white border-sky-400 shadow-lg shadow-sky-500/20'
                : 'bg-[#0b1536] hover:bg-[#142354] text-sky-200 border-sky-400/40'
            }`}
          >
            <Box className="w-3.5 h-3.5" />
            <span>{is3DTourOpen ? 'Exit 3D Tour' : 'Experience 3D Virtual Tour'}</span>
          </button>
        </div>
      </div>

      {/* Main Split: Venue Selector + 4-Tab Interactive Stadium Stage */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {!cleanView && (
          <div className="xl:col-span-4 unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-3 max-h-[600px] overflow-y-auto space-y-1.5">
            {filtered.map((s) => {
              const selected = s.id === activeStadium.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelectedId(s.id)}
                  className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-left cursor-pointer ${
                    selected
                      ? 'unl-active-tab text-white'
                      : 'bg-slate-50 dark:bg-[#0c142e]/80 hover:bg-slate-100 dark:hover:bg-white/[0.06] text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-white/6'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <NationalFlag code={s.teamCode} shape="diamond" size="sm" />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">{s.name}</div>
                      <div className="text-[11px] opacity-80 truncate">
                        {s.city}, {s.country}
                      </div>
                    </div>
                  </div>
                  <span className="font-mono tabular-nums text-xs shrink-0">
                    {s.capacity.toLocaleString()}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <div className={cleanView ? 'xl:col-span-12 space-y-4' : 'xl:col-span-8 space-y-4'}>
          <div
            className="unl-glass rounded-2xl border overflow-hidden transition-colors"
            style={{ borderColor: hostColors?.border ?? 'rgba(56, 189, 248, 0.25)' }}
          >
            {hostColors && (
              <div className="h-1.5 w-full" style={{ background: hostColors.gradient }} />
            )}
            {/* 4 Exact Tabs + 3D Virtual Tour + Zoom / Clean View */}
            <div className="p-4 border-b border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Stadium perspective tabs">
                {STADIUM_TABS.map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={!is3DTourOpen && activeTab === tab}
                    onClick={() => {
                      setIs3DTourOpen(false);
                      setActiveTab(tab);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      !is3DTourOpen && activeTab === tab
                        ? 'unl-active-tab text-white'
                        : 'bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => (is3DTourOpen ? setIs3DTourOpen(false) : launch3DVirtualTour())}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                    is3DTourOpen
                      ? 'bg-sky-600 text-white border-sky-400'
                      : 'bg-sky-500/10 dark:bg-sky-500/15 border-sky-500/40 text-sky-700 dark:text-sky-200 hover:bg-sky-500/20'
                  }`}
                >
                  <Box className="w-3.5 h-3.5" />
                  <span>{is3DTourOpen ? '3D Orbit Active' : '3D Virtual Tour'}</span>
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Zoom in stadium preview"
                  onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
                  className="p-1.5 rounded-lg bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Zoom out stadium preview"
                  onClick={() => setZoom((z) => Math.max(1, Number((z - 0.15).toFixed(2))))}
                  className="p-1.5 rounded-lg bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label={cleanView ? 'Exit clean view' : 'Expand clean view'}
                  onClick={() => setCleanView((v) => !v)}
                  className="p-1.5 rounded-lg bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  {cleanView ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Active Perspective Stage */}
            <div
              ref={stageContainerRef}
              className={`relative overflow-hidden bg-[#080f24] transition-all duration-300 ${
                is3DTourOpen ? 'h-[440px] sm:h-[520px]' : 'h-80 sm:h-96'
              }`}
            >
              <AnimatePresence mode="wait">
              <motion.div
                key={`${activeStadium.id}-${activeTab}-${is3DTourOpen}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="w-full h-full"
              >
              {is3DTourOpen ? (
                <Stadium3DOrbitStage
                  stadium={activeStadium}
                  isTourMode={is3DTourOpen}
                  onExitTour={() => setIs3DTourOpen(false)}
                />
              ) : (
                <>
                  {(activeTab === 'Stadium View' || activeTab === 'Top View of Stadium') && (() => {
                const photoUrl =
                  activeTab === 'Top View of Stadium'
                    ? activeStadium.aerialUrl ?? activeStadium.imageUrl
                    : activeStadium.imageUrl;

                if (stageImgError || !photoUrl) {
                  return (
                    <div
                      className="w-full h-full flex flex-col items-center justify-center p-6 text-center"
                      style={{
                        background:
                          hostColors?.gradient ??
                          'linear-gradient(135deg, #0b132b 0%, #162447 100%)',
                      }}
                    >
                      <NationalFlag code={activeStadium.teamCode} shape="diamond" size="lg" />
                      <div className="mt-3 text-lg font-bold text-white">{activeStadium.name}</div>
                      <div className="text-xs text-slate-200 mt-1">
                        {activeStadium.city}, {activeStadium.country} · Capacity {activeStadium.capacity.toLocaleString()}
                      </div>
                      <div className="mt-2 text-[11px] font-mono text-slate-300/90">
                        {activeTab} · Architectural Arena Stage
                      </div>
                    </div>
                  );
                }

                return (
                  <img
                    key={`${activeStadium.id}-${activeTab}`}
                    src={photoUrl}
                    alt={
                      activeTab === 'Top View of Stadium'
                        ? `${activeStadium.name} aerial top view`
                        : `${activeStadium.name} stadium view`
                    }
                    referrerPolicy="no-referrer"
                    onError={() => setStageImgError(true)}
                    style={{ transform: `scale(${zoom})` }}
                    className="w-full h-full object-cover transition-transform duration-300"
                  />
                );
              })()}

              {activeTab === 'Pitch View' && (
                <div
                  style={{ transform: `scale(${zoom})` }}
                  className="w-full h-full bg-gradient-to-b from-[#0b132b] via-[#0e3a28] to-[#0a2e1f] flex flex-col items-center justify-between p-5 transition-transform duration-300"
                >
                  <svg viewBox="0 0 600 280" className="w-full max-w-xl h-auto" role="img" aria-label="Pitch dimensions and turf telemetry">
                    <rect x="20" y="15" width="560" height="250" fill="#14532d" stroke="#FFFFFF" strokeWidth="2.5" />
                    <line x1="300" y1="15" x2="300" y2="265" stroke="#FFFFFF" strokeWidth="2" />
                    <circle cx="300" cy="140" r="42" fill="none" stroke="#FFFFFF" strokeWidth="2" />
                    <circle cx="300" cy="140" r="3" fill="#FFFFFF" />
                    <rect x="20" y="65" width="84" height="150" fill="none" stroke="#FFFFFF" strokeWidth="2" />
                    <rect x="496" y="65" width="84" height="150" fill="none" stroke="#FFFFFF" strokeWidth="2" />
                    <rect x="20" y="105" width="30" height="70" fill="none" stroke="#FFFFFF" strokeWidth="2" />
                    <rect x="550" y="105" width="30" height="70" fill="none" stroke="#FFFFFF" strokeWidth="2" />
                  </svg>

                  {/* Ambient Crowd Chant Audio Visualizer */}
                  <div className="w-full max-w-xl rounded-xl bg-[#080f24]/85 border border-sky-400/30 px-4 py-2.5 flex items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => setCrowdAudioActive((v) => !v)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer shrink-0 ${
                        crowdAudioActive
                          ? 'bg-[#22B14C] text-white'
                          : 'bg-white/10 hover:bg-white/20 text-slate-200'
                      }`}
                    >
                      {crowdAudioActive ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                      <span>{crowdAudioActive ? 'Mute Chants' : 'Crowd Audio'}</span>
                    </button>

                    <canvas
                      ref={canvasRef}
                      width={260}
                      height={36}
                      aria-label="Ambient matchday crowd chant frequency visualizer"
                      className="h-9 flex-1 max-w-[260px]"
                    />

                    <div className="hidden sm:block text-[10px] font-mono text-emerald-200 shrink-0">
                      {activeStadium.pitchDimensions} · {activeStadium.surface}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'Starting XI Pose' && hostTeam && (
                <div className="w-full h-full p-5 grid grid-cols-1 md:grid-cols-12 gap-5 items-center bg-[#0a122a]">
                  <div className="md:col-span-6 h-full flex flex-col justify-center">
                    {hostXiPhoto ? (
                      <div className="relative rounded-xl overflow-hidden border border-white/20 h-60 sm:h-72 shadow-xl">
                        <img
                          src={hostXiPhoto}
                          alt={`${hostTeam.name} Starting XI Pose`}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#080f24] via-transparent to-transparent" />
                        <span className="absolute bottom-2 left-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/70 text-[11px] font-semibold text-white">
                          <Camera className="w-3 h-3 text-sky-300" />
                          <span>{hostTeam.name} Starting XI Lineup Pose</span>
                        </span>
                      </div>
                    ) : (
                      <div className="w-60 mx-auto">
                        <TacticalPitchBoard team={hostTeam} />
                      </div>
                    )}
                  </div>
                  <div className="md:col-span-6 space-y-3 text-xs">
                    <div className="flex items-center gap-3">
                      <NationalFlag code={hostTeam.code} shape="diamond" size="md" />
                      <div>
                        <div className="text-lg font-bold text-white">
                          {hostTeam.name} Starting XI ({hostTeam.formation})
                        </div>
                        <div className="text-slate-300">
                          Head Coach: {hostTeam.manager} · Captain:{' '}
                          {getNationalCaptain(hostTeam.id)?.captain ?? hostTeam.captain}
                        </div>
                      </div>
                    </div>
                    <p className="text-slate-300 leading-relaxed">{hostTeam.playingStyle}</p>
                    <div className="grid grid-cols-3 gap-2 font-mono tabular-nums bg-[#0d1736] border border-white/10 rounded-xl p-2.5">
                      <div>
                        <div className="text-[10px] text-slate-400">Elo Rating</div>
                        <div className="font-bold text-white">{hostTeam.eloRating}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400">League / Grp</div>
                        <div className="font-bold text-sky-300">{hostTeam.group}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400">Coach Win %</div>
                        <div className="font-bold text-[#2FC85D]">{hostTeam.managerWinPct}%</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectNation(hostTeam.id)}
                      className="unl-active-tab px-4 py-2 rounded-lg text-white font-semibold cursor-pointer"
                    >
                      Open {hostTeam.name} Dossier →
                    </button>
                  </div>
                </div>
              )}

              {activeTab !== 'Starting XI Pose' && (
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#080f24] via-[#080f24]/75 to-transparent p-5 flex flex-col sm:flex-row sm:items-end justify-between gap-3 pointer-events-none">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <NationalFlag code={activeStadium.teamCode} shape="diamond" size="sm" />
                      <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                        {activeStadium.name}
                      </h2>
                    </div>
                    <div className="text-xs text-slate-300 mt-1">
                      {activeStadium.city}, {activeStadium.country} · Opened {activeStadium.opened} · {activeStadium.roof}
                    </div>
                  </div>
                  <div className="font-mono tabular-nums text-xs text-sky-200 bg-[#0a1024]/90 border border-white/15 px-3 py-1.5 rounded-lg">
                    Capacity {activeStadium.capacity.toLocaleString()}
                  </div>
                </div>
              )}
                </>
              )}
              </motion.div>
              </AnimatePresence>
            </div>

            {/* Stadium Telemetry & Weather Simulation Footer + Lower 3D Tour Action Panel */}
            <div className="p-5 space-y-4 bg-slate-50 dark:bg-[#0c142e]/85 border-t border-slate-200 dark:border-white/10">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <div className="text-slate-500 dark:text-slate-400">UNL Matches / Avg Crowd</div>
                  <div className="font-mono text-slate-900 dark:text-white font-semibold mt-0.5">
                    {activeStadium.unlMatchesHosted} matches · {activeStadium.avgAttendance.toLocaleString()}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 dark:text-slate-400">Home Win % / Goals</div>
                  <div className="font-mono text-emerald-700 dark:text-[#2FC85D] font-semibold mt-0.5">
                    {activeStadium.homeWinRatePct}% · {activeStadium.goalsPerMatch} G/M
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <CloudRain className="w-3.5 h-3.5 text-sky-600 dark:text-sky-300" />
                    <span>Simulated Weather</span>
                  </div>
                  <div className="font-mono text-slate-900 dark:text-white font-semibold mt-0.5">
                    {activeStadium.weatherSim.condition} · {activeStadium.weatherSim.temperatureC}°C
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 dark:text-slate-400">Milestones</div>
                  <div className="text-slate-700 dark:text-slate-200 truncate mt-0.5">
                    {activeStadium.milestones[0]}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-slate-600 dark:text-slate-400">
                  Interactive Three.js WebGL orbit around <strong className="text-slate-900 dark:text-white">{activeStadium.name}</strong> ({activeStadium.roof})
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {hostTeam && (
                    <button
                      type="button"
                      onClick={() => onSelectNation(hostTeam.id)}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0a1024] text-xs font-semibold text-slate-800 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                    >
                      {hostTeam.name} Dossier
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => (is3DTourOpen ? setIs3DTourOpen(false) : launch3DVirtualTour())}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      is3DTourOpen
                        ? 'bg-slate-200 dark:bg-white/10 text-slate-900 dark:text-white border-slate-300 dark:border-white/20'
                        : 'unl-active-tab text-white border-transparent shadow-md'
                    }`}
                  >
                    <Box className="w-3.5 h-3.5" />
                    <span>{is3DTourOpen ? 'Exit 3D Tour' : 'Experience 3D Virtual Tour'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Live + Simulated Stadium Weather Intelligence */}
      <StadiumWeatherIntelligence stadium={activeStadium} fixtures={fixtures} />

      {/* Horizontally Scrollable Stadium Historical Timeline */}
      <HistoricalTimeline stadium={activeStadium} />

      {/* Visual Stadium Gallery */}
      <InternationalStadiumGallery
        stadiums={stadiums}
        selectedStadiumId={activeStadium.id}
        onSelectStadium={setSelectedId}
        onHoverStadium={setHoveredStadiumId}
      />

      {/* European National Venue Map & 3D Orthographic Globe */}
      <EuropeanNationalVenueMap
        stadiums={stadiums}
        selectedStadiumId={activeStadium.id}
        onSelectStadium={setSelectedId}
        standings={standings}
        onSelectNation={onSelectNation}
        hoveredStadiumId={hoveredStadiumId}
      />

      <InternationalEarthGlobe
        stadiums={stadiums}
        selectedStadiumId={activeStadium.id}
        onSelectStadium={setSelectedId}
      />
    </div>
  );
};
