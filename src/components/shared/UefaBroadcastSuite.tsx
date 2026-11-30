import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Award, Maximize2, RefreshCw, ShieldAlert, Trophy, X } from 'lucide-react';
import {
  FixtureMatch,
  GoalEvent,
  InternationalPlayer,
  InternationalStadium,
  LeagueId,
  NationalTeam,
} from '../../types/competition';
import { TEAM_BY_ID } from '../../data/nationalTeams';
import {
  OFFICIAL_TROPHY_IMAGE,
  POTF_TROPHY_IMAGE,
  POTM_TROPHY_IMAGE,
  TEAM_STARTING_XI_PHOTOS,
  TOP_SCORER_TROPHY_IMAGE,
} from '../../data/teamPhotos';
import { getFixtureVenueInfo } from '../../data/matchVenues';
import { getNationalTeamColors } from '../../data/nationalTeamColors';
import { getNationalCaptain } from '../../data/nationalCaptains';
import { getStartingLineup } from '../../data/startingLineups';
import { getCoachNationality } from '../../data/coachNationalities';
import {
  getRefereeAppointmentDossier,
  getSubstitutionForTeam,
} from '../../data/tournamentAnalyticsData';
import { NationalFlag } from './NationalFlag';
import { NationCrest } from './NationCrest';
import { MosaicRibbonBar, NationsLeagueLogo } from './NationsBrand';
import { PersonPortrait } from './PersonPortrait';

const LEAGUE_COLOR_MAP: Record<LeagueId, string> = {
  A: '#E52B2B',
  B: '#2B8CE5',
  C: '#22B14C',
  D: '#F5B800',
};

const CHECKER_BG_STYLE: React.CSSProperties = {
  backgroundColor: '#191f42',
  backgroundImage:
    'linear-gradient(135deg, rgba(255,255,255,0.035) 25%, transparent 25%), linear-gradient(225deg, rgba(255,255,255,0.035) 25%, transparent 25%), linear-gradient(45deg, rgba(255,255,255,0.025) 25%, transparent 25%), linear-gradient(315deg, rgba(255,255,255,0.025) 25%, #191f42 25%)',
  backgroundPosition: '60px 0, 60px 0, 0 0, 0 0',
  backgroundSize: '120px 120px',
};

/**
 * 1. UEFA MATCHDAY GOAL BANNER & STADIUM REPRESENTATION
 */
export const UefaMatchdayScoreBanner: React.FC<{
  fixture: FixtureMatch;
  homeTeam: NationalTeam;
  awayTeam: NationalTeam;
  stadium?: InternationalStadium;
  goalEvents: GoalEvent[];
}> = ({ fixture, homeTeam, awayTeam, stadium, goalEvents }) => {
  const homeGoals = goalEvents.filter((g) => g.teamSide === 'home');
  const awayGoals = goalEvents.filter((g) => g.teamSide === 'away');

  return (
    <motion.div
      key={`banner-${fixture.id}-${fixture.homeScore}-${fixture.awayScore}`}
      initial={{ opacity: 0.7, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      data-testid="uefa-matchday-score-banner"
      className="rounded-xl overflow-hidden border border-sky-400/25 text-white shadow-xl"
      style={CHECKER_BG_STYLE}
    >
      <div className="px-4 py-4 space-y-2.5 bg-gradient-to-r from-[#1d2254]/85 via-[#2c2564]/50 to-[#14255c]/85">
        {/* Top Goalscorers Divider Row */}
        <div className="grid grid-cols-11 items-end gap-2 border-b border-white/35 pb-1.5 text-[10px] sm:text-[11px] font-display font-bold tracking-wide">
          <div className="col-span-5 text-right pr-2 space-y-0.5">
            {homeGoals.length > 0 ? (
              homeGoals.slice(0, 3).map((g, i) => (
                <div key={i} className="truncate uppercase">
                  <span className="text-sky-200 font-mono mr-1">
                    {g.minute.replace("'", '')}
                  </span>
                  {g.playerName.split(' ').slice(-1)[0]}
                  {g.goalType === 'pen' ? ' (P)' : g.goalType === 'og' ? ' (OG)' : ''}
                </div>
              ))
            ) : (
              <div className="text-white/50 font-mono text-[9px] uppercase">
                {homeTeam.code} · {homeTeam.formation}
              </div>
            )}
          </div>
          <div className="col-span-1 text-center font-mono text-[9px] text-amber-300">
            {fixture.status === 'finished' ? 'FT' : 'PRE'}
          </div>
          <div className="col-span-5 text-left pl-2 space-y-0.5">
            {awayGoals.length > 0 ? (
              awayGoals.slice(0, 3).map((g, i) => (
                <div key={i} className="truncate uppercase">
                  {g.playerName.split(' ').slice(-1)[0]}{' '}
                  <span className="text-amber-300 font-mono ml-0.5">
                    {g.minute.replace("'", '')}
                  </span>
                  {g.goalType === 'pen' ? ' (P)' : g.goalType === 'og' ? ' (OG)' : ''}
                </div>
              ))
            ) : (
              <div className="text-white/50 font-mono text-[9px] uppercase">
                {awayTeam.code} · {awayTeam.formation}
              </div>
            )}
          </div>
        </div>

        {/* Center White Chevron Bar with Score Plate & Diamond Flags */}
        <div className="relative flex items-center justify-center px-1">
          <div className="relative z-10 -mr-2.5 shrink-0">
            <NationalFlag code={homeTeam.code} name={homeTeam.name} shape="diamond" size="md" />
          </div>
          <div
            className="flex-1 h-10 bg-gradient-to-b from-[#ffffff] via-[#f1f5f9] to-[#dce4ef] text-[#141c2f] flex items-center justify-between px-4 sm:px-6 shadow-lg"
            style={{
              clipPath:
                'polygon(10px 0%, calc(100% - 10px) 0%, 100% 50%, calc(100% - 10px) 100%, 10px 100%, 0% 50%)',
            }}
          >
            <span className="font-display text-xs sm:text-sm font-black uppercase tracking-wider truncate">
              {homeTeam.name}
            </span>
            <div
              className="mx-2 px-4 h-9 bg-gradient-to-b from-[#7f87a0] to-[#636b84] text-white font-mono tabular-nums text-base sm:text-lg font-extrabold flex items-center justify-center shrink-0 shadow-inner"
              style={{
                clipPath:
                  'polygon(8px 0%, calc(100% - 8px) 0%, 100% 50%, calc(100% - 8px) 100%, 8px 100%, 0% 50%)',
              }}
            >
              {fixture.status === 'finished'
                ? `${fixture.homeScore ?? 0} - ${fixture.awayScore ?? 0}`
                : fixture.kickoffUtc}
            </div>
            <span className="font-display text-xs sm:text-sm font-black uppercase tracking-wider truncate text-right">
              {awayTeam.name}
            </span>
          </div>
          <div className="relative z-10 -ml-2.5 shrink-0">
            <NationalFlag code={awayTeam.code} name={awayTeam.name} shape="diamond" size="md" />
          </div>
        </div>

        {/* Bottom Venue Line */}
        <div className="border-t border-white/30 pt-1.5 text-center font-display text-[11px] font-bold tracking-[0.22em] text-slate-100 uppercase truncate">
          {getFixtureVenueInfo(fixture, stadium).shortLabel}
        </div>
      </div>
    </motion.div>
  );
};

/**
 * 2. LOWER-THIRD COMPACT BROADCAST STATS BAR
 */
export const UefaLowerThirdStatsBar: React.FC<{
  fixture: FixtureMatch;
  homeTeam: NationalTeam;
  awayTeam: NationalTeam;
}> = ({ fixture, homeTeam, awayTeam }) => {
  const stats = fixture.stats;
  const hCorners = stats ? Math.max(2, Math.round(stats.homeShots * 0.42)) : 5;
  const aCorners = stats ? Math.max(1, Math.round(stats.awayShots * 0.38)) : 3;
  const hOnTarget = stats?.homeShotsOnTarget ?? 4;
  const aOnTarget = stats?.awayShotsOnTarget ?? 3;
  const hPoss = stats?.homePossession ?? 52;
  const aPoss = stats?.awayPossession ?? 48;

  const rows = [
    { label: 'CORNERS', h: hCorners, a: aCorners },
    { label: 'ATTEMPTS ON TARGET', h: hOnTarget, a: aOnTarget },
    { label: 'POSSESSION %', h: hPoss, a: aPoss },
  ];

  return (
    <div
      data-testid="uefa-lower-third-stats"
      className="relative rounded-xl overflow-hidden border border-white/15 bg-gradient-to-b from-[#173628] via-[#1b4a33] to-[#113122] px-4 pt-4 pb-3 shadow-lg"
    >
      <div className="flex items-center justify-between mb-1.5 text-[9px] font-mono uppercase tracking-widest text-emerald-200/80">
        <span>TV LOWER-THIRD TELEMETRY</span>
        <span>{fixture.dataOrigin === 'official' ? 'MODEL EST.' : 'SIMULATED'}</span>
      </div>

      <div className="max-w-md mx-auto">
        <div className="bg-[#1b2229]/90 border border-white/15 divide-y divide-white/10">
          {rows.map((r) => (
            <div
              key={r.label}
              className="grid grid-cols-12 items-center px-5 py-1.5 text-white font-display text-xs sm:text-sm font-bold tracking-wider"
            >
              <span className="col-span-2 text-center font-mono tabular-nums">{r.h}</span>
              <span className="col-span-8 text-center text-[11px] sm:text-xs">{r.label}</span>
              <span className="col-span-2 text-center font-mono tabular-nums">{r.a}</span>
            </div>
          ))}
        </div>

        {/* Bottom White Team Plate Flanked by Diamond Flags */}
        <div className="relative flex items-center -mt-1.5">
          <div className="relative z-10 -mr-3 shrink-0">
            <NationalFlag code={homeTeam.code} shape="diamond" size="md" />
          </div>
          <div className="flex-1 h-8 bg-gradient-to-b from-[#ffffff] to-[#e2e8f0] text-[#151e34] flex items-center justify-between px-6 font-display font-black text-sm tracking-wider shadow-md">
            <span>{homeTeam.code}</span>
            <span className="text-[10px] font-mono text-slate-500 uppercase">MATCH STATS</span>
            <span>{awayTeam.code}</span>
          </div>
          <div className="relative z-10 -ml-3 shrink-0">
            <NationalFlag code={awayTeam.code} shape="diamond" size="md" />
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * 3. FULL-TIME FROSTED WHITE DIAMOND MATCH STATS OVERLAY (FULL MATCH INSIGHTS)
 */
export const UefaDiamondStatsOverlay: React.FC<{
  fixture: FixtureMatch;
  homeTeam: NationalTeam;
  awayTeam: NationalTeam;
}> = ({ fixture, homeTeam, awayTeam }) => {
  const [insightsOpen, setInsightsOpen] = useState(false);

  const s = fixture.stats;
  const hPoss = s?.homePossession ?? 51;
  const aPoss = s?.awayPossession ?? 49;
  const hShots = s?.homeShots ?? 12;
  const aShots = s?.awayShots ?? 10;
  const hOnTarget = s?.homeShotsOnTarget ?? 5;
  const aOnTarget = s?.awayShotsOnTarget ?? 4;
  const hPasses = Math.round(310 + hPoss * 4.4);
  const aPasses = Math.round(310 + aPoss * 4.4);
  const hPassComp = Math.round((hPasses * (s?.homePassAcc ?? 86)) / 100);
  const aPassComp = Math.round((aPasses * (s?.awayPassAcc ?? 84)) / 100);
  const hCorners = Math.max(1, Math.round(hShots * 0.42));
  const aCorners = Math.max(1, Math.round(aShots * 0.42));

  const hFouls = 7 + (s?.homeYellowCards ?? 2) * 2 + (s?.homeRedCards ?? 0) * 2 + (hShots % 3);
  const aFouls = 7 + (s?.awayYellowCards ?? 2) * 2 + (s?.awayRedCards ?? 0) * 2 + (aShots % 3);

  const statRows = [
    { label: 'BALL POSSESSION', h: `${hPoss}%`, a: `${aPoss}%` },
    { label: 'ATTEMPTS ON TARGET', h: String(hOnTarget), a: String(aOnTarget) },
    { label: 'TOTAL ATTEMPTS', h: String(hShots), a: String(aShots) },
    { label: 'CORNERS', h: String(hCorners), a: String(aCorners) },
    { label: 'OFFSIDES', h: String((hShots % 3) + 1), a: String(aShots % 3) },
    { label: 'PASSES', h: String(hPasses), a: String(aPasses) },
    { label: '(COMPLETED)', h: `(${hPassComp})`, a: `(${aPassComp})`, sub: true },
    { label: 'FOULS COMMITTED', h: String(hFouls), a: String(aFouls) },
    { label: 'YELLOW CARDS', h: String(s?.homeYellowCards ?? 2), a: String(s?.awayYellowCards ?? 2) },
    { label: 'RED CARDS', h: String(s?.homeRedCards ?? 0), a: String(s?.awayRedCards ?? 0) },
  ];

  const backdropPhoto =
    TEAM_STARTING_XI_PHOTOS[homeTeam.id] ?? TEAM_STARTING_XI_PHOTOS[awayTeam.id];

  const renderDiamondGraphic = (fullscreen = false) => (
    <div
      className={`relative overflow-hidden rounded-2xl border border-white/20 bg-[#0b1024] text-white shadow-2xl ${
        fullscreen ? 'p-6 sm:p-10' : 'p-4 sm:p-5'
      }`}
    >
      {backdropPhoto && (
        <img
          src={backdropPhoto}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
      )}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(25,35,76,0.52), rgba(7,11,26,0.88) 78%)',
        }}
      />

      <div className="relative z-10 flex items-center justify-between text-[10px] font-mono text-sky-200/90 mb-3">
        <span>FULL MATCH INSIGHTS · DIAMOND OVERLAY</span>
        <div className="flex items-center gap-2">
          <span>{fixture.dataOrigin === 'official' ? 'Telemetry: Model Est.' : 'Simulated Telemetry'}</span>
          {!fullscreen && (
            <button
              type="button"
              data-testid="expand-match-insights-btn"
              onClick={() => setInsightsOpen(true)}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/15 hover:bg-white/25 text-white font-semibold cursor-pointer"
            >
              <Maximize2 className="w-3 h-3" />
              <span>Full Screen</span>
            </button>
          )}
        </div>
      </div>

      {/* Centered Giant Cropped White Frosted Diamond Flanked by Overlapping Diamond Flags */}
      <div className={`relative z-10 flex items-center justify-center mx-auto ${fullscreen ? 'max-w-3xl py-4' : 'max-w-lg py-1'}`}>
        <div className={`relative z-20 shrink-0 ${fullscreen ? '-mr-9 sm:-mr-12' : '-mr-6 sm:-mr-8'}`}>
          <NationalFlag
            code={homeTeam.code}
            name={homeTeam.name}
            shape="diamond"
            size={fullscreen ? '2xl' : 'lg'}
          />
        </div>

        <div
          className={`flex-1 bg-gradient-to-b from-white/95 via-[#eff3f9]/95 to-[#dde5f1]/94 text-[#141c36] shadow-[0_18px_46px_rgba(0,0,0,0.6)] border border-white/90 ${
            fullscreen ? 'px-12 sm:px-20 py-7' : 'px-7 sm:px-12 py-4'
          }`}
          style={{
            clipPath: 'polygon(18% 0%, 82% 0%, 100% 50%, 82% 100%, 18% 100%, 0% 50%)',
          }}
        >
          <div className="text-center space-y-0.5 mb-2.5 pb-2 border-b border-slate-300/80">
            <div className="text-[10px] font-display font-black tracking-[0.2em] text-slate-600 uppercase">
              {fixture.status === 'finished' ? 'FULL TIME' : fixture.kickoffUtc}
            </div>
            <div className={`flex items-center justify-center gap-3 font-display font-black text-[#101836] ${fullscreen ? 'text-2xl sm:text-3xl' : 'text-base sm:text-xl'}`}>
              <span className="truncate uppercase">{fullscreen ? homeTeam.name : homeTeam.code}</span>
              <span className="font-mono tabular-nums text-blue-700 shrink-0">
                {fixture.status === 'finished'
                  ? `${fixture.homeScore ?? 0} - ${fixture.awayScore ?? 0}`
                  : 'VS'}
              </span>
              <span className="truncate uppercase">{fullscreen ? awayTeam.name : awayTeam.code}</span>
            </div>
          </div>

          <div className={`${fullscreen ? 'space-y-2 text-xs sm:text-sm' : 'space-y-1 text-[10px] sm:text-[11px]'}`}>
            {statRows.map((r) => (
              <div
                key={r.label}
                className={`grid grid-cols-12 items-center ${
                  r.sub ? 'text-slate-500 text-[9px] sm:text-[10px] -mt-0.5 font-semibold' : 'text-[#121a34] font-extrabold'
                }`}
              >
                <span className="col-span-3 text-right pr-2 font-mono tabular-nums">{r.h}</span>
                <span className="col-span-6 text-center truncate tracking-wide">{r.label}</span>
                <span className="col-span-3 text-left pl-2 font-mono tabular-nums">{r.a}</span>
              </div>
            ))}
          </div>

          <div className="mt-2.5 pt-1.5 border-t border-slate-300/70 text-center font-display text-[10px] font-black tracking-wider text-slate-600">
            UEFA.com
          </div>
        </div>

        <div className={`relative z-20 shrink-0 ${fullscreen ? '-ml-9 sm:-ml-12' : '-ml-6 sm:-ml-8'}`}>
          <NationalFlag
            code={awayTeam.code}
            name={awayTeam.name}
            shape="diamond"
            size={fullscreen ? '2xl' : 'lg'}
          />
        </div>
      </div>
    </div>
  );

  return (
    <div data-testid="uefa-diamond-stats-overlay">
      {renderDiamondGraphic(false)}

      <AnimatePresence>
        {insightsOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            aria-label={`${homeTeam.name} vs ${awayTeam.name} Full Match Insights`}
            className="fixed inset-0 z-50 bg-[#040817]/94 backdrop-blur-lg flex items-center justify-center p-4 sm:p-8 overflow-y-auto"
            onClick={() => setInsightsOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.18 }}
              className="max-w-5xl w-full space-y-3"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between text-white">
                <div className="font-mono text-xs uppercase tracking-[0.2em] text-sky-300">
                  UEFA NATIONS LEAGUE · FULL MATCH INSIGHTS BROADCAST
                </div>
                <button
                  type="button"
                  onClick={() => setInsightsOpen(false)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/20 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                  <span>Close</span>
                </button>
              </div>
              {renderDiamondGraphic(true)}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

/**
 * 4. VERTICAL "RESULT / MATCH STATS" CHEVRON PLATE CARD
 */
export const UefaResultChevronCard: React.FC<{
  fixture: FixtureMatch;
  homeTeam: NationalTeam;
  awayTeam: NationalTeam;
}> = ({ fixture, homeTeam, awayTeam }) => {
  const s = fixture.stats;
  const hPoss = s?.homePossession ?? 50;
  const aPoss = s?.awayPossession ?? 50;
  const hAtt = s?.homeShots ?? 11;
  const aAtt = s?.awayShots ?? 11;
  const hOn = s?.homeShotsOnTarget ?? 4;
  const aOn = s?.awayShotsOnTarget ?? 4;
  const hPass = Math.round(320 + hPoss * 4.2);
  const aPass = Math.round(320 + aPoss * 4.2);
  const hAcc = s?.homePassAcc ?? 86;
  const aAcc = s?.awayPassAcc ?? 85;
  const hDist = (111 + (hPoss - 45) * 0.24).toFixed(2);
  const aDist = (111 + (aPoss - 45) * 0.24).toFixed(2);

  const metrics = [
    { label: 'POSSESSION (%)', h: hPoss, a: aPoss },
    { label: 'TOTAL ATTEMPTS', h: hAtt, a: aAtt },
    { label: 'ATTEMPTS ON TARGET', h: hOn, a: aOn },
    { label: 'PASSES ATTEMPTED', h: hPass, a: aPass },
    { label: 'PASSING ACCURACY (%)', h: hAcc, a: aAcc },
    { label: 'DISTANCE COVERED (KM)', h: hDist, a: aDist },
  ];

  return (
    <div
      data-testid="uefa-result-chevron-card"
      className="rounded-2xl overflow-hidden border border-sky-400/25 text-white p-5 space-y-4 shadow-xl"
      style={CHECKER_BG_STYLE}
    >
      <div className="text-center space-y-0.5">
        <div className="font-display text-3xl font-black tracking-[0.06em] uppercase leading-none">
          RESULT
        </div>
        <div className="font-display text-xs font-extrabold tracking-[0.18em] text-[#F5B800] uppercase">
          MATCH STATS {fixture.dataOrigin === 'official' ? '· MODEL EST.' : '· SIM'}
        </div>
      </div>

      {/* Score Banner Flanked by Diamond Flags */}
      <div className="flex items-center justify-center max-w-[290px] mx-auto">
        <div className="relative z-10 -mr-3 shrink-0">
          <NationalFlag code={homeTeam.code} shape="diamond" size="lg" />
        </div>
        <div className="flex-1 h-12 bg-gradient-to-b from-white to-[#dfe7f2] text-[#151e34] font-mono tabular-nums text-2xl font-black flex items-center justify-center shadow-lg">
          {fixture.status === 'finished'
            ? `${fixture.homeScore ?? 0}-${fixture.awayScore ?? 0}`
            : 'VS'}
        </div>
        <div className="relative z-10 -ml-3 shrink-0">
          <NationalFlag code={awayTeam.code} shape="diamond" size="lg" />
        </div>
      </div>

      {/* 6 Horizontal White Chevron Bars with Diamond Numeric Endcaps */}
      <div className="space-y-2 max-w-sm mx-auto">
        {metrics.map((m) => (
          <div key={m.label} className="relative flex items-center justify-between h-8">
            <div className="relative z-10 w-8 h-8 rotate-45 rounded-[3px] bg-gradient-to-br from-[#949cb4] to-[#747b96] border border-white/70 flex items-center justify-center shadow shrink-0">
              <span className="-rotate-45 font-mono text-[10px] font-extrabold text-white tabular-nums">
                {m.h}
              </span>
            </div>
            <div className="flex-1 -mx-2 h-7 bg-gradient-to-b from-white to-[#e6ecf4] text-[#151e34] flex items-center justify-center font-display text-[10px] sm:text-[11px] font-black tracking-wider uppercase shadow">
              {m.label}
            </div>
            <div className="relative z-10 w-8 h-8 rotate-45 rounded-[3px] bg-gradient-to-br from-[#949cb4] to-[#747b96] border border-white/70 flex items-center justify-center shadow shrink-0">
              <span className="-rotate-45 font-mono text-[10px] font-extrabold text-white tabular-nums">
                {m.a}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="pt-1 flex justify-center">
        <div className="px-3 py-1 rounded-lg bg-[#141935]/90 border border-white/10">
          <NationsLeagueLogo compact inverted />
        </div>
      </div>
    </div>
  );
};

/**
 * 5. FULL MATCH RESULTS CHEVRON SHEET
 */
export const UefaResultsChevronList: React.FC<{
  fixtures: FixtureMatch[];
  matchdayLabel: string;
  onSelectFixture?: (fixtureId: string) => void;
}> = ({ fixtures, matchdayLabel, onSelectFixture }) => {
  const finishedItems = fixtures.slice(0, 12);

  return (
    <div
      data-testid="uefa-results-chevron-sheet"
      className="rounded-2xl overflow-hidden border border-sky-400/25 text-white p-5 space-y-4 shadow-xl"
      style={CHECKER_BG_STYLE}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="font-display text-2xl sm:text-3xl font-black tracking-wider uppercase">
            RESULTS
          </div>
          <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-sky-300">
            {matchdayLabel} · Click any fixture to inspect Match Centre
          </div>
        </div>
        <NationsLeagueLogo compact inverted />
      </div>

      <div className="space-y-2.5">
        {finishedItems.map((fx) => {
          const home = TEAM_BY_ID.get(fx.homeTeamId);
          const away = TEAM_BY_ID.get(fx.awayTeamId);
          if (!home || !away) return null;
          const groupBadgeColor = LEAGUE_COLOR_MAP[fx.league] ?? '#2B8CE5';
          const groupNum = fx.group.slice(1);
          return (
            <button
              key={fx.id}
              type="button"
              onClick={() => onSelectFixture?.(fx.id)}
              className="w-full relative flex items-center group cursor-pointer pt-3"
            >
              {/* Top Group Tag */}
              <div
                className="absolute top-0 left-1/2 -translate-x-1/2 z-20 px-4 py-0.5 text-[9px] font-display font-black tracking-[0.18em] text-white uppercase shadow"
                style={{
                  backgroundColor: groupBadgeColor,
                  clipPath: 'polygon(6px 0%, calc(100% - 6px) 0%, 100% 100%, 0% 100%)',
                }}
              >
                GROUP {groupNum}
              </div>

              <div className="relative z-10 -mr-2.5 shrink-0 transition-transform group-hover:scale-110">
                <NationalFlag code={home.code} shape="diamond" size="sm" />
              </div>

              <div
                className="flex-1 h-9 bg-gradient-to-b from-white via-[#f3f6fb] to-[#dee6f0] text-[#151e34] flex items-center justify-between px-4 sm:px-6 shadow-md group-hover:brightness-105"
                style={{
                  clipPath:
                    'polygon(9px 0%, calc(100% - 9px) 0%, 100% 50%, calc(100% - 9px) 100%, 9px 100%, 0% 50%)',
                }}
              >
                <span className="font-display text-xs sm:text-sm font-black uppercase tracking-wide truncate flex-1 text-left">
                  {home.name}
                </span>
                <span
                  className="mx-2 px-3.5 h-8 bg-gradient-to-b from-[#7d859f] to-[#636b84] text-white font-mono tabular-nums text-sm font-extrabold flex items-center justify-center shrink-0"
                  style={{
                    clipPath:
                      'polygon(7px 0%, calc(100% - 7px) 0%, 100% 50%, calc(100% - 7px) 100%, 7px 100%, 0% 50%)',
                  }}
                >
                  {fx.status === 'finished' ? `${fx.homeScore ?? 0}-${fx.awayScore ?? 0}` : fx.kickoffUtc}
                </span>
                <span className="font-display text-xs sm:text-sm font-black uppercase tracking-wide truncate flex-1 text-right">
                  {away.name}
                </span>
              </div>

              <div className="relative z-10 -ml-2.5 shrink-0 transition-transform group-hover:scale-110">
                <NationalFlag code={away.code} shape="diamond" size="sm" />
              </div>
            </button>
          );
        })}
      </div>

      {/* Bottom League Color Diamond Legend */}
      <div className="flex flex-wrap items-center justify-center gap-4 pt-2 border-t border-white/10 text-[10px] font-display font-bold tracking-wider uppercase">
        {(['A', 'B', 'C', 'D'] as LeagueId[]).map((lg) => (
          <span key={lg} className="inline-flex items-center gap-1.5">
            <span style={{ color: LEAGUE_COLOR_MAP[lg] }}>LEAGUE</span>
            <span
              className="w-4 h-4 rotate-45 inline-flex items-center justify-center text-white text-[9px] font-black"
              style={{ backgroundColor: LEAGUE_COLOR_MAP[lg] }}
            >
              <span className="-rotate-45">{lg}</span>
            </span>
          </span>
        ))}
      </div>
    </div>
  );
};

/**
 * 6. UEFA SUBSTITUTION LOWER-THIRD BROADCAST GRAPHIC
 */
export const UefaSubstitutionBar: React.FC<{
  team: NationalTeam;
  minute?: string;
  onSwapSub?: () => void;
  subIndex?: number;
}> = ({ team, minute = "64'", onSwapSub, subIndex = 0 }) => {
  const baseSub = getSubstitutionForTeam(team.id, minute);
  const xi = getStartingLineup(team.id)?.xi ?? [];
  const offRaw = subIndex > 0 && xi.length > 0 ? xi[(7 + subIndex) % xi.length] : null;
  const onRaw = subIndex > 0 && xi.length > 0 ? xi[(9 + subIndex) % xi.length] : null;
  const cleanUpper = (raw: string) => raw.split('/')[0].trim().split(' ').slice(-1)[0].toUpperCase();
  const sub =
    subIndex > 0 && offRaw && onRaw
      ? {
          onNumber: 18 + (subIndex % 5),
          playerOn: cleanUpper(onRaw),
          offNumber: 6 + (subIndex % 6),
          playerOff: cleanUpper(offRaw),
        }
      : {
          onNumber: baseSub.playerOnNumber,
          playerOn: baseSub.playerOnName,
          offNumber: baseSub.playerOffNumber,
          playerOff: baseSub.playerOffName,
        };

  return (
    <div data-testid="uefa-substitution-bar" className="space-y-1.5">
      <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 dark:text-slate-400">
        <span>SUBSTITUTION BROADCAST BAR · {minute} (SIM)</span>
        {onSwapSub && (
          <button
            type="button"
            onClick={onSwapSub}
            className="inline-flex items-center gap-1 text-blue-600 dark:text-sky-300 hover:underline cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Cycle Sub</span>
          </button>
        )}
      </div>

      <div className="relative flex items-center select-none">
        <div className="relative z-10 -mr-2.5 shrink-0">
          <NationalFlag code={team.code} shape="diamond" size="md" />
        </div>

        <div className="flex-1 flex flex-col overflow-hidden shadow-lg border border-slate-300/60 dark:border-white/20">
          <div className="h-6 bg-gradient-to-b from-[#d9dfe9] to-[#bfc8d8] text-[#111834] flex items-center justify-center gap-2 px-6 font-display text-xs sm:text-sm font-black tracking-wider uppercase">
            <span className="font-mono text-emerald-700">{sub.onNumber}</span>
            <span className="truncate">{sub.playerOn}</span>
          </div>
          <div className="h-6 bg-gradient-to-b from-[#232f54] to-[#171f3a] text-white flex items-center justify-center gap-2 px-6 font-display text-xs sm:text-sm font-bold tracking-wider uppercase">
            <span className="font-mono text-rose-300">{sub.offNumber}</span>
            <span className="truncate">{sub.playerOff}</span>
          </div>
        </div>

        {/* Right Split Green/Red Diamond Arrow Indicator */}
        <div className="relative z-10 -ml-2.5 w-10 h-10 rotate-45 overflow-hidden border-2 border-white shadow-md shrink-0">
          <div className="w-full h-1/2 bg-[#00e600]" />
          <div className="w-full h-1/2 bg-[#ef1c1c]" />
        </div>
      </div>
    </div>
  );
};

/**
 * 7. UEFA MATCH OFFICIALS & REFEREE BROADCAST PLATE
 */
export const UefaRefereeBroadcastPlate: React.FC<{
  refereeName: string;
  fixture?: FixtureMatch;
  stadium?: InternationalStadium;
}> = ({ refereeName, fixture, stadium }) => {
  const dossier = getRefereeAppointmentDossier(refereeName);
  const venueCity = fixture ? getFixtureVenueInfo(fixture, stadium).venueCity : stadium?.city;

  return (
    <motion.div
      key={`ref-plate-${dossier.name}`}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      data-testid="uefa-referee-plate"
      className="rounded-xl overflow-hidden border border-sky-400/25 text-white p-4 sm:p-5 space-y-4 shadow-xl"
      style={CHECKER_BG_STYLE}
    >
      {/* Broadcast Lower-Third Trapezoid Banner (UEFA TV Graphics Style) */}
      <div className="max-w-2xl mx-auto select-none">
        <div
          className="h-9 bg-gradient-to-b from-white via-[#f1f5fa] to-[#dce4ef] text-[#111936] flex items-center justify-center gap-2.5 px-6 shadow-md"
          style={{
            clipPath: 'polygon(2.5% 0%, 97.5% 0%, 100% 100%, 0% 100%)',
          }}
        >
          <NationalFlag code={dossier.associationCode} shape="diamond" size="xs" />
          <span className="font-display text-sm sm:text-base tracking-wide uppercase truncate">
            <span className="font-semibold">REFEREE: </span>
            <strong className="font-black">
              {dossier.name.toUpperCase()} ({dossier.associationCode})
            </strong>
          </span>
        </div>

        <div
          className="bg-gradient-to-b from-[#2f3649]/95 via-[#222838]/95 to-[#161c2b]/95 border-t border-white/25 text-white py-2 px-6 text-center shadow-lg space-y-0.5"
          style={{
            clipPath: 'polygon(0% 0%, 100% 0%, 97% 100%, 3% 100%)',
          }}
        >
          <div className="font-display text-xs sm:text-sm font-bold tracking-[0.14em] uppercase">
            MATCH OFFICIALS
          </div>
          <div className="font-display text-[11px] font-black tracking-[0.2em] uppercase text-sky-100">
            UEFA NATIONS LEAGUE
          </div>
        </div>
      </div>

      {/* Supporting Match Official Crew & VAR Dossier */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px]">
        <div className="rounded-lg bg-white/8 border border-white/10 p-2">
          <div className="text-[9px] font-mono text-slate-300 uppercase">Assistant 1 (Sim)</div>
          <div className="font-semibold text-white truncate">{dossier.assistantOne}</div>
        </div>
        <div className="rounded-lg bg-white/8 border border-white/10 p-2">
          <div className="text-[9px] font-mono text-slate-300 uppercase">Assistant 2 (Sim)</div>
          <div className="font-semibold text-white truncate">{dossier.assistantTwo}</div>
        </div>
        <div className="rounded-lg bg-white/8 border border-white/10 p-2">
          <div className="text-[9px] font-mono text-slate-300 uppercase">4th Official (Sim)</div>
          <div className="font-semibold text-white truncate">{dossier.fourthOfficial}</div>
        </div>
        <div className="rounded-lg bg-white/8 border border-white/10 p-2">
          <div className="text-[9px] font-mono text-slate-300 uppercase">VAR Hub (Sim)</div>
          <div className="font-semibold text-sky-200 truncate">{dossier.varOfficial}</div>
        </div>
        <div className="rounded-lg bg-white/8 border border-white/10 p-2 col-span-2 sm:col-span-1">
          <div className="text-[9px] font-mono text-slate-300 uppercase">AVAR (Sim)</div>
          <div className="font-semibold text-slate-100 truncate">{dossier.avarOfficial}</div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-slate-300 pt-1 border-t border-white/10">
        <span className="inline-flex items-center gap-1.5">
          <ShieldAlert className="w-3.5 h-3.5 text-[#F5B800]" />
          <span>{dossier.tierLabel} · {dossier.varInterventionNote}</span>
        </span>
        <span>
          Cards/M: {dossier.avgCardsPerMatch} · Pens Rate: {dossier.penaltiesAwardedRate}
          {venueCity ? ` · ${venueCity}` : ''}
        </span>
      </div>
    </motion.div>
  );
};

/**
 * 8. STARTING XI BROADCAST CARD & FULL-SCREEN ELITE XI MODAL
 */
const BROADCAST_FORMATION_XY: Record<string, Array<{ x: number; y: number }>> = {
  '4-3-3': [
    { x: 50, y: 86 },
    { x: 16, y: 69 },
    { x: 38, y: 71 },
    { x: 62, y: 71 },
    { x: 84, y: 69 },
    { x: 26, y: 50 },
    { x: 50, y: 55 },
    { x: 74, y: 50 },
    { x: 20, y: 24 },
    { x: 50, y: 20 },
    { x: 80, y: 24 },
  ],
  '4-2-3-1': [
    { x: 50, y: 86 },
    { x: 16, y: 69 },
    { x: 38, y: 71 },
    { x: 62, y: 71 },
    { x: 84, y: 69 },
    { x: 36, y: 54 },
    { x: 64, y: 54 },
    { x: 20, y: 34 },
    { x: 50, y: 36 },
    { x: 80, y: 34 },
    { x: 50, y: 17 },
  ],
  '3-5-2': [
    { x: 50, y: 86 },
    { x: 24, y: 70 },
    { x: 50, y: 72 },
    { x: 76, y: 70 },
    { x: 14, y: 50 },
    { x: 34, y: 49 },
    { x: 50, y: 55 },
    { x: 66, y: 49 },
    { x: 86, y: 50 },
    { x: 35, y: 22 },
    { x: 65, y: 22 },
  ],
  '4-1-4-1': [
    { x: 50, y: 86 },
    { x: 16, y: 69 },
    { x: 38, y: 71 },
    { x: 62, y: 71 },
    { x: 84, y: 69 },
    { x: 50, y: 56 },
    { x: 16, y: 38 },
    { x: 37, y: 41 },
    { x: 63, y: 41 },
    { x: 84, y: 38 },
    { x: 50, y: 17 },
  ],
  '5-4-1': [
    { x: 50, y: 86 },
    { x: 12, y: 65 },
    { x: 31, y: 72 },
    { x: 50, y: 74 },
    { x: 69, y: 72 },
    { x: 88, y: 65 },
    { x: 18, y: 43 },
    { x: 39, y: 46 },
    { x: 61, y: 46 },
    { x: 82, y: 43 },
    { x: 50, y: 17 },
  ],
  '4-4-2': [
    { x: 50, y: 86 },
    { x: 16, y: 69 },
    { x: 38, y: 71 },
    { x: 62, y: 71 },
    { x: 84, y: 69 },
    { x: 18, y: 44 },
    { x: 39, y: 47 },
    { x: 61, y: 47 },
    { x: 82, y: 44 },
    { x: 37, y: 20 },
    { x: 63, y: 20 },
  ],
};

function getBroadcastXiSlots(
  team: NationalTeam,
  formationOverride?: string
): Array<{ num: number; fullName: string; shortName: string; isCap: boolean; hasYellow: boolean; x: number; y: number }> {
  const verified = getStartingLineup(team.id);
  const captain = getNationalCaptain(team.id)?.captain ?? team.captain;
  const captainSurname = captain.split(' ').slice(-1)[0].toLowerCase();
  const fmt = formationOverride ?? verified?.formation ?? team.formation;
  const coords = BROADCAST_FORMATION_XY[fmt] ?? BROADCAST_FORMATION_XY['4-3-3'];
  const rawNames =
    verified?.xi ??
    Array.from({ length: 11 }).map((_, idx) => `${team.code} Starter #${idx + 1}`);
  const hasMatchingCaptain =
    captainSurname.length > 1 &&
    rawNames.some((n) => n.toLowerCase().includes(captainSurname));
  const jerseyNumbers = [1, 2, 4, 5, 3, 6, 8, 10, 7, 9, 11];

  return coords.map((pt, i) => {
    const raw = (rawNames[i] ?? `${team.code} #${i + 1}`).split('/')[0].trim();
    const isCap = hasMatchingCaptain
      ? raw.toLowerCase().includes(captainSurname)
      : i === 3;
    const parts = raw.split(' ');
    const shortName = parts[parts.length - 1].toUpperCase();
    return {
      num: jerseyNumbers[i] ?? i + 1,
      fullName: raw.toUpperCase(),
      shortName,
      isCap,
      hasYellow: i === 2 || i === 6,
      x: pt.x,
      y: pt.y,
    };
  });
}

export const UefaStartingXiBroadcast: React.FC<{
  team: NationalTeam;
  formationOverride?: string;
  onOpenFullscreen?: () => void;
  isFullscreen?: boolean;
}> = ({ team, formationOverride, onOpenFullscreen, isFullscreen = false }) => {
  const slots = getBroadcastXiSlots(team, formationOverride);
  const tc = getNationalTeamColors(team.id);
  const photo = TEAM_STARTING_XI_PHOTOS[team.id];
  const spotlightIdx = slots.length - 2; // Key attacker spotlight circle

  return (
    <div
      data-testid={isFullscreen ? 'uefa-starting-xi-fullscreen' : 'uefa-starting-xi-broadcast'}
      className="relative rounded-2xl overflow-hidden border border-sky-400/25 bg-[#0c1428] text-white shadow-2xl"
    >
      {photo && (
        <img
          src={photo}
          alt={`${team.name} stadium squad`}
          className="absolute inset-0 w-full h-full object-cover opacity-55"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-r from-white/5 via-[#0e1938]/55 to-[#060c1f]/90" />

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 min-h-[360px]">
        {/* Angled Frosted Light Broadcast Panel (Squad + Pitch) */}
        <div
          className="lg:col-span-9 grid grid-cols-1 md:grid-cols-12 bg-gradient-to-br from-[#f8fafc]/95 via-[#e9eff8]/94 to-[#d6e0ee]/92 text-[#121c38] pr-4 lg:pr-14"
          style={{
            clipPath: 'polygon(0% 0%, 100% 0%, 91% 100%, 0% 100%)',
          }}
        >
          {/* Left Roster Column */}
          <div className="md:col-span-5 p-4 sm:p-5 flex flex-col justify-between border-b md:border-b-0 md:border-r border-slate-300/60">
            <div>
              <div className="flex items-center justify-between border-b border-slate-300 pb-2 mb-2.5">
                <div className="font-display text-lg font-black tracking-[0.06em] uppercase text-[#0f172a]">
                  {team.name}
                </div>
                <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-900/10 text-slate-700">
                  {formationOverride ?? getStartingLineup(team.id)?.formation ?? team.formation}
                </span>
              </div>

              <div className="space-y-1">
                {slots.map((s) => (
                  <div
                    key={`${s.num}-${s.fullName}`}
                    className="flex items-center justify-between text-[11px] font-display font-bold tracking-wide"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-[10px] w-4 text-right text-slate-600 shrink-0 font-bold">
                        {s.num}
                      </span>
                      <span className="truncate">{s.fullName}</span>
                      {s.isCap && (
                        <span className="px-1 py-0 bg-slate-900 text-white text-[8px] font-mono rounded-sm">
                          C
                        </span>
                      )}
                    </div>
                    {s.hasYellow && (
                      <span className="w-2.5 h-3.5 bg-amber-400 border border-amber-600 rounded-[1px] shrink-0" />
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-3 mt-3 border-t border-slate-300 flex items-center justify-between text-[10px]">
              <div className="min-w-0">
                <div className="font-mono uppercase text-slate-500 font-bold">HEAD COACH</div>
                {(() => {
                  const coachNat = getCoachNationality(team.id, team.code, team.name);
                  return (
                    <div className="flex items-center gap-1.5 min-w-0">
                      <NationalFlag code={coachNat.code} name={coachNat.country} shape="rect" size="xs" />
                      <span className="font-display font-extrabold text-[#121c38] uppercase truncate">
                        {team.manager}
                      </span>
                    </div>
                  );
                })()}
              </div>
              <span className="font-display font-black text-[10px] text-slate-500">UEFA.com</span>
            </div>
          </div>

          {/* Center Translucent Pitch Diagram with Kits, Spotlight Ring & Captain Diamond */}
          <div className="md:col-span-7 relative p-3 sm:p-4 flex items-center justify-center">
            <svg
              viewBox="0 0 100 100"
              className={`w-full ${isFullscreen ? 'max-w-lg max-h-[520px]' : 'max-w-[330px] h-auto'}`}
              role="img"
              aria-label={`${team.name} Starting XI Pitch Broadcast`}
            >
              <rect
                x="4"
                y="4"
                width="92"
                height="92"
                fill="rgba(22, 118, 66, 0.08)"
                stroke="rgba(18,28,56,0.34)"
                strokeWidth="0.7"
              />
              <rect x="26" y="4" width="48" height="14" fill="none" stroke="rgba(18,28,56,0.3)" strokeWidth="0.6" />
              <rect x="26" y="82" width="48" height="14" fill="none" stroke="rgba(18,28,56,0.3)" strokeWidth="0.6" />
              <line x1="4" y1="50" x2="96" y2="50" stroke="rgba(18,28,56,0.28)" strokeWidth="0.6" />
              <circle cx="50" cy="50" r="10" fill="none" stroke="rgba(18,28,56,0.28)" strokeWidth="0.6" />

              {slots.map((s, idx) => {
                const isGk = idx === 0;
                const isSpotlight = idx === spotlightIdx;
                const shirtColor = isGk ? '#159947' : tc.primary;
                const shirtStroke = isGk ? '#FFFFFF' : tc.accent;
                return (
                  <g key={s.num} transform={`translate(${s.x}, ${s.y})`}>
                    {isSpotlight && (
                      <circle
                        cx="0"
                        cy="0.5"
                        r="11.5"
                        fill="rgba(255,255,255,0.25)"
                        stroke="rgba(18,28,56,0.32)"
                        strokeWidth="0.6"
                      />
                    )}
                    <path
                      d="M -4.5,-4 L -2.2,-5 L 2.2,-5 L 4.5,-4 L 6,-1.5 L 4,0 L 3.4,-1 L 3.4,4.5 L -3.4,4.5 L -3.4,-1 L -4,0 L -6,-1.5 Z"
                      fill={shirtColor}
                      stroke={shirtStroke}
                      strokeWidth="0.55"
                    />
                    <text
                      x="0"
                      y="1.6"
                      textAnchor="middle"
                      fill="#FFFFFF"
                      fontSize="3.6"
                      fontWeight="800"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {s.num}
                    </text>
                    {s.isCap && (
                      <g transform="translate(5.5, 2.2)">
                        <rect
                          x="-1.6"
                          y="-1.6"
                          width="3.2"
                          height="3.2"
                          transform="rotate(45)"
                          fill="#0F172A"
                          stroke="#FFFFFF"
                          strokeWidth="0.35"
                        />
                        <text x="0" y="0.95" textAnchor="middle" fill="#FFFFFF" fontSize="2.2" fontWeight="900">
                          C
                        </text>
                      </g>
                    )}
                    <text
                      x="0"
                      y="8.4"
                      textAnchor="middle"
                      fill="#101836"
                      fontSize="3.1"
                      fontWeight="900"
                      fontFamily="sans-serif"
                    >
                      {s.shortName}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Right Nation Wing with Piercing Giant Diamond Flag & Fullscreen Trigger */}
        <div className="lg:col-span-3 relative flex flex-col items-center justify-between p-4 text-center">
          <div className="relative z-10 w-full flex justify-end">
            {onOpenFullscreen && !isFullscreen && (
              <button
                type="button"
                data-testid="open-fullscreen-xi-btn"
                onClick={onOpenFullscreen}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/95 hover:bg-white text-slate-950 font-bold text-[11px] shadow-lg cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5 text-blue-700" />
                <span>Full Screen Elite XI</span>
              </button>
            )}
          </div>

          <div className="relative z-10 flex flex-col items-center gap-3 my-auto py-4 lg:-ml-8">
            <NationalFlag
              code={team.code}
              name={team.name}
              shape="diamond"
              size={isFullscreen ? '3xl' : '2xl'}
              neonColor={tc.accent}
            />
            <div className="font-display text-lg font-black uppercase tracking-wider text-white drop-shadow">
              {team.code} XI
            </div>
          </div>

          <div className="relative z-10">
            <NationsLeagueLogo compact inverted />
          </div>
        </div>
      </div>
    </div>
  );
};

export const EliteXiFullscreenModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  team: NationalTeam;
  formationOverride?: string;
}> = ({ isOpen, onClose, team, formationOverride }) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${team.name} Full Screen Elite XI Broadcast`}
        data-testid="elite-xi-fullscreen-modal"
        className="fixed inset-0 z-50 bg-[#04091a]/95 backdrop-blur-lg flex flex-col justify-center p-4 sm:p-8 overflow-y-auto"
      >
        <div className="max-w-6xl w-full mx-auto space-y-4">
          <div className="flex items-center justify-between text-white">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-sky-300">
                FULL SCREEN ELITE XI PRESENTATION
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-black uppercase">
                {team.name} · Official Formation &amp; Lineup Board
              </h2>
            </div>
            <button
              type="button"
              data-testid="close-fullscreen-xi-btn"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold cursor-pointer border border-white/20"
            >
              <X className="w-4 h-4" />
              <span>Exit Full Screen</span>
            </button>
          </div>

          <UefaStartingXiBroadcast
            team={team}
            formationOverride={formationOverride}
            isFullscreen
          />
        </div>
      </div>
    </AnimatePresence>
  );
};

/**
 * 9. TOP SCORER BROADCAST POSTER REPRESENTATION (2026/27 GOLDEN BOOT)
 */
export const UefaTopScorerPoster: React.FC<{
  scorers: InternationalPlayer[];
  onSelectNation: (teamId: string) => void;
}> = ({ scorers, onSelectNation }) => {
  const [featuredIdx, setFeaturedIdx] = useState(0);
  if (scorers.length === 0) return null;

  const featured = scorers[featuredIdx] ?? scorers[0];
  const others = scorers.slice(0, 6).filter((p) => p.id !== featured.id).slice(0, 5);
  const featuredColors = getNationalTeamColors(featured.teamId);

  return (
    <div
      data-testid="uefa-top-scorer-poster"
      className="relative rounded-2xl overflow-hidden border border-sky-400/25 text-white shadow-2xl"
      style={CHECKER_BG_STYLE}
    >
      <div className="p-5 sm:p-7 space-y-5 bg-gradient-to-br from-[#192050]/80 via-transparent to-[#0d274e]/75">
        {/* Header Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <NationsLeagueLogo compact inverted />
            <div>
              <div className="font-display text-3xl sm:text-4xl font-black tracking-tight uppercase leading-none">
                TOP SCORER
              </div>
              <div className="font-display text-sm font-bold tracking-[0.18em] text-[#F5B800] uppercase">
                SEASON 2026/27 · OFFICIAL LEAGUE PHASE
              </div>
            </div>
          </div>
          <span className="text-[10px] font-mono px-2.5 py-1 rounded bg-white/10 border border-white/15 text-sky-200">
            Click any contender to spotlight
          </span>
        </div>

        {/* Left Chasing Stack + Right Featured Leader Card */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {others.map((p) => {
              const leagueColor = LEAGUE_COLOR_MAP[p.league] ?? '#E52B2B';
              const goals = p.cycle2026Goals ?? p.unlGoals;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    const idx = scorers.findIndex((s) => s.id === p.id);
                    if (idx >= 0) setFeaturedIdx(idx);
                  }}
                  className="group relative rounded-xl bg-white/10 hover:bg-white/16 border border-white/20 p-3 flex items-center gap-3 text-left transition-all cursor-pointer"
                >
                  <div className="relative shrink-0">
                    <PersonPortrait name={p.name} teamId={p.teamId} size="sm" />
                    <div className="absolute -top-1.5 -left-1.5">
                      <NationalFlag code={p.teamCode} shape="diamond" size="xs" />
                    </div>
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="font-display text-xs font-black uppercase tracking-wide text-white truncate">
                      {p.name}
                    </div>
                    <div
                      className="inline-block px-2 py-0.5 text-[9px] font-display font-extrabold uppercase tracking-wider text-white rounded-sm"
                      style={{ backgroundColor: leagueColor }}
                    >
                      {p.teamName}
                    </div>
                  </div>
                  <div className="font-display text-2xl font-black text-[#F5B800] tabular-nums shrink-0 pr-1">
                    {goals}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Featured #1 Spotlight */}
          <motion.div
            key={featured.id}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.22 }}
            className="lg:col-span-5 rounded-2xl bg-gradient-to-b from-white/16 to-white/6 border border-white/25 p-5 flex flex-col items-center text-center gap-3 shadow-2xl"
          >
            <div className="relative">
              <div
                className="p-2 rounded-2xl"
                style={{ boxShadow: `0 0 36px ${featuredColors.accent}66` }}
              >
                <PersonPortrait name={featured.name} teamId={featured.teamId} size="lg" />
              </div>
              <div className="absolute -bottom-2 -right-2">
                <NationalFlag code={featured.teamCode} shape="diamond" size="md" />
              </div>
            </div>

            <div>
              <div className="font-display text-2xl font-black uppercase tracking-wider text-white">
                {featured.name}
              </div>
              <button
                type="button"
                onClick={() => onSelectNation(featured.teamId)}
                className="mt-1 inline-block px-3 py-0.5 rounded-sm bg-[#E52B2B] hover:brightness-110 font-display text-xs font-extrabold uppercase tracking-widest text-white cursor-pointer"
              >
                {featured.teamName}
              </button>
            </div>

            <div className="flex items-center gap-4 pt-1">
              <div className="flex items-baseline gap-2">
                <span className="font-display text-5xl font-black text-[#F5B800] tabular-nums">
                  {featured.cycle2026Goals ?? featured.unlGoals}
                </span>
                <span className="font-mono text-xs uppercase tracking-widest text-sky-200">
                  GOALS {featured.hatTrickNote ? '· HAT-TRICK' : ''}
                </span>
              </div>
              <div
                className="w-16 h-20 rounded-xl overflow-hidden border border-amber-300/60 bg-[#0b132b] shadow-[0_6px_18px_rgba(245,184,0,0.35)] shrink-0"
                title="Official Golden Top Scorer Trophy (Alipay+)"
              >
                <img
                  src={TOP_SCORER_TROPHY_IMAGE}
                  alt="UEFA Nations League Top Scorer Trophy"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center"
                />
              </div>
            </div>
          </motion.div>
        </div>
      </div>
      <MosaicRibbonBar heightClass="h-2.5" />
    </div>
  );
};

/**
 * 10. PLAYER OF THE MATCH STATS & STERLING TROPHY CARD
 */
export const UefaPlayerOfTheMatchCard: React.FC<{
  playerName: string;
  team: NationalTeam;
  opponentName?: string;
  scoreLine?: string;
  goalsCount?: number;
  assistsCount?: number;
  matchRating?: string;
  keyPasses?: number;
  distanceKm?: string;
  passAccPct?: number;
  shotsOnTarget?: number;
  highlightNote?: string;
  onSelectNation?: (teamId: string) => void;
}> = ({
  playerName,
  team,
  opponentName,
  scoreLine,
  goalsCount = 1,
  assistsCount = 1,
  matchRating = '8.9',
  keyPasses = 4,
  distanceKm = '11.4',
  passAccPct = 91,
  shotsOnTarget = 3,
  highlightNote = 'Match-defining final-third creativity & decisive chance conversion',
  onSelectNation,
}) => {
  const [fullViewOpen, setFullViewOpen] = useState(false);
  const tc = getNationalTeamColors(team.id);

  useEffect(() => {
    if (!fullViewOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFullViewOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fullViewOpen]);

  const renderCardContent = (fullscreen = false) => (
    <div
      className={`space-y-4 bg-gradient-to-br from-[#141f48]/90 via-[#1b2452]/75 to-[#0b132b]/92 ${
        fullscreen ? 'p-6 sm:p-8' : 'p-4 sm:p-5'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-2.5">
        <div className="inline-flex items-center gap-2 text-xs font-display font-black uppercase tracking-[0.16em] text-[#F5B800]">
          <Award className="w-4 h-4" />
          <NationalFlag code={team.code} shape="rect" size="xs" />
          <span>Official UEFA NATIONS LEAGUE · PLAYER OF THE MATCH</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[9px] px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/30 text-amber-200 uppercase">
            SIMULATED POTM STATS
          </span>
          {!fullscreen && (
            <button
              type="button"
              data-testid="expand-potm-btn"
              onClick={() => setFullViewOpen(true)}
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-white/15 hover:bg-white/25 text-white text-[10px] font-mono font-semibold cursor-pointer transition-colors"
            >
              <Maximize2 className="w-3 h-3" />
              <span>Full View</span>
            </button>
          )}
        </div>
      </div>

      <div className={`grid grid-cols-1 md:grid-cols-12 items-center ${fullscreen ? 'gap-6 py-2' : 'gap-4'}`}>
        {/* Left: Portrait + Nation Flag + Identity */}
        <div className="md:col-span-5 flex items-center gap-4">
          <div className="relative shrink-0">
            <div
              className="p-1 rounded-2xl border border-amber-300/40"
              style={{ boxShadow: `0 0 24px ${tc.accent}55` }}
            >
              <PersonPortrait name={playerName} teamId={team.id} size={fullscreen ? 'lg' : 'md'} />
            </div>
            <div className="absolute -bottom-2 -right-2 w-9 h-9 rounded-xl bg-[#0b132b] border border-amber-300/50 flex items-center justify-center p-1 shadow-lg">
              <NationCrest code={team.code} name={team.name} size="xs" neonColor={tc.accent} neonIntensity="vivid" />
            </div>
          </div>

          <div className="min-w-0 space-y-1.5">
            <div className={`font-display font-black uppercase tracking-wide text-white truncate ${fullscreen ? 'text-2xl sm:text-3xl' : 'text-xl'}`}>
              {playerName}
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <NationalFlag code={team.code} shape="rect" size="xs" />
              {onSelectNation ? (
                <button
                  type="button"
                  onClick={() => {
                    setFullViewOpen(false);
                    onSelectNation(team.id);
                  }}
                  className="font-bold text-sky-300 hover:underline cursor-pointer"
                >
                  {team.name}
                </button>
              ) : (
                <span className="font-bold text-sky-300">{team.name}</span>
              )}
              {opponentName && scoreLine && (
                <span className="font-mono text-slate-300">
                  · {scoreLine} vs {opponentName}
                </span>
              )}
            </div>
            <p className={`text-slate-300 leading-snug ${fullscreen ? 'text-sm' : 'text-[11px] line-clamp-2'}`}>
              {highlightNote}
            </p>
          </div>
        </div>

        {/* Center: 6 Match Stats */}
        <div className="md:col-span-5 grid grid-cols-3 gap-2.5 font-mono tabular-nums text-center">
          {[
            { label: 'RATING', val: matchRating, color: 'text-[#F5B800]' },
            { label: 'GOALS / AST', val: `${goalsCount}G · ${assistsCount}A`, color: 'text-[#2FC85D]' },
            { label: 'SHOTS OT', val: String(shotsOnTarget), color: 'text-white' },
            { label: 'KEY PASSES', val: String(keyPasses), color: 'text-sky-300' },
            { label: 'PASS ACC', val: `${passAccPct}%`, color: 'text-white' },
            { label: 'DISTANCE', val: `${distanceKm} km`, color: 'text-sky-200' },
          ].map((st) => (
            <div
              key={st.label}
              className={`rounded-lg bg-white/8 border border-white/12 ${fullscreen ? 'px-3 py-3' : 'px-2 py-2'}`}
            >
              <div className="text-[9px] text-slate-300 uppercase tracking-wider">
                {st.label}
              </div>
              <div className={`font-extrabold mt-0.5 ${fullscreen ? 'text-base sm:text-lg' : 'text-xs sm:text-sm'} ${st.color}`}>
                {st.val}
              </div>
            </div>
          ))}
        </div>

        {/* Right: Official UEFA Nations League Player of the Match Prism Trophy */}
        <div className="md:col-span-2 flex flex-col items-center justify-center rounded-xl bg-gradient-to-b from-amber-500/18 via-sky-500/10 to-white/5 border border-amber-400/35 p-3 text-center">
          <div className={`${fullscreen ? 'w-20 h-28' : 'w-14 h-20'} rounded-xl overflow-hidden border border-amber-300/45 shadow-[0_6px_18px_rgba(245,184,0,0.4)] bg-[#0b132b]`}>
            <img
              src={POTM_TROPHY_IMAGE}
              alt="UEFA Nations League Player of the Match Trophy"
              className="w-full h-full object-cover object-center"
            />
          </div>
          <div className="mt-1.5 inline-flex items-center gap-1 text-[9px] font-mono font-bold uppercase text-amber-300">
            <Trophy className="w-2.5 h-2.5" />
            <span>POTM Award</span>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <motion.div
        key={`potm-${playerName}-${team.id}`}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        data-testid="uefa-potm-trophy-card"
        className="relative rounded-2xl overflow-hidden border border-amber-400/35 text-white shadow-xl"
        style={CHECKER_BG_STYLE}
      >
        {renderCardContent(false)}
      </motion.div>

      <AnimatePresence>
        {fullViewOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            aria-label={`${playerName} Player of the Match Full View`}
            data-testid="potm-fullscreen-modal"
            className="fixed inset-0 z-50 bg-[#040817]/94 backdrop-blur-lg flex items-center justify-center p-4 sm:p-8 overflow-y-auto"
            onClick={() => setFullViewOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.18 }}
              className="max-w-5xl w-full space-y-3"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between text-white">
                <div className="font-mono text-xs uppercase tracking-[0.2em] text-amber-300">
                  UEFA NATIONS LEAGUE · PLAYER OF THE MATCH FULL VIEW
                </div>
                <button
                  type="button"
                  data-testid="close-potm-fullscreen-btn"
                  onClick={() => setFullViewOpen(false)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/20 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                  <span>Close</span>
                </button>
              </div>
              <div
                className="relative rounded-2xl overflow-hidden border border-amber-400/40 text-white shadow-2xl"
                style={CHECKER_BG_STYLE}
              >
                {renderCardContent(true)}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

/**
 * 11. EXACT UEFA BROADCAST LOWER-THIRD GRAPHIC & AWARD CARD — PLAYER OF THE FINALS
 */
export const UefaPlayerOfTheFinalsLowerThird: React.FC<{
  playerName: string;
  team: NationalTeam;
  awardLabel?: string;
  showPitchBackdrop?: boolean;
  compact?: boolean;
}> = ({
  playerName,
  team,
  awardLabel = 'PLAYER OF THE FINALS',
  showPitchBackdrop = true,
  compact = false,
}) => {
  const tc = getNationalTeamColors(team.id);
  const cleanTitle = awardLabel.toUpperCase().includes('PLAYER OF THE')
    ? 'PLAYER OF THE FINALS'
    : awardLabel.toUpperCase();

  return (
    <div
      data-testid="uefa-potf-exact-lower-third"
      className={`relative w-full rounded-xl select-none ${
        showPitchBackdrop
          ? 'overflow-hidden py-6 px-3 sm:px-6 border border-white/15 shadow-2xl'
          : compact
          ? 'py-0.5 overflow-visible'
          : 'overflow-hidden py-2'
      }`}
      style={
        showPitchBackdrop
          ? {
              background: `radial-gradient(circle at 22% 28%, ${tc.primary}d8 0%, ${tc.primary}55 24%, transparent 48%), linear-gradient(125deg, #2d3e24 0%, #486b2c 42%, #3d5d24 72%, #294119 100%)`,
            }
          : undefined
      }
    >
      {/* Subtle Stadium Pitch Texture & Blurred Jersey Silhouette */}
      {showPitchBackdrop && (
        <>
          <div
            className="pointer-events-none absolute -top-6 left-10 w-52 h-40 rounded-full blur-2xl opacity-75"
            style={{ backgroundColor: tc.primary }}
          />
          <div
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'repeating-linear-gradient(90deg, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 36px, transparent 36px, transparent 72px)',
            }}
          />
        </>
      )}

      <div className="relative mx-auto max-w-4xl flex items-center w-full">
        {/* Left: Waving UEFA Nations League Mosaic Pennant Flag */}
        <div
          className={`relative z-30 shrink-0 drop-shadow-[0_6px_16px_rgba(0,0,0,0.65)] ${
            compact ? '-mr-2.5' : '-mr-5 sm:-mr-6'
          }`}
        >
          <svg
            viewBox="0 0 112 126"
            className={compact ? 'w-[42px] h-[48px]' : 'w-[74px] h-[84px] sm:w-[92px] sm:h-[104px]'}
            aria-label="UEFA Nations League Flag"
          >
            <defs>
              <linearGradient id="unl-flag-wave" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#000000" stopOpacity="0.22" />
                <stop offset="28%" stopColor="#ffffff" stopOpacity="0.06" />
                <stop offset="56%" stopColor="#000000" stopOpacity="0.18" />
                <stop offset="82%" stopColor="#ffffff" stopOpacity="0.08" />
                <stop offset="100%" stopColor="#000000" stopOpacity="0.14" />
              </linearGradient>
              <clipPath id="unl-pennant-shape">
                <path d="M 10 10 C 34 2, 54 6, 72 13 C 86 18, 98 16, 107 10 L 104 94 C 95 100, 82 103, 68 97 C 50 90, 32 88, 10 99 Z" />
              </clipPath>
            </defs>

            {/* Flagpole */}
            <rect x="6" y="10" width="3.5" height="114" rx="1.5" fill="#475569" />
            <rect x="7" y="10" width="1.2" height="114" fill="#94a3b8" />

            {/* Waving Geometric Mosaic Field */}
            <g clipPath="url(#unl-pennant-shape)">
              <rect x="8" y="0" width="102" height="108" fill="#f1f5f9" />
              {/* Row 1 */}
              <polygon points="8,6 42,6 25,25" fill="#22b14c" />
              <polygon points="42,6 76,6 59,25" fill="#e52b2b" />
              <polygon points="76,6 110,6 93,25" fill="#f5b800" />
              <polygon points="25,25 42,6 59,25" fill="#f5b800" />
              <polygon points="59,25 76,6 93,25" fill="#2b8ce5" />
              {/* Row 2 */}
              <polygon points="8,25 42,25 25,47" fill="#2b8ce5" />
              <polygon points="42,25 76,25 59,47" fill="#182348" />
              <polygon points="76,25 110,25 93,47" fill="#22b14c" />
              <polygon points="25,47 42,25 59,47" fill="#e52b2b" />
              <polygon points="59,47 76,25 93,47" fill="#e52b2b" />
              {/* Row 3 */}
              <polygon points="8,47 42,47 25,69" fill="#e52b2b" />
              <polygon points="42,47 76,47 59,69" fill="#22b14c" />
              <polygon points="76,47 110,47 93,69" fill="#2b8ce5" />
              <polygon points="25,69 42,47 59,69" fill="#2b8ce5" />
              <polygon points="59,69 76,47 93,69" fill="#f5b800" />
              {/* Row 4 */}
              <polygon points="8,69 42,69 25,96" fill="#f5b800" />
              <polygon points="42,69 76,69 59,96" fill="#2b8ce5" />
              <polygon points="76,69 110,69 93,96" fill="#22b14c" />
              <polygon points="25,96 42,69 59,96" fill="#22b14c" />
              <polygon points="59,96 76,69 93,96" fill="#e52b2b" />
              {/* Signature Circular Accents */}
              <circle cx="25" cy="18" r="6" fill="#2b8ce5" />
              <circle cx="59" cy="18" r="6" fill="#ffffff" />
              <circle cx="92" cy="19" r="5.5" fill="#e52b2b" />
              <circle cx="42" cy="36" r="6.2" fill="#f5b800" />
              <circle cx="76" cy="36" r="6.2" fill="#ffffff" />
              <circle cx="25" cy="58" r="5.8" fill="#182348" />
              <circle cx="59" cy="58" r="6" fill="#f5b800" />
              <circle cx="92" cy="58" r="5.5" fill="#182348" />
              <circle cx="25" cy="80" r="6" fill="#0f172a" />
              <path d="M 19,80 A 6,6 0 0,1 31,80 Z" fill="#ffffff" />
              <circle cx="59" cy="80" r="6" fill="#e52b2b" />
              {/* 3D Cloth Wave Shading */}
              <rect x="8" y="0" width="102" height="108" fill="url(#unl-flag-wave)" />
            </g>
          </svg>
        </div>

        {/* Right: Two-Tier UEFA TV Broadcast Lower-Third Bars */}
        <div className="flex-1 min-w-0 relative z-10">
          {/* Top Main Bar: PLAYER OF THE FINALS */}
          <div
            className={`relative flex items-center border-t-[1.5px] border-white/85 shadow-[0_8px_24px_rgba(0,0,0,0.45)] backdrop-blur-md ${
              compact ? 'h-7 pl-4 pr-2' : 'h-12 sm:h-14 pl-8 sm:pl-12 pr-4 sm:pr-7'
            }`}
            style={{
              background:
                'linear-gradient(90deg, rgba(48,60,86,0.68) 0%, rgba(45,59,88,0.92) 22%, rgba(50,64,94,0.95) 68%, rgba(39,51,78,0.96) 100%)',
            }}
          >
            <div
              className={`font-display font-bold text-white uppercase leading-none drop-shadow-sm whitespace-nowrap ${
                compact
                  ? 'text-[11px] tracking-[0.04em]'
                  : 'text-lg sm:text-3xl md:text-[32px] tracking-[0.06em] truncate'
              }`}
            >
              {cleanTitle}
            </div>
          </div>

          {/* Offset Lower Sub-Bar: Diamond Nation Flag + Winner Name */}
          <div
            className={`relative z-20 mr-0 ${
              compact ? '-mt-1.5 ml-[12%]' : '-mt-2.5 ml-[22%] sm:ml-[34%]'
            }`}
          >
            <div
              className={`flex items-center justify-between gap-2 border-t border-white/80 shadow-[0_6px_18px_rgba(0,0,0,0.5)] backdrop-blur-md ${
                compact ? 'h-5 px-2' : 'h-8 sm:h-9 px-3 sm:px-5 gap-3'
              }`}
              style={{
                background:
                  'linear-gradient(90deg, rgba(35,49,78,0.96) 0%, rgba(52,67,96,0.94) 52%, rgba(40,54,82,0.97) 100%)',
              }}
            >
              <div className="shrink-0 flex items-center">
                <NationalFlag code={team.code} shape="diamond" size="xs" />
              </div>
              <div
                className={`font-display font-light text-slate-100 uppercase leading-none text-right whitespace-nowrap ${
                  compact
                    ? 'text-[10px] tracking-[0.08em]'
                    : 'text-xs sm:text-lg tracking-[0.14em] truncate'
                }`}
              >
                {playerName.toUpperCase()}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const UefaPlayerOfTheFinalsBroadcastCard: React.FC<{
  editionLabel: string;
  awardTitle: string;
  playerName: string;
  team: NationalTeam;
  presentationMatch: string;
  awardSponsor: string;
  performanceNotes: string;
  showcaseImage?: string;
  onSelectNation?: (teamId: string) => void;
}> = ({
  editionLabel,
  awardTitle,
  playerName,
  team,
  presentationMatch,
  awardSponsor,
  performanceNotes,
  onSelectNation,
}) => {
  const tc = getNationalTeamColors(team.id);
  return (
    <div
      data-testid="uefa-potf-broadcast-card"
      className="relative rounded-2xl overflow-hidden border border-emerald-400/35 text-white shadow-2xl"
      style={CHECKER_BG_STYLE}
    >
      <div className="p-5 sm:p-6 bg-gradient-to-r from-[#0e1b44]/95 via-[#13224f]/85 to-[#09122d]/95 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-2.5">
          <div className="inline-flex items-center gap-2.5">
            <NationsLeagueLogo compact inverted />
            <div>
              <div className="font-display text-xs font-black uppercase tracking-[0.18em] text-[#2FC85D]">
                UEFA NATIONS LEAGUE · PLAYER OF THE FINALS BROADCAST
              </div>
              <div className="text-[11px] font-mono text-sky-200">
                {editionLabel} · {awardSponsor}
              </div>
            </div>
          </div>
          <span className="px-2.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 font-mono text-[10px] font-bold text-emerald-200 uppercase">
            {awardTitle}
          </span>
        </div>

        {/* Exact Replicated Live UEFA TV Broadcast Lower-Third Graphic */}
        <UefaPlayerOfTheFinalsLowerThird
          playerName={playerName}
          team={team}
          awardLabel="PLAYER OF THE FINALS"
        />

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
          <div className="md:col-span-5 flex items-center gap-4">
            <div className="relative shrink-0">
              <div
                className="p-1 rounded-2xl border border-emerald-300/45"
                style={{ boxShadow: `0 0 28px ${tc.accent}55` }}
              >
                <PersonPortrait name={playerName} teamId={team.id} size="lg" />
              </div>
              <div className="absolute -bottom-2 -right-2">
                <NationalFlag code={team.code} shape="diamond" size="sm" neonColor={tc.accent} />
              </div>
            </div>
            <div className="min-w-0 space-y-1">
              <div className="font-display text-2xl font-black uppercase tracking-wide text-white truncate">
                {playerName}
              </div>
              <button
                type="button"
                onClick={() => onSelectNation?.(team.id)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-300 hover:underline cursor-pointer"
              >
                <NationalFlag code={team.code} shape="rect" size="xs" />
                <span>{team.name}</span>
              </button>
              <div className="text-[11px] font-mono text-amber-300">{presentationMatch}</div>
            </div>
          </div>

          <div className="md:col-span-5 rounded-xl bg-white/[0.06] border border-white/12 p-3.5 text-xs text-slate-200 leading-relaxed">
            <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-300 font-bold mb-1">
              Tournament Performance &amp; Notes
            </div>
            {performanceNotes}
          </div>

          <div className="md:col-span-2 flex items-center justify-center">
            <div className="w-16 h-24 rounded-xl overflow-hidden border border-amber-300/45 bg-gradient-to-b from-[#132048] to-[#070d20] p-1 shadow-xl flex items-center justify-center shrink-0">
              <img
                src={POTF_TROPHY_IMAGE}
                alt="UEFA Nations League Player of the Finals Trophy"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain object-center"
              />
            </div>
          </div>
        </div>
      </div>
      <MosaicRibbonBar heightClass="h-2" />
    </div>
  );
};


