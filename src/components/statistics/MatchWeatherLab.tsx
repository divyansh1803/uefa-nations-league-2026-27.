import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { CloudRain, Droplets, Shield, Snowflake, Wind } from 'lucide-react';
import { FixtureMatch, NationalTeam } from '../../types/competition';
import { TEAM_BY_ID } from '../../data/nationalTeams';
import { STADIUM_BY_ID } from '../../data/stadiums';
import { getNationalTeamColors } from '../../data/nationalTeamColors';
import { computeMatchWeatherImpact, WeatherToggles } from '../../services/weatherService';
import { NationalFlag } from '../shared/NationalFlag';

interface MatchWeatherLabProps {
  fixtures: FixtureMatch[];
  teams: NationalTeam[];
}

export const MatchWeatherLab: React.FC<MatchWeatherLabProps> = ({ fixtures, teams }) => {
  const selectableFixtures = useMemo(() => {
    const scheduled = fixtures.filter((f) => f.status === 'scheduled');
    return (scheduled.length > 0 ? scheduled : fixtures).slice(0, 40);
  }, [fixtures]);

  const [selectedFixtureId, setSelectedFixtureId] = useState<string>(
    selectableFixtures[0]?.id ?? fixtures[0]?.id ?? ''
  );

  const [toggles, setToggles] = useState<WeatherToggles>({
    rain: false,
    snow: false,
    humidity: false,
    wind: false,
  });

  const activeFixture =
    selectableFixtures.find((f) => f.id === selectedFixtureId) ?? selectableFixtures[0] ?? fixtures[0];
  const homeTeam = activeFixture ? TEAM_BY_ID.get(activeFixture.homeTeamId) ?? teams[0] : teams[0];
  const awayTeam = activeFixture ? TEAM_BY_ID.get(activeFixture.awayTeamId) ?? teams[1] : teams[1];
  const stadium = activeFixture ? STADIUM_BY_ID.get(activeFixture.stadiumId) : undefined;
  const roofMitigated = stadium ? /retractable|dome/i.test(stadium.roof) : false;

  const impact = useMemo(
    () =>
      computeMatchWeatherImpact(
        homeTeam.eloRating,
        awayTeam.eloRating,
        homeTeam.tactical.possession,
        awayTeam.tactical.possession,
        toggles,
        roofMitigated
      ),
    [homeTeam, awayTeam, toggles, roofMitigated]
  );

  const eloSvgRef = useRef<SVGSVGElement>(null);
  const metricsSvgRef = useRef<SVGSVGElement>(null);

  // D3 Grouped Bar Chart for Baseline vs Weather-Adjusted Elo
  useEffect(() => {
    const svgEl = eloSvgRef.current;
    if (!svgEl) return;

    const width = 460;
    const height = 220;
    const margin = { top: 24, right: 20, bottom: 38, left: 48 };
    const innerW = width - margin.left - margin.right;
    const innerH = height - margin.top - margin.bottom;

    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();

    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    const groups = [
      {
        team: homeTeam.name,
        code: homeTeam.code,
        baseline: homeTeam.eloRating,
        adjusted: impact.adjustedHomeElo,
        color: getNationalTeamColors(homeTeam.id).accent,
      },
      {
        team: awayTeam.name,
        code: awayTeam.code,
        baseline: awayTeam.eloRating,
        adjusted: impact.adjustedAwayElo,
        color: getNationalTeamColors(awayTeam.id).accent === getNationalTeamColors(homeTeam.id).accent
          ? '#F5B800'
          : getNationalTeamColors(awayTeam.id).accent,
      },
    ];

    const minElo = Math.min(homeTeam.eloRating, awayTeam.eloRating, impact.adjustedHomeElo, impact.adjustedAwayElo) - 90;
    const maxElo = Math.max(homeTeam.eloRating, awayTeam.eloRating, impact.adjustedHomeElo, impact.adjustedAwayElo) + 50;

    const x0 = d3
      .scaleBand()
      .domain(groups.map((d) => d.code))
      .range([0, innerW])
      .padding(0.28);

    const x1 = d3
      .scaleBand()
      .domain(['baseline', 'adjusted'])
      .range([0, x0.bandwidth()])
      .padding(0.14);

    const y = d3.scaleLinear().domain([Math.max(900, minElo), maxElo]).range([innerH, 0]);

    // Grid lines
    g.append('g')
      .call(
        d3
          .axisLeft(y)
          .ticks(4)
          .tickSize(-innerW)
          .tickFormat((d) => String(d))
      )
      .call((axis) => axis.select('.domain').remove())
      .call((axis) =>
        axis
          .selectAll('line')
          .attr('stroke', 'var(--unl-svg-grid)')
          .attr('stroke-dasharray', '3 3')
      )
      .call((axis) =>
        axis
          .selectAll('text')
          .attr('fill', 'var(--unl-svg-muted)')
          .attr('font-size', 10)
          .attr('font-family', 'JetBrains Mono, monospace')
      );

    // X Axis
    g.append('g')
      .attr('transform', `translate(0,${innerH})`)
      .call(d3.axisBottom(x0))
      .call((axis) => axis.select('.domain').attr('stroke', 'var(--unl-svg-stroke)'))
      .call((axis) =>
        axis
          .selectAll('text')
          .attr('fill', 'var(--unl-svg-text)')
          .attr('font-size', 11)
          .attr('font-weight', 700)
      );

    const teamGroups = g
      .selectAll('g.elo-team')
      .data(groups)
      .enter()
      .append('g')
      .attr('class', 'elo-team')
      .attr('transform', (d) => `translate(${x0(d.code) ?? 0},0)`);

    // Baseline bar
    const baselineBars = teamGroups
      .append('rect')
      .attr('x', x1('baseline') ?? 0)
      .attr('width', x1.bandwidth())
      .attr('y', innerH)
      .attr('height', 0)
      .attr('rx', 5)
      .attr('fill', 'rgba(148, 163, 184, 0.35)')
      .attr('stroke', 'var(--unl-svg-stroke)')
      .style('transition', 'y 450ms cubic-bezier(0.16, 1, 0.3, 1), height 450ms cubic-bezier(0.16, 1, 0.3, 1)');

    // Weather-adjusted bar
    const adjustedBars = teamGroups
      .append('rect')
      .attr('x', x1('adjusted') ?? 0)
      .attr('width', x1.bandwidth())
      .attr('y', innerH)
      .attr('height', 0)
      .attr('rx', 5)
      .attr('fill', (d) => d.color)
      .style('transition', 'y 450ms cubic-bezier(0.16, 1, 0.3, 1), height 450ms cubic-bezier(0.16, 1, 0.3, 1)');

    const eloRafId = window.requestAnimationFrame(() => {
      baselineBars
        .attr('y', (d) => y(d.baseline))
        .attr('height', (d) => innerH - y(d.baseline));
      adjustedBars
        .attr('y', (d) => y(d.adjusted))
        .attr('height', (d) => innerH - y(d.adjusted));
    });

    // Value labels
    teamGroups
      .append('text')
      .attr('x', (x1('baseline') ?? 0) + x1.bandwidth() / 2)
      .attr('y', (d) => y(d.baseline) - 6)
      .attr('text-anchor', 'middle')
      .attr('fill', 'var(--unl-svg-muted)')
      .attr('font-size', 10)
      .attr('font-family', 'JetBrains Mono, monospace')
      .text((d) => String(d.baseline));

    teamGroups
      .append('text')
      .attr('x', (x1('adjusted') ?? 0) + x1.bandwidth() / 2)
      .attr('y', (d) => y(d.adjusted) - 6)
      .attr('text-anchor', 'middle')
      .attr('fill', 'var(--unl-svg-text)')
      .attr('font-size', 10.5)
      .attr('font-weight', 700)
      .attr('font-family', 'JetBrains Mono, monospace')
      .text((d) => String(d.adjusted));

    return () => window.cancelAnimationFrame(eloRafId);
  }, [homeTeam, awayTeam, impact]);

  // D3 Horizontal Metric Impact Chart
  useEffect(() => {
    const svgEl = metricsSvgRef.current;
    if (!svgEl) return;

    const width = 460;
    const height = 220;
    const margin = { top: 14, right: 54, bottom: 20, left: 132 };
    const innerW = width - margin.left - margin.right;
    const innerH = height - margin.top - margin.bottom;

    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();

    const metrics = [
      { label: 'Pass Completion %', value: impact.passCompletionPct, max: 100, suffix: '%', color: '#38BDF8' },
      { label: 'Sprint Intensity %', value: impact.sprintIntensityPct, max: 100, suffix: '%', color: '#22B14C' },
      { label: 'Long-Ball Share %', value: impact.longBallSharePct, max: 45, suffix: '%', color: '#F5B800' },
      { label: 'xG Output Index', value: Math.round(impact.expectedGoalsMultiplier * 100), max: 120, suffix: '%', color: '#E52B2B' },
    ];

    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    const y = d3
      .scaleBand()
      .domain(metrics.map((m) => m.label))
      .range([0, innerH])
      .padding(0.32);

    const rows = g
      .selectAll('g.metric-row')
      .data(metrics)
      .enter()
      .append('g')
      .attr('class', 'metric-row')
      .attr('transform', (d) => `translate(0,${y(d.label) ?? 0})`);

    rows
      .append('text')
      .attr('x', -10)
      .attr('y', y.bandwidth() / 2 + 4)
      .attr('text-anchor', 'end')
      .attr('fill', 'var(--unl-svg-text)')
      .attr('font-size', 11)
      .text((d) => d.label);

    rows
      .append('rect')
      .attr('x', 0)
      .attr('y', 0)
      .attr('width', innerW)
      .attr('height', y.bandwidth())
      .attr('rx', 6)
      .attr('fill', 'var(--unl-svg-track)')
      .attr('stroke', 'var(--unl-svg-stroke)');

    const metricBars = rows
      .append('rect')
      .attr('x', 0)
      .attr('y', 0)
      .attr('height', y.bandwidth())
      .attr('rx', 6)
      .attr('fill', (d) => d.color)
      .attr('width', 0)
      .style('transition', 'width 450ms cubic-bezier(0.16, 1, 0.3, 1)');

    const metricsRafId = window.requestAnimationFrame(() => {
      metricBars.attr('width', (d) => Math.min(innerW, (d.value / d.max) * innerW));
    });

    rows
      .append('text')
      .attr('x', innerW + 8)
      .attr('y', y.bandwidth() / 2 + 4)
      .attr('fill', 'var(--unl-svg-text)')
      .attr('font-size', 11)
      .attr('font-family', 'JetBrains Mono, monospace')
      .attr('font-weight', 700)
      .text((d) => `${d.value}${d.suffix}`);

    return () => window.cancelAnimationFrame(metricsRafId);
  }, [impact]);

  const toggleItems: Array<{
    key: keyof WeatherToggles;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    colorClass: string;
  }> = [
    {
      key: 'rain',
      label: 'Heavy Rain',
      icon: CloudRain,
      colorClass:
        'border-sky-500 dark:border-sky-400 bg-sky-50 dark:bg-sky-500/20 text-sky-800 dark:text-sky-200',
    },
    {
      key: 'snow',
      label: 'Snow / Frost',
      icon: Snowflake,
      colorClass:
        'border-indigo-500 dark:border-indigo-300 bg-indigo-50 dark:bg-indigo-400/20 text-indigo-800 dark:text-indigo-100',
    },
    {
      key: 'humidity',
      label: 'High Humidity',
      icon: Droplets,
      colorClass:
        'border-emerald-500 dark:border-emerald-400 bg-emerald-50 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-200',
    },
    {
      key: 'wind',
      label: 'Crosswinds',
      icon: Wind,
      colorClass:
        'border-amber-500 dark:border-amber-400 bg-amber-50 dark:bg-amber-500/20 text-amber-800 dark:text-amber-200',
    },
  ];

  return (
    <section className="unl-glass rounded-2xl border border-slate-200 dark:border-sky-400/25 p-5 sm:p-6 space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-blue-700 dark:text-sky-300">
            <CloudRain className="w-3.5 h-3.5" />
            <span>D3 Simulation · Match Weather Lab</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
            Match Weather Lab — Elo &amp; Tactical Performance Impact
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            Select an upcoming UEFA Nations League fixture and toggle severe matchday conditions to simulate D3 Elo shifts and pitch metrics.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          <select
            aria-label="Select upcoming Nations League fixture"
            value={activeFixture?.id ?? ''}
            onChange={(e) => setSelectedFixtureId(e.target.value)}
            className="bg-slate-50 dark:bg-[#0a1024] border border-slate-300 dark:border-white/15 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white max-w-xs focus:outline-none focus:border-blue-500 dark:focus:border-sky-400"
          >
            {selectableFixtures.map((fx) => {
              const h = TEAM_BY_ID.get(fx.homeTeamId);
              const a = TEAM_BY_ID.get(fx.awayTeamId);
              return (
                <option key={fx.id} value={fx.id}>
                  {fx.group} MD{fx.matchday}: {h?.code ?? fx.homeTeamId} vs {a?.code ?? fx.awayTeamId} ({fx.date})
                </option>
              );
            })}
          </select>

          <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/35 text-[10px] font-mono font-semibold text-amber-800 dark:text-amber-200 whitespace-nowrap">
            SIMULATED FORECAST
          </span>
        </div>
      </div>

      {/* Weather Toggles + Matchup Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <div className="lg:col-span-5 rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <NationalFlag code={homeTeam.code} shape="diamond" size="sm" />
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{homeTeam.name}</div>
              <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                Base {homeTeam.eloRating} →{' '}
                <span
                  className={
                    impact.homeEloDelta >= 0
                      ? 'text-emerald-700 dark:text-[#2FC85D] font-semibold'
                      : 'text-rose-600 dark:text-[#F04444] font-semibold'
                  }
                >
                  {impact.adjustedHomeElo} ({impact.homeEloDelta >= 0 ? `+${impact.homeEloDelta}` : impact.homeEloDelta})
                </span>
              </div>
            </div>
          </div>

          <span className="font-mono text-xs text-slate-400 dark:text-slate-500 shrink-0">VS</span>

          <div className="flex items-center gap-2 min-w-0 justify-end text-right">
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{awayTeam.name}</div>
              <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                Base {awayTeam.eloRating} →{' '}
                <span
                  className={
                    impact.awayEloDelta >= 0
                      ? 'text-emerald-700 dark:text-[#2FC85D] font-semibold'
                      : 'text-rose-600 dark:text-[#F04444] font-semibold'
                  }
                >
                  {impact.adjustedAwayElo} ({impact.awayEloDelta >= 0 ? `+${impact.awayEloDelta}` : impact.awayEloDelta})
                </span>
              </div>
            </div>
            <NationalFlag code={awayTeam.code} shape="diamond" size="sm" />
          </div>
        </div>

        <div className="lg:col-span-7 flex flex-wrap items-center gap-2">
          {toggleItems.map((item) => {
            const Icon = item.icon;
            const active = toggles[item.key];
            return (
              <button
                key={item.key}
                type="button"
                aria-pressed={active}
                onClick={() => setToggles((prev) => ({ ...prev, [item.key]: !prev[item.key] }))}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? item.colorClass
                    : 'bg-slate-50 dark:bg-[#0a1024] border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-300 hover:border-slate-400 dark:hover:border-white/30'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}

          {roofMitigated && (
            <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-xs font-medium text-emerald-800 dark:text-emerald-200">
              <Shield className="w-3.5 h-3.5" />
              <span>Retractable Roof Active ({stadium?.name})</span>
            </span>
          )}
        </div>
      </div>

      {/* Dual D3 Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl bg-slate-50 dark:bg-[#091024] border border-slate-200 dark:border-white/10 p-4 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-900 dark:text-white">Baseline vs Weather-Adjusted Elo (D3)</span>
            <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
              Grey = Baseline · Accent = Weather
            </span>
          </div>
          <svg
            ref={eloSvgRef}
            viewBox="0 0 460 220"
            className="w-full h-auto"
            role="img"
            aria-label="D3 Elo rating impact chart"
          />
        </div>

        <div className="rounded-xl bg-slate-50 dark:bg-[#091024] border border-slate-200 dark:border-white/10 p-4 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-900 dark:text-white">
              Tactical Match Performance Metrics (D3)
            </span>
            <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
              xG Mult: {impact.expectedGoalsMultiplier}×
            </span>
          </div>
          <svg
            ref={metricsSvgRef}
            viewBox="0 0 460 220"
            className="w-full h-auto"
            role="img"
            aria-label="D3 Weather tactical metrics impact chart"
          />
        </div>
      </div>

      <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024]/80 border border-slate-200 dark:border-white/10 px-4 py-2.5 text-xs text-slate-700 dark:text-slate-300">
        <strong className="text-slate-900 dark:text-white">Simulated Meteorological Summary: </strong>
        {impact.summaryText} ({stadium ? `${stadium.name}, ${stadium.city}` : 'National Venue'})
      </div>
    </section>
  );
};
