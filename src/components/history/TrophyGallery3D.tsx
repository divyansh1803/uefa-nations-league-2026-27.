import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Award, MapPin, Sparkles } from 'lucide-react';
import { HISTORICAL_EDITIONS } from '../../data/history';
import { getNationalTeamColors } from '../../data/nationalTeamColors';
import { TEAM_BY_ID } from '../../data/nationalTeams';
import {
  OFFICIAL_TROPHY_IMAGE,
  POTF_BUSQUETS_IMAGE,
  POTF_MENDES_IMAGE,
  POTF_TROPHY_IMAGE,
  POTM_TROPHY_IMAGE,
  TOP_SCORER_TROPHY_IMAGE,
  TOTT_2019_IMAGE,
} from '../../data/teamPhotos';
import { SimulatedCycleTrophy } from '../../types/competition';
import { NationalFlag } from '../shared/NationalFlag';
import { MosaicRibbonBar } from '../shared/NationsBrand';
import { UefaPlayerOfTheFinalsLowerThird } from '../shared/UefaBroadcastSuite';

interface TrophyGalleryItem {
  id: string;
  category: 'Champion Trophy' | 'Player of the Finals' | 'Golden Top Scorer' | 'Match POTM';
  editionHost: string;
  officialAwardTitle: string;
  winner: string;
  teamId: string;
  teamCode: string;
  finalMatchVenue: string;
  performanceNotes: string;
  image: string;
  secondaryImage?: string;
  accentColor: string;
  isSimulated?: boolean;
}

const POTF_HISTORY_ROWS: TrophyGalleryItem[] = [
  {
    id: 'potf-2019',
    category: 'Player of the Finals',
    editionHost: '2019 · Portugal',
    officialAwardTitle: 'Player of the Tournament (Player of the Finals)',
    winner: 'Bernardo Silva (Portugal)',
    teamId: 'por',
    teamCode: 'POR',
    finalMatchVenue: 'Portugal 1–0 Netherlands · 9 June 2019 · Estádio do Dragão, Porto',
    performanceNotes:
      "Played all 90' in the Final; assisted Gonçalo Guedes's 60th-minute match-winning goal.",
    image: POTF_TROPHY_IMAGE,
    secondaryImage: TOTT_2019_IMAGE,
    accentColor: '#00a859',
  },
  {
    id: 'potf-2021',
    category: 'Player of the Finals',
    editionHost: '2021 · Italy',
    officialAwardTitle: 'Hisense Player of the Finals',
    winner: 'Sergio Busquets (Spain captain)',
    teamId: 'esp',
    teamCode: 'ESP',
    finalMatchVenue: 'Spain 1–2 France · 10 October 2021 · San Siro, Milan',
    performanceNotes:
      "Played all 90' in the Final; assisted Mikel Oyarzabal's 64th-minute opening goal; sole winner from a runner-up side.",
    image: POTF_BUSQUETS_IMAGE,
    secondaryImage: POTF_TROPHY_IMAGE,
    accentColor: '#e62429',
  },
  {
    id: 'potf-2023',
    category: 'Player of the Finals',
    editionHost: '2023 · Netherlands',
    officialAwardTitle: 'Player of the Finals',
    winner: 'Rodri (Spain)',
    teamId: 'esp',
    teamCode: 'ESP',
    finalMatchVenue: 'Croatia 0–0 Spain (a.e.t.; 4–5 pens) · 18 June 2023 · De Kuip, Rotterdam',
    performanceNotes:
      "Played all 120' in the extra-time Final; converted his penalty in the 5–4 shoot-out victory.",
    image: POTF_TROPHY_IMAGE,
    accentColor: '#f5b800',
  },
  {
    id: 'potf-2025',
    category: 'Player of the Finals',
    editionHost: '2025 · Germany',
    officialAwardTitle: 'Player of the Finals',
    winner: 'Nuno Mendes (Portugal)',
    teamId: 'por',
    teamCode: 'POR',
    finalMatchVenue: 'Portugal 2–2 Spain (a.e.t.; 5–3 pens) · 8 June 2025 · Munich Football Arena, Munich',
    performanceNotes:
      "Played all 120' in the extra-time Final; scored Portugal's 26th-minute equalizer, converted his shoot-out penalty, and won Final POTM.",
    image: POTF_TROPHY_IMAGE,
    secondaryImage: POTF_MENDES_IMAGE,
    accentColor: '#2fc85d',
  },
];

export const TrophyGallery3D: React.FC<{
  onSelectNation: (teamId: string) => void;
  simulatedCycleTrophies?: SimulatedCycleTrophy[];
}> = ({ onSelectNation, simulatedCycleTrophies = [] }) => {
  const [filter, setFilter] = useState<'ALL' | TrophyGalleryItem['category']>('ALL');

  const galleryItems = useMemo<TrophyGalleryItem[]>(() => {
    const championTrophies: TrophyGalleryItem[] = HISTORICAL_EDITIONS.filter(
      (ed) => ed.status === 'completed'
    ).map((ed) => {
      const teamId = ed.championCode.toLowerCase();
      return {
        id: `champ-${ed.edition}`,
        category: 'Champion Trophy',
        editionHost: `${ed.edition} · ${ed.finalsHost}`,
        officialAwardTitle: 'UEFA Nations League Sterling Spiral Trophy',
        winner: `${ed.champion} (${ed.winningCaptain})`,
        teamId,
        teamCode: ed.championCode,
        finalMatchVenue: `${ed.finalScoreline ?? `${ed.champion} ${ed.finalScore} ${ed.runnerUp}`} · ${ed.finalDate ?? ed.years} · ${ed.finalVenue}`,
        performanceNotes: `Winning coach: ${ed.winningCoach} · Attendance: ${ed.finalAttendance} · ${ed.note}`,
        image: OFFICIAL_TROPHY_IMAGE,
        accentColor: getNationalTeamColors(teamId).accent,
      };
    });

    const simulatedTrophies: TrophyGalleryItem[] = simulatedCycleTrophies.map((sim) => ({
      id: `sim-champ-${sim.id}`,
      category: 'Champion Trophy',
      editionHost: `${sim.edition} · Simulated Finals`,
      officialAwardTitle: 'UEFA Nations League Trophy (Simulated)',
      winner: sim.winnerName,
      teamId: sim.winnerId,
      teamCode: sim.winnerCode,
      finalMatchVenue: `${sim.finalScoreline} vs ${sim.runnerUpName} · ${sim.dateLabel} · ${sim.venue}`,
      performanceNotes: `${sim.shootoutSummary} · Final POTM: ${sim.finalPotmName}`,
      image: OFFICIAL_TROPHY_IMAGE,
      accentColor: getNationalTeamColors(sim.winnerId).accent,
      isSimulated: true,
    }));

    const specialAwards: TrophyGalleryItem[] = [
      {
        id: 'special-top-scorer',
        category: 'Golden Top Scorer',
        editionHost: 'Finals Golden Boot · Alipay+',
        officialAwardTitle: 'Top Scorer Presented by Alipay+ Trophy',
        winner: 'Finals Golden Striker Award',
        teamId: 'por',
        teamCode: 'POR',
        finalMatchVenue: 'Awarded to the leading scorer of the UEFA Nations League Finals phase',
        performanceNotes:
          'Sculpted golden silhouette kicking a faceted football over a wave base; honored across UEFA Nations League Finals since Alipay+ sponsorship.',
        image: TOP_SCORER_TROPHY_IMAGE,
        accentColor: '#f5b800',
      },
      {
        id: 'special-potm-carlsberg',
        category: 'Match POTM',
        editionHost: '2025 Finals · Carlsberg',
        officialAwardTitle: 'UEFA Nations League Player of the Match Trophy',
        winner: 'Official Matchday POTM Sculpture',
        teamId: 'esp',
        teamCode: 'ESP',
        finalMatchVenue: 'Presented pitchside after every Semi-Final, 3rd-Place & Final match',
        performanceNotes:
          'Curled brushed-steel spiral prism wrapping the UEFA Nations League mosaic ribbon palette around the match award inscription.',
        image: POTM_TROPHY_IMAGE,
        accentColor: '#38bdf8',
      },
    ];

    return [...championTrophies, ...simulatedTrophies, ...POTF_HISTORY_ROWS, ...specialAwards];
  }, [simulatedCycleTrophies]);

  const visibleItems = useMemo(
    () => (filter === 'ALL' ? galleryItems : galleryItems.filter((item) => item.category === filter)),
    [filter, galleryItems]
  );

  const [hoveredId, setHoveredId] = useState<string>('potf-2025');
  const activeItem =
    visibleItems.find((item) => item.id === hoveredId) ?? visibleItems[0] ?? galleryItems[0];

  return (
    <section
      data-testid="history-trophy-gallery-3d"
      className="unl-glass rounded-2xl border border-slate-200 dark:border-sky-400/25 overflow-hidden shadow-xl"
    >
      <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.18em] text-amber-600 dark:text-[#F5B800] font-bold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>3D Interactive Trophy Gallery · 2019–2027</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
            UEFA Nations League Trophies &amp; Player of the Finals Silverware
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Hover any 3D trophy pedestal to inspect its edition, host venue, match scoreline, and performance dossier.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['ALL', 'Champion Trophy', 'Player of the Finals', 'Golden Top Scorer', 'Match POTM'] as const).map(
            (tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  filter === tab
                    ? 'unl-active-tab text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-300'
                }`}
              >
                {tab === 'ALL' ? `All (${galleryItems.length})` : tab}
              </button>
            )
          )}
        </div>
      </div>

      {/* Interactive 3D Pedestal Grid */}
      <div className="p-5 sm:p-6 space-y-6 bg-gradient-to-b from-slate-50/80 via-white to-slate-50/80 dark:from-[#070c1c] dark:via-[#0b132b] dark:to-[#060b19]">
        <div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4"
          style={{ perspective: '1200px' }}
        >
          {visibleItems.map((item) => {
            const isActive = activeItem?.id === item.id;
            const team = TEAM_BY_ID.get(item.teamId);
            return (
              <motion.button
                key={item.id}
                type="button"
                data-testid={`trophy-gallery-card-${item.id}`}
                onMouseEnter={() => setHoveredId(item.id)}
                onFocus={() => setHoveredId(item.id)}
                onClick={() => {
                  setHoveredId(item.id);
                  if (team) onSelectNation(team.id);
                }}
                whileHover={{
                  y: -10,
                  rotateY: 8,
                  rotateX: 4,
                  scale: 1.03,
                }}
                transition={{ type: 'spring', stiffness: 280, damping: 20 }}
                style={{ transformStyle: 'preserve-3d' }}
                className={`group relative rounded-2xl p-4 text-left border transition-all cursor-pointer overflow-hidden ${
                  isActive
                    ? 'bg-gradient-to-b from-slate-900 via-[#101c42] to-[#070d20] border-amber-400/75 shadow-[0_20px_42px_rgba(0,0,0,0.45)]'
                    : 'bg-white dark:bg-[#0c1530] border-slate-200 dark:border-white/12 hover:border-sky-400/60 shadow-md'
                }`}
              >
                {/* Radial Metallic Glow */}
                <div
                  className="pointer-events-none absolute -top-12 left-1/2 -translate-x-1/2 w-36 h-36 rounded-full blur-2xl transition-opacity duration-300"
                  style={{
                    background: `radial-gradient(circle, ${item.accentColor}55, transparent 70%)`,
                    opacity: isActive ? 0.95 : 0.35,
                  }}
                />

                {/* Top Category & Flag Row */}
                <div className="relative z-10 flex items-center justify-between gap-2 mb-3">
                  <span
                    className={`px-2 py-0.5 rounded-md font-mono text-[9px] font-bold uppercase tracking-wider ${
                      isActive
                        ? 'bg-amber-400/20 text-amber-300 border border-amber-400/40'
                        : 'bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {item.isSimulated ? 'Simulated' : item.category}
                  </span>
                  <NationalFlag code={item.teamCode} shape="diamond" size="xs" />
                </div>

                {/* 3D Floating Silverware Stage + Metallic Plinth */}
                <div className="relative z-10 flex flex-col items-center py-2">
                  <div className="relative w-28 h-28 rounded-xl overflow-hidden border border-white/20 bg-gradient-to-b from-[#0b1533] to-[#050916] p-1.5 shadow-[0_14px_26px_rgba(0,0,0,0.55)] group-hover:scale-105 transition-transform duration-300 flex items-center justify-center">
                    <img
                      src={item.image}
                      alt={item.officialAwardTitle}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain object-center"
                    />
                  </div>
                  {/* 3D Brushed Metallic Pedestal Base */}
                  <div
                    className="w-28 h-3 -mt-1 rounded-full shadow-lg border border-white/25"
                    style={{
                      background: `linear-gradient(90deg, #1e293b, ${item.accentColor}, #e2e8f0, ${item.accentColor}, #1e293b)`,
                    }}
                  />
                </div>

                {/* Card Footer Caption */}
                <div className="relative z-10 mt-3 space-y-0.5">
                  <div
                    className={`text-[10px] font-mono font-bold uppercase ${
                      isActive ? 'text-sky-300' : 'text-blue-700 dark:text-sky-300'
                    }`}
                  >
                    {item.editionHost}
                  </div>
                  <div
                    className={`font-display text-sm font-black uppercase truncate ${
                      isActive ? 'text-white' : 'text-slate-900 dark:text-white'
                    }`}
                  >
                    {item.winner}
                  </div>
                  <div
                    className={`text-[10px] truncate ${
                      isActive ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {item.officialAwardTitle}
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>

        {/* Hover Historical Context Inspector Banner */}
        {activeItem && (
          <motion.div
            key={activeItem.id}
            initial={{ opacity: 0.75, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
            data-testid="trophy-gallery-hover-context"
            className="rounded-2xl border border-amber-400/40 bg-gradient-to-r from-[#0c1638] via-[#132252] to-[#09122d] text-white p-5 space-y-4 shadow-xl"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
              <div className="lg:col-span-3 flex items-center gap-3">
                <div className="w-20 h-24 rounded-xl overflow-hidden border border-amber-300/45 bg-[#060b1c] shrink-0 shadow-lg">
                  <img
                    src={activeItem.image}
                    alt={activeItem.officialAwardTitle}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-center"
                  />
                </div>
                {activeItem.secondaryImage && (
                  <div className="w-20 h-24 rounded-xl overflow-hidden border border-white/25 bg-[#060b1c] shrink-0 shadow-lg">
                    <img
                      src={activeItem.secondaryImage}
                      alt={`${activeItem.winner} archive graphic`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-center"
                    />
                  </div>
                )}
              </div>

              <div className="lg:col-span-9 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2">
                    <NationalFlag code={activeItem.teamCode} shape="diamond" size="sm" />
                    <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#F5B800]">
                      {activeItem.editionHost} · {activeItem.officialAwardTitle}
                    </span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 font-mono text-[10px] text-sky-200">
                    {activeItem.category}
                  </span>
                </div>

                <div className="font-display text-2xl font-black uppercase text-white">
                  {activeItem.winner}
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-emerald-300">
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span>{activeItem.finalMatchVenue}</span>
                </div>

                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                  {activeItem.performanceNotes}
                </p>
              </div>
            </div>

            {activeItem.category === 'Player of the Finals' && TEAM_BY_ID.get(activeItem.teamId) && (
              <UefaPlayerOfTheFinalsLowerThird
                playerName={activeItem.winner.replace(/\s*\(.*?\)\s*/g, '')}
                team={TEAM_BY_ID.get(activeItem.teamId)!}
                awardLabel="PLAYER OF THE FINALS"
              />
            )}
          </motion.div>
        )}

        {/* Official UEFA Nations League — Player of the Finals (2019–2025) Table */}
        <div className="rounded-2xl border border-slate-200 dark:border-white/12 bg-white dark:bg-[#0a1024] p-4 sm:p-5 space-y-3 overflow-x-auto">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-500 dark:text-[#F5B800]" />
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                UEFA Nations League — Player of the Finals Historical Ledger (2019–2025)
              </h3>
            </div>
            <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
              Hover any row to spotlight its 3D trophy above
            </span>
          </div>

          <table className="w-full text-xs text-left" data-testid="history-potf-table">
            <thead className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-white/10">
              <tr>
                <th className="py-2 pr-3">Edition &amp; Host</th>
                <th className="py-2 pr-3">Official Award Title</th>
                <th className="py-2 pr-3">Winner</th>
                <th className="py-2 pr-3">Final Match &amp; Venue</th>
                <th className="py-2">Final Performance &amp; Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-white/8">
              {POTF_HISTORY_ROWS.map((row) => {
                const isRowActive = activeItem?.id === row.id;
                return (
                  <tr
                    key={row.id}
                    onMouseEnter={() => setHoveredId(row.id)}
                    onClick={() => onSelectNation(row.teamId)}
                    className={`transition-colors cursor-pointer align-top ${
                      isRowActive
                        ? 'bg-amber-50/75 dark:bg-[#142048]'
                        : 'hover:bg-slate-50 dark:hover:bg-white/[0.03]'
                    }`}
                  >
                    <td className="py-3 pr-3 font-mono font-bold text-blue-700 dark:text-sky-300 whitespace-nowrap">
                      {row.editionHost}
                    </td>
                    <td className="py-3 pr-3 font-semibold text-slate-800 dark:text-slate-200 min-w-[190px]">
                      {row.officialAwardTitle}
                    </td>
                    <td className="py-3 pr-3 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                        <NationalFlag code={row.teamCode} shape="diamond" size="xs" />
                        <span>{row.winner}</span>
                      </span>
                    </td>
                    <td className="py-3 pr-3 text-slate-700 dark:text-slate-300 min-w-[230px]">
                      {row.finalMatchVenue}
                    </td>
                    <td className="py-3 text-slate-600 dark:text-slate-300 min-w-[260px]">
                      {row.performanceNotes}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <MosaicRibbonBar heightClass="h-1.5" />
    </section>
  );
};
