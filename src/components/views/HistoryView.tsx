import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Award, Calendar, Crown, MapPin, PieChart as PieChartIcon, Star, Swords, Trophy, Users } from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import {
  HISTORICAL_EDITIONS,
  INTERNATIONAL_RIVALRIES,
  parseFinalGoalscorers,
} from '../../data/history';
import { getNationalTeamColors } from '../../data/nationalTeamColors';
import { TEAM_BY_ID } from '../../data/nationalTeams';
import { SimulatedCycleTrophy } from '../../types/competition';
import { NationalFlag } from '../shared/NationalFlag';
import { PersonPortrait } from '../shared/PersonPortrait';
import { PenaltyKickSlot, PenaltyShootoutCard } from '../shared/BroadcastGraphics';
import { MosaicRibbonBar } from '../shared/NationsBrand';
import { OFFICIAL_TROPHY_IMAGE } from '../../data/teamPhotos';
import { TrophyGallery3D } from '../history/TrophyGallery3D';

interface HistoryViewProps {
  onSelectNation: (teamId: string) => void;
  simulatedCycleTrophies?: SimulatedCycleTrophy[];
}

interface ChampionFrequencyDatum {
  teamId: string;
  teamCode: string;
  teamName: string;
  titles: number;
  sharePct: number;
  editions: string[];
  color: string;
}

const CHAMPION_PIE_PALETTE: Record<string, string> = {
  por: '#059669',
  fra: '#2563EB',
  esp: '#DC2626',
  ger: '#F59E0B',
  ita: '#0284C7',
  ned: '#EA580C',
  eng: '#4F46E5',
  cro: '#E11D48',
};

const ChampionsPieTooltip: React.FC<{
  active?: boolean;
  payload?: Array<{ payload?: ChampionFrequencyDatum }>;
}> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0 || !payload[0]?.payload) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-xl border border-slate-200 dark:border-sky-400/35 bg-white/95 dark:bg-[#080f24]/95 backdrop-blur-xl px-3.5 py-2.5 shadow-xl text-xs space-y-1.5 min-w-[190px]">
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-white/10 pb-1.5">
        <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
          <NationalFlag code={item.teamCode} shape="diamond" size="xs" />
          <span>{item.teamName}</span>
        </div>
        <span className="font-mono font-bold text-amber-600 dark:text-[#F5B800]">
          {item.sharePct.toFixed(0)}%
        </span>
      </div>
      <div className="text-slate-600 dark:text-slate-300">
        Titles Won: <strong className="text-slate-900 dark:text-white">{item.titles}</strong>
      </div>
      <div className="text-[11px] font-mono text-blue-700 dark:text-sky-300">
        {item.editions.join(' · ')}
      </div>
    </div>
  );
};

const FINALS_SPOTLIGHT_SHOOTOUTS: Record<
  string,
  {
    teamACode: string;
    teamBCode: string;
    teamAKicks: PenaltyKickSlot[];
    teamBKicks: PenaltyKickSlot[];
    teamAScore: number;
    teamBScore: number;
    note: string;
  }
> = {
  '2022–23': {
    teamACode: 'ESP',
    teamBCode: 'CRO',
    teamAKicks: [
      { scored: true },
      { scored: true },
      { scored: true },
      { scored: true },
      { scored: false },
      { scored: true },
    ],
    teamBKicks: [
      { scored: true },
      { scored: true },
      { scored: true },
      { scored: false },
      { scored: true },
      { scored: false },
    ],
    teamAScore: 5,
    teamBScore: 4,
    note: 'Rotterdam Final · Spain prevailed 5–4 on penalties after a 0–0 draw (Carvajal Panenka winner)',
  },
  '2024–25': {
    teamACode: 'POR',
    teamBCode: 'ESP',
    teamAKicks: [
      { scored: true },
      { scored: true },
      { scored: true },
      { scored: true },
      { scored: true },
    ],
    teamBKicks: [
      { scored: true },
      { scored: true },
      { scored: true },
      { scored: false },
    ],
    teamAScore: 5,
    teamBScore: 3,
    note: 'Munich Final · Portugal prevailed 5–3 on penalties after a 2–2 draw (Diogo Costa save vs Morata)',
  },
};

export const HistoryView: React.FC<HistoryViewProps> = ({
  onSelectNation,
  simulatedCycleTrophies = [],
}) => {
  const completedEditions = HISTORICAL_EDITIONS.filter((e) => e.status === 'completed');
  const [selectedEditionIdx, setSelectedEditionIdx] = useState(completedEditions.length - 1);
  const [cycleScope, setCycleScope] = useState<'official' | 'all'>('official');
  const [hoveredChampionId, setHoveredChampionId] = useState<string | null>(null);
  const spotlight = completedEditions[selectedEditionIdx] ?? completedEditions[0];
  const shootoutData = FINALS_SPOTLIGHT_SHOOTOUTS[spotlight.edition];

  const effectiveScope = simulatedCycleTrophies.length > 0 ? cycleScope : 'official';

  const championFrequencyData = useMemo<ChampionFrequencyDatum[]>(() => {
    const counts = new Map<
      string,
      { teamId: string; teamCode: string; teamName: string; titles: number; editions: string[] }
    >();

    for (const ed of completedEditions) {
      const teamId = ed.championCode.toLowerCase();
      const existing = counts.get(teamId);
      if (existing) {
        existing.titles += 1;
        existing.editions.push(ed.edition);
      } else {
        counts.set(teamId, {
          teamId,
          teamCode: ed.championCode,
          teamName: ed.champion,
          titles: 1,
          editions: [ed.edition],
        });
      }
    }

    if (effectiveScope === 'all') {
      for (const sim of simulatedCycleTrophies) {
        const teamId = sim.winnerId.toLowerCase();
        const existing = counts.get(teamId);
        if (existing) {
          existing.titles += 1;
          existing.editions.push(`${sim.edition} (Sim)`);
        } else {
          counts.set(teamId, {
            teamId,
            teamCode: sim.winnerCode,
            teamName: sim.winnerName,
            titles: 1,
            editions: [`${sim.edition} (Sim)`],
          });
        }
      }
    }

    const totalTitles = Array.from(counts.values()).reduce((sum, item) => sum + item.titles, 0);
    return Array.from(counts.values())
      .sort((a, b) => b.titles - a.titles || a.teamName.localeCompare(b.teamName))
      .map((item) => ({
        ...item,
        sharePct: totalTitles > 0 ? (item.titles / totalTitles) * 100 : 0,
        color: CHAMPION_PIE_PALETTE[item.teamId] ?? getNationalTeamColors(item.teamId).accent,
      }));
  }, [completedEditions, effectiveScope, simulatedCycleTrophies]);

  const totalChampionTitles = useMemo(
    () => championFrequencyData.reduce((sum, item) => sum + item.titles, 0),
    [championFrequencyData]
  );

  return (
    <div className="space-y-6">
      {/* Trophy Hero Showcase */}
      <section className="unl-glass rounded-2xl border border-slate-200 dark:border-sky-400/25 overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <motion.div
          whileHover={{ scale: 1.02 }}
          transition={{ type: 'spring', stiffness: 320, damping: 24 }}
          className="lg:col-span-5 relative min-h-[260px] bg-[#0a1024] overflow-hidden group"
        >
          <img
            src={OFFICIAL_TROPHY_IMAGE}
            alt="UEFA Nations League sterling-silver spiral-ribbon trophy"
            className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
          />
          <div className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-radial from-[#F5B800]/20 via-transparent to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0b132b] via-transparent to-transparent" />
        </motion.div>

        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-blue-700 dark:text-sky-300">
              <Trophy className="w-4 h-4 text-amber-500 dark:text-[#F5B800]" />
              <span>UEFA Nations League Archive · 2018–2027</span>
            </div>
            <h1 className="font-display text-4xl font-bold text-slate-900 dark:text-white">
              The Spiral Silverware &amp; Champions Roll of Honour
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Crafted in sterling silver standing 71 cm tall and weighing 7.5 kg, the UEFA Nations League
              trophy features a continuous spiral ribbon symbolizing all 54 member national associations
              ascending together across Leagues A, B, C, and D.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-4 border-t border-slate-200 dark:border-white/10 text-xs">
            <div className="bg-slate-50 dark:bg-[#0a1024] rounded-xl p-3 border border-slate-200 dark:border-white/10">
              <div className="text-slate-500 dark:text-slate-400">Most Titles</div>
              <div className="font-bold text-slate-900 dark:text-white mt-0.5">Portugal (2)</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">2018–19 · 2024–25</div>
            </div>
            <div className="bg-slate-50 dark:bg-[#0a1024] rounded-xl p-3 border border-slate-200 dark:border-white/10">
              <div className="text-slate-500 dark:text-slate-400">2020–21 Winners</div>
              <div className="font-bold text-slate-900 dark:text-white mt-0.5">France</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">2–1 vs Spain (Milan)</div>
            </div>
            <div className="bg-slate-50 dark:bg-[#0a1024] rounded-xl p-3 border border-slate-200 dark:border-white/10">
              <div className="text-slate-500 dark:text-slate-400">2022–23 Winners</div>
              <div className="font-bold text-slate-900 dark:text-white mt-0.5">Spain</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">5–4 pens (Rotterdam)</div>
            </div>
          </div>
        </div>
      </section>

      {/* 3D Trophy Gallery & Player of the Finals Historical Awards */}
      <TrophyGallery3D
        onSelectNation={onSelectNation}
        simulatedCycleTrophies={simulatedCycleTrophies}
      />

      {/* Historical Champions Frequency Pie Chart (Dominance Breakdown) */}
      <section
        data-testid="champions-frequency-section"
        className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 overflow-hidden"
      >
        <div className="p-5 border-b border-slate-200 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <PieChartIcon className="w-5 h-5 text-amber-500 dark:text-[#F5B800]" />
              <span>Champions Dominance · Historical Title Distribution</span>
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Share of UEFA Nations League trophies won across completed finals cycles ({totalChampionTitles} editions)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {simulatedCycleTrophies.length > 0 ? (
              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-xs">
                <button
                  type="button"
                  onClick={() => setCycleScope('official')}
                  className={`px-3 py-1 rounded-lg font-semibold cursor-pointer transition-colors ${
                    effectiveScope === 'official'
                      ? 'unl-active-tab text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Official Cycles ({completedEditions.length})
                </button>
                <button
                  type="button"
                  onClick={() => setCycleScope('all')}
                  className={`px-3 py-1 rounded-lg font-semibold cursor-pointer transition-colors ${
                    effectiveScope === 'all'
                      ? 'unl-active-tab text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Incl. Simulated ({completedEditions.length + simulatedCycleTrophies.length})
                </button>
              </div>
            ) : (
              <span className="px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                OFFICIAL CYCLES · 2018–2025
              </span>
            )}
          </div>
        </div>

        <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Recharts Pie Chart */}
          <div
            data-testid="champions-pie-chart"
            className="lg:col-span-5 relative h-[280px] flex items-center justify-center rounded-2xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3"
          >
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={championFrequencyData}
                  dataKey="titles"
                  nameKey="teamName"
                  cx="50%"
                  cy="50%"
                  innerRadius={62}
                  outerRadius={104}
                  paddingAngle={4}
                  animationDuration={650}
                  onMouseEnter={(_, index) => {
                    const entry = championFrequencyData[index];
                    if (entry) setHoveredChampionId(entry.teamId);
                  }}
                  onMouseLeave={() => setHoveredChampionId(null)}
                  onClick={(_, index) => {
                    const entry = championFrequencyData[index];
                    if (entry) onSelectNation(entry.teamId);
                  }}
                >
                  {championFrequencyData.map((entry) => {
                    const isFocused = !hoveredChampionId || hoveredChampionId === entry.teamId;
                    return (
                      <Cell
                        key={`slice-${entry.teamId}`}
                        fill={entry.color}
                        fillOpacity={isFocused ? 0.95 : 0.35}
                        stroke={hoveredChampionId === entry.teamId ? '#F5B800' : 'rgba(255,255,255,0.22)'}
                        strokeWidth={hoveredChampionId === entry.teamId ? 3 : 1.5}
                        style={{ cursor: 'pointer', transition: 'fill-opacity 180ms ease' }}
                      />
                    );
                  })}
                </Pie>
                <Tooltip content={<ChampionsPieTooltip />} />
              </PieChart>
            </ResponsiveContainer>

            {/* Center Donut Metric */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <div className="text-[10px] font-mono uppercase tracking-widest text-slate-500 dark:text-slate-400">
                Total Titles
              </div>
              <div className="font-display text-3xl font-extrabold text-slate-900 dark:text-white leading-tight">
                {totalChampionTitles}
              </div>
              <div className="text-[10px] font-mono text-amber-600 dark:text-[#F5B800]">
                {championFrequencyData.length} Nations
              </div>
            </div>
          </div>

          {/* Interactive Nation Dominance Breakdown */}
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-mono uppercase tracking-wider px-1">
              <span>Champion Nation Breakdown</span>
              <span>Titles &amp; Share</span>
            </div>

            <div className="space-y-2.5">
              {championFrequencyData.map((row, idx) => {
                const isActive = hoveredChampionId === row.teamId;
                return (
                  <motion.button
                    key={`dom-${row.teamId}`}
                    type="button"
                    whileHover={{ x: 4 }}
                    onMouseEnter={() => setHoveredChampionId(row.teamId)}
                    onMouseLeave={() => setHoveredChampionId(null)}
                    onClick={() => onSelectNation(row.teamId)}
                    className={`w-full text-left rounded-xl border p-3.5 transition-all cursor-pointer ${
                      isActive
                        ? 'bg-amber-50/70 dark:bg-[#141f46] border-amber-400/70 shadow-md'
                        : 'bg-slate-50 dark:bg-[#0a1024] border-slate-200 dark:border-white/10 hover:border-blue-400 dark:hover:border-sky-400/50'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="w-3 h-3 rounded-full shrink-0 ring-2 ring-white/40"
                          style={{ backgroundColor: row.color }}
                        />
                        <NationalFlag code={row.teamCode} shape="diamond" size="sm" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-slate-900 dark:text-white">
                              {row.teamName}
                            </span>
                            {idx === 0 && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-mono font-bold bg-amber-500/20 text-amber-700 dark:text-[#F5B800] border border-amber-400/35">
                                <Crown className="w-2.5 h-2.5" />
                                <span>Most Dominant</span>
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                            Won in: {row.editions.join(' · ')}
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="font-mono text-sm font-extrabold text-slate-900 dark:text-white">
                          {row.titles} {row.titles === 1 ? 'Title' : 'Titles'}
                        </div>
                        <div className="text-[11px] font-mono font-semibold text-blue-700 dark:text-sky-300">
                          {row.sharePct.toFixed(1)}% share
                        </div>
                      </div>
                    </div>

                    <div className="mt-2.5 h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${row.sharePct}%` }}
                        transition={{ duration: 0.55, ease: 'easeOut' }}
                        className="h-full rounded-full"
                        style={{ backgroundColor: row.color }}
                      />
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Ceremonial Finals Showcase + Embedded Penalty Shootouts */}
      <section
        data-testid="finals-ceremony-showcase"
        className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 overflow-hidden"
      >
        <div className="p-5 border-b border-slate-200 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-500 dark:text-[#F5B800]" />
              <span>Finals Ceremony Spotlight &amp; Shootout Replay</span>
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Select a completed UEFA Nations League Finals showpiece to inspect matchday details and official shootout cards
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {completedEditions.map((ed, idx) => (
              <button
                key={ed.edition}
                type="button"
                onClick={() => setSelectedEditionIdx(idx)}
                className={`px-3 py-1.5 rounded-xl font-mono text-xs font-semibold transition-colors cursor-pointer ${
                  idx === selectedEditionIdx
                    ? 'unl-active-tab text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {ed.edition}
              </button>
            ))}
          </div>
        </div>

        <div className="p-5 sm:p-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={spotlight.edition}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center"
            >
              <div className="lg:col-span-7 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-4">
                  <div className="flex items-center gap-3">
                    <NationalFlag code={spotlight.championCode} shape="diamond" size="lg" />
                    <div>
                      <div className="text-[11px] font-mono uppercase text-emerald-700 dark:text-[#2FC85D] font-bold">
                        Champion
                      </div>
                      <div className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                        {spotlight.champion}
                      </div>
                    </div>
                  </div>

                  <div className="text-center">
                    <div className="font-mono text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
                      {spotlight.finalScore}
                    </div>
                    <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 uppercase">
                      {spotlight.edition} Final{spotlight.finalDate ? ` · ${spotlight.finalDate}` : ''}
                    </div>
                    {spotlight.finalScoreline && (
                      <div className="text-[11px] font-medium text-blue-700 dark:text-sky-300 mt-0.5">
                        {spotlight.finalScoreline}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400">
                        Runner-Up
                      </div>
                      <div className="font-display text-xl font-bold text-slate-800 dark:text-slate-100">
                        {spotlight.runnerUp}
                      </div>
                    </div>
                    <NationalFlag code={spotlight.runnerUpCode} shape="diamond" size="md" />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3">
                    <div className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-blue-600 dark:text-sky-300" />
                      <span>Host Venue</span>
                    </div>
                    <div className="font-semibold text-slate-900 dark:text-white mt-1">
                      {spotlight.finalVenue}
                    </div>
                    <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {spotlight.finalDate ?? spotlight.years} · Att: {spotlight.finalAttendance}
                    </div>
                  </div>

                  <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3">
                    <div className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-amber-500 dark:text-[#F5B800]" />
                      <span>Coach &amp; Captain</span>
                    </div>
                    <div className="font-semibold text-slate-900 dark:text-white mt-1 truncate">
                      {spotlight.winningCoach}
                    </div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                      C: {spotlight.winningCaptain}
                    </div>
                  </div>

                  <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3">
                    <div className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-emerald-600 dark:text-[#2FC85D]" />
                      <span>Tournament Top Scorer</span>
                    </div>
                    <div className="font-semibold text-slate-900 dark:text-white mt-1">
                      {spotlight.topScorer}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                      3rd: {spotlight.thirdPlace} · 4th: {spotlight.fourthPlace}
                    </div>
                  </div>
                </div>

                {/* Final Goalscorers + Final POTM Portraits */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs">
                  <div className="sm:col-span-7 rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3 space-y-2">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Final Goalscorers
                    </div>
                    {(() => {
                      const scorers = parseFinalGoalscorers(spotlight.finalGoalscorers);
                      if (scorers.length === 0) {
                        return (
                          <div className="text-xs font-mono text-slate-500 dark:text-slate-400 py-1">
                            None (0–0 after extra time)
                          </div>
                        );
                      }
                      return (
                        <div className="flex flex-wrap gap-2">
                          {scorers.map((sc) => (
                            <button
                              key={`${spotlight.edition}-${sc.teamCode}-${sc.playerName}-${sc.minute}`}
                              type="button"
                              onClick={() => onSelectNation(sc.teamId)}
                              className="inline-flex items-center gap-2 px-2 py-1 rounded-lg bg-white dark:bg-[#111938] border border-slate-200 dark:border-white/10 hover:border-blue-400 transition-colors cursor-pointer"
                            >
                              <PersonPortrait
                                name={sc.playerName}
                                teamId={sc.teamId}
                                size="xs"
                                shape="circle"
                                roleLabel={sc.minute || 'G'}
                              />
                              <div className="text-left leading-tight">
                                <div className="font-semibold text-slate-900 dark:text-white text-[11px]">
                                  {sc.playerName}
                                </div>
                                <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                                  {sc.teamCode} · {sc.minute}
                                </div>
                              </div>
                            </button>
                          ))}
                        </div>
                      );
                    })()}
                  </div>

                  {spotlight.finalPotm && (
                    <div className="sm:col-span-5 rounded-xl bg-amber-50/70 dark:bg-amber-500/10 border border-amber-400/35 p-3 flex flex-col justify-between space-y-2">
                      <div className="text-[10px] font-mono uppercase tracking-wider text-amber-700 dark:text-[#F5B800] flex items-center gap-1 font-bold">
                        <Star className="w-3.5 h-3.5" />
                        <span>Final POTM</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSelectNation(spotlight.finalPotm!.teamId)}
                        className="flex items-center gap-2.5 text-left group cursor-pointer"
                      >
                        <PersonPortrait
                          name={spotlight.finalPotm.playerName}
                          teamId={spotlight.finalPotm.teamId}
                          size="sm"
                          shape="circle"
                          roleLabel="POTM"
                        />
                        <div className="min-w-0">
                          <div className="font-bold text-sm text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-sky-300 truncate">
                            {spotlight.finalPotm.playerName}
                          </div>
                          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono text-slate-600 dark:text-slate-300">
                            <NationalFlag code={spotlight.finalPotm.teamCode} shape="diamond" size="xs" />
                            <span>{spotlight.finalPotm.teamCode}</span>
                          </div>
                        </div>
                      </button>
                    </div>
                  )}
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {spotlight.note}
                </p>
              </div>

              <div className="lg:col-span-5 flex flex-col items-center justify-center">
                {shootoutData ? (
                  <div className="space-y-2.5 w-full flex flex-col items-center">
                    <PenaltyShootoutCard
                      title={`UEFA NATIONS LEAGUE FINALS · ${spotlight.edition}`}
                      teamACode={shootoutData.teamACode}
                      teamBCode={shootoutData.teamBCode}
                      teamAKicks={shootoutData.teamAKicks}
                      teamBKicks={shootoutData.teamBKicks}
                      teamAScore={shootoutData.teamAScore}
                      teamBScore={shootoutData.teamBScore}
                    />
                    <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 text-center max-w-md">
                      {shootoutData.note}
                    </div>
                  </div>
                ) : (
                  <div className="w-full rounded-2xl border border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-[#0a1024] p-6 text-center space-y-2">
                    <div className="text-xs font-mono uppercase tracking-widest text-blue-700 dark:text-sky-300">
                      90-Minute Regulation Victory
                    </div>
                    <div className="font-display text-3xl font-extrabold text-slate-900 dark:text-white">
                      {spotlight.champion} {spotlight.finalScore} {spotlight.runnerUp}
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-400">
                      Decided in normal time at {spotlight.finalVenue} without a penalty shootout.
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* Editions Timeline & Official Finals Roll of Honour Table */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Award className="w-5 h-5 text-amber-500 dark:text-[#F5B800]" />
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Complete Tournament Editions (2018–19 to 2026–27)
          </h2>
        </div>

        {/* Official Finals Archive Table */}
        <div className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-4 overflow-x-auto">
          <table
            className="w-full text-xs text-left"
            data-testid="finals-roll-of-honour-table"
          >
            <thead className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-white/10">
              <tr>
                <th className="py-2 pr-3">Edition</th>
                <th className="py-2 pr-3">Date</th>
                <th className="py-2 pr-3">Venue</th>
                <th className="py-2 pr-3">Final &amp; Scoreline</th>
                <th className="py-2 pr-3">Winner</th>
                <th className="py-2 pr-3">Winning Captain</th>
                <th className="py-2 pr-3">Goalscorers</th>
                <th className="py-2">Final POTM</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-white/8">
              {completedEditions.map((ed) => {
                const scorers = parseFinalGoalscorers(ed.finalGoalscorers);
                const championTeamId = ed.championCode.toLowerCase();
                return (
                  <tr
                    key={`table-${ed.edition}`}
                    className="hover:bg-slate-50/90 dark:hover:bg-white/[0.03] align-top"
                  >
                    <td className="py-3 pr-3 font-mono font-bold text-blue-700 dark:text-sky-300 whitespace-nowrap">
                      {ed.edition}
                    </td>
                    <td className="py-3 pr-3 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {ed.finalDate ?? ed.years}
                    </td>
                    <td className="py-3 pr-3 text-slate-700 dark:text-slate-300 min-w-[180px]">
                      {ed.finalVenue}
                    </td>
                    <td className="py-3 pr-3 font-semibold text-slate-900 dark:text-white min-w-[200px]">
                      {ed.finalScoreline ?? `${ed.champion} ${ed.finalScore} ${ed.runnerUp}`}
                    </td>
                    <td className="py-3 pr-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onSelectNation(championTeamId)}
                        className="inline-flex items-center gap-1.5 font-bold text-emerald-700 dark:text-[#2FC85D] hover:underline cursor-pointer"
                      >
                        <NationalFlag code={ed.championCode} shape="diamond" size="xs" />
                        <span>{ed.champion}</span>
                      </button>
                    </td>
                    <td className="py-3 pr-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onSelectNation(championTeamId)}
                        className="inline-flex items-center gap-2 font-semibold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-sky-300 hover:underline cursor-pointer"
                      >
                        <PersonPortrait
                          name={ed.winningCaptain}
                          teamId={championTeamId}
                          size="xs"
                          shape="circle"
                          isCaptain
                          roleLabel="C"
                        />
                        <span>{ed.winningCaptain}</span>
                      </button>
                    </td>
                    <td className="py-3 pr-3 min-w-[230px]">
                      {scorers.length === 0 ? (
                        <span className="font-mono text-slate-500 dark:text-slate-400">None</span>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {scorers.map((sc) => (
                            <button
                              key={`tbl-${ed.edition}-${sc.teamCode}-${sc.playerName}-${sc.minute}`}
                              type="button"
                              onClick={() => onSelectNation(sc.teamId)}
                              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 hover:border-blue-400 text-[11px] cursor-pointer"
                            >
                              <PersonPortrait
                                name={sc.playerName}
                                teamId={sc.teamId}
                                size="xs"
                                shape="circle"
                                roleLabel={sc.minute || 'G'}
                              />
                              <span className="font-medium text-slate-900 dark:text-white">
                                {sc.teamCode}: {sc.playerName} ({sc.minute})
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="py-3 whitespace-nowrap">
                      {ed.finalPotm ? (
                        <button
                          type="button"
                          onClick={() => onSelectNation(ed.finalPotm!.teamId)}
                          className="inline-flex items-center gap-2 font-semibold text-amber-700 dark:text-[#F5B800] hover:underline cursor-pointer"
                        >
                          <PersonPortrait
                            name={ed.finalPotm.playerName}
                            teamId={ed.finalPotm.teamId}
                            size="xs"
                            shape="circle"
                            roleLabel="POTM"
                          />
                          <span>
                            {ed.finalPotm.playerName} ({ed.finalPotm.teamCode})
                          </span>
                        </button>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {HISTORICAL_EDITIONS.map((ed) => {
            const scorers = parseFinalGoalscorers(ed.finalGoalscorers);
            const championTeamId = ed.championCode.toLowerCase();
            return (
              <div
                key={ed.edition}
                className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-5 space-y-4"
              >
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-3">
                  <div>
                    <div className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                      {ed.edition}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {ed.finalDate ?? ed.years} · Host: {ed.finalsHost}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <NationalFlag code={ed.championCode} shape="diamond" size="lg" />
                    <div className="text-right">
                      <div className="text-xs text-slate-500 dark:text-slate-400">Champion</div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white">{ed.champion}</div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Final &amp; Scoreline: </span>
                    <span className="font-mono text-slate-900 dark:text-white font-semibold">
                      {ed.finalScoreline ?? ed.finalScore}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Venue: </span>
                    <span className="text-slate-800 dark:text-slate-200">{ed.finalVenue}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Winning Coach: </span>
                    <span className="text-slate-800 dark:text-slate-200">{ed.winningCoach}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-slate-500 dark:text-slate-400 shrink-0">Winning Captain:</span>
                    {ed.status === 'completed' ? (
                      <button
                        type="button"
                        onClick={() => onSelectNation(championTeamId)}
                        className="inline-flex items-center gap-1.5 font-semibold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-sky-300 hover:underline cursor-pointer min-w-0"
                      >
                        <PersonPortrait
                          name={ed.winningCaptain}
                          teamId={championTeamId}
                          size="xs"
                          shape="circle"
                          isCaptain
                          roleLabel="C"
                        />
                        <span className="truncate">{ed.winningCaptain}</span>
                      </button>
                    ) : (
                      <span className="text-slate-800 dark:text-slate-200">{ed.winningCaptain}</span>
                    )}
                  </div>
                </div>

                {(ed.finalPotm || ed.status === 'completed') && (
                  <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3 space-y-2 text-xs">
                    {ed.finalPotm && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono uppercase text-amber-600 dark:text-[#F5B800] font-bold">
                          Final POTM
                        </span>
                        <button
                          type="button"
                          onClick={() => onSelectNation(ed.finalPotm!.teamId)}
                          className="inline-flex items-center gap-2 font-semibold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-sky-300 cursor-pointer"
                        >
                          <PersonPortrait
                            name={ed.finalPotm.playerName}
                            teamId={ed.finalPotm.teamId}
                            size="xs"
                            shape="circle"
                            roleLabel="POTM"
                          />
                          <span>
                            {ed.finalPotm.playerName} ({ed.finalPotm.teamCode})
                          </span>
                        </button>
                      </div>
                    )}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-200 dark:border-white/8">
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 mr-1">
                        Goalscorers:
                      </span>
                      {scorers.length === 0 ? (
                        <span className="font-mono text-slate-500 dark:text-slate-400">None</span>
                      ) : (
                        scorers.map((sc) => (
                          <button
                            key={`card-${ed.edition}-${sc.teamCode}-${sc.playerName}-${sc.minute}`}
                            type="button"
                            onClick={() => onSelectNation(sc.teamId)}
                            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-white dark:bg-[#111938] border border-slate-200 dark:border-white/10 text-[11px] cursor-pointer"
                          >
                            <PersonPortrait
                              name={sc.playerName}
                              teamId={sc.teamId}
                              size="xs"
                              shape="circle"
                            />
                            <span className="font-medium text-slate-900 dark:text-white">
                              {sc.playerName} ({sc.minute})
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3 text-xs pt-2 border-t border-slate-200 dark:border-white/8 text-slate-600 dark:text-slate-300">
                  <span>2nd: {ed.runnerUp}</span>
                  <span>·</span>
                  <span>3rd: {ed.thirdPlace}</span>
                  <span>·</span>
                  <span>4th: {ed.fourthPlace}</span>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{ed.note}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Classic Rivalries Archive */}
      <section className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 overflow-hidden">
        <div className="p-5 border-b border-slate-200 dark:border-white/10 flex items-center gap-2">
          <Swords className="w-5 h-5 text-blue-600 dark:text-sky-300" />
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Historic Nations League Rivalries
          </h2>
        </div>
        <div className="p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {INTERNATIONAL_RIVALRIES.map((riv) => {
            const a = TEAM_BY_ID.get(riv.teamAId);
            const b = TEAM_BY_ID.get(riv.teamBId);
            if (!a || !b) return null;
            return (
              <div
                key={riv.id}
                className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-4 space-y-2.5 text-xs"
              >
                <div className="font-bold text-sm text-slate-900 dark:text-white">{riv.title}</div>
                <div className="flex items-center justify-between text-slate-800 dark:text-slate-200">
                  <button
                    type="button"
                    onClick={() => onSelectNation(a.id)}
                    className="inline-flex items-center gap-2 hover:text-blue-600 dark:hover:text-sky-300 cursor-pointer font-medium"
                  >
                    <NationalFlag code={a.code} size="sm" />
                    <span>{a.code} ({riv.teamAWins}W)</span>
                  </button>
                  <span className="font-mono text-slate-500 dark:text-slate-400">{riv.draws}D</span>
                  <button
                    type="button"
                    onClick={() => onSelectNation(b.id)}
                    className="inline-flex items-center gap-2 hover:text-blue-600 dark:hover:text-sky-300 cursor-pointer font-medium"
                  >
                    <span>({riv.teamBWins}W) {b.code}</span>
                    <NationalFlag code={b.code} size="sm" />
                  </button>
                </div>
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed">{riv.summary}</p>
              </div>
            );
          })}
        </div>
        <MosaicRibbonBar heightClass="h-1.5" />
      </section>
    </div>
  );
};
