import React, { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Activity, Cloud, Eye, EyeOff, List, Play, Radio, RotateCcw, Scale, Search, ShieldAlert, Sparkles, Target, Trophy, Tv } from 'lucide-react';
import { FixtureMatch, GoalEvent, LeagueId, NationalTeam } from '../../types/competition';
import { TEAM_BY_ID } from '../../data/nationalTeams';
import { STADIUM_BY_ID } from '../../data/stadiums';
import { getFixtureVenueInfo } from '../../data/matchVenues';
import { INTERNATIONAL_PLAYERS } from '../../data/players';
import { computeFixturePotm } from '../../data/potmAwardsData';
import { POTM_TROPHY_IMAGE } from '../../data/teamPhotos';
import { getNationalTeamColors, getTeamAccentCssVars } from '../../data/nationalTeamColors';
import { generateMatchGoalEvents } from '../../data/matchGoalEvents';
import {
  buildRefereeAnalytics,
  canonicalizeRefereeName,
  UEFA_REFEREE_ROSTER,
} from '../../data/tournamentAnalyticsData';
import { computeMatchProbabilities } from '../../engine/simulationEngine';
import { useDisplayPreferences } from '../../context/DisplayPreferencesContext';
import { NationalFlag } from '../shared/NationalFlag';
import { NationCrest } from '../shared/NationCrest';
import { BroadcastLiveClockBar, BroadcastMatchdayRibbon } from '../shared/BroadcastGraphics';
import { LEAGUE_BRAND_META } from '../shared/NationsBrand';
import { PenaltyShootoutArena } from '../shared/PenaltyShootoutArena';
import {
  EliteXiFullscreenModal,
  UefaDiamondStatsOverlay,
  UefaLowerThirdStatsBar,
  UefaMatchdayScoreBanner,
  UefaPlayerOfTheMatchCard,
  UefaRefereeBroadcastPlate,
  UefaResultChevronCard,
  UefaResultsChevronList,
  UefaStartingXiBroadcast,
  UefaSubstitutionBar,
} from '../shared/UefaBroadcastSuite';
import { MatchTimeline } from '../fixtures/MatchTimeline';
import { LiveMatchModal } from '../fixtures/LiveMatchModal';
import { PitchHeatmapOverlay } from '../shared/PitchHeatmapOverlay';
import { DerbyHistoryTag } from '../fixtures/DerbyHistoryTag';
import { EliteMatchdayForecast } from '../fixtures/EliteMatchdayForecast';
import {
  MatchdayConditionPreset,
  MatchdayConditionsWidget,
  deriveWeatherTogglesFromCondition,
} from '../fixtures/MatchdayConditionsWidget';
import { WeatherToggles, computeMatchWeatherImpact } from '../../services/weatherService';
import { computeEliteForecastProbabilities } from '../../engine/statsEngine';
import { SimulationActionButton } from '../shared/SimulationProgressBanner';

interface FixturesMatchCentreViewProps {
  fixtures: FixtureMatch[];
  onUpdateScore: (fixtureId: string, homeScore: number, awayScore: number) => void;
  onSimulateMatch: (fixtureId: string, weatherToggles?: WeatherToggles) => void;
  onSimulateMatchday: (matchday: number) => void;
  onSimulateRemainingGroupStage?: () => void;
  isSimulatingGroupStage?: boolean;
  simulationProgress?: number;
  onResetFixtures: () => void;
  onOpenBroadcastMode?: () => void;
  onSelectNation?: (teamId: string) => void;
  initialFixtureId?: string;
  initialRefereeFilter?: string;
}

function getResolvedFixtureStats(
  fx: FixtureMatch,
  home: NationalTeam,
  away: NationalTeam
): {
  homePossession: number;
  awayPossession: number;
  homeShotsOnTarget: number;
  awayShotsOnTarget: number;
  isDerived: boolean;
} {
  if (fx.stats) {
    return {
      homePossession: fx.stats.homePossession,
      awayPossession: fx.stats.awayPossession,
      homeShotsOnTarget: fx.stats.homeShotsOnTarget,
      awayShotsOnTarget: fx.stats.awayShotsOnTarget,
      isDerived: false,
    };
  }
  const possDiff = (home.tactical.possession - away.tactical.possession) * 0.45 + 2;
  const homePossession = Math.max(32, Math.min(68, Math.round(50 + possDiff)));
  const awayPossession = 100 - homePossession;
  const hs = fx.homeScore ?? 0;
  const as = fx.awayScore ?? 0;
  const homeShotsOnTarget = Math.max(hs + 1, Math.round(hs * 1.6 + home.tactical.attack / 28));
  const awayShotsOnTarget = Math.max(as + 1, Math.round(as * 1.6 + away.tactical.attack / 30));
  return {
    homePossession,
    awayPossession,
    homeShotsOnTarget,
    awayShotsOnTarget,
    isDerived: true,
  };
}

function formatSideGoalscorers(events: GoalEvent[], side: 'home' | 'away'): string {
  const sideGoals = events
    .filter((g) => g.teamSide === side)
    .sort((a, b) => a.minuteSort - b.minuteSort);
  if (sideGoals.length === 0) return '—';

  const grouped = new Map<string, string[]>();
  for (const g of sideGoals) {
    const shortName = g.playerName.split(' ').slice(-1)[0] || g.playerName;
    const tag = g.goalType === 'pen' ? ' (P)' : g.goalType === 'og' ? ' (OG)' : '';
    const minStr = `${g.minute.includes("'") ? g.minute : `${g.minute}'`}${tag}`;
    const existing = grouped.get(shortName) ?? [];
    existing.push(minStr);
    grouped.set(shortName, existing);
  }

  return Array.from(grouped.entries())
    .map(([name, mins]) => `${name} ${mins.join(', ')}`)
    .join(' · ');
}

const UefaPotmTrophyIcon: React.FC<{
  testId?: string;
  sizeClass?: string;
}> = ({ testId, sizeClass = 'w-6 h-6' }) => {
  const [imgError, setImgError] = useState(false);

  if (imgError) {
    return (
      <span
        data-testid={testId}
        className={`inline-flex items-center justify-center rounded bg-sky-500/20 border border-sky-400/40 shrink-0 ${sizeClass}`}
      >
        <Trophy className="w-3.5 h-3.5 text-[#F5B800]" />
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center justify-center rounded bg-gradient-to-b from-[#162a6e] to-[#0a1338] border border-sky-400/40 p-0.5 shrink-0 shadow-sm ${sizeClass}`}
    >
      <img
        data-testid={testId}
        src={POTM_TROPHY_IMAGE}
        alt="UEFA Player of the Match Trophy"
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className="w-full h-full object-contain"
      />
    </span>
  );
};

export const FixturesMatchCentreView: React.FC<FixturesMatchCentreViewProps> = ({
  fixtures,
  onUpdateScore,
  onSimulateMatch,
  onSimulateMatchday,
  onSimulateRemainingGroupStage,
  isSimulatingGroupStage = false,
  simulationProgress = 0,
  onResetFixtures,
  onOpenBroadcastMode,
  onSelectNation,
  initialFixtureId,
  initialRefereeFilter,
}) => {
  const { showLogos, toggleShowLogos } = useDisplayPreferences();
  const [selectedLeague, setSelectedLeague] = useState<'ALL' | LeagueId>('ALL');
  const [selectedMatchday, setSelectedMatchday] = useState<'ALL' | number>(() =>
    initialRefereeFilter ? 'ALL' : 6
  );
  const [drawsOnly, setDrawsOnly] = useState(false);
  const [refereeFilterEnabled, setRefereeFilterEnabled] = useState<boolean>(
    () => Boolean(initialRefereeFilter)
  );
  const [selectedRefereeName, setSelectedRefereeName] = useState<string>(
    () => initialRefereeFilter ?? ''
  );
  const [showResultsSheet, setShowResultsSheet] = useState(false);
  const [matchCentreTab, setMatchCentreTab] = useState<
    'hub' | 'stats' | 'lineups' | 'officials' | 'shootout'
  >('hub');
  const [xiFocusSide, setXiFocusSide] = useState<'home' | 'away'>('home');
  const [xiFullscreenOpen, setXiFullscreenOpen] = useState(false);
  const [refPreviewOverride, setRefPreviewOverride] = useState<string>('');
  const [subCycleIdx, setSubCycleIdx] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [liveModalOpen, setLiveModalOpen] = useState(false);
  const [heatmapOverlayOpen, setHeatmapOverlayOpen] = useState(false);
  const [timelineFullView, setTimelineFullView] = useState(false);
  const [weatherPreset, setWeatherPreset] = useState<MatchdayConditionPreset>('venue');
  const matchCentreRef = useRef<HTMLElement | null>(null);
  const [selectedFixtureId, setSelectedFixtureId] = useState<string>(
    () =>
      initialFixtureId ??
      fixtures.find((f) => f.league === 'A' && f.matchday === 6)?.id ??
      fixtures[0]?.id ??
      ''
  );

  const refereeSummaries = useMemo(
    () => buildRefereeAnalytics(fixtures, 'ALL'),
    [fixtures]
  );
  const activeRefereeFilterName =
    selectedRefereeName || refereeSummaries[0]?.canonicalName || 'Felix Zwayer';

  const filteredFixtures = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return fixtures.filter((fx) => {
      if (selectedLeague !== 'ALL' && fx.league !== selectedLeague) return false;
      if (selectedMatchday !== 'ALL' && fx.matchday !== selectedMatchday) return false;
      if (
        drawsOnly &&
        !(fx.status === 'finished' && fx.homeScore !== null && fx.homeScore === fx.awayScore)
      ) {
        return false;
      }
      if (refereeFilterEnabled && activeRefereeFilterName) {
        const canon = canonicalizeRefereeName(fx.referee);
        if (canon.name.toLowerCase() !== activeRefereeFilterName.toLowerCase()) {
          return false;
        }
      }
      if (q) {
        const home = TEAM_BY_ID.get(fx.homeTeamId);
        const away = TEAM_BY_ID.get(fx.awayTeamId);
        const stadium = STADIUM_BY_ID.get(fx.stadiumId);
        const venueInfo = getFixtureVenueInfo(fx, stadium);
        const potm = fx.status === 'finished' ? computeFixturePotm(fx, INTERNATIONAL_PLAYERS) : null;
        const matchesText =
          home?.name.toLowerCase().includes(q) ||
          away?.name.toLowerCase().includes(q) ||
          fx.group.toLowerCase().includes(q) ||
          fx.referee.toLowerCase().includes(q) ||
          venueInfo.label.toLowerCase().includes(q) ||
          (potm?.playerName.toLowerCase().includes(q) ?? false);
        if (!matchesText) return false;
      }
      return true;
    });
  }, [
    fixtures,
    selectedLeague,
    selectedMatchday,
    drawsOnly,
    refereeFilterEnabled,
    activeRefereeFilterName,
    searchQuery,
  ]);

  // Group fixtures by Date & Matchday matching UEFA Matches grouped layout
  const groupedByDate = useMemo(() => {
    const map = new Map<string, { date: string; matchday: number; items: FixtureMatch[] }>();
    for (const fx of filteredFixtures) {
      const key = `${fx.date}__MD${fx.matchday}`;
      const existing = map.get(key);
      if (existing) {
        existing.items.push(fx);
      } else {
        map.set(key, { date: fx.date, matchday: fx.matchday, items: [fx] });
      }
    }
    return Array.from(map.values());
  }, [filteredFixtures]);

  const activeFixture =
    fixtures.find((f) => f.id === selectedFixtureId) ?? filteredFixtures[0] ?? fixtures[0];

  const activeHome = activeFixture ? TEAM_BY_ID.get(activeFixture.homeTeamId) : undefined;
  const activeAway = activeFixture ? TEAM_BY_ID.get(activeFixture.awayTeamId) : undefined;
  const activeStadium = activeFixture ? STADIUM_BY_ID.get(activeFixture.stadiumId) : undefined;
  const activeVenueInfo = activeFixture
    ? getFixtureVenueInfo(activeFixture, activeStadium)
    : undefined;
  const homeColors = activeHome ? getNationalTeamColors(activeHome.id) : undefined;
  const awayColors = activeAway ? getNationalTeamColors(activeAway.id) : undefined;
  const activeWeatherToggles = useMemo(
    () => deriveWeatherTogglesFromCondition(weatherPreset, activeStadium),
    [weatherPreset, activeStadium]
  );
  const activeWeatherRoof = activeStadium ? /retractable|dome/i.test(activeStadium.roof) : false;
  const activeWeatherImpact = useMemo(() => {
    if (!activeHome || !activeAway) return undefined;
    return computeMatchWeatherImpact(
      activeHome.eloRating,
      activeAway.eloRating,
      activeHome.tactical.possession,
      activeAway.tactical.possession,
      activeWeatherToggles,
      activeWeatherRoof
    );
  }, [activeHome, activeAway, activeWeatherToggles, activeWeatherRoof]);

  const activeProbs =
    activeHome && activeAway
      ? computeMatchProbabilities(
          activeWeatherImpact
            ? { ...activeHome, eloRating: activeWeatherImpact.adjustedHomeElo }
            : activeHome,
          activeWeatherImpact
            ? { ...activeAway, eloRating: activeWeatherImpact.adjustedAwayElo }
            : activeAway
        )
      : undefined;

  const activeGoalEvents = useMemo(() => {
    if (!activeFixture || activeFixture.status !== 'finished') return [];
    if (activeFixture.goalEvents && activeFixture.goalEvents.length > 0) {
      return activeFixture.goalEvents;
    }
    if ((activeFixture.homeScore ?? 0) + (activeFixture.awayScore ?? 0) === 0) {
      return [];
    }
    return generateMatchGoalEvents(
      activeFixture.id,
      activeFixture.homeTeamId,
      activeFixture.awayTeamId,
      activeFixture.homeScore,
      activeFixture.awayScore
    );
  }, [activeFixture]);

  const isActiveDraw = Boolean(
    activeFixture &&
      activeFixture.status === 'finished' &&
      activeFixture.homeScore !== null &&
      activeFixture.homeScore === activeFixture.awayScore
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-bold text-slate-900 dark:text-white">
            Matches &amp; Broadcast Match Centre
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Official 2026–27 UEFA Nations League matchday calendar, editable scorecards, goalscorer timelines &amp; venue conditions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {onOpenBroadcastMode && (
            <button
              type="button"
              onClick={onOpenBroadcastMode}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
            >
              <Radio className="w-3.5 h-3.5" />
              <span>Broadcast Mode</span>
            </button>
          )}
          {onSimulateRemainingGroupStage && fixtures.some((f) => f.status !== 'finished') && (
            <SimulationActionButton
              testId="fixtures-simulate-group-stage-btn"
              onClick={onSimulateRemainingGroupStage}
              isRunning={isSimulatingGroupStage}
              progress={simulationProgress}
              idleLabel="Simulate Remaining Group Stage"
              runningLabel="Simulating Group Stage"
              icon={<Sparkles className="w-3.5 h-3.5 text-[#F5B800]" />}
              className="unl-active-tab inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 shadow-sm"
            />
          )}
          {selectedMatchday !== 'ALL' && (
            <button
              type="button"
              onClick={() => onSimulateMatchday(selectedMatchday)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#2B8CE5] hover:bg-[#3B9DF5] text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Simulate Matchday {selectedMatchday}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onResetFixtures}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white hover:bg-slate-100 dark:bg-[#1A213B] dark:hover:bg-white/10 border border-slate-300 dark:border-white/12 text-slate-700 dark:text-slate-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Schedule</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="unl-glass rounded-xl border border-slate-200 dark:border-white/12 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0b132b] border border-slate-200 dark:border-white/10 max-w-full">
            {(['ALL', 'A', 'B', 'C', 'D'] as const).map((lg) => (
              <button
                key={lg}
                type="button"
                onClick={() => setSelectedLeague(lg)}
                style={
                  selectedLeague === lg && lg !== 'ALL'
                    ? { backgroundColor: LEAGUE_BRAND_META[lg].color }
                    : undefined
                }
                className={`px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  selectedLeague === lg
                    ? 'bg-[#2B8CE5] text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {lg === 'ALL' ? 'All Leagues' : `League ${lg}`}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0b132b] border border-slate-200 dark:border-white/10 max-w-full">
            <button
              type="button"
              onClick={() => setSelectedMatchday('ALL')}
              className={`px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
                selectedMatchday === 'ALL'
                  ? 'bg-slate-800 dark:bg-slate-700 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              All MD
            </button>
            {[1, 2, 3, 4, 5, 6].map((md) => (
              <button
                key={md}
                type="button"
                onClick={() => setSelectedMatchday(md)}
                className={`px-2.5 py-1 rounded text-xs font-mono transition-colors cursor-pointer ${
                  selectedMatchday === md
                    ? 'bg-slate-800 dark:bg-slate-700 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                MD{md}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto justify-end">
          <button
            type="button"
            data-testid="filter-draws-btn"
            onClick={() => {
              const next = !drawsOnly;
              setDrawsOnly(next);
              if (next) {
                setSelectedMatchday('ALL');
                const firstDraw = fixtures.find(
                  (f) => f.status === 'finished' && f.homeScore !== null && f.homeScore === f.awayScore
                );
                if (firstDraw) setSelectedFixtureId(firstDraw.id);
              }
            }}
            aria-pressed={drawsOnly}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              drawsOnly
                ? 'bg-amber-500/20 border-amber-500 text-amber-800 dark:text-amber-200'
                : 'bg-slate-100 dark:bg-[#0b132b] border-slate-300 dark:border-white/15 text-slate-700 dark:text-slate-200 hover:border-amber-400'
            }`}
          >
            <Target className="w-3.5 h-3.5" />
            <span>Drawn Matches</span>
          </button>

          <button
            type="button"
            data-testid="fixtures-referee-filter-toggle"
            role="switch"
            aria-checked={refereeFilterEnabled}
            onClick={() => {
              const next = !refereeFilterEnabled;
              setRefereeFilterEnabled(next);
              if (next) {
                setSelectedMatchday('ALL');
                const targetRef = activeRefereeFilterName;
                if (!selectedRefereeName) setSelectedRefereeName(targetRef);
                const firstMatch = fixtures.find(
                  (f) =>
                    canonicalizeRefereeName(f.referee).name.toLowerCase() ===
                    targetRef.toLowerCase()
                );
                if (firstMatch) setSelectedFixtureId(firstMatch.id);
              }
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              refereeFilterEnabled
                ? 'bg-[#2B8CE5] border-sky-400 text-white shadow-sm'
                : 'bg-slate-100 dark:bg-[#0b132b] border-slate-300 dark:border-white/15 text-slate-700 dark:text-slate-200 hover:border-sky-400'
            }`}
          >
            <Scale className="w-3.5 h-3.5" />
            <span>Filter by Referee</span>
          </button>

          {refereeFilterEnabled && (
            <select
              aria-label="Filter matches by referee"
              data-testid="fixtures-referee-select"
              value={activeRefereeFilterName}
              onChange={(e) => {
                const name = e.target.value;
                setSelectedRefereeName(name);
                setSelectedMatchday('ALL');
                const firstMatch = fixtures.find(
                  (f) =>
                    canonicalizeRefereeName(f.referee).name.toLowerCase() === name.toLowerCase()
                );
                if (firstMatch) setSelectedFixtureId(firstMatch.id);
              }}
              className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#0b132b] border border-blue-400 dark:border-sky-400/50 text-xs font-medium text-slate-900 dark:text-white max-w-[230px]"
            >
              {refereeSummaries.map((r) => (
                <option key={r.canonicalName} value={r.canonicalName}>
                  {r.canonicalName} ({r.code}) · {r.totalCards}C / {r.matches}M
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            data-testid="toggle-results-sheet-btn"
            onClick={() => setShowResultsSheet((v) => !v)}
            aria-pressed={showResultsSheet}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showResultsSheet
                ? 'unl-active-tab text-white border-sky-400'
                : 'bg-slate-100 dark:bg-[#0b132b] border-slate-300 dark:border-white/15 text-slate-700 dark:text-slate-200 hover:border-sky-400'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            <span>Results Sheet</span>
          </button>

          <button
            type="button"
            onClick={toggleShowLogos}
            aria-pressed={showLogos}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showLogos
                ? 'bg-slate-100 dark:bg-[#0b132b] border-slate-300 dark:border-white/15 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/10'
                : 'bg-blue-50 dark:bg-sky-500/15 border-blue-400 dark:border-sky-400/50 text-blue-700 dark:text-sky-200'
            }`}
          >
            {showLogos ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span>{showLogos ? 'Hide Logos' : 'Show Logos'}</span>
          </button>

          <div className="relative flex-1 lg:flex-initial lg:w-52">
            <Search className="w-4 h-4 text-slate-500 dark:text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              aria-label="Filter fixtures by nation, group, or referee"
              placeholder="Search nation, group, ref..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-slate-100 dark:bg-[#0b132b] border border-slate-300 dark:border-white/12 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#2B8CE5]"
            />
          </div>
        </div>
      </div>

      {/* Collapsible Full UEFA Chevron Results Sheet */}
      {showResultsSheet && (
        <UefaResultsChevronList
          fixtures={filteredFixtures}
          matchdayLabel={selectedMatchday === 'ALL' ? 'ALL MATCHDAYS' : `MATCHDAY ${selectedMatchday}`}
          onSelectFixture={(id) => {
            setSelectedFixtureId(id);
            setShowResultsSheet(false);
          }}
        />
      )}

      {/* Full-Width Horizontal Broadcast Match Centre (Desktop Full Width) */}
      <div className="space-y-8">
        {activeFixture && activeHome && activeAway && activeProbs && (
          <section
            ref={matchCentreRef}
            aria-label="Broadcast Match Centre"
            className="w-full rounded-2xl border bg-white dark:bg-[#141c38] overflow-hidden shadow-lg dark:shadow-none"
            style={{ borderColor: homeColors?.border ?? 'rgba(148,163,184,0.35)' }}
          >
            <div
              className="h-1.5 w-full"
              style={{
                background: `linear-gradient(90deg, ${homeColors?.accent ?? '#2B8CE5'} 0%, ${
                  awayColors?.accent ?? '#F5B800'
                } 100%)`,
              }}
            />
            <AnimatePresence mode="wait">
              <motion.div
                key={activeFixture.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, transition: { duration: 0.08 } }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="p-5 sm:p-6 space-y-5"
              >
                {/* Horizontal Top Bar: Group · Matchday + Sub-Tabs + Date */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-200/80 dark:border-white/10">
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
                    <span className="font-bold text-sm text-slate-900 dark:text-white">
                      Group {activeFixture.group} · Matchday {activeFixture.matchday}
                    </span>
                    <span className="text-slate-400">·</span>
                    <span className="font-mono">{activeFixture.date}</span>
                    <span
                      className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold uppercase ${
                        activeFixture.dataOrigin === 'user_prediction'
                          ? 'bg-amber-500/15 text-amber-700 dark:text-[#F7C72C]'
                          : activeFixture.dataOrigin === 'official' && activeFixture.status === 'finished'
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : activeFixture.status === 'finished'
                          ? 'bg-sky-500/15 text-blue-700 dark:text-sky-300'
                          : 'bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {activeFixture.dataOrigin === 'user_prediction'
                        ? 'User Prediction'
                        : activeFixture.dataOrigin === 'official' && activeFixture.status === 'finished'
                        ? 'Official FT'
                        : activeFixture.status === 'finished'
                        ? 'Simulated FT'
                        : activeFixture.kickoffUtc}
                    </span>
                    <DerbyHistoryTag
                      homeTeam={activeHome}
                      awayTeam={activeAway}
                      fixtures={fixtures}
                    />
                  </div>

                  {/* Match Centre Sub-Tabs */}
                  <div
                    role="tablist"
                    aria-label="Match Centre broadcast views"
                    className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 self-start lg:self-auto"
                  >
                    {(
                      [
                        { id: 'hub', label: 'Match Hub' },
                        { id: 'stats', label: 'Full Match Insights' },
                        { id: 'lineups', label: 'Starting XI' },
                        { id: 'officials', label: 'Subs & Referee' },
                        ...(isActiveDraw ? [{ id: 'shootout', label: 'Shootout Arena' }] : []),
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        data-testid={`mc-tab-${tab.id}`}
                        aria-selected={matchCentreTab === tab.id}
                        onClick={() => setMatchCentreTab(tab.id as typeof matchCentreTab)}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          matchCentreTab === tab.id
                            ? 'unl-active-tab text-white shadow-sm'
                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                {matchCentreTab === 'stats' && (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                    <div className="lg:col-span-12">
                      {(() => {
                        const activePotm = computeFixturePotm(
                          activeFixture,
                          INTERNATIONAL_PLAYERS,
                          activeGoalEvents
                        );
                        const potmTeam =
                          (activePotm ? TEAM_BY_ID.get(activePotm.winnerTeamId) : undefined) ??
                          activeHome;
                        const oppTeam = potmTeam.id === activeHome.id ? activeAway : activeHome;
                        const potmName = activePotm?.playerName ?? potmTeam.captain;

                        return (
                          <UefaPlayerOfTheMatchCard
                            playerName={potmName}
                            team={potmTeam}
                            opponentName={oppTeam.code}
                            scoreLine={
                              activePotm?.scoreLine ??
                              (activeFixture.status === 'finished'
                                ? `${activeFixture.homeScore ?? 0}–${activeFixture.awayScore ?? 0}`
                                : 'PRE')
                            }
                            goalsCount={activePotm?.goalsInMatch ?? 0}
                            assistsCount={activePotm?.assistsInMatch ?? 1}
                            matchRating={activePotm?.rating ?? '8.4'}
                            keyPasses={activePotm?.keyPasses ?? 3}
                            shotsOnTarget={activePotm?.shotsOnTarget ?? 2}
                            distanceKm={activePotm?.distanceKm ?? '10.8'}
                            passAccPct={activePotm?.passAccPct ?? 88}
                            highlightNote={
                              activePotm?.highlightNote ??
                              `Pre-match spotlight player for ${activeHome.code} vs ${activeAway.code} (${activeFixture.date})`
                            }
                          />
                        );
                      })()}
                    </div>
                    <div className="lg:col-span-7 space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                          Territorial &amp; Match Telemetry
                        </span>
                        <button
                          type="button"
                          data-testid="open-pitch-heatmap-insights-btn"
                          onClick={() => setHeatmapOverlayOpen(true)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs cursor-pointer shadow-sm"
                        >
                          <Target className="w-3.5 h-3.5" />
                          <span>Heatmaps &amp; Pitch Zones</span>
                        </button>
                      </div>
                      <UefaDiamondStatsOverlay
                        fixture={activeFixture}
                        homeTeam={activeHome}
                        awayTeam={activeAway}
                      />
                      <UefaLowerThirdStatsBar
                        fixture={activeFixture}
                        homeTeam={activeHome}
                        awayTeam={activeAway}
                      />
                    </div>
                    <div className="lg:col-span-5 space-y-4">
                      <UefaResultChevronCard
                        fixture={activeFixture}
                        homeTeam={activeHome}
                        awayTeam={activeAway}
                      />
                    </div>
                  </div>
                )}

                {matchCentreTab === 'lineups' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="inline-flex rounded-lg p-0.5 bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-[11px]">
                        <button
                          type="button"
                          onClick={() => setXiFocusSide('home')}
                          className={`px-3 py-1 rounded-md font-semibold cursor-pointer ${
                            xiFocusSide === 'home'
                              ? 'unl-active-tab text-white'
                              : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {activeHome.code} Starting XI
                        </button>
                        <button
                          type="button"
                          onClick={() => setXiFocusSide('away')}
                          className={`px-3 py-1 rounded-md font-semibold cursor-pointer ${
                            xiFocusSide === 'away'
                              ? 'unl-active-tab text-white'
                              : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {activeAway.code} Starting XI
                        </button>
                      </div>
                    </div>
                    <UefaStartingXiBroadcast
                      team={xiFocusSide === 'home' ? activeHome : activeAway}
                      onOpenFullscreen={() => setXiFullscreenOpen(true)}
                    />
                  </div>
                )}

                {matchCentreTab === 'officials' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      <UefaSubstitutionBar
                        team={activeHome}
                        minute="62'"
                        subIndex={subCycleIdx}
                        onSwapSub={() => setSubCycleIdx((i) => i + 1)}
                      />
                      <UefaSubstitutionBar
                        team={activeAway}
                        minute="74'"
                        subIndex={subCycleIdx}
                        onSwapSub={() => setSubCycleIdx((i) => i + 1)}
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="font-mono text-slate-500 dark:text-slate-400">
                        UEFA Official Broadcast Plate ({UEFA_REFEREE_ROSTER.length} Panel):
                      </span>
                      <select
                        value={refPreviewOverride}
                        onChange={(e) => setRefPreviewOverride(e.target.value)}
                        aria-label="Inspect UEFA Referee on Broadcast Plate"
                        className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/15 text-xs text-slate-900 dark:text-white max-w-[260px]"
                      >
                        <option value="">Match Official: {activeFixture.referee}</option>
                        {UEFA_REFEREE_ROSTER.map((r) => (
                          <option key={r.name} value={r.label}>
                            {r.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <UefaRefereeBroadcastPlate
                      refereeName={refPreviewOverride || activeFixture.referee}
                      fixture={activeFixture}
                      stadium={activeStadium}
                    />
                  </div>
                )}

                {matchCentreTab === 'shootout' && isActiveDraw && (
                  <PenaltyShootoutArena
                    homeTeam={activeHome}
                    awayTeam={activeAway}
                    players={INTERNATIONAL_PLAYERS}
                    fixtureId={activeFixture.id}
                    initialPreloadedDraw
                    compact
                    title={`DRAWN MATCH TIE-BREAKER · ${activeHome.code} VS ${activeAway.code}`}
                  />
                )}

                {matchCentreTab === 'hub' && (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {timelineFullView && activeFixture.status === 'finished' && (
                      <div className="lg:col-span-12">
                        <MatchTimeline
                          events={activeGoalEvents}
                          homeTeam={activeHome}
                          awayTeam={activeAway}
                          homeScore={activeFixture.homeScore ?? 0}
                          awayScore={activeFixture.awayScore ?? 0}
                          dataOrigin={activeFixture.dataOrigin}
                          variant="detailed"
                          isExpanded
                          onToggleExpand={() => setTimelineFullView(false)}
                        />
                      </div>
                    )}

                    {/* Left Horizontal Broadcast Stage */}
                    <div className="lg:col-span-7 space-y-4">
                      {/* UEFA Matchday Checkerboard Goal Banner */}
                      <UefaMatchdayScoreBanner
                        fixture={activeFixture}
                        homeTeam={activeHome}
                        awayTeam={activeAway}
                        stadium={activeStadium}
                        goalEvents={activeGoalEvents}
                      />

                      {/* Horizontal Head-to-Head Scoreboard */}
                      <div className="grid grid-cols-11 items-center text-center py-4 px-3 rounded-xl bg-slate-50/90 dark:bg-[#0b132b]/70 border border-slate-200/80 dark:border-white/10">
                        <div className="col-span-4 flex flex-col items-center gap-2">
                          {showLogos && (
                            <NationalFlag
                              code={activeHome.code}
                              shape="diamond"
                              size="xl"
                              neonColor={homeColors?.accent}
                            />
                          )}
                          <span className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-tight">
                            {activeHome.name}
                          </span>
                          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                            {activeHome.formation}
                          </span>
                        </div>

                        <div className="col-span-3">
                          <div className="font-mono tabular-nums text-3xl sm:text-5xl font-bold text-slate-900 dark:text-white">
                            {activeFixture.status === 'finished'
                              ? `${activeFixture.homeScore} – ${activeFixture.awayScore}`
                              : activeFixture.kickoffUtc}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                            {activeFixture.status === 'finished'
                              ? activeFixture.dataOrigin === 'official'
                                ? 'Full-time · Official'
                                : activeFixture.dataOrigin === 'user_prediction'
                                ? 'Full-time · Prediction'
                                : 'Full-time (Sim)'
                              : 'Scheduled Kick-off'}
                          </div>
                        </div>

                        <div className="col-span-4 flex flex-col items-center gap-2">
                          {showLogos && (
                            <NationalFlag
                              code={activeAway.code}
                              shape="diamond"
                              size="xl"
                              neonColor={awayColors?.accent}
                            />
                          )}
                          <span className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-tight">
                            {activeAway.name}
                          </span>
                          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                            {activeAway.formation}
                          </span>
                        </div>
                      </div>

                      {/* Broadcast Live Clock & Timeline Launcher */}
                      <div className="rounded-xl bg-[#0b132b] border border-slate-700/60 dark:border-white/10 p-3.5 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <BroadcastLiveClockBar
                            clockText={activeFixture.status === 'finished' ? '90:00' : '6:25'}
                            homeCode={activeHome.code}
                            awayCode={activeAway.code}
                            homeScore={activeFixture.homeScore ?? 0}
                            awayScore={activeFixture.awayScore ?? 0}
                            label="BROADCAST GRAPHIC"
                          />
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              data-testid="open-pitch-heatmap-btn"
                              onClick={() => setHeatmapOverlayOpen(true)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2B8CE5] hover:bg-sky-500 text-white font-bold text-xs cursor-pointer shadow-sm"
                            >
                              <Target className="w-3.5 h-3.5" />
                              <span>Heatmaps &amp; Pitch Zones</span>
                            </button>
                            <button
                              type="button"
                              data-testid="open-live-modal-btn"
                              onClick={() => setLiveModalOpen(true)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs cursor-pointer shadow-sm"
                            >
                              <Tv className="w-3.5 h-3.5" />
                              <span>Live Timeline &amp; VAR</span>
                            </button>
                          </div>
                        </div>
                        <BroadcastMatchdayRibbon
                          homeTeam={activeHome}
                          awayTeam={activeAway}
                          homeScore={activeFixture.homeScore}
                          awayScore={activeFixture.awayScore}
                          statusText={
                            activeFixture.status === 'finished'
                              ? activeFixture.dataOrigin === 'official'
                                ? 'FULL TIME'
                                : 'SIMULATED FT'
                              : 'SCHEDULED'
                          }
                          goalEvents={activeGoalEvents}
                          compact
                        />
                      </div>

                      {/* UEFA Finished Match Summary Strip in Match Hub */}
                      {activeFixture.status === 'finished' && (() => {
                        const hubStats = getResolvedFixtureStats(
                          activeFixture,
                          activeHome,
                          activeAway
                        );
                        const hubPotm = computeFixturePotm(
                          activeFixture,
                          INTERNATIONAL_PLAYERS,
                          activeGoalEvents
                        );
                        const homeScorerLine = formatSideGoalscorers(activeGoalEvents, 'home');
                        const awayScorerLine = formatSideGoalscorers(activeGoalEvents, 'away');
                        const isScoreless =
                          (activeFixture.homeScore ?? 0) === 0 &&
                          (activeFixture.awayScore ?? 0) === 0;

                        return (
                          <div
                            data-testid="hub-finished-summary"
                            className="rounded-xl bg-gradient-to-br from-[#0b1642] via-[#101e56] to-[#081031] border border-sky-400/35 p-4 text-white space-y-3 shadow-lg"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/15">
                              <div className="flex items-center gap-2 text-[11px] font-display font-bold tracking-wider uppercase text-sky-300">
                                <Activity className="w-3.5 h-3.5" />
                                <span>
                                  UEFA Full-Time Summary ·{' '}
                                  {activeFixture.dataOrigin === 'official'
                                    ? 'Official Result'
                                    : activeFixture.dataOrigin === 'user_prediction'
                                    ? 'User Prediction'
                                    : 'Simulated'}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => setMatchCentreTab('stats')}
                                className="text-[11px] font-mono text-sky-300 hover:text-white underline cursor-pointer"
                              >
                                Full Match Insights →
                              </button>
                            </div>

                            {/* Goalscorers */}
                            <div className="text-xs">
                              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-300 mb-1">
                                Goalscorers
                              </div>
                              {isScoreless ? (
                                <div className="font-mono text-slate-300">
                                  0–0 · Clean Sheets ({activeHome.code} &amp; {activeAway.code})
                                </div>
                              ) : (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  <div className="flex items-baseline gap-1.5 min-w-0">
                                    <span className="font-mono font-bold text-sky-300 shrink-0">
                                      {activeHome.code}:
                                    </span>
                                    <span className="text-slate-100 truncate">{homeScorerLine}</span>
                                  </div>
                                  <div className="flex items-baseline gap-1.5 min-w-0 sm:justify-end">
                                    <span className="font-mono font-bold text-amber-300 shrink-0">
                                      {activeAway.code}:
                                    </span>
                                    <span className="text-slate-100 truncate">{awayScorerLine}</span>
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* Possession + Shots on Target + POTM */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-white/15 items-center">
                              <div className="space-y-1">
                                <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                                  <span className="text-sky-300 font-bold">
                                    {hubStats.homePossession}%
                                  </span>
                                  <span className="text-[10px] text-slate-300 font-sans uppercase">
                                    Possession
                                  </span>
                                  <span className="text-amber-300 font-bold">
                                    {hubStats.awayPossession}%
                                  </span>
                                </div>
                                <div className="h-1.5 rounded-full bg-white/10 overflow-hidden flex">
                                  <div
                                    style={{
                                      width: `${hubStats.homePossession}%`,
                                      backgroundColor: homeColors?.accent ?? '#2B8CE5',
                                    }}
                                  />
                                  <div
                                    style={{
                                      width: `${hubStats.awayPossession}%`,
                                      backgroundColor: awayColors?.accent ?? '#F5B800',
                                    }}
                                  />
                                </div>
                              </div>

                              <div className="sm:text-center">
                                <div className="text-[10px] font-mono uppercase tracking-wider text-slate-300">
                                  Shots on Target
                                </div>
                                <div className="font-mono text-sm font-extrabold text-white tabular-nums mt-0.5">
                                  {activeHome.code} {hubStats.homeShotsOnTarget} –{' '}
                                  {hubStats.awayShotsOnTarget} {activeAway.code}
                                </div>
                              </div>

                              {hubPotm && (
                                <div className="flex items-center gap-2 sm:justify-end min-w-0">
                                  <UefaPotmTrophyIcon sizeClass="w-7 h-7" />
                                  <div className="min-w-0">
                                    <div className="text-[9px] font-mono uppercase tracking-wider text-amber-300">
                                      Player of the Match
                                    </div>
                                    <div className="flex items-center gap-1.5 text-xs font-semibold text-white truncate">
                                      <NationCrest
                                        code={hubPotm.winnerTeamCode}
                                        name={hubPotm.winnerTeamName}
                                        size="xs"
                                      />
                                      <span className="truncate">{hubPotm.playerName}</span>
                                      <span className="font-mono text-[10px] text-sky-300 shrink-0 tabular-nums">
                                        {hubPotm.rating}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })()}

                      {/* Integrated Penalty Shootout Arena automatically surfaced for drawn finished matches */}
                      {isActiveDraw && (
                        <PenaltyShootoutArena
                          homeTeam={activeHome}
                          awayTeam={activeAway}
                          players={INTERNATIONAL_PLAYERS}
                          fixtureId={activeFixture.id}
                          initialPreloadedDraw
                          compact
                          title={`DRAWN MATCH · SIMULATED SHOOTOUT ARENA (${activeHome.code} ${activeFixture.homeScore}–${activeFixture.awayScore} ${activeAway.code})`}
                        />
                      )}
                    </div>

                    {/* Right Horizontal Telemetry, Timeline & Venue Column */}
                    <div className="lg:col-span-5 space-y-4">
                      {!timelineFullView && activeFixture.status === 'finished' && (
                        <MatchTimeline
                          events={activeGoalEvents}
                          homeTeam={activeHome}
                          awayTeam={activeAway}
                          homeScore={activeFixture.homeScore ?? 0}
                          awayScore={activeFixture.awayScore ?? 0}
                          dataOrigin={activeFixture.dataOrigin}
                          variant="detailed"
                          onToggleExpand={() => setTimelineFullView(true)}
                        />
                      )}

                      <div className="rounded-xl bg-slate-50 dark:bg-[#0b132b]/80 border border-slate-200 dark:border-white/10 p-4 text-xs text-slate-600 dark:text-slate-400 space-y-2">
                        <div className="flex justify-between gap-2">
                          <span>Venue</span>
                          <span className="text-slate-900 dark:text-slate-200 font-medium text-right">
                            {activeVenueInfo ? activeVenueInfo.label : 'National Venue'}
                          </span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span>Referee</span>
                          <span className="text-slate-900 dark:text-slate-200 text-right">{activeFixture.referee}</span>
                        </div>
                        {activeFixture.attendance !== undefined && (
                          <div className="flex justify-between gap-2">
                            <span>Attendance</span>
                            <span className="text-slate-900 dark:text-slate-200 font-mono tabular-nums">
                              {activeFixture.attendance.toLocaleString()}
                            </span>
                          </div>
                        )}
                        {activeStadium && (
                          <div className="flex justify-between items-center gap-2">
                            <span className="inline-flex items-center gap-1.5">
                              <Cloud className="w-3.5 h-3.5 text-[#3B9DF5]" />
                              <span>Matchday Weather (Sim)</span>
                            </span>
                            <span className="text-slate-900 dark:text-slate-200 font-mono tabular-nums text-right">
                              {activeStadium.weatherSim.condition} · {activeStadium.weatherSim.temperatureC}°C ·{' '}
                              {activeStadium.weatherSim.pitchCondition}
                            </span>
                          </div>
                        )}
                      </div>

                      <MatchdayConditionsWidget
                        stadium={activeStadium}
                        homeTeam={activeHome}
                        awayTeam={activeAway}
                        matchDate={activeFixture.date}
                        kickoffUtc={activeFixture.kickoffUtc}
                        preset={weatherPreset}
                        onChangePreset={setWeatherPreset}
                      />

                      {activeFixture.stats ? (
                        <div className="rounded-xl bg-slate-50 dark:bg-[#0b132b]/80 border border-slate-200 dark:border-white/10 p-4 space-y-3 text-xs">
                          <div className="flex items-center gap-2 text-slate-900 dark:text-slate-200 font-semibold">
                            <Activity className="w-3.5 h-3.5 text-[#2B8CE5]" />
                            <span>
                              {activeFixture.dataOrigin === 'official'
                                ? 'Match Telemetry (Model Est.)'
                                : 'Simulated Match Telemetry'}
                            </span>
                          </div>

                          {[
                            {
                              label: 'Possession %',
                              h: `${activeFixture.stats.homePossession}%`,
                              a: `${activeFixture.stats.awayPossession}%`,
                              pct: activeFixture.stats.homePossession,
                            },
                            {
                              label: 'Expected Goals (xG)',
                              h: activeFixture.stats.homeXg.toFixed(2),
                              a: activeFixture.stats.awayXg.toFixed(2),
                              pct:
                                (activeFixture.stats.homeXg /
                                  Math.max(0.1, activeFixture.stats.homeXg + activeFixture.stats.awayXg)) *
                                100,
                            },
                            {
                              label: 'Total Shots',
                              h: String(activeFixture.stats.homeShots),
                              a: String(activeFixture.stats.awayShots),
                              pct:
                                (activeFixture.stats.homeShots /
                                  Math.max(1, activeFixture.stats.homeShots + activeFixture.stats.awayShots)) *
                                100,
                            },
                            {
                              label: 'Pass Accuracy %',
                              h: `${activeFixture.stats.homePassAcc}%`,
                              a: `${activeFixture.stats.awayPassAcc}%`,
                              pct:
                                (activeFixture.stats.homePassAcc /
                                  (activeFixture.stats.homePassAcc + activeFixture.stats.awayPassAcc)) *
                                100,
                            },
                          ].map((stat) => (
                            <div key={stat.label} className="space-y-1">
                              <div className="flex justify-between font-mono tabular-nums text-slate-800 dark:text-slate-300">
                                <span>{stat.h}</span>
                                <span className="text-slate-500 dark:text-slate-400 font-sans">{stat.label}</span>
                                <span>{stat.a}</span>
                              </div>
                              <div className="h-1.5 rounded-full bg-slate-200 dark:bg-[#0b132b] overflow-hidden flex">
                                <motion.div
                                  className="origin-left"
                                  initial={{ scaleX: 0 }}
                                  animate={{ scaleX: 1 }}
                                  transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                                  style={{
                                    width: `${stat.pct}%`,
                                    backgroundColor: homeColors?.accent ?? '#2B8CE5',
                                  }}
                                />
                                <motion.div
                                  className="origin-right"
                                  initial={{ scaleX: 0 }}
                                  animate={{ scaleX: 1 }}
                                  transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                                  style={{
                                    width: `${100 - stat.pct}%`,
                                    backgroundColor: awayColors?.accent ?? '#F5B800',
                                  }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="rounded-xl bg-slate-50 dark:bg-[#0b132b]/80 border border-slate-200 dark:border-white/10 p-4 space-y-3">
                          <div className="text-xs font-semibold text-slate-900 dark:text-slate-200">
                            Pre-Match Elo Win Probability
                          </div>
                          <div className="flex justify-between font-mono tabular-nums text-xs">
                            <span className="unl-team-accent font-semibold" style={getTeamAccentCssVars(activeHome.id) as React.CSSProperties}>
                              {activeHome.code} {activeProbs.homeWinPct}%
                            </span>
                            <span className="text-slate-500 dark:text-slate-400">Draw {activeProbs.drawPct}%</span>
                            <span className="unl-team-accent font-semibold" style={getTeamAccentCssVars(activeAway.id) as React.CSSProperties}>
                              {activeAway.code} {activeProbs.awayWinPct}%
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-slate-200 dark:bg-[#0b132b] overflow-hidden flex">
                            <div
                              style={{
                                width: `${activeProbs.homeWinPct}%`,
                                backgroundColor: homeColors?.accent ?? '#2B8CE5',
                              }}
                            />
                            <div style={{ width: `${activeProbs.drawPct}%` }} className="bg-slate-400 dark:bg-slate-500" />
                            <div
                              style={{
                                width: `${activeProbs.awayWinPct}%`,
                                backgroundColor: awayColors?.accent ?? '#F5B800',
                              }}
                            />
                          </div>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => onSimulateMatch(activeFixture.id, activeWeatherToggles)}
                        className="unl-active-tab w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-white text-xs font-medium transition-colors cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>
                          {activeFixture.status === 'finished'
                            ? 'Re-Simulate This Match'
                            : 'Simulate This Fixture'}
                        </span>
                      </button>
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </section>
        )}

        {/* Elite Matchday Forecast (54-Nation Historical & Form Model) */}
        <EliteMatchdayForecast
          fixtures={fixtures}
          onSelectFixture={(id) => {
            setSelectedFixtureId(id);
            matchCentreRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }}
          onSelectNation={onSelectNation}
        />

        {/* Full-Width Grouped Matchday Cards Grid */}
        <div className="space-y-6">
          {groupedByDate.length === 0 ? (
            <div className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-10 text-center text-sm text-slate-600 dark:text-slate-400">
              No fixtures match your filter criteria.
            </div>
          ) : (
            groupedByDate.map((grp) => (
              <div key={`${grp.date}-${grp.matchday}`} className="space-y-3">
                <div className="px-1 flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">{grp.date}</h2>
                    <div className="text-xs text-slate-600 dark:text-slate-400">
                      League phase · Matchday {grp.matchday}
                    </div>
                  </div>
                  <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    {grp.items.length} {grp.items.length === 1 ? 'fixture' : 'fixtures'} · Click any card to load in horizontal Match Centre
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
                  {grp.items.map((fx) => {
                    const home = TEAM_BY_ID.get(fx.homeTeamId);
                    const away = TEAM_BY_ID.get(fx.awayTeamId);
                    const stadium = STADIUM_BY_ID.get(fx.stadiumId);
                    if (!home || !away) return null;
                    const isSelected = activeFixture?.id === fx.id;
                    const cardEvents =
                      fx.status === 'finished'
                        ? fx.goalEvents ??
                          generateMatchGoalEvents(
                            fx.id,
                            fx.homeTeamId,
                            fx.awayTeamId,
                            fx.homeScore,
                            fx.awayScore
                          )
                        : [];
                    const cardPotm =
                      fx.status === 'finished'
                        ? computeFixturePotm(fx, INTERNATIONAL_PLAYERS, cardEvents)
                        : null;
                    const cardForecast = computeEliteForecastProbabilities(home, away, fixtures);
                    const fxHomeColors = getNationalTeamColors(home.id);
                    const fxAwayColors = getNationalTeamColors(away.id);
                    const cardStats =
                      fx.status === 'finished'
                        ? getResolvedFixtureStats(fx, home, away)
                        : null;
                    const homeScorersSummary =
                      fx.status === 'finished'
                        ? formatSideGoalscorers(cardEvents, 'home')
                        : '';
                    const awayScorersSummary =
                      fx.status === 'finished'
                        ? formatSideGoalscorers(cardEvents, 'away')
                        : '';
                    const isCardScoreless =
                      fx.status === 'finished' &&
                      (fx.homeScore ?? 0) === 0 &&
                      (fx.awayScore ?? 0) === 0;
                    const isFinished = fx.status === 'finished';

                    return (
                      <motion.div
                        key={fx.id}
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.99 }}
                        transition={{ duration: 0.14 }}
                        onClick={() => {
                          setSelectedFixtureId(fx.id);
                          matchCentreRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                        }}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedFixtureId(fx.id);
                            matchCentreRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                          }
                        }}
                        className={`rounded-2xl border overflow-hidden transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-sky-50 dark:bg-[#17254d] border-blue-500 dark:border-sky-400 shadow-[0_0_20px_rgba(37,99,235,0.16)] dark:shadow-[0_0_20px_rgba(56,189,248,0.22)]'
                            : isFinished
                            ? 'bg-white dark:bg-[#111938] border-[#1c3276]/50 dark:border-sky-400/35 hover:border-blue-500 dark:hover:border-sky-300 shadow-sm'
                            : 'bg-white dark:bg-[#121a36] border-slate-200 dark:border-white/10 hover:border-blue-400 dark:hover:border-sky-400/40'
                        }`}
                      >
                        {isFinished ? (
                          <div className="bg-gradient-to-r from-[#09133a] via-[#132463] to-[#09133a] px-4 py-2 text-white border-b border-sky-400/25 flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-display font-bold tracking-wide uppercase text-slate-100 truncate">
                              League {fx.league} · Group {fx.group}
                            </span>
                            <div className="flex items-center gap-2 shrink-0">
                              <DerbyHistoryTag
                                homeTeam={home}
                                awayTeam={away}
                                fixtures={fixtures}
                                align="right"
                              />
                              <span
                                data-testid={`fixture-status-badge-${fx.id}`}
                                className={`font-mono text-[10px] font-bold tracking-wider uppercase ${
                                  fx.dataOrigin === 'user_prediction'
                                    ? 'text-[#F7C72C]'
                                    : fx.dataOrigin === 'official'
                                    ? 'text-emerald-300'
                                    : 'text-sky-300'
                                }`}
                              >
                                {fx.dataOrigin === 'user_prediction'
                                  ? 'FULL TIME · PREDICTION'
                                  : fx.dataOrigin === 'official'
                                  ? 'FULL TIME · OFFICIAL'
                                  : 'FULL TIME · SIMULATED'}
                              </span>
                            </div>
                          </div>
                        ) : (
                          <div className="px-4 pt-4 pb-1 flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                            <span className="font-medium text-slate-700 dark:text-slate-300 truncate">
                              League {fx.league} • Group {fx.group}
                            </span>
                            <div className="flex items-center gap-2 shrink-0">
                              <DerbyHistoryTag
                                homeTeam={home}
                                awayTeam={away}
                                fixtures={fixtures}
                                align="right"
                              />
                              <span className="font-mono text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                                {fx.kickoffUtc}
                              </span>
                            </div>
                          </div>
                        )}

                        <div className={`p-4 ${isFinished ? 'pt-3.5' : 'pt-2.5'}`}>
                        <div className="flex items-center justify-between gap-3">
                          {/* Stacked Teams & Inline Editable Scores */}
                          <div className="flex-1 min-w-0 space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5 min-w-0">
                                {showLogos ? (
                                  <NationalFlag code={home.code} shape="diamond" size="sm" />
                                ) : (
                                  <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 shrink-0">
                                    {home.code}
                                  </span>
                                )}
                                <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                                  {home.name}
                                </span>
                              </div>
                              <input
                                type="number"
                                min={0}
                                max={12}
                                aria-label={`${home.name} score`}
                                value={fx.homeScore ?? ''}
                                placeholder="–"
                                onClick={(e) => e.stopPropagation()}
                                onChange={(e) => {
                                  const val = Math.max(0, Math.min(12, Number(e.target.value || 0)));
                                  onUpdateScore(fx.id, val, fx.awayScore ?? 0);
                                }}
                                className="w-9 h-7 text-center rounded-md bg-slate-100 dark:bg-[#0a1024] border border-slate-300 dark:border-white/15 font-mono tabular-nums text-sm font-bold text-slate-900 dark:text-white focus:border-[#2B8CE5] focus:outline-none shrink-0"
                              />
                            </div>

                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5 min-w-0">
                                {showLogos ? (
                                  <NationalFlag code={away.code} shape="diamond" size="sm" />
                                ) : (
                                  <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 shrink-0">
                                    {away.code}
                                  </span>
                                )}
                                <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                                  {away.name}
                                </span>
                              </div>
                              <input
                                type="number"
                                min={0}
                                max={12}
                                aria-label={`${away.name} score`}
                                value={fx.awayScore ?? ''}
                                placeholder="–"
                                onClick={(e) => e.stopPropagation()}
                                onChange={(e) => {
                                  const val = Math.max(0, Math.min(12, Number(e.target.value || 0)));
                                  onUpdateScore(fx.id, fx.homeScore ?? 0, val);
                                }}
                                className="w-9 h-7 text-center rounded-md bg-slate-100 dark:bg-[#0a1024] border border-slate-300 dark:border-white/15 font-mono tabular-nums text-sm font-bold text-slate-900 dark:text-white focus:border-[#2B8CE5] focus:outline-none shrink-0"
                              />
                            </div>
                          </div>

                          {/* Right Stadium Preview Thumbnail */}
                          <div className="relative w-24 h-16 rounded-xl overflow-hidden border border-slate-300 dark:border-white/15 bg-slate-900 shrink-0">
                            {stadium?.imageUrl ? (
                              <img
                                src={stadium.imageUrl}
                                alt={stadium.name}
                                referrerPolicy="no-referrer"
                                loading="lazy"
                                className="w-full h-full object-cover opacity-85"
                              />
                            ) : (
                              <div className="w-full h-full bg-gradient-to-br from-sky-900/50 to-slate-900" />
                            )}
                            <div className="absolute inset-0 bg-black/35" />
                            <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-black/75 text-[10px] font-mono text-white">
                              <Play className="w-2.5 h-2.5 fill-white" />
                              <span>
                                {fx.status === 'finished'
                                  ? fx.dataOrigin === 'official'
                                    ? 'FT'
                                    : 'SIM'
                                  : 'PRE'}
                              </span>
                            </span>
                          </div>
                        </div>

                        <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                          <span className="truncate">
                            {getFixtureVenueInfo(fx, stadium).label}
                          </span>
                          <span className="font-mono text-[10px] shrink-0 text-slate-400 dark:text-slate-500">
                            {fx.referee.split(' (')[0]}
                          </span>
                        </div>

                        {/* Pre-Match Win Probability Bar (Scheduled) */}
                        {!isFinished && (
                          <div
                            data-testid={`fixture-win-prob-${fx.id}`}
                            className="mt-2.5 pt-2 border-t border-slate-200/75 dark:border-white/8 space-y-1"
                          >
                            <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-slate-600 dark:text-slate-300">
                              <span>
                                {home.code} <strong className="text-slate-900 dark:text-white">{cardForecast.homeWinPct}%</strong>
                              </span>
                              <span className="text-slate-500 dark:text-slate-400">
                                Draw {cardForecast.drawPct}%
                              </span>
                              <span>
                                <strong className="text-slate-900 dark:text-white">{cardForecast.awayWinPct}%</strong> {away.code}
                              </span>
                            </div>
                            <div className="h-1.5 w-full rounded-full overflow-hidden flex bg-slate-200 dark:bg-white/10">
                              <div
                                className="h-full"
                                style={{
                                  width: `${cardForecast.homeWinPct}%`,
                                  backgroundColor: fxHomeColors.primary,
                                }}
                              />
                              <div
                                className="h-full bg-slate-400/70 dark:bg-slate-500/70"
                                style={{ width: `${cardForecast.drawPct}%` }}
                              />
                              <div
                                className="h-full"
                                style={{
                                  width: `${cardForecast.awayWinPct}%`,
                                  backgroundColor: fxAwayColors.accent,
                                }}
                              />
                            </div>
                          </div>
                        )}

                        {/* Official UEFA Finished Match Summary (Goalscorers, Possession, Shots on Target, POTM) */}
                        {isFinished && cardStats && (
                          <div
                            data-testid={`fixture-finished-summary-${fx.id}`}
                            className="mt-3 rounded-xl bg-gradient-to-br from-[#0a153f] via-[#101f57] to-[#070f2e] text-white border border-sky-400/30 p-3 space-y-2.5 shadow-inner"
                          >
                            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-white/12 text-[10px] font-mono uppercase tracking-wider">
                              <span className="font-display font-bold text-sky-300 tracking-wider">
                                UEFA Match Summary
                              </span>
                              <span className="text-slate-300 tabular-nums">
                                {fx.dataOrigin === 'official' && !cardStats.isDerived
                                  ? 'Model Est.'
                                  : fx.dataOrigin === 'user_prediction'
                                  ? 'User Prediction'
                                  : 'Simulated'}
                              </span>
                            </div>

                            {/* Goalscorers */}
                            <div className="text-[11px] space-y-1">
                              <div className="text-[9px] font-mono uppercase tracking-wider text-slate-300">
                                Goalscorers
                              </div>
                              {isCardScoreless ? (
                                <div className="font-mono text-[10px] text-slate-300">
                                  0–0 · Clean Sheets
                                </div>
                              ) : (
                                <div className="grid grid-cols-2 gap-2">
                                  <div className="min-w-0">
                                    <span className="font-mono text-[10px] font-bold text-sky-300 mr-1">
                                      {home.code}
                                    </span>
                                    <span className="text-slate-100 break-words">
                                      {homeScorersSummary}
                                    </span>
                                  </div>
                                  <div className="min-w-0 text-right">
                                    <span className="text-slate-100 break-words">
                                      {awayScorersSummary}
                                    </span>
                                    <span className="font-mono text-[10px] font-bold text-amber-300 ml-1">
                                      {away.code}
                                    </span>
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* Match-Defining Stats: Possession & Shots on Target */}
                            <div className="grid grid-cols-12 gap-2.5 pt-2 border-t border-white/12 items-center">
                              <div className="col-span-7 space-y-1">
                                <div className="flex items-center justify-between text-[10px] font-mono tabular-nums">
                                  <span className="text-sky-300 font-bold">
                                    {cardStats.homePossession}%
                                  </span>
                                  <span className="text-[9px] text-slate-300 font-sans uppercase tracking-wider">
                                    Possession
                                  </span>
                                  <span className="text-amber-300 font-bold">
                                    {cardStats.awayPossession}%
                                  </span>
                                </div>
                                <div className="h-1.5 rounded-full bg-white/10 overflow-hidden flex">
                                  <div
                                    className="h-full"
                                    style={{
                                      width: `${cardStats.homePossession}%`,
                                      backgroundColor: fxHomeColors.accent,
                                    }}
                                  />
                                  <div
                                    className="h-full"
                                    style={{
                                      width: `${cardStats.awayPossession}%`,
                                      backgroundColor: fxAwayColors.accent,
                                    }}
                                  />
                                </div>
                              </div>

                              <div className="col-span-5 text-right border-l border-white/12 pl-2">
                                <div className="inline-flex items-center justify-end gap-1 text-[9px] font-mono uppercase tracking-wider text-slate-300">
                                  <Target className="w-2.5 h-2.5 text-sky-300" />
                                  <span>On Target</span>
                                </div>
                                <div className="font-mono text-xs font-extrabold text-white tabular-nums mt-0.5">
                                  {cardStats.homeShotsOnTarget} – {cardStats.awayShotsOnTarget}
                                </div>
                              </div>
                            </div>

                            {/* Official Player of the Match with POTM Icon */}
                            {cardPotm && (
                              <div
                                data-testid={`fixture-potm-badge-${fx.id}`}
                                className="pt-2 border-t border-white/12 flex items-center justify-between gap-2 text-[11px]"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <UefaPotmTrophyIcon
                                    testId={`fixture-potm-icon-${fx.id}`}
                                    sizeClass="w-6 h-6"
                                  />
                                  <div className="min-w-0">
                                    <div className="font-mono text-[9px] font-bold uppercase tracking-wider text-amber-300 leading-none">
                                      Player of the Match
                                    </div>
                                    <div className="flex items-center gap-1.5 mt-0.5 min-w-0">
                                      <NationCrest
                                        code={cardPotm.winnerTeamCode}
                                        name={cardPotm.winnerTeamName}
                                        size="xs"
                                      />
                                      <span className="font-semibold text-white truncate">
                                        {cardPotm.playerName}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                                <span className="font-mono text-[10px] font-bold text-sky-300 tabular-nums shrink-0">
                                  {cardPotm.winnerTeamCode} · {cardPotm.rating}
                                </span>
                              </div>
                            )}
                          </div>
                        )}

                        {isFinished && (
                          <MatchTimeline
                            events={cardEvents}
                            homeTeam={home}
                            awayTeam={away}
                            homeScore={fx.homeScore ?? 0}
                            awayScore={fx.awayScore ?? 0}
                            dataOrigin={fx.dataOrigin}
                            variant="compact"
                          />
                        )}
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <LiveMatchModal
        isOpen={liveModalOpen}
        onClose={() => setLiveModalOpen(false)}
        fixture={activeFixture ?? null}
        homeTeam={activeHome}
        awayTeam={activeAway}
      />

      {activeHome && (
        <PitchHeatmapOverlay
          isOpen={heatmapOverlayOpen}
          onClose={() => setHeatmapOverlayOpen(false)}
          team={activeHome}
          opponentTeam={activeAway}
          fixture={activeFixture}
        />
      )}

      {(xiFocusSide === 'home' ? activeHome : activeAway) && (
        <EliteXiFullscreenModal
          isOpen={xiFullscreenOpen}
          onClose={() => setXiFullscreenOpen(false)}
          team={(xiFocusSide === 'home' ? activeHome : activeAway)!}
        />
      )}
    </div>
  );
};
