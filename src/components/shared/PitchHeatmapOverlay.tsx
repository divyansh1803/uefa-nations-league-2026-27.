import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { AnimatePresence, motion } from 'motion/react';
import { Activity, Crosshair, Flame, Layers, Play, Shield, Sparkles, X } from 'lucide-react';
import { FixtureMatch, NationalTeam } from '../../types/competition';
import {
  PitchDensityPoint,
  PitchZoneId,
  PitchZoneTelemetry,
  computePitchZoneTelemetry,
  generateD3PitchDensityField,
} from '../../engine/statsEngine';
import { getNationalTeamColors } from '../../data/nationalTeamColors';
import { NationalFlag } from './NationalFlag';

interface PitchZoneHeatmapPanelProps {
  team: NationalTeam;
  opponentTeam?: NationalTeam;
  fixture?: FixtureMatch | null;
  teams?: NationalTeam[];
  onChangeTeamId?: (id: string) => void;
  titleOverride?: string;
}

const ZONE_OPTIONS: Array<{
  id: PitchZoneId;
  label: string;
  shortLabel: string;
  xStart: number;
  xWidth: number;
}> = [
  { id: 'all', label: 'All Zones (100%)', shortLabel: 'All Zones', xStart: 4, xWidth: 92 },
  { id: 'defensive', label: 'Defensive Third', shortLabel: 'Defensive 1/3', xStart: 4, xWidth: 30.6 },
  { id: 'midfield', label: 'Midfield Third', shortLabel: 'Midfield 1/3', xStart: 34.6, xWidth: 30.8 },
  { id: 'attacking', label: 'Attacking Third', shortLabel: 'Attacking 1/3', xStart: 65.4, xWidth: 30.6 },
];

export const PitchZoneHeatmapPanel: React.FC<PitchZoneHeatmapPanelProps> = ({
  team,
  opponentTeam,
  fixture,
  teams,
  onChangeTeamId,
  titleOverride,
}) => {
  const uid = useId().replace(/:/g, '');
  const [selectedZone, setSelectedZone] = useState<PitchZoneId>('all');
  const [sideFocus, setSideFocus] = useState<'primary' | 'opponent'>('primary');
  const [hoveredThird, setHoveredThird] = useState<Exclude<PitchZoneId, 'all'> | null>(null);
  const [showShotmap, setShowShotmap] = useState<boolean>(true);
  const [shotReplayTick, setShotReplayTick] = useState<number>(0);
  const [hoveredShotIdx, setHoveredShotIdx] = useState<number | null>(null);
  const [isD3Ready, setIsD3Ready] = useState<boolean>(false);
  const svgContainerRef = useRef<SVGSVGElement | null>(null);
  const contourGroupRef = useRef<SVGGElement | null>(null);
  const scatterGroupRef = useRef<SVGGElement | null>(null);

  const activeTeam =
    sideFocus === 'opponent' && opponentTeam ? opponentTeam : team;

  const telemetry: PitchZoneTelemetry = useMemo(
    () => computePitchZoneTelemetry(activeTeam, fixture),
    [activeTeam, fixture]
  );

  const densityPoints: PitchDensityPoint[] = useMemo(
    () => generateD3PitchDensityField(activeTeam, telemetry, fixture),
    [activeTeam, telemetry, fixture]
  );

  const animatedShots = useMemo(() => {
    const seedStr = `${activeTeam.id}-${fixture?.id ?? 'season'}`;
    let h = 2166136261;
    for (let i = 0; i < seedStr.length; i++) {
      h ^= seedStr.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const nextRand = () => {
      h += 0x6d2b79f5;
      let t = Math.imul(h ^ (h >>> 15), 1 | h);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };

    const shotCount = Math.min(16, Math.max(9, Math.round(9 + (activeTeam.tactical.attack - 68) * 0.25)));
    const goalTargetCount =
      fixture && fixture.status === 'finished'
        ? Math.max(
            1,
            Math.min(
              4,
              activeTeam.id === fixture.homeTeamId
                ? fixture.homeScore ?? 1
                : fixture.awayScore ?? 1
            )
          )
        : 2;

    return Array.from({ length: shotCount }, (_, idx) => {
      const inBox = idx < Math.round(shotCount * 0.65);
      const x = inBox ? 76 + nextRand() * 17.5 : 64 + nextRand() * 13;
      const y = inBox ? 16 + nextRand() * 30 : 10 + nextRand() * 42;
      const targetY = 27.5 + nextRand() * 7;
      const isGoal = idx < goalTargetCount;
      const onTarget = isGoal || nextRand() > 0.42;
      const xg = Number(
        (isGoal ? 0.22 + nextRand() * 0.24 : inBox ? 0.09 + nextRand() * 0.16 : 0.03 + nextRand() * 0.06).toFixed(2)
      );
      const minute = Math.min(93, Math.max(4, Math.round(6 + idx * (84 / shotCount) + nextRand() * 5)));
      return {
        idx,
        x: Number(x.toFixed(1)),
        y: Number(y.toFixed(1)),
        targetY: Number(targetY.toFixed(1)),
        isGoal,
        onTarget,
        xg,
        minute,
      };
    }).sort((a, b) => a.minute - b.minute);
  }, [activeTeam.id, activeTeam.tactical.attack, fixture]);

  const nc = getNationalTeamColors(activeTeam.id);
  const accentHex = nc.primary === '#FFFFFF' ? nc.accent : nc.primary;

  const activeZoneDetail =
    selectedZone === 'all' ? null : telemetry.zones[selectedZone];

  const zoneCards = [
    telemetry.zones.defensive,
    telemetry.zones.midfield,
    telemetry.zones.attacking,
  ];

  const reconciledThirdSum =
    telemetry.defensivePct + telemetry.midfieldPct + telemetry.attackingPct;
  const reconciledTouchesSum =
    telemetry.zones.defensive.touchesEstimate +
    telemetry.zones.midfield.touchesEstimate +
    telemetry.zones.attacking.touchesEstimate;

  // Loading guard ensuring SVG container refs exist and are rendered before D3 lifecycle operations
  useEffect(() => {
    setIsD3Ready(false);
    const rafId = window.requestAnimationFrame(() => {
      if (svgContainerRef.current && contourGroupRef.current && scatterGroupRef.current) {
        setIsD3Ready(true);
      }
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [activeTeam.id, selectedZone]);

  // Render D3 Kernel Density Contours + Tactical Touch Cluster Layer (CSS-animated, zero d3-transition reliance)
  useEffect(() => {
    const svgEl = svgContainerRef.current;
    const contourEl = contourGroupRef.current;
    const scatterEl = scatterGroupRef.current;
    if (!isD3Ready || !svgEl || !contourEl || !scatterEl) return;

    const filteredPoints =
      selectedZone === 'all'
        ? densityPoints
        : densityPoints.filter((p) => p.zone === selectedZone);

    const contourGen = d3
      .contourDensity<PitchDensityPoint>()
      .x((d) => d.x)
      .y((d) => d.y)
      .weight((d) => d.weight)
      .size([100, 62])
      .bandwidth(selectedZone === 'all' ? 5.6 : 4.8)
      .thresholds(14);

    const contours = contourGen(filteredPoints);
    const maxVal = d3.max(contours, (c) => c.value) ?? 1;

    const colorInterpolator = d3.interpolateRgbBasis([
      '#0ea5e9',
      accentHex === '#000000' ? '#38bdf8' : accentHex,
      '#f59e0b',
      '#ef4444',
    ]);
    const colorScale = d3
      .scaleSequential(colorInterpolator)
      .domain([0, Math.max(0.0001, maxVal)]);

    const opacityScale = d3
      .scaleLinear()
      .domain([0, Math.max(0.0001, maxVal)])
      .range([0.14, 0.84]);

    const pathGen = d3.geoPath();

    const gContours = d3.select(contourEl);
    const contourSelection = gContours
      .selectAll<SVGPathElement, d3.ContourMultiPolygon>('path.d3-heat-contour')
      .data(contours)
      .join(
        (enter) =>
          enter
            .append('path')
            .attr('class', 'd3-heat-contour')
            .attr('d', (d) => pathGen(d) ?? '')
            .attr('fill', (d) => colorScale(d.value))
            .attr('fill-opacity', 0)
            .attr('stroke', 'rgba(255,255,255,0.12)')
            .attr('stroke-width', 0.14)
            .style('transition', 'fill 300ms ease, fill-opacity 340ms ease'),
        (update) =>
          update
            .attr('d', (d) => pathGen(d) ?? '')
            .attr('fill', (d) => colorScale(d.value))
            .style('transition', 'fill 300ms ease, fill-opacity 300ms ease'),
        (exit) => exit.remove()
      );

    // Subtle D3 tactical pass-cluster nodes for spatial texture
    const gScatter = d3.select(scatterEl);
    const sampleNodes = filteredPoints.filter((_, idx) => idx % 3 === 0);
    const scatterSelection = gScatter
      .selectAll<SVGCircleElement, PitchDensityPoint>('circle.d3-touch-node')
      .data(sampleNodes)
      .join(
        (enter) =>
          enter
            .append('circle')
            .attr('class', 'd3-touch-node')
            .attr('cx', (d) => d.x)
            .attr('cy', (d) => d.y)
            .attr('r', 0)
            .attr('fill', '#ffffff')
            .attr('fill-opacity', 0.34)
            .style('transition', 'r 320ms cubic-bezier(0.16, 1, 0.3, 1), cx 260ms ease, cy 260ms ease'),
        (update) =>
          update
            .attr('cx', (d) => d.x)
            .attr('cy', (d) => d.y)
            .style('transition', 'r 260ms ease, cx 260ms ease, cy 260ms ease'),
        (exit) => exit.remove()
      );

    const rafId = window.requestAnimationFrame(() => {
      contourSelection.attr('fill-opacity', (d) => opacityScale(d.value));
      scatterSelection.attr('r', 0.45);
    });

    return () => window.cancelAnimationFrame(rafId);
  }, [isD3Ready, densityPoints, selectedZone, accentHex]);

  const hoveredDetail = hoveredThird ? telemetry.zones[hoveredThird] : null;

  return (
    <div
      data-testid="pitch-heatmap-overlay-panel"
      className="space-y-4"
    >
      {/* Top Bar: Nation Selector + Side Focus */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <NationalFlag code={activeTeam.code} shape="diamond" size="md" />
          <div>
            <div className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
              <span>{titleOverride ?? `${activeTeam.name} Match Heatmap (D3)`}</span>
              <span
                data-testid="reconciled-accuracy-badge"
                className="font-mono text-[11px] px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-[#2FC85D] font-bold tabular-nums border border-emerald-500/30"
              >
                {reconciledThirdSum}% Accuracy Reconciled
              </span>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Possession {telemetry.totalPossessionPct}% · {reconciledTouchesSum} Est. Touches · Tactical Rating (ATT {activeTeam.tactical.attack} / MID {activeTeam.tactical.midfield} / DEF {activeTeam.tactical.defense})
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {opponentTeam && (
            <div className="inline-flex rounded-lg p-0.5 bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-xs">
              <button
                type="button"
                data-testid="heatmap-side-primary"
                onClick={() => setSideFocus('primary')}
                className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                  sideFocus === 'primary'
                    ? 'unl-active-tab text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {team.code}
              </button>
              <button
                type="button"
                data-testid="heatmap-side-opponent"
                onClick={() => setSideFocus('opponent')}
                className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                  sideFocus === 'opponent'
                    ? 'unl-active-tab text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {opponentTeam.code}
              </button>
            </div>
          )}

          <button
            type="button"
            data-testid="toggle-shotmap-animation-btn"
            onClick={() => setShowShotmap((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
              showShotmap
                ? 'bg-amber-500/15 border-amber-400/50 text-amber-700 dark:text-[#F5B800]'
                : 'bg-white dark:bg-[#0a1024] border-slate-200 dark:border-white/15 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span>{showShotmap ? 'Shotmap On' : 'Show Shotmap'}</span>
          </button>

          {showShotmap && (
            <button
              type="button"
              data-testid="replay-shotmap-animation-btn"
              onClick={() => setShotReplayTick((t) => t + 1)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#2B8CE5] hover:bg-[#3B9DF5] text-white text-xs font-semibold cursor-pointer transition-colors"
            >
              <Play className="w-3 h-3" />
              <span>Replay Shots</span>
            </button>
          )}

          {teams && onChangeTeamId && (
            <select
              aria-label="Select nation for pitch heatmap"
              value={team.id}
              onChange={(e) => onChangeTeamId(e.target.value)}
              className="bg-white dark:bg-[#0a1024] border border-slate-200 dark:border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
            >
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.group})
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Pitch Zone Selection Toggle */}
      <div
        role="group"
        aria-label="Pitch Zone selection toggle"
        data-testid="pitch-zone-toggle-group"
        className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-1.5 rounded-xl bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12"
      >
        {ZONE_OPTIONS.map((opt) => {
          const isSelected = selectedZone === opt.id;
          const pct =
            opt.id === 'all'
              ? telemetry.totalSumPct
              : opt.id === 'defensive'
              ? telemetry.defensivePct
              : opt.id === 'midfield'
              ? telemetry.midfieldPct
              : telemetry.attackingPct;

          return (
            <button
              key={opt.id}
              type="button"
              data-testid={`pitch-zone-btn-${opt.id}`}
              aria-pressed={isSelected}
              onClick={() => setSelectedZone(opt.id)}
              className={`px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer transition-all ${
                isSelected
                  ? 'unl-active-tab text-white shadow-sm'
                  : 'bg-white/70 dark:bg-[#0f1733] text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <span className="truncate">{opt.shortLabel}</span>
              <span className="font-mono font-bold tabular-nums">{pct}%</span>
            </button>
          );
        })}
      </div>

      {/* Interactive D3 Horizontal Pitch Contour Heatmap */}
      <div
        data-testid="d3-pitch-heatmap-canvas"
        className="relative w-full aspect-[16/9] min-h-[240px] max-h-[370px] rounded-2xl overflow-hidden border-2 border-emerald-950/80 dark:border-emerald-400/25 shadow-inner"
        style={{
          background:
            'repeating-linear-gradient(90deg, #0b3a24 0%, #0b3a24 8.33%, #0e462c 8.33%, #0e462c 16.66%)',
        }}
      >
        <svg ref={svgContainerRef} viewBox="0 0 100 62" preserveAspectRatio="none" className="w-full h-full">
          <defs>
            <filter id={`heat-blur-${uid}`} x="-15%" y="-15%" width="130%" height="130%">
              <feGaussianBlur stdDeviation="1.4" />
            </filter>
            <clipPath id={`pitch-clip-${uid}`}>
              <rect x="4" y="4" width="92" height="54" rx="0.5" />
            </clipPath>
          </defs>

          {/* D3 Contour Density Heatmap Layer clipped cleanly to pitch dimensions */}
          <g clipPath={`url(#pitch-clip-${uid})`}>
            <g ref={contourGroupRef} filter={`url(#heat-blur-${uid})`} />
            <g ref={scatterGroupRef} />
          </g>

          {/* Pitch Markings */}
          <rect x="4" y="4" width="92" height="54" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="0.45" />
          <line x1="50" y1="4" x2="50" y2="58" stroke="rgba(255,255,255,0.55)" strokeWidth="0.45" />
          <circle cx="50" cy="31" r="7.5" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="0.45" />
          <circle cx="50" cy="31" r="0.7" fill="rgba(255,255,255,0.75)" />
          <rect x="4" y="16" width="13" height="30" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="0.45" />
          <rect x="4" y="23" width="5" height="16" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="0.4" />
          <rect x="83" y="16" width="13" height="30" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="0.45" />
          <rect x="91" y="23" width="5" height="16" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="0.4" />

          {/* Third divider lines */}
          <line x1="34.6" y1="4" x2="34.6" y2="58" stroke="rgba(255,255,255,0.4)" strokeDasharray="1.4 1.2" strokeWidth="0.4" />
          <line x1="65.4" y1="4" x2="65.4" y2="58" stroke="rgba(255,255,255,0.4)" strokeDasharray="1.4 1.2" strokeWidth="0.4" />

          {/* Dimmed inactive thirds when a specific zone is toggled */}
          {selectedZone !== 'all' &&
            ZONE_OPTIONS.filter((o) => o.id !== 'all' && o.id !== selectedZone).map((z) => (
              <rect
                key={z.id}
                x={z.xStart}
                y={4}
                width={z.xWidth}
                height={54}
                fill="rgba(5, 8, 20, 0.62)"
              />
            ))}

          {/* Active zone highlight border */}
          {selectedZone !== 'all' && (() => {
            const activeOpt = ZONE_OPTIONS.find((o) => o.id === selectedZone);
            if (!activeOpt) return null;
            return (
              <rect
                x={activeOpt.xStart}
                y={4}
                width={activeOpt.xWidth}
                height={54}
                fill="rgba(56, 189, 248, 0.08)"
                stroke="#38BDF8"
                strokeWidth="0.7"
              />
            );
          })()}

          {/* Interactive Clickable / Hoverable Zone Hit Targets */}
          {ZONE_OPTIONS.filter((o) => o.id !== 'all').map((z) => {
            const zid = z.id as Exclude<PitchZoneId, 'all'>;
            return (
              <rect
                key={`hit-${z.id}`}
                x={z.xStart}
                y={4}
                width={z.xWidth}
                height={54}
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setHoveredThird(zid)}
                onMouseLeave={() => setHoveredThird(null)}
                onClick={() => setSelectedZone((prev) => (prev === zid ? 'all' : zid))}
              />
            );
          })}

          {/* Animated Shotmap Trajectory & xG Marker Layer */}
          {showShotmap && (
            <g key={`shotmap-${activeTeam.id}-${shotReplayTick}`}>
              {animatedShots.map((s, orderIdx) => {
                const ctrlX = (s.x + 96) / 2;
                const ctrlY = s.y + (s.targetY - s.y) * 0.35 - 1.2;
                const pathD = `M ${s.x} ${s.y} Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} 96 ${s.targetY}`;
                const stroke = s.isGoal ? '#F5B800' : s.onTarget ? '#38BDF8' : '#CBD5E1';
                const radius = s.isGoal ? 1.55 : Math.max(0.85, Math.min(1.35, 0.75 + s.xg * 1.6));

                return (
                  <g
                    key={`shot-${orderIdx}`}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredShotIdx(orderIdx)}
                    onMouseLeave={() => setHoveredShotIdx(null)}
                  >
                    <motion.path
                      d={pathD}
                      fill="none"
                      stroke={stroke}
                      strokeWidth={s.isGoal ? 0.65 : 0.38}
                      strokeDasharray={s.isGoal ? undefined : '1.1 0.85'}
                      strokeLinecap="round"
                      initial={{ pathLength: 0, opacity: 0 }}
                      animate={{
                        pathLength: 1,
                        opacity: hoveredShotIdx === orderIdx ? 1 : s.isGoal ? 0.95 : 0.6,
                      }}
                      transition={{ delay: orderIdx * 0.08, duration: 0.42, ease: 'easeOut' }}
                    />

                    {s.isGoal && (
                      <motion.circle
                        cx={s.x}
                        cy={s.y}
                        r={1.6}
                        fill="none"
                        stroke="#F5B800"
                        strokeWidth="0.45"
                        initial={{ r: 1.2, opacity: 0.9 }}
                        animate={{ r: [1.2, 4.4], opacity: [0.9, 0] }}
                        transition={{
                          delay: orderIdx * 0.08 + 0.25,
                          duration: 1.6,
                          repeat: Infinity,
                          ease: 'easeOut',
                        }}
                      />
                    )}

                    <motion.circle
                      cx={s.x}
                      cy={s.y}
                      r={hoveredShotIdx === orderIdx ? radius + 0.45 : radius}
                      fill={stroke}
                      stroke="#080f23"
                      strokeWidth="0.35"
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ delay: orderIdx * 0.08, duration: 0.24 }}
                    />
                  </g>
                );
              })}
            </g>
          )}

          {/* Zone Share Badges inside SVG */}
          <text x="19.3" y="9.5" textAnchor="middle" fill="#F8FAFC" fontSize="3.1" fontFamily="JetBrains Mono, monospace" fontWeight="bold" className="pointer-events-none">
            DEF 1/3 · {telemetry.defensivePct}%
          </text>
          <text x="50" y="9.5" textAnchor="middle" fill="#F8FAFC" fontSize="3.1" fontFamily="JetBrains Mono, monospace" fontWeight="bold" className="pointer-events-none">
            MID 1/3 · {telemetry.midfieldPct}%
          </text>
          <text x="80.7" y="9.5" textAnchor="middle" fill="#F8FAFC" fontSize="3.1" fontFamily="JetBrains Mono, monospace" fontWeight="bold" className="pointer-events-none">
            ATT 1/3 · {telemetry.attackingPct}%
          </text>
        </svg>

        {/* Live D3 Thermal Legend + Hover Telemetry */}
        <div className="absolute top-2.5 left-3 flex flex-wrap items-center gap-2 bg-black/65 backdrop-blur-sm border border-white/15 rounded-lg px-2.5 py-1 text-[10px] font-mono text-white">
          <span className="text-sky-300 font-bold">D3 DENSITY</span>
          <span className="h-2 w-14 rounded-full bg-gradient-to-r from-sky-500 via-amber-400 to-rose-500" />
          {showShotmap && (
            <span className="inline-flex items-center gap-1.5 border-l border-white/20 pl-2">
              <span className="w-2 h-2 rounded-full bg-[#F5B800]" />Goal
              <span className="w-2 h-2 rounded-full bg-[#38BDF8]" />SOT
            </span>
          )}
        </div>

        {hoveredShotIdx !== null && animatedShots[hoveredShotIdx] ? (
          <div className="absolute bottom-2.5 left-3 bg-[#080f23]/92 backdrop-blur-md border border-amber-400/50 rounded-lg px-3 py-1.5 text-[11px] text-white shadow-lg pointer-events-none">
            <span className="font-bold text-[#F5B800]">
              {animatedShots[hoveredShotIdx].minute}&apos; ·{' '}
              {animatedShots[hoveredShotIdx].isGoal
                ? 'GOAL ★'
                : animatedShots[hoveredShotIdx].onTarget
                ? 'Shot on Target'
                : 'Off Target / Blocked'}
            </span>{' '}
            <span className="font-mono text-slate-200">
              · {animatedShots[hoveredShotIdx].xg.toFixed(2)} xG
            </span>
          </div>
        ) : (
          hoveredDetail && (
            <div className="absolute bottom-2.5 left-3 bg-[#080f23]/92 backdrop-blur-md border border-sky-400/40 rounded-lg px-3 py-1.5 text-[11px] text-white shadow-lg pointer-events-none">
              <span className="font-bold text-sky-300">{hoveredDetail.label}:</span>{' '}
              <span className="font-mono">
                {hoveredDetail.possessionSharePct}% Share · {hoveredDetail.touchesEstimate} Touches · xT {hoveredDetail.expectedThreat}
              </span>
            </div>
          )
        )}

        <div className="absolute bottom-2.5 right-3 text-[10px] font-mono uppercase tracking-wider text-emerald-100/90 bg-black/60 px-2.5 py-1 rounded-lg border border-white/10">
          Attack Direction ▶
        </div>
      </div>

      {/* 100% Reconciled Progress Bar Across the Three Thirds */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] font-mono text-slate-600 dark:text-slate-300 tabular-nums">
          <span>Defensive {telemetry.defensivePct}%</span>
          <span>Midfield {telemetry.midfieldPct}%</span>
          <span>Attacking {telemetry.attackingPct}%</span>
          <span className="font-bold text-emerald-700 dark:text-[#2FC85D]">
            Total {reconciledThirdSum}%
          </span>
        </div>
        <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-slate-200 dark:bg-[#0a1024]">
          <div
            style={{ width: `${telemetry.defensivePct}%` }}
            className={`h-full bg-blue-600 transition-opacity ${
              selectedZone !== 'all' && selectedZone !== 'defensive' ? 'opacity-30' : 'opacity-100'
            }`}
          />
          <div
            style={{ width: `${telemetry.midfieldPct}%` }}
            className={`h-full bg-emerald-500 transition-opacity ${
              selectedZone !== 'all' && selectedZone !== 'midfield' ? 'opacity-30' : 'opacity-100'
            }`}
          />
          <div
            style={{ width: `${telemetry.attackingPct}%` }}
            className={`h-full bg-rose-500 transition-opacity ${
              selectedZone !== 'all' && selectedZone !== 'attacking' ? 'opacity-30' : 'opacity-100'
            }`}
          />
        </div>
      </div>

      {/* Detailed Zone-Specific Performance Metrics */}
      {activeZoneDetail ? (
        <div
          data-testid="pitch-zone-detail-metrics"
          className="rounded-xl border border-blue-500/30 dark:border-sky-400/30 bg-slate-50 dark:bg-[#0a1024] p-4 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
              <Crosshair className="w-4 h-4 text-blue-600 dark:text-sky-300" />
              <span>{activeZoneDetail.label} Performance Breakdown</span>
            </div>
            <span className="font-mono text-xs font-bold text-blue-700 dark:text-sky-300 tabular-nums">
              {activeZoneDetail.possessionSharePct}% of Team Ball Possession ({activeZoneDetail.touchesEstimate}/{reconciledTouchesSum} Touches)
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-center font-mono tabular-nums">
            <div className="rounded-lg bg-white dark:bg-[#101833] border border-slate-200 dark:border-white/10 p-2.5">
              <div className="text-[10px] text-slate-500 dark:text-slate-400">Touches Est.</div>
              <div className="text-lg font-bold text-slate-900 dark:text-white">
                {activeZoneDetail.touchesEstimate}
              </div>
            </div>
            <div className="rounded-lg bg-white dark:bg-[#101833] border border-slate-200 dark:border-white/10 p-2.5">
              <div className="text-[10px] text-slate-500 dark:text-slate-400">Pass Accuracy</div>
              <div className="text-lg font-bold text-emerald-600 dark:text-[#2FC85D]">
                {activeZoneDetail.passCompletionPct}%
              </div>
            </div>
            <div className="rounded-lg bg-white dark:bg-[#101833] border border-slate-200 dark:border-white/10 p-2.5">
              <div className="text-[10px] text-slate-500 dark:text-slate-400">Progressive Act.</div>
              <div className="text-lg font-bold text-blue-700 dark:text-sky-300">
                {activeZoneDetail.progressiveActions}
              </div>
            </div>
            <div className="rounded-lg bg-white dark:bg-[#101833] border border-slate-200 dark:border-white/10 p-2.5">
              <div className="text-[10px] text-slate-500 dark:text-slate-400">Ball Recoveries</div>
              <div className="text-lg font-bold text-amber-600 dark:text-[#F5B800]">
                {activeZoneDetail.ballRecoveries}
              </div>
            </div>
            <div className="col-span-2 sm:col-span-1 rounded-lg bg-white dark:bg-[#101833] border border-slate-200 dark:border-white/10 p-2.5">
              <div className="text-[10px] text-slate-500 dark:text-slate-400">Zone xT / Entries</div>
              <div className="text-lg font-bold text-rose-600 dark:text-rose-400">
                {activeZoneDetail.expectedThreat.toFixed(2)}
                <span className="text-[11px] font-normal text-slate-400"> · {activeZoneDetail.zoneEntries}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-mono tabular-nums pt-1">
            <div className="rounded-lg bg-white/80 dark:bg-[#101833] px-2 py-1.5 border border-slate-200 dark:border-white/10">
              Left Channel: <strong>{activeZoneDetail.channels.leftPct}%</strong>
            </div>
            <div className="rounded-lg bg-white/80 dark:bg-[#101833] px-2 py-1.5 border border-slate-200 dark:border-white/10">
              Central Lane: <strong>{activeZoneDetail.channels.centerPct}%</strong>
            </div>
            <div className="rounded-lg bg-white/80 dark:bg-[#101833] px-2 py-1.5 border border-slate-200 dark:border-white/10">
              Right Channel: <strong>{activeZoneDetail.channels.rightPct}%</strong>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {zoneCards.map((zc) => (
            <button
              key={zc.zone}
              type="button"
              onClick={() => setSelectedZone(zc.zone)}
              className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0a1024] hover:border-blue-400 p-3.5 text-left space-y-1.5 cursor-pointer transition-colors"
            >
              <div className="flex items-center justify-between text-xs font-bold text-slate-900 dark:text-white">
                <span>{zc.label}</span>
                <span className="font-mono text-blue-700 dark:text-sky-300 tabular-nums">
                  {zc.possessionSharePct}%
                </span>
              </div>
              <div className="text-[11px] font-mono text-slate-600 dark:text-slate-300 flex items-center justify-between">
                <span>Pass {zc.passCompletionPct}%</span>
                <span>Prog {zc.progressiveActions}</span>
                <span>Rec {zc.ballRecoveries}</span>
                <span>xT {zc.expectedThreat.toFixed(2)}</span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

interface PitchHeatmapOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  team: NationalTeam;
  opponentTeam?: NationalTeam;
  fixture?: FixtureMatch | null;
  teams?: NationalTeam[];
  onChangeTeamId?: (id: string) => void;
}

export const PitchHeatmapOverlay: React.FC<PitchHeatmapOverlayProps> = ({
  isOpen,
  onClose,
  team,
  opponentTeam,
  fixture,
  teams,
  onChangeTeamId,
}) => {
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
          aria-label="Pitch Heatmaps Overlay"
          data-testid="pitch-heatmap-overlay-modal"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl rounded-2xl border bg-white dark:bg-[#080f23] overflow-hidden shadow-2xl max-h-[92vh] flex flex-col"
            style={{ borderColor: nc.border }}
          >
            <div className="h-1.5 w-full shrink-0" style={{ background: nc.gradient }} />
            <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-white/10 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-blue-600/15 text-blue-600 dark:text-sky-300 flex items-center justify-center">
                  <Flame className="w-5 h-5" />
                </span>
                <div>
                  <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                    Match Heatmaps Overlay &amp; Pitch Zone Telemetry (D3)
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Filter ball possession intensity across Defensive, Midfield, and Attacking thirds (100% zone split)
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close Pitch Heatmaps Overlay"
                className="p-2 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/15 border border-slate-200 dark:border-white/12 text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-5 overflow-y-auto">
              <PitchZoneHeatmapPanel
                team={team}
                opponentTeam={opponentTeam}
                fixture={fixture}
                teams={teams}
                onChangeTeamId={onChangeTeamId}
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
