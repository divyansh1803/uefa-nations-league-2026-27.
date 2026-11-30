import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { motion } from 'motion/react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowLeftRight, BarChart3, Calendar, Search, Shield, Sparkles, Swords, Trophy } from 'lucide-react';
import { FixtureMatch, NationalTeam } from '../../types/competition';
import { INTERNATIONAL_RIVALRIES } from '../../data/history';
import { getAccessibleTextOn, getNationalTeamColors } from '../../data/nationalTeamColors';
import { computeMatchProbabilities } from '../../engine/simulationEngine';
import { NationalFlag } from '../shared/NationalFlag';

interface HeadToHeadComparisonProps {
  teams: NationalTeam[];
  fixtures?: FixtureMatch[];
  initialTeamAId?: string;
  initialTeamBId?: string;
  onSelectNation?: (teamId: string) => void;
}

interface SearchableTeamDropdownProps {
  label: string;
  teams: NationalTeam[];
  selectedTeamId: string;
  excludeTeamId?: string;
  onChange: (teamId: string) => void;
}

const SearchableTeamDropdown: React.FC<SearchableTeamDropdownProps> = ({
  label,
  teams,
  selectedTeamId,
  excludeTeamId,
  onChange,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  const selected = teams.find((t) => t.id === selectedTeamId) ?? teams[0];
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return teams
      .filter((t) => t.id !== excludeTeamId)
      .filter((t) =>
        !q
          ? true
          : t.name.toLowerCase().includes(q) ||
            t.code.toLowerCase().includes(q) ||
            t.group.toLowerCase().includes(q)
      );
  }, [teams, excludeTeamId, query]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  return (
    <div className="relative" ref={containerRef}>
      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
        {label}
      </div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-300 dark:border-white/15 hover:border-blue-500 dark:hover:border-sky-400/50 text-left text-xs text-slate-900 dark:text-white cursor-pointer transition-colors"
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <NationalFlag code={selected.code} name={selected.name} shape="diamond" size="xs" />
          <span className="font-semibold truncate">{selected.name}</span>
          <span className="font-mono text-[10px] text-blue-700 dark:text-sky-300 shrink-0 font-semibold">
            {selected.group}
          </span>
        </span>
        <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
          Elo {selected.eloRating}
        </span>
      </button>

      {open && (
        <div className="absolute left-0 right-0 mt-1.5 rounded-xl bg-white dark:bg-[#080f24] border border-slate-200 dark:border-sky-400/35 shadow-2xl z-30 p-2 space-y-1.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter 54 UEFA nations..."
              autoFocus
              className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#111b3b] border border-slate-200 dark:border-white/12 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-500 dark:focus:border-sky-400"
            />
          </div>
          <div className="max-h-52 overflow-y-auto space-y-0.5">
            {filtered.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  onChange(t.id);
                  setOpen(false);
                  setQuery('');
                }}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left text-xs cursor-pointer transition-colors ${
                  t.id === selectedTeamId
                    ? 'bg-blue-50 dark:bg-sky-500/20 text-blue-900 dark:text-white font-semibold'
                    : 'text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <NationalFlag code={t.code} shape="diamond" size="xs" />
                  <span className="truncate">{t.name}</span>
                </span>
                <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400 shrink-0">
                  {t.group} · #{t.fifaRank}
                </span>
              </button>
            ))}
            {filtered.length === 0 && (
              <div className="py-4 text-center text-[11px] text-slate-500 dark:text-slate-400">
                No associations matched &ldquo;{query}&rdquo;.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

function computeDeterministicLifetimeH2H(teamA: NationalTeam, teamB: NationalTeam, cycleFixtures: FixtureMatch[]) {
  const curated = INTERNATIONAL_RIVALRIES.find(
    (r) =>
      (r.teamAId === teamA.id && r.teamBId === teamB.id) ||
      (r.teamAId === teamB.id && r.teamBId === teamA.id)
  );

  // Pairwise fixtures in the active 2026-27 cycle
  const cycleMeetings = cycleFixtures.filter(
    (fx) =>
      (fx.homeTeamId === teamA.id && fx.awayTeamId === teamB.id) ||
      (fx.homeTeamId === teamB.id && fx.awayTeamId === teamA.id)
  );

  let cycleAWins = 0;
  let cycleDraws = 0;
  let cycleBWins = 0;
  let cycleAGoals = 0;
  let cycleBGoals = 0;

  for (const fx of cycleMeetings) {
    if (fx.status !== 'finished' || fx.homeScore === null || fx.awayScore === null) continue;
    const aIsHome = fx.homeTeamId === teamA.id;
    const aGoals = aIsHome ? fx.homeScore : fx.awayScore;
    const bGoals = aIsHome ? fx.awayScore : fx.homeScore;
    cycleAGoals += aGoals;
    cycleBGoals += bGoals;
    if (aGoals > bGoals) cycleAWins += 1;
    else if (aGoals === bGoals) cycleDraws += 1;
    else cycleBWins += 1;
  }

  if (curated) {
    const aligned = curated.teamAId === teamA.id;
    const baseAWins = aligned ? curated.teamAWins : curated.teamBWins;
    const baseBWins = aligned ? curated.teamBWins : curated.teamAWins;
    const baseDraws = curated.draws;
    const totalMeetings = baseAWins + baseDraws + baseBWins + cycleAWins + cycleDraws + cycleBWins;
    const aGoalsEst = Math.round(baseAWins * 2.1 + baseDraws * 1.0 + baseBWins * 0.6) + cycleAGoals;
    const bGoalsEst = Math.round(baseBWins * 2.1 + baseDraws * 1.0 + baseAWins * 0.6) + cycleBGoals;

    return {
      isCuratedRivalry: true,
      rivalryTitle: curated.title,
      rivalryTier: curated.tier,
      summary: curated.summary,
      lastMeetingLabel: curated.lastMeeting,
      totalMeetings,
      teamAWins: baseAWins + cycleAWins,
      draws: baseDraws + cycleDraws,
      teamBWins: baseBWins + cycleBWins,
      teamAGoals: aGoalsEst,
      teamBGoals: bGoalsEst,
      unlMeetings: curated.unlMeetings + cycleMeetings.length,
      cycleMeetings,
    };
  }

  // Deterministic historical H2H baseline derived from association Elo + tier proximity
  const key = [teamA.id, teamB.id].sort().join('-');
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 37 + key.charCodeAt(i)) % 9973;
  }
  const sameTier = teamA.league === teamB.league;
  const baseMatches = (sameTier ? 12 : 6) + (hash % 14);
  const probs = computeMatchProbabilities(teamA, teamB, true);

  const histAWins = Math.max(0, Math.round((baseMatches * probs.homeWinPct) / 100));
  const histDraws = Math.max(1, Math.round((baseMatches * probs.drawPct) / 100));
  const histBWins = Math.max(0, baseMatches - histAWins - histDraws);

  const histAGoals = Math.round(histAWins * 2.0 + histDraws * 0.95 + histBWins * 0.55);
  const histBGoals = Math.round(histBWins * 2.0 + histDraws * 0.95 + histAWins * 0.55);

  return {
    isCuratedRivalry: false,
    rivalryTitle: `${teamA.name} vs ${teamB.name} International Series`,
    rivalryTier: sameTier ? 'League Tier Clash' : 'Cross-League Matchup',
    summary: `Projected historical UEFA series baseline adjusted with 2026–27 Nations League fixture outcomes.`,
    lastMeetingLabel:
      cycleMeetings.find((m) => m.status === 'finished')
        ? `${teamA.code}–${teamB.code} UNL 2026–27`
        : 'Historical UEFA Qualification / Friendly Ledger',
    totalMeetings: histAWins + histDraws + histBWins + cycleAWins + cycleDraws + cycleBWins,
    teamAWins: histAWins + cycleAWins,
    draws: histDraws + cycleDraws,
    teamBWins: histBWins + cycleBWins,
    teamAGoals: histAGoals + cycleAGoals,
    teamBGoals: histBGoals + cycleBGoals,
    unlMeetings: cycleMeetings.length + (sameTier ? 2 : 0),
    cycleMeetings,
  };
}

export const HeadToHeadComparison: React.FC<HeadToHeadComparisonProps> = ({
  teams,
  fixtures = [],
  initialTeamAId = 'esp',
  initialTeamBId = 'fra',
  onSelectNation,
}) => {
  const [teamAId, setTeamAId] = useState(initialTeamAId);
  const [teamBId, setTeamBId] = useState(
    initialTeamBId !== initialTeamAId ? initialTeamBId : 'por'
  );

  useEffect(() => {
    if (initialTeamAId && initialTeamAId !== teamAId && initialTeamAId !== teamBId) {
      setTeamAId(initialTeamAId);
    }
  }, [initialTeamAId]);

  const teamA = teams.find((t) => t.id === teamAId) ?? teams[0];
  const teamB = teams.find((t) => t.id === teamBId && t.id !== teamA.id) ?? teams[1];

  const colorsA = getNationalTeamColors(teamA.id);
  const colorsB = getNationalTeamColors(teamB.id);
  const primaryA = colorsA.primary;
  const primaryB = colorsB.primary;
  const strokeA = primaryA.toUpperCase() === '#FFFFFF' ? '#64748B' : colorsA.secondary;
  const strokeB = primaryB.toUpperCase() === '#FFFFFF' ? '#64748B' : colorsB.secondary;
  const textOnPrimaryA = getAccessibleTextOn(primaryA);
  const textOnPrimaryB = getAccessibleTextOn(primaryB);

  // D3 mirror chart fills use team-specific primary colours (with stroke for light/dark contrast)
  const colorA = primaryA;
  const colorB = primaryB;

  const h2h = useMemo(
    () => computeDeterministicLifetimeH2H(teamA, teamB, fixtures),
    [teamA, teamB, fixtures]
  );

  const wdlChartData = useMemo(() => {
    const total = Math.max(1, h2h.totalMeetings);
    return [
      {
        key: 'wins-a',
        label: `${teamA.code} Wins`,
        sublabel: `${teamA.name} Victories`,
        count: h2h.teamAWins,
        pct: Math.round((h2h.teamAWins / total) * 100),
        fill: primaryA,
        stroke: strokeA,
        teamCode: teamA.code,
      },
      {
        key: 'draws',
        label: 'Draws',
        sublabel: `Shared Points (${teamA.code} vs ${teamB.code})`,
        count: h2h.draws,
        pct: Math.round((h2h.draws / total) * 100),
        fill: '#64748B',
        stroke: '#94A3B8',
        teamCode: undefined,
      },
      {
        key: 'wins-b',
        label: `${teamA.code} Losses`,
        sublabel: `${teamB.name} Victories`,
        count: h2h.teamBWins,
        pct: Math.round((h2h.teamBWins / total) * 100),
        fill: primaryB,
        stroke: strokeB,
        teamCode: teamB.code,
      },
    ];
  }, [h2h, teamA, teamB, primaryA, primaryB, strokeA, strokeB]);

  const nextMatchProbs = useMemo(
    () => computeMatchProbabilities(teamA, teamB, false),
    [teamA, teamB]
  );

  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const width = 540;
    const height = 225;
    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();

    const rows = [
      {
        label: 'Meetings Won',
        aVal: h2h.teamAWins,
        bVal: h2h.teamBWins,
        midNote: `${h2h.draws} Draws`,
      },
      {
        label: 'Total Goals',
        aVal: h2h.teamAGoals,
        bVal: h2h.teamBGoals,
        midNote: `GD ${h2h.teamAGoals - h2h.teamBGoals >= 0 ? '+' : ''}${h2h.teamAGoals - h2h.teamBGoals}`,
      },
      {
        label: 'Win Probability %',
        aVal: nextMatchProbs.homeWinPct,
        bVal: nextMatchProbs.awayWinPct,
        midNote: `${nextMatchProbs.drawPct}% Draw`,
      },
      {
        label: 'Attack Index',
        aVal: teamA.tactical.attack,
        bVal: teamB.tactical.attack,
        midNote: `Δ ${teamA.tactical.attack - teamB.tactical.attack >= 0 ? '+' : ''}${teamA.tactical.attack - teamB.tactical.attack}`,
      },
      {
        label: 'Defense Index',
        aVal: teamA.tactical.defense,
        bVal: teamB.tactical.defense,
        midNote: `Δ ${teamA.tactical.defense - teamB.tactical.defense >= 0 ? '+' : ''}${teamA.tactical.defense - teamB.tactical.defense}`,
      },
    ];

    const center = width / 2;
    const maxBarWidth = 148;
    const rowHeight = 38;
    const topOffset = 22;

    // Subtle D3 grid lines
    const gridG = svg.append('g').attr('opacity', 0.45);
    [-1, -0.5, 0, 0.5, 1].forEach((step) => {
      gridG
        .append('line')
        .attr('x1', center + step * maxBarWidth)
        .attr('x2', center + step * maxBarWidth)
        .attr('y1', 10)
        .attr('y2', height - 10)
        .attr('stroke', 'var(--unl-svg-grid)')
        .attr('stroke-dasharray', step === 0 ? 'none' : '3 3');
    });

    const rowG = svg
      .selectAll('g.h2h-row')
      .data(rows)
      .enter()
      .append('g')
      .attr('class', 'h2h-row')
      .attr('transform', (_d, i) => `translate(0, ${topOffset + i * rowHeight})`);

    // Label top-center
    rowG
      .append('text')
      .attr('x', center)
      .attr('y', 10)
      .attr('text-anchor', 'middle')
      .attr('fill', 'var(--unl-svg-muted)')
      .attr('font-size', 10.5)
      .attr('font-weight', 600)
      .text((d) => `${d.label} · ${d.midNote}`);

    // Track background
    rowG
      .append('rect')
      .attr('x', center - maxBarWidth)
      .attr('y', 16)
      .attr('width', maxBarWidth * 2)
      .attr('height', 12)
      .attr('rx', 6)
      .attr('fill', 'var(--unl-svg-track)')
      .attr('stroke', 'var(--unl-svg-stroke)');

    // Left bar (Team A) animated smoothly in Team A's primary colour
    const leftBars = rowG
      .append('rect')
      .attr('x', center)
      .attr('y', 17)
      .attr('height', 10)
      .attr('rx', 4)
      .attr('fill', colorA)
      .attr('stroke', strokeA)
      .attr('stroke-width', 1)
      .attr('width', 0)
      .style('transition', 'x 480ms cubic-bezier(0.16, 1, 0.3, 1), width 480ms cubic-bezier(0.16, 1, 0.3, 1)');

    // Right bar (Team B) animated smoothly in Team B's primary colour
    const rightBars = rowG
      .append('rect')
      .attr('x', center)
      .attr('y', 17)
      .attr('height', 10)
      .attr('rx', 4)
      .attr('fill', colorB)
      .attr('stroke', strokeB)
      .attr('stroke-width', 1)
      .attr('width', 0)
      .style('transition', 'width 480ms cubic-bezier(0.16, 1, 0.3, 1)');

    const rafId = window.requestAnimationFrame(() => {
      leftBars
        .attr('x', (d) => {
          const denom = Math.max(1, d.aVal + d.bVal);
          const w = (d.aVal / denom) * maxBarWidth;
          return center - w;
        })
        .attr('width', (d) => {
          const denom = Math.max(1, d.aVal + d.bVal);
          return (d.aVal / denom) * maxBarWidth;
        });

      rightBars.attr('width', (d) => {
        const denom = Math.max(1, d.aVal + d.bVal);
        return (d.bVal / denom) * maxBarWidth;
      });
    });

    // Left numerical value
    rowG
      .append('text')
      .attr('x', center - maxBarWidth - 10)
      .attr('y', 26)
      .attr('text-anchor', 'end')
      .attr('fill', 'var(--unl-svg-text)')
      .attr('font-size', 11.5)
      .attr('font-family', 'JetBrains Mono, monospace')
      .attr('font-weight', 700)
      .text((d) => String(d.aVal));

    // Right numerical value
    rowG
      .append('text')
      .attr('x', center + maxBarWidth + 10)
      .attr('y', 26)
      .attr('text-anchor', 'start')
      .attr('fill', 'var(--unl-svg-text)')
      .attr('font-size', 11.5)
      .attr('font-family', 'JetBrains Mono, monospace')
      .attr('font-weight', 700)
      .text((d) => String(d.bVal));

    return () => window.cancelAnimationFrame(rafId);
  }, [h2h, nextMatchProbs, teamA, teamB, colorA, colorB, strokeA, strokeB]);

  const goalDiff = h2h.teamAGoals - h2h.teamBGoals;

  return (
    <section className="unl-glass rounded-2xl border border-slate-200 dark:border-sky-400/25 p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-blue-700 dark:text-sky-300">
            <Swords className="w-3.5 h-3.5 text-amber-500 dark:text-[#F5B800]" />
            <span>D3 Head-to-Head Ledger</span>
          </div>
          <h3 className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
            Head-to-Head Comparison (All 54 Associations)
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Compare lifetime series metrics, goal difference, recent Nations League form, and historical milestones.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-white/8 border border-slate-200 dark:border-white/15 text-[10px] font-mono text-slate-700 dark:text-slate-300 self-start">
          <Sparkles className="w-3 h-3 text-blue-600 dark:text-sky-300" />
          <span>{h2h.isCuratedRivalry ? 'VERIFIED + CYCLE' : 'BASELINE MODEL + CYCLE'}</span>
        </span>
      </div>

      {/* Team Selectors + Swap */}
      <div className="grid grid-cols-1 md:grid-cols-11 gap-3 items-end">
        <div className="md:col-span-5">
          <SearchableTeamDropdown
            label="Nation A"
            teams={teams}
            selectedTeamId={teamA.id}
            excludeTeamId={teamB.id}
            onChange={setTeamAId}
          />
        </div>

        <div className="md:col-span-1 flex justify-center pb-0.5">
          <button
            type="button"
            onClick={() => {
              const prevA = teamA.id;
              setTeamAId(teamB.id);
              setTeamBId(prevA);
            }}
            aria-label="Swap comparison nations"
            className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-300 dark:border-white/15 hover:border-blue-500 dark:hover:border-sky-400/50 text-blue-700 dark:text-sky-300 hover:text-blue-900 dark:hover:text-white cursor-pointer transition-colors"
          >
            <ArrowLeftRight className="w-4 h-4" />
          </button>
        </div>

        <div className="md:col-span-5">
          <SearchableTeamDropdown
            label="Nation B"
            teams={teams}
            selectedTeamId={teamB.id}
            excludeTeamId={teamA.id}
            onChange={setTeamBId}
          />
        </div>
      </div>

      {/* Summary Hero Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
        <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">Total Meetings</div>
          <div className="font-mono text-xl font-bold text-slate-900 dark:text-white mt-0.5 tabular-nums">
            {h2h.totalMeetings}
          </div>
          <div className="text-[10px] font-mono text-blue-700 dark:text-sky-300 font-semibold">
            {h2h.unlMeetings} in UNL
          </div>
        </div>
        <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">{teamA.code} Wins</div>
          <div className="mt-1 flex items-center justify-center">
            <span
              className="inline-flex items-center px-2.5 py-0.5 rounded-lg font-mono text-lg font-bold tabular-nums border"
              style={{
                backgroundColor: primaryA,
                color: textOnPrimaryA,
                borderColor: strokeA,
              }}
            >
              {h2h.teamAWins}
            </span>
          </div>
          <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 mt-1">
            {Math.round((h2h.teamAWins / Math.max(1, h2h.totalMeetings)) * 100)}% win share
          </div>
        </div>
        <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">Draws / GD</div>
          <div className="font-mono text-xl font-bold text-slate-800 dark:text-slate-200 mt-0.5 tabular-nums">
            {h2h.draws}D
          </div>
          <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
            Net {goalDiff >= 0 ? `+${goalDiff}` : goalDiff} ({teamA.code})
          </div>
        </div>
        <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">{teamB.code} Wins</div>
          <div className="mt-1 flex items-center justify-center">
            <span
              className="inline-flex items-center px-2.5 py-0.5 rounded-lg font-mono text-lg font-bold tabular-nums border"
              style={{
                backgroundColor: primaryB,
                color: textOnPrimaryB,
                borderColor: strokeB,
              }}
            >
              {h2h.teamBWins}
            </span>
          </div>
          <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 mt-1">
            {Math.round((h2h.teamBWins / Math.max(1, h2h.totalMeetings)) * 100)}% win share
          </div>
        </div>
      </div>

      {/* Historical Win / Draw / Loss Record Chart (Team-Specific Primary Colours) */}
      <div
        data-testid="h2h-win-draw-loss-chart"
        className="rounded-xl bg-slate-50 dark:bg-[#091024] border border-slate-200 dark:border-white/12 p-4 sm:p-5 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-blue-700 dark:text-sky-300">
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Historical Win / Draw / Loss Record</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              {teamA.name} vs {teamB.name} across {h2h.totalMeetings} recorded meetings rendered in team primary colours
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono">
            <span className="inline-flex items-center gap-1.5 text-slate-800 dark:text-slate-200">
              <span
                className="w-3 h-3 rounded-sm border"
                style={{ backgroundColor: primaryA, borderColor: strokeA }}
              />
              <span>{teamA.code} Primary ({primaryA})</span>
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <span className="w-3 h-3 rounded-sm bg-slate-500 border border-slate-400" />
              <span>Draws</span>
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-800 dark:text-slate-200">
              <span
                className="w-3 h-3 rounded-sm border"
                style={{ backgroundColor: primaryB, borderColor: strokeB }}
              />
              <span>{teamB.code} Primary ({primaryB})</span>
            </span>
          </div>
        </div>

        {/* Segmented Proportional Win-Draw-Loss Distribution Bar */}
        <div className="space-y-1.5">
          <div className="h-5 rounded-full overflow-hidden flex border border-slate-300 dark:border-white/15 bg-slate-200 dark:bg-[#0e1738]">
            {wdlChartData.map((seg) => (
              <motion.div
                key={`seg-${seg.key}-${teamA.id}-${teamB.id}`}
                initial={{ width: 0 }}
                animate={{
                  width: `${(seg.count / Math.max(1, h2h.totalMeetings)) * 100}%`,
                }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
                title={`${seg.sublabel}: ${seg.count} (${seg.pct}%)`}
                className="h-full flex items-center justify-center text-[10px] font-mono font-bold overflow-hidden"
                style={{
                  backgroundColor: seg.fill,
                  color: getAccessibleTextOn(seg.fill),
                  borderRight: '1px solid rgba(255,255,255,0.22)',
                }}
              >
                {seg.pct >= 10 ? `${seg.count} (${seg.pct}%)` : ''}
              </motion.div>
            ))}
          </div>
        </div>

        {/* Recharts BarChart of Wins / Draws / Losses */}
        <div className="h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={wdlChartData}
              margin={{ top: 10, right: 16, left: -12, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: '#94A3B8', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
                axisLine={{ stroke: 'rgba(148,163,184,0.28)' }}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: '#94A3B8', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
                axisLine={false}
                tickLine={false}
              />
              <RechartsTooltip
                cursor={{ fill: 'rgba(148,163,184,0.1)' }}
                content={({ active, payload }) => {
                  if (!active || !payload || !payload[0]?.payload) return null;
                  const item = payload[0].payload as (typeof wdlChartData)[number];
                  return (
                    <div className="rounded-xl border border-slate-200 dark:border-sky-400/30 bg-white/95 dark:bg-[#080f24]/95 backdrop-blur-xl px-3 py-2 shadow-xl text-xs space-y-1">
                      <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
                        {item.teamCode ? (
                          <NationalFlag code={item.teamCode} shape="diamond" size="xs" />
                        ) : null}
                        <span>{item.sublabel}</span>
                      </div>
                      <div className="font-mono text-slate-700 dark:text-slate-200">
                        Matches: <strong>{item.count}</strong> ({item.pct}% of {h2h.totalMeetings})
                      </div>
                    </div>
                  );
                }}
              />
              <Bar dataKey="count" radius={[8, 8, 0, 0]} maxBarSize={76}>
                {wdlChartData.map((entry) => (
                  <Cell
                    key={`wdl-bar-${entry.key}`}
                    fill={entry.fill}
                    stroke={entry.stroke}
                    strokeWidth={2}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* D3 Comparative Mirror Grid + Form & Cycle Meetings */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <div className="lg:col-span-7 rounded-xl bg-slate-50 dark:bg-[#091024] border border-slate-200 dark:border-white/10 p-4">
          <div className="flex items-center justify-between text-xs font-semibold mb-2 px-1">
            <button
              type="button"
              onClick={() => onSelectNation?.(teamA.id)}
              className="inline-flex items-center gap-2 text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-sky-300 cursor-pointer"
            >
              <NationalFlag code={teamA.code} shape="diamond" size="xs" />
              <span>{teamA.name}</span>
            </button>
            <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
              D3 MIRROR ANALYTICS
            </span>
            <button
              type="button"
              onClick={() => onSelectNation?.(teamB.id)}
              className="inline-flex items-center gap-2 text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-sky-300 cursor-pointer"
            >
              <span>{teamB.name}</span>
              <NationalFlag code={teamB.code} shape="diamond" size="xs" />
            </button>
          </div>
          <svg
            ref={svgRef}
            viewBox="0 0 540 225"
            className="w-full h-auto"
            role="img"
            aria-label={`D3 Head to Head comparison chart for ${teamA.name} vs ${teamB.name}`}
          />
        </div>

        <div className="lg:col-span-5 space-y-3">
          <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-4 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 text-amber-500 dark:text-[#F5B800]" />
                <span>{h2h.rivalryTitle}</span>
              </span>
              <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-blue-500/12 dark:bg-white/10 text-blue-700 dark:text-sky-300 font-semibold">
                {h2h.rivalryTier}
              </span>
            </div>
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{h2h.summary}</p>
            <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 pt-1">
              Last recorded: <span className="text-slate-800 dark:text-slate-200">{h2h.lastMeetingLabel}</span>
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-4 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
              <Calendar className="w-3.5 h-3.5 text-blue-600 dark:text-sky-300" />
              <span>2026–27 Nations League Fixtures</span>
            </div>
            {h2h.cycleMeetings.length === 0 ? (
              <div className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-2 py-1">
                <Shield className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                <span>
                  Different League/Group ({teamA.group} vs {teamB.group}) — could meet in March 2027 Knockouts or Play-offs.
                </span>
              </div>
            ) : (
              <div className="space-y-1.5">
                {h2h.cycleMeetings.map((fx) => (
                  <div
                    key={fx.id}
                    className="flex items-center justify-between text-xs px-2.5 py-2 rounded-lg bg-white dark:bg-[#111b3b]/80 border border-slate-200 dark:border-white/8"
                  >
                    <span className="text-slate-500 dark:text-slate-400 font-mono">
                      MD{fx.matchday} · {fx.date}
                    </span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                      {fx.homeTeamId.toUpperCase()}{' '}
                      {fx.status === 'finished' ? `${fx.homeScore}–${fx.awayScore}` : 'vs'}{' '}
                      {fx.awayTeamId.toUpperCase()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
