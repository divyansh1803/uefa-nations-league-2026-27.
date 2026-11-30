import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Activity, Monitor, Radio, ShieldAlert, X } from 'lucide-react';
import { FixtureMatch, GroupId, GroupStandingRow, NationalTeam } from '../../types/competition';
import { NATIONAL_TEAMS, TEAM_BY_ID } from '../../data/nationalTeams';
import { STADIUM_BY_ID } from '../../data/stadiums';
import { getFixtureVenueInfo } from '../../data/matchVenues';
import { generateMatchGoalEvents } from '../../data/matchGoalEvents';
import { NationalFlag } from '../shared/NationalFlag';
import {
  BroadcastLiveClockBar,
  BroadcastMatchdayRibbon,
  PenaltyKickSlot,
  PenaltyShootoutCard,
} from '../shared/BroadcastGraphics';
import { MosaicRibbonBar } from '../shared/NationsBrand';
import { BroadcastCoachGraphic } from '../players/BroadcastCoachGraphic';
import { RosterDossierModal } from '../players/RosterDossierCards';
import {
  UefaWeatherBug,
  formatLocalKickoffLabel,
  getWeekdayFromIsoDate,
} from '../shared/UefaWeatherBug';

interface BroadcastModeViewProps {
  fixtures: FixtureMatch[];
  standings: Record<GroupId, GroupStandingRow[]>;
  onExitBroadcastMode: () => void;
  onSelectNation: (teamId: string) => void;
}

export const BroadcastModeView: React.FC<BroadcastModeViewProps> = ({
  fixtures,
  standings,
  onExitBroadcastMode,
  onSelectNation,
}) => {
  const featuredList = useMemo(() => {
    const leagueA = fixtures.filter((f) => f.league === 'A' && f.status === 'finished').slice(-4);
    if (leagueA.length > 0) return leagueA;
    return fixtures.slice(0, 4);
  }, [fixtures]);

  const [featuredIdx, setFeaturedIdx] = useState(0);
  const [liveSec, setLiveSec] = useState(385); // 6:25 starting match telemetry clock
  const [simVarBanner, setSimVarBanner] = useState<string | null>(null);
  const [broadcastFeed, setBroadcastFeed] = useState<'matchday' | 'coaches'>('matchday');
  const [selectedCoachDossier, setSelectedCoachDossier] = useState<NationalTeam | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => {
      setLiveSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const clockMin = Math.floor(liveSec / 60);
  const clockRem = liveSec % 60;
  const clockStr = `${clockMin}:${clockRem < 10 ? '0' : ''}${clockRem}`;

  const activeFx = featuredList[featuredIdx % featuredList.length] ?? fixtures[0];
  const home = activeFx ? TEAM_BY_ID.get(activeFx.homeTeamId) : undefined;
  const away = activeFx ? TEAM_BY_ID.get(activeFx.awayTeamId) : undefined;
  const stadium = activeFx ? STADIUM_BY_ID.get(activeFx.stadiumId) : undefined;

  const goalEvents = useMemo(() => {
    if (!activeFx) return [];
    return (
      activeFx.goalEvents ??
      generateMatchGoalEvents(
        activeFx.id,
        activeFx.homeTeamId,
        activeFx.awayTeamId,
        activeFx.homeScore,
        activeFx.awayScore
      )
    );
  }, [activeFx]);

  const penA: PenaltyKickSlot[] = [
    { scored: true },
    { scored: true },
    { scored: true },
    { scored: true },
  ];
  const penB: PenaltyKickSlot[] = [
    { scored: true },
    { scored: true },
    { scored: true },
    { scored: false },
  ];

  return (
    <div
      data-testid="broadcast-mode-view"
      className="min-h-screen bg-[#040816] text-white flex flex-col justify-between"
    >
      {/* Top Broadcast Control Strip */}
      <header className="border-b border-sky-400/25 bg-[#070d24] px-4 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-rose-600 text-white text-[11px] font-mono font-bold tracking-wider uppercase">
            <Radio className="w-3.5 h-3.5 animate-pulse" />
            <span>Broadcast Mode</span>
          </span>
          <div className="text-xs sm:text-sm font-display font-bold tracking-wide text-slate-200 uppercase">
            UEFA Nations League 2026–27 · Secondary Display Feed
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-white/5 border border-white/15">
            <button
              type="button"
              onClick={() => setBroadcastFeed('matchday')}
              className={`px-3 py-1 rounded text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                broadcastFeed === 'matchday'
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Matchday Feed
            </button>
            <button
              type="button"
              data-testid="broadcast-coaches-feed-btn"
              onClick={() => setBroadcastFeed('coaches')}
              className={`px-3 py-1 rounded text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                broadcastFeed === 'coaches'
                  ? 'bg-rose-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              New League A Coaches
            </button>
          </div>

          {broadcastFeed === 'matchday' && (
            <button
              type="button"
              onClick={() =>
                setSimVarBanner((prev) =>
                  prev
                    ? null
                    : `SIMULATED VAR ALERT · Reviewing incident in ${home?.code ?? 'HOME'} vs ${away?.code ?? 'AWAY'} (Non-Official Broadcast Sim)`
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-300 text-xs font-semibold cursor-pointer"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>{simVarBanner ? 'Clear VAR Banner' : 'VAR Alert Test'}</span>
            </button>
          )}

          <button
            type="button"
            data-testid="exit-broadcast-mode-btn"
            onClick={onExitBroadcastMode}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white text-slate-950 hover:bg-slate-200 text-xs font-bold cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>Exit Broadcast Mode</span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-[1480px] w-full mx-auto px-4 sm:px-8 py-6 space-y-6">
        {broadcastFeed === 'coaches' ? (
          <BroadcastCoachGraphic
            teams={NATIONAL_TEAMS}
            selectedTeamId={selectedCoachDossier?.id}
            onSelectCoach={(team) => setSelectedCoachDossier(team)}
          />
        ) : (
          <>
        <AnimatePresence>
        {simVarBanner && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="rounded-xl bg-amber-500/20 border border-amber-400 px-4 py-2.5 text-xs font-mono font-bold text-amber-200 flex items-center justify-between gap-2"
          >
            <span>{simVarBanner}</span>
            <Monitor className="w-4 h-4 shrink-0" />
          </motion.div>
        )}
        </AnimatePresence>

        {/* Featured Match Scoreboard Ribbon + Clock Ticker */}
        <AnimatePresence mode="wait">
        {home && away && activeFx && (
          <motion.section
            key={activeFx.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="rounded-2xl border border-sky-400/30 bg-gradient-to-br from-[#0b1535] via-[#070d24] to-[#0c1a42] p-5 sm:p-7 space-y-6 shadow-2xl"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <BroadcastLiveClockBar
                clockText={clockStr}
                homeCode={home.code}
                awayCode={away.code}
                homeScore={activeFx.homeScore ?? 0}
                awayScore={activeFx.awayScore ?? 0}
                label="MATCHDAY TELEMETRY · SIMULATED"
              />
              <div className="flex flex-wrap items-center gap-1.5">
                {featuredList.map((fx, i) => {
                  const fh = TEAM_BY_ID.get(fx.homeTeamId);
                  const fa = TEAM_BY_ID.get(fx.awayTeamId);
                  if (!fh || !fa) return null;
                  return (
                    <button
                      key={fx.id}
                      type="button"
                      onClick={() => setFeaturedIdx(i)}
                      className={`px-3 py-1 rounded-lg text-xs font-mono font-bold cursor-pointer border ${
                        i === featuredIdx % featuredList.length
                          ? 'bg-sky-500 text-slate-950 border-sky-300'
                          : 'bg-white/5 text-slate-300 border-white/15 hover:bg-white/10'
                      }`}
                    >
                      {fh.code}–{fa.code}
                    </button>
                  );
                })}
              </div>
            </div>

            <BroadcastMatchdayRibbon
              homeTeam={home}
              awayTeam={away}
              homeScore={activeFx.homeScore}
              awayScore={activeFx.awayScore}
              statusText={activeFx.dataOrigin === 'official' ? 'OFFICIAL FT' : 'SIMULATED FT'}
              goalEvents={goalEvents}
              caption={`${getFixtureVenueInfo(activeFx, stadium).shortLabel} · GROUP ${activeFx.group} · MD${activeFx.matchday}`}
            />

            {/* High-Contrast Telemetry Strip + Official UEFA Broadcast Weather Bug */}
            <div className="flex flex-col xl:flex-row xl:items-stretch gap-4">
              <UefaWeatherBug
                variant="broadcast"
                city={stadium?.city ?? home.name}
                country={stadium?.country ?? home.name}
                dayLabel={getWeekdayFromIsoDate(activeFx.date)}
                localTimeLabel={formatLocalKickoffLabel(
                  activeFx.kickoffUtc,
                  stadium?.country ?? home.name
                )}
                temperatureC={stadium?.weatherSim.temperatureC ?? 14}
                conditionLabel={stadium?.weatherSim.condition ?? 'Partly Cloudy'}
                windKmh={stadium?.weatherSim.windKmh}
                humidityPct={stadium?.weatherSim.humidityPct}
                pitchSurfaceState={stadium?.weatherSim.pitchCondition}
                roofMitigated={Boolean(stadium?.roof && /retractable|dome/i.test(stadium.roof))}
                className="xl:shrink-0"
              />

              <div className="flex-1 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="rounded-xl bg-black/35 border border-white/10 p-3 flex flex-col justify-center">
                  <div className="text-[10px] font-mono text-slate-400 uppercase">Possession</div>
                  <div className="text-lg font-mono font-bold text-white mt-0.5 tabular-nums">
                    {activeFx.stats?.homePossession ?? 52}% – {activeFx.stats?.awayPossession ?? 48}%
                  </div>
                </div>
                <div className="rounded-xl bg-black/35 border border-white/10 p-3 flex flex-col justify-center">
                  <div className="text-[10px] font-mono text-slate-400 uppercase">Expected Goals (xG Est.)</div>
                  <div className="text-lg font-mono font-bold text-sky-300 mt-0.5 tabular-nums">
                    {(activeFx.stats?.homeXg ?? 1.45).toFixed(2)} – {(activeFx.stats?.awayXg ?? 1.12).toFixed(2)}
                  </div>
                </div>
                <div className="rounded-xl bg-black/35 border border-white/10 p-3 flex flex-col justify-center">
                  <div className="text-[10px] font-mono text-slate-400 uppercase">Total Shots</div>
                  <div className="text-lg font-mono font-bold text-emerald-400 mt-0.5 tabular-nums">
                    {activeFx.stats?.homeShots ?? 14} – {activeFx.stats?.awayShots ?? 10}
                  </div>
                </div>
                <div className="rounded-xl bg-black/35 border border-white/10 p-3 flex flex-col justify-center">
                  <div className="text-[10px] font-mono text-slate-400 uppercase">Match Official</div>
                  <div className="text-sm font-semibold text-amber-300 mt-1 truncate">
                    {activeFx.referee}
                  </div>
                </div>
              </div>
            </div>
          </motion.section>
        )}
        </AnimatePresence>

        {/* Bottom High-Contrast Split: Penalty Finals Card + League A Standings Pulse */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <section className="lg:col-span-5 rounded-2xl border border-white/12 bg-[#081028] p-5 space-y-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
                <Activity className="w-4 h-4" />
                <span>Historical Finals Shootout Feed</span>
              </span>
              <span className="font-mono text-[10px] text-slate-400">Munich 2025 Final</span>
            </div>
            <PenaltyShootoutCard
              title="UEFA NATIONS LEAGUE FINALS"
              teamACode="POR"
              teamBCode="ESP"
              teamAKicks={penA}
              teamBKicks={penB}
              teamAScore={5}
              teamBScore={3}
            />
          </section>

          <section className="lg:col-span-7 rounded-2xl border border-white/12 bg-[#081028] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider text-white">
                League A Live Standings Pulse (A1–A4 Leaders &amp; Cutoffs)
              </h2>
              <span className="font-mono text-[10px] text-slate-400">High-Contrast Telemetry</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(['A1', 'A2', 'A3', 'A4'] as GroupId[]).map((gid) => {
                const rows = standings[gid] ?? [];
                return (
                  <div key={gid} className="rounded-xl bg-[#0c1636] border border-white/10 p-3 space-y-2">
                    <div className="text-xs font-mono font-bold text-rose-400">GROUP {gid}</div>
                    {rows.map((r) => (
                      <button
                        key={r.team.id}
                        type="button"
                        onClick={() => {
                          onExitBroadcastMode();
                          onSelectNation(r.team.id);
                        }}
                        className="w-full flex items-center justify-between text-xs py-1 px-1.5 rounded hover:bg-white/5 cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2 min-w-0">
                          <span className="font-mono text-slate-400 w-3">{r.position}</span>
                          <NationalFlag code={r.team.code} shape="diamond" size="xs" />
                          <span className="font-semibold text-white truncate">{r.team.name}</span>
                        </span>
                        <span className="font-mono tabular-nums font-bold text-sky-300">
                          {r.points} pts
                        </span>
                      </button>
                    ))}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
          </>
        )}
      </main>

      <MosaicRibbonBar heightClass="h-1.5" />

      {selectedCoachDossier && (
        <RosterDossierModal
          mode="coach"
          team={selectedCoachDossier}
          variant="drawer"
          appearance="dark"
          onClose={() => setSelectedCoachDossier(null)}
          onOpenNationHub={(teamId) => {
            setSelectedCoachDossier(null);
            onExitBroadcastMode();
            onSelectNation(teamId);
          }}
        />
      )}
    </div>
  );
};
