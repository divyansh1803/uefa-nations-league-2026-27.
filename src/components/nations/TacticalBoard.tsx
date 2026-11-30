import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Crosshair,
  Play,
  RotateCcw,
  Shield,
  Sliders,
  Sparkles,
} from 'lucide-react';
import { NationalTeam, TacticalMetrics } from '../../types/competition';
import {
  getAccessibleTextOn,
  getNationalTeamColors,
  getTeamAccentCssVars,
} from '../../data/nationalTeamColors';
import { useDisplayPreferences } from '../../context/DisplayPreferencesContext';
import { NationalFlag } from '../shared/NationalFlag';
import {
  MatchdayTrendChart,
  TACTICAL_FORMATION_PRESETS,
  TacticalPitchBoard,
  TacticalRadarChart,
} from '../shared/TacticalCharts';
import {
  computeMatchProbabilities,
  createSeededRng,
  generateMatchStats,
} from '../../engine/simulationEngine';

interface TacticalBoardProps {
  team: NationalTeam;
  teams: NationalTeam[];
  compareTeamId: string;
  onChangeCompareTeamId: (id: string) => void;
  onOpenModal?: () => void;
}

type VenueMode = 'home' | 'neutral' | 'away';

interface FormationProfile {
  archetype: string;
  lineSplit: string;
  summary: string;
  deltas: TacticalMetrics;
}

const FORMATION_PROFILES: Record<string, FormationProfile> = {
  '4-3-3': {
    archetype: 'High Press & Wide Wingers',
    lineSplit: '4 · 3 · 3',
    summary: 'Stretches the back four with touchline wingers and an assertive front-three press.',
    deltas: { attack: 4, midfield: 1, defense: -1, pressing: 5, setPieces: 0, possession: 4 },
  },
  '4-2-3-1': {
    archetype: 'Balanced Double Pivot',
    lineSplit: '4 · 2 · 3 · 1',
    summary: 'Stabilizes transitions via two holding midfielders feeding a central No. 10 pocket.',
    deltas: { attack: 1, midfield: 4, defense: 2, pressing: 2, setPieces: 1, possession: 3 },
  },
  '3-5-2': {
    archetype: 'Wing-Back Width & Twin Strikers',
    lineSplit: '3 · 5 · 2',
    summary: 'Packs central midfield with three CMs while pairing two forwards against center-backs.',
    deltas: { attack: 3, midfield: 5, defense: 1, pressing: 1, setPieces: 3, possession: 2 },
  },
  '3-4-2-1': {
    archetype: 'Half-Space 10s & Back Three',
    lineSplit: '3 · 4 · 2 · 1',
    summary: 'Creates box-midfield numerical superiority in the half-spaces behind a mobile striker.',
    deltas: { attack: 2, midfield: 4, defense: 2, pressing: 3, setPieces: 1, possession: 3 },
  },
  '3-4-1-2': {
    archetype: 'Diamond Tip & Twin Nine',
    lineSplit: '3 · 4 · 1 · 2',
    summary: 'Pairs two strikers ahead of a dedicated playmaker with overlapping wing-backs.',
    deltas: { attack: 4, midfield: 3, defense: 0, pressing: 2, setPieces: 2, possession: 2 },
  },
  '3-4-3': {
    archetype: 'Aggressive Front Three',
    lineSplit: '3 · 4 · 3',
    summary: 'Commits five attackers in possession to pin full-backs and press high up the pitch.',
    deltas: { attack: 6, midfield: 0, defense: -3, pressing: 6, setPieces: 0, possession: 2 },
  },
  '4-4-2': {
    archetype: 'Compact Two-Bank Midfield',
    lineSplit: '4 · 4 · 2',
    summary: 'Maintains disciplined horizontal compactness with direct two-striker counter-attacks.',
    deltas: { attack: 1, midfield: 0, defense: 4, pressing: -1, setPieces: 3, possession: -3 },
  },
  '5-3-2': {
    archetype: 'Five-Back Counter & Twin Outlet',
    lineSplit: '5 · 3 · 2',
    summary: 'Protects the penalty box with three center-backs and launches direct twin-forward breaks.',
    deltas: { attack: -3, midfield: -1, defense: 7, pressing: -4, setPieces: 3, possession: -6 },
  },
  '5-4-1': {
    archetype: 'Deep Low Block & Lone Target',
    lineSplit: '5 · 4 · 1',
    summary: 'Absorbs sustained pressure with nine behind the ball and relies on set pieces or transitions.',
    deltas: { attack: -6, midfield: -2, defense: 9, pressing: -6, setPieces: 4, possession: -8 },
  },
  '4-1-4-1': {
    archetype: 'Single Anchor & Dual Eight Thrust',
    lineSplit: '4 · 1 · 4 · 1',
    summary: 'Screens the back four with a holding destroyer while pushing four midfielders into half-space support.',
    deltas: { attack: 1, midfield: 3, defense: 3, pressing: 2, setPieces: 1, possession: 2 },
  },
  '3-5-1-1': {
    archetype: 'Shadow Playmaker & Three Center-Backs',
    lineSplit: '3 · 5 · 1 · 1',
    summary: 'Floods midfield with five engine-room players while a #10 links directly behind a lone forward.',
    deltas: { attack: 0, midfield: 5, defense: 3, pressing: 1, setPieces: 2, possession: 2 },
  },
  '3-1-4-2': {
    archetype: 'Single Anchor & Twin Strikers',
    lineSplit: '3 · 1 · 4 · 2',
    summary: 'Screens the back three with a pure destroyer while pushing four midfielders behind twin forwards.',
    deltas: { attack: 4, midfield: 2, defense: 1, pressing: 3, setPieces: 2, possession: 1 },
  },
  '4-5-1': {
    archetype: 'Midfield Five Shield & Breakaway Nine',
    lineSplit: '4 · 5 · 1',
    summary: 'Locks down central passing lanes with a compact five-man midfield bank and fast wing outlets.',
    deltas: { attack: -2, midfield: 3, defense: 5, pressing: -1, setPieces: 2, possession: -2 },
  },
};

const TACTICAL_AXIS_LABELS: Array<{ key: keyof TacticalMetrics; label: string }> = [
  { key: 'attack', label: 'ATK' },
  { key: 'midfield', label: 'MID' },
  { key: 'defense', label: 'DEF' },
  { key: 'pressing', label: 'PRS' },
  { key: 'setPieces', label: 'SET' },
  { key: 'possession', label: 'POS' },
];

function clampMetric(value: number): number {
  return Math.max(35, Math.min(99, Math.round(value)));
}

function getFormationMatchupBonus(activeShape: string, oppShape: string): number {
  // Subtle rock-paper-scissors tactical edge capped at +/-8 Elo points
  const backThree = activeShape.startsWith('3-');
  const oppBackThree = oppShape.startsWith('3-');
  const backFive = activeShape.startsWith('5-');
  const oppBackFive = oppShape.startsWith('5-');

  let edge = 0;
  if (activeShape === '3-4-2-1' && oppShape === '4-2-3-1') edge += 5;
  if (activeShape === '4-3-3' && oppBackThree) edge += 6;
  if (activeShape === '3-5-2' && oppShape === '4-4-2') edge += 5;
  if (activeShape === '4-2-3-1' && oppBackFive) edge += 4;
  if (backFive && oppShape === '4-3-3') edge += 4;
  if (backThree && oppShape === '4-3-3') edge -= 4;
  return edge;
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h) + 1;
}

function sampleGoals(lambda: number, rng: () => number): number {
  const limit = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k += 1;
    p *= rng();
  } while (p > limit && k < 7);
  return Math.max(0, k - 1);
}

export const TacticalBoard: React.FC<TacticalBoardProps> = ({
  team,
  teams,
  compareTeamId,
  onChangeCompareTeamId,
  onOpenModal,
}) => {
  const { showLogos } = useDisplayPreferences();
  const [formationOverrides, setFormationOverrides] = useState<Record<string, string>>({});
  const [venueMode, setVenueMode] = useState<VenueMode>('home');
  const [simSeed, setSimSeed] = useState<number>(1);

  const selectedFormation = formationOverrides[team.id] ?? team.formation;
  const isOverridden = selectedFormation !== team.formation;

  const opponent = useMemo(
    () => teams.find((t) => t.id === compareTeamId && t.id !== team.id) ?? teams.find((t) => t.id !== team.id) ?? team,
    [teams, compareTeamId, team]
  );

  const colorProfile = getNationalTeamColors(team.id);
  const accentBtnText = getAccessibleTextOn(colorProfile.primary);

  const baseProfile = FORMATION_PROFILES[team.formation] ?? FORMATION_PROFILES['4-2-3-1'];
  const activeProfile = FORMATION_PROFILES[selectedFormation] ?? FORMATION_PROFILES['4-2-3-1'];

  const { adjustedTeam, axisDeltas, eloShift } = useMemo(() => {
    const deltas: TacticalMetrics = {
      attack: activeProfile.deltas.attack - baseProfile.deltas.attack,
      midfield: activeProfile.deltas.midfield - baseProfile.deltas.midfield,
      defense: activeProfile.deltas.defense - baseProfile.deltas.defense,
      pressing: activeProfile.deltas.pressing - baseProfile.deltas.pressing,
      setPieces: activeProfile.deltas.setPieces - baseProfile.deltas.setPieces,
      possession: activeProfile.deltas.possession - baseProfile.deltas.possession,
    };

    const nextTactical: TacticalMetrics = {
      attack: clampMetric(team.tactical.attack + deltas.attack),
      midfield: clampMetric(team.tactical.midfield + deltas.midfield),
      defense: clampMetric(team.tactical.defense + deltas.defense),
      pressing: clampMetric(team.tactical.pressing + deltas.pressing),
      setPieces: clampMetric(team.tactical.setPieces + deltas.setPieces),
      possession: clampMetric(team.tactical.possession + deltas.possession),
    };

    // Weighted tactical suitability + formation matchup edge
    const rawSynergy =
      deltas.attack * 1.15 +
      deltas.midfield * 1.1 +
      deltas.defense * 1.15 +
      deltas.pressing * 0.8 +
      deltas.setPieces * 0.55 +
      deltas.possession * 0.65;

    const matchupDelta =
      selectedFormation === team.formation
        ? 0
        : getFormationMatchupBonus(selectedFormation, opponent.formation) -
          getFormationMatchupBonus(team.formation, opponent.formation);

    const totalEloDelta =
      selectedFormation === team.formation
        ? 0
        : Math.max(-28, Math.min(28, Math.round(rawSynergy + matchupDelta)));

    const modTeam: NationalTeam = {
      ...team,
      formation: selectedFormation,
      eloRating: team.eloRating + totalEloDelta,
      tactical: nextTactical,
    };

    return {
      adjustedTeam: modTeam,
      axisDeltas: deltas,
      eloShift: totalEloDelta,
    };
  }, [team, selectedFormation, activeProfile, baseProfile, opponent.formation]);

  const outcomeComparison = useMemo(() => {
    const calcFor = (subject: NationalTeam) => {
      if (venueMode === 'home') {
        const p = computeMatchProbabilities(subject, opponent, false);
        const poss = Math.max(
          32,
          Math.min(68, Math.round(50 + (subject.tactical.possession - opponent.tactical.possession) * 0.45 + 2))
        );
        return {
          winPct: p.homeWinPct,
          drawPct: p.drawPct,
          lossPct: p.awayWinPct,
          teamXg: p.expectedHomeGoals,
          oppXg: p.expectedAwayGoals,
          possession: poss,
        };
      }
      if (venueMode === 'neutral') {
        const p = computeMatchProbabilities(subject, opponent, true);
        const poss = Math.max(
          32,
          Math.min(68, Math.round(50 + (subject.tactical.possession - opponent.tactical.possession) * 0.45))
        );
        return {
          winPct: p.homeWinPct,
          drawPct: p.drawPct,
          lossPct: p.awayWinPct,
          teamXg: p.expectedHomeGoals,
          oppXg: p.expectedAwayGoals,
          possession: poss,
        };
      }
      // Away venue: opponent is home
      const p = computeMatchProbabilities(opponent, subject, false);
      const poss = Math.max(
        32,
        Math.min(68, Math.round(50 + (subject.tactical.possession - opponent.tactical.possession) * 0.45 - 2))
      );
      return {
        winPct: p.awayWinPct,
        drawPct: p.drawPct,
        lossPct: p.homeWinPct,
        teamXg: p.expectedAwayGoals,
        oppXg: p.expectedHomeGoals,
        possession: poss,
      };
    };

    const baseline = calcFor(team);
    const active = calcFor(adjustedTeam);

    return {
      baseline,
      active,
      winDelta: active.winPct - baseline.winPct,
      drawDelta: active.drawPct - baseline.drawPct,
      lossDelta: active.lossPct - baseline.lossPct,
      xgDelta: Number((active.teamXg - baseline.teamXg).toFixed(2)),
      possDelta: active.possession - baseline.possession,
    };
  }, [team, adjustedTeam, opponent, venueMode]);

  const simulatedMatch = useMemo(() => {
    const rng = createSeededRng(
      hashSeed(`${team.id}-${selectedFormation}-${opponent.id}-${venueMode}-${simSeed}`)
    );
    const teamGoals = sampleGoals(outcomeComparison.active.teamXg, rng);
    const oppGoals = sampleGoals(outcomeComparison.active.oppXg, rng);
    const stats =
      venueMode === 'away'
        ? generateMatchStats(opponent, adjustedTeam, oppGoals, teamGoals, rng)
        : generateMatchStats(adjustedTeam, opponent, teamGoals, oppGoals, rng);

    const teamShots = venueMode === 'away' ? stats.awayShots : stats.homeShots;
    const oppShots = venueMode === 'away' ? stats.homeShots : stats.awayShots;
    const teamPoss = venueMode === 'away' ? stats.awayPossession : stats.homePossession;
    const result: 'W' | 'D' | 'L' =
      teamGoals > oppGoals ? 'W' : teamGoals < oppGoals ? 'L' : 'D';

    return {
      teamGoals,
      oppGoals,
      teamShots,
      oppShots,
      teamPoss,
      result,
    };
  }, [team.id, selectedFormation, opponent, adjustedTeam, venueMode, simSeed, outcomeComparison]);

  const handleSelectFormation = (preset: string) => {
    setFormationOverrides((prev) => ({
      ...prev,
      [team.id]: preset,
    }));
  };

  const handleResetFormation = () => {
    setFormationOverrides((prev) => {
      const next = { ...prev };
      delete next[team.id];
      return next;
    });
  };

  return (
    <section
      data-testid="tactical-board-section"
      className="rounded-2xl border bg-slate-50/70 dark:bg-[#0a1024]/75 p-4 sm:p-5 space-y-4"
      style={{ borderColor: colorProfile.border }}
    >
      {/* Top Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-white/10">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Sliders
              className="w-4 h-4 unl-team-accent"
              style={getTeamAccentCssVars(team.id) as React.CSSProperties}
            />
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              Tactical Board · {team.name} Formation Simulator
            </h3>
            <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-200/80 dark:bg-white/10 text-slate-700 dark:text-slate-200">
              Default: {team.formation}
            </span>
          </div>
          <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
            Toggle formation presets to preview pitch spacing, tactical axis trade-offs, and simulated match probabilities (Simulated Tactical Model).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex items-center p-0.5 rounded-lg bg-slate-200/70 dark:bg-[#101835] border border-slate-300/80 dark:border-white/12 text-[11px]"
            role="group"
            aria-label="Simulated match venue"
          >
            {(['home', 'neutral', 'away'] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setVenueMode(v)}
                className={`px-2.5 py-1 rounded-md font-semibold capitalize transition-colors cursor-pointer ${
                  venueMode === v
                    ? 'unl-active-tab text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {v}
              </button>
            ))}
          </div>

          {onOpenModal && (
            <button
              type="button"
              data-testid="tactical-board-expand-btn"
              onClick={onOpenModal}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-blue-400/50 bg-blue-600/15 hover:bg-blue-600/25 text-[11px] font-semibold text-blue-700 dark:text-sky-300 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>11-Man Tactical Modal</span>
            </button>
          )}

          {isOverridden && (
            <button
              type="button"
              onClick={handleResetFormation}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#101835] text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset ({team.formation})</span>
            </button>
          )}
        </div>
      </div>

      {/* Formation Preset Switcher */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400">
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            Select Formation Preset
          </span>
          <span className="font-mono">
            Active: <strong className="text-slate-900 dark:text-white">{selectedFormation}</strong> ·{' '}
            {activeProfile.archetype}
          </span>
        </div>
        <div className="grid grid-cols-4 sm:grid-cols-5 lg:grid-cols-7 gap-1.5" role="group" aria-label="Formation presets">
          {TACTICAL_FORMATION_PRESETS.map((preset) => {
            const isActive = selectedFormation === preset;
            const isDefault = team.formation === preset;
            return (
              <button
                key={preset}
                type="button"
                onClick={() => handleSelectFormation(preset)}
                aria-pressed={isActive}
                style={
                  isActive
                    ? {
                        background: colorProfile.gradient,
                        color: accentBtnText,
                        borderColor: colorProfile.accent,
                      }
                    : undefined
                }
                className={`relative px-2 py-2 rounded-lg border text-xs font-mono font-bold transition-all cursor-pointer flex flex-col items-center justify-center leading-tight ${
                  isActive
                    ? 'shadow-md'
                    : 'bg-white dark:bg-[#101835] border-slate-300/80 dark:border-white/12 text-slate-700 dark:text-slate-200 hover:border-slate-400 dark:hover:border-white/30'
                }`}
              >
                <span>{preset}</span>
                {isDefault && (
                  <span
                    className={`text-[8px] font-sans uppercase tracking-wider mt-0.5 ${
                      isActive ? 'opacity-90' : 'text-blue-600 dark:text-sky-300'
                    }`}
                  >
                    Official
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Pitch Board (Left) + Simulated Impact & Radar (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-900 dark:text-white">
              Formation Board ({selectedFormation})
            </span>
            <span className="font-mono text-slate-500 dark:text-slate-400">
              {team.code} · {activeProfile.lineSplit}
            </span>
          </div>

          <TacticalPitchBoard team={team} formationOverride={selectedFormation} />

          <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#101835]/80 p-3 text-[11px] space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-900 dark:text-white">
                {activeProfile.archetype}
              </span>
              <span
                className={`font-mono font-bold ${
                  eloShift > 0
                    ? 'text-emerald-700 dark:text-[#2FC85D]'
                    : eloShift < 0
                    ? 'text-rose-600 dark:text-[#F04444]'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {eloShift === 0 ? 'Baseline Elo' : `${eloShift > 0 ? '+' : ''}${eloShift} Tactical Elo`}
              </span>
            </div>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              {activeProfile.summary}
            </p>
            <div className="grid grid-cols-6 gap-1 pt-1 border-t border-slate-200 dark:border-white/10 text-center font-mono tabular-nums">
              {TACTICAL_AXIS_LABELS.map((axis) => {
                const delta = axisDeltas[axis.key];
                return (
                  <div key={axis.key} className="rounded bg-slate-50 dark:bg-[#0a1024] py-1 px-0.5">
                    <div className="text-[9px] text-slate-500 dark:text-slate-400">{axis.label}</div>
                    <div className="text-[11px] font-bold text-slate-900 dark:text-white">
                      {adjustedTeam.tactical[axis.key]}
                    </div>
                    <div
                      className={`text-[9px] font-semibold ${
                        delta > 0
                          ? 'text-emerald-700 dark:text-[#2FC85D]'
                          : delta < 0
                          ? 'text-rose-600 dark:text-[#F04444]'
                          : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      {delta > 0 ? `+${delta}` : delta === 0 ? '—' : delta}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-4">
          {/* Opponent Picker */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
              <ArrowLeftRight className="w-3.5 h-3.5 text-blue-600 dark:text-sky-300" />
              <span>Simulated Matchup vs Opponent</span>
            </span>
            <select
              aria-label="Select tactical comparison opponent"
              value={opponent.id}
              onChange={(e) => onChangeCompareTeamId(e.target.value)}
              className="bg-white dark:bg-[#101835] border border-slate-300 dark:border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
            >
              {teams
                .filter((t) => t.id !== team.id)
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.group} · {t.formation})
                  </option>
                ))}
            </select>
          </div>

          {/* Simulated Match Outcome Impact Panel */}
          <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#101835]/85 p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                <Sparkles className="w-3.5 h-3.5 text-amber-500 dark:text-[#F5B800]" />
                <span>
                  Simulated Outcome Impact ({venueMode.toUpperCase()}) vs {opponent.code} ({opponent.formation})
                </span>
              </div>
              <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                Simulated Tactical Model
              </span>
            </div>

            {/* Win / Draw / Loss Probability Bar */}
            <div className="space-y-1.5">
              <div className="h-3 rounded-full overflow-hidden flex bg-slate-200 dark:bg-[#0a1024] border border-slate-300/70 dark:border-white/10">
                <div
                  className="h-full bg-emerald-600 dark:bg-[#2FC85D] transition-all duration-300"
                  style={{ width: `${outcomeComparison.active.winPct}%` }}
                  title={`${team.name} Win ${outcomeComparison.active.winPct}%`}
                />
                <div
                  className="h-full bg-slate-400 dark:bg-slate-500 transition-all duration-300"
                  style={{ width: `${outcomeComparison.active.drawPct}%` }}
                  title={`Draw ${outcomeComparison.active.drawPct}%`}
                />
                <div
                  className="h-full bg-rose-600 dark:bg-[#F04444] transition-all duration-300"
                  style={{ width: `${outcomeComparison.active.lossPct}%` }}
                  title={`${opponent.name} Win ${outcomeComparison.active.lossPct}%`}
                />
              </div>

              <div className="grid grid-cols-3 gap-2 text-[11px] font-mono tabular-nums">
                <div className="rounded-lg bg-slate-50 dark:bg-[#0a1024] px-2.5 py-1.5">
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">{team.code} Win</div>
                  <div className="font-bold text-slate-900 dark:text-white flex items-baseline gap-1.5">
                    <span>{outcomeComparison.active.winPct}%</span>
                    {outcomeComparison.winDelta !== 0 && (
                      <span
                        className={`text-[10px] ${
                          outcomeComparison.winDelta > 0
                            ? 'text-emerald-700 dark:text-[#2FC85D]'
                            : 'text-rose-600 dark:text-[#F04444]'
                        }`}
                      >
                        {outcomeComparison.winDelta > 0 ? '+' : ''}
                        {outcomeComparison.winDelta}%
                      </span>
                    )}
                  </div>
                </div>

                <div className="rounded-lg bg-slate-50 dark:bg-[#0a1024] px-2.5 py-1.5">
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">Draw</div>
                  <div className="font-bold text-slate-900 dark:text-white flex items-baseline gap-1.5">
                    <span>{outcomeComparison.active.drawPct}%</span>
                    {outcomeComparison.drawDelta !== 0 && (
                      <span className="text-[10px] text-slate-500 dark:text-slate-400">
                        {outcomeComparison.drawDelta > 0 ? '+' : ''}
                        {outcomeComparison.drawDelta}%
                      </span>
                    )}
                  </div>
                </div>

                <div className="rounded-lg bg-slate-50 dark:bg-[#0a1024] px-2.5 py-1.5">
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">{opponent.code} Win</div>
                  <div className="font-bold text-slate-900 dark:text-white flex items-baseline gap-1.5">
                    <span>{outcomeComparison.active.lossPct}%</span>
                    {outcomeComparison.lossDelta !== 0 && (
                      <span
                        className={`text-[10px] ${
                          outcomeComparison.lossDelta < 0
                            ? 'text-emerald-700 dark:text-[#2FC85D]'
                            : 'text-rose-600 dark:text-[#F04444]'
                        }`}
                      >
                        {outcomeComparison.lossDelta > 0 ? '+' : ''}
                        {outcomeComparison.lossDelta}%
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Expected Goals & Possession Projection */}
            <div className="grid grid-cols-3 gap-2 text-[11px] font-mono tabular-nums pt-1">
              <div className="rounded-lg border border-slate-200 dark:border-white/8 px-2.5 py-1.5">
                <div className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <Crosshair className="w-3 h-3 text-blue-600 dark:text-sky-300" />
                  <span>{team.code} xG</span>
                </div>
                <div className="font-bold text-slate-900 dark:text-white">
                  {outcomeComparison.active.teamXg.toFixed(2)}
                  {outcomeComparison.xgDelta !== 0 && (
                    <span
                      className={`ml-1 text-[10px] ${
                        outcomeComparison.xgDelta > 0
                          ? 'text-emerald-700 dark:text-[#2FC85D]'
                          : 'text-rose-600 dark:text-[#F04444]'
                      }`}
                    >
                      ({outcomeComparison.xgDelta > 0 ? '+' : ''}
                      {outcomeComparison.xgDelta.toFixed(2)})
                    </span>
                  )}
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 dark:border-white/8 px-2.5 py-1.5">
                <div className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <Shield className="w-3 h-3 text-amber-500 dark:text-[#F5B800]" />
                  <span>{opponent.code} xG</span>
                </div>
                <div className="font-bold text-slate-900 dark:text-white">
                  {outcomeComparison.active.oppXg.toFixed(2)}
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 dark:border-white/8 px-2.5 py-1.5">
                <div className="text-[10px] text-slate-500 dark:text-slate-400">Proj. Poss.</div>
                <div className="font-bold text-slate-900 dark:text-white">
                  {outcomeComparison.active.possession}%
                  {outcomeComparison.possDelta !== 0 && (
                    <span
                      className={`ml-1 text-[10px] ${
                        outcomeComparison.possDelta > 0
                          ? 'text-emerald-700 dark:text-[#2FC85D]'
                          : 'text-rose-600 dark:text-[#F04444]'
                      }`}
                    >
                      ({outcomeComparison.possDelta > 0 ? '+' : ''}
                      {outcomeComparison.possDelta}%)
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Interactive Single-Match Outcome Simulator */}
            <div className="rounded-lg bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 px-3 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 text-xs">
                <span
                  className={`font-mono text-[10px] font-bold px-1.5 py-0.5 rounded ${
                    simulatedMatch.result === 'W'
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-[#2FC85D]'
                      : simulatedMatch.result === 'L'
                      ? 'bg-rose-500/15 text-rose-600 dark:text-[#F04444]'
                      : 'bg-slate-200 dark:bg-white/10 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  SIM #{simSeed}
                </span>
                <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                  {showLogos && <NationalFlag code={team.code} size="sm" />}
                  <span>{team.code}</span>
                  <span className="font-mono text-sm font-extrabold px-2 py-0.5 rounded bg-slate-200/80 dark:bg-white/10">
                    {simulatedMatch.teamGoals} – {simulatedMatch.oppGoals}
                  </span>
                  <span>{opponent.code}</span>
                  {showLogos && <NationalFlag code={opponent.code} size="sm" />}
                </div>
                <span className="hidden sm:inline font-mono text-[10px] text-slate-500 dark:text-slate-400">
                  Shots {simulatedMatch.teamShots}–{simulatedMatch.oppShots} · Poss {simulatedMatch.teamPoss}%
                </span>
              </div>

              <button
                type="button"
                onClick={() => setSimSeed((s) => s + 1)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer"
                style={{
                  background: colorProfile.gradient,
                  color: accentBtnText,
                  borderColor: colorProfile.accent,
                }}
              >
                <Play className="w-3 h-3" />
                <span>Simulate Match</span>
              </button>
            </div>
          </div>

          <TacticalRadarChart primaryTeam={adjustedTeam} secondaryTeam={opponent} />

          <div className="pt-2 border-t border-slate-200 dark:border-white/10">
            <div className="text-xs font-semibold text-slate-900 dark:text-white mb-1">
              Simulated MD1–MD5 Elo Trajectory ({selectedFormation})
            </div>
            <MatchdayTrendChart primaryTeam={adjustedTeam} />
          </div>
        </div>
      </div>
    </section>
  );
};
