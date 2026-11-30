import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeftRight,
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Compass,
  MapPin,
  RefreshCw,
  Search,
  Trophy,
} from 'lucide-react';
import {
  FixtureMatch,
  GroupId,
  KnockoutTie,
  LeagueId,
  NationalTeam,
  PlayoffTie,
} from '../../types/competition';
import { TEAM_BY_ID } from '../../data/nationalTeams';
import { STADIUM_BY_ID } from '../../data/stadiums';
import { getNationalTeamColors } from '../../data/nationalTeamColors';
import { findMarch2027FixtureMeta } from '../../data/tournamentAnalyticsData';
import {
  buildPlayoffLegFixtures,
  fetchDynamicPlayoffFixtures,
  PlayoffTierFilter,
  ResolvedPlayoffLegFixture,
  resolvePlayoffTies,
} from '../../services/playoffFixturesService';
import { NationalFlag } from '../shared/NationalFlag';
import { NationCrest } from '../shared/NationCrest';
import { MosaicRibbonBar, NationsLeagueLogo } from '../shared/NationsBrand';

interface NationsLeagueAtlasViewProps {
  teams: NationalTeam[];
  fixtures: FixtureMatch[];
  quarterFinals?: KnockoutTie[];
  playoffs?: PlayoffTie[];
  initialTeamId?: string;
  onSelectNation: (teamId: string) => void;
}

type VenueSideFilter = 'ALL' | 'HOME' | 'AWAY';
type StageFilter = 'ALL' | 'GROUP' | 'QF' | 'PO';

interface AtlasDisplayMatch {
  id: string;
  opponentId: string;
  homeTeamId?: string;
  awayTeamId?: string;
  isLeagueOverviewPair?: boolean;
  stageTag: string;
  date: string;
  outcomeLabel: string;
  outcomeColorClass: string;
  venueDisplay: string;
  isQuarterFinal?: boolean;
  isPlayoff?: boolean;
  playoffTierLabel?: string;
}

const GROUPS_BY_LEAGUE: Record<LeagueId, GroupId[]> = {
  A: ['A1', 'A2', 'A3', 'A4'],
  B: ['B1', 'B2', 'B3', 'B4'],
  C: ['C1', 'C2', 'C3', 'C4'],
  D: ['D1', 'D2'],
};

const ALL_GROUPS: GroupId[] = [
  'A1', 'A2', 'A3', 'A4',
  'B1', 'B2', 'B3', 'B4',
  'C1', 'C2', 'C3', 'C4',
  'D1', 'D2',
];

function getOutcomeForTeam(
  fx: FixtureMatch,
  teamId: string
): { label: string; colorClass: string } {
  if (fx.status !== 'finished' || fx.homeScore === null || fx.awayScore === null) {
    return { label: 'Upcoming', colorClass: 'text-sky-300' };
  }
  const isHome = fx.homeTeamId === teamId;
  const gf = isHome ? fx.homeScore : fx.awayScore;
  const ga = isHome ? fx.awayScore : fx.homeScore;
  if (gf > ga) return { label: `W ${fx.homeScore}–${fx.awayScore}`, colorClass: 'text-emerald-300' };
  if (gf < ga) return { label: `L ${fx.homeScore}–${fx.awayScore}`, colorClass: 'text-rose-300' };
  return { label: `D ${fx.homeScore}–${fx.awayScore}`, colorClass: 'text-amber-300' };
}

function findQfLegMeta(homeId: string, awayId: string, leg: 1 | 2) {
  return findMarch2027FixtureMeta(homeId, awayId, leg, 'Quarter-final');
}

function getTwoLegOutcome(
  gf: number | null,
  ga: number | null,
  isTieLegScore: boolean,
  pendingLabel: string,
  pendingColorClass: string
): { label: string; colorClass: string } {
  if (!isTieLegScore || gf === null || ga === null) {
    return { label: pendingLabel, colorClass: pendingColorClass };
  }
  if (gf > ga) return { label: `W ${gf}–${ga} (Sim)`, colorClass: 'text-emerald-300' };
  if (gf < ga) return { label: `L ${gf}–${ga} (Sim)`, colorClass: 'text-rose-300' };
  return { label: `D ${gf}–${ga} (Sim)`, colorClass: 'text-amber-300' };
}

export const NationsLeagueAtlasView: React.FC<NationsLeagueAtlasViewProps> = ({
  teams,
  fixtures,
  quarterFinals = [],
  playoffs = [],
  initialTeamId = 'esp',
  onSelectNation,
}) => {
  const [leagueFilter, setLeagueFilter] = useState<'ALL' | 'QF' | 'PO' | LeagueId>('ALL');
  const [groupFilter, setGroupFilter] = useState<'ALL' | GroupId>('ALL');
  const [venueFilter, setVenueFilter] = useState<VenueSideFilter>('ALL');
  const [stageFilter, setStageFilter] = useState<StageFilter>('ALL');
  const [playoffTierFilter, setPlayoffTierFilter] = useState<PlayoffTierFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTeamId, setSelectedTeamId] = useState<string>(initialTeamId);

  const initialDynamicTies = useMemo(
    () => resolvePlayoffTies(teams, fixtures, playoffs),
    [teams, fixtures, playoffs]
  );
  const [dynamicPlayoffs, setDynamicPlayoffs] = useState<PlayoffTie[]>(initialDynamicTies);
  const [dynamicPlayoffLegs, setDynamicPlayoffLegs] = useState<ResolvedPlayoffLegFixture[]>(() =>
    buildPlayoffLegFixtures(initialDynamicTies)
  );
  const [playoffSyncStatus, setPlayoffSyncStatus] = useState<
    'syncing' | 'live-verified' | 'engine-synced'
  >('syncing');
  const [playoffSourceLabel, setPlayoffSourceLabel] = useState<string>(
    'Standings Engine & March 2027 Fixture Matrix'
  );

  const loadDynamicPlayoffs = useCallback(
    async (forceRefresh = false) => {
      setPlayoffSyncStatus('syncing');
      const payload = await fetchDynamicPlayoffFixtures(
        teams,
        fixtures,
        playoffs,
        forceRefresh
      );
      setDynamicPlayoffs(payload.ties);
      setDynamicPlayoffLegs(payload.legs);
      setPlayoffSyncStatus(payload.sourceStatus);
      setPlayoffSourceLabel(payload.sourceLabel);
    },
    [teams, fixtures, playoffs]
  );

  useEffect(() => {
    let active = true;
    setDynamicPlayoffs(initialDynamicTies);
    setDynamicPlayoffLegs(buildPlayoffLegFixtures(initialDynamicTies));
    setPlayoffSyncStatus('syncing');

    fetchDynamicPlayoffFixtures(teams, fixtures, playoffs).then((payload) => {
      if (!active) return;
      setDynamicPlayoffs(payload.ties);
      setDynamicPlayoffLegs(payload.legs);
      setPlayoffSyncStatus(payload.sourceStatus);
      setPlayoffSourceLabel(payload.sourceLabel);
    });

    return () => {
      active = false;
    };
  }, [teams, fixtures, playoffs, initialDynamicTies]);

  const filteredDynamicPlayoffs = useMemo(() => {
    if (playoffTierFilter === 'ALL') return dynamicPlayoffs;
    const targetTier = playoffTierFilter === 'A/B' ? 'League A/B' : 'League B/C';
    return dynamicPlayoffs.filter((po) => po.tierLabel === targetTier);
  }, [dynamicPlayoffs, playoffTierFilter]);

  const filteredDynamicLegs = useMemo(() => {
    if (playoffTierFilter === 'ALL') return dynamicPlayoffLegs;
    const targetTier = playoffTierFilter === 'A/B' ? 'League A/B' : 'League B/C';
    return dynamicPlayoffLegs.filter((leg) => leg.tierLabel === targetTier);
  }, [dynamicPlayoffLegs, playoffTierFilter]);

  const qfTeamIds = useMemo(() => {
    const ids = new Set<string>();
    for (const qf of quarterFinals) {
      if (qf.homeTeamId) ids.add(qf.homeTeamId);
      if (qf.awayTeamId) ids.add(qf.awayTeamId);
    }
    return ids;
  }, [quarterFinals]);

  const poTeamIds = useMemo(() => {
    const ids = new Set<string>();
    for (const po of filteredDynamicPlayoffs) {
      if (po.higherSeedTeamId) ids.add(po.higherSeedTeamId);
      if (po.lowerSeedTeamId) ids.add(po.lowerSeedTeamId);
    }
    return ids;
  }, [filteredDynamicPlayoffs]);

  const availableGroups = useMemo(() => {
    if (leagueFilter === 'ALL') return ALL_GROUPS;
    if (leagueFilter === 'QF') return GROUPS_BY_LEAGUE.A;
    if (leagueFilter === 'PO') return [...GROUPS_BY_LEAGUE.A, ...GROUPS_BY_LEAGUE.B, ...GROUPS_BY_LEAGUE.C];
    return GROUPS_BY_LEAGUE[leagueFilter];
  }, [leagueFilter]);

  const filteredTeams = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...teams]
      .filter((t) => {
        if (leagueFilter === 'ALL') return true;
        if (leagueFilter === 'QF') return qfTeamIds.has(t.id);
        if (leagueFilter === 'PO') return poTeamIds.has(t.id);
        return t.league === leagueFilter;
      })
      .filter((t) => (groupFilter === 'ALL' ? true : t.group === groupFilter))
      .filter((t) => {
        if (!q) return true;
        return (
          t.name.toLowerCase().includes(q) ||
          t.code.toLowerCase().includes(q) ||
          t.group.toLowerCase().includes(q) ||
          t.association.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.league.localeCompare(b.league) || a.group.localeCompare(b.group) || a.name.localeCompare(b.name));
  }, [teams, leagueFilter, groupFilter, searchQuery, qfTeamIds, poTeamIds]);

  const activeTeam = useMemo(
    () =>
      filteredTeams.find((t) => t.id === selectedTeamId) ??
      filteredTeams[0] ??
      TEAM_BY_ID.get(selectedTeamId) ??
      teams[0],
    [filteredTeams, selectedTeamId, teams]
  );

  const activeIndex = useMemo(
    () => filteredTeams.findIndex((t) => t.id === activeTeam.id),
    [filteredTeams, activeTeam.id]
  );

  const activeQfTie = useMemo(
    () =>
      quarterFinals.find(
        (qf) => qf.homeTeamId === activeTeam.id || qf.awayTeamId === activeTeam.id
      ) ?? null,
    [quarterFinals, activeTeam.id]
  );

  const activePlayoffTie = useMemo(
    () =>
      dynamicPlayoffs.find(
        (po) => po.higherSeedTeamId === activeTeam.id || po.lowerSeedTeamId === activeTeam.id
      ) ?? null,
    [dynamicPlayoffs, activeTeam.id]
  );

  const { homeMatches, awayMatches, groupHomeCount, groupAwayCount } = useMemo(() => {
    const teamFixtures = fixtures
      .filter((f) => f.homeTeamId === activeTeam.id || f.awayTeamId === activeTeam.id)
      .sort((a, b) => a.matchday - b.matchday || a.date.localeCompare(b.date));

    const toGroupItem = (fx: FixtureMatch, isHome: boolean): AtlasDisplayMatch => {
      const oppId = isHome ? fx.awayTeamId : fx.homeTeamId;
      const opp = TEAM_BY_ID.get(oppId);
      const outcome = getOutcomeForTeam(fx, activeTeam.id);
      const oppStadium = STADIUM_BY_ID.get(fx.stadiumId);
      const venueDisplay = fx.venueName ?? oppStadium?.name ?? `${opp?.name ?? oppId} Stadium`;
      return {
        id: fx.id,
        opponentId: oppId,
        stageTag: `MD${fx.matchday}`,
        date: fx.date,
        outcomeLabel: outcome.label,
        outcomeColorClass: outcome.colorClass,
        venueDisplay,
        isQuarterFinal: false,
      };
    };

    const gHome = teamFixtures
      .filter((f) => f.homeTeamId === activeTeam.id)
      .map((fx) => toGroupItem(fx, true));
    const gAway = teamFixtures
      .filter((f) => f.awayTeamId === activeTeam.id)
      .map((fx) => toGroupItem(fx, false));

    const homeList: AtlasDisplayMatch[] = stageFilter === 'QF' || stageFilter === 'PO' ? [] : [...gHome];
    const awayList: AtlasDisplayMatch[] = stageFilter === 'QF' || stageFilter === 'PO' ? [] : [...gAway];

    if (
      (stageFilter === 'ALL' || stageFilter === 'QF') &&
      activeQfTie &&
      activeQfTie.homeTeamId &&
      activeQfTie.awayTeamId
    ) {
      const isLeg1Host = activeQfTie.homeTeamId === activeTeam.id;
      const oppId = isLeg1Host ? activeQfTie.awayTeamId : activeQfTie.homeTeamId;
      const oppTeam = TEAM_BY_ID.get(oppId);
      const activeStadium = STADIUM_BY_ID.get(activeTeam.homeStadiumId);
      const oppStadium = oppTeam ? STADIUM_BY_ID.get(oppTeam.homeStadiumId) : undefined;
      const hasSimScores = activeQfTie.leg1HomeGoals !== null && activeQfTie.leg2HomeGoals !== null;

      // Home QF leg for activeTeam
      const homeLegNum: 1 | 2 = isLeg1Host ? 1 : 2;
      const homeGf = isLeg1Host ? activeQfTie.leg1HomeGoals : activeQfTie.leg2HomeGoals;
      const homeGa = isLeg1Host ? activeQfTie.leg1AwayGoals : activeQfTie.leg2AwayGoals;
      const homeOutcome = getTwoLegOutcome(homeGf, homeGa, hasSimScores, 'Mar 2027 QF', 'text-amber-300');
      const homeMeta = findQfLegMeta(activeTeam.id, oppId, homeLegNum);

      homeList.push({
        id: `${activeQfTie.id}-home-${activeTeam.id}`,
        opponentId: oppId,
        stageTag: `${activeQfTie.id} · Leg ${homeLegNum}`,
        date: homeMeta
          ? `${homeMeta.dateIstLabel} IST`
          : homeLegNum === 1
          ? '2027-03-27'
          : '2027-03-30',
        outcomeLabel: homeOutcome.label,
        outcomeColorClass: homeOutcome.colorClass,
        venueDisplay: homeMeta
          ? `${homeMeta.venueName}, ${homeMeta.venueCity}`
          : activeStadium
          ? `${activeStadium.name} (${activeStadium.city})`
          : `${activeTeam.name} National Stadium`,
        isQuarterFinal: true,
      });

      // Away QF leg for activeTeam
      const awayLegNum: 1 | 2 = isLeg1Host ? 2 : 1;
      const awayGf = isLeg1Host ? activeQfTie.leg2AwayGoals : activeQfTie.leg1AwayGoals;
      const awayGa = isLeg1Host ? activeQfTie.leg2HomeGoals : activeQfTie.leg1HomeGoals;
      const awayOutcome = getTwoLegOutcome(awayGf, awayGa, hasSimScores, 'Mar 2027 QF', 'text-amber-300');
      const awayMeta = findQfLegMeta(oppId, activeTeam.id, awayLegNum);

      awayList.push({
        id: `${activeQfTie.id}-away-${activeTeam.id}`,
        opponentId: oppId,
        stageTag: `${activeQfTie.id} · Leg ${awayLegNum}`,
        date: awayMeta
          ? `${awayMeta.dateIstLabel} IST`
          : awayLegNum === 1
          ? '2027-03-27'
          : '2027-03-30',
        outcomeLabel: awayOutcome.label,
        outcomeColorClass: awayOutcome.colorClass,
        venueDisplay: awayMeta
          ? `${awayMeta.venueName}, ${awayMeta.venueCity}`
          : oppStadium
          ? `${oppStadium.name} (${oppStadium.city})`
          : `${oppTeam?.name ?? oppId} National Stadium`,
        isQuarterFinal: true,
      });
    }

    if (
      (stageFilter === 'ALL' || stageFilter === 'PO') &&
      activePlayoffTie &&
      activePlayoffTie.higherSeedTeamId &&
      activePlayoffTie.lowerSeedTeamId
    ) {
      const homeLeg = dynamicPlayoffLegs.find(
        (leg) => leg.tieId === activePlayoffTie.id && leg.homeTeamId === activeTeam.id
      );
      const awayLeg = dynamicPlayoffLegs.find(
        (leg) => leg.tieId === activePlayoffTie.id && leg.awayTeamId === activeTeam.id
      );

      if (homeLeg) {
        const homeOutcome = getTwoLegOutcome(
          homeLeg.homeGoals,
          homeLeg.awayGoals,
          homeLeg.isSimulated,
          'Mar 2027 PO',
          'text-sky-300'
        );
        homeList.push({
          id: homeLeg.id,
          opponentId: homeLeg.awayTeamId,
          stageTag: `${homeLeg.tieId} · Leg ${homeLeg.leg}`,
          date: homeLeg.dateIstLabel.includes('Mar') ? homeLeg.dateIstLabel : `${homeLeg.dateIstLabel} IST`,
          outcomeLabel: homeOutcome.label,
          outcomeColorClass: homeOutcome.colorClass,
          venueDisplay: `${homeLeg.venueName}, ${homeLeg.venueCity}`,
          isPlayoff: true,
          playoffTierLabel: `${homeLeg.tierLabel} Play-Off`,
        });
      }

      if (awayLeg) {
        const awayOutcome = getTwoLegOutcome(
          awayLeg.awayGoals,
          awayLeg.homeGoals,
          awayLeg.isSimulated,
          'Mar 2027 PO',
          'text-sky-300'
        );
        awayList.push({
          id: awayLeg.id,
          opponentId: awayLeg.homeTeamId,
          stageTag: `${awayLeg.tieId} · Leg ${awayLeg.leg}`,
          date: awayLeg.dateIstLabel.includes('Mar') ? awayLeg.dateIstLabel : `${awayLeg.dateIstLabel} IST`,
          outcomeLabel: awayOutcome.label,
          outcomeColorClass: awayOutcome.colorClass,
          venueDisplay: `${awayLeg.venueName}, ${awayLeg.venueCity}`,
          isPlayoff: true,
          playoffTierLabel: `${awayLeg.tierLabel} Play-Off`,
        });
      }
    } else if (stageFilter === 'PO' && !activePlayoffTie) {
      // Populate the matrix grid with dynamically fetched League A/B and B/C playoff fixtures
      const toOverviewItem = (leg: ResolvedPlayoffLegFixture): AtlasDisplayMatch => {
        const outcome = getTwoLegOutcome(
          leg.homeGoals,
          leg.awayGoals,
          leg.isSimulated,
          leg.shortDay,
          leg.tierLabel === 'League A/B' ? 'text-sky-300' : 'text-emerald-300'
        );
        return {
          id: leg.id,
          opponentId: leg.homeTeamId,
          homeTeamId: leg.homeTeamId,
          awayTeamId: leg.awayTeamId,
          isLeagueOverviewPair: true,
          stageTag: `${leg.tieId} · Leg ${leg.leg}`,
          date: leg.dateIstLabel.includes('Mar') ? leg.dateIstLabel : `${leg.dateIstLabel} IST`,
          outcomeLabel: outcome.label,
          outcomeColorClass: outcome.colorClass,
          venueDisplay: `${leg.venueName}, ${leg.venueCity}`,
          isPlayoff: true,
          playoffTierLabel: `${leg.tierLabel} Play-Off`,
        };
      };

      const leg1Fixtures = filteredDynamicLegs.filter((l) => l.leg === 1);
      const leg2Fixtures = filteredDynamicLegs.filter((l) => l.leg === 2);
      for (const l1 of leg1Fixtures) homeList.push(toOverviewItem(l1));
      for (const l2 of leg2Fixtures) awayList.push(toOverviewItem(l2));
    }

    return {
      homeMatches: homeList,
      awayMatches: awayList,
      groupHomeCount: gHome.length,
      groupAwayCount: gAway.length,
    };
  }, [
    fixtures,
    activeTeam,
    activeQfTie,
    activePlayoffTie,
    stageFilter,
    dynamicPlayoffLegs,
    filteredDynamicLegs,
  ]);

  const handleStepNation = (delta: -1 | 1) => {
    if (filteredTeams.length === 0) return;
    const baseIdx = activeIndex >= 0 ? activeIndex : 0;
    const nextIdx = (baseIdx + delta + filteredTeams.length) % filteredTeams.length;
    setSelectedTeamId(filteredTeams[nextIdx].id);
  };

  const teamColors = getNationalTeamColors(activeTeam.id);
  const homeStadium = STADIUM_BY_ID.get(activeTeam.homeStadiumId);
  const activeQfSubtitle = useMemo(() => {
    if (!activeQfTie) return null;
    const oppId =
      activeQfTie.homeTeamId === activeTeam.id
        ? activeQfTie.awayTeamId
        : activeQfTie.homeTeamId;
    const opp = oppId ? TEAM_BY_ID.get(oppId) : undefined;
    const seed =
      activeQfTie.homeTeamId === activeTeam.id
        ? activeQfTie.homeSeedLabel
        : activeQfTie.awaySeedLabel;
    return {
      tieLabel: activeQfTie.label,
      seed,
      oppName: opp?.name ?? 'TBD',
      oppCode: opp?.code ?? '',
    };
  }, [activeQfTie, activeTeam.id]);

  const activePlayoffSubtitle = useMemo(() => {
    if (!activePlayoffTie) return null;
    const isHigher = activePlayoffTie.higherSeedTeamId === activeTeam.id;
    const oppId = isHigher ? activePlayoffTie.lowerSeedTeamId : activePlayoffTie.higherSeedTeamId;
    const opp = TEAM_BY_ID.get(oppId);
    return {
      tieId: activePlayoffTie.id,
      tierLabel: activePlayoffTie.tierLabel,
      role: isHigher ? 'Leg 1 Host' : 'Leg 2 Host',
      oppName: opp?.name ?? oppId.toUpperCase(),
    };
  }, [activePlayoffTie, activeTeam.id]);

  const isGlobalPlayoffMatrix = stageFilter === 'PO' && !activePlayoffTie;

  const renderFixtureColumn = (
    heading: 'HOME FIXTURES' | 'AWAY FIXTURES',
    list: AtlasDisplayMatch[],
    isHomeColumn: boolean
  ) => (
    <div
      data-testid={isHomeColumn ? 'atlas-home-column' : 'atlas-away-column'}
      className="min-w-0 h-full rounded-2xl bg-[#040d38]/92 border border-sky-400/25 shadow-[0_24px_60px_-20px_rgba(2,6,23,0.9)] overflow-hidden flex flex-col"
    >
      <div className="px-4 sm:px-5 py-4 border-b border-sky-400/20 text-center shrink-0">
        <h3 className="font-display text-2xl sm:text-3xl font-extrabold tracking-wide text-white uppercase leading-none">
          {isGlobalPlayoffMatrix
            ? isHomeColumn
              ? 'LEG 1 PLAY-OFF HOSTS'
              : 'LEG 2 PLAY-OFF HOSTS'
            : heading}
        </h3>
        <div className="text-[11px] font-mono text-sky-300/85 mt-1.5 tabular-nums">
          {isGlobalPlayoffMatrix
            ? `${list.length} ${isHomeColumn ? '1st-Leg' : '2nd-Leg'} Matches · ${
                playoffTierFilter === 'ALL'
                  ? 'League A/B & B/C'
                  : `League ${playoffTierFilter}`
              }`
            : `${list.length} ${isHomeColumn ? 'Home' : 'Away'} Matches · ${
                stageFilter === 'QF'
                  ? 'Quarter-Final Tie'
                  : stageFilter === 'PO'
                    ? `${activePlayoffTie?.tierLabel ?? 'Promotion/Relegation'} Play-Off`
                    : activeQfTie && stageFilter === 'ALL'
                      ? `Group ${activeTeam.group} + QF`
                      : activePlayoffTie && stageFilter === 'ALL'
                        ? `Group ${activeTeam.group} + Play-Off`
                        : `Group ${activeTeam.group}`
              }`}
        </div>
      </div>

      <div className="flex-1 px-4 sm:px-5 py-4 flex flex-col justify-evenly gap-1">
        {list.length === 0 ? (
          <div className="py-10 px-3 text-center space-y-2">
            <div className="text-xs font-semibold text-slate-200">
              {stageFilter === 'PO'
                ? `No March 2027 Play-off legs match the current filter.`
                : `${activeTeam.name} is not currently in the League A Quarter-Finals.`}
            </div>
            <button
              type="button"
              onClick={() => setStageFilter('ALL')}
              className="px-3 py-1.5 rounded-lg bg-sky-500/20 border border-sky-400/40 text-[11px] font-semibold text-sky-200 hover:bg-sky-500/30 cursor-pointer"
            >
              Show All Active Stages
            </button>
          </div>
        ) : (
          list.map((fx, idx) => {
            const opp = TEAM_BY_ID.get(fx.opponentId);
            if (!opp) return null;
            const pairHome = fx.homeTeamId ? TEAM_BY_ID.get(fx.homeTeamId) : undefined;
            const pairAway = fx.awayTeamId ? TEAM_BY_ID.get(fx.awayTeamId) : undefined;
            const isBcPlayoff = fx.playoffTierLabel?.includes('B/C');

            return (
              <React.Fragment key={fx.id}>
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.015 }}
                  onClick={() => setSelectedTeamId(opp.id)}
                  className={`w-full py-3 px-3 rounded-xl transition-colors flex flex-col items-center justify-center text-center gap-2.5 cursor-pointer group min-w-0 ${
                    fx.isQuarterFinal
                      ? 'bg-amber-400/[0.08] border border-amber-400/35 hover:bg-amber-400/[0.14]'
                      : fx.isPlayoff
                        ? isBcPlayoff
                          ? 'bg-emerald-400/[0.07] border border-emerald-400/35 hover:bg-emerald-400/[0.13]'
                          : 'bg-sky-400/[0.08] border border-sky-400/35 hover:bg-sky-400/[0.14]'
                        : 'hover:bg-white/[0.05]'
                  }`}
                >
                  {fx.isQuarterFinal && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold uppercase tracking-wider text-amber-300">
                      <Trophy className="w-3 h-3" />
                      <span>Quarter-Final Knockout</span>
                    </span>
                  )}
                  {fx.isPlayoff && (
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-mono font-bold uppercase tracking-wider ${
                        isBcPlayoff ? 'text-emerald-300' : 'text-sky-300'
                      }`}
                    >
                      <ArrowLeftRight className="w-3 h-3" />
                      <span>{fx.playoffTierLabel ?? 'Promotion / Relegation Play-Off'}</span>
                    </span>
                  )}

                  {fx.isLeagueOverviewPair && pairHome && pairAway ? (
                    <div className="py-1 flex items-center justify-center gap-3">
                      <NationalFlag
                        code={pairHome.code}
                        name={pairHome.name}
                        shape="diamond"
                        size="lg"
                        neonColor={isBcPlayoff ? '#34D399' : '#38BDF8'}
                      />
                      <span className="font-mono text-[11px] font-extrabold text-slate-300 uppercase">
                        vs
                      </span>
                      <NationalFlag
                        code={pairAway.code}
                        name={pairAway.name}
                        shape="diamond"
                        size="lg"
                        neonColor={getNationalTeamColors(pairAway.id).accent}
                      />
                    </div>
                  ) : (
                    /* Primary Visual: Opponent Flag */
                    <div className="py-1 flex items-center justify-center">
                      <NationalFlag
                        code={opp.code}
                        name={opp.name}
                        shape="diamond"
                        size="xl"
                        neonColor={
                          fx.isQuarterFinal
                            ? '#FACC15'
                            : fx.isPlayoff
                              ? isBcPlayoff
                                ? '#34D399'
                                : '#38BDF8'
                              : getNationalTeamColors(opp.id).accent
                        }
                      />
                    </div>
                  )}

                  {/* Opponent Identity with Secondary Logo */}
                  <div className="w-full min-w-0 space-y-1">
                    {fx.isLeagueOverviewPair && pairHome && pairAway ? (
                      <div className="flex items-center justify-center gap-1.5 min-w-0">
                        <NationCrest
                          code={pairHome.code}
                          name={pairHome.name}
                          size="xs"
                          showHalo={false}
                          showShadow={false}
                        />
                        <span className="font-display text-base sm:text-lg font-bold text-white group-hover:text-sky-300 transition-colors tracking-wide uppercase truncate">
                          {pairHome.code} vs {pairAway.code}
                        </span>
                        <NationCrest
                          code={pairAway.code}
                          name={pairAway.name}
                          size="xs"
                          showHalo={false}
                          showShadow={false}
                        />
                      </div>
                    ) : (
                      <div className="flex items-center justify-center gap-2 min-w-0">
                        <NationCrest
                          code={opp.code}
                          name={opp.name}
                          size="xs"
                          showHalo={false}
                          showShadow={false}
                        />
                        <span className="font-display text-lg sm:text-xl font-bold text-white group-hover:text-sky-300 transition-colors tracking-wide uppercase truncate">
                          {opp.name}
                        </span>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-[11px] font-mono tabular-nums text-slate-300">
                      <span
                        className={
                          fx.isQuarterFinal
                            ? 'text-amber-300 font-bold'
                            : fx.isPlayoff
                              ? isBcPlayoff
                                ? 'text-emerald-300 font-bold'
                                : 'text-sky-300 font-bold'
                              : ''
                        }
                      >
                        {fx.stageTag}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{fx.date}</span>
                      <span aria-hidden="true">·</span>
                      <span className={`font-bold ${fx.outcomeColorClass}`}>{fx.outcomeLabel}</span>
                    </div>

                    <div className="text-[11px] text-slate-400 flex items-center justify-center gap-1.5 w-full min-w-0 px-1">
                      <MapPin className="w-3 h-3 shrink-0 text-sky-400/80" />
                      <span className="truncate">{fx.venueDisplay}</span>
                    </div>
                  </div>
                </motion.button>

                {idx < list.length - 1 && (
                  <div
                    aria-hidden="true"
                    className="h-px w-3/4 mx-auto my-1 bg-gradient-to-r from-transparent via-sky-400/65 to-transparent shrink-0"
                  />
                )}
              </React.Fragment>
            );
          })
        )}
      </div>
    </div>
  );

  return (
    <div data-testid="nations-league-atlas-view" className="space-y-6">
      {/* Page Header & Controls */}
      <section className="unl-glass rounded-2xl border border-slate-200 dark:border-sky-400/25 p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2.5">
              <Compass className="w-5 h-5 shrink-0 text-blue-600 dark:text-sky-300" />
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight">
                Nations League Atlas
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
              Explore Every Nation&apos;s European Journey — Home &amp; Away 2026/27 League Phase, March 2027 Quarter-Finals &amp; Promotion/Relegation Play-Off Opponent Matrix across all 54 UEFA associations.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="atlas-prev-nation-btn"
              onClick={() => handleStepNation(-1)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-[#0a1024] border border-slate-300 dark:border-white/15 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-blue-500 dark:hover:border-sky-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ChevronLeft className="w-4 h-4 shrink-0" />
              <span>Previous Nation</span>
            </button>
            <button
              type="button"
              data-testid="atlas-next-nation-btn"
              onClick={() => handleStepNation(1)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-[#0a1024] border border-slate-300 dark:border-white/15 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-blue-500 dark:hover:border-sky-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Next Nation</span>
              <ChevronRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>

        {/* Search, Selector & League / QF / Group / Stage / Venue Filters */}
        <div className="pt-4 border-t border-slate-200 dark:border-white/10 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <div className="relative w-full sm:w-52">
              <Search className="w-4 h-4 text-slate-500 dark:text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search 54 nations or code..."
                aria-label="Search UEFA national teams in Atlas"
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-100 dark:bg-[#0a1024] border border-slate-300 dark:border-white/15 text-xs text-slate-900 dark:text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500 dark:focus:border-sky-400"
              />
            </div>

            <select
              aria-label="Select national team for Atlas"
              value={activeTeam.id}
              onChange={(e) => setSelectedTeamId(e.target.value)}
              className="w-full sm:w-auto sm:max-w-[220px] px-3 py-2 rounded-xl bg-slate-100 dark:bg-[#0a1024] border border-slate-300 dark:border-white/15 text-xs font-semibold text-slate-900 dark:text-white"
            >
              {teams
                .slice()
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.code} · {t.group}
                    {qfTeamIds.has(t.id) ? ' · QF' : poTeamIds.has(t.id) ? ' · PO' : ''})
                  </option>
                ))}
            </select>

            <div className="flex flex-wrap items-center gap-1.5">
              {(['ALL', 'A', 'B', 'C', 'D', 'QF', 'PO'] as const).map((lg) => (
                <button
                  key={lg}
                  type="button"
                  data-testid={
                    lg === 'QF'
                      ? 'atlas-filter-qf'
                      : lg === 'PO'
                        ? 'atlas-filter-po'
                        : undefined
                  }
                  onClick={() => {
                    setLeagueFilter(lg);
                    setGroupFilter('ALL');
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                    leagueFilter === lg
                      ? lg === 'QF'
                        ? 'bg-[#F5B800] text-[#091026]'
                        : lg === 'PO'
                          ? 'bg-sky-500 text-white'
                          : 'bg-blue-600 text-white'
                      : 'bg-slate-100 dark:bg-[#0a1024] border border-slate-300 dark:border-white/12 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {lg === 'ALL'
                    ? 'All Leagues'
                    : lg === 'QF'
                      ? `QF Teams (${qfTeamIds.size})`
                      : lg === 'PO'
                        ? `Play-offs (${poTeamIds.size})`
                        : `League ${lg}`}
                </button>
              ))}
            </div>

            {(leagueFilter === 'PO' || stageFilter === 'PO') && (
              <div
                data-testid="atlas-po-tier-filter"
                className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0a1024] border border-sky-400/30"
              >
                {(
                  [
                    { id: 'ALL', label: `All Ties (${dynamicPlayoffs.length})` },
                    { id: 'A/B', label: 'League A/B' },
                    { id: 'B/C', label: 'League B/C' },
                  ] as const
                ).map((tier) => (
                  <button
                    key={tier.id}
                    type="button"
                    data-testid={`atlas-po-tier-${tier.id.replace('/', '').toLowerCase()}`}
                    onClick={() => setPlayoffTierFilter(tier.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                      playoffTierFilter === tier.id
                        ? tier.id === 'B/C'
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-sky-500 text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {tier.label}
                  </button>
                ))}
              </div>
            )}

            <select
              aria-label="Filter by group"
              value={groupFilter}
              onChange={(e) => setGroupFilter(e.target.value as 'ALL' | GroupId)}
              className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-[#0a1024] border border-slate-300 dark:border-white/15 text-xs font-mono text-slate-900 dark:text-white"
            >
              <option value="ALL">All Groups</option>
              {availableGroups.map((gid) => (
                <option key={gid} value={gid}>
                  Group {gid}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12">
              {(
                [
                  { id: 'ALL', label: 'All Stages' },
                  { id: 'GROUP', label: 'Group Only' },
                  { id: 'QF', label: 'QF Only' },
                  { id: 'PO', label: 'Play-off Only' },
                ] as const
              ).map((sf) => (
                <button
                  key={sf.id}
                  type="button"
                  data-testid={`atlas-stage-${sf.id.toLowerCase()}`}
                  onClick={() => setStageFilter(sf.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                    stageFilter === sf.id
                      ? sf.id === 'PO'
                        ? 'bg-sky-500 text-white'
                        : 'bg-[#F5B800] text-[#091026]'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {sf.label}
                </button>
              ))}
            </div>

            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12">
              {(
                [
                  { id: 'ALL', label: 'Home & Away' },
                  { id: 'HOME', label: 'Home Only' },
                  { id: 'AWAY', label: 'Away Only' },
                ] as const
              ).map((vf) => (
                <button
                  key={vf.id}
                  type="button"
                  onClick={() => setVenueFilter(vf.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                    venueFilter === vf.id
                      ? 'unl-active-tab text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {vf.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Main Graphic Poster Canvas (Reference Image 1 Composition) */}
      <AnimatePresence mode="wait">
        <motion.section
          key={activeTeam.id}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.18 }}
          className="relative rounded-2xl overflow-hidden border border-sky-400/35 bg-gradient-to-br from-[#06124d] via-[#0c268c] to-[#05103a] shadow-[0_28px_70px_-24px_rgba(37,99,235,0.65)]"
        >
          {/* Decorative Diagonal Energy Beams */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-45"
            style={{
              backgroundImage:
                'linear-gradient(118deg, transparent 36%, rgba(56, 189, 248, 0.28) 36.4%, transparent 37%), linear-gradient(32deg, transparent 62%, rgba(236, 72, 153, 0.24) 62.3%, transparent 63%)',
            }}
          />

          <div className="relative z-10 p-5 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Left Focal Identity Column */}
            <div className="lg:col-span-5 min-w-0 flex flex-col justify-between gap-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <NationsLeagueLogo compact showSeason />
                <span className="font-mono text-xs text-sky-300 tabular-nums">
                  {groupHomeCount}H / {groupAwayCount}A Group
                  {activeQfTie ? ' + QF Two-Leg' : activePlayoffTie ? ' + Play-Off Two-Leg' : ''}
                </span>
              </div>

              <div className="flex flex-col items-center text-center space-y-5 my-auto py-4 min-w-0">
                {/* Primary Hero Visual: National Flag */}
                <div className="p-2 flex items-center justify-center">
                  <NationalFlag
                    code={activeTeam.code}
                    name={activeTeam.name}
                    shape="diamond"
                    size="3xl"
                    neonColor={teamColors.accent}
                  />
                </div>

                <div className="space-y-2 w-full min-w-0">
                  <h2 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-sky-300 uppercase break-words leading-none">
                    {activeTeam.name}
                  </h2>
                  <div className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-white uppercase leading-[0.95]">
                    {stageFilter === 'QF'
                      ? 'QUARTER-FINAL'
                      : stageFilter === 'PO'
                        ? 'PLAY-OFF'
                        : activeQfTie && stageFilter === 'ALL'
                          ? 'LEAGUE & QF'
                          : activePlayoffTie && stageFilter === 'ALL'
                            ? 'LEAGUE & PLAY-OFF'
                            : 'LEAGUE PHASE'}
                    <br />
                    OPPONENTS
                  </div>
                </div>

                {/* Secondary Logo + Association & Group Metadata */}
                <div className="flex flex-wrap items-center justify-center gap-2.5 text-xs font-mono text-slate-200 tabular-nums px-2">
                  <NationCrest
                    code={activeTeam.code}
                    name={activeTeam.name}
                    size="sm"
                    showHalo={false}
                    showShadow={false}
                  />
                  <span>League {activeTeam.league}</span>
                  <span aria-hidden="true">·</span>
                  <span>Group {activeTeam.group}</span>
                  <span aria-hidden="true">·</span>
                  <span>FIFA #{activeTeam.fifaRank}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-300">{activeTeam.association}</span>
                </div>

                {activeQfSubtitle && (
                  <div className="inline-flex flex-wrap items-center justify-center gap-2 px-3 py-1.5 rounded-xl bg-amber-400/15 border border-amber-400/40 text-xs font-mono text-amber-200">
                    <Trophy className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span>
                      {activeQfSubtitle.tieLabel} ({activeQfSubtitle.seed}) vs {activeQfSubtitle.oppName}
                    </span>
                  </div>
                )}

                {activePlayoffSubtitle && (
                  <div className="inline-flex flex-wrap items-center justify-center gap-2 px-3 py-1.5 rounded-xl bg-sky-400/15 border border-sky-400/40 text-xs font-mono text-sky-200">
                    <ArrowLeftRight className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                    <span>
                      {activePlayoffSubtitle.tierLabel} Play-Off ({activePlayoffSubtitle.tieId} · {activePlayoffSubtitle.role}) vs {activePlayoffSubtitle.oppName}
                    </span>
                  </div>
                )}

                {isGlobalPlayoffMatrix && (
                  <div
                    data-testid="atlas-global-po-matrix-notice"
                    className="inline-flex flex-wrap items-center justify-center gap-2 px-3 py-1.5 rounded-xl bg-sky-400/15 border border-sky-400/40 text-xs font-mono text-sky-200"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                    <span>
                      {activeTeam.name} not in Play-Offs · Showing {filteredDynamicPlayoffs.length} League A/B &amp; B/C Ties
                    </span>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-white/15 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-200">
                <div className="inline-flex items-center gap-1.5 min-w-0">
                  <Calendar className="w-3.5 h-3.5 shrink-0 text-sky-300" />
                  <span className="truncate">
                    {homeStadium ? `${homeStadium.name} (${homeStadium.city})` : activeTeam.name}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectNation(activeTeam.id)}
                  className="inline-flex items-center gap-1.5 text-sky-300 hover:text-white font-semibold cursor-pointer shrink-0"
                >
                  <span>Open Full Nation Dossier</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Right Dual Vertical Columns (HOME & AWAY) */}
            <div
              className={`lg:col-span-7 min-w-0 grid gap-4 items-stretch ${
                venueFilter === 'ALL' ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
              }`}
            >
              {(venueFilter === 'ALL' || venueFilter === 'HOME') &&
                renderFixtureColumn('HOME FIXTURES', homeMatches, true)}
              {(venueFilter === 'ALL' || venueFilter === 'AWAY') &&
                renderFixtureColumn('AWAY FIXTURES', awayMatches, false)}
            </div>
          </div>

          <MosaicRibbonBar heightClass="h-1.5" className="relative z-10" />
        </motion.section>
      </AnimatePresence>

      {/* League A Quarter-Finals Matchup Explorer Strip (March 2027) */}
      {quarterFinals.length > 0 && (
        <section
          data-testid="atlas-qf-bracket-strip"
          className="unl-glass rounded-2xl border border-slate-200 dark:border-amber-400/25 p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-500 dark:text-[#F5B800]" />
                <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  League A Quarter-Finals · March 2027 Two-Leg Ties
                </h3>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                Click any Quarter-Finalist below to load its full Group Stage &amp; Quarter-Final Home/Away Atlas matrix.
              </p>
            </div>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              4 Ties · 8 League A Qualifiers
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
            {quarterFinals.map((qf) => {
              const home = qf.homeTeamId ? TEAM_BY_ID.get(qf.homeTeamId) : undefined;
              const away = qf.awayTeamId ? TEAM_BY_ID.get(qf.awayTeamId) : undefined;
              if (!home || !away) return null;
              const isTieActive = activeTeam.id === home.id || activeTeam.id === away.id;
              const hasScores = qf.leg1HomeGoals !== null && qf.leg2HomeGoals !== null;
              const homeAgg =
                hasScores && qf.leg1HomeGoals !== null && qf.leg2AwayGoals !== null
                  ? qf.leg1HomeGoals + qf.leg2AwayGoals
                  : null;
              const awayAgg =
                hasScores && qf.leg1AwayGoals !== null && qf.leg2HomeGoals !== null
                  ? qf.leg1AwayGoals + qf.leg2HomeGoals
                  : null;

              return (
                <div
                  key={qf.id}
                  data-testid={`atlas-qf-card-${qf.id}`}
                  className={`rounded-xl border p-3.5 space-y-3 transition-colors ${
                    isTieActive
                      ? 'bg-[#071654] border-amber-400 text-white shadow-md'
                      : 'bg-slate-50 dark:bg-[#0a1024] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                    <span className={isTieActive ? 'text-amber-300 font-bold' : 'text-blue-700 dark:text-sky-300 font-bold'}>
                      {qf.label}
                    </span>
                    <span className={isTieActive ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'}>
                      {hasScores ? (qf.decidedBy === 'penalties' ? 'Agg · Pens (Sim)' : 'Agg (Sim)') : 'Mar 2027'}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {[
                      { team: home, seed: qf.homeSeedLabel, agg: homeAgg },
                      { team: away, seed: qf.awaySeedLabel, agg: awayAgg },
                    ].map(({ team, seed, agg }) => {
                      const selected = team.id === activeTeam.id;
                      return (
                        <button
                          key={`${qf.id}-${team.id}`}
                          type="button"
                          onClick={() => setSelectedTeamId(team.id)}
                          className={`w-full rounded-lg px-2.5 py-2 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                            selected
                              ? 'bg-white/15 ring-1 ring-sky-400'
                              : isTieActive
                                ? 'hover:bg-white/10'
                                : 'hover:bg-slate-200/70 dark:hover:bg-white/5'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {/* Primary: Flag */}
                            <NationalFlag code={team.code} name={team.name} shape="diamond" size="sm" />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-bold truncate">{team.name}</span>
                                {/* Secondary: Logo */}
                                <NationCrest
                                  code={team.code}
                                  name={team.name}
                                  size="xs"
                                  showHalo={false}
                                  showShadow={false}
                                />
                              </div>
                              <div
                                className={`text-[10px] font-mono truncate ${
                                  isTieActive ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'
                                }`}
                              >
                                {seed}
                              </div>
                            </div>
                          </div>
                          <span className="font-mono text-sm font-extrabold tabular-nums shrink-0">
                            {agg !== null ? agg : '—'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* March 2027 Promotion / Relegation Play-Offs Explorer Strip (Dynamic A/B & B/C) */}
      {dynamicPlayoffs.length > 0 && (
        <section
          data-testid="atlas-po-bracket-strip"
          className="unl-glass rounded-2xl border border-slate-200 dark:border-sky-400/25 p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="inline-flex flex-wrap items-center gap-2">
                <ArrowLeftRight className="w-4 h-4 text-sky-600 dark:text-sky-300" />
                <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  League A/B &amp; B/C Promotion / Relegation Play-Offs · March 2027 Two-Leg Ties
                </h3>
                <span
                  data-testid="atlas-po-sync-badge"
                  className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase tracking-wider border ${
                    playoffSyncStatus === 'live-verified'
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35'
                      : playoffSyncStatus === 'syncing'
                        ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35'
                        : 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/35'
                  }`}
                  title={playoffSourceLabel}
                >
                  {playoffSyncStatus === 'live-verified'
                    ? 'Live Schedule Verified'
                    : playoffSyncStatus === 'syncing'
                      ? 'Syncing Play-offs...'
                      : 'Engine Synced'}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                Dynamically derived from live group standings &amp; March 2027 playoff schedule. Click any contender to inspect its Home &amp; Away matrix or switch to &ldquo;Play-off Only&rdquo;.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12">
                {(
                  [
                    { id: 'ALL', label: `All (${dynamicPlayoffs.length})` },
                    { id: 'A/B', label: 'League A/B (4)' },
                    { id: 'B/C', label: 'League B/C (4)' },
                  ] as const
                ).map((tier) => (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => setPlayoffTierFilter(tier.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold cursor-pointer whitespace-nowrap transition-colors ${
                      playoffTierFilter === tier.id
                        ? tier.id === 'B/C'
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-sky-500 text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {tier.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                data-testid="atlas-po-refresh-btn"
                onClick={() => loadDynamicPlayoffs(true)}
                disabled={playoffSyncStatus === 'syncing'}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-[#0a1024] border border-slate-300 dark:border-white/15 text-[11px] font-semibold text-slate-800 dark:text-slate-200 hover:border-sky-400 transition-colors cursor-pointer disabled:opacity-60"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${playoffSyncStatus === 'syncing' ? 'animate-spin' : ''}`}
                />
                <span>Refresh Play-offs</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
            {filteredDynamicPlayoffs.map((po) => {
              const higher = TEAM_BY_ID.get(po.higherSeedTeamId);
              const lower = TEAM_BY_ID.get(po.lowerSeedTeamId);
              if (!higher || !lower) return null;
              const isTieActive = activeTeam.id === higher.id || activeTeam.id === lower.id;
              const hasScores = po.leg1HomeGoals !== null && po.leg2HomeGoals !== null;
              const higherAgg =
                hasScores && po.leg1HomeGoals !== null && po.leg2AwayGoals !== null
                  ? po.leg1HomeGoals + po.leg2AwayGoals
                  : null;
              const lowerAgg =
                hasScores && po.leg1AwayGoals !== null && po.leg2HomeGoals !== null
                  ? po.leg1AwayGoals + po.leg2HomeGoals
                  : null;
              const leg1Meta = dynamicPlayoffLegs.find(
                (l) => l.tieId === po.id && l.leg === 1
              );
              const leg2Meta = dynamicPlayoffLegs.find(
                (l) => l.tieId === po.id && l.leg === 2
              );

              return (
                <div
                  key={po.id}
                  data-testid={`atlas-po-card-${po.id}`}
                  className={`rounded-xl border p-3.5 space-y-2.5 transition-colors ${
                    isTieActive
                      ? 'bg-[#071654] border-sky-400 text-white shadow-md'
                      : 'bg-slate-50 dark:bg-[#0a1024] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                    <span
                      className={
                        isTieActive
                          ? 'text-sky-300 font-bold'
                          : po.tierLabel === 'League A/B'
                            ? 'text-blue-700 dark:text-sky-300 font-bold'
                            : 'text-emerald-700 dark:text-emerald-300 font-bold'
                      }
                    >
                      {po.tierLabel} · {po.id}
                    </span>
                    <span className={isTieActive ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'}>
                      {hasScores ? 'Agg (Sim)' : '25–31 Mar'}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {[
                      {
                        team: higher,
                        legRole: 'Leg 1 Host',
                        seedLabel: po.higherSeedLabel,
                        agg: higherAgg,
                        meta: leg1Meta,
                      },
                      {
                        team: lower,
                        legRole: 'Leg 2 Host',
                        seedLabel: po.lowerSeedLabel,
                        agg: lowerAgg,
                        meta: leg2Meta,
                      },
                    ].map(({ team, legRole, seedLabel, agg, meta }) => {
                      const selected = team.id === activeTeam.id;
                      return (
                        <button
                          key={`${po.id}-${team.id}`}
                          type="button"
                          onClick={() => setSelectedTeamId(team.id)}
                          className={`w-full rounded-lg px-2.5 py-2 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                            selected
                              ? 'bg-white/15 ring-1 ring-sky-400'
                              : isTieActive
                                ? 'hover:bg-white/10'
                                : 'hover:bg-slate-200/70 dark:hover:bg-white/5'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {/* Primary: Flag */}
                            <NationalFlag code={team.code} name={team.name} shape="diamond" size="sm" />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-bold truncate">{team.name}</span>
                                {/* Secondary: Logo */}
                                <NationCrest
                                  code={team.code}
                                  name={team.name}
                                  size="xs"
                                  showHalo={false}
                                  showShadow={false}
                                />
                              </div>
                              <div
                                className={`text-[10px] font-mono truncate ${
                                  isTieActive ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'
                                }`}
                              >
                                {legRole} ({seedLabel})
                                {meta ? ` · ${meta.shortDay} · ${meta.venueName}` : ''}
                              </div>
                            </div>
                          </div>
                          <span className="font-mono text-sm font-extrabold tabular-nums shrink-0">
                            {agg !== null ? agg : '—'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Bottom 54-Nation Selector Directory */}
      <section className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              All Participating UEFA Associations ({filteredTeams.length} of {teams.length})
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Select any national federation below to inspect its 2026/27 Home &amp; Away fixture matrix.
            </p>
          </div>
          {(leagueFilter !== 'ALL' || groupFilter !== 'ALL' || searchQuery) && (
            <button
              type="button"
              onClick={() => {
                setLeagueFilter('ALL');
                setGroupFilter('ALL');
                setSearchQuery('');
              }}
              className="text-xs font-semibold text-blue-700 dark:text-sky-300 hover:underline cursor-pointer"
            >
              Reset Filters
            </button>
          )}
        </div>

        {filteredTeams.length === 0 ? (
          <div className="py-8 text-center text-sm text-slate-600 dark:text-slate-400">
            No UEFA national teams match your active filter criteria.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
            {filteredTeams.map((t) => {
              const isSelected = t.id === activeTeam.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  data-testid={`atlas-team-tile-${t.id}`}
                  onClick={() => setSelectedTeamId(t.id)}
                  className={`min-w-0 rounded-xl p-2.5 border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                    isSelected
                      ? 'bg-[#071654] border-sky-400 text-white shadow-md'
                      : 'bg-slate-50 dark:bg-[#0a1024] border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-200 hover:border-blue-500 dark:hover:border-sky-400/50'
                  }`}
                >
                  {/* Primary: Flag */}
                  <div className="shrink-0 p-0.5">
                    <NationalFlag code={t.code} name={t.name} shape="diamond" size="sm" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold truncate">{t.name}</div>
                    <div
                      className={`text-[10px] font-mono flex items-center gap-1 ${
                        isSelected ? 'text-sky-300' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      <span>{t.group}</span>
                      <span>·</span>
                      <span>{t.code}</span>
                      {qfTeamIds.has(t.id) && (
                        <>
                          <span>·</span>
                          <span className={isSelected ? 'text-amber-300 font-bold' : 'text-amber-600 dark:text-amber-400 font-bold'}>
                            QF
                          </span>
                        </>
                      )}
                      {poTeamIds.has(t.id) && (
                        <>
                          <span>·</span>
                          <span className={isSelected ? 'text-sky-300 font-bold' : 'text-blue-600 dark:text-sky-400 font-bold'}>
                            PO
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  {/* Secondary: Team Logo */}
                  <NationCrest
                    code={t.code}
                    name={t.name}
                    size="xs"
                    showHalo={false}
                    showShadow={false}
                    className="shrink-0 opacity-85"
                  />
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};


