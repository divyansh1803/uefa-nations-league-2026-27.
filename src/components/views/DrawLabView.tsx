import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { CloudRain, Cpu, Dices, MapPin, RefreshCw, Shuffle, Target } from 'lucide-react';
import { GroupId, LeagueId, NationalTeam } from '../../types/competition';
import { computeMatchProbabilities, createSeededRng } from '../../engine/simulationEngine';
import { NationalFlag } from '../shared/NationalFlag';
import { LeagueDiamondBadge, MosaicRibbonBar } from '../shared/NationsBrand';
import { TacticalRadarChart } from '../shared/TacticalCharts';

interface DrawLabViewProps {
  teams: NationalTeam[];
  onSelectNation: (teamId: string) => void;
}

const LEAGUES: Array<{ league: LeagueId; groups: GroupId[] }> = [
  { league: 'A', groups: ['A1', 'A2', 'A3', 'A4'] },
  { league: 'B', groups: ['B1', 'B2', 'B3', 'B4'] },
  { league: 'C', groups: ['C1', 'C2', 'C3', 'C4'] },
  { league: 'D', groups: ['D1', 'D2'] },
];

export const DrawLabView: React.FC<DrawLabViewProps> = ({ teams, onSelectNation }) => {
  const [customSeed, setCustomSeed] = useState<number | null>(null);
  const [homeId, setHomeId] = useState('esp');
  const [awayId, setAwayId] = useState('fra');
  const [neutralVenue, setNeutralVenue] = useState(false);
  const [weatherFactor, setWeatherFactor] = useState<'clear' | 'rain' | 'wind'>('clear');

  // Official vs Seeded Pot Custom Draw
  const groupAllocations = useMemo(() => {
    const map: Record<string, NationalTeam[]> = {};
    if (customSeed === null) {
      for (const { groups } of LEAGUES) {
        for (const gid of groups) {
          map[gid] = teams.filter((t) => t.group === gid);
        }
      }
      return map;
    }

    const rng = createSeededRng(customSeed);
    for (const { league, groups } of LEAGUES) {
      const pool = [...teams.filter((t) => t.league === league)].sort((a, b) => a.unlRank - b.unlRank);
      const potSize = groups.length;
      for (const gid of groups) map[gid] = [];
      for (let pot = 0; pot < Math.ceil(pool.length / potSize); pot++) {
        const chunk = pool.slice(pot * potSize, (pot + 1) * potSize);
        for (let i = chunk.length - 1; i > 0; i--) {
          const j = Math.floor(rng() * (i + 1));
          [chunk[i], chunk[j]] = [chunk[j], chunk[i]];
        }
        chunk.forEach((team, idx) => {
          if (groups[idx]) map[groups[idx]].push(team);
        });
      }
    }
    return map;
  }, [teams, customSeed]);

  const homeTeam = teams.find((t) => t.id === homeId) ?? teams[0];
  const awayTeam = teams.find((t) => t.id === awayId) ?? teams[1];

  const baseProbs = computeMatchProbabilities(homeTeam, awayTeam, neutralVenue);
  const weatherMod =
    weatherFactor === 'rain' ? 0.91 : weatherFactor === 'wind' ? 0.94 : 1.0;
  const adjHomeXg = Number((baseProbs.expectedHomeGoals * weatherMod).toFixed(2));
  const adjAwayXg = Number((baseProbs.expectedAwayGoals * weatherMod).toFixed(2));

  return (
    <div className="space-y-6">
      {/* Official Draw & Simulator */}
      <section className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 overflow-hidden">
        <div className="p-5 border-b border-slate-200 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <span className="w-10 h-10 rounded-xl bg-indigo-500/15 border border-indigo-400/35 flex items-center justify-center shrink-0 mt-0.5">
              <Dices className="w-5 h-5 text-indigo-600 dark:text-indigo-300" />
            </span>
            <div>
              <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
                Draw Simulator &amp; AI Football Lab
              </h1>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Switch between the official 2026–27 UEFA Nations League draw and custom pot-seeded group simulations
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setCustomSeed((s) => (s === null ? 202601 : s + 13))}
              className="unl-active-tab inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Run Seeded Pot Draw</span>
            </button>
            {customSeed !== null && (
              <button
                type="button"
                onClick={() => setCustomSeed(null)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/15 text-xs font-medium text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Restore Official 2026/27 Draw</span>
              </button>
            )}
          </div>
        </div>

        <div className="p-5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
          {LEAGUES.map(({ league, groups }) => (
            <div key={league} className="space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-white/10">
                <LeagueDiamondBadge league={league} size="sm" />
                <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  {customSeed === null ? 'Official' : `Seed #${customSeed}`}
                </span>
              </div>

              {groups.map((gid) => (
                <div key={gid} className="space-y-1.5">
                  <div className="text-[11px] font-display font-bold text-slate-600 dark:text-slate-300 text-center">
                    GROUP {gid.slice(1)}
                  </div>
                  <div className="flex items-center justify-between gap-1 px-2.5 py-2 rounded-lg bg-slate-100 dark:bg-white/[0.94] border border-slate-200 dark:border-transparent">
                    {(groupAllocations[gid] ?? []).map((t, idx) => (
                      <motion.button
                        key={`${gid}-${t.id}-${customSeed ?? 'official'}`}
                        type="button"
                        initial={{ opacity: 0, scale: 0.72, rotate: -10 }}
                        animate={{ opacity: 1, scale: 1, rotate: 0 }}
                        whileHover={{ scale: 1.12 }}
                        transition={{ duration: 0.22, delay: idx * 0.04 }}
                        onClick={() => onSelectNation(t.id)}
                        title={t.name}
                        className="cursor-pointer"
                      >
                        <NationalFlag code={t.code} shape="diamond" size="md" />
                      </motion.button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
        <MosaicRibbonBar heightClass="h-1.5" />
      </section>

      {/* AI Football Match Lab */}
      <section className="unl-glass rounded-2xl border border-sky-400/25 p-5 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Cpu className="w-5 h-5 text-sky-600 dark:text-sky-300" />
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Explainable Match Outcome Lab (Elo + Venue + Weather)
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Inspect win/draw/loss probabilities, expected goals, and 6-axis tactical balance for any international pairing
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              aria-label="Select home nation"
              value={homeId}
              onChange={(e) => setHomeId(e.target.value)}
              className="bg-white dark:bg-[#0a1024] border border-slate-200 dark:border-white/15 rounded-lg px-3 py-2 text-slate-900 dark:text-white"
            >
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.group})
                </option>
              ))}
            </select>
            <span className="text-slate-500 dark:text-slate-400 font-mono">vs</span>
            <select
              aria-label="Select away nation"
              value={awayId}
              onChange={(e) => setAwayId(e.target.value)}
              className="bg-white dark:bg-[#0a1024] border border-slate-200 dark:border-white/15 rounded-lg px-3 py-2 text-slate-900 dark:text-white"
            >
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.group})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-6 space-y-4">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <button
                type="button"
                onClick={() => setNeutralVenue((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border cursor-pointer ${
                  neutralVenue
                    ? 'bg-sky-500/15 border-sky-500 text-sky-900 dark:text-white font-semibold'
                    : 'bg-slate-100 dark:bg-[#0a1024] border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-300'
                }`}
              >
                <MapPin className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                <span>Venue: {neutralVenue ? 'Neutral Final Host (0 Elo boost)' : `${homeTeam.name} Home (+48 Elo)`}</span>
              </button>

              <div className="inline-flex items-center gap-1.5 bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/15 rounded-lg p-1">
                <CloudRain className="w-3.5 h-3.5 text-sky-600 dark:text-sky-300 ml-1.5" />
                {(['clear', 'rain', 'wind'] as const).map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setWeatherFactor(w)}
                    className={`px-2.5 py-1 rounded text-xs capitalize cursor-pointer ${
                      weatherFactor === w ? 'bg-sky-500 text-white font-semibold' : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {w}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-4 space-y-3">
              <div className="flex items-center justify-between text-sm font-semibold">
                <span className="inline-flex items-center gap-2 text-slate-900 dark:text-white">
                  <NationalFlag code={homeTeam.code} shape="diamond" size="md" />
                  <span>{homeTeam.name}</span>
                </span>
                <span className="font-mono text-slate-500 dark:text-slate-400">Elo {homeTeam.eloRating} vs {awayTeam.eloRating}</span>
                <span className="inline-flex items-center gap-2 text-slate-900 dark:text-white">
                  <span>{awayTeam.name}</span>
                  <NationalFlag code={awayTeam.code} shape="diamond" size="md" />
                </span>
              </div>

              <div className="h-3 bg-slate-200 dark:bg-[#141d3c] rounded-full overflow-hidden flex">
                <motion.div
                  key={`prob-${homeTeam.id}-${awayTeam.id}-${neutralVenue}`}
                  className="bg-[#2B8CE5] origin-left"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.35 }}
                  style={{ width: `${baseProbs.homeWinPct}%` }}
                />
                <div style={{ width: `${baseProbs.drawPct}%` }} className="bg-slate-500" />
                <motion.div
                  key={`prob-away-${homeTeam.id}-${awayTeam.id}-${neutralVenue}`}
                  className="bg-[#F5B800] origin-right"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.35 }}
                  style={{ width: `${baseProbs.awayWinPct}%` }}
                />
              </div>

              <div className="flex justify-between font-mono tabular-nums text-xs">
                <span className="text-sky-700 dark:text-sky-300 font-semibold">{homeTeam.code} Win {baseProbs.homeWinPct}%</span>
                <span className="text-slate-600 dark:text-slate-300">Draw {baseProbs.drawPct}%</span>
                <span className="text-amber-700 dark:text-[#F5B800] font-semibold">{awayTeam.code} Win {baseProbs.awayWinPct}%</span>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-200 dark:border-white/10 font-mono tabular-nums text-xs">
                <div>
                  <div className="text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
                    <Target className="w-3 h-3 text-sky-500" />
                    <span>Weather-Adjusted xG ({homeTeam.code})</span>
                  </div>
                  <div className="text-lg font-bold text-slate-900 dark:text-white">{adjHomeXg}</div>
                </div>
                <div className="text-right">
                  <div className="text-slate-500 dark:text-slate-400 inline-flex items-center justify-end gap-1">
                    <Target className="w-3 h-3 text-amber-500" />
                    <span>Weather-Adjusted xG ({awayTeam.code})</span>
                  </div>
                  <div className="text-lg font-bold text-slate-900 dark:text-white">{adjAwayXg}</div>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <TacticalRadarChart primaryTeam={homeTeam} secondaryTeam={awayTeam} />
          </div>
        </div>
      </section>
    </div>
  );
};
