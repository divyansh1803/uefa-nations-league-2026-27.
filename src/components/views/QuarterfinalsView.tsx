import React from 'react';
import { Clock, MapPin, Play, RotateCcw, Sparkles, Swords, Trophy } from 'lucide-react';
import { KnockoutTie } from '../../types/competition';
import { TEAM_BY_ID } from '../../data/nationalTeams';
import { NationalFlag } from '../shared/NationalFlag';
import { buildPenaltyShootoutData, PenaltyShootoutCard } from '../shared/BroadcastGraphics';
import { KnockoutBroadcastStages } from '../shared/KnockoutBroadcastStages';
import { March2027SchedulePanel } from '../shared/March2027SchedulePanel';
import { RoadToTheFinalsBracket } from '../shared/RoadToTheFinalsBracket';
import { isCelebratedChampionId } from '../shared/ChampionCelebrationModal';
import { SimulationActionButton } from '../shared/SimulationProgressBanner';
import { findMarch2027FixtureMeta } from '../../data/tournamentAnalyticsData';

interface QuarterfinalsViewProps {
  quarterFinals: KnockoutTie[];
  semiFinals: KnockoutTie[];
  finalTie: KnockoutTie | null;
  onSimulateKnockouts: () => void;
  isSimulatingKnockouts?: boolean;
  simulationProgress?: number;
  onResetKnockouts: () => void;
  onSelectNation: (teamId: string) => void;
  onOpenCelebration?: () => void;
}

export const QuarterfinalsView: React.FC<QuarterfinalsViewProps> = ({
  quarterFinals,
  semiFinals,
  finalTie,
  onSimulateKnockouts,
  isSimulatingKnockouts = false,
  simulationProgress = 0,
  onResetKnockouts,
  onSelectNation,
  onOpenCelebration,
}) => {

  const getAgg = (tie: KnockoutTie | undefined, side: 'home' | 'away') => {
    if (!tie) return null;
    if (side === 'home') {
      return tie.leg1HomeGoals !== null && tie.leg2AwayGoals !== null
        ? tie.leg1HomeGoals + tie.leg2AwayGoals
        : tie.leg1HomeGoals;
    }
    return tie.leg1AwayGoals !== null && tie.leg2HomeGoals !== null
      ? tie.leg1AwayGoals + tie.leg2HomeGoals
      : tie.leg1AwayGoals;
  };

  return (
    <div data-testid="quarterfinals-view" className="space-y-6">
      {/* Top Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-mono font-bold uppercase tracking-widest text-blue-700 dark:text-sky-300">
            <Trophy className="w-4 h-4 text-amber-500 dark:text-[#F5B800]" />
            <span>League A Knockouts · March 2027 QFs → June 2027 Finals</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white mt-1">
            Road to the Finals — Symmetrical Quarter-Final Bracket
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenCelebration && finalTie?.winnerId && (
            <button
              type="button"
              onClick={onOpenCelebration}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer shadow-sm transition-colors"
            >
              {isCelebratedChampionId(finalTie.winnerId) ? (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>View Celebration</span>
                </>
              ) : (
                <>
                  <Trophy className="w-3.5 h-3.5" />
                  <span>View Winner</span>
                </>
              )}
            </button>
          )}
          <SimulationActionButton
            testId="qf-simulate-knockouts-btn"
            onClick={onSimulateKnockouts}
            isRunning={isSimulatingKnockouts}
            progress={simulationProgress}
            idleLabel={finalTie ? 'Re-Simulate' : 'Simulate Knockouts'}
            runningLabel="Simulating Knockouts"
            icon={<Play className="w-3.5 h-3.5" />}
            className="unl-active-tab inline-flex items-center gap-2 px-4 py-2 rounded-xl text-white text-xs font-semibold"
          />
          <button
            type="button"
            onClick={onResetKnockouts}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#121a36] text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Symmetrical Broadcast "ROAD TO THE FINALS" Stage */}
      <RoadToTheFinalsBracket
        quarterFinals={quarterFinals}
        semiFinals={semiFinals}
        finalTie={finalTie}
        onSelectNation={onSelectNation}
        onSimulateKnockouts={onSimulateKnockouts}
        onResetKnockouts={onResetKnockouts}
      />

      {/* Official UEFA Broadcast Representations: Quarter-Finals, Semi-Finals, Final */}
      <KnockoutBroadcastStages
        quarterFinals={quarterFinals}
        semiFinals={semiFinals}
        finalTie={finalTie}
        onSelectNation={onSelectNation}
      />

      {/* Chronological March 2027 Matchday Schedule */}
      <March2027SchedulePanel
        quarterFinals={quarterFinals}
        onSelectNation={onSelectNation}
        defaultStageFilter="Quarter-final"
        title="March 2027 Quarter-Final & Play-off Matchday Calendar"
      />

      {/* Detailed Two-Leg Quarter-Final Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {quarterFinals.map((qf) => {
          const home = qf.homeTeamId ? TEAM_BY_ID.get(qf.homeTeamId) : undefined;
          const away = qf.awayTeamId ? TEAM_BY_ID.get(qf.awayTeamId) : undefined;
          return (
            <div
              key={qf.id}
              className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-4 space-y-3"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                  <Swords className="w-3.5 h-3.5 text-rose-500" />
                  <span>{qf.label}</span>
                </span>
                <span className="font-mono text-[10px] text-blue-600 dark:text-sky-300">
                  {qf.decidedBy === 'penalties'
                    ? 'PENALTIES (SIM)'
                    : qf.winnerId
                    ? 'AGGREGATE (SIM)'
                    : 'SCHEDULED MAR 2027'}
                </span>
              </div>

              {home && away ? (
                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                      <NationalFlag code={home.code} shape="diamond" size="xs" />
                      <span>{home.name}</span>
                    </span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {getAgg(qf, 'home') ?? '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                      <NationalFlag code={away.code} shape="diamond" size="xs" />
                      <span>{away.name}</span>
                    </span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {getAgg(qf, 'away') ?? '—'}
                    </span>
                  </div>
                  {qf.leg1HomeGoals !== null && (
                    <div className="pt-2 border-t border-slate-200 dark:border-white/10 text-[10px] font-mono text-slate-500 dark:text-slate-400">
                      Leg 1: {qf.leg1HomeGoals}–{qf.leg1AwayGoals} · Leg 2: {qf.leg2HomeGoals}–{qf.leg2AwayGoals}
                    </div>
                  )}
                  {(() => {
                    const leg1Meta = findMarch2027FixtureMeta(
                      qf.homeTeamId,
                      qf.awayTeamId,
                      1,
                      'Quarter-final'
                    );
                    const leg2Meta = findMarch2027FixtureMeta(
                      qf.awayTeamId,
                      qf.homeTeamId,
                      2,
                      'Quarter-final'
                    );
                    if (!leg1Meta && !leg2Meta) return null;
                    return (
                      <div className="pt-2 border-t border-slate-200 dark:border-white/10 space-y-1 text-[10px] font-mono text-slate-600 dark:text-slate-300">
                        {leg1Meta && (
                          <div className="truncate flex items-center gap-1">
                            <Clock className="w-3 h-3 text-sky-500 shrink-0" />
                            <span className="text-slate-400">L1:</span> {leg1Meta.dateIstLabel} IST ·
                            <MapPin className="w-3 h-3 text-emerald-500 shrink-0" />
                            <span className={leg1Meta.venueConfirmed ? 'text-emerald-600 dark:text-emerald-300 font-semibold truncate' : 'truncate'}>
                              {leg1Meta.venueName}, {leg1Meta.venueCity}
                            </span>
                          </div>
                        )}
                        {leg2Meta && (
                          <div className="truncate flex items-center gap-1">
                            <Clock className="w-3 h-3 text-sky-500 shrink-0" />
                            <span className="text-slate-400">L2:</span> {leg2Meta.dateIstLabel} IST ·
                            <MapPin className="w-3 h-3 text-emerald-500 shrink-0" />
                            <span className={leg2Meta.venueConfirmed ? 'text-emerald-600 dark:text-emerald-300 font-semibold truncate' : 'truncate'}>
                              {leg2Meta.venueName}, {leg2Meta.venueCity}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              ) : (
                <div className="text-xs text-slate-500">{qf.homeSeedLabel} vs {qf.awaySeedLabel}</div>
              )}
            </div>
          );
        })}
      </section>

      {finalTie?.decidedBy === 'penalties' && finalTie.homeTeamId && finalTie.awayTeamId && finalTie.winnerId && (() => {
        const homeTeam = TEAM_BY_ID.get(finalTie.homeTeamId);
        const awayTeam = TEAM_BY_ID.get(finalTie.awayTeamId);
        const winnerTeam = TEAM_BY_ID.get(finalTie.winnerId);
        if (!homeTeam || !awayTeam || !winnerTeam) return null;
        const shootout = buildPenaltyShootoutData(
          finalTie.id,
          homeTeam.id,
          awayTeam.id,
          winnerTeam.id,
          winnerTeam.name
        );
        return (
          <section className="flex justify-center">
            <PenaltyShootoutCard
              title="SIMULATED 2027 FINAL PENALTY SHOOTOUT"
              teamACode={homeTeam.code}
              teamBCode={awayTeam.code}
              teamAKicks={shootout.teamAKicks}
              teamBKicks={shootout.teamBKicks}
              winnerBannerText={shootout.winnerBannerText}
            />
          </section>
        );
      })()}
    </div>
  );
};
