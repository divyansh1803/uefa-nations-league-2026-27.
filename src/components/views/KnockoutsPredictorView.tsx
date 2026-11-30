import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Calendar, Clock, Eye, EyeOff, GitBranch, MapPin, Play, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import {
  KnockoutTie,
  NationalTeam,
  PlayoffTie,
  SimulationProbability,
} from '../../types/competition';
import { TEAM_BY_ID } from '../../data/nationalTeams';
import { getNationalCaptain } from '../../data/nationalCaptains';
import { NationalFlag } from '../shared/NationalFlag';
import { FinalFourShowcase } from '../shared/FinalFourShowcase';
import { KnockoutBroadcastStages } from '../shared/KnockoutBroadcastStages';
import { March2027SchedulePanel } from '../shared/March2027SchedulePanel';
import { buildPenaltyShootoutData } from '../shared/BroadcastGraphics';
import { RoadToTheFinalsBracket } from '../shared/RoadToTheFinalsBracket';
import { isCelebratedChampionId } from '../shared/ChampionCelebrationModal';
import { useDisplayPreferences } from '../../context/DisplayPreferencesContext';
import { SimulationActionButton } from '../shared/SimulationProgressBanner';
import { findMarch2027FixtureMeta } from '../../data/tournamentAnalyticsData';

interface KnockoutsPredictorViewProps {
  quarterFinals: KnockoutTie[];
  semiFinals: KnockoutTie[];
  finalTie: KnockoutTie | null;
  thirdPlaceTie: KnockoutTie | null;
  playoffs: PlayoffTie[];
  titleOdds: SimulationProbability[];
  onSimulateKnockouts: () => void;
  isSimulatingKnockouts?: boolean;
  simulationProgress?: number;
  onResetKnockouts: () => void;
  onSelectNation: (teamId: string) => void;
  onOpenCelebration?: () => void;
}

const TieCard: React.FC<{
  tie: KnockoutTie;
  singleLeg?: boolean;
  showLogos: boolean;
  onSelectNation: (teamId: string) => void;
}> = ({ tie, singleLeg = false, showLogos, onSelectNation }) => {
  const home = tie.homeTeamId ? TEAM_BY_ID.get(tie.homeTeamId) : undefined;
  const away = tie.awayTeamId ? TEAM_BY_ID.get(tie.awayTeamId) : undefined;

  const homeAgg =
    tie.leg1HomeGoals !== null && tie.leg2AwayGoals !== null
      ? tie.leg1HomeGoals + tie.leg2AwayGoals
      : tie.leg1HomeGoals;
  const awayAgg =
    tie.leg1AwayGoals !== null && tie.leg2HomeGoals !== null
      ? tie.leg1AwayGoals + tie.leg2HomeGoals
      : tie.leg1AwayGoals;

  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={{ duration: 0.14 }}
      className="rounded-xl border border-slate-200 dark:border-white/12 bg-white dark:bg-[#1A213B] p-4 space-y-3 shadow-sm dark:shadow-none"
    >
      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span className="font-medium text-slate-800 dark:text-slate-300">{tie.label}</span>
        <span>
          {tie.winnerId
            ? tie.decidedBy === 'penalties'
              ? 'Penalties'
              : tie.decidedBy === 'extra_time'
              ? 'After Extra Time'
              : singleLeg
              ? '90 mins'
              : 'Aggregate'
            : singleLeg
            ? 'Single Leg · 9–13 June 2027'
            : 'Two-Legged · 26–31 March 2027'}
        </span>
      </div>

      <div className="space-y-2">
        {[
          { team: home, seed: tie.homeSeedLabel, score: homeAgg },
          { team: away, seed: tie.awaySeedLabel, score: awayAgg },
        ].map((slot, idx) => {
          const isWinner = Boolean(slot.team && tie.winnerId === slot.team.id);
          return (
            <div
              key={idx}
              className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border ${
                isWinner
                  ? 'border-emerald-500/50 bg-emerald-50 dark:border-[#22B14C]/45 dark:bg-[#22B14C]/12'
                  : 'border-slate-200 dark:border-white/8 bg-slate-50 dark:bg-[#12182D]'
              }`}
            >
              {slot.team ? (
                <button
                  type="button"
                  onClick={() => onSelectNation(slot.team!.id)}
                  className="flex items-center gap-2.5 text-left min-w-0 cursor-pointer"
                >
                  {showLogos && <NationalFlag code={slot.team.code} size="sm" />}
                  <span
                    className={`text-sm truncate ${
                      isWinner
                        ? 'font-bold text-slate-900 dark:text-white'
                        : 'font-medium text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {slot.team.name}
                  </span>
                </button>
              ) : (
                <span className="text-xs text-slate-500">{slot.seed}</span>
              )}

              <span className="font-mono tabular-nums text-sm font-bold text-slate-900 dark:text-white shrink-0">
                {slot.score !== null ? slot.score : '—'}
              </span>
            </div>
          );
        })}
      </div>
      {!singleLeg && tie.round === 'quarter_final' && (() => {
        const leg1Meta = findMarch2027FixtureMeta(tie.homeTeamId, tie.awayTeamId, 1, 'Quarter-final');
        const leg2Meta = findMarch2027FixtureMeta(tie.awayTeamId, tie.homeTeamId, 2, 'Quarter-final');
        if (!leg1Meta && !leg2Meta) return null;
        return (
          <div className="pt-2 border-t border-slate-200 dark:border-white/8 space-y-1 text-[10px] font-mono text-slate-500 dark:text-slate-400">
            {leg1Meta && (
              <div className="truncate flex items-center gap-1">
                <Clock className="w-3 h-3 text-sky-500 shrink-0" />
                <span>1st Leg: {leg1Meta.dateIstLabel} IST ·</span>
                <MapPin className="w-3 h-3 text-emerald-500 shrink-0" />
                <span className={leg1Meta.venueConfirmed ? 'text-emerald-700 dark:text-emerald-300 font-semibold truncate' : 'text-slate-700 dark:text-slate-200 truncate'}>
                  {leg1Meta.venueName}, {leg1Meta.venueCity}
                </span>
              </div>
            )}
            {leg2Meta && (
              <div className="truncate flex items-center gap-1">
                <Clock className="w-3 h-3 text-sky-500 shrink-0" />
                <span>2nd Leg: {leg2Meta.dateIstLabel} IST ·</span>
                <MapPin className="w-3 h-3 text-emerald-500 shrink-0" />
                <span className={leg2Meta.venueConfirmed ? 'text-emerald-700 dark:text-emerald-300 font-semibold truncate' : 'text-slate-700 dark:text-slate-200 truncate'}>
                  {leg2Meta.venueName}, {leg2Meta.venueCity}
                </span>
              </div>
            )}
          </div>
        );
      })()}
    </motion.div>
  );
};

export const KnockoutsPredictorView: React.FC<KnockoutsPredictorViewProps> = ({
  quarterFinals,
  semiFinals,
  finalTie,
  thirdPlaceTie,
  playoffs,
  titleOdds,
  onSimulateKnockouts,
  isSimulatingKnockouts = false,
  simulationProgress = 0,
  onResetKnockouts,
  onSelectNation,
  onOpenCelebration,
}) => {
  const { showLogos, toggleShowLogos } = useDisplayPreferences();
  const champion = finalTie?.winnerId ? TEAM_BY_ID.get(finalTie.winnerId) : undefined;
  const fallbackIds = ['ger', 'por', 'esp', 'fra'];
  const sfTeamsRaw = [
    semiFinals[0]?.homeTeamId,
    semiFinals[0]?.awayTeamId,
    semiFinals[1]?.homeTeamId,
    semiFinals[1]?.awayTeamId,
  ]
    .map((id, i) => TEAM_BY_ID.get(id ?? fallbackIds[i]) ?? TEAM_BY_ID.get(fallbackIds[i])!)
    .filter(Boolean) as [NationalTeam, NationalTeam, NationalTeam, NationalTeam];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <span className="w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-400/35 flex items-center justify-center shrink-0 mt-0.5">
            <GitBranch className="w-5 h-5 text-amber-600 dark:text-amber-300" />
          </span>
          <div>
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
              Knockout Bracket &amp; Title Predictor
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-sky-500 shrink-0" />
              <span>26–31 March 2027 two-legged Quarter-finals &amp; Play-offs leading to 9–13 June 2027 Finals.</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={toggleShowLogos}
            aria-pressed={!showLogos}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showLogos
                ? 'bg-white dark:bg-[#1A213B] border-slate-300 dark:border-white/12 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10'
                : 'bg-sky-50 dark:bg-sky-500/15 border-sky-500/40 text-sky-700 dark:text-sky-200'
            }`}
          >
            {showLogos ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>{showLogos ? 'Hide Logos' : 'Show Logos'}</span>
          </button>
          <SimulationActionButton
            testId="knockouts-simulate-btn"
            onClick={onSimulateKnockouts}
            isRunning={isSimulatingKnockouts}
            progress={simulationProgress}
            idleLabel={finalTie ? 'Re-Simulate Knockouts' : 'Simulate Knockouts & Play-offs'}
            runningLabel="Simulating Knockouts"
            icon={<Play className="w-3.5 h-3.5" />}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2B8CE5] hover:bg-[#3B9DF5] text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 shadow-sm"
          />
          <button
            type="button"
            onClick={onResetKnockouts}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white hover:bg-slate-100 dark:bg-[#1A213B] dark:hover:bg-white/10 border border-slate-300 dark:border-white/12 text-slate-700 dark:text-slate-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Clear Results</span>
          </button>
        </div>
      </div>

      {/* FINAL FOUR Broadcast Representation */}
      {sfTeamsRaw.length === 4 && (
        <FinalFourShowcase
          teams={sfTeamsRaw}
          champion={champion}
          subtitle={
            semiFinals.length > 0
              ? 'Simulated June 2027 Semi-Finalists · Click any diamond flag to inspect nation dossier'
              : 'UEFA Nations League Final Four Showcase (Top Contenders) · Run Simulate Knockouts to lock June 2027 pairings'
          }
          onSelectNation={onSelectNation}
        />
      )}

      {/* Official UEFA Broadcast Representations: Quarter-Finals, Semi-Finals & Final */}
      <KnockoutBroadcastStages
        quarterFinals={quarterFinals}
        playoffs={playoffs}
        semiFinals={semiFinals}
        finalTie={finalTie}
        onSelectNation={onSelectNation}
      />

      {/* Full Chronological March 2027 Matchday Schedule */}
      <March2027SchedulePanel
        quarterFinals={quarterFinals}
        playoffs={playoffs}
        onSelectNation={onSelectNation}
        defaultStageFilter="all"
      />

      <AnimatePresence>
      {champion && (
        <motion.section
          key={champion.id}
          initial={{ opacity: 0, scale: 0.94, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 320, damping: 24 }}
          className="rounded-xl border border-amber-500/40 bg-amber-50/70 dark:bg-[#1A213B] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-amber-500/15 flex items-center justify-center shrink-0">
              <Trophy className="w-6 h-6 text-amber-600 dark:text-[#F5B800]" />
            </div>
            <div>
              <div className="text-xs text-amber-700 dark:text-[#F7C72C] font-semibold">
                Simulated 2026–27 UEFA Nations League Champion
                {finalTie?.decidedBy === 'penalties'
                  ? ' · Decided on Penalties'
                  : finalTie?.decidedBy === 'extra_time'
                  ? ' · After Extra Time'
                  : ''}
              </div>
              <div className="flex flex-wrap items-center gap-3 mt-1">
                <NationalFlag code={champion.code} shape="diamond" size="lg" />
                <span className="text-2xl font-bold text-slate-900 dark:text-white">{champion.name}</span>
                {finalTie?.decidedBy === 'penalties' && finalTie.homeTeamId && finalTie.awayTeamId && (
                  <span className="text-xs font-mono font-semibold text-emerald-700 dark:text-emerald-300">
                    ({buildPenaltyShootoutData(finalTie.id, finalTie.homeTeamId, finalTie.awayTeamId, champion.id, champion.name).winnerBannerText})
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="text-xs text-slate-600 dark:text-slate-400">
              Managed by {champion.manager} · Captain {getNationalCaptain(champion.id)?.captain ?? 'Pending confirmation'}
            </div>
            {onOpenCelebration && (
              <button
                type="button"
                onClick={onOpenCelebration}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer shadow-sm"
              >
                {isCelebratedChampionId(champion.id) ? (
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
          </div>
        </motion.section>
      )}
      </AnimatePresence>

      {/* League A Bracket */}
      <section className="space-y-5">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">League A Finals Path</h2>
        <RoadToTheFinalsBracket
          quarterFinals={quarterFinals}
          semiFinals={semiFinals}
          finalTie={finalTie}
          onSelectNation={onSelectNation}
          onSimulateKnockouts={onSimulateKnockouts}
          onResetKnockouts={onResetKnockouts}
        />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <div className="space-y-4">
            <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Quarter-finals (26–31 March 2027)
            </div>
            {quarterFinals.map((qf) => (
              <TieCard key={qf.id} tie={qf} showLogos={showLogos} onSelectNation={onSelectNation} />
            ))}
          </div>

          <div className="space-y-4">
            <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Semi-finals (9–10 June 2027)
            </div>
            {semiFinals.map((sf) => (
              <TieCard key={sf.id} tie={sf} singleLeg showLogos={showLogos} onSelectNation={onSelectNation} />
            ))}
          </div>

          <div className="space-y-4">
            <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Final &amp; Third-place (13 June 2027)
            </div>
            {finalTie && <TieCard tie={finalTie} singleLeg showLogos={showLogos} onSelectNation={onSelectNation} />}
            {thirdPlaceTie && (
              <TieCard tie={thirdPlaceTie} singleLeg showLogos={showLogos} onSelectNation={onSelectNation} />
            )}
          </div>
        </div>
      </section>

      {/* Play-offs */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          March 2027 Promotion / Relegation Play-offs
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {playoffs.map((po) => {
            const hi = TEAM_BY_ID.get(po.higherSeedTeamId);
            const lo = TEAM_BY_ID.get(po.lowerSeedTeamId);
            if (!hi || !lo) return null;
            const hiAgg =
              po.leg1HomeGoals !== null && po.leg2AwayGoals !== null
                ? po.leg1HomeGoals + po.leg2AwayGoals
                : null;
            const loAgg =
              po.leg1AwayGoals !== null && po.leg2HomeGoals !== null
                ? po.leg1AwayGoals + po.leg2HomeGoals
                : null;

            return (
              <motion.div
                key={po.id}
                whileHover={{ y: -2 }}
                transition={{ duration: 0.14 }}
                className="rounded-xl border border-slate-200 dark:border-white/12 bg-white dark:bg-[#1A213B] p-4 space-y-2.5 shadow-sm dark:shadow-none"
              >
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-medium text-slate-800 dark:text-slate-200">{po.tierLabel}</span>
                  <span className="font-mono">{po.id}</span>
                </div>
                {[
                  { team: hi, score: hiAgg, won: po.winnerId === hi.id },
                  { team: lo, score: loAgg, won: po.winnerId === lo.id },
                ].map((s) => (
                  <div
                    key={s.team.id}
                    className={`flex items-center justify-between px-3 py-1.5 rounded-lg border text-xs ${
                      s.won
                        ? 'border-emerald-500/50 bg-emerald-50 dark:border-[#22B14C]/45 dark:bg-[#22B14C]/12 text-slate-900 dark:text-white font-semibold'
                        : 'border-slate-200 dark:border-white/8 bg-slate-50 dark:bg-[#12182D] text-slate-800 dark:text-slate-300'
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      {showLogos && <NationalFlag code={s.team.code} size="sm" />}
                      <span className="truncate">{s.team.name}</span>
                    </span>
                    <span className="font-mono tabular-nums">
                      {s.score !== null ? s.score : '—'}
                    </span>
                  </div>
                ))}
                {(() => {
                  const leg1Meta = findMarch2027FixtureMeta(
                    po.higherSeedTeamId,
                    po.lowerSeedTeamId,
                    1,
                    'Play-off'
                  );
                  const leg2Meta = findMarch2027FixtureMeta(
                    po.lowerSeedTeamId,
                    po.higherSeedTeamId,
                    2,
                    'Play-off'
                  );
                  if (!leg1Meta && !leg2Meta) return null;
                  return (
                    <div className="pt-1.5 border-t border-slate-200 dark:border-white/8 space-y-0.5 text-[10px] font-mono text-slate-500 dark:text-slate-400">
                      {leg1Meta && (
                        <div className="truncate">
                          1st: {leg1Meta.dateIstLabel} IST ·{' '}
                          <span className={leg1Meta.venueConfirmed ? 'text-emerald-700 dark:text-emerald-300 font-semibold' : ''}>
                            {leg1Meta.venueName}, {leg1Meta.venueCity}
                          </span>
                        </div>
                      )}
                      {leg2Meta && (
                        <div className="truncate">
                          2nd: {leg2Meta.dateIstLabel} IST ·{' '}
                          <span className={leg2Meta.venueConfirmed ? 'text-emerald-700 dark:text-emerald-300 font-semibold' : ''}>
                            {leg2Meta.venueName}, {leg2Meta.venueCity}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Monte Carlo League A Matrix */}
      <section className="rounded-xl border border-slate-200 dark:border-white/12 bg-white dark:bg-[#1A213B] overflow-hidden shadow-sm dark:shadow-none">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Monte Carlo League A Tournament Odds
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              1,000 full-tournament simulations from current group results (simulated projections)
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">Elo + Poisson Model</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-white/10 text-[11px] text-slate-500 dark:text-slate-400">
                <th className="py-3 pl-6 pr-3">Nation</th>
                <th className="py-3 px-3 text-right font-mono">Group</th>
                <th className="py-3 px-3 text-right font-mono">QF %</th>
                <th className="py-3 px-3 text-right font-mono">Semi-final %</th>
                <th className="py-3 px-3 text-right font-mono">Final %</th>
                <th className="py-3 px-3 text-right font-mono text-amber-600 dark:text-[#F7C72C]">Title %</th>
                <th className="py-3 pl-3 pr-6 text-right font-mono text-rose-600 dark:text-[#F04444]">
                  Auto-Rel %
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-white/8">
              {titleOdds.map((row) => (
                <tr key={row.team.id} className="hover:bg-slate-50 dark:hover:bg-white/[0.03] h-12">
                  <td className="pl-6 pr-3">
                    <button
                      type="button"
                      onClick={() => onSelectNation(row.team.id)}
                      className="flex items-center gap-2.5 text-slate-900 dark:text-white font-medium hover:text-blue-600 dark:hover:text-[#3B9DF5] cursor-pointer"
                    >
                      {showLogos ? (
                        <NationalFlag code={row.team.code} size="md" />
                      ) : (
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/10 font-mono text-[10px] font-bold text-slate-700 dark:text-slate-200">
                          {row.team.code}
                        </span>
                      )}
                      <span>{row.team.name}</span>
                    </button>
                  </td>
                  <td className="px-3 text-right font-mono text-xs text-slate-500 dark:text-slate-400">
                    {row.team.group}
                  </td>
                  <td className="px-3 text-right font-mono tabular-nums text-xs text-slate-700 dark:text-slate-200">
                    {row.qfPct}%
                  </td>
                  <td className="px-3 text-right font-mono tabular-nums text-xs text-slate-700 dark:text-slate-200">
                    {row.sfPct}%
                  </td>
                  <td className="px-3 text-right font-mono tabular-nums text-xs text-slate-700 dark:text-slate-200">
                    {row.finalPct}%
                  </td>
                  <td className="px-3 text-right font-mono tabular-nums text-sm font-bold text-amber-600 dark:text-[#F7C72C]">
                    {row.titlePct}%
                  </td>
                  <td className="pl-3 pr-6 text-right font-mono tabular-nums text-xs text-rose-600 dark:text-[#F04444]">
                    {row.relegationPct}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
