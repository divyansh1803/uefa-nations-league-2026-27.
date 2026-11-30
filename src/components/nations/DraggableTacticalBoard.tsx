import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import {
  Activity,
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  Eye,
  HeartPulse,
  RotateCcw,
  Shield,
  Sparkles,
  TrendingUp,
  UserCheck,
  X,
} from 'lucide-react';
import {
  FORMATION_TEMPLATES,
  PositionCategory,
  getPositionCategory,
} from '../../data/latestLineups';
import { getNationalTeamColors } from '../../data/nationalTeamColors';
import { INTERNATIONAL_PLAYERS } from '../../data/players';
import {
  RatedSquadPlayer,
  buildHighestRatedXiForFormation,
  computeNationSquadPlayers,
} from '../../engine/squadAnalytics';
import { PlayerInjuryStatus } from '../../engine/injuryEngine';
import { InternationalPlayer, NationalTeam } from '../../types/competition';
import { NationalFlag } from '../shared/NationalFlag';
import { PersonPortrait } from '../shared/PersonPortrait';

interface DraggableTacticalBoardProps {
  team: NationalTeam;
  players?: InternationalPlayer[];
  injuries: Record<string, PlayerInjuryStatus>;
  onTriggerFitnessScan: (teamId: string, starterIds: string[]) => void;
  onToggleRestPlayer?: (playerId: string) => void;
}

interface AssignedSlot {
  slotIndex: number;
  position: string;
  roleLabel: string;
  x: number;
  y: number;
  player: RatedSquadPlayer;
}

interface DragPayload {
  source: 'pitch' | 'bench';
  playerId: string;
  slotIndex?: number;
}

const SUPPORTED_FORMATIONS = Object.keys(FORMATION_TEMPLATES);

function deterministicSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function buildSimulatedPlayerDrawerData(
  player: RatedSquadPlayer,
  injury: PlayerInjuryStatus | undefined
) {
  const seed = deterministicSeed(`${player.teamId}-${player.id}-${player.name}`);
  const baseRating = (player.rating - 62) / 34; // 0..1

  // Last 5 simulated match form ratings (6.1 - 9.4)
  const formSeries = [0, 1, 2, 3, 4].map((idx) => {
    const jitter = (((seed >> (idx * 3)) % 17) - 8) * 0.1;
    const injPenalty = idx === 4 && injury ? -0.5 : 0;
    const val = Math.max(5.8, Math.min(9.4, 6.7 + baseRating * 1.6 + jitter + injPenalty));
    return Number(val.toFixed(1));
  });
  const avgForm = Number(
    (formSeries.reduce((s, v) => s + v, 0) / formSeries.length).toFixed(1)
  );
  const trendDelta = Number((formSeries[4] - formSeries[0]).toFixed(1));

  // Historical Impact Factor (0-100)
  const capsFactor = Math.min(28, ((player.caps ?? 14) / 80) * 28);
  const outputFactor = Math.min(
    24,
    (player.unlGoals ?? 1) * 2.1 + (player.unlAssists ?? 1) * 1.8
  );
  const impactScore = Math.min(
    98,
    Math.max(54, Math.round(42 + baseRating * 26 + capsFactor * 0.6 + outputFactor * 0.6))
  );

  // Position-specific metrics
  const pct = (min: number, span: number, shift: number) =>
    Math.min(98, Math.max(min, Math.round(min + baseRating * span * 0.75 + (((seed + shift) % 15) / 15) * span * 0.35)));

  const per90 = (min: number, span: number, shift: number) =>
    Number((min + baseRating * span * 0.75 + (((seed + shift) % 13) / 13) * span * 0.35).toFixed(2));

  const positionMetrics: Array<{ label: string; value: string; barPct: number }> =
    player.category === 'GK'
      ? [
          { label: 'Shot-Stop Save %', value: `${pct(66, 22, 1)}%`, barPct: pct(66, 22, 1) },
          { label: 'Sweeper Actions / 90', value: `${per90(0.9, 1.4, 2)}`, barPct: pct(58, 32, 2) },
          { label: 'Clean Sheet Rate', value: `${pct(28, 36, 3)}%`, barPct: pct(32, 54, 3) },
          { label: 'Long Distribution %', value: `${pct(56, 28, 4)}%`, barPct: pct(56, 28, 4) },
        ]
      : player.category === 'DEF'
      ? [
          { label: 'Aerial Duels Won %', value: `${pct(55, 29, 5)}%`, barPct: pct(55, 29, 5) },
          { label: 'Tackles + Int / 90', value: `${per90(2.4, 2.7, 6)}`, barPct: pct(55, 36, 6) },
          { label: 'Progressive Passes / 90', value: `${per90(4.1, 4.8, 7)}`, barPct: pct(52, 40, 7) },
          { label: 'Defensive Duel Success', value: `${pct(60, 26, 8)}%`, barPct: pct(60, 26, 8) },
        ]
      : player.category === 'MID'
      ? [
          { label: 'Pass Completion %', value: `${pct(78, 16, 9)}%`, barPct: pct(78, 16, 9) },
          { label: 'Expected Assists (xA/90)', value: `${per90(0.14, 0.32, 10)}`, barPct: pct(48, 42, 10) },
          { label: 'Ball Recoveries / 90', value: `${per90(4.5, 4.2, 11)}`, barPct: pct(54, 38, 11) },
          { label: 'Progressive Carries / 90', value: `${per90(2.2, 3.1, 12)}`, barPct: pct(50, 40, 12) },
        ]
      : [
          { label: 'Non-Penalty xG / 90', value: `${per90(0.28, 0.48, 13)}`, barPct: pct(52, 42, 13) },
          { label: 'Shot Conversion %', value: `${pct(14, 18, 14)}%`, barPct: pct(44, 44, 14) },
          { label: 'Opp. Box Touches / 90', value: `${per90(4.2, 4.9, 15)}`, barPct: pct(50, 42, 15) },
          { label: 'High-Press Actions / 90', value: `${per90(9.5, 9.0, 16)}`, barPct: pct(54, 36, 16) },
        ];

  return {
    formSeries,
    avgForm,
    trendDelta,
    impactScore,
    positionMetrics,
  };
}

function buildCompleteSquadPool(
  team: NationalTeam,
  playersPool: InternationalPlayer[],
  starterIds: Set<string>,
  starterPlayers: RatedSquadPlayer[]
): RatedSquadPlayer[] {
  const basePool = computeNationSquadPlayers(team, playersPool);
  const existingIds = new Set(basePool.map((p) => p.id));
  const combined = [...basePool];

  for (const sp of starterPlayers) {
    if (!existingIds.has(sp.id)) {
      combined.push(sp);
      existingIds.add(sp.id);
    }
  }

  // Ensure at least 16 total players (5+ bench options across GK/DEF/MID/FWD)
  const reserveTemplates: Array<{ cat: PositionCategory; role: string; num: number; offset: number }> = [
    { cat: 'GK', role: 'GK', num: 12, offset: -3 },
    { cat: 'DEF', role: 'CB', num: 15, offset: -2 },
    { cat: 'DEF', role: 'LB', num: 19, offset: -3 },
    { cat: 'MID', role: 'CM', num: 16, offset: -2 },
    { cat: 'MID', role: 'CAM', num: 18, offset: -3 },
    { cat: 'FWD', role: 'ST', num: 20, offset: -2 },
    { cat: 'FWD', role: 'RW', num: 21, offset: -3 },
  ];

  let rIdx = 0;
  while (combined.length < 16 && rIdx < reserveTemplates.length) {
    const tpl = reserveTemplates[rIdx++];
    const synthId = `res-${team.id}-${tpl.role}-${tpl.num}`;
    if (existingIds.has(synthId)) continue;
    const baseAvg =
      combined.length > 0
        ? Math.round(combined.reduce((s, p) => s + p.rating, 0) / combined.length)
        : 76;
    combined.push({
      id: synthId,
      name: `${team.code} ${tpl.role} Reserve #${tpl.num}`,
      teamId: team.id,
      teamCode: team.code,
      teamName: team.name,
      league: team.league,
      category: tpl.cat,
      roleLabel: `${tpl.role} Cover`,
      shirtNumber: tpl.num,
      club: `${team.name} Squad Depth`,
      rating: Math.max(62, Math.min(90, baseAvg + tpl.offset)),
      isFeatured: false,
      isLatestStarter: false,
      isCaptain: false,
      isMatchdayCaptain: false,
      caps: 9,
      unlGoals: tpl.cat === 'FWD' ? 2 : tpl.cat === 'MID' ? 1 : 0,
      unlAssists: tpl.cat === 'MID' ? 2 : 1,
    });
    existingIds.add(synthId);
  }

  return combined.sort((a, b) => {
    const aStart = starterIds.has(a.id) ? 0 : 1;
    const bStart = starterIds.has(b.id) ? 0 : 1;
    return aStart - bStart || b.rating - a.rating;
  });
}

export const DraggableTacticalBoard: React.FC<DraggableTacticalBoardProps> = ({
  team,
  players = INTERNATIONAL_PLAYERS,
  injuries,
  onTriggerFitnessScan,
  onToggleRestPlayer,
}) => {
  const colors = getNationalTeamColors(team.id);
  const initialFormation = FORMATION_TEMPLATES[team.formation] ? team.formation : '4-3-3';
  const [formation, setFormation] = useState<string>(initialFormation);
  const [slots, setSlots] = useState<AssignedSlot[]>(() => {
    const best = buildHighestRatedXiForFormation(team, initialFormation, players);
    return best.slots.map((s) => ({
      slotIndex: s.slotIndex,
      position: s.position,
      roleLabel: s.roleLabel,
      x: s.x,
      y: s.y,
      player: s.player,
    }));
  });

  const [dragPayload, setDragPayload] = useState<DragPayload | null>(null);
  const [dragOverSlotIdx, setDragOverSlotIdx] = useState<number | null>(null);
  const [swapSource, setSwapSource] = useState<DragPayload | null>(null);
  const [selectedDrawerPlayerId, setSelectedDrawerPlayerId] = useState<string | null>(null);
  const [showXiOverlay, setShowXiOverlay] = useState(false);

  // Reset board cleanly when active national team changes
  useEffect(() => {
    const nextFmt = FORMATION_TEMPLATES[team.formation] ? team.formation : '4-3-3';
    setFormation(nextFmt);
    const best = buildHighestRatedXiForFormation(team, nextFmt, players);
    setSlots(
      best.slots.map((s) => ({
        slotIndex: s.slotIndex,
        position: s.position,
        roleLabel: s.roleLabel,
        x: s.x,
        y: s.y,
        player: s.player,
      }))
    );
    setSelectedDrawerPlayerId(null);
    setSwapSource(null);
    setDragPayload(null);
    setDragOverSlotIdx(null);
  }, [team.id, team.formation, players]);

  const starterIdSet = useMemo(() => new Set(slots.map((s) => s.player.id)), [slots]);

  const fullSquad = useMemo(
    () =>
      buildCompleteSquadPool(
        team,
        players,
        starterIdSet,
        slots.map((s) => s.player)
      ),
    [team, players, starterIdSet, slots]
  );

  const benchPlayers = useMemo(
    () => fullSquad.filter((p) => !starterIdSet.has(p.id)),
    [fullSquad, starterIdSet]
  );

  const playerById = useMemo(
    () => new Map(fullSquad.map((p) => [p.id, p])),
    [fullSquad]
  );

  const handleFormationChange = (nextFmt: string) => {
    setFormation(nextFmt);
    const template = FORMATION_TEMPLATES[nextFmt] ?? FORMATION_TEMPLATES['4-3-3'];
    setSlots((prev) =>
      template.map((tpl, idx) => ({
        slotIndex: idx,
        position: tpl.position,
        roleLabel: tpl.roleLabel,
        x: tpl.x,
        y: tpl.y,
        player: prev[idx]?.player ?? buildHighestRatedXiForFormation(team, nextFmt, players).slots[idx].player,
      }))
    );
    setSwapSource(null);
  };

  const handleResetOptimalXi = () => {
    const best = buildHighestRatedXiForFormation(team, formation, players);
    setSlots(
      best.slots.map((s) => ({
        slotIndex: s.slotIndex,
        position: s.position,
        roleLabel: s.roleLabel,
        x: s.x,
        y: s.y,
        player: s.player,
      }))
    );
    setSwapSource(null);
  };

  const executeAssignment = (payload: DragPayload, targetSlotIdx: number) => {
    if (payload.source === 'pitch' && payload.slotIndex !== undefined) {
      if (payload.slotIndex === targetSlotIdx) return;
      setSlots((prev) => {
        const copy = [...prev];
        const fromPlayer = copy[payload.slotIndex!].player;
        const toPlayer = copy[targetSlotIdx].player;
        copy[payload.slotIndex!] = { ...copy[payload.slotIndex!], player: toPlayer };
        copy[targetSlotIdx] = { ...copy[targetSlotIdx], player: fromPlayer };
        return copy;
      });
    } else if (payload.source === 'bench') {
      const incoming = playerById.get(payload.playerId);
      if (!incoming) return;
      setSlots((prev) =>
        prev.map((s, idx) => (idx === targetSlotIdx ? { ...s, player: incoming } : s))
      );
    }
    setSwapSource(null);
  };

  const injuredStarters = useMemo(
    () =>
      slots
        .map((s) => ({ slot: s, injury: injuries[s.player.id] }))
        .filter((item): item is { slot: AssignedSlot; injury: PlayerInjuryStatus } =>
          Boolean(item.injury)
        ),
    [slots, injuries]
  );

  const handleAutoRotateInjured = () => {
    const usedIds = new Set(slots.map((s) => s.player.id));
    setSlots((prev) =>
      prev.map((slot) => {
        if (!injuries[slot.player.id]) return slot;
        const slotCat = getPositionCategory(slot.position);
        const healthySub =
          benchPlayers.find(
            (b) => !usedIds.has(b.id) && !injuries[b.id] && b.category === slotCat
          ) ??
          benchPlayers.find((b) => !usedIds.has(b.id) && !injuries[b.id] && b.category !== 'GK') ??
          benchPlayers.find((b) => !usedIds.has(b.id));
        if (!healthySub) return slot;
        usedIds.add(healthySub.id);
        return { ...slot, player: healthySub };
      })
    );
  };

  const effectiveXiRating = useMemo(() => {
    const total = slots.reduce((sum, s) => {
      const inj = injuries[s.player.id];
      const slotCat = getPositionCategory(s.position);
      const roleMatchPenalty = s.player.category === slotCat ? 0 : 3;
      const injPenalty = inj ? inj.tacticalPenalty : 0;
      return sum + Math.max(52, s.player.rating - roleMatchPenalty - injPenalty);
    }, 0);
    return Number((total / Math.max(1, slots.length)).toFixed(1));
  }, [slots, injuries]);

  const drawerSlot = useMemo(
    () => slots.find((s) => s.player.id === selectedDrawerPlayerId) ?? null,
    [slots, selectedDrawerPlayerId]
  );
  const drawerPlayer = drawerSlot?.player ?? (selectedDrawerPlayerId ? playerById.get(selectedDrawerPlayerId) ?? null : null);
  const drawerInjury = drawerPlayer ? injuries[drawerPlayer.id] : undefined;
  const drawerStats = useMemo(
    () => (drawerPlayer ? buildSimulatedPlayerDrawerData(drawerPlayer, drawerInjury) : null),
    [drawerPlayer, drawerInjury]
  );

  return (
    <section
      data-testid="draggable-tactical-board"
      className="relative rounded-2xl border border-slate-200 dark:border-white/12 bg-white dark:bg-[#0b132b] p-4 sm:p-5 space-y-4 overflow-hidden"
    >
      {/* Header Controls */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 border-b border-slate-200 dark:border-white/10 pb-3.5">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] font-semibold text-emerald-700 dark:text-[#2FC85D]">
            <Shield className="w-3.5 h-3.5" />
            <span>Interactive Drag-and-Drop Tactical Board &amp; Squad Rotation</span>
          </div>
          <h3 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white mt-0.5">
            {team.name} — Custom Starting XI Builder ({formation})
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Drag reserves onto pitch slots, swap positions with smooth layout motion, click any starter for form &amp; role telemetry, or generate a visual XI overlay.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Select tactical formation"
            data-testid="tactical-formation-select"
            value={formation}
            onChange={(e) => handleFormationChange(e.target.value)}
            className="rounded-lg bg-slate-100 dark:bg-[#111938] border border-slate-300 dark:border-white/15 px-2.5 py-1.5 text-xs font-mono font-bold text-slate-900 dark:text-white cursor-pointer"
          >
            {SUPPORTED_FORMATIONS.map((fmt) => (
              <option key={fmt} value={fmt}>
                Formation {fmt}
              </option>
            ))}
          </select>

          <button
            type="button"
            data-testid="trigger-fitness-scan-btn"
            onClick={() =>
              onTriggerFitnessScan(
                team.id,
                slots.map((s) => s.player.id)
              )
            }
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-800 dark:text-amber-200 text-xs font-semibold cursor-pointer"
          >
            <HeartPulse className="w-3.5 h-3.5" />
            <span>Match Fitness Check</span>
          </button>

          <button
            type="button"
            onClick={handleResetOptimalXi}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15 border border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Auto Best XI</span>
          </button>

          <button
            type="button"
            data-testid="generate-xi-overlay-btn"
            onClick={() => setShowXiOverlay(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2B8CE5] hover:bg-[#3B9DF5] text-white text-xs font-bold shadow-sm cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Visual Starting XI Overlay</span>
          </button>
        </div>
      </div>

      {/* Injury Rotation Alert Banner */}
      {injuredStarters.length > 0 ? (
        <div
          data-testid="injury-rotation-alert"
          className="rounded-xl bg-amber-500/12 border border-amber-500/40 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
        >
          <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200">
            <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
            <span>
              <strong>Squad Rotation Alert (Sim):</strong>{' '}
              {injuredStarters
                .map(
                  ({ slot, injury }) =>
                    `${slot.player.name} (${injury.condition} · ${injury.fitnessPct}% fit, -${injury.tacticalPenalty} OVR)`
                )
                .join(' · ')}
            </span>
          </div>
          <button
            type="button"
            data-testid="auto-rotate-injured-btn"
            onClick={handleAutoRotateInjured}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] cursor-pointer"
          >
            <ArrowLeftRight className="w-3 h-3" />
            <span>Rotate Healthy Cover</span>
          </button>
        </div>
      ) : (
        <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-800 dark:text-emerald-200">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
            <span>All 11 starters cleared for full tactical intensity.</span>
          </span>
          <span className="font-mono font-bold">
            Effective XI Rating: {effectiveXiRating} OVR
          </span>
        </div>
      )}

      {/* Main Layout: Interactive Pitch (Left) + Bench / Swap Tray (Right) */}
      <LayoutGroup id={`tactical-board-${team.id}`}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Interactive Football Pitch */}
          <div className="lg:col-span-8">
            <div
              className="relative w-full rounded-2xl overflow-hidden border border-emerald-500/35 shadow-inner select-none"
              style={{
                aspectRatio: '16 / 11',
                minHeight: '390px',
                background:
                  'radial-gradient(ellipse at 50% 45%, #185739 0%, #103d29 58%, #0a281b 100%)',
              }}
            >
              {/* Crisp Pitch Markings */}
              <svg
                viewBox="0 0 100 70"
                preserveAspectRatio="none"
                className="absolute inset-0 w-full h-full pointer-events-none opacity-45"
                aria-hidden="true"
              >
                <g stroke="#d1fae5" strokeWidth="0.35" fill="none">
                  <rect x="3" y="3" width="94" height="64" />
                  <line x1="3" y1="35" x2="97" y2="35" />
                  <circle cx="50" cy="35" r="8.5" />
                  <circle cx="50" cy="35" r="0.6" fill="#d1fae5" />
                  {/* Top attacking penalty box */}
                  <rect x="27" y="3" width="46" height="12" />
                  <rect x="38" y="3" width="24" height="4.8" />
                  {/* Bottom defending penalty box */}
                  <rect x="27" y="55" width="46" height="12" />
                  <rect x="38" y="62.2" width="24" height="4.8" />
                </g>
              </svg>

              {/* Top HUD Strip */}
              <div className="absolute top-2.5 inset-x-3 z-10 flex items-center justify-between text-[10px] font-mono text-emerald-100/90 pointer-events-none">
                <span className="px-2 py-0.5 rounded bg-black/35 backdrop-blur-sm border border-white/15">
                  {team.code} · {formation} · XI {effectiveXiRating} OVR
                </span>
                <span className="px-2 py-0.5 rounded bg-black/35 backdrop-blur-sm border border-white/15">
                  {swapSource
                    ? 'Select destination slot to swap'
                    : 'Drag player or click to inspect'}
                </span>
              </div>

              {/* 11 Interactive Formation Slots */}
              {slots.map((slot) => {
                const injury = injuries[slot.player.id];
                const isDragActive = dragOverSlotIdx === slot.slotIndex;
                const isSelectedDrawer = selectedDrawerPlayerId === slot.player.id;
                const isSwapSource =
                  swapSource?.source === 'pitch' && swapSource.slotIndex === slot.slotIndex;
                const slotCat = getPositionCategory(slot.position);
                const outOfPos = slot.player.category !== slotCat;
                const displayOvr = Math.max(
                  52,
                  slot.player.rating - (outOfPos ? 3 : 0) - (injury ? injury.tacticalPenalty : 0)
                );

                return (
                  <div
                    key={`slot-${slot.slotIndex}-${slot.position}`}
                    data-testid={`tactical-slot-${slot.slotIndex}`}
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (dragOverSlotIdx !== slot.slotIndex) {
                        setDragOverSlotIdx(slot.slotIndex);
                      }
                    }}
                    onDragLeave={() => {
                      if (dragOverSlotIdx === slot.slotIndex) {
                        setDragOverSlotIdx(null);
                      }
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragOverSlotIdx(null);
                      if (dragPayload) {
                        executeAssignment(dragPayload, slot.slotIndex);
                        setDragPayload(null);
                      }
                    }}
                    style={{
                      left: `${slot.x}%`,
                      top: `${slot.y}%`,
                    }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 z-10 transition-transform duration-150 ${
                      isDragActive ? 'scale-110 z-20' : ''
                    }`}
                  >
                    <motion.div
                      layout
                      layoutId={`tact-player-${team.id}-${slot.player.id}`}
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      draggable
                      onDragStart={() =>
                        setDragPayload({
                          source: 'pitch',
                          playerId: slot.player.id,
                          slotIndex: slot.slotIndex,
                        })
                      }
                      onDragEnd={() => {
                        setDragPayload(null);
                        setDragOverSlotIdx(null);
                      }}
                      onClick={() => {
                        if (swapSource) {
                          executeAssignment(swapSource, slot.slotIndex);
                        } else {
                          setSelectedDrawerPlayerId(slot.player.id);
                        }
                      }}
                      className={`group relative flex flex-col items-center cursor-grab active:cursor-grabbing rounded-xl px-1.5 py-1 transition-all ${
                        isDragActive
                          ? 'ring-2 ring-sky-300 bg-sky-500/35 shadow-[0_0_24px_rgba(56,189,248,0.65)]'
                          : isSwapSource
                          ? 'ring-2 ring-amber-400 bg-amber-500/30 shadow-[0_0_20px_rgba(251,191,36,0.55)]'
                          : isSelectedDrawer
                          ? 'ring-2 ring-white bg-white/15 shadow-lg'
                          : 'hover:bg-white/10'
                      }`}
                    >
                      {/* Circular Jersey Badge */}
                      <div className="relative">
                        <div
                          className="w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center font-mono text-xs font-extrabold text-white shadow-md border-2"
                          style={{
                            backgroundColor: colors.primary,
                            borderColor: injury
                              ? '#F59E0B'
                              : isDragActive
                              ? '#38BDF8'
                              : colors.accent,
                          }}
                        >
                          {slot.player.shirtNumber}
                        </div>

                        {/* OVR Pill */}
                        <span
                          className={`absolute -bottom-1 -right-1.5 px-1 rounded text-[9px] font-mono font-extrabold shadow ${
                            injury
                              ? 'bg-amber-400 text-slate-950'
                              : outOfPos
                              ? 'bg-sky-400 text-slate-950'
                              : 'bg-slate-950/90 text-emerald-300 border border-white/25'
                          }`}
                        >
                          {displayOvr}
                        </span>

                        {/* Injury Alert Indicator */}
                        {injury && (
                          <span
                            title={`${injury.condition} (${injury.fitnessPct}%)`}
                            className="absolute -top-1 -left-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] font-extrabold flex items-center justify-center border border-white animate-pulse"
                          >
                            !
                          </span>
                        )}
                      </div>

                      {/* Name & Position Label */}
                      <div className="mt-1 px-1.5 py-0.5 rounded bg-[#081226]/85 border border-white/15 text-center max-w-[84px] sm:max-w-[96px]">
                        <div className="text-[10px] font-bold text-white truncate leading-tight">
                          {slot.player.name.split(' ').slice(-1)[0]}
                        </div>
                        <div className="text-[8.5px] font-mono text-emerald-300 leading-none mt-0.5">
                          {slot.position}
                          {injury ? ` · ${injury.fitnessPct}%` : ''}
                        </div>
                      </div>
                    </motion.div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Draggable Bench & Rotation Pool */}
          <div className="lg:col-span-4 rounded-2xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3.5 space-y-3 max-h-[470px] flex flex-col">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  Bench &amp; Rotation Pool ({benchPlayers.length})
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">
                  Drag onto any pitch slot or click &ldquo;Swap&rdquo;
                </div>
              </div>
              {swapSource && (
                <button
                  type="button"
                  onClick={() => setSwapSource(null)}
                  className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-700 dark:text-amber-300 cursor-pointer"
                >
                  Cancel Swap
                </button>
              )}
            </div>

            <div className="space-y-1.5 overflow-y-auto pr-1 flex-1">
              {benchPlayers.map((player) => {
                const injury = injuries[player.id];
                const isSwapTarget =
                  swapSource?.source === 'bench' && swapSource.playerId === player.id;
                return (
                  <motion.div
                    key={player.id}
                    layout
                    layoutId={`tact-player-${team.id}-${player.id}`}
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    draggable
                    data-testid={`bench-player-${player.id}`}
                    onDragStart={() =>
                      setDragPayload({ source: 'bench', playerId: player.id })
                    }
                    onDragEnd={() => {
                      setDragPayload(null);
                      setDragOverSlotIdx(null);
                    }}
                    className={`rounded-xl border p-2 flex items-center justify-between gap-2 cursor-grab active:cursor-grabbing transition-colors ${
                      isSwapTarget
                        ? 'border-amber-400 bg-amber-500/15'
                        : injury
                        ? 'border-amber-500/35 bg-amber-500/5'
                        : 'border-slate-200 dark:border-white/10 bg-white dark:bg-[#111938] hover:border-blue-400'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-7 h-7 rounded-full flex items-center justify-center font-mono text-[11px] font-bold text-white shrink-0"
                        style={{ backgroundColor: colors.primary }}
                      >
                        {player.shirtNumber}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {player.name}
                        </div>
                        <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                          <span>{player.category}</span>
                          <span>·</span>
                          <span>{player.rating} OVR</span>
                          {injury && (
                            <span className="text-amber-600 dark:text-amber-300 font-bold">
                              · {injury.fitnessPct}% ({injury.condition})
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setSwapSource({ source: 'bench', playerId: player.id })
                        }
                        title="Select then click a pitch slot to assign"
                        className={`px-2 py-1 rounded-md text-[10px] font-semibold cursor-pointer ${
                          isSwapTarget
                            ? 'bg-amber-500 text-slate-950 font-bold'
                            : 'bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200 hover:bg-blue-500 hover:text-white'
                        }`}
                      >
                        Assign
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      </LayoutGroup>

      {/* Slide-Out Player Form, Historical Impact & Position Telemetry Drawer */}
      <AnimatePresence>
        {drawerPlayer && drawerStats && (
          <motion.aside
            initial={{ x: '100%', opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '100%', opacity: 0 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            data-testid="player-tactical-drawer"
            aria-label={`Tactical metrics for ${drawerPlayer.name}`}
            className="fixed top-0 right-0 bottom-0 z-50 w-full max-w-md bg-white dark:bg-[#091026] border-l border-slate-200 dark:border-white/15 shadow-2xl flex flex-col"
          >
            <div
              className="p-5 border-b border-white/15 text-white flex items-start justify-between gap-3"
              style={{ background: colors.gradient }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <PersonPortrait
                  name={drawerPlayer.name}
                  teamId={team.id}
                  shirtNumber={drawerPlayer.shirtNumber}
                  isCaptain={drawerPlayer.isCaptain}
                  size="md"
                  shape="circle"
                />
                <div className="min-w-0">
                  <div className="text-[10px] font-mono uppercase tracking-wider opacity-85">
                    {team.name} · #{drawerPlayer.shirtNumber} · {drawerSlot ? `Assigned ${drawerSlot.position}` : 'Reserve Pool'}
                  </div>
                  <h4 className="font-display text-xl font-bold truncate">
                    {drawerPlayer.name}
                  </h4>
                  <div className="text-xs opacity-90 truncate">
                    {drawerPlayer.club} · Natural {drawerPlayer.category} · {drawerPlayer.rating} OVR
                  </div>
                </div>
              </div>
              <button
                type="button"
                data-testid="close-player-drawer-btn"
                onClick={() => setSelectedDrawerPlayerId(null)}
                aria-label="Close player drawer"
                className="p-1.5 rounded-lg bg-black/25 hover:bg-black/45 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-5 flex-1 text-xs">
              {/* Fitness / Injury Status */}
              {drawerInjury ? (
                <div className="rounded-xl bg-amber-500/12 border border-amber-500/40 p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 font-bold text-amber-800 dark:text-amber-200">
                      <HeartPulse className="w-4 h-4 text-amber-500" />
                      <span>{drawerInjury.condition} ({drawerInjury.severity})</span>
                    </span>
                    <span className="font-mono font-bold text-amber-700 dark:text-amber-300">
                      {drawerInjury.fitnessPct}% Fit
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300">
                    {drawerInjury.reportedNote} Applying -{drawerInjury.tacticalPenalty} OVR penalty if kept in XI.
                  </p>
                  <div className="flex items-center gap-2 pt-1">
                    {drawerSlot && (
                      <button
                        type="button"
                        onClick={() => {
                          setSwapSource({
                            source: 'pitch',
                            playerId: drawerPlayer.id,
                            slotIndex: drawerSlot.slotIndex,
                          });
                          setSelectedDrawerPlayerId(null);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-amber-500 text-slate-950 font-bold text-[11px] cursor-pointer"
                      >
                        Swap Out From XI
                      </button>
                    )}
                    {onToggleRestPlayer && (
                      <button
                        type="button"
                        onClick={() => onToggleRestPlayer(drawerPlayer.id)}
                        className="px-2.5 py-1 rounded-lg bg-white dark:bg-white/10 border border-slate-300 dark:border-white/15 text-slate-800 dark:text-white font-semibold text-[11px] cursor-pointer"
                      >
                        {drawerInjury.rested ? 'Marked Resting (2x Recovery)' : 'Mark Rested for Recovery'}
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-300">
                    <UserCheck className="w-4 h-4" />
                    <span>Match Fit · 100% Readiness</span>
                  </span>
                  {drawerSlot && (
                    <button
                      type="button"
                      onClick={() => {
                        setSwapSource({
                          source: 'pitch',
                          playerId: drawerPlayer.id,
                          slotIndex: drawerSlot.slotIndex,
                        });
                        setSelectedDrawerPlayerId(null);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-blue-600 text-white font-semibold text-[11px] cursor-pointer"
                    >
                      Swap Position
                    </button>
                  )}
                </div>
              )}

              {/* Simulated Current Form */}
              <div className="rounded-xl bg-slate-50 dark:bg-[#101938] border border-slate-200 dark:border-white/10 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                    <TrendingUp className="w-4 h-4 text-sky-500" />
                    <span>Simulated Current Form (Last 5)</span>
                  </span>
                  <span className="font-mono font-bold text-sky-600 dark:text-sky-300">
                    {drawerStats.avgForm} avg ({drawerStats.trendDelta >= 0 ? `+${drawerStats.trendDelta}` : drawerStats.trendDelta})
                  </span>
                </div>

                <div className="grid grid-cols-5 gap-2 items-end h-20 pt-2">
                  {drawerStats.formSeries.map((val, i) => (
                    <div key={i} className="flex flex-col items-center gap-1 h-full justify-end">
                      <span className="font-mono text-[10px] font-bold text-slate-700 dark:text-slate-200">
                        {val}
                      </span>
                      <div
                        className="w-full rounded-t-md bg-gradient-to-t from-blue-600 to-sky-400 transition-all"
                        style={{ height: `${Math.max(22, ((val - 5.5) / 4) * 100)}%` }}
                      />
                      <span className="font-mono text-[9px] text-slate-400">M{i + 1}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Historical Impact Factor */}
              <div className="rounded-xl bg-slate-50 dark:bg-[#101938] border border-slate-200 dark:border-white/10 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    <span>Historical Impact Factor</span>
                  </span>
                  <span className="font-mono text-base font-extrabold text-amber-600 dark:text-[#F5B800]">
                    {drawerStats.impactScore}/100
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-200 dark:bg-[#080f24] overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-500 to-emerald-500 rounded-full"
                    style={{ width: `${drawerStats.impactScore}%` }}
                  />
                </div>
                <div className="grid grid-cols-3 gap-2 text-center font-mono">
                  <div className="rounded-lg bg-white dark:bg-[#080f24] border border-slate-200 dark:border-white/10 p-2">
                    <div className="text-[10px] text-slate-500">Int&apos;l Caps</div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white">
                      {drawerPlayer.caps ?? 16}
                    </div>
                  </div>
                  <div className="rounded-lg bg-white dark:bg-[#080f24] border border-slate-200 dark:border-white/10 p-2">
                    <div className="text-[10px] text-slate-500">UNL Goals</div>
                    <div className="text-sm font-bold text-emerald-600 dark:text-[#2FC85D]">
                      {drawerPlayer.unlGoals ?? 0}
                    </div>
                  </div>
                  <div className="rounded-lg bg-white dark:bg-[#080f24] border border-slate-200 dark:border-white/10 p-2">
                    <div className="text-[10px] text-slate-500">UNL Assists</div>
                    <div className="text-sm font-bold text-blue-600 dark:text-sky-300">
                      {drawerPlayer.unlAssists ?? 0}
                    </div>
                  </div>
                </div>
              </div>

              {/* Position-Specific Performance Metrics */}
              <div className="rounded-xl bg-slate-50 dark:bg-[#101938] border border-slate-200 dark:border-white/10 p-4 space-y-3">
                <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                  <Activity className="w-4 h-4 text-emerald-500" />
                  <span>{drawerPlayer.category}-Specific Performance Metrics (Sim)</span>
                </div>
                <div className="space-y-2.5">
                  {drawerStats.positionMetrics.map((pm) => (
                    <div key={pm.label} className="space-y-1">
                      <div className="flex justify-between">
                        <span className="text-slate-600 dark:text-slate-300 font-medium">
                          {pm.label}
                        </span>
                        <span className="font-mono font-bold text-slate-900 dark:text-white">
                          {pm.value}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-200 dark:bg-[#080f24] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-emerald-500"
                          style={{ width: `${pm.barPct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Visual Starting XI Lineup Overlay Modal */}
      <AnimatePresence>
        {showXiOverlay && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            data-testid="visual-starting-xi-overlay"
            role="dialog"
            aria-modal="true"
            aria-label={`${team.name} Visual Starting XI Lineup Overlay`}
            onClick={() => setShowXiOverlay(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-3 sm:p-6"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-3xl rounded-2xl overflow-hidden border border-white/20 bg-[#091024] text-white shadow-2xl"
            >
              {/* Broadcast Header */}
              <div
                className="px-5 py-4 flex items-center justify-between gap-3"
                style={{ background: colors.gradient }}
              >
                <div className="flex items-center gap-3">
                  <NationalFlag code={team.code} shape="diamond" size="md" />
                  <div>
                    <div className="text-[10px] font-mono uppercase tracking-[0.22em] opacity-85">
                      Custom Starting XI Lineup Overlay
                    </div>
                    <h4 className="font-display text-xl sm:text-2xl font-bold">
                      {team.name} ({formation}) · {effectiveXiRating} XI OVR
                    </h4>
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="close-xi-overlay-btn"
                  onClick={() => setShowXiOverlay(false)}
                  className="p-2 rounded-lg bg-black/30 hover:bg-black/50 text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Pitch Graphic Overlay */}
              <div
                className="relative w-full aspect-[16/10] overflow-hidden"
                style={{
                  background:
                    'radial-gradient(ellipse at 50% 48%, #1a5c3c 0%, #0f3825 65%, #092217 100%)',
                }}
              >
                <svg
                  viewBox="0 0 100 70"
                  preserveAspectRatio="none"
                  className="absolute inset-0 w-full h-full pointer-events-none opacity-40"
                >
                  <g stroke="#e2e8f0" strokeWidth="0.35" fill="none">
                    <rect x="4" y="4" width="92" height="62" />
                    <line x1="4" y1="35" x2="96" y2="35" />
                    <circle cx="50" cy="35" r="8.5" />
                    <rect x="28" y="4" width="44" height="11" />
                    <rect x="28" y="55" width="44" height="11" />
                  </g>
                </svg>

                {slots.map((slot) => {
                  const injury = injuries[slot.player.id];
                  return (
                    <div
                      key={`overlay-${slot.slotIndex}`}
                      style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
                    >
                      <div
                        className="w-10 h-10 rounded-full flex items-center justify-center font-mono text-xs font-extrabold border-2 shadow-lg"
                        style={{
                          backgroundColor: colors.primary,
                          borderColor: injury ? '#F59E0B' : '#FFFFFF',
                        }}
                      >
                        {slot.player.shirtNumber}
                      </div>
                      <div className="mt-1 px-2 py-0.5 rounded bg-black/75 border border-white/20 text-center whitespace-nowrap">
                        <span className="text-[10px] font-bold text-white">
                          {slot.player.name.split(' ').slice(-1)[0]}
                        </span>
                        <span className="ml-1 text-[9px] font-mono text-sky-300">
                          {slot.position}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="px-5 py-3 bg-[#070c1c] border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                <span>
                  Coach: <strong className="text-white">{team.manager}</strong> · Captain:{' '}
                  <strong className="text-white">{team.captain}</strong>
                </span>
                <span className="font-mono text-[11px] text-emerald-300">
                  {injuredStarters.length === 0
                    ? 'Full Matchday Fitness Verified'
                    : `${injuredStarters.length} Starter(s) Carrying Simulated Minor Knock`}
                </span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
