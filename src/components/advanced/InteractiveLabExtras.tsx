import React, { useEffect, useMemo, useState } from 'react';
import * as d3 from 'd3';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeftRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  Flame,
  FolderOpen,
  HelpCircle,
  Lock,
  MapPin,
  Radar,
  RefreshCw,
  Shield,
  Shuffle,
  Sliders,
  Sparkles,
  Trophy,
  Unlock,
  Wind,
  XCircle,
  Zap,
} from 'lucide-react';
import {
  FixtureMatch,
  GroupId,
  GroupStandingRow,
  InternationalPlayer,
  InternationalStadium,
  NationalTeam,
} from '../../types/competition';
import { INTERNATIONAL_STADIUMS } from '../../data/stadiums';
import { INTERNATIONAL_PLAYERS } from '../../data/players';
import { getNationalTeamColors } from '../../data/nationalTeamColors';
import {
  buildEstimatedSquadValuation,
  getGoalTimingDistribution,
} from '../../data/advancedModulesData';
import {
  CASE_ARCHETYPE_META,
  DETECTIVE_CASES,
  DetectiveCaseArchetype,
  DetectiveCaseDefinition,
} from '../../data/detectiveCases';
import { createSeededRng } from '../../engine/simulationEngine';
import { matchdaySfx } from '../../services/matchdaySfx';
import { NationCrest } from '../shared/NationCrest';
import { NationalFlag } from '../shared/NationalFlag';
import { PersonPortrait } from '../shared/PersonPortrait';

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

/* ============================================================================
 * 23. GIANT-KILLER UPSET PREDICTOR & TACTICAL MONTE CARLO LAB
 * ========================================================================== */
export const GiantKillerLab: React.FC<{
  teams: NationalTeam[];
  onSelectNation: (teamId: string) => void;
}> = ({ teams, onSelectNation }) => {
  const [favoriteId, setFavoriteId] = useState<string>('esp');
  const [underdogId, setUnderdogId] = useState<string>('geo');
  const [lowBlock, setLowBlock] = useState<number>(74);
  const [counterPace, setCounterPace] = useState<number>(80);
  const [setPieceFocus, setSetPieceFocus] = useState<number>(72);
  const [pressingTrap, setPressingTrap] = useState<number>(58);
  const [simRunSeed, setSimRunSeed] = useState<number>(2027);

  const favorite = teams.find((t) => t.id === favoriteId) ?? teams[0];
  const underdog =
    teams.find((t) => t.id === underdogId && t.id !== favorite.id) ??
    teams.find((t) => t.id !== favorite.id) ??
    teams[1];

  const presets = [
    { label: 'Spain vs Georgia', fav: 'esp', dog: 'geo' },
    { label: 'France vs Slovenia', fav: 'fra', dog: 'svn' },
    { label: 'England vs Iceland', fav: 'eng', dog: 'isl' },
    { label: 'Germany vs Hungary', fav: 'ger', dog: 'hun' },
  ];

  const simResult = useMemo(() => {
    const eloGap = favorite.eloRating - underdog.eloRating;
    const tacticalBoost =
      (lowBlock - 60) * 0.11 +
      (counterPace - 60) * 0.12 +
      (setPieceFocus - 60) * 0.1 +
      (pressingTrap - 60) * 0.05;

    const dogBaseStrength =
      underdog.eloRating + tacticalBoost * 7.5 + (underdog.tactical.defense - 60) * 1.1;
    const favBaseStrength = favorite.eloRating + 28; // favorite home/class edge

    const expFavLambda = Math.max(
      0.55,
      Math.min(3.1, 1.55 + (favBaseStrength - dogBaseStrength) / 310 - (lowBlock - 65) * 0.008)
    );
    const expDogLambda = Math.max(
      0.38,
      Math.min(2.3, 0.92 + (tacticalBoost * 0.015) - Math.max(0, eloGap) / 720)
    );

    const rng = createSeededRng(simRunSeed + Math.round(lowBlock * 3 + counterPace * 5 + setPieceFocus * 7));
    const samplePoisson = (lambda: number) => {
      const L = Math.exp(-lambda);
      let k = 0;
      let p = 1;
      do {
        k += 1;
        p *= rng();
      } while (p > L && k < 9);
      return k - 1;
    };

    let favWins = 0;
    let draws = 0;
    let dogWins = 0;
    const scoreCounts = new Map<string, number>();

    const iterations = 1000;
    for (let i = 0; i < iterations; i += 1) {
      const fg = samplePoisson(expFavLambda);
      const dg = samplePoisson(expDogLambda);
      if (fg > dg) favWins += 1;
      else if (fg === dg) draws += 1;
      else dogWins += 1;

      if (dg > fg) {
        const key = `${dg}–${fg}`;
        scoreCounts.set(key, (scoreCounts.get(key) ?? 0) + 1);
      }
    }

    const bestUpsetScore =
      Array.from(scoreCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ?? '1–0';

    const favPct = Number(((favWins / iterations) * 100).toFixed(1));
    const drawPct = Number(((draws / iterations) * 100).toFixed(1));
    const upsetPct = Number((100 - favPct - drawPct).toFixed(1));
    const giantKillerRating = Math.min(99, Math.max(12, Math.round(upsetPct * 1.6 + drawPct * 0.45)));

    let keyBlueprint = 'Balanced underdog discipline';
    if (lowBlock >= counterPace && lowBlock >= setPieceFocus) {
      keyBlueprint = 'Compact 5-4-1 mid-low block frustrates central progression';
    } else if (counterPace >= setPieceFocus) {
      keyBlueprint = 'Direct vertical transitions punish high full-back positioning';
    } else {
      keyBlueprint = 'Near-post set-piece overload creates decisive dead-ball edge';
    }

    return {
      eloGap,
      expFavLambda: expFavLambda.toFixed(2),
      expDogLambda: expDogLambda.toFixed(2),
      favPct,
      drawPct,
      upsetPct,
      bestUpsetScore,
      giantKillerRating,
      keyBlueprint,
    };
  }, [favorite, underdog, lowBlock, counterPace, setPieceFocus, pressingTrap, simRunSeed]);

  return (
    <div data-testid="giant-killer-lab" className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 border-b border-slate-200 dark:border-white/10 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-amber-500" />
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              23. Giant-Killer Upset Predictor (1,000-Match Monte Carlo)
            </h2>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            Modelled simulation lab · Tune underdog tactical sliders to test how compact blocks, transitions, and dead-ball routines swing upset probabilities.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {presets.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => {
                setFavoriteId(p.fav);
                setUnderdogId(p.dog);
              }}
              className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-sky-400 cursor-pointer"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left: Nation Picker & Tactical Sliders */}
        <div className="xl:col-span-5 rounded-2xl border border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-[#0a1024] p-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1 text-xs">
              <span className="font-semibold text-slate-600 dark:text-slate-300 block">
                Heavy Favorite
              </span>
              <select
                value={favorite.id}
                onChange={(e) => setFavoriteId(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/15 text-xs text-slate-900 dark:text-white"
              >
                {[...teams]
                  .sort((a, b) => b.eloRating - a.eloRating)
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} (Elo {t.eloRating})
                    </option>
                  ))}
              </select>
            </label>

            <label className="space-y-1 text-xs">
              <span className="font-semibold text-slate-600 dark:text-slate-300 block">
                Challenger / Underdog
              </span>
              <select
                value={underdog.id}
                onChange={(e) => setUnderdogId(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/15 text-xs text-slate-900 dark:text-white"
              >
                {[...teams]
                  .filter((t) => t.id !== favorite.id)
                  .sort((a, b) => a.eloRating - b.eloRating)
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} (Elo {t.eloRating})
                    </option>
                  ))}
              </select>
            </label>
          </div>

          <div className="space-y-3 pt-1">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200">
              <span className="inline-flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-sky-500" />
                Underdog Gameplan Modifiers
              </span>
              <span className="font-mono text-[11px] text-slate-500">
                Elo Gap: {simResult.eloGap > 0 ? `+${simResult.eloGap}` : simResult.eloGap}
              </span>
            </div>

            {[
              { label: 'Low-Block Compactness', value: lowBlock, setter: setLowBlock },
              { label: 'Counter-Attack Pace', value: counterPace, setter: setCounterPace },
              { label: 'Set-Piece Routine Focus', value: setPieceFocus, setter: setSetPieceFocus },
              { label: 'Pressing Trap Intensity', value: pressingTrap, setter: setPressingTrap },
            ].map((slider) => (
              <div key={slider.label} className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-600 dark:text-slate-300">{slider.label}</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                    {slider.value}/99
                  </span>
                </div>
                <input
                  type="range"
                  min={35}
                  max={95}
                  value={slider.value}
                  onChange={(e) => slider.setter(Number(e.target.value))}
                  className="w-full accent-[#2B8CE5] cursor-pointer"
                />
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setSimRunSeed((s) => s + 37)}
            className="w-full py-2 px-4 rounded-xl unl-active-tab text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Re-Run 1,000-Match Simulation</span>
          </button>
        </div>

        {/* Right: Probability Distribution & Giant-Killer Readout */}
        <div className="xl:col-span-7 rounded-2xl border border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-[#0a1024] p-5 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onSelectNation(favorite.id)}
              className="flex items-center gap-2.5 text-left hover:opacity-85 cursor-pointer"
            >
              <NationalFlag code={favorite.code} shape="diamond" size="md" />
              <div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  {favorite.name}
                </div>
                <div className="text-[11px] font-mono text-slate-500">
                  xG {simResult.expFavLambda} · Rank #{favorite.fifaRank}
                </div>
              </div>
            </button>

            <div className="text-center font-mono">
              <div className="text-[10px] text-slate-400">GIANT-KILLER INDEX</div>
              <div className="text-2xl font-black text-amber-600 dark:text-[#F5B800] tabular-nums">
                {simResult.giantKillerRating}/100
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSelectNation(underdog.id)}
              className="flex items-center gap-2.5 text-right hover:opacity-85 cursor-pointer"
            >
              <div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  {underdog.name}
                </div>
                <div className="text-[11px] font-mono text-slate-500">
                  xG {simResult.expDogLambda} · Rank #{underdog.fifaRank}
                </div>
              </div>
              <NationalFlag code={underdog.code} shape="diamond" size="md" />
            </button>
          </div>

          {/* 3-Way Probability Split Bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-mono tabular-nums">
              <span className="font-bold text-sky-600 dark:text-sky-300">
                {favorite.code} Win: {simResult.favPct}%
              </span>
              <span className="font-semibold text-slate-500 dark:text-slate-300">
                Draw: {simResult.drawPct}%
              </span>
              <span className="font-bold text-amber-600 dark:text-[#F5B800]">
                {underdog.code} Upset: {simResult.upsetPct}%
              </span>
            </div>

            <div className="h-5 rounded-xl overflow-hidden flex bg-slate-200 dark:bg-[#131d3b] border border-slate-300/60 dark:border-white/10">
              <motion.div
                animate={{ width: `${simResult.favPct}%` }}
                transition={{ duration: 0.3 }}
                className="h-full bg-[#2B8CE5]"
              />
              <motion.div
                animate={{ width: `${simResult.drawPct}%` }}
                transition={{ duration: 0.3 }}
                className="h-full bg-slate-400 dark:bg-slate-600"
              />
              <motion.div
                animate={{ width: `${simResult.upsetPct}%` }}
                transition={{ duration: 0.3 }}
                className="h-full bg-[#F5B800]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono tabular-nums">
            <div className="rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 p-3">
              <div className="text-[10px] text-slate-500 dark:text-slate-400">
                Upset + Draw Resilience
              </div>
              <div className="text-xl font-black text-emerald-600 dark:text-[#2FC85D] mt-1">
                {(simResult.upsetPct + simResult.drawPct).toFixed(1)}%
              </div>
            </div>
            <div className="rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 p-3">
              <div className="text-[10px] text-slate-500 dark:text-slate-400">
                Modal Upset Scoreline
              </div>
              <div className="text-xl font-black text-amber-600 dark:text-[#F5B800] mt-1">
                {underdog.code} {simResult.bestUpsetScore}
              </div>
            </div>
            <div className="rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 p-3">
              <div className="text-[10px] text-slate-500 dark:text-slate-400">
                Simulated Sample
              </div>
              <div className="text-xl font-black text-slate-900 dark:text-white mt-1">
                1,000 Matches
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 p-3.5 text-xs text-slate-700 dark:text-slate-200">
            <strong className="text-slate-900 dark:text-white">Tactical Verdict:</strong>{' '}
            {simResult.keyBlueprint}. Adjusting {underdog.name}&apos;s sliders shifts upset odds in real time across 1,000 Poisson-sampled fixtures.
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 24. GOLDEN BOOT & SCORER TRAJECTORY LAB
 * ========================================================================== */
export const GoldenBootRaceLab: React.FC<{
  players: InternationalPlayer[];
  onSelectNation: (teamId: string) => void;
}> = ({ players, onSelectNation }) => {
  const attackers = useMemo(
    () =>
      players
        .filter((p) => p.position === 'FWD' || p.position === 'MID')
        .sort(
          (a, b) =>
            (b.cycle2026Goals ?? b.unlGoals) - (a.cycle2026Goals ?? a.unlGoals) ||
            b.internationalGoals - a.internationalGoals
        )
        .slice(0, 20),
    [players]
  );

  const [primaryId, setPrimaryId] = useState<string>(attackers[0]?.id ?? '');
  const [rivalId, setRivalId] = useState<string>(attackers[1]?.id ?? '');
  const [penaltyDuty, setPenaltyDuty] = useState<boolean>(true);
  const [knockoutRun, setKnockoutRun] = useState<boolean>(true);

  const primary = attackers.find((p) => p.id === primaryId) ?? attackers[0];
  const rival =
    attackers.find((p) => p.id === rivalId && p.id !== primary?.id) ??
    attackers[1] ??
    attackers[0];

  const contenders = useMemo(() => {
    return attackers.slice(0, 5).map((p, idx) => {
      const baseGoals = p.cycle2026Goals ?? Math.max(2, Math.round(p.unlGoals * 0.45 + 1));
      const ratePerMatch = Math.max(0.32, Math.min(1.18, baseGoals / 4 + (idx === 0 ? 0.08 : 0)));
      const bonus = (penaltyDuty && p.id === primary?.id ? 0.22 : 0) + (knockoutRun ? 0.14 : 0);
      const trajectory = [1, 2, 3, 4, 5, 6, 7, 8].map((step) => ({
        step,
        goals: Number(
          Math.max(
            baseGoals * (step / 4.2),
            step * (ratePerMatch + bonus * (step > 4 ? 1 : 0.4))
          ).toFixed(1)
        ),
      }));
      const color = ['#F5B800', '#38BDF8', '#22B14C', '#F04444', '#A855F7'][idx % 5];
      return {
        player: p,
        baseGoals,
        projectedTotal: trajectory[trajectory.length - 1].goals,
        trajectory,
        color,
      };
    });
  }, [attackers, penaltyDuty, knockoutRun, primary]);

  const d3Chart = useMemo(() => {
    const w = 560;
    const h = 250;
    const pad = { top: 20, right: 24, bottom: 32, left: 42 };
    const maxY = Math.max(
      8,
      d3.max(contenders, (c) => c.projectedTotal) ?? 10
    );
    const xScale = d3.scaleLinear().domain([1, 8]).range([pad.left, w - pad.right]);
    const yScale = d3.scaleLinear().domain([0, maxY + 1]).range([h - pad.bottom, pad.top]).nice();
    const lineGen = d3
      .line<{ step: number; goals: number }>()
      .x((d) => xScale(d.step))
      .y((d) => yScale(d.goals))
      .curve(d3.curveMonotoneX);
    return { w, h, pad, xScale, yScale, lineGen };
  }, [contenders]);

  if (!primary || !rival) return null;

  return (
    <div data-testid="golden-boot-lab" className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 border-b border-slate-200 dark:border-white/10 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-[#F5B800]" />
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              24. Golden Boot &amp; Scorer Trajectory Lab
            </h2>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            D3 cumulative goal-projection model across MD1–MD6 and Knockout Finals, plus head-to-head finisher duel.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => setPenaltyDuty((v) => !v)}
            className={`px-3 py-1.5 rounded-lg border font-semibold cursor-pointer transition-colors ${
              penaltyDuty
                ? 'bg-[#2B8CE5] text-white border-sky-400'
                : 'bg-slate-100 dark:bg-[#0a1024] border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-300'
            }`}
          >
            Penalty Duty (+0.22/m): {penaltyDuty ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            onClick={() => setKnockoutRun((v) => !v)}
            className={`px-3 py-1.5 rounded-lg border font-semibold cursor-pointer transition-colors ${
              knockoutRun
                ? 'bg-emerald-600 text-white border-emerald-400'
                : 'bg-slate-100 dark:bg-[#0a1024] border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-300'
            }`}
          >
            Finals Run (+2M): {knockoutRun ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* D3 Cumulative Scorer Race */}
        <div className="xl:col-span-7 rounded-2xl border border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-[#0a1024] p-4 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-900 dark:text-white">
              D3 Projected Cumulative Goals (MD1 → Final)
            </span>
            <span className="font-mono text-[10.5px] text-slate-500">
              Top 5 Tournament Contenders
            </span>
          </div>

          <svg viewBox={`0 0 ${d3Chart.w} ${d3Chart.h}`} className="w-full h-auto block">
            {d3Chart.yScale.ticks(5).map((tick) => {
              const y = d3Chart.yScale(tick);
              return (
                <g key={`gb-y-${tick}`}>
                  <line
                    x1={d3Chart.pad.left}
                    y1={y}
                    x2={d3Chart.w - d3Chart.pad.right}
                    y2={y}
                    stroke="var(--unl-svg-grid)"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={d3Chart.pad.left - 8}
                    y={y + 3}
                    textAnchor="end"
                    fill="var(--unl-svg-muted)"
                    fontSize="10"
                    fontFamily="monospace"
                  >
                    {tick}
                  </text>
                </g>
              );
            })}
            {[1, 2, 3, 4, 5, 6, 7, 8].map((step) => (
              <text
                key={`gb-x-${step}`}
                x={d3Chart.xScale(step)}
                y={d3Chart.h - 10}
                textAnchor="middle"
                fill="var(--unl-svg-muted)"
                fontSize="10"
                fontFamily="monospace"
              >
                {step <= 6 ? `MD${step}` : step === 7 ? 'SF' : 'FIN'}
              </text>
            ))}

            {contenders.map((c) => (
              <g key={c.player.id}>
                <path
                  d={d3Chart.lineGen(c.trajectory) ?? ''}
                  fill="none"
                  stroke={c.color}
                  strokeWidth={c.player.id === primary.id ? 3.4 : 2.1}
                  opacity={c.player.id === primary.id ? 1 : 0.78}
                />
                {c.trajectory.map((pt) => (
                  <circle
                    key={`${c.player.id}-${pt.step}`}
                    cx={d3Chart.xScale(pt.step)}
                    cy={d3Chart.yScale(pt.goals)}
                    r={pt.step === 8 ? 4.5 : 2.8}
                    fill={c.color}
                    stroke="#FFFFFF"
                    strokeWidth="1"
                  />
                ))}
              </g>
            ))}
          </svg>

          <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono">
            {contenders.map((c) => (
              <button
                key={`gb-leg-${c.player.id}`}
                type="button"
                onClick={() => setPrimaryId(c.player.id)}
                className={`inline-flex items-center gap-1.5 cursor-pointer ${
                  c.player.id === primary.id
                    ? 'font-bold text-slate-900 dark:text-white underline'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                <span>{c.player.name}</span>
                <span className="text-slate-400">({c.projectedTotal})</span>
              </button>
            ))}
          </div>
        </div>

        {/* Head-to-Head Finisher Duel */}
        <div className="xl:col-span-5 rounded-2xl border border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-[#0a1024] p-4 space-y-4">
          <div className="text-xs font-bold text-slate-900 dark:text-white">
            Head-to-Head Golden Boot Duel
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <select
              value={primary.id}
              onChange={(e) => setPrimaryId(e.target.value)}
              aria-label="Select primary striker"
              className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/15 text-xs text-slate-900 dark:text-white"
            >
              {attackers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.teamCode})
                </option>
              ))}
            </select>

            <select
              value={rival.id}
              onChange={(e) => setRivalId(e.target.value)}
              aria-label="Select rival striker"
              className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/15 text-xs text-slate-900 dark:text-white"
            >
              {attackers
                .filter((p) => p.id !== primary.id)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.teamCode})
                  </option>
                ))}
            </select>
          </div>

          <div className="space-y-3 text-xs">
            {[
              {
                label: 'Int’l Career Goals',
                a: primary.internationalGoals,
                b: rival.internationalGoals,
              },
              {
                label: 'UNL Goals',
                a: primary.unlGoals,
                b: rival.unlGoals,
              },
              {
                label: 'UNL Assists',
                a: primary.unlAssists,
                b: rival.unlAssists,
              },
              {
                label: 'Caps Experience',
                a: primary.caps,
                b: rival.caps,
              },
            ].map((row) => {
              const sum = Math.max(1, row.a + row.b);
              const pctA = Math.round((row.a / sum) * 100);
              return (
                <div key={row.label} className="space-y-1">
                  <div className="flex items-center justify-between font-mono text-[11px] tabular-nums">
                    <span className="font-bold text-amber-600 dark:text-[#F5B800]">{row.a}</span>
                    <span className="font-sans text-slate-500 dark:text-slate-400">{row.label}</span>
                    <span className="font-bold text-sky-600 dark:text-sky-300">{row.b}</span>
                  </div>
                  <div className="h-2 rounded-full overflow-hidden flex bg-slate-200 dark:bg-[#131d3b]">
                    <div className="h-full bg-[#F5B800]" style={{ width: `${pctA}%` }} />
                    <div className="h-full bg-[#38BDF8]" style={{ width: `${100 - pctA}%` }} />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => onSelectNation(primary.teamId)}
              className="p-2.5 rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 hover:border-amber-400 text-left cursor-pointer"
            >
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                <NationalFlag code={primary.teamCode} size="xs" />
                <span className="truncate">{primary.name}</span>
              </div>
              <div className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                {primary.club}
              </div>
            </button>

            <button
              type="button"
              onClick={() => onSelectNation(rival.teamId)}
              className="p-2.5 rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 hover:border-sky-400 text-left cursor-pointer"
            >
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                <NationalFlag code={rival.teamCode} size="xs" />
                <span className="truncate">{rival.name}</span>
              </div>
              <div className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                {rival.club}
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 25. STADIUM ATMOSPHERE & FORTRESS ANALYZER
 * ========================================================================== */
export const StadiumFortressLab: React.FC<{
  teams: NationalTeam[];
  onSelectNation: (teamId: string) => void;
}> = ({ teams, onSelectNation }) => {
  const [stadiumId, setStadiumId] = useState<string>(INTERNATIONAL_STADIUMS[0]?.id ?? '');
  const [visitorId, setVisitorId] = useState<string>('eng');

  const stadium: InternationalStadium =
    INTERNATIONAL_STADIUMS.find((s) => s.id === stadiumId) ?? INTERNATIONAL_STADIUMS[0];
  const hostTeam = teams.find((t) => t.id === stadium.teamId);
  const visitorTeam =
    teams.find((t) => t.id === visitorId && t.id !== stadium.teamId) ??
    teams.find((t) => t.id !== stadium.teamId) ??
    teams[0];
  const visitorStadium = INTERNATIONAL_STADIUMS.find((s) => s.teamId === visitorTeam.id);

  const fortressMetrics = useMemo(() => {
    const fillPct = Math.min(100, Math.round((stadium.avgAttendance / stadium.capacity) * 100));
    const decibelEst = Math.round(92 + (stadium.capacity / 82000) * 14 + (fillPct - 75) * 0.12);
    const travelKm = visitorStadium
      ? haversineKm(stadium.lat, stadium.lon, visitorStadium.lat, visitorStadium.lon)
      : 1150;
    const fortressScore = Math.min(
      98,
      Math.round(stadium.homeWinRatePct * 0.62 + fillPct * 0.25 + (decibelEst - 90) * 0.85)
    );
    const homeXgBoost = Number(
      (0.14 + (fortressScore - 60) * 0.0045 + Math.min(0.14, travelKm / 18000)).toFixed(2)
    );
    return { fillPct, decibelEst, travelKm, fortressScore, homeXgBoost };
  }, [stadium, visitorStadium]);

  const topFortresses = useMemo(
    () =>
      [...INTERNATIONAL_STADIUMS]
        .sort((a, b) => b.homeWinRatePct - a.homeWinRatePct || b.capacity - a.capacity)
        .slice(0, 8),
    []
  );

  return (
    <div data-testid="stadium-fortress-lab" className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 border-b border-slate-200 dark:border-white/10 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-sky-500" />
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              25. Stadium Atmosphere &amp; Fortress Analyzer
            </h2>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            Inspect crowd fill rates, estimated acoustic pressure, weather &amp; pitch telemetry, and visitor flight-distance xG swing across UEFA venues.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left: Stadium & Visitor Controls + Fortress Index */}
        <div className="xl:col-span-7 rounded-2xl border border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-[#0a1024] p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1 text-xs">
              <span className="font-semibold text-slate-600 dark:text-slate-300 block">
                Host Venue
              </span>
              <select
                value={stadium.id}
                onChange={(e) => setStadiumId(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/15 text-xs text-slate-900 dark:text-white"
              >
                {INTERNATIONAL_STADIUMS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.country})
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-xs">
              <span className="font-semibold text-slate-600 dark:text-slate-300 block">
                Visiting Nation
              </span>
              <select
                value={visitorTeam.id}
                onChange={(e) => setVisitorId(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/15 text-xs text-slate-900 dark:text-white"
              >
                {teams
                  .filter((t) => t.id !== stadium.teamId)
                  .sort((a, b) => a.name.localeCompare(b.name))
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.code})
                    </option>
                  ))}
              </select>
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2.5">
              <NationalFlag code={stadium.teamCode} shape="diamond" size="md" />
              <div>
                <div className="text-base font-bold text-slate-900 dark:text-white">
                  {stadium.name}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>
                    {stadium.city}, {stadium.country} · Cap {stadium.capacity.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            <div className="text-right font-mono tabular-nums">
              <div className="text-[10px] text-slate-500 dark:text-slate-400">FORTRESS SCORE</div>
              <div className="text-2xl font-black text-emerald-600 dark:text-[#2FC85D]">
                {fortressMetrics.fortressScore}/100
              </div>
            </div>
          </div>

          {/* Animated Fortress Gauges */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs tabular-nums">
            <div className="rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 p-3">
              <div className="text-[10px] text-slate-500 dark:text-slate-400">Home Win Rate</div>
              <div className="text-lg font-black text-slate-900 dark:text-white mt-0.5">
                {stadium.homeWinRatePct}%
              </div>
            </div>
            <div className="rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 p-3">
              <div className="text-[10px] text-slate-500 dark:text-slate-400">Acoustic Peak</div>
              <div className="text-lg font-black text-amber-600 dark:text-[#F5B800] mt-0.5">
                {fortressMetrics.decibelEst} dB
              </div>
            </div>
            <div className="rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 p-3">
              <div className="text-[10px] text-slate-500 dark:text-slate-400">Visitor Flight</div>
              <div className="text-lg font-black text-sky-600 dark:text-sky-300 mt-0.5">
                {fortressMetrics.travelKm.toLocaleString()} km
              </div>
            </div>
            <div className="rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 p-3">
              <div className="text-[10px] text-slate-500 dark:text-slate-400">Home xG Swing</div>
              <div className="text-lg font-black text-emerald-600 dark:text-[#2FC85D] mt-0.5">
                +{fortressMetrics.homeXgBoost}
              </div>
            </div>
          </div>

          {/* Weather & Pitch Profile */}
          <div className="rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-slate-700 dark:text-slate-200">
              <Wind className="w-4 h-4 text-sky-500" />
              <span>
                {stadium.weatherSim.condition} · {stadium.weatherSim.temperatureC}°C · Wind {stadium.weatherSim.windKmh} km/h · Surface: {stadium.weatherSim.pitchCondition}
              </span>
            </div>
            {hostTeam && (
              <button
                type="button"
                onClick={() => onSelectNation(hostTeam.id)}
                className="text-blue-600 dark:text-sky-300 font-semibold hover:underline cursor-pointer"
              >
                Inspect {hostTeam.name} →
              </button>
            )}
          </div>
        </div>

        {/* Right: Top 8 UEFA Fortress Arenas */}
        <div className="xl:col-span-5 rounded-2xl border border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-[#0a1024] p-4 space-y-3">
          <div className="text-xs font-bold text-slate-900 dark:text-white">
            Top 8 UEFA Home Fortress Arenas (Click to Load)
          </div>
          <div className="space-y-2">
            {topFortresses.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setStadiumId(s.id)}
                className={`w-full text-left p-2.5 rounded-xl border transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                  s.id === stadium.id
                    ? 'bg-sky-50 dark:bg-sky-500/15 border-blue-500 dark:border-sky-400'
                    : 'bg-white dark:bg-[#101835] border-slate-200 dark:border-white/10 hover:border-sky-400'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="font-mono text-[11px] text-slate-400 w-4">#{idx + 1}</span>
                  <NationalFlag code={s.teamCode} size="xs" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {s.name}
                    </div>
                    <div className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                      {s.city} · {s.capacity.toLocaleString()} cap
                    </div>
                  </div>
                </div>
                <span className="font-mono text-xs font-bold text-emerald-600 dark:text-[#2FC85D] tabular-nums shrink-0">
                  {s.homeWinRatePct}% Win
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 26. TACTICAL STYLE CLASH RADAR (D3 6-AXIS POLAR OVERLAY)
 * ========================================================================== */
const RADAR_AXES: Array<{ key: keyof NationalTeam['tactical']; label: string }> = [
  { key: 'attack', label: 'Attack' },
  { key: 'midfield', label: 'Midfield' },
  { key: 'possession', label: 'Possession' },
  { key: 'pressing', label: 'Pressing' },
  { key: 'defense', label: 'Defense' },
  { key: 'setPieces', label: 'Set Pieces' },
];

export const TacticalClashRadar: React.FC<{
  teams: NationalTeam[];
  onSelectNation: (teamId: string) => void;
}> = ({ teams, onSelectNation }) => {
  const [teamAId, setTeamAId] = useState<string>('esp');
  const [teamBId, setTeamBId] = useState<string>('fra');

  const teamA = teams.find((t) => t.id === teamAId) ?? teams[0];
  const teamB =
    teams.find((t) => t.id === teamBId && t.id !== teamA.id) ??
    teams.find((t) => t.id !== teamA.id) ??
    teams[1];

  const colorA = getNationalTeamColors(teamA.id).chart || '#2B8CE5';
  const colorB = getNationalTeamColors(teamB.id).chart || '#F5B800';

  const radarGeometry = useMemo(() => {
    const cx = 160;
    const cy = 150;
    const maxR = 104;
    const scale = d3.scaleLinear().domain([35, 100]).range([12, maxR]);

    const buildPolygon = (team: NationalTeam) => {
      const pts = RADAR_AXES.map((ax, i) => {
        const angle = -Math.PI / 2 + (i * 2 * Math.PI) / RADAR_AXES.length;
        const r = scale(team.tactical[ax.key]);
        return [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r] as [number, number];
      });
      return pts.map((p) => p.join(',')).join(' ');
    };

    const rings = [50, 65, 80, 95].map((val) => {
      const r = scale(val);
      const pts = RADAR_AXES.map((_, i) => {
        const angle = -Math.PI / 2 + (i * 2 * Math.PI) / RADAR_AXES.length;
        return `${cx + Math.cos(angle) * r},${cy + Math.sin(angle) * r}`;
      });
      return { val, points: pts.join(' ') };
    });

    const axisCoords = RADAR_AXES.map((ax, i) => {
      const angle = -Math.PI / 2 + (i * 2 * Math.PI) / RADAR_AXES.length;
      return {
        ...ax,
        x2: cx + Math.cos(angle) * maxR,
        y2: cy + Math.sin(angle) * maxR,
        lx: cx + Math.cos(angle) * (maxR + 22),
        ly: cy + Math.sin(angle) * (maxR + 22),
      };
    });

    return {
      cx,
      cy,
      rings,
      axisCoords,
      polyA: buildPolygon(teamA),
      polyB: buildPolygon(teamB),
    };
  }, [teamA, teamB]);

  const battlegrounds = useMemo(
    () => [
      {
        label: 'Midfield Territory Control',
        diff: Math.round(
          (teamA.tactical.midfield + teamA.tactical.possession) / 2 -
            (teamB.tactical.midfield + teamB.tactical.possession) / 2
        ),
      },
      {
        label: 'Pressing & Counter-Press Intensity',
        diff: teamA.tactical.pressing - teamB.tactical.pressing,
      },
      {
        label: 'Box Defense vs Final-Third Threat',
        diff: teamA.tactical.defense - teamB.tactical.attack,
      },
      {
        label: 'Dead-Ball & Set-Piece Leverage',
        diff: teamA.tactical.setPieces - teamB.tactical.setPieces,
      },
    ],
    [teamA, teamB]
  );

  return (
    <div data-testid="tactical-clash-radar" className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 border-b border-slate-200 dark:border-white/10 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Radar className="w-5 h-5 text-emerald-500" />
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              26. Tactical Style Clash Radar (D3 6-Axis Overlay)
            </h2>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            Overlay any two UEFA nations across six tactical dimensions to diagnose midfield control, pressing gaps, and set-piece edges.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={teamA.id}
            onChange={(e) => setTeamAId(e.target.value)}
            aria-label="Select Nation A for radar"
            className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/15 text-xs text-slate-900 dark:text-white"
          >
            {[...teams]
              .sort((a, b) => a.name.localeCompare(b.name))
              .map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.formation})
                </option>
              ))}
          </select>

          <button
            type="button"
            onClick={() => {
              const prevA = teamA.id;
              setTeamAId(teamB.id);
              setTeamBId(prevA);
            }}
            aria-label="Swap teams"
            className="p-2 rounded-lg bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-200 hover:border-sky-400 cursor-pointer"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
          </button>

          <select
            value={teamB.id}
            onChange={(e) => setTeamBId(e.target.value)}
            aria-label="Select Nation B for radar"
            className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/15 text-xs text-slate-900 dark:text-white"
          >
            {[...teams]
              .filter((t) => t.id !== teamA.id)
              .sort((a, b) => a.name.localeCompare(b.name))
              .map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.formation})
                </option>
              ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-center">
        {/* D3 Radial Polygon SVG */}
        <div className="xl:col-span-6 rounded-2xl border border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-[#0a1024] p-4 flex flex-col items-center">
          <svg viewBox="0 0 320 300" className="w-full max-w-[360px] h-auto select-none">
            {radarGeometry.rings.map((ring) => (
              <polygon
                key={ring.val}
                points={ring.points}
                fill="none"
                stroke="var(--unl-svg-grid)"
                strokeDasharray="3 3"
              />
            ))}
            {radarGeometry.axisCoords.map((ax) => (
              <g key={ax.key}>
                <line
                  x1={radarGeometry.cx}
                  y1={radarGeometry.cy}
                  x2={ax.x2}
                  y2={ax.y2}
                  stroke="var(--unl-svg-grid)"
                />
                <text
                  x={ax.lx}
                  y={ax.ly + 3}
                  textAnchor="middle"
                  fill="var(--unl-svg-muted)"
                  fontSize="10"
                  fontWeight="700"
                >
                  {ax.label}
                </text>
              </g>
            ))}
            <polygon
              points={radarGeometry.polyA}
              fill={colorA}
              fillOpacity={0.28}
              stroke={colorA}
              strokeWidth="2.4"
            />
            <polygon
              points={radarGeometry.polyB}
              fill={colorB}
              fillOpacity={0.25}
              stroke={colorB}
              strokeWidth="2.4"
              strokeDasharray="5 3"
            />
          </svg>

          <div className="flex flex-wrap items-center justify-center gap-5 text-xs mt-1">
            <button
              type="button"
              onClick={() => onSelectNation(teamA.id)}
              className="inline-flex items-center gap-2 font-bold text-slate-900 dark:text-white hover:underline cursor-pointer"
            >
              <span className="w-3 h-3 rounded-sm" style={{ backgroundColor: colorA }} />
              <NationalFlag code={teamA.code} size="xs" />
              <span>{teamA.name}</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectNation(teamB.id)}
              className="inline-flex items-center gap-2 font-bold text-slate-900 dark:text-white hover:underline cursor-pointer"
            >
              <span className="w-3 h-3 rounded-sm" style={{ backgroundColor: colorB }} />
              <NationalFlag code={teamB.code} size="xs" />
              <span>{teamB.name}</span>
            </button>
          </div>
        </div>

        {/* Right: Tactical Battleground Diagnostics */}
        <div className="xl:col-span-6 rounded-2xl border border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-[#0a1024] p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 p-3">
              <div className="font-bold text-slate-900 dark:text-white">{teamA.name}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {teamA.formation} · {teamA.playingStyle}
              </div>
            </div>
            <div className="rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 p-3">
              <div className="font-bold text-slate-900 dark:text-white">{teamB.name}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {teamB.formation} · {teamB.playingStyle}
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {battlegrounds.map((bg) => {
              const absPct = Math.min(48, Math.abs(bg.diff) * 1.9);
              const favorsA = bg.diff >= 0;
              return (
                <div key={bg.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      {bg.label}
                    </span>
                    <span className="font-mono text-[11px] font-bold text-slate-900 dark:text-white tabular-nums">
                      {bg.diff === 0
                        ? 'Even (0)'
                        : favorsA
                        ? `${teamA.code} +${bg.diff}`
                        : `${teamB.code} +${Math.abs(bg.diff)}`}
                    </span>
                  </div>
                  <div className="relative h-2.5 rounded-full bg-slate-200 dark:bg-[#131d3b] overflow-hidden">
                    <div className="absolute left-1/2 top-0 bottom-0 w-px bg-slate-400/60" />
                    <motion.div
                      animate={{
                        width: `${absPct}%`,
                        left: favorsA ? `${50 - absPct}%` : '50%',
                      }}
                      transition={{ duration: 0.3 }}
                      className="absolute top-0 bottom-0 rounded-full"
                      style={{ backgroundColor: favorsA ? colorA : colorB }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 27. BLIND STAT DETECTIVE (VISUALIZED SCOUT DEDUCTION GAME)
 * ========================================================================== */
interface DetectiveGuessAttempt {
  team: NationalTeam;
  sameLeague: boolean;
  eloDiff: number;
  rankDiff: number;
  distanceKm: number | null;
}

const DETECTIVE_STORAGE_KEY = 'unl_2026_blind_detective_stats_v1';

interface StoredDetectiveStats {
  score: number;
  streak: number;
  bestStreak: number;
  roundsPlayed: number;
  roundsCorrect: number;
  solvedCaseIds: string[];
}

function loadDetectiveStats(): StoredDetectiveStats {
  if (typeof window === 'undefined') {
    return {
      score: 0,
      streak: 0,
      bestStreak: 0,
      roundsPlayed: 0,
      roundsCorrect: 0,
      solvedCaseIds: [],
    };
  }
  try {
    const raw = window.localStorage.getItem(DETECTIVE_STORAGE_KEY);
    if (!raw) {
      return {
        score: 0,
        streak: 0,
        bestStreak: 0,
        roundsPlayed: 0,
        roundsCorrect: 0,
        solvedCaseIds: [],
      };
    }
    const parsed = JSON.parse(raw) as Partial<StoredDetectiveStats>;
    return {
      score: typeof parsed.score === 'number' && parsed.score >= 0 ? parsed.score : 0,
      streak: typeof parsed.streak === 'number' && parsed.streak >= 0 ? parsed.streak : 0,
      bestStreak:
        typeof parsed.bestStreak === 'number' && parsed.bestStreak >= 0 ? parsed.bestStreak : 0,
      roundsPlayed:
        typeof parsed.roundsPlayed === 'number' && parsed.roundsPlayed >= 0
          ? parsed.roundsPlayed
          : 0,
      roundsCorrect:
        typeof parsed.roundsCorrect === 'number' && parsed.roundsCorrect >= 0
          ? parsed.roundsCorrect
          : 0,
      solvedCaseIds: Array.isArray(parsed.solvedCaseIds)
        ? parsed.solvedCaseIds.filter((id): id is string => typeof id === 'string')
        : [],
    };
  } catch {
    return {
      score: 0,
      streak: 0,
      bestStreak: 0,
      roundsPlayed: 0,
      roundsCorrect: 0,
      solvedCaseIds: [],
    };
  }
}

interface DetectiveMetricCard {
  id: string;
  archetypes: DetectiveCaseArchetype[];
  label: string;
  primaryValue: string;
  secondaryDetail: string;
  badgeText?: string;
  accentClass: string;
}

export const BlindStatDetective: React.FC<{
  teams: NationalTeam[];
  fixtures: FixtureMatch[];
  standings: Record<GroupId, GroupStandingRow[]>;
  players?: InternationalPlayer[];
  onSelectNation: (teamId: string) => void;
}> = ({ teams, fixtures, standings, players = INTERNATIONAL_PLAYERS, onSelectNation }) => {
  const [initialStats] = useState<StoredDetectiveStats>(() => loadDetectiveStats());
  const [playMode, setPlayMode] = useState<'cases40' | 'endless'>('cases40');
  const [activeCaseIdx, setActiveCaseIdx] = useState<number>(() => {
    const firstUnsolved = DETECTIVE_CASES.findIndex(
      (c) => !initialStats.solvedCaseIds.includes(c.id)
    );
    return firstUnsolved >= 0 ? firstUnsolved : 0;
  });
  const [caseBrowserOpen, setCaseBrowserOpen] = useState<boolean>(false);
  const [caseArchetypeFilter, setCaseArchetypeFilter] = useState<
    'ALL' | DetectiveCaseArchetype
  >('ALL');
  const [caseSolvedFilter, setCaseSolvedFilter] = useState<'ALL' | 'UNSOLVED' | 'SOLVED'>('ALL');
  const [poolMode, setPoolMode] = useState<'top28' | 'all54'>('all54');
  const [leagueFilter, setLeagueFilter] = useState<'ALL' | 'A' | 'B' | 'C' | 'D'>('ALL');
  const [roundIdx, setRoundIdx] = useState<number>(() => Math.floor(Math.random() * 9000) + 1);
  const [metricSeed, setMetricSeed] = useState<number>(() => Math.floor(Math.random() * 9000) + 101);
  const [customTargetId, setCustomTargetId] = useState<string>('');
  const [cluesRevealed, setCluesRevealed] = useState<number>(2);
  const [guessFilter, setGuessFilter] = useState<string>('');
  const [hoveredCandidateId, setHoveredCandidateId] = useState<string | null>(null);
  const [eliminatedIds, setEliminatedIds] = useState<string[]>([]);
  const [attempts, setAttempts] = useState<DetectiveGuessAttempt[]>([]);
  const [usedFiftyFifty, setUsedFiftyFifty] = useState<boolean>(false);
  const [status, setStatus] = useState<'playing' | 'won' | 'lost'>('playing');
  const [score, setScore] = useState<number>(initialStats.score);
  const [streak, setStreak] = useState<number>(initialStats.streak);
  const [bestStreak, setBestStreak] = useState<number>(initialStats.bestStreak);
  const [roundsPlayed, setRoundsPlayed] = useState<number>(initialStats.roundsPlayed);
  const [roundsCorrect, setRoundsCorrect] = useState<number>(initialStats.roundsCorrect);
  const [solvedCaseIds, setSolvedCaseIds] = useState<string[]>(initialStats.solvedCaseIds);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const payload: StoredDetectiveStats = {
        score,
        streak,
        bestStreak,
        roundsPlayed,
        roundsCorrect,
        solvedCaseIds,
      };
      window.localStorage.setItem(DETECTIVE_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }, [score, streak, bestStreak, roundsPlayed, roundsCorrect, solvedCaseIds]);

  const activeCase: DetectiveCaseDefinition | null =
    playMode === 'cases40'
      ? DETECTIVE_CASES[activeCaseIdx] ?? DETECTIVE_CASES[0]
      : null;

  const activeArchetype: DetectiveCaseArchetype = activeCase?.archetype ?? 'tactical_dna';
  const maxLives = activeCase ? activeCase.maxScans : 3;
  const livesLeft = Math.max(0, maxLives - attempts.length);
  const accuracyPct =
    roundsPlayed > 0 ? Math.round((roundsCorrect / roundsPlayed) * 100) : null;

  const seasonalStatsByTeam = useMemo(() => {
    const map = new Map<
      string,
      {
        played: number;
        won: number;
        drawn: number;
        lost: number;
        goalsFor: number;
        goalsAgainst: number;
        goalDifference: number;
        cleanSheets: number;
        points: number;
        homeRecord: string;
        awayRecord: string;
        yellowCards: number;
        redCards: number;
        xgFor: number;
        xgAgainst: number;
        avgPossession: number;
        shotsTotal: number;
        disciplineLabel: string;
        form: string[];
      }
    >();

    const rowByTeam = new Map<string, GroupStandingRow>();
    Object.values(standings)
      .flat()
      .forEach((r) => rowByTeam.set(r.team.id, r));

    const matchAggByTeam = new Map<
      string,
      {
        yellow: number;
        red: number;
        xgFor: number;
        xgAgainst: number;
        possSum: number;
        possCount: number;
        shots: number;
      }
    >();

    fixtures.forEach((f) => {
      if (f.status !== 'finished') return;
      const homeAgg = matchAggByTeam.get(f.homeTeamId) ?? {
        yellow: 0,
        red: 0,
        xgFor: 0,
        xgAgainst: 0,
        possSum: 0,
        possCount: 0,
        shots: 0,
      };
      homeAgg.yellow += f.stats?.homeYellowCards ?? 0;
      homeAgg.red += f.stats?.homeRedCards ?? 0;
      homeAgg.xgFor += f.stats?.homeXg ?? (f.homeScore ?? 0) * 0.92;
      homeAgg.xgAgainst += f.stats?.awayXg ?? (f.awayScore ?? 0) * 0.92;
      if (f.stats?.homePossession) {
        homeAgg.possSum += f.stats.homePossession;
        homeAgg.possCount += 1;
      }
      homeAgg.shots += f.stats?.homeShots ?? 0;
      matchAggByTeam.set(f.homeTeamId, homeAgg);

      const awayAgg = matchAggByTeam.get(f.awayTeamId) ?? {
        yellow: 0,
        red: 0,
        xgFor: 0,
        xgAgainst: 0,
        possSum: 0,
        possCount: 0,
        shots: 0,
      };
      awayAgg.yellow += f.stats?.awayYellowCards ?? 0;
      awayAgg.red += f.stats?.awayRedCards ?? 0;
      awayAgg.xgFor += f.stats?.awayXg ?? (f.awayScore ?? 0) * 0.92;
      awayAgg.xgAgainst += f.stats?.homeXg ?? (f.homeScore ?? 0) * 0.92;
      if (f.stats?.awayPossession) {
        awayAgg.possSum += f.stats.awayPossession;
        awayAgg.possCount += 1;
      }
      awayAgg.shots += f.stats?.awayShots ?? 0;
      matchAggByTeam.set(f.awayTeamId, awayAgg);
    });

    teams.forEach((t) => {
      const row = rowByTeam.get(t.id);
      const agg = matchAggByTeam.get(t.id) ?? {
        yellow: 0,
        red: 0,
        xgFor: 0,
        xgAgainst: 0,
        possSum: 0,
        possCount: 0,
        shots: 0,
      };
      const disciplineScore = agg.yellow + agg.red * 3;
      const disciplineLabel =
        disciplineScore <= 8
          ? 'Clean & Disciplined'
          : disciplineScore <= 13
            ? 'Balanced Tempo'
            : 'High-Contact Unit';

      map.set(t.id, {
        played: row?.played ?? 0,
        won: row?.won ?? 0,
        drawn: row?.drawn ?? 0,
        lost: row?.lost ?? 0,
        goalsFor: row?.goalsFor ?? 0,
        goalsAgainst: row?.goalsAgainst ?? 0,
        goalDifference: row?.goalDifference ?? 0,
        cleanSheets: row?.cleanSheets ?? 0,
        points: row?.points ?? 0,
        homeRecord: row?.homeRecord ?? '0-0-0',
        awayRecord: row?.awayRecord ?? '0-0-0',
        yellowCards: agg.yellow,
        redCards: agg.red,
        xgFor: Number(agg.xgFor.toFixed(1)),
        xgAgainst: Number(agg.xgAgainst.toFixed(1)),
        avgPossession:
          agg.possCount > 0 ? Math.round(agg.possSum / agg.possCount) : t.tactical.possession,
        shotsTotal: agg.shots,
        disciplineLabel,
        form: row?.form ?? [],
      });
    });

    return map;
  }, [teams, fixtures, standings]);

  const candidatePool = useMemo(() => {
    const filtered =
      playMode === 'endless' && poolMode === 'top28' && !customTargetId
        ? teams.filter((t) => t.league === 'A' || t.league === 'B')
        : teams;
    return [...filtered].sort((a, b) => a.name.localeCompare(b.name));
  }, [teams, playMode, poolMode, customTargetId]);

  const targetTeam = useMemo(() => {
    if (playMode === 'cases40' && activeCase) {
      return teams.find((t) => t.id === activeCase.targetTeamId) ?? teams[0];
    }
    if (customTargetId) {
      const custom = teams.find((t) => t.id === customTargetId);
      if (custom) return custom;
    }
    const rng = createSeededRng(7331 + roundIdx * 97 + (poolMode === 'all54' ? 401 : 0));
    const index = Math.floor(rng() * candidatePool.length);
    return candidatePool[index] ?? teams[0];
  }, [playMode, activeCase, candidatePool, roundIdx, poolMode, teams, customTargetId]);

  const targetSeasonal = seasonalStatsByTeam.get(targetTeam.id) ?? {
    played: 0,
    won: 0,
    drawn: 0,
    lost: 0,
    goalsFor: 0,
    goalsAgainst: 0,
    goalDifference: 0,
    cleanSheets: 0,
    points: 0,
    homeRecord: '0-0-0',
    awayRecord: '0-0-0',
    yellowCards: 0,
    redCards: 0,
    xgFor: 0,
    xgAgainst: 0,
    avgPossession: targetTeam.tactical.possession,
    shotsTotal: 0,
    disciplineLabel: 'Balanced Tempo',
    form: [],
  };

  const targetStadium = INTERNATIONAL_STADIUMS.find((s) => s.id === targetTeam.homeStadiumId);
  const targetColors = getNationalTeamColors(targetTeam.id);
  const targetValuation = useMemo(() => buildEstimatedSquadValuation(targetTeam), [targetTeam]);
  const targetGoalTiming = useMemo(() => getGoalTimingDistribution(targetTeam), [targetTeam]);
  const targetPlayers = useMemo(
    () => players.filter((p) => p.teamId === targetTeam.id),
    [players, targetTeam.id]
  );
  const topScorer = useMemo(
    () =>
      [...targetPlayers].sort(
        (a, b) => b.internationalGoals - a.internationalGoals || b.caps - a.caps
      )[0] ?? null,
    [targetPlayers]
  );
  const mostCapped = useMemo(
    () => [...targetPlayers].sort((a, b) => b.caps - a.caps)[0] ?? null,
    [targetPlayers]
  );

  const hoveredCandidate = hoveredCandidateId
    ? candidatePool.find((t) => t.id === hoveredCandidateId) ?? null
    : null;

  // Randomized blind telemetry deck tailored to the active case archetype
  const randomizedMetrics = useMemo<DetectiveMetricCard[]>(() => {
    const csRate =
      targetSeasonal.played > 0
        ? Math.round((targetSeasonal.cleanSheets / targetSeasonal.played) * 100)
        : 0;
    const xgDelta = Number((targetSeasonal.goalsFor - targetSeasonal.xgFor).toFixed(1));
    const ppg =
      targetSeasonal.played > 0
        ? (targetSeasonal.points / targetSeasonal.played).toFixed(2)
        : '0.00';
    const fillPct = targetStadium
      ? Math.min(100, Math.round((targetStadium.avgAttendance / targetStadium.capacity) * 100))
      : 82;
    const acousticDb = targetStadium
      ? Math.round(92 + (targetStadium.capacity / 82000) * 14 + (fillPct - 75) * 0.12)
      : 98;
    const lateWindow = targetGoalTiming[targetGoalTiming.length - 1];
    const rankDelta = targetTeam.fifaRank - targetTeam.unlRank;

    const allMetrics: DetectiveMetricCard[] = [
      {
        id: 'goals',
        archetypes: ['tactical_dna', 'match_telemetry', 'blitz_hardcore'],
        label: 'Seasonal Goal Output',
        primaryValue: `${targetSeasonal.goalsFor} GF · ${targetSeasonal.goalsAgainst} GA`,
        secondaryDetail: `Goal Diff ${targetSeasonal.goalDifference >= 0 ? `+${targetSeasonal.goalDifference}` : targetSeasonal.goalDifference} in ${targetSeasonal.played} MP`,
        badgeText: `${targetSeasonal.points} PTS`,
        accentClass: 'text-emerald-600 dark:text-[#2FC85D]',
      },
      {
        id: 'cleansheets',
        archetypes: ['match_telemetry', 'fortress_weather'],
        label: 'Clean Sheets & Record',
        primaryValue: `${targetSeasonal.cleanSheets} Clean Sheets`,
        secondaryDetail: `Record ${targetSeasonal.won}W-${targetSeasonal.drawn}D-${targetSeasonal.lost}L`,
        badgeText: `${csRate}% CS`,
        accentClass: 'text-sky-600 dark:text-sky-300',
      },
      {
        id: 'homeaway',
        archetypes: ['match_telemetry', 'fortress_weather'],
        label: 'Home vs Away Split',
        primaryValue: `H ${targetSeasonal.homeRecord} · A ${targetSeasonal.awayRecord}`,
        secondaryDetail: `Form string: ${targetSeasonal.form.join('') || 'N/A'}`,
        badgeText: `${ppg} PPG`,
        accentClass: 'text-amber-600 dark:text-[#F5B800]',
      },
      {
        id: 'discipline',
        archetypes: ['match_telemetry', 'tactical_dna'],
        label: 'Disciplinary Telemetry',
        primaryValue: `${targetSeasonal.yellowCards} Yellow · ${targetSeasonal.redCards} Red`,
        secondaryDetail: `Profile: ${targetSeasonal.disciplineLabel}`,
        badgeText: `${targetSeasonal.yellowCards + targetSeasonal.redCards} CARDS`,
        accentClass: 'text-amber-600 dark:text-[#F5B800]',
      },
      {
        id: 'xg',
        archetypes: ['match_telemetry', 'tactical_dna'],
        label: 'Expected Goals (xG) Balance',
        primaryValue: `${targetSeasonal.xgFor} xG · ${targetSeasonal.xgAgainst} xGA`,
        secondaryDetail: `Finishing delta ${xgDelta >= 0 ? `+${xgDelta}` : xgDelta} vs xG`,
        badgeText: `${ppg} PPG`,
        accentClass: 'text-sky-600 dark:text-sky-300',
      },
      {
        id: 'latedrama',
        archetypes: ['match_telemetry', 'blitz_hardcore'],
        label: 'Late-Goal Window (76–90+)',
        primaryValue: `${lateWindow?.goalsScoredPct ?? 20}% Late Share`,
        secondaryDetail: `Conceded share ${lateWindow?.goalsConcededPct ?? 16}% in final 15 mins`,
        badgeText: `DRAMA ${lateWindow?.lateDramaIndex ?? 45}`,
        accentClass: 'text-amber-600 dark:text-[#F5B800]',
      },
      {
        id: 'tactical',
        archetypes: ['tactical_dna', 'unl_heritage', 'blitz_hardcore'],
        label: 'System & Manager Record',
        primaryValue: `${targetTeam.formation} Shape`,
        secondaryDetail: `Boss Win Rate ${targetTeam.managerWinPct}% · Appointed ${targetTeam.managerAppointed}`,
        badgeText: `MGR ${targetTeam.managerWinPct}%`,
        accentClass: 'text-amber-600 dark:text-[#F5B800]',
      },
      {
        id: 'rankings',
        archetypes: ['unl_heritage', 'blitz_hardcore'],
        label: 'Elo & Seeding Band',
        primaryValue: `Elo ${targetTeam.eloRating}`,
        secondaryDetail: `FIFA #${targetTeam.fifaRank} · UNL Seed #${targetTeam.unlRank}`,
        badgeText: `TIER ${targetTeam.league}`,
        accentClass: 'text-emerald-600 dark:text-[#2FC85D]',
      },
      {
        id: 'rankdelta',
        archetypes: ['unl_heritage', 'squad_stars'],
        label: 'FIFA vs UNL Seed Gap',
        primaryValue: `${rankDelta >= 0 ? `+${rankDelta}` : rankDelta} Rank Delta`,
        secondaryDetail: `All-Time: ${targetTeam.allTimeUnlRecord}`,
        badgeText: `UNL #${targetTeam.unlRank}`,
        accentClass: 'text-sky-600 dark:text-sky-300',
      },
      {
        id: 'possession',
        archetypes: ['tactical_dna', 'match_telemetry'],
        label: 'Possession & Press Index',
        primaryValue: `${targetSeasonal.avgPossession}% Avg Poss`,
        secondaryDetail: `Pressing ${targetTeam.tactical.pressing}/99 · ${targetSeasonal.shotsTotal} total shots`,
        badgeText: `PRESS ${targetTeam.tactical.pressing}`,
        accentClass: 'text-sky-600 dark:text-sky-300',
      },
      {
        id: 'attdef',
        archetypes: ['tactical_dna', 'blitz_hardcore'],
        label: 'Attack vs Defense Split',
        primaryValue: `ATT ${targetTeam.tactical.attack} · DEF ${targetTeam.tactical.defense}`,
        secondaryDetail: `Midfield ${targetTeam.tactical.midfield}/99 · Set Pieces ${targetTeam.tactical.setPieces}/99`,
        badgeText: `SP ${targetTeam.tactical.setPieces}`,
        accentClass: 'text-amber-600 dark:text-[#F5B800]',
      },
      {
        id: 'venue',
        archetypes: ['fortress_weather', 'blitz_hardcore'],
        label: 'Home Fortress Scale',
        primaryValue: targetStadium ? `${targetStadium.capacity.toLocaleString()} Seats` : 'UEFA Cat 4 Arena',
        secondaryDetail: targetStadium
          ? `Home Win ${targetStadium.homeWinRatePct}% · ${targetStadium.goalsPerMatch} G/M`
          : `League ${targetTeam.league} Host Venue`,
        badgeText: targetStadium ? `${targetStadium.homeWinRatePct}% WIN` : 'HOME',
        accentClass: 'text-emerald-600 dark:text-[#2FC85D]',
      },
      {
        id: 'acoustics',
        archetypes: ['fortress_weather'],
        label: 'Stadium Acoustics & Fill',
        primaryValue: `${acousticDb} dB Peak · ${fillPct}% Fill`,
        secondaryDetail: targetStadium
          ? `Opened ${targetStadium.opened} · Avg Crowd ${targetStadium.avgAttendance.toLocaleString()}`
          : 'International Ground',
        badgeText: `${acousticDb} dB`,
        accentClass: 'text-amber-600 dark:text-[#F5B800]',
      },
      {
        id: 'weather',
        archetypes: ['fortress_weather'],
        label: 'Matchday Weather & Pitch',
        primaryValue: targetStadium
          ? `${targetStadium.weatherSim.condition} · ${targetStadium.weatherSim.temperatureC}°C`
          : 'Crisp Night · 12°C',
        secondaryDetail: targetStadium
          ? `Wind ${targetStadium.weatherSim.windKmh} km/h · Surface: ${targetStadium.weatherSim.pitchCondition}`
          : 'Category 4 Hybrid Turf',
        badgeText: targetStadium ? `${targetStadium.weatherSim.windKmh} KMH` : 'TURF',
        accentClass: 'text-sky-600 dark:text-sky-300',
      },
      {
        id: 'valuation',
        archetypes: ['squad_stars', 'unl_heritage'],
        label: 'Squad Valuation (Model Est.)',
        primaryValue: `€${targetValuation.estimatedSquadValueM}M Est.`,
        secondaryDetail: `Top Asset Est. €${targetValuation.topAssetValueM}M · League ${targetTeam.league}`,
        badgeText: `€${targetValuation.estimatedSquadValueM}M`,
        accentClass: 'text-emerald-600 dark:text-[#2FC85D]',
      },
      {
        id: 'squadage',
        archetypes: ['squad_stars'],
        label: 'Age Curve & U24 Core',
        primaryValue: `Avg ${targetValuation.avgPlayerAge} yrs`,
        secondaryDetail: `${targetValuation.youngCorePct}% U24 Core · ${targetPlayers.length} Rostered Stars`,
        badgeText: `${targetValuation.youngCorePct}% U24`,
        accentClass: 'text-sky-600 dark:text-sky-300',
      },
      {
        id: 'topscorer',
        archetypes: ['squad_stars', 'blitz_hardcore'],
        label: 'Top Int’l Scorer Profile',
        primaryValue: topScorer
          ? `${topScorer.internationalGoals} Goals (${topScorer.caps} Caps)`
          : `${targetTeam.tactical.attack} Attack Index`,
        secondaryDetail: topScorer
          ? `${topScorer.position} · Club: ${topScorer.club} · ${topScorer.unlGoals} UNL Goals`
          : `Style: ${targetTeam.playingStyle}`,
        badgeText: topScorer ? `${topScorer.position} #${topScorer.shirtNumber}` : 'FWD',
        accentClass: 'text-amber-600 dark:text-[#F5B800]',
      },
      {
        id: 'veteran',
        archetypes: ['squad_stars', 'unl_heritage'],
        label: 'Most-Capped Leader Profile',
        primaryValue: mostCapped
          ? `${mostCapped.caps} Int’l Caps`
          : `Captain Era Active`,
        secondaryDetail: mostCapped
          ? `${mostCapped.position} · ${mostCapped.unlAppearances} UNL Apps · ${mostCapped.club}`
          : `Manager Win ${targetTeam.managerWinPct}%`,
        badgeText: mostCapped ? `${mostCapped.caps} CAPS` : 'CAP',
        accentClass: 'text-emerald-600 dark:text-[#2FC85D]',
      },
    ];

    const rng = createSeededRng(metricSeed + roundIdx * 43 + targetTeam.eloRating);
    const shuffleList = (list: DetectiveMetricCard[]) => {
      const copy = [...list];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    };

    const prioritized = shuffleList(
      allMetrics.filter((m) => m.archetypes.includes(activeArchetype))
    );
    const secondary = shuffleList(
      allMetrics.filter((m) => !m.archetypes.includes(activeArchetype))
    );

    const cardCount = activeArchetype === 'blitz_hardcore' ? 4 : 6;
    return [...prioritized, ...secondary].slice(0, cardCount);
  }, [
    targetTeam,
    targetSeasonal,
    targetStadium,
    targetValuation,
    targetGoalTiming,
    targetPlayers.length,
    topScorer,
    mostCapped,
    activeArchetype,
    metricSeed,
    roundIdx,
  ]);

  // D3 6-Axis Mystery Footprint Radar + Live Hover Ghost Overlay
  const detectiveRadar = useMemo(() => {
    const cx = 135;
    const cy = 128;
    const maxR = 88;
    const scale = d3.scaleLinear().domain([35, 100]).range([14, maxR]);

    const buildPoly = (t: NationalTeam) =>
      RADAR_AXES.map((ax, i) => {
        const angle = -Math.PI / 2 + (i * 2 * Math.PI) / RADAR_AXES.length;
        const r = scale(t.tactical[ax.key]);
        return `${cx + Math.cos(angle) * r},${cy + Math.sin(angle) * r}`;
      }).join(' ');

    const rings = [50, 70, 90].map((v) => {
      const r = scale(v);
      return RADAR_AXES.map((_, i) => {
        const angle = -Math.PI / 2 + (i * 2 * Math.PI) / RADAR_AXES.length;
        return `${cx + Math.cos(angle) * r},${cy + Math.sin(angle) * r}`;
      }).join(' ');
    });

    const axes = RADAR_AXES.map((ax, i) => {
      const angle = -Math.PI / 2 + (i * 2 * Math.PI) / RADAR_AXES.length;
      return {
        ...ax,
        x2: cx + Math.cos(angle) * maxR,
        y2: cy + Math.sin(angle) * maxR,
        lx: cx + Math.cos(angle) * (maxR + 18),
        ly: cy + Math.sin(angle) * (maxR + 18),
      };
    });

    return {
      cx,
      cy,
      rings,
      axes,
      targetPoly: buildPoly(targetTeam),
      hoverPoly: hoveredCandidate ? buildPoly(hoveredCandidate) : null,
    };
  }, [targetTeam, hoveredCandidate]);

  const potentialReward = Math.max(
    20,
    130 +
      (activeCase?.bonusPoints ?? 0) -
      cluesRevealed * 16 -
      attempts.length * 20 -
      (usedFiftyFifty ? 15 : 0)
  );

  const clues = useMemo(() => {
    const baseClues = [
      {
        title: '01 · Elo & Global Rank Band',
        detail: `FIFA #${targetTeam.fifaRank} · UNL #${targetTeam.unlRank} · Elo ${targetTeam.eloRating}`,
      },
      {
        title: '02 · Tactical Shape & DNA',
        detail: `${targetTeam.formation} · Att ${targetTeam.tactical.attack} / Mid ${targetTeam.tactical.midfield} / Def ${targetTeam.tactical.defense} / Press ${targetTeam.tactical.pressing}`,
      },
      {
        title: '03 · Arena Scale & League Tier',
        detail: `League ${targetTeam.league} (Group ${targetTeam.group}) · Home Arena ${
          targetStadium
            ? `${targetStadium.capacity.toLocaleString()} seats (${targetStadium.pitchDimensions})`
            : 'UEFA Category 4'
        }`,
      },
      {
        title: '04 · Manager Win Rate & Style',
        detail: `${targetTeam.playingStyle} · Manager Win Rate ${targetTeam.managerWinPct}% · Form: ${targetSeasonal.form.join('') || 'N/A'}`,
      },
      {
        title: '05 · Captain & UNL Heritage',
        detail: `Captain: ${targetTeam.captain} · All-Time Record: ${targetTeam.allTimeUnlRecord}`,
      },
    ];

    if (activeArchetype === 'fortress_weather' && targetStadium) {
      baseClues[2] = {
        title: '03 · Climate & Stadium Profile',
        detail: `League ${targetTeam.league} (Group ${targetTeam.group}) · ${targetStadium.weatherSim.condition} (${targetStadium.weatherSim.temperatureC}°C) · ${targetStadium.roof}`,
      };
    } else if (activeArchetype === 'squad_stars' && topScorer) {
      baseClues[3] = {
        title: '04 · Star Club & Tactical Output',
        detail: `Key Scorer plays at ${topScorer.club} (${topScorer.unlGoals} UNL G / ${topScorer.unlAssists} A) · ${targetTeam.playingStyle}`,
      };
    } else if (activeArchetype === 'unl_heritage') {
      baseClues[0] = {
        title: '01 · Historical Seed & Elo',
        detail: `Elo ${targetTeam.eloRating} · FIFA #${targetTeam.fifaRank} · ${targetTeam.allTimeUnlRecord}`,
      };
    }

    return baseClues;
  }, [targetTeam, targetStadium, targetSeasonal, activeArchetype, topScorer]);

  const filteredCandidates = useMemo(() => {
    const q = guessFilter.trim().toLowerCase();
    return candidatePool.filter((t) => {
      if (leagueFilter !== 'ALL' && t.league !== leagueFilter) return false;
      if (!q) return true;
      return t.name.toLowerCase().includes(q) || t.code.toLowerCase().includes(q);
    });
  }, [candidatePool, guessFilter, leagueFilter]);

  const filteredCases40 = useMemo(() => {
    return DETECTIVE_CASES.filter((c) => {
      if (caseArchetypeFilter !== 'ALL' && c.archetype !== caseArchetypeFilter) return false;
      const isSolved = solvedCaseIds.includes(c.id);
      if (caseSolvedFilter === 'SOLVED' && !isSolved) return false;
      if (caseSolvedFilter === 'UNSOLVED' && isSolved) return false;
      return true;
    });
  }, [caseArchetypeFilter, caseSolvedFilter, solvedCaseIds]);

  const remainingSuspectsCount = candidatePool.filter(
    (t) => !eliminatedIds.includes(t.id)
  ).length;

  const eloPct = Math.max(4, Math.min(96, ((targetTeam.eloRating - 1250) / 800) * 100));
  const stadiumCapPct = targetStadium
    ? Math.max(8, Math.min(100, (targetStadium.capacity / 85000) * 100))
    : 45;

  const resetRoundBoard = (keepCaseMode?: 'cases40' | 'endless') => {
    if (keepCaseMode) setPlayMode(keepCaseMode);
    setMetricSeed((m) => m + Math.floor(Math.random() * 53) + 11);
    setCluesRevealed(2);
    setEliminatedIds([]);
    setAttempts([]);
    setUsedFiftyFifty(false);
    setGuessFilter('');
    setHoveredCandidateId(null);
    setStatus('playing');
  };

  const handleSelectCase = (caseIndex: number) => {
    matchdaySfx.play('spin');
    const bounded =
      ((caseIndex % DETECTIVE_CASES.length) + DETECTIVE_CASES.length) %
      DETECTIVE_CASES.length;
    setActiveCaseIdx(bounded);
    setLeagueFilter('ALL');
    setCustomTargetId('');
    resetRoundBoard('cases40');
  };

  const handleNextUnsolvedCase = () => {
    const unsolvedIndices = DETECTIVE_CASES.map((c, idx) => ({
      idx,
      solved: solvedCaseIds.includes(c.id),
    }))
      .filter((x) => !x.solved && x.idx !== activeCaseIdx)
      .map((x) => x.idx);

    if (unsolvedIndices.length > 0) {
      const next =
        unsolvedIndices.find((idx) => idx > activeCaseIdx) ?? unsolvedIndices[0];
      handleSelectCase(next);
      return;
    }
    handleSelectCase(activeCaseIdx + 1);
  };

  const handleSubmitGuess = (teamId: string) => {
    if (status !== 'playing' || !teamId || eliminatedIds.includes(teamId)) return;
    const guessed = candidatePool.find((t) => t.id === teamId);
    if (!guessed) return;

    if (teamId === targetTeam.id) {
      matchdaySfx.play('correct');
      setScore((s) => s + potentialReward);
      setRoundsPlayed((n) => n + 1);
      setRoundsCorrect((n) => n + 1);
      setStreak((st) => {
        const next = st + 1;
        setBestStreak((b) => Math.max(b, next));
        return next;
      });
      if (activeCase) {
        setSolvedCaseIds((prev) =>
          prev.includes(activeCase.id) ? prev : [...prev, activeCase.id]
        );
      }
      setStatus('won');
      return;
    }

    matchdaySfx.play('wrong');
    const gStadium = INTERNATIONAL_STADIUMS.find((s) => s.id === guessed.homeStadiumId);
    const distanceKm =
      targetStadium && gStadium
        ? haversineKm(targetStadium.lat, targetStadium.lon, gStadium.lat, gStadium.lon)
        : null;

    const attempt: DetectiveGuessAttempt = {
      team: guessed,
      sameLeague: guessed.league === targetTeam.league,
      eloDiff: targetTeam.eloRating - guessed.eloRating,
      rankDiff: targetTeam.fifaRank - guessed.fifaRank,
      distanceKm,
    };

    const nextAttempts = [...attempts, attempt];
    setAttempts(nextAttempts);
    setEliminatedIds((prev) => [...prev, teamId]);

    if (nextAttempts.length >= maxLives) {
      setStreak(0);
      setRoundsPlayed((n) => n + 1);
      setStatus('lost');
    }
  };

  const handleManualReveal = () => {
    if (status !== 'playing') return;
    matchdaySfx.play('wrong');
    setStreak(0);
    setRoundsPlayed((n) => n + 1);
    setStatus('lost');
  };

  const handleFiftyFifty = () => {
    if (status !== 'playing' || usedFiftyFifty) return;
    matchdaySfx.play('click');
    const wrongActive = candidatePool.filter(
      (t) => t.id !== targetTeam.id && !eliminatedIds.includes(t.id)
    );
    const halfCount = Math.floor(wrongActive.length / 2);
    const rng = createSeededRng(4201 + roundIdx * 31 + attempts.length);
    const shuffled = [...wrongActive].sort(() => rng() - 0.5);
    const toEliminate = shuffled.slice(0, halfCount).map((t) => t.id);
    setEliminatedIds((prev) => [...prev, ...toEliminate]);
    setUsedFiftyFifty(true);
  };

  const handleNextRound = (overridePool?: 'top28' | 'all54', overrideCustomId?: string) => {
    matchdaySfx.play('spin');
    if (overridePool) setPoolMode(overridePool);
    if (overrideCustomId !== undefined) {
      setCustomTargetId(overrideCustomId);
      if (overrideCustomId) setLeagueFilter('ALL');
    } else {
      setCustomTargetId('');
    }
    setRoundIdx((r) => r + Math.floor(Math.random() * 19) + 1);
    resetRoundBoard('endless');
  };

  const handleShuffleMetrics = () => {
    matchdaySfx.play('click');
    setMetricSeed((m) => m + Math.floor(Math.random() * 53) + 7);
  };

  return (
    <div data-testid="blind-stat-detective" className="space-y-5">
      {/* Header & Scoreboard */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4 border-b border-slate-200 dark:border-white/10 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-sky-500" />
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              27. Blind Stat Detective
            </h2>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            Analyze randomized tactical and tournament metrics for the hidden nation, solve within 3 scans, and flip the classified badge to reveal its identity.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-xs">
            <button
              type="button"
              onClick={() => handleSelectCase(activeCaseIdx)}
              className={`px-2.5 py-1 rounded font-semibold cursor-pointer whitespace-nowrap ${
                playMode === 'cases40'
                  ? 'unl-active-tab text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              40 Cases ({solvedCaseIds.length}/40)
            </button>
            <button
              type="button"
              onClick={() => handleNextRound('all54', '')}
              className={`px-2.5 py-1 rounded font-semibold cursor-pointer whitespace-nowrap ${
                playMode === 'endless' && poolMode === 'all54' && !customTargetId
                  ? 'unl-active-tab text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Endless 54
            </button>
            <button
              type="button"
              onClick={() => handleNextRound('top28', '')}
              className={`px-2.5 py-1 rounded font-semibold cursor-pointer whitespace-nowrap ${
                playMode === 'endless' && poolMode === 'top28' && !customTargetId
                  ? 'unl-active-tab text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Leagues A &amp; B
            </button>
          </div>

          <label className="flex items-center gap-1.5 text-xs">
            <span className="sr-only">Select target nation for Blind Stat Detective</span>
            <select
              value={playMode === 'endless' ? customTargetId : ''}
              aria-label="Target nation selection mode"
              onChange={(e) => {
                if (e.target.value) {
                  handleNextRound('all54', e.target.value);
                } else {
                  handleSelectCase(activeCaseIdx);
                }
              }}
              className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/15 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
            >
              <option value="">Custom Challenge Target…</option>
              {[...teams]
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    Target: {t.name}
                  </option>
                ))}
            </select>
          </label>

          <div
            data-testid="detective-scoreboard"
            className="flex flex-wrap items-center gap-3 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 font-mono text-xs tabular-nums"
          >
            <span className="text-amber-600 dark:text-[#F5B800] font-bold">
              Score {score}
            </span>
            <span className="text-sky-600 dark:text-sky-300 font-bold" data-testid="detective-accuracy">
              {accuracyPct !== null ? `${accuracyPct}%` : '—'} ({roundsCorrect}/{roundsPlayed})
            </span>
            <motion.span
              key={`streak-${streak}`}
              initial={{ scale: 1.25 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 360, damping: 18 }}
              data-testid="detective-streak-counter"
              title="Streak persisted to localStorage"
              className="inline-flex items-center gap-1 text-emerald-700 dark:text-[#2FC85D] font-bold"
            >
              <Flame className="w-3.5 h-3.5" />
              <span>
                Streak {streak} · Best {bestStreak}
              </span>
            </motion.span>
            <span
              className="inline-flex items-center gap-1 text-rose-600 dark:text-[#F04444] font-bold"
              title={`${livesLeft} scans remaining`}
            >
              {Array.from({ length: maxLives }).map((_, i) => (
                <Shield
                  key={`life-${i}`}
                  className={`w-3.5 h-3.5 ${
                    i < livesLeft ? 'fill-current opacity-100' : 'opacity-25'
                  }`}
                />
              ))}
            </span>
            {(score > 0 || streak > 0 || bestStreak > 0 || roundsPlayed > 0 || solvedCaseIds.length > 0) && (
              <button
                type="button"
                onClick={() => {
                  setScore(0);
                  setStreak(0);
                  setBestStreak(0);
                  setRoundsPlayed(0);
                  setRoundsCorrect(0);
                  setSolvedCaseIds([]);
                }}
                title="Reset saved streak, solved cases & score"
                className="text-[10px] text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white underline cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 40-Case Briefing Bar & Collapsible 40-Case Archive Browser */}
      {playMode === 'cases40' && activeCase && (
        <div
          data-testid="detective-case-deck"
          className="rounded-2xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 p-4 space-y-3"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                <span className="font-bold text-sky-600 dark:text-sky-300">
                  {activeCase.code} / 40
                </span>
                <span className="text-slate-400" aria-hidden="true">·</span>
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  {CASE_ARCHETYPE_META[activeCase.archetype].label}
                </span>
                <span className="text-slate-400" aria-hidden="true">·</span>
                <span
                  className={`font-bold ${
                    activeCase.difficulty === 'Hardcore Blitz'
                      ? 'text-rose-600 dark:text-rose-400'
                      : activeCase.difficulty === 'Specialist'
                        ? 'text-amber-600 dark:text-[#F5B800]'
                        : 'text-emerald-600 dark:text-[#2FC85D]'
                  }`}
                >
                  {activeCase.difficulty} ({activeCase.maxScans}{' '}
                  {activeCase.maxScans === 1 ? 'Scan' : 'Scans'})
                </span>
                {solvedCaseIds.includes(activeCase.id) && (
                  <>
                    <span className="text-slate-400" aria-hidden="true">·</span>
                    <span className="font-bold text-emerald-600 dark:text-[#2FC85D]">
                      Solved
                    </span>
                  </>
                )}
              </div>
              <div className="text-base sm:text-lg font-display font-bold text-slate-900 dark:text-white">
                {activeCase.title}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {activeCase.briefing}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleSelectCase(activeCaseIdx - 1)}
                aria-label="Previous detective case"
                className="p-2 rounded-lg bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-200 hover:border-sky-400 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleSelectCase(activeCaseIdx + 1)}
                aria-label="Next detective case"
                className="p-2 rounded-lg bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-200 hover:border-sky-400 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleNextUnsolvedCase}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/12 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-amber-400 cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>Next Unsolved</span>
              </button>
              <button
                type="button"
                onClick={() => setCaseBrowserOpen((o) => !o)}
                aria-expanded={caseBrowserOpen}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap border ${
                  caseBrowserOpen
                    ? 'unl-active-tab text-white border-sky-400'
                    : 'bg-white dark:bg-[#101835] border-slate-200 dark:border-white/12 text-slate-800 dark:text-white hover:border-sky-400'
                }`}
              >
                <FolderOpen className="w-3.5 h-3.5" />
                <span>
                  {caseBrowserOpen ? 'Hide 40 Cases' : 'Browse 40 Cases'}
                </span>
              </button>
            </div>
          </div>

          {caseBrowserOpen && (
            <div className="pt-3 border-t border-slate-200 dark:border-white/10 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setCaseArchetypeFilter('ALL')}
                    className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                      caseArchetypeFilter === 'ALL'
                        ? 'unl-active-tab text-white'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    All Types
                  </button>
                  {(Object.keys(CASE_ARCHETYPE_META) as DetectiveCaseArchetype[]).map((arch) => (
                    <button
                      key={arch}
                      type="button"
                      onClick={() => setCaseArchetypeFilter(arch)}
                      className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                        caseArchetypeFilter === arch
                          ? 'unl-active-tab text-white'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {CASE_ARCHETYPE_META[arch].shortLabel}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1 p-1 rounded-lg bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 text-[11px]">
                  {(['ALL', 'UNSOLVED', 'SOLVED'] as const).map((sf) => (
                    <button
                      key={sf}
                      type="button"
                      onClick={() => setCaseSolvedFilter(sf)}
                      className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                        caseSolvedFilter === sf
                          ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {sf === 'ALL' ? 'All 40' : sf === 'UNSOLVED' ? 'Unsolved' : 'Solved'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-2 max-h-[260px] overflow-y-auto pr-1">
                {filteredCases40.map((c) => {
                  const isCurrent = c.id === activeCase.id;
                  const isSolved = solvedCaseIds.includes(c.id);
                  const idx = c.caseNumber - 1;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => handleSelectCase(idx)}
                      className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer space-y-1 ${
                        isCurrent
                          ? 'unl-active-tab border-sky-400 text-white shadow'
                          : isSolved
                            ? 'bg-emerald-500/10 border-emerald-500/35 text-slate-900 dark:text-white hover:border-emerald-400'
                            : 'bg-white dark:bg-[#101835] border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-200 hover:border-sky-400'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 font-mono text-[10px]">
                        <span className={isCurrent ? 'text-sky-100' : 'text-sky-600 dark:text-sky-300'}>
                          {c.code}
                        </span>
                        <span className="truncate opacity-80">
                          {isSolved ? '✓ Solved' : c.difficulty === 'Hardcore Blitz' ? '1-Scan' : CASE_ARCHETYPE_META[c.archetype].shortLabel}
                        </span>
                      </div>
                      <div className="text-xs font-bold leading-tight truncate">
                        {c.title}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Randomized Blind Metrics Toolbar + Dynamic Dossier */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="text-slate-600 dark:text-slate-300 flex items-center gap-2">
            <span className="font-semibold text-slate-900 dark:text-white">
              Randomized Blind Metric Dossier
            </span>
            <span className="text-slate-400" aria-hidden="true">·</span>
            <span className="text-slate-500 dark:text-slate-400">
              {randomizedMetrics.length} sampled {CASE_ARCHETYPE_META[activeArchetype].label.toLowerCase()} signals
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleShuffleMetrics}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-sky-400 cursor-pointer whitespace-nowrap"
            >
              <Shuffle className="w-3.5 h-3.5 text-sky-500" />
              <span>Shuffle Metrics</span>
            </button>
            <button
              type="button"
              onClick={() =>
                playMode === 'cases40'
                  ? handleSelectCase(Math.floor(Math.random() * DETECTIVE_CASES.length))
                  : handleNextRound()
              }
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-amber-400 cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5 text-amber-500" />
              <span>{playMode === 'cases40' ? 'Random Case (#1–40)' : 'New Mystery Nation'}</span>
            </button>
          </div>
        </div>

        <div
          data-testid="detective-seasonal-metrics"
          className={`grid grid-cols-1 sm:grid-cols-2 ${
            randomizedMetrics.length === 4 ? 'lg:grid-cols-2' : 'lg:grid-cols-3'
          } gap-3 text-xs`}
        >
          <AnimatePresence mode="popLayout">
            {randomizedMetrics.map((metric, idx) => (
              <motion.div
                key={`${metric.id}-${metricSeed}-${activeCaseIdx}-${roundIdx}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, delay: idx * 0.03 }}
                className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 p-3.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400 truncate">
                    {metric.label}
                  </div>
                  <div className={`text-base sm:text-lg font-mono font-black tabular-nums mt-0.5 ${metric.accentClass}`}>
                    {metric.primaryValue}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums truncate">
                    {metric.secondaryDetail}
                  </div>
                </div>
                {metric.badgeText && (
                  <div className="text-right font-mono tabular-nums shrink-0">
                    <div className="text-[10px] text-slate-400 uppercase">Signal</div>
                    <div className="text-sm font-black text-slate-900 dark:text-white">
                      {metric.badgeText}
                    </div>
                  </div>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>

      {/* Main Visual Scout Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Left 5 Cols: Visual Telemetry HUD (D3 Radar Silhouette + Elo & Arena Gauges + Clues) */}
        <div className="xl:col-span-5 rounded-2xl border border-slate-200 dark:border-white/12 bg-[#0c142c] text-white p-4 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-white flex items-center gap-2">
                <Radar className="w-4 h-4 text-[#F5B800]" />
                <span>Mystery Tactical Silhouette (D3)</span>
              </div>
              <div className="text-[11px] text-slate-300">
                {hoveredCandidate
                  ? `Comparing silhouette vs ${hoveredCandidate.name} (${hoveredCandidate.code})`
                  : 'Hover any nation tile to overlay its tactical shape'}
              </div>
            </div>
            <span className="font-mono text-[11px] text-emerald-400 font-bold tabular-nums">
              +{potentialReward} pts
            </span>
          </div>

          {/* D3 Mystery Radar Polygon + Hover Overlay */}
          <div className="rounded-xl bg-[#070d1f] border border-white/10 p-2 flex flex-col items-center">
            <svg viewBox="0 0 270 256" className="w-full max-w-[270px] h-auto select-none">
              {detectiveRadar.rings.map((pts, idx) => (
                <polygon
                  key={`det-ring-${idx}`}
                  points={pts}
                  fill="none"
                  stroke="rgba(148,163,184,0.22)"
                  strokeDasharray="3 3"
                />
              ))}
              {detectiveRadar.axes.map((ax) => (
                <g key={`det-ax-${ax.key}`}>
                  <line
                    x1={detectiveRadar.cx}
                    y1={detectiveRadar.cy}
                    x2={ax.x2}
                    y2={ax.y2}
                    stroke="rgba(148,163,184,0.25)"
                  />
                  <text
                    x={ax.lx}
                    y={ax.ly + 3}
                    textAnchor="middle"
                    fill="#94a3b8"
                    fontSize="9.5"
                    fontWeight="700"
                  >
                    {ax.label}
                  </text>
                </g>
              ))}
              <polygon
                points={detectiveRadar.targetPoly}
                fill="#F5B800"
                fillOpacity={0.28}
                stroke="#F5B800"
                strokeWidth="2.4"
              />
              {detectiveRadar.hoverPoly && (
                <polygon
                  points={detectiveRadar.hoverPoly}
                  fill="#38BDF8"
                  fillOpacity={0.22}
                  stroke="#38BDF8"
                  strokeWidth="2"
                  strokeDasharray="4 3"
                />
              )}
            </svg>
            <div className="flex items-center gap-4 text-[10.5px] font-mono text-slate-300 pb-1">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#F5B800]" /> Target Footprint
              </span>
              {hoveredCandidate && (
                <span className="inline-flex items-center gap-1.5 text-sky-300">
                  <span className="w-2.5 h-2.5 rounded-sm bg-[#38BDF8]" /> {hoveredCandidate.code}
                </span>
              )}
            </div>
          </div>

          {/* Visual Gauges: Elo Spectrum & Stadium Capacity */}
          <div className="space-y-2.5 text-[11px]">
            <div className="space-y-1">
              <div className="flex items-center justify-between font-mono text-slate-300 tabular-nums">
                <span>UEFA Elo Spectrum</span>
                <span className="text-[#F5B800] font-bold">
                  Elo {targetTeam.eloRating} · FIFA #{targetTeam.fifaRank}
                </span>
              </div>
              <div className="relative h-2 rounded-full bg-white/10">
                <motion.div
                  animate={{ left: `${eloPct}%` }}
                  transition={{ duration: 0.3 }}
                  className="absolute top-1/2 -translate-y-1/2 -ml-1.5 w-3 h-3 rounded-full bg-[#F5B800] border border-white"
                />
              </div>
            </div>

            {cluesRevealed >= 3 && (
              <div className="space-y-1">
                <div className="flex items-center justify-between font-mono text-slate-300 tabular-nums">
                  <span>Home Arena Scale</span>
                  <span className="text-sky-300 font-bold">
                    {targetStadium ? `${targetStadium.capacity.toLocaleString()} seats` : 'UEFA Arena'}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-sky-400 transition-all duration-300"
                    style={{ width: `${stadiumCapPct}%` }}
                  />
                </div>
              </div>
            )}

            {cluesRevealed >= 5 && (
              <div className="flex items-center justify-between pt-1">
                <span className="font-mono text-slate-300">National Kit Palette</span>
                <div className="flex items-center gap-1.5">
                  <span
                    className="w-5 h-3.5 rounded border border-white/30"
                    style={{ backgroundColor: targetColors.primary }}
                  />
                  <span
                    className="w-5 h-3.5 rounded border border-white/30"
                    style={{ backgroundColor: targetColors.secondary }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Clue Stepper & 50/50 Lifeline */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono text-slate-300">
                Intel Unlocked: {cluesRevealed}/5
              </span>
              <div className="flex items-center gap-2">
                {status === 'playing' && !usedFiftyFifty && (
                  <button
                    type="button"
                    onClick={handleFiftyFifty}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400/40 text-[11px] font-semibold text-[#F5B800] hover:bg-amber-500/30 cursor-pointer"
                  >
                    <Zap className="w-3 h-3" />
                    <span>50/50 Scan</span>
                  </button>
                )}
                {status === 'playing' && cluesRevealed < 5 && (
                  <button
                    type="button"
                    onClick={() => {
                      matchdaySfx.play('click');
                      setCluesRevealed((c) => Math.min(5, c + 1));
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-500/20 border border-sky-400/40 text-[11px] font-semibold text-sky-300 hover:bg-sky-500/30 cursor-pointer"
                  >
                    <Eye className="w-3 h-3" />
                    <span>Next Clue</span>
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              {clues.map((clue, idx) => {
                const visible = idx < cluesRevealed || status !== 'playing';
                return (
                  <div
                    key={clue.title}
                    className={`rounded-lg px-2.5 py-1.5 border text-[11px] ${
                      visible
                        ? 'bg-white/6 border-white/12 text-slate-100'
                        : 'bg-white/[0.02] border-dashed border-white/10 text-slate-500'
                    }`}
                  >
                    <span className="font-mono text-[10px] text-sky-300 mr-2">
                      {clue.title}:
                    </span>
                    <span>{visible ? clue.detail : 'Locked intel'}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right 7 Cols: 3D Flipping Mystery Badge Stage + Suspect Grid + Proximity Scanner Log + Reveal Card */}
        <div className="xl:col-span-7 rounded-2xl border border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-[#0a1024] p-4 flex flex-col justify-between gap-4 overflow-hidden">
          {/* Interactive Centerpiece 3D Badge-Flip Reveal Stage */}
          <div
            className="rounded-xl bg-white dark:bg-[#0d1530] border border-slate-200 dark:border-white/10 p-3.5 flex flex-wrap items-center justify-between gap-4"
            style={{ perspective: 1200 }}
          >
            <div className="flex items-center gap-4">
              <div className="relative w-24 h-24 shrink-0" style={{ perspective: 1200 }}>
                <motion.div
                  data-testid="detective-badge-flip"
                  initial={false}
                  animate={{ rotateY: status === 'playing' ? 0 : 180 }}
                  whileHover={status === 'playing' ? { rotateY: 14, scale: 1.03 } : undefined}
                  transition={{ duration: 0.78, type: 'spring', stiffness: 125, damping: 15 }}
                  style={{ transformStyle: 'preserve-3d' }}
                  className="relative w-full h-full"
                >
                  {/* Front Face (Playing: Sealed Mystery Federation Badge) */}
                  <div
                    style={{ backfaceVisibility: 'hidden' }}
                    className="absolute inset-0 rounded-2xl bg-gradient-to-br from-[#060b1c] via-[#101c42] to-[#1a3269] border-2 border-amber-400/75 shadow-lg flex flex-col items-center justify-center gap-1 text-amber-300"
                  >
                    <Lock className="w-3.5 h-3.5 text-sky-300 opacity-85" />
                    <span className="text-3xl font-display font-black leading-none tracking-tight">
                      ?
                    </span>
                    <span className="text-[9px] font-mono tracking-widest text-sky-300 uppercase">
                      LEAGUE {targetTeam.league}
                    </span>
                  </div>

                  {/* Back Face (Revealed: 180deg Flip Shows Flag Primary + Crest Secondary) */}
                  <div
                    style={{
                      backfaceVisibility: 'hidden',
                      transform: 'rotateY(180deg)',
                      background: targetColors.gradient,
                    }}
                    className="absolute inset-0 rounded-2xl border-2 border-white/85 shadow-xl flex flex-col items-center justify-center gap-1 p-1.5 overflow-hidden"
                  >
                    <div className="flex items-center justify-center gap-1.5">
                      <NationalFlag code={targetTeam.code} shape="diamond" size="md" />
                      <NationCrest
                        code={targetTeam.code}
                        name={targetTeam.name}
                        size="sm"
                        showHalo={false}
                      />
                    </div>
                    <span className="text-[10px] font-mono font-black text-white tracking-widest">
                      {targetTeam.code} · {targetTeam.group}
                    </span>
                  </div>
                </motion.div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
                  {status === 'playing' ? (
                    <>
                      <Lock className="w-3.5 h-3.5 text-amber-500" />
                      <span>Classified Nation Badge · Sealed</span>
                    </>
                  ) : (
                    <>
                      <Unlock className="w-3.5 h-3.5 text-emerald-500" />
                      <span>{targetTeam.name} ({targetTeam.code}) · Badge Flipped</span>
                    </>
                  )}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {status === 'playing'
                    ? 'Identify the nation below or click Reveal Nation to trigger the 180° badge flip.'
                    : `Group ${targetTeam.group} · FIFA Rank #${targetTeam.fifaRank} · ${targetTeam.association}`}
                </div>
              </div>
            </div>

            <div className="font-mono text-[11px] tabular-nums text-right">
              <div className="text-[10px] text-slate-400 uppercase">LocalStorage Streak</div>
              <div className="text-sm font-black text-emerald-600 dark:text-[#2FC85D]">
                {streak} Active · {bestStreak} Best
              </div>
            </div>
          </div>

          {/* Attempt Proximity Log */}
          {attempts.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                Proximity Radar Feedback ({attempts.length}/{maxLives} scans used)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {attempts.map((a) => (
                  <div
                    key={`att-${a.team.id}`}
                    className="rounded-lg bg-white dark:bg-[#101835] border border-rose-400/35 px-3 py-2 text-[11px] flex items-center justify-between gap-2"
                  >
                    <span className="inline-flex items-center gap-1.5 font-bold text-slate-900 dark:text-white truncate">
                      <NationalFlag code={a.team.code} size="xs" />
                      <span className="truncate">{a.team.name}</span>
                    </span>
                    <span className="font-mono text-[10px] text-slate-600 dark:text-slate-300 shrink-0 tabular-nums">
                      {a.sameLeague ? 'Same League' : 'Diff League'} · Elo{' '}
                      {a.eloDiff >= 0 ? `+${a.eloDiff}` : a.eloDiff}
                      {a.distanceKm !== null ? ` · ${a.distanceKm}km` : ''}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <AnimatePresence mode="wait">
            {status === 'playing' ? (
              <motion.div
                key={`playing-${roundIdx}-${poolMode}-${customTargetId}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.2 }}
                className="space-y-3 flex-1 flex flex-col justify-between"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      Suspect Roster ({remainingSuspectsCount} remaining)
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(['ALL', 'A', 'B', 'C', 'D'] as const)
                        .filter((lg) => poolMode === 'all54' || Boolean(customTargetId) || lg === 'ALL' || lg === 'A' || lg === 'B')
                        .map((lg) => (
                          <button
                            key={`det-lg-${lg}`}
                            type="button"
                            onClick={() => setLeagueFilter(lg)}
                            className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                              leagueFilter === lg
                                ? 'bg-[#2B8CE5] text-white'
                                : 'bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {lg === 'ALL' ? 'All' : `L${lg}`}
                          </button>
                        ))}
                      <button
                        type="button"
                        onClick={handleManualReveal}
                        className="px-2.5 py-1 rounded text-[11px] font-semibold bg-rose-500/10 border border-rose-400/35 text-rose-600 dark:text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                      >
                        Reveal Nation
                      </button>
                    </div>
                  </div>

                  <input
                    type="search"
                    value={guessFilter}
                    onChange={(e) => setGuessFilter(e.target.value)}
                    placeholder="Search suspect nation or FIFA code..."
                    aria-label="Filter candidate nations"
                    className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/15 text-xs text-slate-900 dark:text-white"
                  />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-h-[300px] overflow-y-auto pr-1">
                  {filteredCandidates.map((t) => {
                    const isEliminated = eliminatedIds.includes(t.id);
                    return (
                      <button
                        key={t.id}
                        type="button"
                        disabled={isEliminated}
                        onMouseEnter={() => !isEliminated && setHoveredCandidateId(t.id)}
                        onMouseLeave={() => setHoveredCandidateId(null)}
                        onClick={() => handleSubmitGuess(t.id)}
                        className={`p-2 rounded-lg border text-left text-xs flex items-center gap-2 transition-colors ${
                          isEliminated
                            ? 'opacity-30 line-through bg-slate-200 dark:bg-[#070c1b] border-slate-300 dark:border-white/5 cursor-not-allowed'
                            : 'bg-white dark:bg-[#101835] border-slate-200 dark:border-white/10 hover:border-sky-400 cursor-pointer'
                        }`}
                      >
                        <NationalFlag code={t.code} size="xs" />
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900 dark:text-white truncate">
                            {t.name}
                          </div>
                          <div className="text-[10px] font-mono text-slate-400">
                            L{t.league} · {t.eloRating}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            ) : (
              <motion.div
                key={`reveal-${targetTeam.id}-${roundIdx}`}
                data-testid="detective-reveal-card"
                initial={{ opacity: 0, rotateX: -20, scale: 0.94 }}
                animate={{ opacity: 1, rotateX: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ type: 'spring', stiffness: 220, damping: 20 }}
                className="space-y-4 my-auto"
              >
                <div
                  className="relative overflow-hidden rounded-2xl border border-white/20 p-5 text-white space-y-4 shadow-xl"
                  style={{ background: targetColors.gradient }}
                >
                  {/* Animated Reveal Scanner Curtain Sweep */}
                  <motion.div
                    initial={{ x: '-100%' }}
                    animate={{ x: '220%' }}
                    transition={{ duration: 0.85, ease: 'easeInOut' }}
                    className="pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/25 to-transparent skew-x-[-18deg]"
                  />

                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="inline-flex items-center gap-2 text-sm font-bold">
                      {status === 'won' ? (
                        <>
                          <CheckCircle2 className="w-5 h-5 text-emerald-300" />
                          <span>Mystery Nation Cracked! +{potentialReward} pts</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-5 h-5 text-rose-200" />
                          <span>Case Unsealed — Nation Revealed</span>
                        </>
                      )}
                    </div>
                    <span className="font-mono text-xs opacity-90">
                      Group {targetTeam.group} · #{targetTeam.fifaRank} FIFA · Accuracy{' '}
                      {accuracyPct !== null ? `${accuracyPct}%` : '—'}
                    </span>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.18, type: 'spring', stiffness: 240, damping: 20 }}
                    className="flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3.5">
                      <motion.div
                        initial={{ rotateY: 180 }}
                        animate={{ rotateY: 0 }}
                        transition={{ duration: 0.7, type: 'spring', stiffness: 140, damping: 16 }}
                        style={{ perspective: 800 }}
                        className="flex items-center gap-2"
                      >
                        <NationalFlag code={targetTeam.code} shape="diamond" size="lg" />
                        <NationCrest
                          code={targetTeam.code}
                          name={targetTeam.name}
                          size="md"
                          showHalo={false}
                        />
                      </motion.div>
                      <div>
                        <div className="text-2xl sm:text-3xl font-display font-bold">
                          {targetTeam.name} ({targetTeam.code})
                        </div>
                        <div className="text-xs opacity-90">
                          Manager: {targetTeam.manager} · {targetStadium?.name ?? 'Home Arena'}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 bg-black/25 rounded-xl px-3 py-2 border border-white/15">
                      <PersonPortrait
                        name={targetTeam.captain}
                        teamId={targetTeam.id}
                        size="sm"
                        shape="circle"
                        isCaptain
                        roleLabel="C"
                      />
                      <div className="text-xs">
                        <div className="text-[10px] font-mono uppercase opacity-75">Captain</div>
                        <div className="font-bold">{targetTeam.captain}</div>
                      </div>
                    </div>
                  </motion.div>

                  {/* Staggered Seasonal Metrics Confirmation Strip */}
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.28 }}
                    className="grid grid-cols-3 gap-2 pt-2 border-t border-white/15 font-mono text-[11px] tabular-nums"
                  >
                    <div className="rounded-lg bg-black/20 px-2.5 py-2">
                      <div className="text-[10px] opacity-75">GOALS</div>
                      <div className="font-bold">
                        {targetSeasonal.goalsFor} GF / {targetSeasonal.goalsAgainst} GA
                      </div>
                    </div>
                    <div className="rounded-lg bg-black/20 px-2.5 py-2">
                      <div className="text-[10px] opacity-75">CLEAN SHEETS</div>
                      <div className="font-bold">
                        {targetSeasonal.cleanSheets} CS ({targetSeasonal.points} pts)
                      </div>
                    </div>
                    <div className="rounded-lg bg-black/20 px-2.5 py-2">
                      <div className="text-[10px] opacity-75">DISCIPLINE</div>
                      <div className="font-bold">
                        {targetSeasonal.yellowCards}Y / {targetSeasonal.redCards}R
                      </div>
                    </div>
                  </motion.div>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      playMode === 'cases40'
                        ? handleNextUnsolvedCase()
                        : handleNextRound(poolMode, '')
                    }
                    className="flex-1 py-2.5 px-4 rounded-xl unl-active-tab text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>
                      {playMode === 'cases40' ? 'Play Next Case' : 'Play Next Mystery Nation'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectNation(targetTeam.id)}
                    className="py-2.5 px-4 rounded-xl bg-white dark:bg-[#101835] border border-slate-200 dark:border-white/15 text-xs font-semibold text-slate-800 dark:text-white hover:border-sky-400 cursor-pointer flex items-center gap-1.5"
                  >
                    <Compass className="w-3.5 h-3.5" />
                    <span>Open Full Dossier</span>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 flex items-center justify-between pt-2 border-t border-slate-200 dark:border-white/10">
            <span>
              {activeCase ? `${activeCase.code} · ${CASE_ARCHETYPE_META[activeCase.archetype].shortLabel}` : customTargetId ? 'Custom Target Mode' : 'Endless Mystery Mode'} · Clues {cluesRevealed}/5
            </span>
            <span>Hover any suspect tile to compare D3 radar shape</span>
          </div>
        </div>
      </div>
    </div>
  );
};
