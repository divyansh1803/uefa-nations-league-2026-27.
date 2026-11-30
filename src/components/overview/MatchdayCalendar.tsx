import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  MapPin,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { FixtureMatch, KnockoutTie, NationalTeam, PlayoffTie } from '../../types/competition';
import { TEAM_BY_ID } from '../../data/nationalTeams';
import { STADIUM_BY_ID } from '../../data/stadiums';
import { getAccessibleTextOn, getNationalTeamColors } from '../../data/nationalTeamColors';
import { MARCH_2027_KNOCKOUT_SCHEDULE } from '../../data/tournamentAnalyticsData';
import { NationalFlag } from '../shared/NationalFlag';
import { LeagueDiamondBadge, MosaicRibbonBar } from '../shared/NationsBrand';

interface MatchdayCalendarProps {
  teams: NationalTeam[];
  fixtures: FixtureMatch[];
  quarterFinals?: KnockoutTie[];
  playoffs?: PlayoffTie[];
  semiFinals?: KnockoutTie[];
  finalTie?: KnockoutTie | null;
  onSelectNation: (teamId: string) => void;
  onOpenFixtures: () => void;
  onOpenKnockouts: () => void;
}

interface CalendarMonthConfig {
  id: '2026-09' | '2026-10' | '2026-11' | '2027-03' | '2027-06';
  year: number;
  monthIndex: number; // 0-indexed UTC
  shortLabel: string;
  stageTag: string;
  title: string;
  defaultDay: number;
}

const CALENDAR_MONTHS: CalendarMonthConfig[] = [
  {
    id: '2026-09',
    year: 2026,
    monthIndex: 8,
    shortLabel: 'Sep 2026',
    stageTag: 'MD1–MD2',
    title: 'September 2026 · Group Stage Opening',
    defaultDay: 24,
  },
  {
    id: '2026-10',
    year: 2026,
    monthIndex: 9,
    shortLabel: 'Oct 2026',
    stageTag: 'MD3–MD4',
    title: 'October 2026 · Group Stage Midpoint',
    defaultDay: 1,
  },
  {
    id: '2026-11',
    year: 2026,
    monthIndex: 10,
    shortLabel: 'Nov 2026',
    stageTag: 'MD5–MD6',
    title: 'November 2026 · Group Stage Finale',
    defaultDay: 1,
  },
  {
    id: '2027-03',
    year: 2027,
    monthIndex: 2,
    shortLabel: 'Mar 2027',
    stageTag: 'QF & PO',
    title: 'March 2027 · Quarter-finals & Play-offs',
    defaultDay: 26,
  },
  {
    id: '2027-06',
    year: 2027,
    monthIndex: 5,
    shortLabel: 'Jun 2027',
    stageTag: 'Finals',
    title: 'June 2027 · Championship Finals',
    defaultDay: 13,
  },
];

interface GroupMatchdayWindow {
  matchday: number;
  label: string;
  dateRange: string;
  monthId: CalendarMonthConfig['id'];
  focusDateKey: string;
  dates: string[];
}

const GROUP_MATCHDAY_WINDOWS: GroupMatchdayWindow[] = [
  {
    matchday: 1,
    label: 'MD1',
    dateRange: '24–26 Sep 2026',
    monthId: '2026-09',
    focusDateKey: '2026-09-24',
    dates: ['2026-09-24', '2026-09-25', '2026-09-26'],
  },
  {
    matchday: 2,
    label: 'MD2',
    dateRange: '27–29 Sep 2026',
    monthId: '2026-09',
    focusDateKey: '2026-09-27',
    dates: ['2026-09-27', '2026-09-28', '2026-09-29'],
  },
  {
    matchday: 3,
    label: 'MD3',
    dateRange: '1–3 Oct 2026',
    monthId: '2026-10',
    focusDateKey: '2026-10-01',
    dates: ['2026-10-01', '2026-10-02', '2026-10-03'],
  },
  {
    matchday: 4,
    label: 'MD4',
    dateRange: '4–6 Oct 2026',
    monthId: '2026-10',
    focusDateKey: '2026-10-04',
    dates: ['2026-10-04', '2026-10-05', '2026-10-06'],
  },
  {
    matchday: 5,
    label: 'MD5',
    dateRange: '12–14 Nov 2026',
    monthId: '2026-11',
    focusDateKey: '2026-11-12',
    dates: ['2026-11-12', '2026-11-13', '2026-11-14'],
  },
  {
    matchday: 6,
    label: 'MD6',
    dateRange: '15–17 Nov 2026',
    monthId: '2026-11',
    focusDateKey: '2026-11-15',
    dates: ['2026-11-15', '2026-11-16', '2026-11-17'],
  },
];

const QUALIFIED_NATION_IDS = ['esp', 'fra', 'nor', 'eng', 'ned', 'por', 'bel', 'ger'] as const;
const QUALIFIED_NATION_SET = new Set<string>(QUALIFIED_NATION_IDS);
const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

// Official 2026-27 UEFA Nations League Final kickoff: Sunday, 13 June 2027, 18:45 UTC (20:45 CEST · 12:15 AM IST)
const FINAL_FIXTURE_UTC_MS = Date.UTC(2027, 5, 13, 18, 45, 0);
const CYCLE_START_UTC_MS = Date.UTC(2026, 8, 24, 17, 0, 0);

interface CalendarDayEvent {
  dateKey: string;
  stageTag: string;
  sideLabel: 'Home' | 'Away' | 'Neutral' | 'Finals';
  hostCode?: string;
  homeTeamId?: string;
  homeTeamCode?: string;
  awayTeamId?: string;
  awayTeamCode?: string;
  homeScore?: number;
  awayScore?: number;
  opponentId?: string;
  opponentCode?: string;
  opponentName?: string;
  venueLabel: string;
  kickoffUtc: string;
  status: 'scheduled' | 'finished' | 'milestone';
  scoreLabel?: string;
  headline: string;
  isGroupStage: boolean;
  matchdayNumber?: number;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatDayHeadline(dateKey: string): { topLine: string; yearLine: string } {
  const [yStr, mStr, dStr] = dateKey.split('-');
  const y = Number(yStr);
  const m = Number(mStr) - 1;
  const d = Number(dStr);
  const dt = new Date(Date.UTC(y, m, d));
  const weekday = dt.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' }).toUpperCase();
  const month = dt.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' }).toUpperCase();
  return {
    topLine: `${weekday}, ${month} ${pad2(d)}`,
    yearLine: String(y),
  };
}

function getRemainingTimeParts(nowMs: number) {
  const diffMs = Math.max(0, FINAL_FIXTURE_UTC_MS - nowMs);
  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const cycleSpan = FINAL_FIXTURE_UTC_MS - CYCLE_START_UTC_MS;
  const elapsed = Math.max(0, Math.min(cycleSpan, nowMs - CYCLE_START_UTC_MS));
  const progressPct = Math.round((elapsed / cycleSpan) * 100);
  return { days, hours, minutes, seconds, progressPct, isFinalReached: diffMs === 0 };
}

export const MatchdayCalendar: React.FC<MatchdayCalendarProps> = ({
  teams,
  fixtures,
  quarterFinals = [],
  playoffs = [],
  semiFinals = [],
  finalTie = null,
  onSelectNation,
  onOpenFixtures,
  onOpenKnockouts,
}) => {
  const scheduledGroupMatches = useMemo(
    () => fixtures.filter((f) => f.status === 'scheduled'),
    [fixtures]
  );

  // Determine initial month: earliest scheduled group match month, else Nov 2026 (MD5-MD6 finale)
  const initialMonthId = useMemo<CalendarMonthConfig['id']>(() => {
    const firstScheduled = scheduledGroupMatches[0];
    if (firstScheduled) {
      const ym = firstScheduled.date.slice(0, 7) as CalendarMonthConfig['id'];
      if (CALENDAR_MONTHS.some((m) => m.id === ym)) return ym;
    }
    return '2026-11';
  }, [scheduledGroupMatches]);

  const [selectedNationId, setSelectedNationId] = useState<string>('esp');
  const [selectedMonthId, setSelectedMonthId] = useState<CalendarMonthConfig['id']>(initialMonthId);
  const [selectedDateKey, setSelectedDateKey] = useState<string>('2026-11-01');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const activeTeam = TEAM_BY_ID.get(selectedNationId) ?? teams[0];
  const teamColors = getNationalTeamColors(activeTeam.id);
  const activeMonth =
    CALENDAR_MONTHS.find((m) => m.id === selectedMonthId) ?? CALENDAR_MONTHS[2];

  const countdown = useMemo(() => getRemainingTimeParts(nowMs), [nowMs]);

  // Matchday completion & remaining counts across MD1..MD6
  const matchdayStatuses = useMemo(() => {
    return GROUP_MATCHDAY_WINDOWS.map((win) => {
      const mdFixtures = fixtures.filter((f) => f.matchday === win.matchday);
      const remaining = mdFixtures.filter((f) => f.status === 'scheduled').length;
      return {
        ...win,
        totalMatches: mdFixtures.length,
        remainingMatches: remaining,
        isClosingWindow: win.matchday >= 5,
      };
    });
  }, [fixtures]);

  // Set of all dates in the calendar that host any UNL group-stage fixture
  const allGroupFixtureDatesMap = useMemo(() => {
    const map = new Map<string, { matchday: number; scheduledCount: number; totalCount: number }>();
    for (const fx of fixtures) {
      const entry = map.get(fx.date) ?? { matchday: fx.matchday, scheduledCount: 0, totalCount: 0 };
      entry.totalCount += 1;
      if (fx.status === 'scheduled') entry.scheduledCount += 1;
      map.set(fx.date, entry);
    }
    return map;
  }, [fixtures]);

  // Build selected nation's specific match events keyed by YYYY-MM-DD
  const teamEventsByDate = useMemo(() => {
    const map = new Map<string, CalendarDayEvent>();

    // 1. Group stage fixtures (MD1 - MD6)
    for (const fx of fixtures) {
      if (fx.homeTeamId !== activeTeam.id && fx.awayTeamId !== activeTeam.id) continue;
      const isHome = fx.homeTeamId === activeTeam.id;
      const oppId = isHome ? fx.awayTeamId : fx.homeTeamId;
      const opp = TEAM_BY_ID.get(oppId);
      const hostTeam = TEAM_BY_ID.get(fx.homeTeamId);
      const awayTeam = TEAM_BY_ID.get(fx.awayTeamId);
      const stadium = hostTeam ? STADIUM_BY_ID.get(hostTeam.homeStadiumId) : undefined;
      const venueLabel = fx.venueName
        ? `${fx.venueName}${fx.venueCity ? `, ${fx.venueCity}` : ''}`
        : stadium
        ? `${stadium.name}, ${stadium.city}`
        : 'UEFA Match Venue';
      const hasFinishedScore =
        fx.status === 'finished' && fx.homeScore !== null && fx.awayScore !== null;

      map.set(fx.date, {
        dateKey: fx.date,
        stageTag: `UNL MD${fx.matchday}`,
        sideLabel: isHome ? 'Home' : 'Away',
        homeTeamId: fx.homeTeamId,
        homeTeamCode: hostTeam?.code ?? fx.homeTeamId.toUpperCase(),
        awayTeamId: fx.awayTeamId,
        awayTeamCode: awayTeam?.code ?? fx.awayTeamId.toUpperCase(),
        homeScore: hasFinishedScore ? fx.homeScore! : undefined,
        awayScore: hasFinishedScore ? fx.awayScore! : undefined,
        opponentId: oppId,
        opponentCode: opp?.code ?? oppId.toUpperCase(),
        opponentName: opp?.name ?? oppId,
        venueLabel,
        kickoffUtc: `${fx.kickoffUtc} UTC`,
        status: fx.status === 'scheduled' ? 'scheduled' : 'finished',
        scoreLabel: hasFinishedScore ? `${fx.homeScore}–${fx.awayScore}` : undefined,
        headline: `${isHome ? 'vs' : '@'} ${opp?.name ?? oppId}`,
        isGroupStage: true,
        matchdayNumber: fx.matchday,
      });
    }

    // 2. March 2027 Quarter-Finals & Play-offs
    for (const m of MARCH_2027_KNOCKOUT_SCHEDULE) {
      if (m.homeTeamId !== activeTeam.id && m.awayTeamId !== activeTeam.id) continue;
      const isHome = m.homeTeamId === activeTeam.id;
      const oppId = isHome ? m.awayTeamId : m.homeTeamId;
      const opp = TEAM_BY_ID.get(oppId);
      const hostTeam = TEAM_BY_ID.get(m.homeTeamId);
      const awayTeam = TEAM_BY_ID.get(m.awayTeamId);
      const stadium = hostTeam ? STADIUM_BY_ID.get(hostTeam.homeStadiumId) : undefined;
      const resolvedVenue = m.venueName
        ? `${m.venueName}, ${m.venueCity}`
        : stadium
        ? `${stadium.name}, ${stadium.city}`
        : m.tierContext;

      let simHomeGoals: number | undefined;
      let simAwayGoals: number | undefined;
      if (m.stage === 'Quarter-final') {
        const tie = quarterFinals.find(
          (qf) =>
            (qf.homeTeamId === m.homeTeamId && qf.awayTeamId === m.awayTeamId) ||
            (qf.homeTeamId === m.awayTeamId && qf.awayTeamId === m.homeTeamId)
        );
        if (tie) {
          if (m.leg === 1 && tie.leg1HomeGoals !== null && tie.leg1AwayGoals !== null) {
            simHomeGoals = tie.homeTeamId === m.homeTeamId ? tie.leg1HomeGoals : tie.leg1AwayGoals;
            simAwayGoals = tie.homeTeamId === m.homeTeamId ? tie.leg1AwayGoals : tie.leg1HomeGoals;
          } else if (m.leg === 2 && tie.leg2HomeGoals !== null && tie.leg2AwayGoals !== null) {
            simHomeGoals = tie.awayTeamId === m.homeTeamId ? tie.leg2HomeGoals : tie.leg2AwayGoals;
            simAwayGoals = tie.awayTeamId === m.homeTeamId ? tie.leg2AwayGoals : tie.leg2HomeGoals;
          }
        }
      } else {
        const po = playoffs.find(
          (p) =>
            (p.higherSeedTeamId === m.homeTeamId && p.lowerSeedTeamId === m.awayTeamId) ||
            (p.higherSeedTeamId === m.awayTeamId && p.lowerSeedTeamId === m.homeTeamId)
        );
        if (po) {
          if (m.leg === 1 && po.leg1HomeGoals !== null && po.leg1AwayGoals !== null) {
            simHomeGoals = po.higherSeedTeamId === m.homeTeamId ? po.leg1HomeGoals : po.leg1AwayGoals;
            simAwayGoals = po.higherSeedTeamId === m.homeTeamId ? po.leg1AwayGoals : po.leg1HomeGoals;
          } else if (m.leg === 2 && po.leg2HomeGoals !== null && po.leg2AwayGoals !== null) {
            simHomeGoals = po.lowerSeedTeamId === m.homeTeamId ? po.leg2HomeGoals : po.leg2AwayGoals;
            simAwayGoals = po.lowerSeedTeamId === m.homeTeamId ? po.leg2AwayGoals : po.leg2HomeGoals;
          }
        }
      }
      const hasFinishedScore = simHomeGoals !== undefined && simAwayGoals !== undefined;

      map.set(m.dayKey, {
        dateKey: m.dayKey,
        stageTag: m.stage === 'Quarter-final' ? `QF Leg ${m.leg}` : `PO Leg ${m.leg}`,
        sideLabel: isHome ? 'Home' : 'Away',
        homeTeamId: m.homeTeamId,
        homeTeamCode: hostTeam?.code ?? m.homeTeamId.toUpperCase(),
        awayTeamId: m.awayTeamId,
        awayTeamCode: awayTeam?.code ?? m.awayTeamId.toUpperCase(),
        homeScore: simHomeGoals,
        awayScore: simAwayGoals,
        opponentId: oppId,
        opponentCode: opp?.code ?? oppId.toUpperCase(),
        opponentName: opp?.name ?? oppId,
        venueLabel: resolvedVenue,
        kickoffUtc: `${m.kickoffTimeIst} (${m.kickoffUtc})`,
        status: hasFinishedScore ? 'finished' : 'scheduled',
        scoreLabel: hasFinishedScore ? `${simHomeGoals}–${simAwayGoals}` : undefined,
        headline: `${m.stageDetail} · ${isHome ? 'vs' : '@'} ${opp?.name ?? oppId}`,
        isGroupStage: false,
      });
    }

    // 3. June 2027 Championship Finals Fixtures (Semi-Finals & Final)
    const buildFinalsDayEvent = (
      dateKey: string,
      stageTag: string,
      stageFullLabel: string,
      defaultHeadline: string,
      tie?: KnockoutTie | null
    ): CalendarDayEvent => {
      const home = tie?.homeTeamId ? TEAM_BY_ID.get(tie.homeTeamId) : undefined;
      const away = tie?.awayTeamId ? TEAM_BY_ID.get(tie.awayTeamId) : undefined;
      const hasFinishedScore =
        Boolean(tie?.winnerId) && tie?.leg1HomeGoals !== null && tie?.leg1AwayGoals !== null;

      if (home && away) {
        const isActiveInMatch = activeTeam.id === home.id || activeTeam.id === away.id;
        const isHome = isActiveInMatch ? activeTeam.id === home.id : true;
        const opp = isHome ? away : home;
        const hostStadium = STADIUM_BY_ID.get(home.homeStadiumId);
        return {
          dateKey,
          stageTag,
          sideLabel: isActiveInMatch ? (isHome ? 'Home' : 'Away') : 'Finals',
          hostCode: home.code,
          homeTeamId: home.id,
          homeTeamCode: home.code,
          awayTeamId: away.id,
          awayTeamCode: away.code,
          homeScore: hasFinishedScore ? tie!.leg1HomeGoals! : undefined,
          awayScore: hasFinishedScore ? tie!.leg1AwayGoals! : undefined,
          opponentId: opp.id,
          opponentCode: opp.code,
          opponentName: opp.name,
          venueLabel: hostStadium
            ? `${hostStadium.name}, ${hostStadium.city} (Simulated Host)`
            : 'Finals Host Venue (Simulated)',
          kickoffUtc: '12:15 AM IST (18:45 UTC)',
          status: hasFinishedScore ? 'finished' : 'scheduled',
          scoreLabel: hasFinishedScore
            ? `${tie!.leg1HomeGoals}–${tie!.leg1AwayGoals}`
            : undefined,
          headline: isActiveInMatch
            ? `${stageFullLabel} · ${isHome ? 'vs' : '@'} ${opp.name}`
            : `${stageFullLabel} · ${home.name} vs ${away.name}`,
          isGroupStage: false,
        };
      }

      return {
        dateKey,
        stageTag,
        sideLabel: 'Neutral',
        hostCode: 'TBD',
        venueLabel: 'Finals Host Stadium, Host City (UEFA TBD)',
        kickoffUtc: '12:15 AM IST (18:45 UTC)',
        status: 'scheduled',
        headline: defaultHeadline,
        isGroupStage: false,
      };
    };

    map.set(
      '2027-06-09',
      buildFinalsDayEvent(
        '2027-06-09',
        'UNL SF1',
        'Semi-Final 1 (Single Leg)',
        'Semi-Final 1 (Single Leg) · Winner QF3 vs Winner QF1',
        semiFinals[0]
      )
    );
    map.set(
      '2027-06-10',
      buildFinalsDayEvent(
        '2027-06-10',
        'UNL SF2',
        'Semi-Final 2 (Single Leg)',
        'Semi-Final 2 (Single Leg) · Winner QF4 vs Winner QF2',
        semiFinals[1]
      )
    );
    map.set(
      '2027-06-13',
      buildFinalsDayEvent(
        '2027-06-13',
        'UNL Final',
        'Final (Single Leg)',
        'Final (Single Leg) · Winner SF1 vs Winner SF2',
        finalTie
      )
    );

    return map;
  }, [fixtures, activeTeam.id, quarterFinals, playoffs, semiFinals, finalTie]);

  // Build calendar cells for activeMonth
  const calendarCells = useMemo(() => {
    const firstWeekday = new Date(
      Date.UTC(activeMonth.year, activeMonth.monthIndex, 1)
    ).getUTCDay();
    const daysInMonth = new Date(
      Date.UTC(activeMonth.year, activeMonth.monthIndex + 1, 0)
    ).getUTCDate();

    const cells: Array<{
      key: string;
      day: number | null;
      dateKey: string | null;
    }> = [];

    for (let i = 0; i < firstWeekday; i++) {
      cells.push({ key: `pad-start-${i}`, day: null, dateKey: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dateKey = `${activeMonth.year}-${pad2(activeMonth.monthIndex + 1)}-${pad2(d)}`;
      cells.push({ key: dateKey, day: d, dateKey });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ key: `pad-end-${cells.length}`, day: null, dateKey: null });
    }
    return cells;
  }, [activeMonth]);

  const handleSelectMonth = (monthId: CalendarMonthConfig['id'], targetDateKey?: string) => {
    setSelectedMonthId(monthId);
    const targetMonth = CALENDAR_MONTHS.find((m) => m.id === monthId);
    if (targetDateKey) {
      setSelectedDateKey(targetDateKey);
    } else if (targetMonth) {
      setSelectedDateKey(
        `${targetMonth.year}-${pad2(targetMonth.monthIndex + 1)}-${pad2(targetMonth.defaultDay)}`
      );
    }
  };

  const handleStepMonth = (delta: number) => {
    const idx = CALENDAR_MONTHS.findIndex((m) => m.id === selectedMonthId);
    const nextIdx = Math.max(0, Math.min(CALENDAR_MONTHS.length - 1, idx + delta));
    handleSelectMonth(CALENDAR_MONTHS[nextIdx].id);
  };

  const activeDayHeadline = formatDayHeadline(selectedDateKey);
  const selectedDayEvent = teamEventsByDate.get(selectedDateKey);
  const selectedDayWindowInfo = allGroupFixtureDatesMap.get(selectedDateKey);

  // Upcoming or Closing Group Stage matches for the active nation
  const teamGroupStageMatches = useMemo(() => {
    return Array.from(teamEventsByDate.values())
      .filter((ev) => ev.isGroupStage)
      .sort((a, b) => a.dateKey.localeCompare(b.dateKey));
  }, [teamEventsByDate]);

  const sortedTeams = useMemo(
    () => [...teams].sort((a, b) => a.name.localeCompare(b.name)),
    [teams]
  );

  const isActiveQualified = QUALIFIED_NATION_SET.has(activeTeam.id);

  const marchDayQfMatches = useMemo(() => {
    return MARCH_2027_KNOCKOUT_SCHEDULE.filter((m) => m.dayKey === selectedDateKey);
  }, [selectedDateKey]);

  return (
    <section
      data-testid="overview-matchday-calendar"
      className="relative rounded-2xl overflow-hidden border border-sky-400/30 bg-[#050a1f] text-white shadow-[0_24px_64px_-20px_rgba(37,99,235,0.5)]"
    >
      {/* Broadcast UEFA Nations League Ribbon Swooshes (inspired by reference image) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_14%_72%,rgba(43,140,229,0.28),transparent_45%),radial-gradient(circle_at_88%_18%,rgba(37,99,235,0.22),transparent_42%),linear-gradient(135deg,#040819_0%,#081238_52%,#0c1f57_100%)]"
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 520"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 w-full h-full opacity-45"
      >
        <defs>
          <linearGradient id="unlCalRibbonBlue" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#2B8CE5" stopOpacity="0.65" />
            <stop offset="50%" stopColor="#2FC85D" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#F5B800" stopOpacity="0.35" />
          </linearGradient>
          <linearGradient id="unlCalRibbonCrimson" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#1d4ed8" stopOpacity="0.45" />
            <stop offset="65%" stopColor="#E52B2B" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#2B8CE5" stopOpacity="0.15" />
          </linearGradient>
        </defs>
        <path
          d="M -60 440 C 160 330, 310 190, 560 95 C 770 15, 980 -10, 1240 45"
          fill="none"
          stroke="url(#unlCalRibbonBlue)"
          strokeWidth="3.5"
        />
        <path
          d="M -40 160 C 120 260, 260 390, 480 480"
          fill="none"
          stroke="url(#unlCalRibbonCrimson)"
          strokeWidth="4"
        />
      </svg>

      {/* Top Strip Header: Matchday Windows & Remaining Group Stage Bar */}
      <div className="relative z-10 px-5 sm:px-6 pt-5 pb-4 border-b border-white/10 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-[11px] font-mono font-bold uppercase tracking-[0.22em] text-sky-300">
            <CalendarIcon className="w-3.5 h-3.5 text-[#F5B800]" />
            <span>UEFA Nations League 2026–27 · Matchday Calendar</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] border ${
                scheduledGroupMatches.length > 0
                  ? 'bg-amber-500/20 text-amber-200 border-amber-400/40'
                  : 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
              }`}
            >
              {scheduledGroupMatches.length > 0
                ? `${scheduledGroupMatches.length} Remaining Group Fixtures`
                : 'Nov 12–17 Closing Window · Knockouts Ahead'}
            </span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Group Stage Matchdays &amp; Road to June 13 Final
          </h2>
        </div>

        {/* Group Stage Matchday Specific Date Pills (click to jump straight to that window) */}
        <div
          className="flex flex-wrap items-center gap-1.5"
          data-testid="matchday-window-pills"
        >
          {matchdayStatuses.map((win) => {
            const isWindowActive = win.dates.includes(selectedDateKey);
            const hasRemaining = win.remainingMatches > 0;
            return (
              <button
                key={`md-pill-${win.matchday}`}
                type="button"
                onClick={() => handleSelectMonth(win.monthId, win.focusDateKey)}
                className={`px-2.5 py-1.5 rounded-lg border text-left transition-all cursor-pointer ${
                  isWindowActive
                    ? 'bg-[#2B8CE5] border-sky-300 text-white shadow-[0_6px_18px_-4px_rgba(43,140,229,0.75)]'
                    : hasRemaining
                    ? 'bg-amber-500/15 border-amber-400/45 text-amber-100 hover:bg-amber-500/25'
                    : win.isClosingWindow
                    ? 'bg-sky-500/15 border-sky-400/40 text-sky-100 hover:bg-sky-500/25'
                    : 'bg-white/[0.05] border-white/12 text-slate-300 hover:text-white hover:border-white/25'
                }`}
              >
                <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold">
                  <span>{win.label}</span>
                  {hasRemaining ? (
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-300 animate-pulse" />
                  ) : win.isClosingWindow ? (
                    <span className="text-[9px] text-sky-200 uppercase">Finale</span>
                  ) : null}
                </div>
                <div className="text-[9px] font-mono opacity-85 whitespace-nowrap">
                  {win.dateRange}
                </div>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => handleSelectMonth('2027-03', '2027-03-26')}
            className={`px-2.5 py-1.5 rounded-lg border text-left transition-all cursor-pointer ${
              selectedMonthId === '2027-03'
                ? 'bg-[#2B8CE5] border-sky-300 text-white shadow-[0_6px_18px_-4px_rgba(43,140,229,0.75)]'
                : 'bg-sky-500/15 border-sky-400/40 text-sky-100 hover:bg-sky-500/25'
            }`}
          >
            <div className="font-mono text-[10px] font-bold">QF &amp; PO</div>
            <div className="text-[9px] font-mono opacity-85 whitespace-nowrap">26–31 Mar 2027</div>
          </button>
          <button
            type="button"
            onClick={() => handleSelectMonth('2027-06', '2027-06-13')}
            className={`px-2.5 py-1.5 rounded-lg border text-left transition-all cursor-pointer ${
              selectedDateKey === '2027-06-13'
                ? 'bg-[#F5B800] border-amber-200 text-[#050a1f] shadow-[0_6px_18px_-4px_rgba(245,184,0,0.65)]'
                : 'bg-amber-500/15 border-amber-400/45 text-amber-100 hover:bg-amber-500/25'
            }`}
          >
            <div className="font-mono text-[10px] font-bold">FINAL</div>
            <div className="text-[9px] font-mono opacity-85 whitespace-nowrap">13 Jun 2027</div>
          </button>
        </div>
      </div>

      {/* Qualified Nations Strip (8 League A Quarter-Finalists) */}
      <div
        data-testid="calendar-qualified-nations"
        className="relative z-10 px-5 sm:px-6 py-3 border-b border-white/10 bg-[#04091d]/75 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5"
      >
        <div className="flex items-center gap-2 shrink-0">
          <CheckCircle2 className="w-4 h-4 text-[#2FC85D]" />
          <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-emerald-300">
            Qualified Nations (8)
          </span>
          <span className="hidden sm:inline text-[11px] text-slate-400">
            · Click any nation to highlight its matchdays
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {QUALIFIED_NATION_IDS.map((id) => {
            const qTeam = TEAM_BY_ID.get(id);
            if (!qTeam) return null;
            const isSelected = qTeam.id === activeTeam.id;
            return (
              <button
                key={`qualified-${qTeam.id}`}
                type="button"
                data-testid={`qualified-nation-${qTeam.id}`}
                onClick={() => setSelectedNationId(qTeam.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-gradient-to-r from-[#2B8CE5] to-[#1d4ed8] border-sky-300 text-white shadow-[0_4px_14px_-4px_rgba(43,140,229,0.75)]'
                    : 'bg-white/[0.05] border-white/12 text-slate-200 hover:bg-white/[0.12] hover:border-sky-400/45'
                }`}
              >
                <NationalFlag code={qTeam.code} shape="diamond" size="xs" />
                <span>{qTeam.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split Layout matching Reference Image: Left Featured Showcase + Right 7-Column Grid */}
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12">
        {/* Left Broadcast Showcase Panel */}
        <div className="lg:col-span-4 p-5 sm:p-6 border-b lg:border-b-0 lg:border-r border-white/10 flex flex-col justify-between gap-5 bg-gradient-to-b from-white/[0.03] to-transparent">
          <div className="space-y-5">
            {/* Selected Date Headline (inspired by "SUNDAY, NOV 01 / 2026 / Premier League") */}
            <div className="space-y-1">
              <div
                data-testid="calendar-selected-date-label"
                className="font-display text-2xl sm:text-3xl font-extrabold tracking-wide text-white uppercase leading-none"
              >
                {activeDayHeadline.topLine}
              </div>
              <div className="font-mono text-base text-slate-300 font-semibold">
                {activeDayHeadline.yearLine}
              </div>
              <div className="pt-1 flex items-center gap-2">
                <LeagueDiamondBadge league={activeTeam.league} size="sm" />
                <span className="text-sm font-bold tracking-wide text-sky-200">
                  UEFA Nations League · Group {activeTeam.group}
                </span>
              </div>
            </div>

            {/* Featured National Emblem + Selector */}
            <div className="flex flex-col items-center text-center py-2 space-y-3">
              <motion.button
                type="button"
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => onSelectNation(activeTeam.id)}
                className="relative group cursor-pointer focus:outline-none"
                title={`Open ${activeTeam.name} dossier`}
              >
                <div
                  aria-hidden="true"
                  className="absolute -inset-4 rounded-full blur-2xl opacity-55 group-hover:opacity-85 transition-opacity"
                  style={{ background: teamColors.accent }}
                />
                <div className="relative rounded-2xl p-3 bg-[#0a1438]/90 border border-white/20 shadow-2xl">
                  <NationalFlag code={activeTeam.code} name={activeTeam.name} shape="diamond" size="xl" />
                </div>
              </motion.button>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectNation(activeTeam.id)}
                    className="font-display text-2xl font-extrabold text-white hover:text-sky-300 transition-colors cursor-pointer"
                  >
                    {activeTeam.name}
                  </button>
                  {isActiveQualified && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>QF QUALIFIED</span>
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  {QUALIFIED_NATION_IDS.map((id) => {
                    const t = TEAM_BY_ID.get(id);
                    if (!t) return null;
                    const active = id === activeTeam.id;
                    return (
                      <button
                        key={`cal-quick-${id}`}
                        type="button"
                        onClick={() => setSelectedNationId(id)}
                        className={`px-2 py-0.5 rounded-md font-mono text-[10px] font-bold transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#2B8CE5] text-white'
                            : 'bg-white/[0.08] text-slate-300 hover:bg-white/[0.16] hover:text-white'
                        }`}
                      >
                        {t.code}
                      </button>
                    );
                  })}
                  <select
                    aria-label="Select national team for Matchday Calendar"
                    value={activeTeam.id}
                    onChange={(e) => setSelectedNationId(e.target.value)}
                    className="px-2 py-0.5 rounded-md bg-[#0b153c] border border-white/20 text-[10px] font-mono text-sky-200 focus:outline-none focus:border-sky-400 cursor-pointer"
                  >
                    {sortedTeams.map((t) => (
                      <option key={`opt-${t.id}`} value={t.id}>
                        {t.name} ({t.group})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

          </div>

          {/* Countdown to Final Fixture (13 June 2027) */}
          <div
            data-testid="final-fixture-countdown"
            className="rounded-xl bg-gradient-to-br from-[#0e1e4f] via-[#0b163b] to-[#07102c] border border-[#F5B800]/40 p-4 space-y-3 shadow-lg"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-[#F5B800] font-bold">
                <Clock className="w-3.5 h-3.5" />
                <span>Countdown to Final Fixture</span>
              </div>
              <span className="font-mono text-[10px] text-sky-200">13 JUN 2027</span>
            </div>

            <div className="grid grid-cols-4 gap-2 text-center">
              {[
                { label: 'DAYS', value: String(countdown.days) },
                { label: 'HRS', value: pad2(countdown.hours) },
                { label: 'MIN', value: pad2(countdown.minutes) },
                { label: 'SEC', value: pad2(countdown.seconds) },
              ].map((unit) => (
                <div
                  key={unit.label}
                  className="rounded-lg bg-[#050a1f]/90 border border-white/12 py-2 px-1"
                >
                  <div className="font-mono text-lg sm:text-xl font-extrabold text-white tabular-nums leading-none">
                    {unit.value}
                  </div>
                  <div className="text-[9px] font-mono text-sky-300 mt-1">{unit.label}</div>
                </div>
              ))}
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10px] font-mono text-slate-300">
                <span>Sep 24 Kickoff</span>
                <span className="text-[#F5B800] font-bold">{countdown.progressPct}% Cycle Elapsed</span>
                <span>Jun 13 Final</span>
              </div>
              <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#2B8CE5] via-[#2FC85D] to-[#F5B800]"
                  style={{ width: `${countdown.progressPct}%` }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-1 text-[11px]">
              <button
                type="button"
                onClick={onOpenFixtures}
                className="text-sky-300 hover:text-white font-semibold cursor-pointer"
              >
                All Fixtures →
              </button>
              <button
                type="button"
                onClick={onOpenKnockouts}
                className="inline-flex items-center gap-1 text-[#F5B800] hover:text-amber-200 font-semibold cursor-pointer"
              >
                <Sparkles className="w-3 h-3" />
                <span>Road to Final →</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right 7-Column Calendar Grid */}
        <div className="lg:col-span-8 p-5 sm:p-6 flex flex-col justify-between gap-4">
          {/* Month Switcher + Legend */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleStepMonth(-1)}
                disabled={selectedMonthId === CALENDAR_MONTHS[0].id}
                aria-label="Previous tournament window"
                className="p-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.14] disabled:opacity-35 border border-white/12 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div>
                <div className="font-display text-lg font-bold text-white leading-tight">
                  {activeMonth.title}
                </div>
                <div className="text-[11px] font-mono text-sky-300">
                  Highlighting {activeTeam.name} ({activeTeam.code}) &amp; UEFA Matchday Windows
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleStepMonth(1)}
                disabled={selectedMonthId === CALENDAR_MONTHS[CALENDAR_MONTHS.length - 1].id}
                aria-label="Next tournament window"
                className="p-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.14] disabled:opacity-35 border border-white/12 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1">
              {CALENDAR_MONTHS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  data-testid={`calendar-month-tab-${m.id}`}
                  onClick={() => handleSelectMonth(m.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold cursor-pointer transition-colors ${
                    m.id === selectedMonthId
                      ? 'bg-[#2B8CE5] text-white shadow-md'
                      : 'bg-white/[0.06] border border-white/10 text-slate-300 hover:text-white'
                  }`}
                >
                  {m.shortLabel}
                </button>
              ))}
            </div>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-2 text-center text-[10px] font-mono font-bold tracking-widest text-slate-400">
            {WEEKDAYS.map((wd) => (
              <div key={wd} className="py-1">
                {wd}
              </div>
            ))}
          </div>

          {/* Calendar Day Cells */}
          <AnimatePresence mode="wait">
            <motion.div
              key={`${activeMonth.id}-${activeTeam.id}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              data-testid="calendar-month-grid"
              className="grid grid-cols-7 gap-2"
            >
              {calendarCells.map((cell) => {
                if (!cell.day || !cell.dateKey) {
                  return (
                    <div
                      key={cell.key}
                      className="min-h-[74px] sm:min-h-[84px] rounded-xl bg-white/[0.015] border border-white/[0.04]"
                    />
                  );
                }

                const dayEvent = teamEventsByDate.get(cell.dateKey);
                const windowMeta = allGroupFixtureDatesMap.get(cell.dateKey);
                const isSelected = selectedDateKey === cell.dateKey;
                const isFinalDay = cell.dateKey === '2027-06-13';
                const hasAnyScheduledOnDate = (windowMeta?.scheduledCount ?? 0) > 0;

                const isHomeSide = dayEvent?.sideLabel === 'Home';
                const isAwaySide = dayEvent?.sideLabel === 'Away';
                const hostColors = dayEvent?.homeTeamId
                  ? getNationalTeamColors(dayEvent.homeTeamId)
                  : null;
                const hostText = hostColors ? getAccessibleTextOn(hostColors.primary) : '#F8FAFC';
                const isLightHostPrimary = hostText === '#091026';

                return (
                  <motion.button
                    key={cell.dateKey}
                    type="button"
                    data-testid={`calendar-cell-${cell.dateKey}`}
                    whileHover={{ y: -2, scale: 1.025 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setSelectedDateKey(cell.dateKey!)}
                    style={
                      !isFinalDay && hostColors
                        ? {
                            backgroundColor: hostColors.primary,
                            color: hostText,
                            borderColor: isLightHostPrimary
                              ? hostColors.secondary
                              : hostColors.accent,
                            boxShadow: `0 10px 24px -8px ${hostColors.primary}AA, 0 0 0 1px ${hostColors.accent}44`,
                          }
                        : undefined
                    }
                    className={`relative min-h-[74px] sm:min-h-[84px] rounded-xl p-2 text-left flex flex-col justify-between transition-all cursor-pointer overflow-hidden border ${
                      isFinalDay
                        ? 'bg-gradient-to-br from-[#F5B800] via-[#d99b00] to-[#b45309] border-amber-200 text-[#070c1f] shadow-[0_12px_28px_-8px_rgba(245,184,0,0.65)]'
                        : hostColors
                        ? ''
                        : dayEvent
                        ? 'bg-gradient-to-br from-[#7c3aed] via-[#4f46e5] to-[#1e1b4b] border-violet-300/75 text-white shadow-[0_10px_24px_-8px_rgba(124,58,237,0.7)]'
                        : isSelected
                        ? 'bg-gradient-to-br from-white/25 via-sky-300/15 to-violet-400/20 border-white/55 text-white backdrop-blur-md shadow-lg'
                        : windowMeta
                        ? 'bg-[#09153f]/95 border-sky-400/35 text-white hover:border-sky-300/70'
                        : 'bg-[#04091d]/92 border-white/[0.08] text-slate-200 hover:border-white/25 hover:bg-[#081236]'
                    }`}
                  >
                    {/* Top Accent Stripe in Host Team's Secondary / Accent Colour */}
                    {hostColors && !isFinalDay && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 top-0 h-1"
                        style={{
                          backgroundColor:
                            hostColors.secondary.toUpperCase() === hostColors.primary.toUpperCase()
                              ? hostColors.accent
                              : hostColors.secondary,
                        }}
                      />
                    )}

                    {/* Top row: Bold Day Number + Opponent Crest / Trophy / Matchday Dot */}
                    <div className="flex items-start justify-between gap-1 w-full">
                      <span
                        style={!isFinalDay && hostColors ? { color: hostText } : undefined}
                        className={`font-display text-lg sm:text-xl font-extrabold leading-none ${
                          isFinalDay ? 'text-[#050a1f]' : !hostColors ? 'text-white' : ''
                        }`}
                      >
                        {cell.day}
                      </span>

                      {isFinalDay ? (
                        <Trophy className="w-4 h-4 text-[#050a1f] shrink-0" />
                      ) : dayEvent?.opponentCode ? (
                        <NationalFlag
                          code={dayEvent.opponentCode}
                          shape="diamond"
                          size="xs"
                        />
                      ) : windowMeta ? (
                        <span
                          title={`Matchday ${windowMeta.matchday} (${windowMeta.totalCount} fixtures)`}
                          className={`w-2 h-2 rounded-full mt-1 ${
                            hasAnyScheduledOnDate
                              ? 'bg-amber-300 animate-pulse'
                              : 'bg-sky-400/80'
                          }`}
                        />
                      ) : null}
                    </div>

                    {/* Bottom row: Home/Away Tag + Host Colour Provenance + Stage Tag */}
                    {dayEvent ? (
                      <div className="space-y-0.5 leading-tight">
                        <div className="flex items-center gap-1">
                          <span
                            style={
                              !isFinalDay && hostColors
                                ? {
                                    backgroundColor: isLightHostPrimary
                                      ? 'rgba(9,16,38,0.12)'
                                      : 'rgba(0,0,0,0.38)',
                                    color: hostText,
                                    borderColor: isLightHostPrimary
                                      ? 'rgba(9,16,38,0.28)'
                                      : 'rgba(255,255,255,0.32)',
                                  }
                                : undefined
                            }
                            className={`px-1.5 py-0.2 rounded text-[9px] font-mono font-extrabold uppercase tracking-wider border ${
                              isFinalDay
                                ? 'bg-[#050a1f]/15 text-[#050a1f] border-[#050a1f]/25'
                                : !hostColors
                                ? 'bg-white/20 text-white border-white/30'
                                : ''
                            }`}
                          >
                            {dayEvent.sideLabel}
                          </span>
                          {dayEvent.scoreLabel && (
                            <span
                              style={!isFinalDay && hostColors ? { color: hostText } : undefined}
                              className={`text-[10px] font-mono font-bold ${
                                isFinalDay ? 'text-[#050a1f]' : !hostColors ? 'text-white' : ''
                              }`}
                            >
                              {dayEvent.scoreLabel}
                            </span>
                          )}
                        </div>
                        <div
                          style={
                            !isFinalDay && hostColors
                              ? { color: hostText, opacity: 0.9 }
                              : undefined
                          }
                          className={`text-[9px] font-mono uppercase truncate ${
                            isFinalDay
                              ? 'text-[#050a1f]/85 font-bold'
                              : !hostColors
                              ? 'text-sky-100/90'
                              : ''
                          }`}
                        >
                          {isAwaySide && dayEvent.homeTeamCode
                            ? `${dayEvent.stageTag} · @${dayEvent.homeTeamCode}`
                            : isHomeSide
                            ? `${dayEvent.stageTag} · HOST`
                            : dayEvent.stageTag}
                        </div>
                      </div>
                    ) : windowMeta ? (
                      <div className="text-[9px] font-mono text-sky-300/90 truncate">
                        MD{windowMeta.matchday} Window
                      </div>
                    ) : (
                      <div className="h-3" />
                    )}

                    {isSelected && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-xl ring-2 ring-white/75"
                      />
                    )}
                  </motion.button>
                );
              })}
            </motion.div>
          </AnimatePresence>

          {/* Bottom Legend */}
          <div
            data-testid="calendar-home-away-legend"
            className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10 text-[10px] font-mono text-slate-300"
          >
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-3 h-3 rounded-sm border border-white/45"
                  style={{ backgroundColor: teamColors.primary }}
                />
                <span className="text-white font-semibold">
                  Home = {activeTeam.code} Primary
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-gradient-to-r from-[#002395] via-[#F36C21] to-[#E42518] border border-white/45" />
                <span className="text-sky-200 font-semibold">
                  Away = Opponent Primary
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-white/25 border border-white/50" />
                <span>Selected Date</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-sky-400" />
                <span>UEFA Matchday Window</span>
              </span>
              <button
                type="button"
                onClick={() => handleSelectMonth('2027-06', '2027-06-13')}
                className="inline-flex items-center gap-1.5 hover:text-[#F5B800] transition-colors cursor-pointer"
              >
                <span className="w-2.5 h-2.5 rounded-sm bg-[#F5B800]" />
                <span>13 Jun 2027 Final</span>
              </button>
            </div>
            <span className="text-sky-300">Click any date to inspect tie &amp; venue</span>
          </div>
        </div>
      </div>

      {/* Full-Width Selected Day Fixture Inspector */}
      <div className="relative z-10 px-5 sm:px-6 py-4 border-t border-white/10">
        <div
          data-testid="calendar-day-inspector"
          className="rounded-xl bg-white/[0.06] border border-white/15 px-4 py-3.5 space-y-2 backdrop-blur-md"
        >
          {selectedDayEvent ? (
            <>
              <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                {(() => {
                  const hostColors = selectedDayEvent.homeTeamId
                    ? getNationalTeamColors(selectedDayEvent.homeTeamId)
                    : null;
                  return (
                    <span
                      style={
                        hostColors
                          ? {
                              backgroundColor: hostColors.primary,
                              color: getAccessibleTextOn(hostColors.primary),
                              borderColor: hostColors.accent,
                            }
                          : undefined
                      }
                      className={`px-2 py-0.5 rounded border font-bold ${
                        !hostColors
                          ? 'bg-[#142878] border-[#F5B800] text-white shadow-sm'
                          : ''
                      }`}
                    >
                      {selectedDayEvent.stageTag} · {selectedDayEvent.sideLabel.toUpperCase()}
                      {selectedDayEvent.homeTeamCode
                        ? ` (HOST: ${selectedDayEvent.homeTeamCode})`
                        : selectedDayEvent.hostCode
                        ? ` (HOST: ${selectedDayEvent.hostCode})`
                        : ''}
                    </span>
                  );
                })()}
                <span
                  className={`font-bold uppercase ${
                    selectedDayEvent.status === 'scheduled'
                      ? 'text-amber-300'
                      : selectedDayEvent.status === 'milestone'
                      ? 'text-[#F5B800]'
                      : 'text-emerald-300'
                  }`}
                >
                  {selectedDayEvent.status === 'scheduled'
                    ? 'Remaining Fixture'
                    : selectedDayEvent.status === 'milestone'
                    ? 'Finals Milestone'
                    : `Result ${selectedDayEvent.scoreLabel ?? ''}`}
                </span>
              </div>

              <div
                className={
                  selectedDayEvent.status === 'finished' &&
                  selectedDayEvent.homeTeamCode &&
                  selectedDayEvent.awayTeamCode &&
                  selectedDayEvent.homeScore !== undefined &&
                  selectedDayEvent.awayScore !== undefined
                    ? 'grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 md:gap-5 pt-0.5'
                    : 'space-y-2 pt-0.5'
                }
              >
                {selectedDayEvent.status === 'finished' &&
                selectedDayEvent.homeTeamCode &&
                selectedDayEvent.awayTeamCode &&
                selectedDayEvent.homeScore !== undefined &&
                selectedDayEvent.awayScore !== undefined ? (
                  <>
                    {/* Left: Match Headline & Venue */}
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {selectedDayEvent.opponentCode ? (
                          <NationalFlag
                            code={selectedDayEvent.opponentCode}
                            shape="diamond"
                            size="sm"
                          />
                        ) : (
                          <span className="relative inline-flex shrink-0 items-center justify-center w-9 h-9">
                            <span className="w-[74%] h-[74%] rotate-45 overflow-hidden border border-white/85 bg-gradient-to-br from-[#F5B800] via-[#d99b00] to-[#b45309] shadow-[0_4px_12px_rgba(0,0,0,0.45)] flex items-center justify-center">
                              <Trophy className="-rotate-45 w-3.5 h-3.5 text-[#050a1f]" />
                            </span>
                          </span>
                        )}
                        <span className="font-bold text-sm sm:text-[15px] text-white leading-snug">
                          {selectedDayEvent.headline}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
                        <MapPin className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                        <span>{selectedDayEvent.venueLabel}</span>
                      </div>
                    </div>

                    {/* Center: UEFA Broadcast RESULT Scorebug */}
                    <div
                      data-testid="calendar-result-scorebug"
                      className="flex flex-col items-center justify-center select-none mx-auto"
                    >
                      <div
                        className="relative z-20 -mb-0.5 px-6 py-0.5 bg-gradient-to-b from-[#232e52] to-[#131b36] border-t border-white/25 text-white text-[9px] font-display font-black tracking-[0.26em] uppercase shadow-sm"
                        style={{
                          clipPath: 'polygon(10px 0%, calc(100% - 10px) 0%, 100% 100%, 0% 100%)',
                        }}
                      >
                        <span
                          aria-hidden="true"
                          className="absolute top-0 left-1/2 -translate-x-1/2 w-2.5 h-[3px] bg-[#E52B2B]"
                          style={{ clipPath: 'polygon(0 0, 100% 0, 50% 100%)' }}
                        />
                        RESULT
                      </div>

                      <div className="relative flex items-center justify-center">
                        <div className="relative z-20 -mr-5 shrink-0 drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)]">
                          <NationalFlag
                            code={selectedDayEvent.homeTeamCode}
                            name={
                              TEAM_BY_ID.get(selectedDayEvent.homeTeamId ?? '')?.name ??
                              selectedDayEvent.homeTeamCode
                            }
                            shape="diamond"
                            size="md"
                          />
                        </div>

                        <div
                          className="relative z-10 h-10 min-w-[146px] sm:min-w-[168px] px-8 flex items-center justify-center shadow-[0_10px_24px_-6px_rgba(0,0,0,0.6)] border-y border-white/80"
                          style={{
                            background:
                              'linear-gradient(120deg, #e7edf5 0%, #ffffff 22%, #dde5f0 42%, #ffffff 58%, #e4ecf6 80%, #d3dce8 100%)',
                            clipPath:
                              'polygon(14px 0%, calc(100% - 14px) 0%, 100% 50%, calc(100% - 14px) 100%, 14px 100%, 0% 50%)',
                          }}
                        >
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 opacity-45"
                            style={{
                              background:
                                'linear-gradient(135deg, transparent 30%, rgba(148,163,184,0.28) 30%, rgba(148,163,184,0.28) 52%, transparent 52%, transparent 72%, rgba(255,255,255,0.75) 72%)',
                            }}
                          />
                          <span className="relative font-display text-xl sm:text-2xl font-black tracking-wider text-[#141d38] tabular-nums leading-none">
                            {selectedDayEvent.homeScore}
                            <span className="mx-2 text-[#334155]">-</span>
                            {selectedDayEvent.awayScore}
                          </span>
                        </div>

                        <div className="relative z-20 -ml-5 shrink-0 drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)]">
                          <NationalFlag
                            code={selectedDayEvent.awayTeamCode}
                            name={
                              TEAM_BY_ID.get(selectedDayEvent.awayTeamId ?? '')?.name ??
                              selectedDayEvent.awayTeamCode
                            }
                            shape="diamond"
                            size="md"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Right: Kickoff Time */}
                    <div className="md:text-right font-mono text-[11px] text-sky-200 shrink-0 pl-11 md:pl-0">
                      {selectedDayEvent.kickoffUtc}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-4">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {selectedDayEvent.opponentCode ? (
                          <NationalFlag
                            code={selectedDayEvent.opponentCode}
                            shape="diamond"
                            size="sm"
                          />
                        ) : (
                          <span className="relative inline-flex shrink-0 items-center justify-center w-9 h-9">
                            <span className="w-[74%] h-[74%] rotate-45 overflow-hidden border border-white/85 bg-gradient-to-br from-[#F5B800] via-[#d99b00] to-[#b45309] shadow-[0_4px_12px_rgba(0,0,0,0.45)] flex items-center justify-center">
                              <Trophy className="-rotate-45 w-3.5 h-3.5 text-[#050a1f]" />
                            </span>
                          </span>
                        )}
                        <span className="font-bold text-sm sm:text-[15px] text-white leading-snug">
                          {selectedDayEvent.headline}
                        </span>
                      </div>
                      <span className="font-mono text-[11px] text-sky-200 shrink-0 pl-11 sm:pl-0">
                        {selectedDayEvent.kickoffUtc}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
                      <MapPin className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                      <span>{selectedDayEvent.venueLabel}</span>
                    </div>
                  </>
                )}
              </div>
            </>
          ) : (
            <div className="text-xs text-slate-300 space-y-1">
              <div className="font-semibold text-white flex items-center gap-1.5">
                <Flag className="w-3.5 h-3.5 text-sky-300" />
                <span>
                  {marchDayQfMatches.length > 0
                    ? `March 2027 Ties on ${selectedDateKey}`
                    : selectedDayWindowInfo
                    ? `Matchday ${selectedDayWindowInfo.matchday} (${selectedDayWindowInfo.totalCount} UEFA fixtures)`
                    : `No ${activeTeam.code} fixture on this date`}
                </span>
              </div>
              <p className="text-[11px] text-slate-300">
                {marchDayQfMatches.length > 0
                  ? marchDayQfMatches
                      .map((m) => {
                        const h = TEAM_BY_ID.get(m.homeTeamId)?.name ?? m.homeTeamId;
                        const a = TEAM_BY_ID.get(m.awayTeamId)?.name ?? m.awayTeamId;
                        return `${h} vs ${a} (Leg ${m.leg} · ${m.kickoffTimeIst} · ${m.venueName})`;
                      })
                      .join(' · ')
                  : teamGroupStageMatches.length > 0
                  ? `${activeTeam.name}'s highlighted group dates: ${teamGroupStageMatches
                      .slice(-2)
                      .map((m) => `${m.stageTag.replace('UNL ', '')} (${m.dateKey.slice(5)})`)
                      .join(' · ')}.`
                  : 'Select any highlighted blue cell to inspect tie details.'}
              </p>
            </div>
          )}
        </div>
      </div>

      <MosaicRibbonBar heightClass="h-1.5" className="relative z-10" />
    </section>
  );
};
