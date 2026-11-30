import React, { useMemo, useState } from 'react';
import { Grid3X3, Layers, Search } from 'lucide-react';
import { InternationalPlayer, LeagueId, NationalTeam } from '../../types/competition';
import { PositionCategory } from '../../data/latestLineups';
import { NationSquadDepth, buildAllNationSquadDepths } from '../../engine/squadAnalytics';
import { NationalFlag } from '../shared/NationalFlag';

interface SquadDepthHeatmapProps {
  teams: NationalTeam[];
  players: InternationalPlayer[];
  leagueFilter: 'ALL' | LeagueId;
  searchQuery: string;
  onSelectNation: (teamId: string) => void;
}

const POSITIONS: PositionCategory[] = ['GK', 'DEF', 'MID', 'FWD'];

function getRatingHeatmapCellStyle(avgRating: number): {
  bgClass: string;
  textClass: string;
  tierLabel: string;
} {
  if (avgRating >= 84) {
    return {
      bgClass: 'bg-emerald-600/90 dark:bg-emerald-500/80 border-emerald-400/60',
      textClass: 'text-white',
      tierLabel: 'Elite (84+)',
    };
  }
  if (avgRating >= 78) {
    return {
      bgClass: 'bg-sky-600/85 dark:bg-sky-500/65 border-sky-400/50',
      textClass: 'text-white',
      tierLabel: 'Strong (78–83)',
    };
  }
  if (avgRating >= 72) {
    return {
      bgClass: 'bg-amber-500/85 dark:bg-amber-500/55 border-amber-400/55',
      textClass: 'text-slate-950 dark:text-white',
      tierLabel: 'Competitive (72–77)',
    };
  }
  return {
    bgClass: 'bg-slate-200 dark:bg-slate-700/65 border-slate-300 dark:border-slate-500/40',
    textClass: 'text-slate-800 dark:text-slate-200',
    tierLabel: 'Developing (<72)',
  };
}

export const SquadDepthHeatmap: React.FC<SquadDepthHeatmapProps> = ({
  teams,
  players,
  leagueFilter,
  searchQuery,
  onSelectNation,
}) => {
  const [sortBy, setSortBy] = useState<'rank' | 'name' | 'depth'>('rank');
  const [localSearch, setLocalSearch] = useState('');
  const [inspectedCell, setInspectedCell] = useState<{
    nation: NationSquadDepth;
    position: PositionCategory;
  } | null>(null);

  const allDepths = useMemo(
    () => buildAllNationSquadDepths(teams, players),
    [teams, players]
  );

  const visibleDepths = useMemo(() => {
    const q = (localSearch || searchQuery).trim().toLowerCase();
    return allDepths
      .filter((d) => (leagueFilter === 'ALL' ? true : d.team.league === leagueFilter))
      .filter((d) =>
        !q
          ? true
          : d.team.name.toLowerCase().includes(q) ||
            d.team.code.toLowerCase().includes(q) ||
            d.team.group.toLowerCase().includes(q)
      )
      .sort((a, b) => {
        if (sortBy === 'name') return a.team.name.localeCompare(b.team.name);
        if (sortBy === 'depth') {
          return b.totalTracked - a.totalTracked || a.overallRank - b.overallRank;
        }
        return a.overallRank - b.overallRank;
      });
  }, [allDepths, leagueFilter, searchQuery, localSearch, sortBy]);

  const activeInspection = inspectedCell ?? (visibleDepths[0] ? { nation: visibleDepths[0], position: 'FWD' as PositionCategory } : null);

  return (
    <section
      data-testid="squad-depth-heatmap"
      className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-5 space-y-4"
      aria-label="54-Nation Squad Depth Heatmap"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-blue-700 dark:text-sky-300">
            <Layers className="w-4 h-4" />
            <span>54-Nation Positional Depth &amp; Overall Rating Matrix (Estimated OVR)</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
            Squad Depth Heatmap ({visibleDepths.length} / {allDepths.length} Nations)
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Filter 54 nations..."
              aria-label="Filter squad depth nations"
              className="pl-8 pr-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-[#0a1024] border border-slate-300 dark:border-white/15 text-xs text-slate-900 dark:text-white w-40 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="inline-flex rounded-lg p-0.5 bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-xs">
            {(
              [
                { id: 'rank', label: 'Overall Rank' },
                { id: 'depth', label: 'Pool Size' },
                { id: 'name', label: 'A–Z' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSortBy(opt.id)}
                className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                  sortBy === opt.id
                    ? 'unl-active-tab text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Color Scale Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-[11px]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Rating Tier:
          </span>
          {[
            { label: 'Elite (84+)', swatch: 'bg-emerald-600' },
            { label: 'Strong (78–83)', swatch: 'bg-sky-600' },
            { label: 'Competitive (72–77)', swatch: 'bg-amber-500' },
            { label: 'Developing (<72)', swatch: 'bg-slate-400 dark:bg-slate-600' },
          ].map((tier) => (
            <span key={tier.label} className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
              <span className={`w-3 h-3 rounded ${tier.swatch}`} />
              <span>{tier.label}</span>
            </span>
          ))}
        </div>
        <span className="text-slate-500 dark:text-slate-400 font-mono">
          Each cell shows player count × positional OVR rating
        </span>
      </div>

      {/* Active Cell Spotlight */}
      {activeInspection && (
        <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-blue-500/30 dark:border-sky-400/30 p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <NationalFlag code={activeInspection.nation.team.code} shape="diamond" size="md" />
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
                <span>
                  {activeInspection.nation.team.name} · {activeInspection.position} Depth
                </span>
                <span className="font-mono text-[11px] text-blue-700 dark:text-sky-300">
                  Rank #{activeInspection.nation.overallRank} · Avg OVR {activeInspection.nation.overallRating}
                </span>
              </div>
              <div className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 truncate">
                Top {activeInspection.position}:{' '}
                {activeInspection.nation.buckets[activeInspection.position].topPlayers
                  .map((p) => `${p.name} (${p.rating})`)
                  .join(' · ') || 'Squad rotation active'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onSelectNation(activeInspection.nation.team.id)}
            className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shrink-0 cursor-pointer"
          >
            Inspect {activeInspection.nation.team.code} Hub
          </button>
        </div>
      )}

      {/* 54-Nation Scrollable Heatmap Table */}
      <div className="overflow-x-auto max-h-[430px] overflow-y-auto rounded-xl border border-slate-200 dark:border-white/10">
        <table className="w-full text-xs text-left border-collapse">
          <thead className="sticky top-0 z-10 bg-slate-100 dark:bg-[#0c142d] text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-white/10 font-mono uppercase text-[10px]">
            <tr>
              <th className="py-2.5 px-3">Rank</th>
              <th className="py-2.5 px-3">Nation</th>
              <th className="py-2.5 px-2 text-center">League</th>
              {POSITIONS.map((pos) => (
                <th key={pos} className="py-2.5 px-2 text-center">
                  {pos}
                </th>
              ))}
              <th className="py-2.5 px-3 text-right">Pool / OVR</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200/70 dark:divide-white/8">
            {visibleDepths.map((nation) => (
              <tr
                key={nation.team.id}
                data-testid={`squad-depth-row-${nation.team.id}`}
                className="bg-white/60 dark:bg-[#080f22]/80 hover:bg-slate-50 dark:hover:bg-[#0e1938] transition-colors"
              >
                <td className="py-2 px-3 font-mono font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                  #{nation.overallRank}
                </td>
                <td className="py-2 px-3">
                  <button
                    type="button"
                    onClick={() => onSelectNation(nation.team.id)}
                    className="inline-flex items-center gap-2 font-semibold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-sky-300 cursor-pointer text-left"
                  >
                    <NationalFlag code={nation.team.code} shape="rect" size="xs" />
                    <span className="truncate max-w-[140px]">{nation.team.name}</span>
                  </button>
                </td>
                <td className="py-2 px-2 text-center font-mono text-[11px] font-bold text-slate-600 dark:text-slate-300">
                  {nation.team.group}
                </td>
                {POSITIONS.map((pos) => {
                  const bucket = nation.buckets[pos];
                  const style = getRatingHeatmapCellStyle(bucket.avgRating);
                  const isFocused =
                    activeInspection?.nation.team.id === nation.team.id &&
                    activeInspection?.position === pos;
                  return (
                    <td key={pos} className="py-1.5 px-1.5">
                      <button
                        type="button"
                        onClick={() => setInspectedCell({ nation, position: pos })}
                        onMouseEnter={() => setInspectedCell({ nation, position: pos })}
                        className={`w-full rounded-lg border px-2 py-1.5 font-mono tabular-nums text-center cursor-pointer transition-all ${
                          style.bgClass
                        } ${style.textClass} ${isFocused ? 'ring-2 ring-white shadow-md scale-[1.03]' : ''}`}
                        title={`${nation.team.name} ${pos}: ${bucket.count} players · Avg OVR ${bucket.avgRating}`}
                      >
                        <div className="text-[11px] font-extrabold leading-none">
                          {bucket.avgRating}
                        </div>
                        <div className="text-[9px] opacity-85 mt-0.5">
                          {bucket.count} ply
                        </div>
                      </button>
                    </td>
                  );
                })}
                <td className="py-2 px-3 text-right font-mono tabular-nums">
                  <div className="font-bold text-slate-900 dark:text-white">
                    {nation.overallRating}
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 inline-flex items-center gap-1 justify-end">
                    <Grid3X3 className="w-2.5 h-2.5" />
                    {nation.totalTracked}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};
