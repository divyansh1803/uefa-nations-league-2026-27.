import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Award, Calendar, MapPin, Sparkles, Star, Trophy } from 'lucide-react';
import { NationalTeam, SimulatedCycleTrophy } from '../../types/competition';
import { HISTORICAL_EDITIONS } from '../../data/history';
import { HISTORICAL_UNL_FINALS_POTM } from '../../data/potmAwardsData';
import {
  OFFICIAL_TROPHY_IMAGE,
  POTF_TROPHY_IMAGE,
  POTM_TROPHY_IMAGE,
} from '../../data/teamPhotos';
import { getNationalTeamColors } from '../../data/nationalTeamColors';
import { NationalFlag } from '../shared/NationalFlag';
import { UefaPlayerOfTheFinalsLowerThird } from '../shared/UefaBroadcastSuite';

interface CabinetItem {
  id: string;
  category: 'champion' | 'potf' | 'potm';
  title: string;
  edition: string;
  winnerLabel: string;
  venue: string;
  dateLabel: string;
  scoreline: string;
  statsSummary: string;
  image: string;
  accentColor: string;
  isSimulated: boolean;
}

interface TrophyCabinet3DProps {
  team: NationalTeam;
  simulatedCycleTrophies?: SimulatedCycleTrophy[];
  onSimulateCycle?: () => void;
}

export const TrophyCabinet3D: React.FC<TrophyCabinet3DProps> = ({
  team,
  simulatedCycleTrophies = [],
  onSimulateCycle,
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const tc = getNationalTeamColors(team.id);

  const cabinetItems = useMemo<CabinetItem[]>(() => {
    const items: CabinetItem[] = [];

    // 1. Official UEFA Nations League Champion Trophies
    HISTORICAL_EDITIONS.filter(
      (ed) => ed.status === 'completed' && ed.championCode.toLowerCase() === team.id.toLowerCase()
    ).forEach((ed) => {
      items.push({
        id: `champ-${ed.edition}`,
        category: 'champion',
        title: 'UEFA Nations League Trophy',
        edition: `${ed.edition} (${ed.finalsHost})`,
        winnerLabel: `${team.name} Champions`,
        venue: ed.finalVenue,
        dateLabel: ed.finalDate ?? ed.years,
        scoreline: ed.finalScoreline ?? `${ed.champion} ${ed.finalScore} ${ed.runnerUp}`,
        statsSummary: `${ed.finalGoalscorers ?? 'Clean-sheet triumph'} · Runner-up: ${ed.runnerUp}`,
        image: OFFICIAL_TROPHY_IMAGE,
        accentColor: '#F5B800',
        isSimulated: false,
      });
    });

    // 2. Simulated Cycle Champion Trophies
    simulatedCycleTrophies
      .filter((s) => s.winnerId === team.id)
      .forEach((sim) => {
        items.push({
          id: `sim-champ-${sim.id}`,
          category: 'champion',
          title: 'UNL Cycle Champion (Simulated)',
          edition: sim.edition,
          winnerLabel: `${sim.winnerName} · Cycle #${sim.cycleNumber}`,
          venue: sim.venue,
          dateLabel: sim.dateLabel,
          scoreline: sim.finalScoreline,
          statsSummary: `${sim.shootoutSummary} · Final POTM: ${sim.finalPotmName}`,
          image: OFFICIAL_TROPHY_IMAGE,
          accentColor: '#38BDF8',
          isSimulated: true,
        });
      });

    // 3. Player of the Finals Awards (2019–2025)
    HISTORICAL_UNL_FINALS_POTM.filter((p) => p.teamId === team.id).forEach((potf) => {
      items.push({
        id: `potf-${potf.id}`,
        category: 'potf',
        title: potf.awardTitle,
        edition: potf.editionLabel,
        winnerLabel: potf.playerName,
        venue: potf.finalVenue,
        dateLabel: potf.finalDate,
        scoreline: potf.finalScore,
        statsSummary: potf.performanceNotes,
        image: POTF_TROPHY_IMAGE,
        accentColor: '#22B14C',
        isSimulated: false,
      });
    });

    // 4. Official Final Player of the Match Awards
    HISTORICAL_EDITIONS.filter(
      (ed) => ed.status === 'completed' && ed.finalPotm?.teamId === team.id
    ).forEach((ed) => {
      items.push({
        id: `fpotm-${ed.edition}`,
        category: 'potm',
        title: 'Final Player of the Match',
        edition: `${ed.edition} Final`,
        winnerLabel: ed.finalPotm!.playerName,
        venue: ed.finalVenue,
        dateLabel: ed.finalDate ?? ed.years,
        scoreline: ed.finalScoreline ?? ed.finalScore,
        statsSummary: `Awarded Final POTM in ${ed.finalScoreline ?? ed.finalScore}`,
        image: POTM_TROPHY_IMAGE,
        accentColor: '#38BDF8',
        isSimulated: false,
      });
    });

    return items;
  }, [team.id, team.name, simulatedCycleTrophies]);

  const activeDetail =
    cabinetItems.find((item) => item.id === hoveredId) ?? cabinetItems[0] ?? null;

  return (
    <section
      data-testid="nations-3d-trophy-cabinet"
      className="relative rounded-2xl overflow-hidden border border-amber-400/30 bg-gradient-to-b from-[#0a122a] via-[#101a3c] to-[#060b1c] text-white p-5 space-y-4 shadow-2xl"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3.5">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center border border-amber-300/40 bg-amber-400/15"
            style={{ boxShadow: `0 0 22px ${tc.accent}44` }}
          >
            <Trophy className="w-5 h-5 text-[#F5B800]" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <NationalFlag code={team.code} shape="diamond" size="xs" />
              <h3 className="font-display text-xl font-black uppercase tracking-wide text-white">
                {team.name} · 3D Trophy Cabinet
              </h3>
              <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-amber-400/15 border border-amber-400/35 text-amber-200 font-bold">
                {cabinetItems.length} {cabinetItems.length === 1 ? 'HONOUR' : 'HONOURS'}
              </span>
            </div>
            <p className="text-xs text-slate-300">
              Interactive 3D showcase of Nations League Champion trophies, Player of the Finals silverware, and Final POTM awards (hover any trophy for match stats)
            </p>
          </div>
        </div>

        {onSimulateCycle && (
          <button
            type="button"
            onClick={onSimulateCycle}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer shadow"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Simulate New Title Run</span>
          </button>
        )}
      </div>

      {/* 3D Perspective Cabinet Showcase */}
      {cabinetItems.length > 0 ? (
        <div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 py-2"
          style={{ perspective: '1200px' }}
        >
          {cabinetItems.map((item, idx) => {
            const isHovered = hoveredId === item.id;
            return (
              <motion.div
                key={item.id}
                onMouseEnter={() => setHoveredId(item.id)}
                onFocus={() => setHoveredId(item.id)}
                tabIndex={0}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                whileHover={{
                  y: -8,
                  rotateX: 6,
                  rotateY: idx % 2 === 0 ? -6 : 6,
                  scale: 1.03,
                }}
                style={{ transformStyle: 'preserve-3d' }}
                className={`group relative rounded-2xl border p-4 cursor-pointer transition-all outline-none ${
                  isHovered
                    ? 'border-amber-300/75 bg-gradient-to-b from-[#172554] to-[#0a1128] shadow-[0_20px_40px_-14px_rgba(245,184,0,0.45)]'
                    : 'border-white/15 bg-gradient-to-b from-white/[0.08] to-white/[0.02] hover:border-amber-300/55'
                }`}
              >
                {/* Glass Spotlight Cone */}
                <div
                  className="pointer-events-none absolute inset-x-6 top-0 h-20 opacity-45 blur-xl"
                  style={{
                    background: `radial-gradient(circle at 50% 0%, ${item.accentColor}, transparent 75%)`,
                  }}
                />

                {/* Top Category Tag */}
                <div className="relative flex items-center justify-between gap-1 text-[9px] font-mono font-bold uppercase tracking-wider mb-3">
                  <span
                    className="px-2 py-0.5 rounded border"
                    style={{
                      borderColor: `${item.accentColor}66`,
                      backgroundColor: `${item.accentColor}20`,
                      color: item.accentColor,
                    }}
                  >
                    {item.category === 'champion'
                      ? 'Champion'
                      : item.category === 'potf'
                      ? 'Player of Finals'
                      : 'Final POTM'}
                  </span>
                  <span className="text-slate-300">{item.edition}</span>
                </div>

                {/* 3D Elevated Trophy Visual */}
                <div className="relative mx-auto w-28 h-36 flex items-center justify-center">
                  <div
                    className="w-24 h-32 rounded-xl overflow-hidden border border-white/25 bg-[#070d20] shadow-2xl transition-transform duration-300 group-hover:scale-105"
                    style={{
                      boxShadow: `0 14px 28px -8px ${item.accentColor}66`,
                      transform: 'translateZ(24px)',
                    }}
                  >
                    <img
                      src={item.image}
                      alt={`${item.title} — ${item.winnerLabel}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-center"
                    />
                  </div>
                </div>

                {/* 3D Metallic Pedestal */}
                <div className="relative mx-auto mt-1 w-32 h-3 rounded-t-lg bg-gradient-to-r from-slate-700 via-amber-200/80 to-slate-700 shadow-inner" />
                <div className="relative mx-auto w-36 h-2 rounded-b-md bg-gradient-to-r from-[#1e293b] via-[#475569] to-[#1e293b]" />

                {/* Plaque */}
                <div className="mt-3 text-center space-y-0.5">
                  <div className="text-xs font-extrabold text-white truncate">{item.winnerLabel}</div>
                  <div className="text-[10px] font-mono text-amber-300 truncate">{item.scoreline}</div>
                  <div className="text-[10px] text-slate-400 truncate">{item.venue}</div>
                </div>
              </motion.div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-white/20 bg-white/[0.03] p-6 text-center space-y-2">
          <Award className="w-8 h-8 text-slate-400 mx-auto" />
          <div className="text-sm font-bold text-white">
            {team.name} — Awaiting Maiden UEFA Nations League Silverware
          </div>
          <p className="text-xs text-slate-300 max-w-lg mx-auto">
            {team.name} ({team.allTimeUnlRecord}) has not yet claimed a Finals Trophy or Player of the Finals award.
            Select Portugal, France, or Spain to inspect existing official silverware, or simulate a new tournament cycle.
          </p>
        </div>
      )}

      {/* Hover / Active Trophy Inspection Drawer */}
      {activeDetail && (
        <div
          data-testid="trophy-cabinet-detail-bar"
          className="rounded-xl bg-white/[0.05] border border-white/15 p-4 space-y-4"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <div className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-[#F5B800] font-bold">
                <Star className="w-3.5 h-3.5" />
                <span>
                  {activeDetail.title} · {activeDetail.edition}
                  {activeDetail.isSimulated ? ' (Simulated Cycle)' : ''}
                </span>
              </div>
              <div className="text-sm font-bold text-white">
                {activeDetail.winnerLabel} — {activeDetail.scoreline}
              </div>
              <p className="text-xs text-slate-300">{activeDetail.statsSummary}</p>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-[11px] font-mono text-slate-300 shrink-0">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-sky-300" />
                <span>{activeDetail.dateLabel}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-emerald-300" />
                <span>{activeDetail.venue}</span>
              </span>
            </div>
          </div>

          {activeDetail.category === 'potf' && (
            <UefaPlayerOfTheFinalsLowerThird
              playerName={activeDetail.winnerLabel}
              team={team}
              awardLabel="PLAYER OF THE FINALS"
            />
          )}
        </div>
      )}
    </section>
  );
};
