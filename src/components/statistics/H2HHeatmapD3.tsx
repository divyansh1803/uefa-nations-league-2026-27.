import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { motion } from 'motion/react';
import { Grid3X3, Plus, RotateCcw, Swords, X } from 'lucide-react';
import { FixtureMatch, NationalTeam } from '../../types/competition';
import {
  H2HLast10Summary,
  H2HMatchupRecord,
  buildH2HLast10Summary,
  getDefaultOpponentIds,
} from '../../data/h2hHistoryEngine';
import { NationalFlag } from '../shared/NationalFlag';

interface H2HHeatmapD3Props {
  teams: NationalTeam[];
  fixtures: FixtureMatch[];
  selectedNationId: string;
  showLogos: boolean;
  onSelectNation: (teamId: string) => void;
}

type H2HMetricColumn = 'wins' | 'draws' | 'losses';

const METRIC_COLUMNS: Array<{
  key: H2HMetricColumn;
  label: string;
  shortLabel: string;
  subLabel: string;
}> = [
  { key: 'wins', label: 'Wins (W)', shortLabel: 'WINS', subLabel: 'Last 10' },
  { key: 'draws', label: 'Draws (D)', shortLabel: 'DRAWS', subLabel: 'Last 10' },
  { key: 'losses', label: 'Losses (L)', shortLabel: 'LOSSES', subLabel: 'Last 10' },
];

export const H2HHeatmapD3: React.FC<H2HHeatmapD3Props> = ({
  teams,
  fixtures,
  selectedNationId,
  showLogos,
  onSelectNation,
}) => {
  const uid = useId().replace(/:/g, '');
  const heatmapSvgRef = useRef<SVGSVGElement | null>(null);
  const stripSvgRef = useRef<SVGSVGElement | null>(null);
  const [isD3Ready, setIsD3Ready] = useState(false);

  const sortedTeams = useMemo(
    () => [...teams].sort((a, b) => a.name.localeCompare(b.name)),
    [teams]
  );

  const [manualFocusId, setManualFocusId] = useState<string>('esp');
  const focusTeamId = selectedNationId !== 'ALL' ? selectedNationId : manualFocusId;

  const focusTeam = useMemo(
    () => teams.find((t) => t.id === focusTeamId) ?? teams[0],
    [teams, focusTeamId]
  );

  const [opponentIds, setOpponentIds] = useState<string[]>(() =>
    getDefaultOpponentIds(
      teams.find((t) => t.id === focusTeamId) ?? teams[0],
      teams,
      8
    )
  );
  const [addOpponentId, setAddOpponentId] = useState<string>('');
  const [activeOpponentId, setActiveOpponentId] = useState<string>('');
  const [hoveredCell, setHoveredCell] = useState<{
    opponentId: string;
    opponentName: string;
    opponentCode: string;
    column: H2HMetricColumn;
    count: number;
    wins: number;
    draws: number;
    losses: number;
    goalDiff: number;
  } | null>(null);
  const [hoveredMatch, setHoveredMatch] = useState<H2HMatchupRecord | null>(null);

  // Loading guard ensuring SVG containers exist and are mounted before D3 lifecycle runs
  useEffect(() => {
    let rafId = 0;
    let cancelled = false;
    const verifyContainerMounted = () => {
      if (cancelled) return;
      if (heatmapSvgRef.current) {
        setIsD3Ready(true);
      } else {
        rafId = window.requestAnimationFrame(verifyContainerMounted);
      }
    };
    rafId = window.requestAnimationFrame(verifyContainerMounted);
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  // Sync default opponents when focus team changes
  useEffect(() => {
    if (!focusTeam) return;
    const defaults = getDefaultOpponentIds(focusTeam, teams, 8);
    setOpponentIds(defaults);
    setActiveOpponentId(defaults[0] ?? '');
    setHoveredCell(null);
    setHoveredMatch(null);
  }, [focusTeam?.id, teams]);

  const selectedOpponents = useMemo(
    () =>
      opponentIds
        .map((id) => teams.find((t) => t.id === id))
        .filter((t): t is NationalTeam => Boolean(t && t.id !== focusTeam?.id)),
    [opponentIds, teams, focusTeam?.id]
  );

  const h2hRows: H2HLast10Summary[] = useMemo(() => {
    if (!focusTeam) return [];
    return selectedOpponents.map((opp) =>
      buildH2HLast10Summary(focusTeam, opp, fixtures)
    );
  }, [focusTeam, selectedOpponents, fixtures]);

  const activePairSummary = useMemo(() => {
    if (h2hRows.length === 0) return null;
    return (
      h2hRows.find((r) => r.opponentTeam.id === activeOpponentId) ?? h2hRows[0]
    );
  }, [h2hRows, activeOpponentId]);

  const availableToAdd = useMemo(
    () =>
      sortedTeams.filter(
        (t) => t.id !== focusTeam?.id && !opponentIds.includes(t.id)
      ),
    [sortedTeams, focusTeam?.id, opponentIds]
  );

  // D3.js Main W/D/L Frequency Heatmap Matrix (join pattern + CSS transitions)
  useEffect(() => {
    const svgEl = heatmapSvgRef.current;
    if (!isD3Ready || !svgEl || !focusTeam || h2hRows.length === 0) return;

    const rowHeight = 38;
    const margin = { top: 44, right: 118, bottom: 20, left: 170 };
    const colWidth = 136;
    const innerW = METRIC_COLUMNS.length * colWidth;
    const innerH = h2hRows.length * rowHeight;
    const width = margin.left + innerW + margin.right;
    const height = margin.top + innerH + margin.bottom;

    const svg = d3.select(svgEl);
    svg.attr('viewBox', `0 0 ${width} ${height}`);

    const g = svg
      .selectAll<SVGGElement, number>('g.h2h-matrix-root')
      .data([1])
      .join('g')
      .attr('class', 'h2h-matrix-root')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    const xScale = d3
      .scaleBand<H2HMetricColumn>()
      .domain(METRIC_COLUMNS.map((c) => c.key))
      .range([0, innerW])
      .padding(0.1);

    const yScale = d3
      .scaleBand<string>()
      .domain(h2hRows.map((r) => r.opponentTeam.id))
      .range([0, innerH])
      .padding(0.14);

    // D3 sequential color scales per outcome over 0..10 frequency
    const winScale = d3
      .scaleSequential(d3.interpolateRgb('#10261c', '#16a34a'))
      .domain([0, 10]);
    const drawScale = d3
      .scaleSequential(d3.interpolateRgb('#241d0c', '#eab308'))
      .domain([0, 10]);
    const lossScale = d3
      .scaleSequential(d3.interpolateRgb('#291118', '#ef4444'))
      .domain([0, 10]);

    const colorFor = (col: H2HMetricColumn, val: number) =>
      col === 'wins' ? winScale(val) : col === 'draws' ? drawScale(val) : lossScale(val);

    // Column Headers via D3 .join()
    g.selectAll<SVGGElement, (typeof METRIC_COLUMNS)[number]>('g.col-header')
      .data(METRIC_COLUMNS, (d) => d.key)
      .join((enter) => {
        const grp = enter.append('g').attr('class', 'col-header');
        grp
          .append('text')
          .attr('class', 'col-title')
          .attr('text-anchor', 'middle')
          .attr('fill', 'var(--unl-svg-text)')
          .attr('font-size', 11)
          .attr('font-weight', 700)
          .attr('font-family', 'JetBrains Mono, monospace');
        grp
          .append('text')
          .attr('class', 'col-sub')
          .attr('y', 11)
          .attr('text-anchor', 'middle')
          .attr('fill', 'var(--unl-svg-muted)')
          .attr('font-size', 8.5)
          .attr('font-family', 'JetBrains Mono, monospace');
        return grp;
      })
      .attr(
        'transform',
        (d) => `translate(${(xScale(d.key) ?? 0) + xScale.bandwidth() / 2}, -14)`
      )
      .each(function (d) {
        const grp = d3.select(this);
        grp.select('text.col-title').text(d.label);
        grp.select('text.col-sub').text(d.subLabel);
      });

    // Summary header on right
    g.selectAll<SVGTextElement, number>('text.summary-col-header')
      .data([1])
      .join('text')
      .attr('class', 'summary-col-header')
      .attr('x', innerW + 58)
      .attr('y', -14)
      .attr('text-anchor', 'middle')
      .attr('fill', 'var(--unl-svg-muted)')
      .attr('font-size', 10)
      .attr('font-weight', 700)
      .attr('font-family', 'JetBrains Mono, monospace')
      .text('GD / UNBEATEN');

    // Row labels (Opponent national teams) via .join()
    g.selectAll<SVGGElement, H2HLast10Summary>('g.row-label')
      .data(h2hRows, (d) => d.opponentTeam.id)
      .join((enter) => {
        const grp = enter.append('g').attr('class', 'row-label').style('cursor', 'pointer');
        grp
          .append('text')
          .attr('text-anchor', 'end')
          .attr('dominant-baseline', 'middle')
          .attr('font-size', 11.5);
        return grp;
      })
      .attr(
        'transform',
        (d) => `translate(-12, ${(yScale(d.opponentTeam.id) ?? 0) + yScale.bandwidth() / 2})`
      )
      .on('click', (_, d) => {
        setActiveOpponentId(d.opponentTeam.id);
      })
      .select('text')
      .attr('fill', (d) =>
        d.opponentTeam.id === activePairSummary?.opponentTeam.id
          ? '#38BDF8'
          : 'var(--unl-svg-text)'
      )
      .attr('font-weight', (d) =>
        d.opponentTeam.id === activePairSummary?.opponentTeam.id ? 800 : 600
      )
      .text((d) => `${d.opponentTeam.code} · ${d.opponentTeam.name.slice(0, 14)}`);

    // Flatten cell items (Opponent × [wins, draws, losses])
    interface CellItem {
      summary: H2HLast10Summary;
      col: H2HMetricColumn;
      count: number;
    }

    const cells: CellItem[] = [];
    for (const row of h2hRows) {
      for (const c of METRIC_COLUMNS) {
        cells.push({
          summary: row,
          col: c.key,
          count: row[c.key],
        });
      }
    }

    const cellW = xScale.bandwidth();
    const cellH = yScale.bandwidth();

    const cellGroups = g
      .selectAll<SVGGElement, CellItem>('g.h2h-cell')
      .data(cells, (d) => `${d.summary.opponentTeam.id}-${d.col}`)
      .join((enter) => {
        const grp = enter.append('g').attr('class', 'h2h-cell').style('cursor', 'pointer');
        grp
          .append('rect')
          .attr('rx', 7)
          .attr('fill', (d) => colorFor(d.col, 0))
          .style(
            'transition',
            'fill 360ms cubic-bezier(0.16, 1, 0.3, 1), stroke 200ms ease'
          );
        grp
          .append('text')
          .attr('text-anchor', 'middle')
          .attr('font-family', 'JetBrains Mono, monospace')
          .attr('font-size', 11.5)
          .attr('font-weight', 700);
        return grp;
      })
      .attr(
        'transform',
        (d) =>
          `translate(${xScale(d.col) ?? 0}, ${yScale(d.summary.opponentTeam.id) ?? 0})`
      )
      .on('mouseenter', (_, d) => {
        setHoveredCell({
          opponentId: d.summary.opponentTeam.id,
          opponentName: d.summary.opponentTeam.name,
          opponentCode: d.summary.opponentTeam.code,
          column: d.col,
          count: d.count,
          wins: d.summary.wins,
          draws: d.summary.draws,
          losses: d.summary.losses,
          goalDiff: d.summary.goalDiff,
        });
      })
      .on('mouseleave', () => setHoveredCell(null))
      .on('click', (_, d) => {
        setActiveOpponentId(d.summary.opponentTeam.id);
      });

    const cellRects = cellGroups
      .select<SVGRectElement>('rect')
      .attr('width', cellW)
      .attr('height', cellH)
      .attr('stroke', (d) =>
        d.summary.opponentTeam.id === activePairSummary?.opponentTeam.id
          ? 'rgba(56, 189, 248, 0.75)'
          : 'rgba(148, 163, 184, 0.22)'
      )
      .attr('stroke-width', (d) =>
        d.summary.opponentTeam.id === activePairSummary?.opponentTeam.id ? 1.5 : 1
      );

    cellGroups
      .select<SVGTextElement>('text')
      .attr('x', cellW / 2)
      .attr('y', cellH / 2 + 4)
      .attr('fill', (d) => {
        const bg = colorFor(d.col, d.count);
        const lum = d3.lab(bg).l;
        return lum > 62 ? '#0f172a' : '#f8fafc';
      })
      .text((d) => `${d.count}/10 (${d.count * 10}%)`);

    // Right-hand GD & Unbeaten % badge column via .join()
    g.selectAll<SVGGElement, H2HLast10Summary>('g.row-summary')
      .data(h2hRows, (d) => d.opponentTeam.id)
      .join((enter) => {
        const grp = enter.append('g').attr('class', 'row-summary').style('cursor', 'pointer');
        grp
          .append('text')
          .attr('x', 44)
          .attr('y', 4)
          .attr('text-anchor', 'middle')
          .attr('font-family', 'JetBrains Mono, monospace')
          .attr('font-size', 10.5)
          .attr('font-weight', 700);
        return grp;
      })
      .attr(
        'transform',
        (d) =>
          `translate(${innerW + 14}, ${(yScale(d.opponentTeam.id) ?? 0) + yScale.bandwidth() / 2})`
      )
      .on('click', (_, d) => setActiveOpponentId(d.opponentTeam.id))
      .select('text')
      .attr('fill', (d) =>
        d.goalDiff > 0 ? '#2FC85D' : d.goalDiff < 0 ? '#F87171' : '#F5B800'
      )
      .text(
        (d) =>
          `${d.goalDiff >= 0 ? `+${d.goalDiff}` : d.goalDiff} GD · ${d.unbeatenPct}%`
      );

    const matrixRafId = window.requestAnimationFrame(() => {
      cellRects.attr('fill', (d) => colorFor(d.col, d.count));
    });

    return () => window.cancelAnimationFrame(matrixRafId);
  }, [isD3Ready, focusTeam, h2hRows, activePairSummary?.opponentTeam.id]);

  // D3.js Last 10 Matchups Chronological Strip (M1 Oldest -> M10 Latest)
  useEffect(() => {
    const svgEl = stripSvgRef.current;
    if (!isD3Ready || !svgEl || !activePairSummary) return;

    const matches = activePairSummary.last10;
    const width = 760;
    const height = 84;
    const margin = { top: 20, right: 12, bottom: 20, left: 12 };
    const innerW = width - margin.left - margin.right;
    const innerH = height - margin.top - margin.bottom;

    const svg = d3.select(svgEl);
    svg.attr('viewBox', `0 0 ${width} ${height}`);

    const g = svg
      .selectAll<SVGGElement, number>('g.m10-strip-root')
      .data([1])
      .join('g')
      .attr('class', 'm10-strip-root')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    const x = d3
      .scaleBand<number>()
      .domain(matches.map((m) => m.matchIndex))
      .range([0, innerW])
      .padding(0.12);

    const fillByOutcome = (res: H2HMatchupRecord['resultForFocus']) =>
      res === 'W' ? '#16a34a' : res === 'D' ? '#d97706' : '#dc2626';

    const nodes = g
      .selectAll<SVGGElement, H2HMatchupRecord>('g.m10-node')
      .data(matches, (d) => `${d.matchIndex}-${d.dateLabel}`)
      .join((enter) => {
        const grp = enter.append('g').attr('class', 'm10-node').style('cursor', 'pointer');
        grp
          .append('rect')
          .attr('rx', 7)
          .attr('fill-opacity', 0)
          .attr('stroke', 'rgba(255,255,255,0.22)')
          .attr('stroke-width', 1)
          .style('transition', 'fill-opacity 280ms ease-out, fill 240ms ease');
        grp
          .append('text')
          .attr('class', 'm10-date')
          .attr('y', -6)
          .attr('text-anchor', 'middle')
          .attr('fill', 'var(--unl-svg-muted)')
          .attr('font-size', 9)
          .attr('font-family', 'JetBrains Mono, monospace');
        grp
          .append('text')
          .attr('class', 'm10-res')
          .attr('y', innerH / 2 - 2)
          .attr('text-anchor', 'middle')
          .attr('fill', '#ffffff')
          .attr('font-size', 11)
          .attr('font-weight', 800)
          .attr('font-family', 'JetBrains Mono, monospace');
        grp
          .append('text')
          .attr('class', 'm10-score')
          .attr('y', innerH / 2 + 12)
          .attr('text-anchor', 'middle')
          .attr('fill', 'rgba(255,255,255,0.92)')
          .attr('font-size', 9.5)
          .attr('font-weight', 600)
          .attr('font-family', 'JetBrains Mono, monospace');
        grp
          .append('text')
          .attr('class', 'm10-idx')
          .attr('y', innerH + 13)
          .attr('text-anchor', 'middle')
          .attr('fill', 'var(--unl-svg-muted)')
          .attr('font-size', 8)
          .attr('font-family', 'JetBrains Mono, monospace');
        return grp;
      })
      .attr('transform', (d) => `translate(${x(d.matchIndex) ?? 0}, 0)`)
      .on('mouseenter', (_, d) => setHoveredMatch(d))
      .on('mouseleave', () => setHoveredMatch(null));

    const bw = x.bandwidth();
    const stripRects = nodes
      .select<SVGRectElement>('rect')
      .attr('width', bw)
      .attr('height', innerH)
      .attr('fill', (d) => fillByOutcome(d.resultForFocus))
      .style('transition-delay', (_, i) => `${i * 25}ms`);

    nodes.select('text.m10-date').attr('x', bw / 2).text((d) => d.dateLabel);
    nodes.select('text.m10-res').attr('x', bw / 2).text((d) => d.resultForFocus);
    nodes.select('text.m10-score').attr('x', bw / 2).text((d) => `${d.homeScore}–${d.awayScore}`);
    nodes.select('text.m10-idx').attr('x', bw / 2).text((d) => `M${d.matchIndex}`);

    const stripRafId = window.requestAnimationFrame(() => {
      stripRects.attr('fill-opacity', 0.9);
    });

    return () => window.cancelAnimationFrame(stripRafId);
  }, [isD3Ready, activePairSummary]);

  if (!focusTeam) return null;

  const applyPreset = (preset: 'defaults' | 'group' | 'leagueA') => {
    if (preset === 'defaults') {
      const next = getDefaultOpponentIds(focusTeam, teams, 8);
      setOpponentIds(next);
      setActiveOpponentId(next[0] ?? '');
      return;
    }
    if (preset === 'group') {
      const groupOpps = teams
        .filter((t) => t.group === focusTeam.group && t.id !== focusTeam.id)
        .map((t) => t.id);
      const padded =
        groupOpps.length >= 6
          ? groupOpps
          : [
              ...groupOpps,
              ...getDefaultOpponentIds(focusTeam, teams, 8).filter(
                (id) => !groupOpps.includes(id)
              ),
            ].slice(0, 6);
      setOpponentIds(padded);
      setActiveOpponentId(padded[0] ?? '');
      return;
    }
    const topA = teams
      .filter((t) => t.league === 'A' && t.id !== focusTeam.id)
      .sort((a, b) => b.eloRating - a.eloRating)
      .slice(0, 8)
      .map((t) => t.id);
    setOpponentIds(topA);
    setActiveOpponentId(topA[0] ?? '');
  };

  const handleAddOpponent = () => {
    if (!addOpponentId || opponentIds.includes(addOpponentId)) return;
    setOpponentIds((prev) => [...prev, addOpponentId].slice(-10));
    setActiveOpponentId(addOpponentId);
    setAddOpponentId('');
  };

  const handleRemoveOpponent = (id: string) => {
    if (opponentIds.length <= 2) return;
    const next = opponentIds.filter((x) => x !== id);
    setOpponentIds(next);
    if (activeOpponentId === id) {
      setActiveOpponentId(next[0] ?? '');
    }
  };

  return (
    <section
      data-testid="h2h-heatmap-d3-section"
      className="unl-glass w-full min-w-0 rounded-2xl border border-slate-200 dark:border-white/12 p-4 sm:p-5 space-y-4 overflow-hidden"
    >
      {/* Header + Focus Team Selector */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-200 dark:border-white/10 pb-4">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-blue-700 dark:text-sky-300">
            <Grid3X3 className="w-4 h-4 shrink-0" />
            <span>D3.js Head-to-Head Outcome Intensity · Last 10 Historical Matchups</span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
            H2H Last-10 Frequency Heatmap (D3)
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            Compare wins, draws, and losses frequency across the last 10 historical meetings between {focusTeam.name} and selected national teams.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
            <Swords className="w-3.5 h-3.5 text-blue-600 dark:text-sky-300" />
            <span className="font-semibold">Focus Team:</span>
            <select
              aria-label="Select focus national team for H2H heatmap"
              data-testid="h2h-heatmap-focus-select"
              value={focusTeam.id}
              disabled={selectedNationId !== 'ALL'}
              onChange={(e) => setManualFocusId(e.target.value)}
              className="rounded-xl bg-slate-100 dark:bg-[#0a1024] border border-slate-300 dark:border-white/15 px-3 py-1.5 text-xs font-semibold text-slate-900 dark:text-white disabled:opacity-70 cursor-pointer"
            >
              {sortedTeams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.code} · Lg {t.league})
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* Presets + Multi-Nation Opponent Selection */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => applyPreset('defaults')}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-blue-400 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Rivals &amp; Group</span>
          </button>
          <button
            type="button"
            onClick={() => applyPreset('group')}
            className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-blue-400 cursor-pointer"
          >
            Group {focusTeam.group}
          </button>
          <button
            type="button"
            onClick={() => applyPreset('leagueA')}
            className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-blue-400 cursor-pointer"
          >
            League A Top 8
          </button>

          <span className="h-4 w-px bg-slate-300 dark:bg-white/15 mx-1 hidden sm:inline-block" />

          {selectedOpponents.map((opp) => {
            const isActive = activePairSummary?.opponentTeam.id === opp.id;
            return (
              <div
                key={opp.id}
                className={`inline-flex items-center gap-1 pl-2 pr-1 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                  isActive
                    ? 'bg-sky-500/15 border-sky-400 text-blue-700 dark:text-sky-200'
                    : 'bg-slate-50 dark:bg-[#0a1024] border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-300'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setActiveOpponentId(opp.id)}
                  className="inline-flex items-center gap-1 cursor-pointer"
                >
                  {showLogos && <NationalFlag code={opp.code} shape="diamond" size="xs" />}
                  <span>{opp.code}</span>
                </button>
                {opponentIds.length > 2 && (
                  <button
                    type="button"
                    aria-label={`Remove ${opp.name} from H2H heatmap`}
                    onClick={() => handleRemoveOpponent(opp.id)}
                    className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-white/10 text-slate-400 hover:text-rose-500 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Add National Team to Heatmap */}
        <div className="flex items-center gap-1.5 shrink-0">
          <select
            aria-label="Add opponent nation to H2H heatmap"
            value={addOpponentId}
            onChange={(e) => setAddOpponentId(e.target.value)}
            className="rounded-lg bg-slate-100 dark:bg-[#0a1024] border border-slate-300 dark:border-white/15 px-2.5 py-1 text-[11px] text-slate-900 dark:text-white cursor-pointer"
          >
            <option value="">+ Add opponent nation...</option>
            {availableToAdd.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.code})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleAddOpponent}
            disabled={!addOpponentId}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#2B8CE5] hover:bg-[#3B9DF5] disabled:opacity-45 text-white text-[11px] font-semibold cursor-pointer"
          >
            <Plus className="w-3 h-3" />
            <span>Add</span>
          </button>
        </div>
      </div>

      {/* Live Hover Banner */}
      <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 px-3.5 py-2 text-xs flex flex-wrap items-center justify-between gap-2">
        {hoveredCell ? (
          <>
            <span className="font-bold text-slate-900 dark:text-white">
              {focusTeam.code} vs {hoveredCell.opponentName} ({hoveredCell.opponentCode}) ·{' '}
              <span className="text-blue-700 dark:text-sky-300 uppercase">
                {hoveredCell.column}
              </span>
            </span>
            <span className="font-mono tabular-nums text-slate-700 dark:text-slate-200 font-semibold">
              {hoveredCell.count} of last 10 ({hoveredCell.count * 10}%) · Split:{' '}
              {hoveredCell.wins}W-{hoveredCell.draws}D-{hoveredCell.losses}L · GD{' '}
              {hoveredCell.goalDiff >= 0 ? `+${hoveredCell.goalDiff}` : hoveredCell.goalDiff}
            </span>
          </>
        ) : (
          <>
            <span className="text-slate-600 dark:text-slate-300">
              Hover any cell to inspect exact W/D/L frequency, or click a row to load its 10-match timeline below.
            </span>
            {/* D3 Color Intensity Scale Legend */}
            <div className="flex items-center gap-3 text-[10px] font-mono text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded bg-[#16a34a]" />W (0–10)
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded bg-[#eab308]" />D (0–10)
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded bg-[#ef4444]" />L (0–10)
              </span>
              <span className="hidden sm:inline-flex items-center gap-1">
                <span>Low</span>
                <svg width="56" height="8" className="rounded overflow-hidden">
                  <defs>
                    <linearGradient id={`h2h-scale-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#10261c" />
                      <stop offset="50%" stopColor="#15803d" />
                      <stop offset="100%" stopColor="#22c55e" />
                    </linearGradient>
                  </defs>
                  <rect width="56" height="8" fill={`url(#h2h-scale-${uid})`} />
                </svg>
                <span>10/10</span>
              </span>
            </div>
          </>
        )}
      </div>

      {/* Main D3.js Heatmap Matrix */}
      <div className="relative overflow-x-auto rounded-2xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3">
        {!isD3Ready && (
          <div
            data-testid="h2h-heatmap-loading"
            className="flex items-center justify-center py-10 text-xs font-mono text-slate-500 dark:text-slate-400 animate-pulse"
          >
            Initializing D3 H2H Matrix...
          </div>
        )}
        <svg
          ref={heatmapSvgRef}
          data-testid="h2h-heatmap-d3-svg"
          className={`w-full min-w-[560px] h-auto ${isD3Ready ? 'opacity-100' : 'opacity-0 h-0'}`}
          role="img"
          aria-label={`D3 Head-to-Head last 10 matchups frequency heatmap for ${focusTeam.name}`}
        />
      </div>

      {/* Synchronized Last-10 Chronological Matchups Strip */}
      {activePairSummary && (
        <motion.div
          key={`${focusTeam.id}-${activePairSummary.opponentTeam.id}`}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="rounded-2xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3.5 sm:p-4 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              {showLogos && (
                <NationalFlag code={focusTeam.code} shape="diamond" size="sm" />
              )}
              <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                {focusTeam.name} vs {activePairSummary.opponentTeam.name} — Last 10 Matchups
              </span>
              {showLogos && (
                <NationalFlag
                  code={activePairSummary.opponentTeam.code}
                  shape="diamond"
                  size="sm"
                />
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono tabular-nums">
              <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-[#2FC85D] font-bold">
                {activePairSummary.wins}W-{activePairSummary.draws}D-{activePairSummary.losses}L
              </span>
              <span className="px-2 py-0.5 rounded bg-sky-500/15 text-blue-700 dark:text-sky-300 font-bold">
                GF {activePairSummary.goalsFor} : GA {activePairSummary.goalsAgainst}
              </span>
              <span className="px-2 py-0.5 rounded bg-slate-200 dark:bg-white/10 text-slate-700 dark:text-slate-300">
                {activePairSummary.dataScopeLabel}
              </span>
              <button
                type="button"
                onClick={() => onSelectNation(activePairSummary.opponentTeam.id)}
                className="px-2 py-0.5 rounded bg-blue-600 hover:bg-blue-500 text-white font-sans font-semibold cursor-pointer"
              >
                Inspect {activePairSummary.opponentTeam.code}
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <svg
              ref={stripSvgRef}
              data-testid="h2h-last10-strip-d3-svg"
              className="w-full min-w-[620px] h-auto"
              role="img"
              aria-label={`Last 10 matchups sequence between ${focusTeam.name} and ${activePairSummary.opponentTeam.name}`}
            />
          </div>

          <div className="text-[11px] text-slate-600 dark:text-slate-300 flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-200 dark:border-white/10">
            {hoveredMatch ? (
              <span className="font-mono">
                <strong className="text-slate-900 dark:text-white">
                  M{hoveredMatch.matchIndex} ({hoveredMatch.dateLabel})
                </strong>{' '}
                · {hoveredMatch.competition} ·{' '}
                {hoveredMatch.homeTeamId.toUpperCase()} {hoveredMatch.homeScore}–
                {hoveredMatch.awayScore} {hoveredMatch.awayTeamId.toUpperCase()} ·{' '}
                {hoveredMatch.venueNote}
              </span>
            ) : (
              <span>
                Chronological sequence from oldest (M1) to latest (M10). Combines active 2026–27 UNL fixtures with curated rivalries and Elo-calibrated history.
              </span>
            )}
          </div>
        </motion.div>
      )}
    </section>
  );
};
