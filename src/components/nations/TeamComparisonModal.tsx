import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeftRight, Flame, ShieldAlert, Swords, Users, X } from 'lucide-react';
import { FixtureMatch, NationalTeam } from '../../types/competition';
import { buildH2HLast10Summary } from '../../data/h2hHistoryEngine';
import { INTERNATIONAL_RIVALRIES } from '../../data/history';
import { buildEstimatedSquadValuation } from '../../data/advancedModulesData';
import { buildHighestRatedXiForFormation } from '../../engine/squadAnalytics';
import { computeMatchProbabilities } from '../../engine/simulationEngine';
import { getNationalTeamColors } from '../../data/nationalTeamColors';
import { NationalFlag } from '../shared/NationalFlag';

interface TeamComparisonModalProps {
  isOpen: boolean;
  onClose: () => void;
  teams: NationalTeam[];
  fixtures: FixtureMatch[];
  initialTeamAId: string;
  initialTeamBId?: string;
  onSelectNation?: (teamId: string) => void;
}

export const TeamComparisonModal: React.FC<TeamComparisonModalProps> = ({
  isOpen,
  onClose,
  teams,
  fixtures,
  initialTeamAId,
  initialTeamBId,
  onSelectNation,
}) => {
  const sortedTeams = useMemo(
    () => [...teams].sort((a, b) => a.name.localeCompare(b.name)),
    [teams]
  );

  const [teamAId, setTeamAId] = useState(initialTeamAId);
  const [teamBId, setTeamBId] = useState(
    initialTeamBId && initialTeamBId !== initialTeamAId
      ? initialTeamBId
      : initialTeamAId === 'fra'
      ? 'esp'
      : 'fra'
  );
  const [venueContext, setVenueContext] = useState<'neutral' | 'homeA' | 'homeB'>('neutral');

  React.useEffect(() => {
    if (!isOpen) return;
    setTeamAId(initialTeamAId);
    if (initialTeamBId && initialTeamBId !== initialTeamAId) {
      setTeamBId(initialTeamBId);
    } else if (teamBId === initialTeamAId) {
      setTeamBId(initialTeamAId === 'fra' ? 'esp' : 'fra');
    }
  }, [isOpen, initialTeamAId, initialTeamBId]);

  const teamA = useMemo(
    () => teams.find((t) => t.id === teamAId) ?? teams[0],
    [teams, teamAId]
  );
  const teamB = useMemo(
    () =>
      teams.find((t) => t.id === teamBId && t.id !== teamA.id) ??
      teams.find((t) => t.id !== teamA.id) ??
      teams[1],
    [teams, teamBId, teamA.id]
  );

  const comparison = useMemo(() => {
    const h2hLast10 = buildH2HLast10Summary(teamA, teamB, fixtures);
    const rivalry = INTERNATIONAL_RIVALRIES.find(
      (r) =>
        (r.teamAId === teamA.id && r.teamBId === teamB.id) ||
        (r.teamAId === teamB.id && r.teamBId === teamA.id)
    );

    const aHistoricalWins = rivalry
      ? rivalry.teamAId === teamA.id
        ? rivalry.teamAWins
        : rivalry.teamBWins
      : h2hLast10.wins;
    const bHistoricalWins = rivalry
      ? rivalry.teamAId === teamA.id
        ? rivalry.teamBWins
        : rivalry.teamAWins
      : h2hLast10.losses;
    const historicalDraws = rivalry ? rivalry.draws : h2hLast10.draws;
    const totalMeetings = Math.max(1, aHistoricalWins + historicalDraws + bHistoricalWins);

    const aWinRatePct = Math.round((aHistoricalWins / totalMeetings) * 100);
    const drawRatePct = Math.round((historicalDraws / totalMeetings) * 100);
    const bWinRatePct = Math.max(0, 100 - aWinRatePct - drawRatePct);

    const valA = buildEstimatedSquadValuation(teamA);
    const valB = buildEstimatedSquadValuation(teamB);
    const xiA = buildHighestRatedXiForFormation(teamA, teamA.formation);
    const xiB = buildHighestRatedXiForFormation(teamB, teamB.formation);

    const probs =
      venueContext === 'homeB'
        ? computeMatchProbabilities(teamB, teamA, false)
        : computeMatchProbabilities(teamA, teamB, venueContext === 'neutral');

    const aWinProb = venueContext === 'homeB' ? probs.awayWinPct : probs.homeWinPct;
    const bWinProb = venueContext === 'homeB' ? probs.homeWinPct : probs.awayWinPct;
    const aXg = venueContext === 'homeB' ? probs.expectedAwayGoals : probs.expectedHomeGoals;
    const bXg = venueContext === 'homeB' ? probs.expectedHomeGoals : probs.expectedAwayGoals;

    // Projected Difficulty Rating (0-100) for Team A facing Team B, and vice versa
    const calcDifficulty = (self: NationalTeam, opp: NationalTeam, isAway: boolean) => {
      const eloPressure = 50 + (opp.eloRating - self.eloRating) / 8.5;
      const oppQuality = (opp.tactical.attack + opp.tactical.midfield + opp.tactical.defense + opp.tactical.pressing) / 4;
      const qualityBonus = (oppQuality - 74) * 0.65;
      const awayPenalty = isAway ? 7 : 0;
      const score = Math.max(18, Math.min(97, Math.round(eloPressure + qualityBonus + awayPenalty)));
      const tier =
        score >= 80
          ? 'Extreme Threat'
          : score >= 65
          ? 'High Difficulty'
          : score >= 48
          ? 'Balanced Test'
          : 'Favorable Matchup';
      return { score, tier };
    };

    const diffForA = calcDifficulty(teamA, teamB, venueContext === 'homeB');
    const diffForB = calcDifficulty(teamB, teamA, venueContext === 'homeA');

    return {
      h2hLast10,
      isCuratedRivalry: Boolean(rivalry),
      rivalryTitle: rivalry?.title ?? 'Modeled European H2H Balance',
      totalMeetings,
      aHistoricalWins,
      bHistoricalWins,
      historicalDraws,
      aWinRatePct,
      drawRatePct,
      bWinRatePct,
      valA,
      valB,
      xiA,
      xiB,
      aWinProb,
      drawProb: probs.drawPct,
      bWinProb,
      aXg,
      bXg,
      diffForA,
      diffForB,
    };
  }, [teamA, teamB, fixtures, venueContext]);

  const colorsA = getNationalTeamColors(teamA.id);
  const colorsB = getNationalTeamColors(teamB.id);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="National Team Comparison Modal"
          data-testid="team-comparison-modal"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl rounded-2xl bg-white dark:bg-[#0b132b] border border-slate-200 dark:border-white/15 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-3 bg-slate-50 dark:bg-[#080f24]">
              <div className="flex items-center gap-2.5">
                <Swords className="w-5 h-5 text-blue-600 dark:text-sky-300" />
                <div>
                  <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                    Side-by-Side Team Comparison &amp; Difficulty Rating
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Historical H2H win rates, squad age profiles &amp; simulated meeting difficulty projection
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close team comparison modal"
                data-testid="close-team-comparison-btn"
                className="p-2 rounded-lg hover:bg-slate-200 dark:hover:bg-white/10 text-slate-500 dark:text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 overflow-y-auto space-y-5">
              {/* Selectors + Venue */}
              <div className="grid grid-cols-1 md:grid-cols-11 gap-3 items-center">
                <div className="md:col-span-5 flex items-center gap-2 rounded-xl bg-slate-50 dark:bg-[#111938] border border-slate-200 dark:border-white/12 p-2.5">
                  <NationalFlag code={teamA.code} shape="diamond" size="sm" />
                  <select
                    aria-label="Select first national team"
                    data-testid="compare-select-a"
                    value={teamA.id}
                    onChange={(e) => setTeamAId(e.target.value)}
                    className="flex-1 bg-transparent text-xs font-bold text-slate-900 dark:text-white focus:outline-none cursor-pointer"
                  >
                    {sortedTeams.map((t) => (
                      <option key={t.id} value={t.id} className="bg-white dark:bg-[#0b132b]">
                        {t.name} ({t.code} · Elo {t.eloRating})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-1 flex justify-center">
                  <button
                    type="button"
                    onClick={() => {
                      const prevA = teamA.id;
                      setTeamAId(teamB.id);
                      setTeamBId(prevA);
                    }}
                    title="Swap teams"
                    className="p-2 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-blue-500/20 text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    <ArrowLeftRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="md:col-span-5 flex items-center gap-2 rounded-xl bg-slate-50 dark:bg-[#111938] border border-slate-200 dark:border-white/12 p-2.5">
                  <NationalFlag code={teamB.code} shape="diamond" size="sm" />
                  <select
                    aria-label="Select second national team"
                    data-testid="compare-select-b"
                    value={teamB.id}
                    onChange={(e) => setTeamBId(e.target.value)}
                    className="flex-1 bg-transparent text-xs font-bold text-slate-900 dark:text-white focus:outline-none cursor-pointer"
                  >
                    {sortedTeams
                      .filter((t) => t.id !== teamA.id)
                      .map((t) => (
                        <option key={t.id} value={t.id} className="bg-white dark:bg-[#0b132b]">
                          {t.name} ({t.code} · Elo {t.eloRating})
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              {/* Venue Selector for Projected Difficulty */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 dark:bg-[#0e1733] border border-slate-200 dark:border-white/10 px-3.5 py-2 text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  Next Simulated Meeting Venue:
                </span>
                <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-slate-200/70 dark:bg-[#080f24]">
                  {(
                    [
                      { id: 'homeA', label: `At ${teamA.code}` },
                      { id: 'neutral', label: 'Neutral Final' },
                      { id: 'homeB', label: `At ${teamB.code}` },
                    ] as const
                  ).map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setVenueContext(v.id)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                        venueContext === v.id
                          ? 'unl-active-tab text-white'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 1. Projected Difficulty Rating Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  {
                    team: teamA,
                    opp: teamB,
                    diff: comparison.diffForA,
                    winProb: comparison.aWinProb,
                    xg: comparison.aXg,
                    accent: colorsA.accent,
                  },
                  {
                    team: teamB,
                    opp: teamA,
                    diff: comparison.diffForB,
                    winProb: comparison.bWinProb,
                    xg: comparison.bXg,
                    accent: colorsB.accent,
                  },
                ].map((side) => (
                  <div
                    key={side.team.id}
                    data-testid={`difficulty-card-${side.team.id}`}
                    className="rounded-xl bg-slate-50 dark:bg-[#101938] border border-slate-200 dark:border-white/12 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <NationalFlag code={side.team.code} shape="diamond" size="md" />
                        <div>
                          <div className="text-sm font-bold text-slate-900 dark:text-white">
                            {side.team.name}
                          </div>
                          <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                            Facing {side.opp.code} · League {side.team.league} · FIFA #{side.team.fifaRank}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                          side.diff.score >= 80
                            ? 'bg-rose-500/20 text-rose-700 dark:text-rose-300'
                            : side.diff.score >= 65
                            ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                            : 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                        }`}
                      >
                        {side.diff.tier}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-300">
                          <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
                          <span>Projected Difficulty Rating (Sim)</span>
                        </span>
                        <span className="font-mono font-extrabold text-base text-slate-900 dark:text-white tabular-nums">
                          {side.diff.score}/100
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-200 dark:bg-[#080f24] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${side.diff.score}%`,
                            backgroundColor:
                              side.diff.score >= 75
                                ? '#EF4444'
                                : side.diff.score >= 55
                                ? '#F59E0B'
                                : '#22C55E',
                          }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] font-mono text-slate-600 dark:text-slate-300 pt-1 border-t border-slate-200 dark:border-white/10">
                      <span>Sim Win Prob: <strong className="text-slate-900 dark:text-white">{side.winProb}%</strong></span>
                      <span>Proj. xG: <strong className="text-slate-900 dark:text-white">{side.xg}</strong></span>
                      <span>Draw: {comparison.drawProb}%</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* 2. Historical H2H Win Rates */}
              <div className="rounded-xl bg-slate-50 dark:bg-[#101938] border border-slate-200 dark:border-white/12 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                    <Flame className="w-4 h-4 text-amber-500" />
                    <span>Historical H2H Win Rates · {comparison.rivalryTitle}</span>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-sky-500/15 text-blue-700 dark:text-sky-300 font-semibold">
                    {comparison.isCuratedRivalry ? 'VERIFIED ARCHIVE' : 'ELO H2H MODEL'} · {comparison.totalMeetings} MEETINGS
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-lg bg-white dark:bg-[#080f24] border border-slate-200 dark:border-white/10 p-2.5">
                    <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      {teamA.code} Win Rate
                    </div>
                    <div className="font-mono text-xl font-extrabold text-emerald-600 dark:text-[#2FC85D] tabular-nums">
                      {comparison.aWinRatePct}%
                    </div>
                    <div className="text-[10px] font-mono text-slate-500">
                      {comparison.aHistoricalWins} wins (L10: {comparison.h2hLast10.wins}W)
                    </div>
                  </div>
                  <div className="rounded-lg bg-white dark:bg-[#080f24] border border-slate-200 dark:border-white/10 p-2.5">
                    <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      Draw Rate
                    </div>
                    <div className="font-mono text-xl font-extrabold text-amber-600 dark:text-[#F5B800] tabular-nums">
                      {comparison.drawRatePct}%
                    </div>
                    <div className="text-[10px] font-mono text-slate-500">
                      {comparison.historicalDraws} draws (L10: {comparison.h2hLast10.draws}D)
                    </div>
                  </div>
                  <div className="rounded-lg bg-white dark:bg-[#080f24] border border-slate-200 dark:border-white/10 p-2.5">
                    <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      {teamB.code} Win Rate
                    </div>
                    <div className="font-mono text-xl font-extrabold text-blue-600 dark:text-sky-300 tabular-nums">
                      {comparison.bWinRatePct}%
                    </div>
                    <div className="text-[10px] font-mono text-slate-500">
                      {comparison.bHistoricalWins} wins (L10: {comparison.h2hLast10.losses}W)
                    </div>
                  </div>
                </div>

                <div className="h-2.5 rounded-full overflow-hidden flex bg-slate-200 dark:bg-[#080f24]">
                  <div className="bg-emerald-500" style={{ width: `${comparison.aWinRatePct}%` }} />
                  <div className="bg-amber-400" style={{ width: `${comparison.drawRatePct}%` }} />
                  <div className="bg-sky-500" style={{ width: `${comparison.bWinRatePct}%` }} />
                </div>
              </div>

              {/* 3. Current Squad Age & Tactical Profile Comparison */}
              <div className="rounded-xl bg-slate-50 dark:bg-[#101938] border border-slate-200 dark:border-white/12 p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                  <Users className="w-4 h-4 text-blue-600 dark:text-sky-300" />
                  <span>Current Squad Age, Formation XI OVR &amp; Tactical Metrics</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                  <div className="rounded-lg bg-white dark:bg-[#080f24] border border-slate-200 dark:border-white/10 p-2.5">
                    <div className="text-[10px] font-mono text-slate-500">{teamA.code} Squad Age</div>
                    <div className="font-mono text-lg font-extrabold text-slate-900 dark:text-white">
                      {comparison.valA.avgPlayerAge} yrs
                    </div>
                    <div className="text-[10px] text-emerald-600 dark:text-emerald-300 font-mono">
                      {comparison.valA.youngCorePct}% U24 core
                    </div>
                  </div>
                  <div className="rounded-lg bg-white dark:bg-[#080f24] border border-slate-200 dark:border-white/10 p-2.5">
                    <div className="text-[10px] font-mono text-slate-500">{teamB.code} Squad Age</div>
                    <div className="font-mono text-lg font-extrabold text-slate-900 dark:text-white">
                      {comparison.valB.avgPlayerAge} yrs
                    </div>
                    <div className="text-[10px] text-sky-600 dark:text-sky-300 font-mono">
                      {comparison.valB.youngCorePct}% U24 core
                    </div>
                  </div>
                  <div className="rounded-lg bg-white dark:bg-[#080f24] border border-slate-200 dark:border-white/10 p-2.5">
                    <div className="text-[10px] font-mono text-slate-500">{teamA.code} Avg XI OVR</div>
                    <div className="font-mono text-lg font-extrabold text-slate-900 dark:text-white">
                      {comparison.xiA.averageRating}
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono">{teamA.formation}</div>
                  </div>
                  <div className="rounded-lg bg-white dark:bg-[#080f24] border border-slate-200 dark:border-white/10 p-2.5">
                    <div className="text-[10px] font-mono text-slate-500">{teamB.code} Avg XI OVR</div>
                    <div className="font-mono text-lg font-extrabold text-slate-900 dark:text-white">
                      {comparison.xiB.averageRating}
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono">{teamB.formation}</div>
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  {(
                    [
                      { label: 'Attack', a: teamA.tactical.attack, b: teamB.tactical.attack },
                      { label: 'Midfield', a: teamA.tactical.midfield, b: teamB.tactical.midfield },
                      { label: 'Defense', a: teamA.tactical.defense, b: teamB.tactical.defense },
                      { label: 'Pressing', a: teamA.tactical.pressing, b: teamB.tactical.pressing },
                    ] as const
                  ).map((m) => (
                    <div key={m.label} className="space-y-1 text-[11px]">
                      <div className="flex justify-between font-mono">
                        <span className="font-bold text-emerald-600 dark:text-[#2FC85D]">{m.a}</span>
                        <span className="font-sans font-semibold text-slate-600 dark:text-slate-300">
                          {m.label}
                        </span>
                        <span className="font-bold text-blue-600 dark:text-sky-300">{m.b}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 h-1.5">
                        <div className="bg-slate-200 dark:bg-[#080f24] rounded-l-full overflow-hidden flex justify-end">
                          <div className="h-full bg-emerald-500" style={{ width: `${m.a}%` }} />
                        </div>
                        <div className="bg-slate-200 dark:bg-[#080f24] rounded-r-full overflow-hidden">
                          <div className="h-full bg-sky-500" style={{ width: `${m.b}%` }} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="px-5 py-3 border-t border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-2 bg-slate-50 dark:bg-[#080f24] text-xs">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Simulated difficulty &amp; squad age estimates calibrate Elo, tactical attributes, and venue advantage.
              </span>
              <div className="flex items-center gap-2">
                {onSelectNation && (
                  <button
                    type="button"
                    onClick={() => {
                      onSelectNation(teamB.id);
                      onClose();
                    }}
                    className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold cursor-pointer"
                  >
                    Open {teamB.code} Hub
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-white/10 text-slate-700 dark:text-slate-200 font-semibold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
