import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Award,
  BarChart3,
  Building2,
  Calendar,
  ChevronRight,
  Compass,
  Cpu,
  Crown,
  Dices,
  GitBranch,
  Globe,
  History as HistoryIcon,
  Layers,
  LayoutGrid,
  MapPin,
  Palette,
  Play,
  Radio,
  Shield,
  Sparkles,
  Swords,
  Table2,
  Target,
  TrendingUp,
  Trophy,
  UserCheck,
  Users,
  Zap,
} from 'lucide-react';
import { FootballMicroIcon, PitchMicroIcon } from '../shared/SectionIconSystem';
import {
  FixtureMatch,
  GroupId,
  GroupStandingRow,
  KnockoutTie,
  LeagueId,
  NationalTeam,
  PlayoffTie,
  SimulationProbability,
} from '../../types/competition';
import { TEAM_BY_ID } from '../../data/nationalTeams';
import { INTERNATIONAL_STADIUMS, STADIUM_BY_ID } from '../../data/stadiums';
import { getNationalCaptain } from '../../data/nationalCaptains';
import { getNationalTeamColors } from '../../data/nationalTeamColors';
import { getCoachNationality } from '../../data/coachNationalities';
import { computeMatchProbabilities } from '../../engine/simulationEngine';
import { NationalFlag } from '../shared/NationalFlag';
import { NationalHeaderBanner } from '../shared/NationalHeaderBanner';
import { OFFICIAL_TROPHY_IMAGE } from '../../data/teamPhotos';
import heroNationsStadiumImg from '../../assets/images/hero_nations_stadium_1794926691324.jpg';
import {
  LEAGUE_BRAND_META,
  LeagueDiamondBadge,
  MosaicRibbonBar,
} from '../shared/NationsBrand';
import { WorldCupWinnerBadge } from '../shared/WorldCupWinnerBadge';
import { useDisplayPreferences } from '../../context/DisplayPreferencesContext';
import { MatchdayCalendar } from '../overview/MatchdayCalendar';
import { FanArcadeSection } from '../overview/FanArcadeSection';
import { SimulationActionButton } from '../shared/SimulationProgressBanner';

export type AppSection =
  | 'overview'
  | 'badges'
  | 'colors'
  | 'map'
  | 'tables'
  | 'transition'
  | 'fixtures'
  | 'nations'
  | 'players'
  | 'knockouts'
  | 'quarterfinals'
  | 'relegation'
  | 'stats'
  | 'referees'
  | 'drawlab'
  | 'stadiums'
  | 'history'
  | 'atlas'
  | 'champions'
  | 'modules';

import { getTeamNeonColor } from './TeamBadgesView';

interface OverviewViewProps {
  teams: NationalTeam[];
  fixtures: FixtureMatch[];
  standings: Record<GroupId, GroupStandingRow[]>;
  titleOdds: SimulationProbability[];
  quarterFinals?: KnockoutTie[];
  playoffs?: PlayoffTie[];
  semiFinals?: KnockoutTie[];
  finalTie?: KnockoutTie | null;
  onNavigate: (section: AppSection) => void;
  onSelectNation: (teamId: string) => void;
  onSimulateNextMatchday: () => void;
  isSimulatingGroupStage?: boolean;
  simulationProgress?: number;
}

const MATRIX_LEAGUES: Array<{ league: LeagueId; groups: GroupId[] }> = [
  { league: 'A', groups: ['A1', 'A2', 'A3', 'A4'] },
  { league: 'B', groups: ['B1', 'B2', 'B3', 'B4'] },
  { league: 'C', groups: ['C1', 'C2', 'C3', 'C4'] },
  { league: 'D', groups: ['D1', 'D2'] },
];

const FEATURED_NATION_IDS = ['esp', 'fra', 'por', 'ger', 'eng', 'ita'];

export const OverviewView: React.FC<OverviewViewProps> = ({
  teams,
  fixtures,
  standings,
  titleOdds,
  quarterFinals = [],
  playoffs = [],
  semiFinals = [],
  finalTie = null,
  onNavigate,
  onSelectNation,
  onSimulateNextMatchday,
  isSimulatingGroupStage = false,
  simulationProgress = 0,
}) => {
  const { showLogos } = useDisplayPreferences();
  const showcaseStadiums = useMemo(
    () =>
      INTERNATIONAL_STADIUMS.filter((s) =>
        ['wembley', 'munich-arena', 'san-siro', 'stade-de-france'].includes(s.id)
      ),
    []
  );
  const [previewStadiumIdx, setPreviewStadiumIdx] = useState(0);
  const [spotlightNationId, setSpotlightNationId] = useState('esp');
  const [activeStrip, setActiveStrip] = useState<'stadiums' | 'badges' | 'nations' | 'stats' | 'history'>('stadiums');
  const [touchedBadgeId, setTouchedBadgeId] = useState<string | null>(null);

  const activeShowcaseStadium = showcaseStadiums[previewStadiumIdx] ?? INTERNATIONAL_STADIUMS[0];
  const spotlightNation = TEAM_BY_ID.get(spotlightNationId) ?? teams[0];
  const spotlightStadium = STADIUM_BY_ID.get(spotlightNation.homeStadiumId);

  const finishedFixtures = fixtures.filter((f) => f.status === 'finished');
  const scheduledCount = fixtures.length - finishedFixtures.length;
  const latestResult =
    finishedFixtures.filter((f) => f.league === 'A').slice(-1)[0] ?? finishedFixtures.slice(-1)[0];
  const nextFixture =
    fixtures.find((f) => f.league === 'A' && f.status === 'scheduled') ??
    fixtures.find((f) => f.status === 'scheduled') ??
    fixtures[fixtures.length - 1];

  const latestHome = latestResult ? TEAM_BY_ID.get(latestResult.homeTeamId) : undefined;
  const latestAway = latestResult ? TEAM_BY_ID.get(latestResult.awayTeamId) : undefined;
  const nextHome = nextFixture ? TEAM_BY_ID.get(nextFixture.homeTeamId) : undefined;
  const nextAway = nextFixture ? TEAM_BY_ID.get(nextFixture.awayTeamId) : undefined;

  const leagueALeaders: GroupStandingRow[] = (['A1', 'A2', 'A3', 'A4'] as GroupId[])
    .map((gid) => standings[gid][0])
    .filter(Boolean);

  return (
    <div className="space-y-5">
      {/* Row 1: Monumental Broadcast Hero + Floating Tournament Overview Panel */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        <div className="xl:col-span-9 relative rounded-2xl overflow-hidden border border-sky-400/25 bg-[#0e1736] min-h-[340px] flex flex-col justify-between shadow-[0_24px_60px_-20px_rgba(37,99,235,0.45)]">
          <img
            src={heroNationsStadiumImg}
            alt="Floodlit European international stadium hosting UEFA Nations League"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#09112b] via-[#0c1842]/80 to-[#0e1f54]/35" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_72%_46%,rgba(59,130,246,0.36),transparent_48%)]" />

          <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-4 items-center p-6 sm:p-8 flex-1">
            <div className="md:col-span-8 space-y-3.5">
              <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.26em] text-sky-300">
                <Sparkles className="w-3.5 h-3.5 text-[#F5B800]" />
                <span>5TH EDITION · 2026–27 INTERNATIONAL CYCLE</span>
              </div>
              <h1 className="font-display text-4xl sm:text-6xl font-bold tracking-tight text-white leading-[0.95] drop-shadow-[0_4px_20px_rgba(0,0,0,0.65)]">
                UEFA
                <br />
                NATIONS LEAGUE
              </h1>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm font-medium tracking-[0.22em] text-slate-200 uppercase">
                <span className="inline-flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-sky-300" />
                  <span>54 NATIONS</span>
                </span>
                <span className="text-sky-400/60">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-emerald-300" />
                  <span>4 LEAGUES</span>
                </span>
                <span className="text-sky-400/60">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5 text-[#F5B800]" />
                  <span>1 SPIRAL TROPHY</span>
                </span>
              </div>
              <p className="text-sm sm:text-base italic text-slate-300 max-w-lg">
                The summit of European international football — from League A Finals to the 2028–29 18-team transition
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('tables')}
                  className="unl-active-tab inline-flex items-center gap-2.5 px-5 py-2.5 rounded-xl text-white text-sm font-semibold transition-transform hover:scale-[1.02] cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-white" />
                  <span>Explore the Nations League</span>
                </button>
                {scheduledCount > 0 && (
                  <SimulationActionButton
                    testId="simulate-remaining-group-stage-btn"
                    onClick={onSimulateNextMatchday}
                    isRunning={isSimulatingGroupStage}
                    progress={simulationProgress}
                    idleLabel="Simulate Remaining Group Stage"
                    runningLabel="Simulating Group Stage"
                    icon={<Sparkles className="w-4 h-4 text-[#F5B800]" />}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/18 border border-white/20 text-white text-sm font-medium transition-colors"
                  />
                )}
              </div>
            </div>

            {/* Sterling-Silver Spiral Trophy Showcase */}
            <div className="md:col-span-4 flex justify-center md:justify-end">
              <motion.div
                animate={{ y: [0, -5, 0] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
                whileHover={{ scale: 1.03 }}
                className="relative w-44 sm:w-52 h-56 sm:h-64 rounded-2xl overflow-hidden border border-sky-300/35 shadow-[0_0_40px_rgba(43,140,229,0.4)] bg-[#0b132b]"
              >
                <img
                  src={OFFICIAL_TROPHY_IMAGE}
                  alt="Official sterling-silver spiral-ribbon UEFA Nations League trophy"
                  className="w-full h-full object-cover object-center"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#091026] via-[#091026]/70 to-transparent px-3 py-2 flex items-center justify-center gap-1.5">
                  <Trophy className="w-3 h-3 text-[#F5B800]" />
                  <span className="text-[10px] font-mono uppercase tracking-wider text-sky-300">
                    Spiral Ribbon Trophy
                  </span>
                </div>
              </motion.div>
            </div>
          </div>

          <MosaicRibbonBar heightClass="h-1.5" className="relative z-10" />
        </div>

        {/* Right Floating Tournament Overview Panel */}
        <aside className="xl:col-span-3 unl-glass rounded-2xl border border-slate-200 dark:border-sky-400/25 p-5 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-wide pb-3 border-b border-slate-200 dark:border-white/12 flex items-center gap-2.5">
              <FootballMicroIcon className="w-5 h-5 text-blue-600 dark:text-sky-300 shrink-0" />
              <span>Tournament Overview</span>
            </h2>

            <div className="mt-4 space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-amber-500/12 dark:bg-amber-500/15 border border-amber-500/25 dark:border-amber-400/30 flex items-center justify-center shrink-0">
                  <Trophy className="w-4 h-4 text-amber-600 dark:text-amber-300" />
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Founded</div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">2018 (5th Edition)</div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-sky-500/12 dark:bg-sky-500/15 border border-sky-500/25 dark:border-sky-400/30 flex items-center justify-center shrink-0">
                  <Globe className="w-4 h-4 text-blue-600 dark:text-sky-300" />
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Current Nations</div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">54 Associations · 4 Leagues</div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-emerald-500/12 dark:bg-emerald-500/15 border border-emerald-500/25 dark:border-emerald-400/30 flex items-center justify-center shrink-0">
                  <NationalFlag code="POR" shape="diamond" size="sm" />
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <Crown className="w-3 h-3 text-amber-500" />
                    <span>Defending Champions</span>
                  </div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">Portugal (2024–25)</div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-violet-500/12 dark:bg-violet-500/15 border border-violet-500/25 dark:border-violet-400/30 flex items-center justify-center shrink-0">
                  <Target className="w-4 h-4 text-violet-600 dark:text-violet-300" />
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Model Title Favorite</div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">
                    {titleOdds[0]?.team.name ?? 'Spain'} ({titleOdds[0]?.titlePct ?? 0}%)
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5 pt-3 border-t border-slate-200 dark:border-white/12 flex items-center justify-between text-xs">
            <span className="italic text-slate-600 dark:text-slate-300 inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-sky-500" />
              <span>Road to June 2027 Finals</span>
            </span>
            <button
              type="button"
              onClick={() => onNavigate('knockouts')}
              className="text-blue-700 dark:text-sky-300 hover:text-blue-900 dark:hover:text-white font-semibold cursor-pointer inline-flex items-center gap-1"
            >
              <GitBranch className="w-3.5 h-3.5" />
              <span>Bracket</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </aside>
      </section>

      {/* Row 2: Horizontal Glowing Action Strip */}
      <nav
        aria-label="Quick hub switcher"
        className="unl-glass rounded-xl border border-slate-200 dark:border-sky-400/20 p-1.5 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-1.5"
      >
        {[
          { id: 'atlas' as const, label: 'Fixture Atlas (54)', icon: Compass, color: 'text-sky-500 dark:text-sky-300', target: 'atlas' as AppSection },
          { id: 'champions' as const, label: 'Hall of Champions', icon: Crown, color: 'text-amber-500 dark:text-[#F5B800]', target: 'champions' as AppSection },
          { id: 'stadiums' as const, label: `Stadiums (${INTERNATIONAL_STADIUMS.length})`, icon: Building2, color: 'text-teal-500 dark:text-teal-300', target: 'stadiums' as AppSection },
          { id: 'map' as const, label: 'Europe Map (54)', icon: Globe, color: 'text-cyan-500 dark:text-cyan-300', target: 'map' as AppSection },
          { id: 'badges' as const, label: 'Nation Logos (54)', icon: Award, color: 'text-yellow-500 dark:text-yellow-300', target: 'badges' as AppSection },
          { id: 'modules' as const, label: '20 UNL Modules', icon: LayoutGrid, color: 'text-indigo-500 dark:text-indigo-300', target: 'modules' as AppSection },
          { id: 'stats' as const, label: 'Stats & Weather Lab', icon: BarChart3, color: 'text-violet-500 dark:text-violet-300', target: 'stats' as AppSection },
          { id: 'history' as const, label: 'History & Trophy', icon: HistoryIcon, color: 'text-orange-500 dark:text-orange-300', target: 'history' as AppSection },
        ].map((item) => {
          const Icon = item.icon;
          const active = activeStrip === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (
                  item.id === 'stadiums' ||
                  item.id === 'badges' ||
                  item.id === 'stats' ||
                  item.id === 'history'
                ) {
                  setActiveStrip(item.id);
                }
                onNavigate(item.target);
              }}
              className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                active
                  ? 'unl-active-tab text-white'
                  : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-900/[0.05] dark:hover:bg-white/[0.06]'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : item.color}`} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Row 2b: Broadcast Matchday Calendar & Final Fixture Countdown */}
      <MatchdayCalendar
        teams={teams}
        fixtures={fixtures}
        quarterFinals={quarterFinals}
        playoffs={playoffs}
        semiFinals={semiFinals}
        finalTie={finalTie}
        onSelectNation={onSelectNation}
        onOpenFixtures={() => onNavigate('fixtures')}
        onOpenKnockouts={() => onNavigate('knockouts')}
      />

      {/* Row 2c: Interactive Matchday Fan Arcade (Spinner, Trivia Blitz, Fan Pulse & Crowd Roar) */}
      <FanArcadeSection
        teams={teams}
        fixtures={fixtures}
        onSelectNation={onSelectNation}
      />

      {/* Row 3: 3-Column Bento Showcase (Top Stadiums · Elite Nations · Key Features) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Card 1: Top Stadiums */}
        <div className="lg:col-span-4 unl-glass rounded-2xl border border-slate-200 dark:border-sky-400/20 p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <span className="w-7 h-7 rounded-lg bg-teal-500/15 border border-teal-400/30 flex items-center justify-center">
                <Building2 className="w-3.5 h-3.5 text-teal-600 dark:text-teal-300" />
              </span>
              <span>Top Stadiums</span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('stadiums')}
              className="text-xs font-medium text-blue-700 dark:text-sky-300 hover:text-blue-900 dark:hover:text-white inline-flex items-center gap-1 cursor-pointer"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="relative h-44 rounded-xl overflow-hidden border border-slate-300 dark:border-white/12 bg-[#091026]">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeShowcaseStadium.id}
                initial={{ opacity: 0, scale: 1.03 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.24 }}
                className="relative w-full h-full"
              >
                <img
                  src={
                    activeShowcaseStadium.imageUrl ??
                    heroNationsStadiumImg
                  }
                  alt={activeShowcaseStadium.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#080f24] via-[#080f24]/30 to-transparent" />
                <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-base font-bold text-white truncate">{activeShowcaseStadium.name}</div>
                    <div className="text-xs text-slate-300 flex items-center gap-1.5">
                      <NationalFlag code={activeShowcaseStadium.teamCode} size="sm" />
                      <MapPin className="w-3 h-3 text-teal-300 shrink-0" />
                      <span className="truncate">
                        {activeShowcaseStadium.city}, {activeShowcaseStadium.country}
                      </span>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 font-mono text-xs text-sky-200 bg-[#0b132b]/85 px-2 py-0.5 rounded border border-white/15 shrink-0">
                    <Users className="w-3 h-3 text-sky-300" />
                    <span>{activeShowcaseStadium.capacity.toLocaleString()}</span>
                  </span>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {showcaseStadiums.map((st, idx) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setPreviewStadiumIdx(idx)}
                title={`${st.name} (${st.city})`}
                className={`relative h-14 rounded-lg overflow-hidden border transition-all cursor-pointer ${
                  idx === previewStadiumIdx
                    ? 'border-blue-500 dark:border-sky-400 ring-2 ring-blue-500/40 dark:ring-sky-400/50'
                    : 'border-slate-300 dark:border-white/12 opacity-80 hover:opacity-100'
                }`}
              >
                <img
                  src={
                    st.imageUrl ??
                    heroNationsStadiumImg
                  }
                  alt={st.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <span className="absolute inset-x-0 bottom-0 bg-[#080f24]/85 text-[9px] font-mono text-white text-center py-0.5 truncate px-1">
                  {st.teamCode}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Card 2: Elite Nations */}
        <div className="lg:col-span-4 unl-glass rounded-2xl border border-slate-200 dark:border-sky-400/20 p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <span className="w-7 h-7 rounded-lg bg-indigo-500/15 border border-indigo-400/30 flex items-center justify-center">
                <Shield className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-300" />
              </span>
              <span>Elite Nations</span>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  const pool = teams.filter((t) => t.id !== spotlightNationId);
                  const next = pool[Math.floor(Math.random() * pool.length)];
                  if (next) setSpotlightNationId(next.id);
                }}
                title="Spotlight a random UEFA nation"
                className="text-xs font-medium text-amber-600 dark:text-[#F5B800] hover:opacity-80 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Dices className="w-3.5 h-3.5" />
                <span>Surprise</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('nations')}
                className="text-xs font-medium text-blue-700 dark:text-sky-300 hover:text-blue-900 dark:hover:text-white inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>View All 54</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={spotlightNation.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="relative rounded-xl overflow-hidden border bg-slate-50 dark:bg-[#091026] flex flex-col justify-between"
              style={{ borderColor: getNationalTeamColors(spotlightNation.id).border }}
            >
              <NationalHeaderBanner
                team={spotlightNation}
                compact
                subtitleExtra={`Grp ${spotlightNation.group} · FIFA #${spotlightNation.fifaRank}`}
              />

              <div className="grid grid-cols-2 gap-2 text-xs bg-white/95 dark:bg-[#081026]/90 p-3">
                <div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
                    <UserCheck className="w-3 h-3 text-sky-500" />
                    <span>Head Coach</span>
                  </div>
                  <div className="font-medium text-slate-900 dark:text-white flex items-center gap-1.5 min-w-0">
                    <NationalFlag
                      code={getCoachNationality(spotlightNation.id, spotlightNation.code, spotlightNation.name).code}
                      name={getCoachNationality(spotlightNation.id, spotlightNation.code, spotlightNation.name).country}
                      shape="rect"
                      size="xs"
                    />
                    <span className="truncate">{spotlightNation.manager}</span>
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
                    <Crown className="w-3 h-3 text-amber-500" />
                    <span>Captain</span>
                  </div>
                  <div className="font-medium text-slate-900 dark:text-white truncate">
                    {getNationalCaptain(spotlightNation.id)?.captain ?? 'Pending confirmation'}
                  </div>
                </div>
                <div className="col-span-2 flex items-center justify-between pt-1.5 border-t border-slate-200 dark:border-white/8 text-[11px] text-slate-600 dark:text-slate-300">
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <Swords className="w-3 h-3 text-indigo-500 dark:text-indigo-300 shrink-0" />
                    <span className="truncate">{spotlightNation.formation} · {spotlightStadium?.city}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectNation(spotlightNation.id)}
                    className="text-blue-700 dark:text-sky-300 hover:text-blue-900 dark:hover:text-white font-semibold cursor-pointer inline-flex items-center gap-1 shrink-0"
                  >
                    <span>Open Dossier</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>

          <div className="grid grid-cols-6 gap-2">
            {FEATURED_NATION_IDS.map((id) => {
              const t = TEAM_BY_ID.get(id);
              if (!t) return null;
              const selected = id === spotlightNationId;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSpotlightNationId(id)}
                  title={t.name}
                  className={`h-16 rounded-lg border flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                    selected
                      ? 'bg-blue-50 dark:bg-sky-500/20 border-blue-500 dark:border-sky-400 ring-2 ring-blue-500/35 dark:ring-sky-400/40'
                      : 'bg-slate-50 dark:bg-[#0b132b]/80 border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/[0.06]'
                  }`}
                >
                  <NationalFlag code={t.code} shape="diamond" size="sm" />
                  <span className="text-[9px] font-mono text-slate-700 dark:text-slate-200">{t.code}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Card 3: Key Features (2x2 Grid) */}
        <div className="lg:col-span-4 unl-glass rounded-2xl border border-slate-200 dark:border-sky-400/20 p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <span className="w-7 h-7 rounded-lg bg-amber-500/15 border border-amber-400/30 flex items-center justify-center">
                <Sparkles className="w-3.5 h-3.5 text-amber-500 dark:text-[#F5B800]" />
              </span>
              <span>Key Features</span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('stats')}
              aria-label="Go to analytics"
              className="text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 flex-1">
            {[
              {
                title: 'Europe Map & 54 Coaches',
                sub: 'Interactive Markers + 3D Globe',
                icon: Globe,
                haloClass: 'bg-cyan-500/12 dark:bg-cyan-500/20 border-cyan-500/30 dark:border-cyan-400/35',
                iconClass: 'text-cyan-600 dark:text-cyan-300',
                target: 'map' as AppSection,
              },
              {
                title: '54 Identity Colour Gallery',
                sub: 'Palettes, Kits & Live Theme',
                icon: Palette,
                haloClass: 'bg-fuchsia-500/12 dark:bg-fuchsia-500/20 border-fuchsia-500/30 dark:border-fuchsia-400/35',
                iconClass: 'text-fuchsia-600 dark:text-fuchsia-300',
                target: 'colors' as AppSection,
              },
              {
                title: 'Captains & Coaches (54)',
                sub: 'Wiki Portraits & Roster',
                icon: Users,
                haloClass: 'bg-emerald-500/12 dark:bg-emerald-500/20 border-emerald-500/30 dark:border-emerald-400/35',
                iconClass: 'text-emerald-600 dark:text-emerald-300',
                target: 'players' as AppSection,
              },
              {
                title: '20 Advanced UNL Modules',
                sub: 'Draw, Shootout, Travel, xG & Form',
                icon: LayoutGrid,
                haloClass: 'bg-amber-500/12 dark:bg-amber-500/20 border-amber-500/30 dark:border-amber-400/35',
                iconClass: 'text-amber-600 dark:text-[#F5B800]',
                target: 'modules' as AppSection,
              },
            ].map((tile) => {
              const Icon = tile.icon;
              return (
                <motion.button
                  key={tile.title}
                  type="button"
                  whileHover={{ y: -3, scale: 1.015 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => onNavigate(tile.target)}
                  className="rounded-xl border border-slate-200 dark:border-sky-400/20 bg-gradient-to-b from-slate-50 to-slate-100/90 dark:from-[#16244f]/90 dark:to-[#0c1430]/95 hover:border-blue-400 dark:hover:border-sky-400/50 hover:from-blue-50/70 dark:hover:from-[#1d326b] p-3.5 flex flex-col items-center justify-center text-center gap-2 transition-colors cursor-pointer"
                >
                  <div className={`w-10 h-10 rounded-full border flex items-center justify-center ${tile.haloClass}`}>
                    <Icon className={`w-5 h-5 ${tile.iconClass}`} />
                  </div>
                  <div className="text-xs font-semibold text-slate-900 dark:text-white leading-snug">{tile.title}</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">{tile.sub}</div>
                </motion.button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Row 4: Broadcast Match Ticker Strip */}
      <section className="unl-glass rounded-xl border border-slate-200 dark:border-sky-400/20 px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
        {latestResult && latestHome && latestAway && (
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 font-semibold text-blue-700 dark:text-sky-300">
              <Radio className="w-3.5 h-3.5 text-emerald-500 animate-pulse" />
              <span>Latest Simulated Match</span>
            </span>
            <button
              type="button"
              onClick={() => onSelectNation(latestHome.id)}
              className="inline-flex items-center gap-2 text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-sky-300 cursor-pointer"
            >
              {showLogos && <NationalFlag code={latestHome.code} shape="diamond" size="sm" />}
              <span className="font-medium">{latestHome.name}</span>
            </button>
            <span className="font-mono tabular-nums font-bold px-2 py-0.5 rounded bg-slate-200 dark:bg-white/10 text-slate-900 dark:text-white">
              {latestResult.homeScore} – {latestResult.awayScore}
            </span>
            <button
              type="button"
              onClick={() => onSelectNation(latestAway.id)}
              className="inline-flex items-center gap-2 text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-sky-300 cursor-pointer"
            >
              {showLogos && <NationalFlag code={latestAway.code} shape="diamond" size="sm" />}
              <span className="font-medium">{latestAway.name}</span>
            </button>
          </div>
        )}

        {nextFixture && nextHome && nextAway && (
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 font-semibold text-amber-600 dark:text-[#F5B800]">
              <Zap className="w-3.5 h-3.5" />
              <span>Featured MD6 Tie</span>
            </span>
            <button
              type="button"
              onClick={() => onSelectNation(nextHome.id)}
              className="inline-flex items-center gap-2 text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-sky-300 cursor-pointer"
            >
              {showLogos && <NationalFlag code={nextHome.code} shape="diamond" size="sm" />}
              <span className="font-medium">{nextHome.name}</span>
            </button>
            <span className="text-slate-500 dark:text-slate-400 font-mono">vs</span>
            <button
              type="button"
              onClick={() => onSelectNation(nextAway.id)}
              className="inline-flex items-center gap-2 text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-sky-300 cursor-pointer"
            >
              {showLogos && <NationalFlag code={nextAway.code} shape="diamond" size="sm" />}
              <span className="font-medium">{nextAway.name}</span>
            </button>
            <span className="text-slate-500 dark:text-slate-400 font-mono hidden sm:inline-flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              <span>{nextFixture.date}</span>
            </span>
          </div>
        )}

        <button
          type="button"
          onClick={() => onNavigate('fixtures')}
          className="inline-flex items-center gap-1.5 text-blue-700 dark:text-sky-300 hover:text-blue-900 dark:hover:text-white font-semibold whitespace-nowrap cursor-pointer self-start lg:self-auto"
        >
          <Calendar className="w-3.5 h-3.5" />
          <span>Match Centre ({fixtures.length})</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </section>

      {/* Row 5: Official 2026/27 Group Matrix Representation */}
      <section className="unl-glass rounded-2xl border border-slate-200 dark:border-white/12 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center shrink-0">
              <PitchMicroIcon className="w-4 h-4 text-blue-600 dark:text-sky-300" />
            </span>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
              <span className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-wide">2026/27</span>
              <span className="text-xs text-slate-600 dark:text-slate-300">
                Official UEFA Nations League Draw · Click any diamond flag to inspect its nation dossier
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('drawlab')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-sky-300 hover:text-blue-900 dark:hover:text-white whitespace-nowrap cursor-pointer self-start sm:self-auto"
          >
            <Cpu className="w-3.5 h-3.5" />
            <span>Open Draw Simulator &amp; AI Lab</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
          {MATRIX_LEAGUES.map(({ league, groups }) => {
            const meta = LEAGUE_BRAND_META[league];
            return (
              <div key={league} className="space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-white/10">
                  <LeagueDiamondBadge league={league} />
                  <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    {league === 'D' ? '6 Nations' : '16 Nations'}
                  </span>
                </div>

                <div className="space-y-3">
                  {groups.map((gid) => {
                    const groupTeams = teams.filter((t) => t.group === gid);
                    const groupNumber = gid.slice(1);
                    return (
                      <div key={gid} className="space-y-1.5">
                        <div className="text-[11px] font-display font-bold tracking-wider text-slate-600 dark:text-slate-300 text-center">
                          GROUP {groupNumber}
                        </div>
                        <div className="relative flex items-center justify-between gap-1 px-2.5 py-2 rounded-lg bg-slate-100 dark:bg-white/[0.95] border border-slate-200 dark:border-transparent shadow-inner">
                          {groupTeams.map((t) => (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => onSelectNation(t.id)}
                              title={`${t.name} (${gid})`}
                              className="group flex flex-col items-center gap-0.5 cursor-pointer transition-transform hover:scale-110"
                            >
                              <NationalFlag code={t.code} name={t.name} shape="diamond" size="md" />
                            </button>
                          ))}
                        </div>
                        <div className="flex items-center justify-between px-1 text-[10px] font-mono text-slate-500 dark:text-slate-400">
                          {groupTeams.map((t) => (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => onSelectNation(t.id)}
                              className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                            >
                              {t.code}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div
                  className="h-0.5 w-full rounded-full opacity-70 dark:opacity-55"
                  style={{ backgroundColor: meta.color }}
                />
              </div>
            );
          })}
        </div>
        <MosaicRibbonBar heightClass="h-1.5" />
      </section>

      {/* Row 5b: Big Clear 54 Team Badges (League Phase A–Z with Neon Touch Light) */}
      <section className="unl-glass rounded-2xl border border-slate-200 dark:border-sky-400/20 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/35 flex items-center justify-center shrink-0">
              <Award className="w-4 h-4 text-amber-600 dark:text-amber-300" />
            </span>
            <div>
              <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                Teams · League Phase Badges (All 54 A–Z)
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Touch or hover any diamond crest for neon illumination · Click to open national dossier
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('badges')}
            className="unl-active-tab inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white whitespace-nowrap cursor-pointer self-start sm:self-auto"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#F5B800]" />
            <span>Open Full Neon Badge Gallery</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="p-5 grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-9 xl:grid-cols-10 gap-3">
          {[...teams]
            .sort((a, b) => a.name.localeCompare(b.name))
            .map((t) => {
              const lit = touchedBadgeId === t.id;
              const neon = getTeamNeonColor(t);
              return (
                <button
                  key={t.id}
                  type="button"
                  onMouseEnter={() => setTouchedBadgeId(t.id)}
                  onMouseLeave={() => setTouchedBadgeId(null)}
                  onTouchStart={() => setTouchedBadgeId(t.id)}
                  onClick={() => onSelectNation(t.id)}
                  style={
                    lit
                      ? {
                          borderColor: neon,
                          boxShadow: `0 0 18px ${neon}aa, 0 0 36px ${neon}55`,
                          background: `radial-gradient(circle at 50% 40%, ${neon}26, rgba(9, 16, 38, 0.94) 72%)`,
                        }
                      : undefined
                  }
                  className={`relative rounded-xl border px-2 py-3 flex flex-col items-center gap-2 text-center transition-all duration-200 cursor-pointer ${
                    lit
                      ? '-translate-y-1 scale-105 text-white'
                      : 'border-slate-200 dark:border-white/8 bg-slate-50/90 dark:bg-[#0b132e]/70 text-slate-800 dark:text-slate-200 hover:border-blue-400 dark:hover:border-sky-400/50'
                  }`}
                >
                  <div className="absolute top-1.5 right-1.5">
                    <WorldCupWinnerBadge teamIdOrCode={t.id} variant="icon" size="xs" />
                  </div>
                  <NationalFlag
                    code={t.code}
                    name={t.name}
                    shape="diamond"
                    size="lg"
                    neonColor={lit ? neon : undefined}
                  />
                  <span
                    className={`text-[11px] font-medium leading-tight line-clamp-2 ${
                      lit ? 'text-white' : 'text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {t.name}
                  </span>
                </button>
              );
            })}
        </div>
      </section>

      {/* Row 6: League A Group Leaders & Next Matchday Elo Splits */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-xl bg-rose-500/15 border border-rose-400/30 flex items-center justify-center shrink-0">
                <Crown className="w-4 h-4 text-rose-600 dark:text-rose-300" />
              </span>
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">League A Group Leaders</h2>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Live simulated standings · Top 2 per group reach March 2027 QFs
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('tables')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-sky-300 hover:text-blue-900 dark:hover:text-white cursor-pointer"
            >
              <Table2 className="w-3.5 h-3.5" />
              <span>Full Tables</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-white/8">
            {leagueALeaders.map((row) => (
              <button
                key={row.team.id}
                type="button"
                onClick={() => onSelectNation(row.team.id)}
                className="w-full py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-white/[0.03] transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-xs font-mono text-rose-600 dark:text-[#F04444] font-semibold w-6">
                    {row.team.group}
                  </span>
                  {showLogos ? (
                    <NationalFlag code={row.team.code} shape="diamond" size="md" />
                  ) : (
                    <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/10 font-mono text-[10px] font-bold text-slate-700 dark:text-slate-200 shrink-0">
                      {row.team.code}
                    </span>
                  )}
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 dark:text-white truncate flex items-center gap-1.5">
                      <span className="truncate">{row.team.name}</span>
                      <WorldCupWinnerBadge teamIdOrCode={row.team.id} variant="compact" size="xs" />
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-400 truncate">
                      {(() => {
                        const cap = getNationalCaptain(row.team.id);
                        return cap?.captain
                          ? `${row.team.manager} · C: ${cap.captain}`
                          : `${row.team.manager} · ${row.team.formation}`;
                      })()}
                    </div>
                  </div>
                </div>
                <div className="text-right font-mono tabular-nums shrink-0">
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">{row.points} pts</div>
                  <div className="text-xs text-emerald-700 dark:text-[#2FC85D]">
                    GD {row.goalDifference >= 0 ? `+${row.goalDifference}` : row.goalDifference}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 unl-glass rounded-2xl border border-slate-200 dark:border-white/12 p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center shrink-0">
                <TrendingUp className="w-4 h-4 text-blue-600 dark:text-sky-300" />
              </span>
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">Monte Carlo Title Projections</h2>
                <p className="text-xs text-slate-600 dark:text-slate-400">1,000 simulated Finals runs (non-official)</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('knockouts')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-sky-300 hover:text-blue-900 dark:hover:text-white cursor-pointer"
            >
              <Trophy className="w-3.5 h-3.5 text-amber-500" />
              <span>Knockouts</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <div className="space-y-3">
            {titleOdds.slice(0, 6).map((item) => {
              const probs = computeMatchProbabilities(item.team, titleOdds[0].team);
              return (
                <button
                  key={item.team.id}
                  type="button"
                  onClick={() => onSelectNation(item.team.id)}
                  className="w-full flex items-center gap-3 text-xs text-left hover:bg-slate-50 dark:hover:bg-white/[0.03] p-1 rounded cursor-pointer"
                >
                  {showLogos ? (
                    <NationalFlag code={item.team.code} shape="diamond" size="sm" />
                  ) : (
                    <span className="w-8 font-mono text-[10px] font-bold text-slate-500 dark:text-slate-400 shrink-0">
                      {item.team.code}
                    </span>
                  )}
                  <span className="w-24 text-slate-900 dark:text-slate-100 font-medium truncate">
                    {item.team.name}
                  </span>
                  <div className="flex-1 h-2 bg-slate-200 dark:bg-[#0a1024] rounded-full overflow-hidden">
                    <motion.div
                      className="h-full bg-gradient-to-r from-[#2B8CE5] to-[#E52B2B] rounded-full origin-left"
                      style={{ width: `${Math.min(100, item.titlePct * 2.5)}%` }}
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                    />
                  </div>
                  <span className="w-12 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100 font-semibold">
                    {item.titlePct}%
                  </span>
                  <span className="hidden sm:inline w-10 text-right font-mono text-slate-500 dark:text-slate-400">
                    QF {probs ? item.qfPct : 0}%
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
