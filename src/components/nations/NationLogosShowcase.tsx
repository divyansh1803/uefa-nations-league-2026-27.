import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Award, Calendar, Maximize2, Play, RotateCcw, Shield, Sparkles, Trophy } from 'lucide-react';
import { KnockoutTie, LeagueId, NationalTeam } from '../../types/competition';
import { TEAM_BY_ID } from '../../data/nationalTeams';
import { getFederationCrest } from '../../data/federationCrests';
import { getNationalTeamColors } from '../../data/nationalTeamColors';
import { CrestSize, NationCrest, NeonGlowIntensity } from '../shared/NationCrest';
import { NationalFlag } from '../shared/NationalFlag';
import { WorldCupWinnerBadge } from '../shared/WorldCupWinnerBadge';

interface NationLogosShowcaseProps {
  teams: NationalTeam[];
  quarterFinals?: KnockoutTie[];
  semiFinals?: KnockoutTie[];
  finalTie?: KnockoutTie | null;
  searchQuery?: string;
  leagueFilter?: 'ALL' | LeagueId;
  activeTeamId: string;
  onHighlightTeam: (teamId: string) => void;
  onSelectNation: (teamId: string) => void;
  onSimulateKnockouts?: () => void;
  onResetKnockouts?: () => void;
}

type BracketPreset = 'qf-official' | 'league-a-seeds' | 'league-b-contenders' | 'league-c-d';
export type LogoSizePreset = 'sm' | 'md' | 'lg' | 'xl';
export type NeonLightMode = 'off' | 'soft' | 'vivid' | 'max';

interface BracketPairingSet {
  label: string;
  subtitle: string;
  leftIds: [string, string, string, string];
  rightIds: [string, string, string, string];
  matchDates: [string, string, string, string];
}

const PRESET_BRACKETS: Record<BracketPreset, BracketPairingSet> = {
  'qf-official': {
    label: '2026–27 QF Crest Bracket (8)',
    subtitle: 'NED vs POR · ESP vs FRA · BEL vs GER · NOR vs ENG',
    leftIds: ['ned', 'por', 'esp', 'fra'],
    rightIds: ['bel', 'ger', 'nor', 'eng'],
    matchDates: ['28 / 31 Mar 2027', '26 / 29 Mar 2027', '26 / 29 Mar 2027', '27 / 31 Mar 2027'],
  },
  'league-a-seeds': {
    label: 'Pot 1–2 Heavyweights (8)',
    subtitle: 'ITA vs CRO · DEN vs TUR · GRE vs SRB · WAL vs CZE',
    leftIds: ['ita', 'cro', 'den', 'tur'],
    rightIds: ['gre', 'srb', 'wal', 'cze'],
    matchDates: ['League A Path 1', 'League A Path 2', 'League A Path 3', 'League A Path 4'],
  },
  'league-b-contenders': {
    label: 'League B Promotion Race (8)',
    subtitle: 'SCO vs SUI · HUN vs UKR · AUT vs POL · SWE vs ROU',
    leftIds: ['sco', 'sui', 'hun', 'ukr'],
    rightIds: ['aut', 'pol', 'swe', 'rou'],
    matchDates: ['Group B1', 'Group B2', 'Group B3', 'Group B4'],
  },
  'league-c-d': {
    label: 'Leagues C & D Challengers (8)',
    subtitle: 'ISL vs SVK · ALB vs FIN · GIB vs SMR · LUX vs MLT',
    leftIds: ['isl', 'svk', 'alb', 'fin'],
    rightIds: ['gib', 'smr', 'lux', 'mlt'],
    matchDates: ['Group C1–C2', 'Group C3–C4', 'League D1', 'League D2'],
  },
};

const BRACKET_CREST_SIZE: Record<LogoSizePreset, CrestSize> = {
  sm: 'lg',
  md: 'xl',
  lg: '2xl',
  xl: '3xl',
};

const DIRECTORY_CREST_SIZE: Record<LogoSizePreset, CrestSize> = {
  sm: 'md',
  md: 'lg',
  lg: 'xl',
  xl: '3xl',
};

const DIRECTORY_PEDESTAL_CLASS: Record<LogoSizePreset, string> = {
  sm: 'max-w-[74px] p-2',
  md: 'max-w-[92px] p-2.5',
  lg: 'max-w-[116px] p-3',
  xl: 'max-w-[152px] p-3.5',
};

const DIRECTORY_GRID_CLASS: Record<LogoSizePreset, string> = {
  sm: 'grid-cols-3 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8 xl:grid-cols-10 gap-3',
  md: 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-9 gap-3.5',
  lg: 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4',
  xl: 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-5',
};

function getSafeNeonColor(teamId: string): string {
  const c = getNationalTeamColors(teamId);
  const clean = c.primary.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((ch) => ch + ch).join('') : clean.padEnd(6, '0');
  const num = parseInt(full, 16);
  const r = ((num >> 16) & 255) / 255;
  const g = ((num >> 8) & 255) / 255;
  const b = (num & 255) / 255;
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  if (lum < 0.06 || lum > 0.88) {
    return c.accent;
  }
  return c.primary;
}

function getTwoLegAggregate(tie: KnockoutTie | undefined, side: 'home' | 'away'): number | null {
  if (!tie) return null;
  if (side === 'home') {
    return tie.leg1HomeGoals !== null && tie.leg2AwayGoals !== null
      ? tie.leg1HomeGoals + tie.leg2AwayGoals
      : null;
  }
  return tie.leg1AwayGoals !== null && tie.leg2HomeGoals !== null
    ? tie.leg1AwayGoals + tie.leg2HomeGoals
    : null;
}

export const NationLogosShowcase: React.FC<NationLogosShowcaseProps> = ({
  teams,
  quarterFinals = [],
  semiFinals = [],
  finalTie = null,
  searchQuery = '',
  leagueFilter = 'ALL',
  activeTeamId,
  onHighlightTeam,
  onSelectNation,
  onSimulateKnockouts,
  onResetKnockouts,
}) => {
  const [bracketPreset, setBracketPreset] = useState<BracketPreset>('qf-official');
  const [useLiveBracket, setUseLiveBracket] = useState(false);
  const [logoSize, setLogoSize] = useState<LogoSizePreset>('lg');
  const [neonLight, setNeonLight] = useState<NeonLightMode>('vivid');
  const [hoveredTeamId, setHoveredTeamId] = useState<string | null>(null);

  const hasSimulatedKnockouts = Boolean(
    quarterFinals.some((q) => q.winnerId) || semiFinals.length > 0 || finalTie?.winnerId
  );

  // Align left wing to SF1 (QF3 NED/POR + QF1 ESP/FRA) and right wing to SF2 (QF4 BEL/GER + QF2 NOR/ENG)
  const qf1 = quarterFinals[0];
  const qf2 = quarterFinals[1];
  const qf3 = quarterFinals[2];
  const qf4 = quarterFinals[3];

  const liveBracketIds = useMemo<BracketPairingSet | null>(() => {
    if (quarterFinals.length < 4) return null;
    if (
      !qf1?.homeTeamId ||
      !qf1?.awayTeamId ||
      !qf2?.homeTeamId ||
      !qf2?.awayTeamId ||
      !qf3?.homeTeamId ||
      !qf3?.awayTeamId ||
      !qf4?.homeTeamId ||
      !qf4?.awayTeamId
    ) {
      return null;
    }
    return {
      label: 'Live Knockouts (8)',
      subtitle: hasSimulatedKnockouts
        ? 'Live 2-Legged QF, Semi-Final & Championship Simulation'
        : 'Active Two-Legged Quarter-Final Standings Pairings',
      leftIds: [qf3.homeTeamId, qf3.awayTeamId, qf1.homeTeamId, qf1.awayTeamId],
      rightIds: [qf4.homeTeamId, qf4.awayTeamId, qf2.homeTeamId, qf2.awayTeamId],
      matchDates: ['QF3 · 28/31 Mar', 'QF1 · 26/29 Mar', 'QF4 · 26/29 Mar', 'QF2 · 27/31 Mar'],
    };
  }, [quarterFinals, qf1, qf2, qf3, qf4, hasSimulatedKnockouts]);

  const activeBracket =
    useLiveBracket && liveBracketIds ? liveBracketIds : PRESET_BRACKETS[bracketPreset];

  const leftTeams = activeBracket.leftIds.map((id) => TEAM_BY_ID.get(id)).filter(Boolean) as NationalTeam[];
  const rightTeams = activeBracket.rightIds.map((id) => TEAM_BY_ID.get(id)).filter(Boolean) as NationalTeam[];

  const sf1 = semiFinals[0];
  const sf2 = semiFinals[1];
  const sf1Winner = sf1?.winnerId ? TEAM_BY_ID.get(sf1.winnerId) : undefined;
  const sf2Winner = sf2?.winnerId ? TEAM_BY_ID.get(sf2.winnerId) : undefined;
  const liveChampion = finalTie?.winnerId ? TEAM_BY_ID.get(finalTie.winnerId) : undefined;

  const qfTeamOutcomeMap = useMemo(() => {
    const map = new Map<string, { agg: number | null; legSummary: string | null; isWinner: boolean; isEliminated: boolean }>();
    for (const qf of quarterFinals) {
      const hAgg = getTwoLegAggregate(qf, 'home');
      const aAgg = getTwoLegAggregate(qf, 'away');
      const legStr =
        qf.leg1HomeGoals !== null && qf.leg2HomeGoals !== null
          ? `L1 ${qf.leg1HomeGoals}-${qf.leg1AwayGoals} · L2 ${qf.leg2HomeGoals}-${qf.leg2AwayGoals}`
          : null;
      if (qf.homeTeamId) {
        map.set(qf.homeTeamId, {
          agg: hAgg,
          legSummary: legStr,
          isWinner: qf.winnerId === qf.homeTeamId,
          isEliminated: Boolean(qf.winnerId && qf.winnerId !== qf.homeTeamId),
        });
      }
      if (qf.awayTeamId) {
        map.set(qf.awayTeamId, {
          agg: aAgg,
          legSummary: legStr,
          isWinner: qf.winnerId === qf.awayTeamId,
          isEliminated: Boolean(qf.winnerId && qf.winnerId !== qf.awayTeamId),
        });
      }
    }
    return map;
  }, [quarterFinals]);

  const filteredDirectory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...teams]
      .filter((t) => (leagueFilter === 'ALL' ? true : t.league === leagueFilter))
      .filter((t) => {
        if (!q) return true;
        const crest = getFederationCrest(t.id);
        return (
          t.name.toLowerCase().includes(q) ||
          t.code.toLowerCase().includes(q) ||
          t.association.toLowerCase().includes(q) ||
          (crest?.acronym.toLowerCase().includes(q) ?? false)
        );
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [teams, leagueFilter, searchQuery]);

  const focusedTeam = TEAM_BY_ID.get(activeTeamId) ?? teams[0];
  const focusedCrest = getFederationCrest(focusedTeam.id);
  const focusedColors = getNationalTeamColors(focusedTeam.id);
  const focusedNeon = getSafeNeonColor(focusedTeam.id);

  const resolveNeon = (teamId: string): { color?: string; intensity: NeonGlowIntensity } => {
    const isSpot = teamId === focusedTeam.id || teamId === hoveredTeamId;
    if (neonLight === 'off') {
      return isSpot ? { color: getSafeNeonColor(teamId), intensity: 'soft' } : { intensity: 'soft' };
    }
    if (isSpot) {
      return { color: getSafeNeonColor(teamId), intensity: 'max' };
    }
    return { color: getSafeNeonColor(teamId), intensity: neonLight };
  };

  return (
    <div className="space-y-6">
      {/* Control Toolbar for Neon Glow Intensity + Nation Logo Size */}
      <section className="rounded-2xl border border-slate-200 dark:border-white/12 bg-white dark:bg-[#141720] px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
            <Sparkles className="w-4 h-4 text-sky-500" />
            <span>Glowing Neon Light</span>
          </span>
          <div
            role="group"
            aria-label="Nation logo neon light intensity"
            className="inline-flex rounded-xl p-1 bg-slate-100 dark:bg-[#0c0e14] border border-slate-200 dark:border-white/10"
          >
            {(
              [
                { id: 'off', label: 'Off' },
                { id: 'soft', label: 'Soft' },
                { id: 'vivid', label: 'Vivid' },
                { id: 'max', label: 'Arena Max' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                data-testid={`neon-light-${opt.id}-btn`}
                onClick={() => setNeonLight(opt.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  neonLight === opt.id
                    ? 'unl-active-tab text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
            <Maximize2 className="w-4 h-4 text-sky-500" />
            <span>Logo Size</span>
          </span>
          <div
            role="group"
            aria-label="Nation logo display size"
            className="inline-flex rounded-xl p-1 bg-slate-100 dark:bg-[#0c0e14] border border-slate-200 dark:border-white/10"
          >
            {(
              [
                { id: 'sm', label: 'Compact' },
                { id: 'md', label: 'Medium' },
                { id: 'lg', label: 'Large' },
                { id: 'xl', label: 'XL Jumbo' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                data-testid={`logo-size-${opt.id}-btn`}
                onClick={() => setLogoSize(opt.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  logoSize === opt.id
                    ? 'unl-active-tab text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Section 1: Symmetrical Dark Knockout Federation Crest Bracket */}
      <section
        data-testid="nation-logos-bracket-section"
        className="rounded-2xl border border-slate-800/80 dark:border-white/12 bg-[#16181d] text-white overflow-hidden shadow-2xl"
      >
        <div className="px-5 sm:px-6 py-4 border-b border-white/10 bg-[#1c1f26] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-slate-400">
              Federation Crest Representation · Symmetrical Knockout Tree
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white mt-0.5">
              National Association Crest Bracket
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'qf-official', label: 'QF Bracket (8)' },
                { id: 'league-a-seeds', label: 'League A Seeds' },
                { id: 'league-b-contenders', label: 'League B' },
                { id: 'league-c-d', label: 'Leagues C & D' },
              ] as const
            ).map((opt) => {
              const selected = !useLiveBracket && bracketPreset === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setUseLiveBracket(false);
                    setBracketPreset(opt.id);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    selected
                      ? 'bg-sky-500 text-slate-950 font-bold'
                      : 'bg-white/6 hover:bg-white/12 text-slate-300 border border-white/10'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}

            {liveBracketIds && (
              <button
                type="button"
                data-testid="live-knockouts-btn"
                onClick={() => {
                  setUseLiveBracket(true);
                  if (!hasSimulatedKnockouts && onSimulateKnockouts) {
                    onSimulateKnockouts();
                  }
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  useLiveBracket
                    ? 'bg-emerald-400 text-slate-950 font-bold'
                    : 'bg-white/6 hover:bg-white/12 text-slate-300 border border-white/10'
                }`}
              >
                Live Knockouts
              </button>
            )}

            {onSimulateKnockouts && (
              <button
                type="button"
                data-testid="badges-simulate-knockouts-btn"
                onClick={() => {
                  setUseLiveBracket(true);
                  onSimulateKnockouts();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 bg-[#2B8CE5] hover:bg-[#3B9DF5] text-white transition-colors cursor-pointer"
              >
                <Play className="w-3 h-3" />
                <span>{hasSimulatedKnockouts ? 'Re-Simulate' : 'Simulate Knockouts'}</span>
              </button>
            )}

            {onResetKnockouts && hasSimulatedKnockouts && (
              <button
                type="button"
                data-testid="badges-reset-knockouts-btn"
                onClick={onResetKnockouts}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 bg-white/8 hover:bg-white/15 text-slate-200 border border-white/15 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Main Bracket Stage matching reference layout with Neon Rim Illumination */}
        <div className="px-4 sm:px-8 lg:px-12 py-8 sm:py-10 bg-[#191b1f]">
          <div className="hidden sm:grid grid-cols-[minmax(150px,260px)_1fr_minmax(150px,260px)] items-stretch max-w-6xl mx-auto">
            {/* Left 4 Federation Crests */}
            <div className="grid grid-rows-4 gap-5 py-1">
              {leftTeams.map((team) => {
                const crest = getFederationCrest(team.id);
                const selected = team.id === focusedTeam.id;
                const neonState = resolveNeon(team.id);
                const outcome = useLiveBracket ? qfTeamOutcomeMap.get(team.id) : undefined;
                const neonHex = outcome?.isWinner ? '#22B14C' : neonState.color;
                return (
                  <button
                    key={team.id}
                    type="button"
                    onMouseEnter={() => setHoveredTeamId(team.id)}
                    onMouseLeave={() => setHoveredTeamId(null)}
                    onClick={() => onHighlightTeam(team.id)}
                    onDoubleClick={() => onSelectNation(team.id)}
                    aria-label={`${team.name} (${crest?.acronym ?? team.code}) federation crest`}
                    style={
                      outcome?.isWinner
                        ? {
                            borderColor: '#22B14C',
                            boxShadow: '0 0 22px rgba(34, 177, 76, 0.45)',
                          }
                        : neonHex && selected
                        ? {
                            borderColor: neonHex,
                            boxShadow: `0 0 22px ${neonHex}55, inset 0 0 18px ${neonHex}22`,
                          }
                        : undefined
                    }
                    className={`group relative flex items-center justify-end gap-3 px-3 py-2.5 rounded-xl border transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                      outcome?.isWinner
                        ? 'bg-emerald-500/10'
                        : selected
                        ? 'bg-white/[0.06]'
                        : 'border-transparent hover:bg-white/[0.04]'
                    } ${outcome?.isEliminated ? 'opacity-65' : ''}`}
                  >
                    <div className="hidden md:block text-right min-w-0">
                      <div className="text-xs font-semibold text-white truncate flex items-center justify-end gap-1.5">
                        {outcome?.agg !== null && outcome?.agg !== undefined && (
                          <span className="font-mono tabular-nums text-sky-300 font-bold">
                            {outcome.agg}
                          </span>
                        )}
                        <span className="truncate">{team.name}</span>
                      </div>
                      <div className="text-[10px] font-mono text-slate-400 truncate">
                        {outcome?.isWinner ? (
                          <span className="text-emerald-300 font-bold">
                            QF Winner{outcome.legSummary ? ` · ${outcome.legSummary}` : ` · ${team.code}`}
                          </span>
                        ) : outcome?.legSummary ? (
                          <span>{outcome.legSummary}</span>
                        ) : (
                          `${crest?.acronym ?? team.code} · ${team.code}`
                        )}
                      </div>
                    </div>
                    <NationCrest
                      code={team.code}
                      name={team.name}
                      size={BRACKET_CREST_SIZE[logoSize]}
                      neonColor={neonHex}
                      neonIntensity={outcome?.isWinner ? 'max' : neonState.intensity}
                      eager
                      className="transition-transform duration-200 group-hover:scale-105"
                    />
                  </button>
                );
              })}
            </div>

            {/* Center Crisp Orthogonal White Connector Geometry */}
            <div className="relative min-h-[480px] flex items-center justify-center">
              <svg
                viewBox="0 0 360 400"
                preserveAspectRatio="none"
                className="w-full h-full"
                aria-hidden="true"
              >
                <path
                  d="M 0 50 H 78 V 150 H 0 M 78 100 H 124"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeOpacity="0.88"
                  strokeWidth="2.4"
                  strokeLinejoin="miter"
                />
                <path
                  d="M 0 250 H 78 V 350 H 0 M 78 300 H 124"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeOpacity="0.88"
                  strokeWidth="2.4"
                  strokeLinejoin="miter"
                />
                <path
                  d="M 124 100 V 300 M 124 200 H 170"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeOpacity="0.88"
                  strokeWidth="2.4"
                  strokeLinejoin="miter"
                />

                <path
                  d="M 360 50 H 282 V 150 H 360 M 282 100 H 236"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeOpacity="0.88"
                  strokeWidth="2.4"
                  strokeLinejoin="miter"
                />
                <path
                  d="M 360 250 H 282 V 350 H 360 M 282 300 H 236"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeOpacity="0.88"
                  strokeWidth="2.4"
                  strokeLinejoin="miter"
                />
                <path
                  d="M 236 100 V 300 M 236 200 H 190"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeOpacity="0.88"
                  strokeWidth="2.4"
                  strokeLinejoin="miter"
                />
              </svg>

              <div className="pointer-events-none absolute inset-x-0 top-2 flex justify-center">
                <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-slate-400 text-center px-4">
                  {activeBracket.subtitle}
                </span>
              </div>

              {/* Live Knockouts Advancing SF Winners & Champion Overlay inside Bracket Center */}
              {useLiveBracket && hasSimulatedKnockouts && (
                <div className="absolute inset-0 flex items-center justify-between px-4 sm:px-6 pointer-events-none">
                  {/* Left SF1 Advancing Winner */}
                  <div className="flex flex-col items-center gap-1 pointer-events-auto">
                    {sf1Winner && (
                      <button
                        type="button"
                        onClick={() => onHighlightTeam(sf1Winner.id)}
                        className="flex flex-col items-center gap-1 p-1.5 rounded-xl bg-[#111524]/95 border border-emerald-400/50 shadow-lg cursor-pointer hover:scale-105 transition-transform"
                        title={`SF1 Winner: ${sf1Winner.name}`}
                      >
                        <NationCrest
                          code={sf1Winner.code}
                          name={sf1Winner.name}
                          size="xs"
                          neonColor="#22B14C"
                          neonIntensity="vivid"
                        />
                        <span className="text-[9px] font-mono font-bold text-emerald-300">
                          SF1 {sf1?.leg1HomeGoals ?? 0}-{sf1?.leg1AwayGoals ?? 0}
                        </span>
                      </button>
                    )}
                  </div>

                  {/* Center Simulated Champion Crest */}
                  <div className="flex flex-col items-center gap-1 pointer-events-auto">
                    {liveChampion && (
                      <button
                        type="button"
                        onClick={() => onHighlightTeam(liveChampion.id)}
                        className="flex flex-col items-center gap-1.5 px-3 py-2 rounded-2xl bg-[#101528]/95 border border-amber-400/70 shadow-[0_0_26px_rgba(250,204,21,0.35)] cursor-pointer hover:scale-105 transition-transform"
                        title={`2026–27 Simulated Champion: ${liveChampion.name}`}
                      >
                        <NationCrest
                          code={liveChampion.code}
                          name={liveChampion.name}
                          size="md"
                          neonColor="#FACC15"
                          neonIntensity="max"
                        />
                        <span className="text-[10px] font-mono font-bold text-amber-300 whitespace-nowrap">
                          {liveChampion.code} · {finalTie?.leg1HomeGoals ?? 0}-{finalTie?.leg1AwayGoals ?? 0}
                        </span>
                      </button>
                    )}
                  </div>

                  {/* Right SF2 Advancing Winner */}
                  <div className="flex flex-col items-center gap-1 pointer-events-auto">
                    {sf2Winner && (
                      <button
                        type="button"
                        onClick={() => onHighlightTeam(sf2Winner.id)}
                        className="flex flex-col items-center gap-1 p-1.5 rounded-xl bg-[#111524]/95 border border-emerald-400/50 shadow-lg cursor-pointer hover:scale-105 transition-transform"
                        title={`SF2 Winner: ${sf2Winner.name}`}
                      >
                        <NationCrest
                          code={sf2Winner.code}
                          name={sf2Winner.name}
                          size="xs"
                          neonColor="#22B14C"
                          neonIntensity="vivid"
                        />
                        <span className="text-[9px] font-mono font-bold text-emerald-300">
                          SF2 {sf2?.leg1HomeGoals ?? 0}-{sf2?.leg1AwayGoals ?? 0}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              <div className="pointer-events-none absolute inset-x-0 bottom-2 flex justify-center">
                <span className="text-[10px] font-mono text-slate-500">
                  {useLiveBracket && hasSimulatedKnockouts
                    ? 'Click any nation logo to inspect tie & federation details'
                    : 'Click any crest to inspect federation details'}
                </span>
              </div>
            </div>

            {/* Right 4 Federation Crests */}
            <div className="grid grid-rows-4 gap-5 py-1">
              {rightTeams.map((team) => {
                const crest = getFederationCrest(team.id);
                const selected = team.id === focusedTeam.id;
                const neonState = resolveNeon(team.id);
                const outcome = useLiveBracket ? qfTeamOutcomeMap.get(team.id) : undefined;
                const neonHex = outcome?.isWinner ? '#22B14C' : neonState.color;
                return (
                  <button
                    key={team.id}
                    type="button"
                    onMouseEnter={() => setHoveredTeamId(team.id)}
                    onMouseLeave={() => setHoveredTeamId(null)}
                    onClick={() => onHighlightTeam(team.id)}
                    onDoubleClick={() => onSelectNation(team.id)}
                    aria-label={`${team.name} (${crest?.acronym ?? team.code}) federation crest`}
                    style={
                      outcome?.isWinner
                        ? {
                            borderColor: '#22B14C',
                            boxShadow: '0 0 22px rgba(34, 177, 76, 0.45)',
                          }
                        : neonHex && selected
                        ? {
                            borderColor: neonHex,
                            boxShadow: `0 0 22px ${neonHex}55, inset 0 0 18px ${neonHex}22`,
                          }
                        : undefined
                    }
                    className={`group relative flex items-center justify-start gap-3 px-3 py-2.5 rounded-xl border transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                      outcome?.isWinner
                        ? 'bg-emerald-500/10'
                        : selected
                        ? 'bg-white/[0.06]'
                        : 'border-transparent hover:bg-white/[0.04]'
                    } ${outcome?.isEliminated ? 'opacity-65' : ''}`}
                  >
                    <NationCrest
                      code={team.code}
                      name={team.name}
                      size={BRACKET_CREST_SIZE[logoSize]}
                      neonColor={neonHex}
                      neonIntensity={outcome?.isWinner ? 'max' : neonState.intensity}
                      eager
                      className="transition-transform duration-200 group-hover:scale-105"
                    />
                    <div className="hidden md:block text-left min-w-0">
                      <div className="text-xs font-semibold text-white truncate flex items-center gap-1.5">
                        <span className="truncate">{team.name}</span>
                        {outcome?.agg !== null && outcome?.agg !== undefined && (
                          <span className="font-mono tabular-nums text-sky-300 font-bold">
                            {outcome.agg}
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] font-mono text-slate-400 truncate">
                        {outcome?.isWinner ? (
                          <span className="text-emerald-300 font-bold">
                            QF Winner{outcome.legSummary ? ` · ${outcome.legSummary}` : ` · ${team.code}`}
                          </span>
                        ) : outcome?.legSummary ? (
                          <span>{outcome.legSummary}</span>
                        ) : (
                          `${crest?.acronym ?? team.code} · ${team.code}`
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mobile Compact Bracket Stack (<640px) */}
          <div className="sm:hidden space-y-4">
            {[
              { title: activeBracket.matchDates[0], pair: [leftTeams[0], leftTeams[1]], tie: useLiveBracket ? qf3 : undefined },
              { title: activeBracket.matchDates[1], pair: [leftTeams[2], leftTeams[3]], tie: useLiveBracket ? qf1 : undefined },
              { title: activeBracket.matchDates[2], pair: [rightTeams[0], rightTeams[1]], tie: useLiveBracket ? qf4 : undefined },
              { title: activeBracket.matchDates[3], pair: [rightTeams[2], rightTeams[3]], tie: useLiveBracket ? qf2 : undefined },
            ].map((tie, idx) => (
              <div
                key={`${tie.title}-${idx}`}
                className="rounded-xl border border-white/12 bg-[#20232a] p-3 space-y-2"
              >
                <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-slate-400">
                  <span>{tie.title}</span>
                  {tie.tie?.leg1HomeGoals !== null && tie.tie?.leg1HomeGoals !== undefined && (
                    <span className="text-sky-300">
                      L1 {tie.tie.leg1HomeGoals}-{tie.tie.leg1AwayGoals} · L2 {tie.tie.leg2HomeGoals}-{tie.tie.leg2AwayGoals}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {tie.pair.map((team) => {
                    if (!team) return null;
                    const neonState = resolveNeon(team.id);
                    const outcome = useLiveBracket ? qfTeamOutcomeMap.get(team.id) : undefined;
                    return (
                      <button
                        key={team.id}
                        type="button"
                        onClick={() => onHighlightTeam(team.id)}
                        className={`flex flex-col items-center gap-2 p-3 rounded-lg border transition-colors cursor-pointer ${
                          outcome?.isWinner
                            ? 'border-emerald-400 bg-emerald-500/15'
                            : team.id === focusedTeam.id
                            ? 'border-sky-400 bg-white/10'
                            : 'border-white/10 bg-[#17191e]'
                        } ${outcome?.isEliminated ? 'opacity-65' : ''}`}
                      >
                        <NationCrest
                          code={team.code}
                          name={team.name}
                          size={BRACKET_CREST_SIZE[logoSize]}
                          neonColor={outcome?.isWinner ? '#22B14C' : neonState.color}
                          neonIntensity={outcome?.isWinner ? 'max' : neonState.intensity}
                          eager
                        />
                        <span className="text-xs font-semibold text-white truncate max-w-full">
                          {team.name} {outcome?.agg !== null && outcome?.agg !== undefined ? `(${outcome.agg})` : ''}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">
                          {outcome?.isWinner ? 'QF Winner' : getFederationCrest(team.id)?.acronym ?? team.code}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Interactive Selected Federation Inspector Footer */}
        <div className="px-5 sm:px-6 py-4 border-t border-white/10 bg-[#14161b] flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div
              className="w-16 h-16 rounded-xl bg-[#1a1d24] border flex items-center justify-center p-2 shrink-0"
              style={{
                borderColor: `${focusedNeon}99`,
                boxShadow: `0 0 22px ${focusedNeon}55`,
              }}
            >
              <NationCrest
                code={focusedTeam.code}
                name={focusedTeam.name}
                size="md"
                neonColor={focusedNeon}
                neonIntensity="max"
                eager
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <NationalFlag code={focusedTeam.code} shape="rect" size="xs" />
                <span className="font-display text-lg font-bold text-white">
                  {focusedTeam.name}
                </span>
                <span className="font-mono text-xs text-sky-300">
                  {focusedCrest?.acronym ?? focusedTeam.code}
                </span>
              </div>
              <div className="text-xs text-slate-300 truncate mt-0.5">
                {focusedCrest?.associationName ?? focusedTeam.association} · Est.{' '}
                <span className="font-mono tabular-nums">{focusedCrest?.founded ?? 1900}</span>
              </div>
              <div className="text-[11px] font-mono tabular-nums text-slate-400 mt-1 flex flex-wrap items-center gap-2">
                <span>League {focusedTeam.league} · Grp {focusedTeam.group}</span>
                <span>·</span>
                <span>FIFA #{focusedTeam.fifaRank}</span>
                <WorldCupWinnerBadge teamIdOrCode={focusedTeam.id} variant="detailed" />
                {focusedCrest && (focusedCrest.euros > 0 || focusedCrest.unlTitles > 0) && (
                  <>
                    <span>·</span>
                    <span className="text-amber-300">
                      {focusedCrest.euros > 0 ? `${focusedCrest.euros}x EURO ` : ''}
                      {focusedCrest.unlTitles > 0 ? `${focusedCrest.unlTitles}x UNL` : ''}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onSelectNation(focusedTeam.id)}
            style={{ borderColor: focusedColors.accent }}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 border text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <span>Open {focusedTeam.name} Dossier</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* Section 2: Complete All 54 UEFA Member Association Logos Grid */}
      <section
        data-testid="all-54-nation-logos-grid"
        className="rounded-2xl border border-slate-200 dark:border-white/12 bg-white dark:bg-[#14161b] overflow-hidden shadow-lg"
      >
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-slate-500 dark:text-slate-400">
              <Shield className="w-3.5 h-3.5 text-sky-500" />
              <span>Official UEFA Confederation Directory</span>
            </div>
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
              All {filteredDirectory.length} National Football Association Logos
            </h2>
          </div>

          <div className="flex items-center gap-4 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5 text-amber-500" />
              <span>54 UEFA Members</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-sky-500" />
              <span>Leagues A–D</span>
            </span>
            <span className="hidden sm:inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-emerald-500" />
              <span>2026–27 Cycle</span>
            </span>
          </div>
        </div>

        <div className={`p-5 sm:p-6 grid ${DIRECTORY_GRID_CLASS[logoSize]}`}>
          {filteredDirectory.map((team) => {
            const crest = getFederationCrest(team.id);
            const isSelected = team.id === focusedTeam.id;
            const isHovered = team.id === hoveredTeamId;
            const neonState = resolveNeon(team.id);
            const neonHex = neonState.color;
            const isGlowing = Boolean(neonHex);

            return (
              <motion.button
                key={team.id}
                type="button"
                whileHover={{ y: -2 }}
                transition={{ duration: 0.14 }}
                onMouseEnter={() => setHoveredTeamId(team.id)}
                onMouseLeave={() => setHoveredTeamId(null)}
                onClick={() => onHighlightTeam(team.id)}
                onDoubleClick={() => onSelectNation(team.id)}
                aria-pressed={isSelected}
                style={
                  isSelected && neonHex
                    ? {
                        borderColor: neonHex,
                        boxShadow: `0 0 24px ${neonHex}77, inset 0 0 18px ${neonHex}28`,
                      }
                    : isHovered && neonHex
                      ? {
                          borderColor: `${neonHex}cc`,
                          boxShadow: `0 0 18px ${neonHex}55`,
                        }
                      : isGlowing && neonHex
                        ? {
                            borderColor: `${neonHex}44`,
                            boxShadow: `0 0 12px ${neonHex}26`,
                          }
                        : undefined
                }
                className={`group relative rounded-xl border p-3 flex flex-col items-center text-center gap-3 transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-slate-900 text-white dark:bg-[#1a1f2d]'
                    : 'border-slate-200 dark:border-white/10 bg-[#12151c] text-white hover:bg-[#191d27]'
                }`}
              >
                <div className="absolute top-2 right-2 z-10">
                  <WorldCupWinnerBadge teamIdOrCode={team.id} variant="compact" size="xs" />
                </div>
                <div
                  className={`w-full aspect-square ${DIRECTORY_PEDESTAL_CLASS[logoSize]} rounded-xl bg-[#161922] border border-white/10 flex items-center justify-center transition-colors`}
                  style={
                    neonHex
                      ? {
                          background: `radial-gradient(circle at 50% 50%, ${neonHex}26 0%, #141720 75%)`,
                          borderColor: isSelected || isHovered ? `${neonHex}99` : `${neonHex}33`,
                        }
                      : undefined
                  }
                >
                  <NationCrest
                    code={team.code}
                    name={team.name}
                    size={DIRECTORY_CREST_SIZE[logoSize]}
                    neonColor={neonHex}
                    neonIntensity={neonState.intensity}
                    className="transition-transform duration-200 group-hover:scale-105"
                  />
                </div>

                <div className="w-full min-w-0 space-y-0.5">
                  <div
                    className="text-xs font-semibold truncate text-white"
                    style={
                      (isSelected || isHovered) && neonHex
                        ? { textShadow: `0 0 10px ${neonHex}` }
                        : undefined
                    }
                  >
                    {team.name}
                  </div>
                  <div className="text-[10px] font-mono tabular-nums truncate text-slate-300">
                    {crest?.acronym ?? team.code} · {team.group}
                  </div>
                  <div className="text-[10px] truncate text-slate-400">
                    Est. {crest?.founded ?? 1900}
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>

        {filteredDirectory.length === 0 && (
          <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
            No national football association logos match &ldquo;{searchQuery}&rdquo;.
          </div>
        )}
      </section>
    </div>
  );
};
