import React, { useMemo, useState } from 'react';
import * as d3 from 'd3';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Award,
  BarChart2,
  Calendar,
  Compass,
  Crosshair,
  Flame,
  GitBranch,
  Grid3X3,
  History as HistoryIcon,
  MapPin,
  Search,
  Shield,
  Sparkles,
  Swords,
  TrendingUp,
  Trophy,
  Users,
} from 'lucide-react';
import {
  FixtureMatch,
  GroupId,
  GroupStandingRow,
  InternationalPlayer,
  KnockoutTie,
  LeagueId,
  NationalTeam,
  SimulationProbability,
} from '../../types/competition';
import {
  HISTORICAL_EDITIONS,
  INTERNATIONAL_RIVALRIES,
  parseFinalGoalscorers,
} from '../../data/history';
import { NATIONAL_HEAD_COACHES } from '../../data/nationalHeadCoaches';
import { getNationalTeamColors } from '../../data/nationalTeamColors';
import { OFFICIAL_TROPHY_IMAGE } from '../../data/teamPhotos';
import { NationalFlag } from '../shared/NationalFlag';
import { PersonPortrait } from '../shared/PersonPortrait';
import { LeagueDiamondBadge } from '../shared/NationsBrand';
import { ProLab16Suite } from './ProLab16Suite';

interface BaseFilterProps {
  teams: NationalTeam[];
  fixtures: FixtureMatch[];
  leagueFilter: 'ALL' | LeagueId;
  selectedNationId: string;
  showLogos: boolean;
  onSelectNation: (teamId: string) => void;
}

/* ============================================================================
 * 1. All-Time H2H Interactive Explorer
 * ============================================================================ */
export const AllTimeH2HSection: React.FC<
  BaseFilterProps & {
    onOpenMatchInCentre?: (fixtureId: string) => void;
  }
> = ({ teams, fixtures, selectedNationId, showLogos, onSelectNation, onOpenMatchInCentre }) => {
  const sortedTeams = useMemo(
    () => [...teams].sort((a, b) => a.name.localeCompare(b.name)),
    [teams]
  );

  const [teamAId, setTeamAId] = useState<string>(
    selectedNationId !== 'ALL' ? selectedNationId : 'esp'
  );
  const [teamBId, setTeamBId] = useState<string>(
    selectedNationId === 'cro' ? 'esp' : 'cro'
  );

  const activeTeamAId =
    selectedNationId !== 'ALL' && selectedNationId !== teamBId ? selectedNationId : teamAId;

  const teamA = useMemo(
    () => teams.find((t) => t.id === activeTeamAId) ?? teams[0],
    [teams, activeTeamAId]
  );
  const teamB = useMemo(
    () => teams.find((t) => t.id === teamBId && t.id !== teamA.id) ?? teams.find((t) => t.id !== teamA.id) ?? teams[1],
    [teams, teamBId, teamA.id]
  );

  const rivalryMatch = useMemo(
    () =>
      INTERNATIONAL_RIVALRIES.find(
        (r) =>
          (r.teamAId === teamA.id && r.teamBId === teamB.id) ||
          (r.teamAId === teamB.id && r.teamBId === teamA.id)
      ),
    [teamA.id, teamB.id]
  );

  const cycleMeetings = useMemo(
    () =>
      fixtures.filter(
        (f) =>
          (f.homeTeamId === teamA.id && f.awayTeamId === teamB.id) ||
          (f.homeTeamId === teamB.id && f.awayTeamId === teamA.id)
      ),
    [fixtures, teamA.id, teamB.id]
  );

  // Derive realistic deterministic historical H2H or use exact curated rivalry counts
  const h2hSummary = useMemo(() => {
    if (rivalryMatch) {
      const aFirst = rivalryMatch.teamAId === teamA.id;
      return {
        isVerifiedRivalry: true,
        title: rivalryMatch.title,
        tier: rivalryMatch.tier,
        totalMeetings: rivalryMatch.meetings,
        aWins: aFirst ? rivalryMatch.teamAWins : rivalryMatch.teamBWins,
        draws: rivalryMatch.draws,
        bWins: aFirst ? rivalryMatch.teamBWins : rivalryMatch.teamAWins,
        unlMeetings: rivalryMatch.unlMeetings,
        lastMeeting: rivalryMatch.lastMeeting,
        summary: rivalryMatch.summary,
      };
    }

    let aCycleW = 0;
    let bCycleW = 0;
    let cycleD = 0;
    for (const fx of cycleMeetings) {
      if (fx.status !== 'finished' || fx.homeScore === null || fx.awayScore === null) continue;
      if (fx.homeScore === fx.awayScore) {
        cycleD += 1;
      } else {
        const winner = fx.homeScore > fx.awayScore ? fx.homeTeamId : fx.awayTeamId;
        if (winner === teamA.id) aCycleW += 1;
        else bCycleW += 1;
      }
    }

    const eloGap = teamA.eloRating - teamB.eloRating;
    const baseMeetings =
      Math.max(4, Math.min(26, Math.round(14 - Math.abs(teamA.fifaRank - teamB.fifaRank) * 0.2))) +
      cycleMeetings.filter((f) => f.status === 'finished').length;
    const aShare = 1 / (1 + Math.pow(10, -eloGap / 400));
    const drawShare = 0.24;
    const histDecided = Math.max(2, baseMeetings - Math.round(baseMeetings * drawShare));
    const aWins = Math.max(aCycleW, Math.round(histDecided * aShare));
    const bWins = Math.max(bCycleW, histDecided - aWins);
    const draws = Math.max(cycleD, baseMeetings - aWins - bWins);

    return {
      isVerifiedRivalry: false,
      title: `${teamA.name} vs ${teamB.name} Comparative Ledger`,
      tier: 'Head-to-Head Model' as const,
      totalMeetings: aWins + draws + bWins,
      aWins,
      draws,
      bWins,
      unlMeetings: cycleMeetings.filter((f) => f.status === 'finished').length,
      lastMeeting:
        cycleMeetings.find((f) => f.status === 'finished')
          ? `${cycleMeetings.find((f) => f.status === 'finished')?.date} (2026–27 UNL)`
          : 'Pre-2026 European Qualifier / Friendly',
      summary:
        'Modeled all-time European balance combining verified 2026–27 Nations League outcomes with historical UEFA Elo differential.',
    };
  }, [rivalryMatch, cycleMeetings, teamA, teamB]);

  const eloAProb = Math.round((1 / (1 + Math.pow(10, (teamB.eloRating - teamA.eloRating) / 400))) * 100);
  const eloBProb = 100 - eloAProb;
  const totalH2H = Math.max(1, h2hSummary.totalMeetings);

  return (
    <section
      data-testid="all-time-h2h-section"
      className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-5 space-y-5"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-blue-700 dark:text-sky-300">
            <Swords className="w-4 h-4" />
            <span>54-Association Head-to-Head Explorer &amp; Historic Rivalries</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
            All-Time H2H Comparator
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Select Nation A for H2H"
            value={teamA.id}
            onChange={(e) => setTeamAId(e.target.value)}
            className="rounded-xl bg-slate-100 dark:bg-[#0a1024] border border-slate-300 dark:border-white/15 px-3 py-1.5 text-xs font-semibold text-slate-900 dark:text-white"
          >
            {sortedTeams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.code})
              </option>
            ))}
          </select>
          <span className="font-mono text-xs font-bold text-slate-500 dark:text-slate-400">vs</span>
          <select
            aria-label="Select Nation B for H2H"
            value={teamB.id}
            onChange={(e) => setTeamBId(e.target.value)}
            className="rounded-xl bg-slate-100 dark:bg-[#0a1024] border border-slate-300 dark:border-white/15 px-3 py-1.5 text-xs font-semibold text-slate-900 dark:text-white"
          >
            {sortedTeams
              .filter((t) => t.id !== teamA.id)
              .map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.code})
                </option>
              ))}
          </select>
        </div>
      </div>

      {/* Quick Classic Rivalries Presets */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400 mr-1">
          Classic Rivalries:
        </span>
        {INTERNATIONAL_RIVALRIES.map((riv) => {
          const isActive =
            (riv.teamAId === teamA.id && riv.teamBId === teamB.id) ||
            (riv.teamAId === teamB.id && riv.teamBId === teamA.id);
          return (
            <button
              key={riv.id}
              type="button"
              onClick={() => {
                setTeamAId(riv.teamAId);
                setTeamBId(riv.teamBId);
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                isActive
                  ? 'unl-active-tab text-white'
                  : 'bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-blue-400'
              }`}
            >
              {riv.teamAId.toUpperCase()} vs {riv.teamBId.toUpperCase()} · {riv.title}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: H2H Record & Distribution */}
        <div className="lg:col-span-7 rounded-2xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">{h2hSummary.title}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {h2hSummary.totalMeetings} meetings · {h2hSummary.unlMeetings} in UNL · Last: {h2hSummary.lastMeeting}
              </div>
            </div>
            <span
              className={`font-mono text-[10px] px-2 py-0.5 rounded font-semibold shrink-0 ${
                h2hSummary.isVerifiedRivalry
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-[#2FC85D]'
                  : 'bg-sky-500/15 text-blue-700 dark:text-sky-300'
              }`}
            >
              {h2hSummary.isVerifiedRivalry ? 'VERIFIED ARCHIVE' : 'ELO H2H MODEL'}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3 items-center text-center">
            <button
              type="button"
              onClick={() => onSelectNation(teamA.id)}
              className="rounded-xl bg-white dark:bg-[#111938] border border-slate-200 dark:border-white/10 p-3 hover:border-blue-400 cursor-pointer flex flex-col items-center gap-1.5"
            >
              {showLogos && <NationalFlag code={teamA.code} shape="diamond" size="md" />}
              <div className="text-xs font-bold text-slate-900 dark:text-white">{teamA.name}</div>
              <div className="font-mono text-2xl font-extrabold text-emerald-700 dark:text-[#2FC85D] tabular-nums">
                {h2hSummary.aWins} W
              </div>
              <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                Elo {teamA.eloRating} · {eloAProb}% edge
              </div>
            </button>

            <div className="rounded-xl bg-white dark:bg-[#111938] border border-slate-200 dark:border-white/10 p-3 flex flex-col items-center justify-center gap-1">
              <div className="text-[10px] font-mono uppercase text-slate-500 dark:text-slate-400">
                Draws
              </div>
              <div className="font-mono text-2xl font-extrabold text-amber-600 dark:text-[#F5B800] tabular-nums">
                {h2hSummary.draws}
              </div>
              <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                {Math.round((h2hSummary.draws / totalH2H) * 100)}% draw rate
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSelectNation(teamB.id)}
              className="rounded-xl bg-white dark:bg-[#111938] border border-slate-200 dark:border-white/10 p-3 hover:border-blue-400 cursor-pointer flex flex-col items-center gap-1.5"
            >
              {showLogos && <NationalFlag code={teamB.code} shape="diamond" size="md" />}
              <div className="text-xs font-bold text-slate-900 dark:text-white">{teamB.name}</div>
              <div className="font-mono text-2xl font-extrabold text-blue-700 dark:text-sky-300 tabular-nums">
                {h2hSummary.bWins} W
              </div>
              <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                Elo {teamB.eloRating} · {eloBProb}% edge
              </div>
            </button>
          </div>

          {/* Stacked H2H Bar */}
          <div className="space-y-1.5">
            <div className="h-3 rounded-full overflow-hidden flex bg-slate-200 dark:bg-[#141d3c]">
              <div
                className="bg-[#22B14C] transition-all duration-300"
                style={{ width: `${(h2hSummary.aWins / totalH2H) * 100}%` }}
                title={`${teamA.name}: ${h2hSummary.aWins} wins`}
              />
              <div
                className="bg-[#F5B800] transition-all duration-300"
                style={{ width: `${(h2hSummary.draws / totalH2H) * 100}%` }}
                title={`Draws: ${h2hSummary.draws}`}
              />
              <div
                className="bg-[#2B8CE5] transition-all duration-300"
                style={{ width: `${(h2hSummary.bWins / totalH2H) * 100}%` }}
                title={`${teamB.name}: ${h2hSummary.bWins} wins`}
              />
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">{h2hSummary.summary}</p>
          </div>

          {cycleMeetings.length > 0 && (
            <div className="pt-2 border-t border-slate-200 dark:border-white/10 space-y-2">
              <div className="text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400">
                2026–27 Cycle Fixtures ({cycleMeetings.length})
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {cycleMeetings.map((fx) => {
                  const h = teams.find((t) => t.id === fx.homeTeamId);
                  const a = teams.find((t) => t.id === fx.awayTeamId);
                  return (
                    <button
                      key={fx.id}
                      type="button"
                      onClick={() => onOpenMatchInCentre?.(fx.id)}
                      className="flex items-center justify-between rounded-lg bg-white dark:bg-[#111938] border border-slate-200 dark:border-white/10 px-3 py-2 text-xs hover:border-blue-400 cursor-pointer"
                    >
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {h?.code} vs {a?.code}
                      </span>
                      <span className="font-mono font-bold text-emerald-700 dark:text-[#2FC85D]">
                        {fx.status === 'finished' ? `${fx.homeScore}–${fx.awayScore}` : fx.date}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right: Tactical Head-to-Head Attribute Bars */}
        <div className="lg:col-span-5 rounded-2xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-4 sm:p-5 space-y-3">
          <div className="text-xs font-bold text-slate-900 dark:text-white">
            Tactical Profile Comparison ({teamA.code} vs {teamB.code})
          </div>
          {(
            [
              { label: 'Attack', a: teamA.tactical.attack, b: teamB.tactical.attack },
              { label: 'Midfield', a: teamA.tactical.midfield, b: teamB.tactical.midfield },
              { label: 'Defense', a: teamA.tactical.defense, b: teamB.tactical.defense },
              { label: 'Pressing', a: teamA.tactical.pressing, b: teamB.tactical.pressing },
              { label: 'Set Pieces', a: teamA.tactical.setPieces, b: teamB.tactical.setPieces },
              { label: 'Possession %', a: teamA.tactical.possession, b: teamB.tactical.possession },
            ] as const
          ).map((metric) => (
            <div key={metric.label} className="space-y-1 text-[11px]">
              <div className="flex items-center justify-between font-mono tabular-nums">
                <span className="font-bold text-emerald-700 dark:text-[#2FC85D]">{metric.a}</span>
                <span className="font-sans text-slate-600 dark:text-slate-300 font-semibold">
                  {metric.label}
                </span>
                <span className="font-bold text-blue-700 dark:text-sky-300">{metric.b}</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 h-2">
                <div className="bg-slate-200 dark:bg-[#141d3c] rounded-l-full overflow-hidden flex justify-end">
                  <div
                    className="h-full bg-[#22B14C] rounded-l-full"
                    style={{ width: `${Math.min(100, metric.a)}%` }}
                  />
                </div>
                <div className="bg-slate-200 dark:bg-[#141d3c] rounded-r-full overflow-hidden">
                  <div
                    className="h-full bg-[#2B8CE5] rounded-r-full"
                    style={{ width: `${Math.min(100, metric.b)}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

/* ============================================================================
 * 2. Road to Final (D3) Interactive Flow Tree
 * ============================================================================ */
export const RoadToFinalD3Section: React.FC<{
  teams: NationalTeam[];
  quarterFinals: KnockoutTie[];
  semiFinals: KnockoutTie[];
  finalTie: KnockoutTie | null;
  titleOdds: SimulationProbability[];
  selectedNationId: string;
  onSelectNation: (teamId: string) => void;
  onOpenQuarterfinals?: () => void;
}> = ({
  teams,
  quarterFinals,
  semiFinals,
  finalTie,
  titleOdds,
  selectedNationId,
  onSelectNation,
  onOpenQuarterfinals,
}) => {
  const teamById = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);
  const oddsById = useMemo(() => new Map(titleOdds.map((o) => [o.team.id, o])), [titleOdds]);
  const [hoveredTeamId, setHoveredTeamId] = useState<string | null>(null);

  const bracketLayout = useMemo(() => {
    const width = 920;
    const height = 380;
    const xScale = d3.scalePoint<number>().domain([0, 1, 2, 3]).range([75, width - 95]);

    const qfNodes = quarterFinals.slice(0, 4).map((tie, idx) => {
      const y = 55 + idx * 90;
      const home = tie.homeTeamId ? teamById.get(tie.homeTeamId) : undefined;
      const away = tie.awayTeamId ? teamById.get(tie.awayTeamId) : undefined;
      const winner = tie.winnerId ? teamById.get(tie.winnerId) : undefined;
      return {
        id: tie.id,
        label: `${home?.code ?? 'TBD'} vs ${away?.code ?? 'TBD'}`,
        sub: winner ? `Adv: ${winner.code}` : tie.label,
        teamIds: [tie.homeTeamId, tie.awayTeamId].filter((x): x is string => Boolean(x)),
        winnerId: tie.winnerId,
        x: xScale(0) ?? 75,
        y,
      };
    });

    const sfTop = semiFinals[0];
    const sfBottom = semiFinals[1];
    const sfNodes = [
      {
        id: 'SF1',
        label: sfTop
          ? `${teamById.get(sfTop.homeTeamId ?? '')?.code ?? 'W QF1'} vs ${teamById.get(sfTop.awayTeamId ?? '')?.code ?? 'W QF3'}`
          : 'Semi-Final 1 (QF1 × QF3)',
        sub: sfTop?.winnerId ? `Adv: ${teamById.get(sfTop.winnerId)?.code}` : 'Jun 2027',
        winnerId: sfTop?.winnerId ?? null,
        teamIds: [sfTop?.homeTeamId, sfTop?.awayTeamId].filter((x): x is string => Boolean(x)),
        x: xScale(1) ?? 330,
        y: 120,
      },
      {
        id: 'SF2',
        label: sfBottom
          ? `${teamById.get(sfBottom.homeTeamId ?? '')?.code ?? 'W QF2'} vs ${teamById.get(sfBottom.awayTeamId ?? '')?.code ?? 'W QF4'}`
          : 'Semi-Final 2 (QF2 × QF4)',
        sub: sfBottom?.winnerId ? `Adv: ${teamById.get(sfBottom.winnerId)?.code}` : 'Jun 2027',
        winnerId: sfBottom?.winnerId ?? null,
        teamIds: [sfBottom?.homeTeamId, sfBottom?.awayTeamId].filter((x): x is string => Boolean(x)),
        x: xScale(1) ?? 330,
        y: 260,
      },
    ];

    const finalNode = {
      id: 'FINAL',
      label: finalTie
        ? `${teamById.get(finalTie.homeTeamId ?? '')?.code ?? 'SF1'} vs ${teamById.get(finalTie.awayTeamId ?? '')?.code ?? 'SF2'}`
        : '2027 UNL Final',
      sub: finalTie?.winnerId ? `Winner: ${teamById.get(finalTie.winnerId)?.name}` : '13 Jun 2027',
      winnerId: finalTie?.winnerId ?? null,
      teamIds: [finalTie?.homeTeamId, finalTie?.awayTeamId].filter((x): x is string => Boolean(x)),
      x: xScale(2) ?? 585,
      y: 190,
    };

    const trophyNode = {
      id: 'CHAMPION',
      label: finalTie?.winnerId ? teamById.get(finalTie.winnerId)?.code ?? 'CHAMP' : 'TROPHY',
      sub: finalTie?.winnerId ? '2026–27 Champions' : 'Spiral Silverware',
      x: xScale(3) ?? 825,
      y: 190,
    };

    const linkGen = d3.linkHorizontal<{ source: [number, number]; target: [number, number] }, [number, number]>();

    const paths: Array<{ id: string; d: string; highlighted: boolean }> = [];
    // App wiring: QF1(0) & QF3(2) -> SF1(0); QF2(1) & QF4(3) -> SF2(1)
    const pairs: Array<[number, number]> = [
      [0, 0],
      [2, 0],
      [1, 1],
      [3, 1],
    ];
    for (const [qIdx, sIdx] of pairs) {
      const q = qfNodes[qIdx];
      const s = sfNodes[sIdx];
      if (!q || !s) continue;
      const d =
        linkGen({
          source: [q.x + 68, q.y],
          target: [s.x - 74, s.y],
        }) ?? '';
      const activeTeam = hoveredTeamId ?? (selectedNationId !== 'ALL' ? selectedNationId : null);
      paths.push({
        id: `${q.id}-${s.id}`,
        d,
        highlighted: Boolean(activeTeam && q.teamIds.includes(activeTeam)),
      });
    }

    for (const s of sfNodes) {
      const d =
        linkGen({
          source: [s.x + 74, s.y],
          target: [finalNode.x - 72, finalNode.y],
        }) ?? '';
      const activeTeam = hoveredTeamId ?? (selectedNationId !== 'ALL' ? selectedNationId : null);
      paths.push({
        id: `${s.id}-FINAL`,
        d,
        highlighted: Boolean(activeTeam && s.teamIds.includes(activeTeam)),
      });
    }

    const finalToTrophy =
      linkGen({
        source: [finalNode.x + 72, finalNode.y],
        target: [trophyNode.x - 56, trophyNode.y],
      }) ?? '';
    paths.push({
      id: 'FINAL-CHAMP',
      d: finalToTrophy,
      highlighted: Boolean(finalTie?.winnerId),
    });

    return { width, height, qfNodes, sfNodes, finalNode, trophyNode, paths };
  }, [quarterFinals, semiFinals, finalTie, teamById, hoveredTeamId, selectedNationId]);

  const topContenders = titleOdds.slice(0, 8);

  return (
    <section
      data-testid="road-to-final-d3"
      className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-5 space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-blue-700 dark:text-sky-300">
            <GitBranch className="w-4 h-4" />
            <span>D3 Cubic Bezier Knockout Progression &amp; Monte Carlo Title Funnel</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
            Road to Final (D3)
          </h2>
        </div>

        {onOpenQuarterfinals && (
          <button
            type="button"
            onClick={onOpenQuarterfinals}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl unl-active-tab text-white text-xs font-semibold cursor-pointer self-start"
          >
            <span>Open Broadcast Bracket</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="overflow-x-auto rounded-2xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3">
        <svg
          viewBox={`0 0 ${bracketLayout.width} ${bracketLayout.height}`}
          className="w-full min-w-[700px] h-auto"
          role="img"
          aria-label="D3 Road to Final knockout bracket tree"
        >
          {/* Stage column headers */}
          <text x="75" y="18" textAnchor="middle" fill="var(--unl-svg-muted)" fontSize="10" fontFamily="JetBrains Mono, monospace">
            QUARTER-FINALS
          </text>
          <text x={bracketLayout.sfNodes[0].x} y="18" textAnchor="middle" fill="var(--unl-svg-muted)" fontSize="10" fontFamily="JetBrains Mono, monospace">
            SEMI-FINALS (QF1×QF3 / QF2×QF4)
          </text>
          <text x={bracketLayout.finalNode.x} y="18" textAnchor="middle" fill="var(--unl-svg-muted)" fontSize="10" fontFamily="JetBrains Mono, monospace">
            2027 FINAL
          </text>
          <text x={bracketLayout.trophyNode.x} y="18" textAnchor="middle" fill="#F5B800" fontSize="10" fontWeight="bold" fontFamily="JetBrains Mono, monospace">
            CHAMPION
          </text>

          {/* D3 Cubic Bezier Connectors (Animated Road to Victory Highlight) */}
          {bracketLayout.paths.map((p) =>
            p.highlighted ? (
              <motion.path
                key={`${p.id}-${hoveredTeamId ?? selectedNationId}-${finalTie?.winnerId ?? ''}`}
                d={p.d}
                fill="none"
                stroke="#22B14C"
                strokeWidth={3.2}
                strokeOpacity={0.95}
                strokeLinecap="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              />
            ) : (
              <path
                key={p.id}
                d={p.d}
                fill="none"
                stroke="var(--unl-svg-stroke)"
                strokeWidth={1.5}
                strokeOpacity={0.55}
              />
            )
          )}

          {/* QF Nodes */}
          {bracketLayout.qfNodes.map((node) => {
            const active =
              (hoveredTeamId && node.teamIds.includes(hoveredTeamId)) ||
              (selectedNationId !== 'ALL' && node.teamIds.includes(selectedNationId));
            return (
              <g
                key={node.id}
                transform={`translate(${node.x},${node.y})`}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredTeamId(node.teamIds[0] ?? null)}
                onMouseLeave={() => setHoveredTeamId(null)}
                onClick={() => node.teamIds[0] && onSelectNation(node.teamIds[0])}
              >
                <rect
                  x="-68"
                  y="-22"
                  width="136"
                  height="44"
                  rx="8"
                  fill="var(--unl-svg-surface, #111938)"
                  stroke={active ? '#22B14C' : 'var(--unl-svg-stroke)'}
                  strokeWidth={active ? 2 : 1.2}
                />
                <text x="0" y="-3" textAnchor="middle" fill="var(--unl-svg-text)" fontSize="11.5" fontWeight="bold" fontFamily="JetBrains Mono, monospace">
                  {node.label}
                </text>
                <text x="0" y="13" textAnchor="middle" fill="#2FC85D" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
                  {node.sub}
                </text>
              </g>
            );
          })}

          {/* SF Nodes */}
          {bracketLayout.sfNodes.map((node) => (
            <g key={node.id} transform={`translate(${node.x},${node.y})`}>
              <rect
                x="-74"
                y="-22"
                width="148"
                height="44"
                rx="8"
                fill="var(--unl-svg-surface, #111938)"
                stroke={node.winnerId ? '#22B14C' : 'var(--unl-svg-stroke)'}
                strokeWidth="1.4"
              />
              <text x="0" y="-3" textAnchor="middle" fill="var(--unl-svg-text)" fontSize="11" fontWeight="bold" fontFamily="JetBrains Mono, monospace">
                {node.label}
              </text>
              <text x="0" y="13" textAnchor="middle" fill="var(--unl-svg-muted)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
                {node.sub}
              </text>
            </g>
          ))}

          {/* Final Node */}
          <g transform={`translate(${bracketLayout.finalNode.x},${bracketLayout.finalNode.y})`}>
            <rect
              x="-72"
              y="-24"
              width="144"
              height="48"
              rx="10"
              fill="var(--unl-svg-surface, #111938)"
              stroke="#2B8CE5"
              strokeWidth="1.8"
            />
            <text x="0" y="-3" textAnchor="middle" fill="var(--unl-svg-text)" fontSize="11.5" fontWeight="bold" fontFamily="JetBrains Mono, monospace">
              {bracketLayout.finalNode.label}
            </text>
            <text x="0" y="14" textAnchor="middle" fill="#60A5FA" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
              {bracketLayout.finalNode.sub}
            </text>
          </g>

          {/* Trophy Node */}
          <g transform={`translate(${bracketLayout.trophyNode.x},${bracketLayout.trophyNode.y})`}>
            <rect
              x="-56"
              y="-26"
              width="112"
              height="52"
              rx="12"
              fill="rgba(245,184,0,0.12)"
              stroke="#F5B800"
              strokeWidth="1.8"
            />
            <text x="0" y="-3" textAnchor="middle" fill="#F5B800" fontSize="13" fontWeight="bold" fontFamily="JetBrains Mono, monospace">
              {bracketLayout.trophyNode.label}
            </text>
            <text x="0" y="14" textAnchor="middle" fill="var(--unl-svg-muted)" fontSize="9" fontFamily="JetBrains Mono, monospace">
              {bracketLayout.trophyNode.sub}
            </text>
          </g>
        </svg>
      </div>

      {/* Top 8 Title Probability Ribbons */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
        {topContenders.map((o) => {
          const isFocus = hoveredTeamId === o.team.id || selectedNationId === o.team.id;
          return (
            <button
              key={o.team.id}
              type="button"
              onMouseEnter={() => setHoveredTeamId(o.team.id)}
              onMouseLeave={() => setHoveredTeamId(null)}
              onClick={() => onSelectNation(o.team.id)}
              className={`rounded-xl border p-2.5 text-left cursor-pointer transition-colors ${
                isFocus
                  ? 'border-emerald-500 bg-emerald-500/10'
                  : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0a1024] hover:border-blue-400'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <NationalFlag code={o.team.code} shape="diamond" size="xs" />
                <span className="text-xs font-bold text-slate-900 dark:text-white truncate">{o.team.code}</span>
              </div>
              <div className="font-mono text-sm font-extrabold text-amber-600 dark:text-[#F5B800] mt-1 tabular-nums">
                {oddsById.get(o.team.id)?.titlePct ?? o.titlePct}% Title
              </div>
              <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                SF {o.sfPct}% · Fin {o.finalPct}%
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};

/* ============================================================================
 * 3. Recent Form (W-D-L) & Unbeaten Streaks Matrix
 * ============================================================================ */
export const RecentFormWdlSection: React.FC<
  BaseFilterProps & {
    standings: Record<GroupId, GroupStandingRow[]>;
  }
> = ({ fixtures, standings, leagueFilter, selectedNationId, showLogos, onSelectNation }) => {
  const [sortKey, setSortKey] = useState<'streak' | 'points' | 'gd'>('streak');

  const formRows = useMemo(() => {
    const finished = fixtures
      .filter((f) => f.status === 'finished' && f.homeScore !== null && f.awayScore !== null)
      .sort((a, b) => a.matchday - b.matchday || a.date.localeCompare(b.date));

    const streakMap = new Map<string, { longest: number; current: number; seq: Array<'W' | 'D' | 'L'> }>();
    for (const fx of finished) {
      const h = streakMap.get(fx.homeTeamId) ?? { longest: 0, current: 0, seq: [] };
      const a = streakMap.get(fx.awayTeamId) ?? { longest: 0, current: 0, seq: [] };

      if ((fx.homeScore ?? 0) > (fx.awayScore ?? 0)) {
        h.seq.push('W');
        h.current += 1;
        h.longest = Math.max(h.longest, h.current);
        a.seq.push('L');
        a.current = 0;
      } else if ((fx.homeScore ?? 0) < (fx.awayScore ?? 0)) {
        a.seq.push('W');
        a.current += 1;
        a.longest = Math.max(a.longest, a.current);
        h.seq.push('L');
        h.current = 0;
      } else {
        h.seq.push('D');
        a.seq.push('D');
        h.current += 1;
        a.current += 1;
        h.longest = Math.max(h.longest, h.current);
        a.longest = Math.max(a.longest, a.current);
      }

      streakMap.set(fx.homeTeamId, h);
      streakMap.set(fx.awayTeamId, a);
    }

    const flatStandings = Object.values(standings).flat();
    return flatStandings
      .filter((r) => (leagueFilter === 'ALL' ? true : r.team.league === leagueFilter))
      .filter((r) => (selectedNationId === 'ALL' ? true : r.team.id === selectedNationId))
      .map((r) => {
        const st = streakMap.get(r.team.id) ?? { longest: 0, current: 0, seq: r.form };
        return {
          row: r,
          longestUnbeaten: st.longest,
          currentUnbeaten: st.current,
          seq: st.seq.slice(-6),
        };
      })
      .sort((a, b) => {
        if (sortKey === 'streak') {
          return (
            b.longestUnbeaten - a.longestUnbeaten ||
            b.currentUnbeaten - a.currentUnbeaten ||
            b.row.points - a.row.points
          );
        }
        if (sortKey === 'points') {
          return b.row.points - a.row.points || b.row.goalDifference - a.row.goalDifference;
        }
        return b.row.goalDifference - a.row.goalDifference || b.row.goalsFor - a.row.goalsFor;
      });
  }, [fixtures, standings, leagueFilter, selectedNationId, sortKey]);

  return (
    <section
      data-testid="recent-form-wdl-section"
      className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-5 space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-[#2FC85D]">
            <TrendingUp className="w-4 h-4" />
            <span>Chronological MD1–MD6 Sequence &amp; Longest Unbeaten Runs</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
            Recent Form (W-D-L)
          </h2>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-xs self-start">
          {(
            [
              { id: 'streak', label: 'Unbeaten Streak' },
              { id: 'points', label: 'Points' },
              { id: 'gd', label: 'Goal Diff' },
            ] as const
          ).map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setSortKey(btn.id)}
              className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                sortKey === btn.id
                  ? 'unl-active-tab text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 max-h-[460px] overflow-y-auto pr-1">
        {formRows.slice(0, 24).map(({ row, longestUnbeaten, currentUnbeaten, seq }) => (
          <button
            key={row.team.id}
            type="button"
            onClick={() => onSelectNation(row.team.id)}
            className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 hover:border-blue-400 dark:hover:border-sky-400/50 p-3.5 text-left cursor-pointer transition-colors space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                {showLogos && <NationalFlag code={row.team.code} shape="diamond" size="sm" />}
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {row.team.name}
                  </div>
                  <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                    Group {row.team.group} · {row.won}W-{row.drawn}D-{row.lost}L · {row.points} pts
                  </div>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="font-mono text-xs font-bold text-emerald-700 dark:text-[#2FC85D] tabular-nums">
                  {longestUnbeaten} Unbeaten
                </div>
                <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                  Active: {currentUnbeaten} · GD {row.goalDifference >= 0 ? `+${row.goalDifference}` : row.goalDifference}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {seq.map((res, idx) => (
                <span
                  key={idx}
                  className={`flex-1 text-center py-1 rounded font-mono text-[10px] font-bold ${
                    res === 'W'
                      ? 'bg-[#22B14C]/20 text-emerald-800 dark:text-[#2FC85D] border border-emerald-500/35'
                      : res === 'D'
                      ? 'bg-amber-500/20 text-amber-800 dark:text-[#F5B800] border border-amber-500/35'
                      : 'bg-rose-500/20 text-rose-700 dark:text-[#F04444] border border-rose-500/35'
                  }`}
                >
                  MD{idx + 1} · {res}
                </span>
              ))}
            </div>
          </button>
        ))}
      </div>
    </section>
  );
};

/* ============================================================================
 * 4. Matchday Heatmap (D3) Matrix
 * ============================================================================ */
export const MatchdayHeatmapD3Section: React.FC<
  BaseFilterProps & { onOpenPitchHeatmap?: () => void }
> = ({
  teams,
  fixtures,
  leagueFilter,
  selectedNationId,
  onSelectNation,
  onOpenPitchHeatmap,
}) => {
  const [metric, setMetric] = useState<'goals' | 'points' | 'gd'>('goals');
  const [hoveredCell, setHoveredCell] = useState<{
    teamName: string;
    code: string;
    md: number;
    gf: number;
    ga: number;
    pts: number;
    opponentCode: string;
  } | null>(null);

  const matrixData = useMemo(() => {
    const teamById = new Map(teams.map((t) => [t.id, t]));
    const filteredTeams = teams
      .filter((t) => (leagueFilter === 'ALL' ? true : t.league === leagueFilter))
      .filter((t) => (selectedNationId === 'ALL' ? true : t.id === selectedNationId))
      .sort((a, b) => a.league.localeCompare(b.league) || b.eloRating - a.eloRating)
      .slice(0, 16);

    const cellLookup = new Map<
      string,
      { gf: number; ga: number; pts: number; gd: number; opponentCode: string }
    >();

    for (const fx of fixtures) {
      if (fx.status !== 'finished' || fx.homeScore === null || fx.awayScore === null) continue;
      const h = teamById.get(fx.homeTeamId);
      const a = teamById.get(fx.awayTeamId);
      if (!h || !a) continue;
      const hPts = fx.homeScore > fx.awayScore ? 3 : fx.homeScore === fx.awayScore ? 1 : 0;
      const aPts = fx.awayScore > fx.homeScore ? 3 : fx.awayScore === fx.homeScore ? 1 : 0;
      cellLookup.set(`${h.id}-${fx.matchday}`, {
        gf: fx.homeScore,
        ga: fx.awayScore,
        pts: hPts,
        gd: fx.homeScore - fx.awayScore,
        opponentCode: `vs ${a.code}`,
      });
      cellLookup.set(`${a.id}-${fx.matchday}`, {
        gf: fx.awayScore,
        ga: fx.homeScore,
        pts: aPts,
        gd: fx.awayScore - fx.homeScore,
        opponentCode: `@ ${h.code}`,
      });
    }

    const colorScale =
      metric === 'goals'
        ? d3.scaleSequential(d3.interpolateYlGnBu).domain([0, 5])
        : metric === 'points'
        ? d3.scaleSequential(d3.interpolateGreens).domain([0, 3])
        : d3.scaleSequential(d3.interpolateRdYlGn).domain([-3, 3]);

    return { filteredTeams, cellLookup, colorScale };
  }, [teams, fixtures, leagueFilter, selectedNationId, metric]);

  const matchdays = [1, 2, 3, 4, 5, 6];
  const cellW = 76;
  const cellH = 26;
  const leftPad = 148;
  const topPad = 32;
  const svgW = leftPad + matchdays.length * cellW + 24;
  const svgH = topPad + matrixData.filteredTeams.length * (cellH + 4) + 16;

  return (
    <section
      data-testid="matchday-heatmap-d3"
      className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-5 space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-blue-700 dark:text-sky-300">
            <Grid3X3 className="w-4 h-4" />
            <span>D3 Color-Scaled MD1–MD6 Intensity Matrix (Top 16 Filtered Nations)</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
            Matchday Heatmap (D3)
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          {onOpenPitchHeatmap && (
            <button
              type="button"
              data-testid="open-pitch-heatmap-stats-btn"
              onClick={onOpenPitchHeatmap}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer shadow-sm"
            >
              <Crosshair className="w-3.5 h-3.5" />
              <span>Pitch Zone Heatmaps</span>
            </button>
          )}
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-xs">
            {(
              [
                { id: 'goals', label: 'Goals Scored' },
                { id: 'points', label: 'Points (0–3)' },
                { id: 'gd', label: 'Net Margin' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMetric(m.id)}
                className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                  metric === m.id
                    ? 'unl-active-tab text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {hoveredCell && (
        <div className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-sky-500/35 px-3.5 py-2 text-xs flex flex-wrap items-center justify-between gap-2">
          <span className="font-bold text-slate-900 dark:text-white">
            {hoveredCell.teamName} ({hoveredCell.code}) · MD{hoveredCell.md} ({hoveredCell.opponentCode})
          </span>
          <span className="font-mono tabular-nums text-blue-700 dark:text-sky-300 font-semibold">
            Score {hoveredCell.gf}–{hoveredCell.ga} · {hoveredCell.pts} pts
          </span>
        </div>
      )}

      <div className="overflow-x-auto rounded-2xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-3">
        <svg
          viewBox={`0 0 ${svgW} ${Math.max(120, svgH)}`}
          className="w-full min-w-[600px] h-auto"
          role="img"
          aria-label="D3 Matchday Heatmap MD1 to MD6"
        >
          {matchdays.map((md, cIdx) => (
            <text
              key={md}
              x={leftPad + cIdx * cellW + cellW / 2 - 4}
              y={18}
              textAnchor="middle"
              fill="var(--unl-svg-muted)"
              fontSize="11"
              fontWeight="bold"
              fontFamily="JetBrains Mono, monospace"
            >
              MD{md}
            </text>
          ))}

          {matrixData.filteredTeams.map((team, rIdx) => {
            const y = topPad + rIdx * (cellH + 4);
            return (
              <g key={team.id}>
                <text
                  x={leftPad - 10}
                  y={y + cellH / 2 + 4}
                  textAnchor="end"
                  fill="var(--unl-svg-text)"
                  fontSize="11"
                  fontWeight="600"
                  className="cursor-pointer"
                  onClick={() => onSelectNation(team.id)}
                >
                  {team.code} · {team.name.slice(0, 14)}
                </text>

                {matchdays.map((md, cIdx) => {
                  const x = leftPad + cIdx * cellW;
                  const cell = matrixData.cellLookup.get(`${team.id}-${md}`);
                  const val = !cell
                    ? 0
                    : metric === 'goals'
                    ? cell.gf
                    : metric === 'points'
                    ? cell.pts
                    : cell.gd;
                  const fill = cell ? matrixData.colorScale(val) : 'rgba(148,163,184,0.18)';
                  const label = cell
                    ? metric === 'goals'
                      ? `${cell.gf}G (${cell.gf}–${cell.ga})`
                      : metric === 'points'
                      ? `${cell.pts} pts`
                      : val >= 0
                      ? `+${val}`
                      : `${val}`
                    : '—';

                  const darkText =
                    metric === 'goals' ? val <= 2 : metric === 'points' ? val <= 1 : val >= 0 && val <= 1;

                  return (
                    <g
                      key={md}
                      className="cursor-pointer"
                      onMouseEnter={() =>
                        cell &&
                        setHoveredCell({
                          teamName: team.name,
                          code: team.code,
                          md,
                          gf: cell.gf,
                          ga: cell.ga,
                          pts: cell.pts,
                          opponentCode: cell.opponentCode,
                        })
                      }
                      onMouseLeave={() => setHoveredCell(null)}
                      onClick={() => onSelectNation(team.id)}
                    >
                      <rect
                        x={x}
                        y={y}
                        width={cellW - 6}
                        height={cellH}
                        rx="6"
                        fill={fill}
                        stroke="rgba(255,255,255,0.12)"
                      />
                      <text
                        x={x + (cellW - 6) / 2}
                        y={y + cellH / 2 + 3.5}
                        textAnchor="middle"
                        fill={cell ? (darkText ? '#0f172a' : '#ffffff') : 'var(--unl-svg-muted)'}
                        fontSize="10"
                        fontWeight="bold"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {label}
                      </text>
                    </g>
                  );
                })}
              </g>
            );
          })}
        </svg>
      </div>
    </section>
  );
};

/* ============================================================================
 * 5. Advanced Analytical Suite · 16 Specialized Pro Lab Modules
 * ============================================================================ */
export const ProLab16ModulesSection: React.FC<{
  teams: NationalTeam[];
  players: InternationalPlayer[];
  fixtures: FixtureMatch[];
  standings?: Record<GroupId, GroupStandingRow[]>;
  onOpenFullModules?: () => void;
  onSelectNation: (teamId: string) => void;
}> = ({ teams, players, fixtures, standings, onOpenFullModules, onSelectNation }) => {
  return (
    <ProLab16Suite
      teams={teams}
      players={players}
      fixtures={fixtures}
      standings={standings}
      onOpenFullModules={onOpenFullModules}
      onSelectNation={onSelectNation}
    />
  );
};

/* ============================================================================
 * 6. Season History & Titles Roll of Honour
 * ============================================================================ */
export const SeasonHistoryTitlesSection: React.FC<{
  showLogos: boolean;
  onSelectNation: (teamId: string) => void;
}> = ({ showLogos, onSelectNation }) => {
  const medalBoard = useMemo(() => {
    const counts = new Map<
      string,
      { teamId: string; name: string; code: string; titles: number; runnersUp: number; thirds: number; fourths: number; years: string[] }
    >();

    const codeToId: Record<string, string> = {
      POR: 'por',
      FRA: 'fra',
      ESP: 'esp',
      NED: 'ned',
      CRO: 'cro',
      ENG: 'eng',
      ITA: 'ita',
      SUI: 'sui',
      BEL: 'bel',
      GER: 'ger',
    };

    const ensure = (name: string, code: string) => {
      let item = counts.get(code);
      if (!item) {
        item = {
          teamId: codeToId[code] ?? code.toLowerCase(),
          name,
          code,
          titles: 0,
          runnersUp: 0,
          thirds: 0,
          fourths: 0,
          years: [],
        };
        counts.set(code, item);
      }
      return item;
    };

    for (const ed of HISTORICAL_EDITIONS.filter((e) => e.status === 'completed')) {
      const champ = ensure(ed.champion, ed.championCode);
      champ.titles += 1;
      champ.years.push(ed.edition);
      ensure(ed.runnerUp, ed.runnerUpCode).runnersUp += 1;
      const thirdCode = Object.entries(codeToId).find(([, ]) => false);
      void thirdCode;
      const byName: Record<string, string> = {
        England: 'ENG',
        Italy: 'ITA',
        France: 'FRA',
        Switzerland: 'SUI',
        Belgium: 'BEL',
        Netherlands: 'NED',
        Germany: 'GER',
      };
      if (byName[ed.thirdPlace]) ensure(ed.thirdPlace, byName[ed.thirdPlace]).thirds += 1;
      if (byName[ed.fourthPlace]) ensure(ed.fourthPlace, byName[ed.fourthPlace]).fourths += 1;
    }

    return Array.from(counts.values()).sort(
      (a, b) => b.titles - a.titles || b.runnersUp - a.runnersUp || b.thirds - a.thirds
    );
  }, []);

  return (
    <section
      data-testid="season-history-titles"
      className="unl-glass rounded-2xl border border-amber-500/25 p-5 space-y-4"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <img
            src={OFFICIAL_TROPHY_IMAGE}
            alt="UEFA Nations League Spiral Trophy"
            className="w-12 h-14 object-cover rounded-xl border border-amber-400/40 shrink-0"
          />
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-[#F5B800]">
              <Trophy className="w-4 h-4" />
              <span>Champions Roll of Honour &amp; Finals Podium Medal Table</span>
            </div>
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
              Season History &amp; Titles
            </h2>
          </div>
        </div>
        <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
          4 Completed Editions (2018–2025) · 5th Edition Ongoing (2026–27)
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-white/10">
            <tr>
              <th className="py-2">Nation</th>
              <th className="py-2 text-center font-mono">Titles</th>
              <th className="py-2 text-center font-mono">2nd</th>
              <th className="py-2 text-center font-mono">3rd</th>
              <th className="py-2 text-center font-mono">4th</th>
              <th className="py-2">Winning Seasons</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-white/8 font-mono tabular-nums">
            {medalBoard.map((row) => (
              <tr key={row.code} className="hover:bg-slate-50 dark:hover:bg-white/[0.03]">
                <td className="py-2 font-sans">
                  <button
                    type="button"
                    onClick={() => onSelectNation(row.teamId)}
                    className="inline-flex items-center gap-2 font-bold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-sky-300 cursor-pointer"
                  >
                    {showLogos && <NationalFlag code={row.code} shape="diamond" size="xs" />}
                    <span>{row.name}</span>
                  </button>
                </td>
                <td className="py-2 text-center font-extrabold text-amber-600 dark:text-[#F5B800]">
                  {row.titles}
                </td>
                <td className="py-2 text-center text-slate-700 dark:text-slate-300">{row.runnersUp}</td>
                <td className="py-2 text-center text-slate-700 dark:text-slate-300">{row.thirds}</td>
                <td className="py-2 text-center text-slate-500 dark:text-slate-400">{row.fourths}</td>
                <td className="py-2 font-sans text-emerald-700 dark:text-[#2FC85D] font-semibold">
                  {row.years.length > 0 ? row.years.join(', ') : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};

/* ============================================================================
 * 7. Manager Legacy & Hall of Fame (Title Winners + All 54 Head Coaches)
 * ============================================================================ */
export const ManagerLegacyHallOfFameSection: React.FC<{
  leagueFilter: 'ALL' | LeagueId;
  selectedNationId: string;
  showLogos: boolean;
  onSelectNation: (teamId: string) => void;
}> = ({ leagueFilter, selectedNationId, showLogos, onSelectNation }) => {
  const [search, setSearch] = useState('');

  const championManagers = useMemo(
    () => HISTORICAL_EDITIONS.filter((e) => e.status === 'completed'),
    []
  );

  const coachRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...NATIONAL_HEAD_COACHES]
      .filter((c) => (leagueFilter === 'ALL' ? true : c.league === leagueFilter))
      .filter((c) => (selectedNationId === 'ALL' ? true : c.teamId === selectedNationId))
      .filter(
        (c) =>
          !q ||
          c.coachName.toLowerCase().includes(q) ||
          c.teamName.toLowerCase().includes(q) ||
          c.playingStyle.toLowerCase().includes(q)
      )
      .sort((a, b) => b.winPct - a.winPct);
  }, [leagueFilter, selectedNationId, search]);

  return (
    <section
      data-testid="manager-legacy-hall-of-fame"
      className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-5 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-amber-600 dark:text-[#F5B800]">
            <Award className="w-4 h-4" />
            <span>Championship-Winning Tacticians &amp; 54-Association Coach Registry</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
            Manager Legacy &amp; Hall of Fame
          </h2>
        </div>

        <div className="relative self-start">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search manager or nation..."
            className="pl-7 pr-3 py-1.5 rounded-xl bg-slate-100 dark:bg-[#0a1024] border border-slate-300 dark:border-white/15 text-xs text-slate-900 dark:text-white"
          />
        </div>
      </div>

      {/* Historic UNL Winning Managers Hall of Fame */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {championManagers.map((ed) => {
          const teamId =
            ed.championCode === 'POR'
              ? 'por'
              : ed.championCode === 'FRA'
              ? 'fra'
              : 'esp';
          return (
            <button
              key={ed.edition}
              type="button"
              onClick={() => onSelectNation(teamId)}
              className="rounded-xl bg-gradient-to-br from-amber-500/12 to-slate-50 dark:from-amber-500/12 dark:to-[#0a1024] border border-amber-500/35 p-3.5 text-left cursor-pointer hover:border-amber-400 flex items-center gap-3"
            >
              <PersonPortrait
                name={ed.winningCoach}
                teamId={teamId}
                size="md"
                shape="rounded"
                roleLabel="COACH"
              />
              <div className="min-w-0">
                <div className="text-[10px] font-mono uppercase text-amber-700 dark:text-[#F5B800] font-bold">
                  {ed.edition} Champion
                </div>
                <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {ed.winningCoach}
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                  {showLogos && <NationalFlag code={ed.championCode} shape="diamond" size="xs" />}
                  <span>{ed.champion}</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* 2026-27 National Coaches Leaderboard */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[420px] overflow-y-auto pr-1">
        {coachRows.map((c) => {
          const tc = getNationalTeamColors(c.teamId);
          return (
            <button
              key={c.teamId}
              type="button"
              onClick={() => onSelectNation(c.teamId)}
              className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 hover:border-blue-400 p-3 text-left cursor-pointer flex items-center gap-3"
              style={{ borderLeftWidth: '3px', borderLeftColor: tc.accent }}
            >
              <PersonPortrait name={c.coachName} teamId={c.teamId} size="sm" shape="circle" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {c.coachName}
                  </span>
                  <span className="font-mono text-xs font-extrabold text-emerald-700 dark:text-[#2FC85D] shrink-0 tabular-nums">
                    {c.winPct}% W
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                  {showLogos && <NationalFlag code={c.teamCode} shape="diamond" size="xs" />}
                  <span className="truncate">
                    {c.teamName} · {c.formation}
                  </span>
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  Appt {c.appointed} · {c.playingStyle}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};

/* ============================================================================
 * 8. Historical Seasons Archive (2018–2027)
 * ============================================================================ */
export const HistoricalSeasonsArchiveSection: React.FC<{
  showLogos: boolean;
  onSelectNation: (teamId: string) => void;
  onOpenFullHistory?: () => void;
}> = ({ showLogos, onSelectNation, onOpenFullHistory }) => {
  return (
    <section
      data-testid="historical-seasons-archive"
      className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-5 space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-blue-700 dark:text-sky-300">
            <HistoryIcon className="w-4 h-4" />
            <span>Complete Multi-Edition Chronicle (2018–19 to 2026–27)</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
            Historical Seasons Archive
          </h2>
        </div>

        {onOpenFullHistory && (
          <button
            type="button"
            onClick={onOpenFullHistory}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-[#0a1024] border border-slate-300 dark:border-white/15 text-xs font-semibold text-slate-800 dark:text-white hover:border-blue-400 cursor-pointer self-start"
          >
            <span>Open Full Trophy &amp; Shootout History</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {HISTORICAL_EDITIONS.map((ed) => {
          const champId = ed.championCode.toLowerCase();
          const scorers = parseFinalGoalscorers(ed.finalGoalscorers);
          return (
            <div
              key={ed.edition}
              className="rounded-xl bg-slate-50 dark:bg-[#0a1024] border border-slate-200 dark:border-white/10 p-4 space-y-3 text-xs flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-2.5">
                  <div>
                    <div className="font-display text-xl font-bold text-slate-900 dark:text-white">
                      {ed.edition}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {ed.finalDate ?? ed.years} · Host: {ed.finalsHost}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectNation(champId)}
                    className="flex items-center gap-2 cursor-pointer text-right"
                  >
                    <div>
                      <div className="text-[10px] font-mono uppercase text-slate-500 dark:text-slate-400">
                        {ed.status === 'completed' ? 'Champion' : 'Top Seed'}
                      </div>
                      <div className="font-bold text-slate-900 dark:text-white">{ed.champion}</div>
                    </div>
                    {showLogos && <NationalFlag code={ed.championCode} shape="diamond" size="sm" />}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
                    <Flame className="w-3.5 h-3.5 text-emerald-600 dark:text-[#2FC85D] shrink-0" />
                    <span className="font-mono font-bold truncate" title={ed.finalScoreline ?? ed.finalScore}>
                      {ed.finalScore}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 truncate">
                    <MapPin className="w-3.5 h-3.5 text-blue-600 dark:text-sky-300 shrink-0" />
                    <span className="truncate" title={ed.finalVenue}>{ed.finalVenue}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 truncate">
                    <Users className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    <span className="truncate">{ed.winningCoach}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 truncate">
                    <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">Att: {ed.finalAttendance}</span>
                  </div>
                </div>

                {ed.finalPotm && (
                  <button
                    type="button"
                    onClick={() => onSelectNation(ed.finalPotm!.teamId)}
                    className="w-full flex items-center justify-between gap-2 rounded-lg bg-white dark:bg-[#111938] border border-slate-200 dark:border-white/10 px-2.5 py-1.5 hover:border-amber-400 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <PersonPortrait
                        name={ed.finalPotm.playerName}
                        teamId={ed.finalPotm.teamId}
                        size="xs"
                        shape="circle"
                        roleLabel="POTM"
                      />
                      <div className="text-left min-w-0">
                        <div className="text-[9px] font-mono uppercase text-amber-600 dark:text-[#F5B800] font-bold">
                          Final POTM
                        </div>
                        <div className="font-semibold text-slate-900 dark:text-white truncate">
                          {ed.finalPotm.playerName} ({ed.finalPotm.teamCode})
                        </div>
                      </div>
                    </div>
                  </button>
                )}

                {ed.status === 'completed' && (
                  <div className="space-y-1 text-[11px]">
                    <div className="text-[10px] font-mono uppercase text-slate-500 dark:text-slate-400">
                      Final Goalscorers
                    </div>
                    {scorers.length === 0 ? (
                      <div className="font-mono text-slate-500 dark:text-slate-400">None</div>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {scorers.map((sc) => (
                          <button
                            key={`arch-${ed.edition}-${sc.teamCode}-${sc.playerName}-${sc.minute}`}
                            type="button"
                            onClick={() => onSelectNation(sc.teamId)}
                            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-white dark:bg-[#111938] border border-slate-200 dark:border-white/10 hover:border-blue-400 cursor-pointer"
                          >
                            <PersonPortrait
                              name={sc.playerName}
                              teamId={sc.teamId}
                              size="xs"
                              shape="circle"
                            />
                            <span className="text-[10px] font-medium text-slate-900 dark:text-white">
                              {sc.playerName} ({sc.minute})
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div className="text-[11px] text-slate-600 dark:text-slate-300">
                  <strong>Top Scorer:</strong> {ed.topScorer}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  {ed.note}
                </p>
              </div>

              <div className="pt-2 border-t border-slate-200 dark:border-white/8 text-[10px] font-mono text-slate-500 dark:text-slate-400 flex flex-wrap gap-2">
                <span>2nd: {ed.runnerUp}</span>
                <span>·</span>
                <span>3rd: {ed.thirdPlace}</span>
                <span>·</span>
                <span>4th: {ed.fourthPlace}</span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
