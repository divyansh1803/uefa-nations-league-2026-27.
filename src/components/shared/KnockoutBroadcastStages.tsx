import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Trophy } from 'lucide-react';
import { KnockoutTie, NationalTeam, PlayoffTie } from '../../types/competition';
import { TEAM_BY_ID } from '../../data/nationalTeams';
import { OFFICIAL_TROPHY_IMAGE } from '../../data/teamPhotos';
import { getNationalTeamColors } from '../../data/nationalTeamColors';
import { findMarch2027FixtureMeta } from '../../data/tournamentAnalyticsData';
import { NationalFlag } from './NationalFlag';
import { NationCrest } from './NationCrest';
import { MosaicRibbonBar, NationsLeagueLogo } from './NationsBrand';
import { buildPenaltyShootoutData, PenaltyShootoutCard } from './BroadcastGraphics';

export type KnockoutStageTab = 'all' | 'qf' | 'playoffs' | 'sf' | 'final';

interface KnockoutBroadcastStagesProps {
  quarterFinals: KnockoutTie[];
  playoffs?: PlayoffTie[];
  semiFinals: KnockoutTie[];
  finalTie: KnockoutTie | null;
  onSelectNation: (teamId: string) => void;
  defaultTab?: KnockoutStageTab;
}

const UnknownDiamond: React.FC<{ size?: 'md' | '2xl' }> = ({ size = 'md' }) => {
  const dim = size === '2xl' ? 'w-20 h-20 sm:w-24 sm:h-24' : 'w-10 h-10 sm:w-11 sm:h-11';
  const textSize = size === '2xl' ? 'text-4xl' : 'text-lg';
  return (
    <div
      className={`${dim} rotate-45 rounded-[4px] bg-gradient-to-br from-[#e2e8f0] to-[#cbd5e1] border-2 border-white shadow-[0_6px_16px_rgba(0,0,0,0.35)] flex items-center justify-center shrink-0`}
      aria-label="Pending finalist"
    >
      <span className={`-rotate-45 font-display font-black ${textSize} text-slate-600 leading-none`}>
        ?
      </span>
    </div>
  );
};

interface BroadcastMatchupPlateProps {
  leftTeam: NationalTeam | undefined;
  rightTeam: NationalTeam | undefined;
  leftFallback: string;
  rightFallback: string;
  centerText: string;
  leftWinner?: boolean;
  rightWinner?: boolean;
  subLabel?: string;
  compact?: boolean;
  onSelectNation: (teamId: string) => void;
}

const BroadcastMatchupPlate: React.FC<BroadcastMatchupPlateProps> = ({
  leftTeam,
  rightTeam,
  leftFallback,
  rightFallback,
  centerText,
  leftWinner = false,
  rightWinner = false,
  subLabel,
  compact = false,
  onSelectNation,
}) => {
  return (
    <div className="w-full space-y-1">
      <div className="relative flex items-center justify-center">
        {/* Left Diamond Flag */}
        <div className="relative z-10 -mr-3 shrink-0">
          {leftTeam ? (
            <button
              type="button"
              onClick={() => onSelectNation(leftTeam.id)}
              className="cursor-pointer transition-transform hover:scale-110 block"
              title={`Inspect ${leftTeam.name}`}
            >
              <NationalFlag
                code={leftTeam.code}
                name={leftTeam.name}
                shape="diamond"
                size={compact ? 'md' : 'md'}
                neonColor={leftWinner ? '#22B14C' : undefined}
              />
            </button>
          ) : (
            <UnknownDiamond size="md" />
          )}
        </div>

        {/* White Horizontal Chevron Bar with Center Grey Slate Hexagon */}
        <div
          className={`flex-1 ${
            compact ? 'h-10' : 'h-11 sm:h-12'
          } bg-gradient-to-b from-[#ffffff] via-[#f4f7fb] to-[#dfe6f0] text-[#151e34] shadow-[0_10px_24px_rgba(0,0,0,0.4)] flex items-center justify-between px-4 sm:px-6 border-y border-white`}
          style={{
            clipPath:
              'polygon(12px 0%, calc(100% - 12px) 0%, 100% 50%, calc(100% - 12px) 100%, 12px 100%, 0% 50%)',
          }}
        >
          {leftTeam ? (
            <button
              type="button"
              onClick={() => onSelectNation(leftTeam.id)}
              className={`font-display ${
                compact ? 'text-sm sm:text-base' : 'text-base sm:text-lg'
              } font-extrabold tracking-wider uppercase truncate cursor-pointer hover:text-blue-700 ${
                leftWinner ? 'text-emerald-700' : 'text-[#151e34]'
              }`}
            >
              {leftTeam.code}
            </button>
          ) : (
            <span className="font-mono text-[11px] font-bold text-slate-500 truncate">
              {leftFallback}
            </span>
          )}

          {/* Center Chevron VS / Score */}
          <div
            className={`mx-2 ${
              compact ? 'px-4 h-9 text-xs sm:text-sm' : 'px-5 sm:px-6 h-10 text-sm sm:text-base'
            } bg-gradient-to-b from-[#8b93a8] to-[#6d768d] text-white font-display font-extrabold tracking-wider flex items-center justify-center shrink-0 shadow-inner`}
            style={{
              clipPath:
                'polygon(10px 0%, calc(100% - 10px) 0%, 100% 50%, calc(100% - 10px) 100%, 10px 100%, 0% 50%)',
            }}
          >
            {centerText}
          </div>

          {rightTeam ? (
            <button
              type="button"
              onClick={() => onSelectNation(rightTeam.id)}
              className={`font-display ${
                compact ? 'text-sm sm:text-base' : 'text-base sm:text-lg'
              } font-extrabold tracking-wider uppercase truncate text-right cursor-pointer hover:text-blue-700 ${
                rightWinner ? 'text-emerald-700' : 'text-[#151e34]'
              }`}
            >
              {rightTeam.code}
            </button>
          ) : (
            <span className="font-mono text-[11px] font-bold text-slate-500 truncate text-right">
              {rightFallback}
            </span>
          )}
        </div>

        {/* Right Diamond Flag */}
        <div className="relative z-10 -ml-3 shrink-0">
          {rightTeam ? (
            <button
              type="button"
              onClick={() => onSelectNation(rightTeam.id)}
              className="cursor-pointer transition-transform hover:scale-110 block"
              title={`Inspect ${rightTeam.name}`}
            >
              <NationalFlag
                code={rightTeam.code}
                name={rightTeam.name}
                shape="diamond"
                size={compact ? 'md' : 'md'}
                neonColor={rightWinner ? '#22B14C' : undefined}
              />
            </button>
          ) : (
            <UnknownDiamond size="md" />
          )}
        </div>
      </div>

      {subLabel && (
        <div className="text-center text-[10px] font-mono text-slate-300/85 tracking-wide">
          {subLabel}
        </div>
      )}
    </div>
  );
};

function getAggregateScoreText(tie: KnockoutTie | undefined, singleLeg = false): string {
  if (!tie) return 'VS';
  if (singleLeg) {
    if (tie.leg1HomeGoals !== null && tie.leg1AwayGoals !== null) {
      const suffix =
        tie.decidedBy === 'penalties' ? ' (PENS)' : tie.decidedBy === 'extra_time' ? ' (AET)' : '';
      return `${tie.leg1HomeGoals} - ${tie.leg1AwayGoals}${suffix}`;
    }
    return 'VS';
  }
  if (
    tie.leg1HomeGoals !== null &&
    tie.leg1AwayGoals !== null &&
    tie.leg2HomeGoals !== null &&
    tie.leg2AwayGoals !== null
  ) {
    const hAgg = tie.leg1HomeGoals + tie.leg2AwayGoals;
    const aAgg = tie.leg1AwayGoals + tie.leg2HomeGoals;
    return `${hAgg} - ${aAgg}`;
  }
  return 'VS';
}

function getSlotOrientedMatchScore(
  tie: KnockoutTie | undefined,
  leftTeamId: string | null | undefined,
  rightTeamId: string | null | undefined
): string {
  if (!tie || tie.leg1HomeGoals === null || tie.leg1AwayGoals === null) return 'VS';
  const swapSides =
    Boolean(leftTeamId && tie.awayTeamId === leftTeamId) ||
    Boolean(rightTeamId && tie.homeTeamId === rightTeamId);
  const leftGoals = swapSides ? tie.leg1AwayGoals : tie.leg1HomeGoals;
  const rightGoals = swapSides ? tie.leg1HomeGoals : tie.leg1AwayGoals;
  const suffix =
    tie.decidedBy === 'penalties' ? ' (PENS)' : tie.decidedBy === 'extra_time' ? ' (AET)' : '';
  return `${leftGoals} - ${rightGoals}${suffix}`;
}

const StageBackdrop: React.FC<{ children: React.ReactNode; topRibbon?: boolean; bottomRibbon?: boolean; testId?: string }> = ({
  children,
  topRibbon = true,
  bottomRibbon = true,
  testId,
}) => (
  <div
    data-testid={testId}
    className="relative rounded-2xl overflow-hidden border border-slate-300 dark:border-sky-400/25 bg-[#191f42] text-white shadow-2xl"
  >
    {topRibbon && <MosaicRibbonBar heightClass="h-2" />}
    {/* Geometric Circle + Diamond Subtle Canvas Matching UEFA Broadcast Graphics */}
    <div
      className="relative px-4 sm:px-8 py-6 sm:py-8"
      style={{
        backgroundImage:
          'radial-gradient(circle at 22% 28%, rgba(255,255,255,0.045) 0 84px, transparent 85px), radial-gradient(circle at 78% 72%, rgba(255,255,255,0.045) 0 96px, transparent 97px), linear-gradient(135deg, rgba(255,255,255,0.03) 25%, transparent 25%), linear-gradient(225deg, rgba(255,255,255,0.03) 25%, transparent 25%)',
        backgroundSize: 'auto, auto, 120px 120px, 120px 120px',
      }}
    >
      {children}
    </div>
    {bottomRibbon && <MosaicRibbonBar heightClass="h-2" />}
  </div>
);

const OFFICIAL_2026_WINNERS = ['fra', 'ger', 'eng', 'por'];
const OFFICIAL_2026_RUNNERS = ['bel', 'esp', 'nor', 'ned'];

const QF_SCHEDULE_META: Record<
  string,
  { leg1Date: string; leg2Date: string; sfPath: string }
> = {
  QF1: { leg1Date: 'Fri 26 Mar 2027', leg2Date: 'Mon 29 Mar 2027', sfPath: 'Winner advances to Semi-Final 1' },
  QF2: { leg1Date: 'Sat 27 Mar 2027', leg2Date: 'Wed 31 Mar 2027', sfPath: 'Winner advances to Semi-Final 2' },
  QF3: { leg1Date: 'Sun 28 Mar 2027', leg2Date: 'Wed 31 Mar 2027', sfPath: 'Winner advances to Semi-Final 1' },
  QF4: { leg1Date: 'Fri 26 Mar 2027', leg2Date: 'Mon 29 Mar 2027', sfPath: 'Winner advances to Semi-Final 2' },
};

export const QuarterFinalLineupBroadcastStage: React.FC<{
  quarterFinals: KnockoutTie[];
  onSelectNation: (teamId: string) => void;
}> = ({ quarterFinals, onSelectNation }) => {
  const liveWinners = quarterFinals
    .map((qf) => qf.awayTeamId)
    .filter((id): id is string => Boolean(id));
  const liveRunners = quarterFinals
    .map((qf) => qf.homeTeamId)
    .filter((id): id is string => Boolean(id));

  const winnersIds = liveWinners.length === 4 ? liveWinners : OFFICIAL_2026_WINNERS;
  const runnersIds = liveRunners.length === 4 ? liveRunners : OFFICIAL_2026_RUNNERS;

  const renderFlagStrip = (ids: string[], label: string) => (
    <div className="space-y-2.5">
      <div className="relative flex items-center justify-between gap-2 sm:gap-4 px-2">
        <div
          className="absolute inset-x-6 top-1/2 -translate-y-1/2 h-9 sm:h-11 bg-gradient-to-b from-white via-[#f3f6fb] to-[#dee6f0] shadow-[0_8px_22px_rgba(0,0,0,0.45)]"
          aria-hidden="true"
        />
        {ids.map((id, idx) => {
          const team = TEAM_BY_ID.get(id);
          if (!team) return null;
          return (
            <motion.button
              key={`2026-${label}-${team.id}-${idx}`}
              type="button"
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.22, delay: idx * 0.05 }}
              whileHover={{ scale: 1.1, y: -3 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => onSelectNation(team.id)}
              className="relative z-10 flex flex-col items-center gap-1 cursor-pointer group"
              title={`${team.name} — Click to inspect nation`}
            >
              <NationalFlag code={team.code} name={team.name} shape="diamond" size="lg" />
            </motion.button>
          );
        })}
      </div>

      <div className="flex items-center justify-center gap-2 text-xs sm:text-sm font-display uppercase tracking-wider">
        <span className="text-[#E52B2B] font-extrabold">LEAGUE</span>
        <span className="w-5 h-5 rotate-45 bg-[#E52B2B] inline-flex items-center justify-center shadow">
          <span className="-rotate-45 text-white text-[10px] font-black leading-none">A</span>
        </span>
        <span className="text-white font-black tracking-[0.1em]">{label}</span>
      </div>
    </div>
  );

  return (
    <StageBackdrop topRibbon={false} bottomRibbon testId="stage-qf-lineup">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Title & Official Emblem */}
        <div className="lg:col-span-5 flex flex-col items-center lg:items-start text-center lg:text-left space-y-4">
          <div className="space-y-0.5">
            <h3 className="font-display text-3xl sm:text-4xl font-black tracking-tight text-white uppercase leading-none">
              QUARTER-FINAL
            </h3>
            <div className="font-display text-2xl sm:text-3xl font-light tracking-[0.22em] text-white/95 uppercase">
              LINE-UP
            </div>
          </div>

          <NationsLeagueLogo inverted />

          <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-sky-300">
            2026–27 Official League A Top-Two Qualifiers
          </div>
        </div>

        {/* Right Stacked Winners & Runners-Up Flag Ribbons */}
        <div className="lg:col-span-7 space-y-6">
          {renderFlagStrip(winnersIds, 'GROUP WINNERS')}
          {renderFlagStrip(runnersIds, 'GROUP RUNNERS-UP')}
        </div>
      </div>
    </StageBackdrop>
  );
};

export const QuarterFinalsBroadcastStage: React.FC<{
  quarterFinals: KnockoutTie[];
  onSelectNation: (teamId: string) => void;
}> = ({ quarterFinals, onSelectNation }) => {
  return (
    <StageBackdrop topRibbon={false} bottomRibbon testId="stage-quarterfinals">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="text-center space-y-1">
          <h3 className="font-display text-3xl sm:text-4xl font-black tracking-[0.06em] text-white uppercase">
            TWO-LEGGED QUARTER-FINALS
          </h3>
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-sky-300/90">
            1st Leg (Group Runners-Up Home · 26–28 Mar 2027) · 2nd Leg (Group Winners Home · 29–31 Mar 2027)
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {quarterFinals.map((qf) => {
            const left = qf.homeTeamId ? TEAM_BY_ID.get(qf.homeTeamId) : undefined;
            const right = qf.awayTeamId ? TEAM_BY_ID.get(qf.awayTeamId) : undefined;
            const hasScores =
              qf.leg1HomeGoals !== null &&
              qf.leg1AwayGoals !== null &&
              qf.leg2HomeGoals !== null &&
              qf.leg2AwayGoals !== null;
            const scoreStr = getAggregateScoreText(qf, false);
            const meta = QF_SCHEDULE_META[qf.id] ?? {
              leg1Date: '26–28 Mar 2027',
              leg2Date: '29–31 Mar 2027',
              sfPath: 'Semi-Final Qualifier',
            };
            const leftWon = Boolean(qf.winnerId && qf.winnerId === qf.homeTeamId);
            const rightWon = Boolean(qf.winnerId && qf.winnerId === qf.awayTeamId);

            return (
              <div
                key={qf.id}
                data-testid={`two-leg-qf-${qf.id.toLowerCase()}`}
                className="rounded-2xl border border-white/15 bg-[#121836]/90 p-4 space-y-3.5 shadow-xl"
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                  <span className="font-bold text-sky-300 uppercase tracking-wider">
                    {qf.label} · {meta.sfPath}
                  </span>
                  <span className="text-slate-300">
                    {qf.decidedBy === 'penalties'
                      ? 'Decided on Pens'
                      : qf.decidedBy === 'extra_time'
                      ? 'After Extra Time'
                      : hasScores
                      ? 'Aggregate Final'
                      : 'Two Legs'}
                  </span>
                </div>

                {/* Aggregate Header Plate */}
                <BroadcastMatchupPlate
                  leftTeam={left}
                  rightTeam={right}
                  leftFallback={qf.homeSeedLabel}
                  rightFallback={qf.awaySeedLabel}
                  centerText={hasScores ? `${scoreStr} AGG` : '2-LEG'}
                  leftWinner={leftWon}
                  rightWinner={rightWon}
                  onSelectNation={onSelectNation}
                />

                {/* Explicit 1st Leg & 2nd Leg Rows (Home/Away Reversal + Confirmed Venues & IST Kick-offs) */}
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
                  return (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      <div className="rounded-xl bg-[#0c1129] border border-white/10 px-3 py-2.5 space-y-1">
                        <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-wider text-slate-400">
                          <span>1st Leg</span>
                          <span className="text-sky-200 tabular-nums">
                            {leg1Meta ? `${leg1Meta.dateIstLabel} IST` : meta.leg1Date}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 font-semibold text-white">
                          <span className="inline-flex items-center gap-1.5 truncate">
                            {left && <NationCrest code={left.code} name={left.name} size="xs" />}
                            <span className="truncate">{left?.code ?? qf.homeSeedLabel}</span>
                          </span>
                          <span className="font-mono tabular-nums text-sky-300 font-bold shrink-0">
                            {hasScores ? `${qf.leg1HomeGoals} - ${qf.leg1AwayGoals}` : 'v'}
                          </span>
                          <span className="inline-flex items-center gap-1.5 truncate justify-end">
                            <span className="truncate">{right?.code ?? qf.awaySeedLabel}</span>
                            {right && <NationCrest code={right.code} name={right.name} size="xs" />}
                          </span>
                        </div>
                        {leg1Meta && (
                          <div
                            className={`text-[10px] font-mono truncate ${
                              leg1Meta.venueConfirmed ? 'text-emerald-300' : 'text-slate-400'
                            }`}
                          >
                            {leg1Meta.venueName}, {leg1Meta.venueCity}
                          </div>
                        )}
                      </div>

                      <div className="rounded-xl bg-[#0c1129] border border-white/10 px-3 py-2.5 space-y-1">
                        <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-wider text-slate-400">
                          <span>2nd Leg</span>
                          <span className="text-sky-200 tabular-nums">
                            {leg2Meta ? `${leg2Meta.dateIstLabel} IST` : meta.leg2Date}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 font-semibold text-white">
                          <span className="inline-flex items-center gap-1.5 truncate">
                            {right && <NationCrest code={right.code} name={right.name} size="xs" />}
                            <span className="truncate">{right?.code ?? qf.awaySeedLabel}</span>
                          </span>
                          <span className="font-mono tabular-nums text-sky-300 font-bold shrink-0">
                            {hasScores ? `${qf.leg2HomeGoals} - ${qf.leg2AwayGoals}` : 'v'}
                          </span>
                          <span className="inline-flex items-center gap-1.5 truncate justify-end">
                            <span className="truncate">{left?.code ?? qf.homeSeedLabel}</span>
                            {left && <NationCrest code={left.code} name={left.name} size="xs" />}
                          </span>
                        </div>
                        {leg2Meta && (
                          <div
                            className={`text-[10px] font-mono truncate ${
                              leg2Meta.venueConfirmed ? 'text-emerald-300' : 'text-slate-400'
                            }`}
                          >
                            {leg2Meta.venueName}, {leg2Meta.venueCity}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}

                {qf.decidedBy === 'penalties' && left && right && qf.winnerId && (
                  (() => {
                    const winnerTeam = TEAM_BY_ID.get(qf.winnerId);
                    const shootout = buildPenaltyShootoutData(
                      qf.id,
                      left.id,
                      right.id,
                      qf.winnerId,
                      winnerTeam?.name ?? left.name
                    );
                    return (
                      <div className="pt-2 flex justify-center">
                        <PenaltyShootoutCard
                          title={`${qf.label.toUpperCase()} · PENALTY SHOOTOUT`}
                          teamACode={left.code}
                          teamBCode={right.code}
                          teamAKicks={shootout.teamAKicks}
                          teamBKicks={shootout.teamBKicks}
                          winnerBannerText={shootout.winnerBannerText}
                        />
                      </div>
                    );
                  })()
                )}
              </div>
            );
          })}
        </div>

        <div className="pt-1 flex justify-center">
          <div className="px-4 py-1.5 rounded-lg bg-[#141935]/90 border border-white/10">
            <NationsLeagueLogo compact inverted />
          </div>
        </div>
      </div>
    </StageBackdrop>
  );
};

export const PlayoffsBroadcastStage: React.FC<{
  playoffs: PlayoffTie[];
  onSelectNation: (teamId: string) => void;
}> = ({ playoffs, onSelectNation }) => {
  const abTies = playoffs.filter((p) => p.tierLabel === 'League A/B');
  const bcTies = playoffs.filter((p) => p.tierLabel === 'League B/C');

  const renderPlayoffColumn = (
    ties: PlayoffTie[],
    leftLabel: string,
    rightLabel: string,
    leftColor: string,
    rightColor: string
  ) => (
    <div className="space-y-3">
      <div className="flex items-center justify-between px-4 text-xs font-display font-black tracking-[0.14em] uppercase">
        <span style={{ color: leftColor }}>{leftLabel}</span>
        <span className="text-slate-400 font-mono text-[10px]">Two Legs</span>
        <span style={{ color: rightColor }}>{rightLabel}</span>
      </div>
      <div className="space-y-3">
        {ties.map((po) => {
          const left = TEAM_BY_ID.get(po.higherSeedTeamId);
          const right = TEAM_BY_ID.get(po.lowerSeedTeamId);
          const hasResult =
            po.leg1HomeGoals !== null &&
            po.leg1AwayGoals !== null &&
            po.leg2HomeGoals !== null &&
            po.leg2AwayGoals !== null;
          const aggText = hasResult
            ? `${(po.leg1HomeGoals ?? 0) + (po.leg2AwayGoals ?? 0)} - ${
                (po.leg1AwayGoals ?? 0) + (po.leg2HomeGoals ?? 0)
              }`
            : 'VS';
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
          const scheduleHint =
            leg1Meta && leg2Meta
              ? `1st: ${leg1Meta.dateIstLabel} IST (${leg1Meta.venueName}, ${leg1Meta.venueCity}) · 2nd: ${leg2Meta.dateIstLabel} IST (${leg2Meta.venueName}, ${leg2Meta.venueCity})`
              : leg2Meta
              ? `2nd: ${leg2Meta.dateIstLabel} IST (${leg2Meta.venueName}, ${leg2Meta.venueCity})`
              : `${left?.name ?? ''} vs ${right?.name ?? ''} · 26–31 Mar 2027`;
          return (
            <BroadcastMatchupPlate
              key={po.id}
              compact
              leftTeam={left}
              rightTeam={right}
              leftFallback={po.higherSeedTeamId.toUpperCase()}
              rightFallback={po.lowerSeedTeamId.toUpperCase()}
              centerText={aggText}
              leftWinner={Boolean(po.winnerId && po.winnerId === po.higherSeedTeamId)}
              rightWinner={Boolean(po.winnerId && po.winnerId === po.lowerSeedTeamId)}
              subLabel={
                po.winnerId
                  ? `${po.id} (SIM) · Winner: ${TEAM_BY_ID.get(po.winnerId)?.name}`
                  : scheduleHint
              }
              onSelectNation={onSelectNation}
            />
          );
        })}
      </div>
    </div>
  );

  return (
    <StageBackdrop topRibbon={false} bottomRibbon testId="stage-playoffs">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="text-center space-y-1">
          <h3 className="font-display text-3xl sm:text-4xl font-black tracking-[0.06em] text-white uppercase">
            PLAY-OFFS
          </h3>
          <div className="text-[10px] font-mono uppercase tracking-[0.22em] text-sky-300/90">
            Promotion &amp; Relegation Pairings · 26–31 March 2027
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {renderPlayoffColumn(abTies, 'LEAGUE B', 'LEAGUE A', '#3B9DF5', '#F04444')}
          {renderPlayoffColumn(bcTies, 'LEAGUE C', 'LEAGUE B', '#2FC85D', '#3B9DF5')}
        </div>

        <div className="pt-1 flex justify-center">
          <div className="px-4 py-1.5 rounded-lg bg-[#141935]/90 border border-white/10">
            <NationsLeagueLogo compact inverted />
          </div>
        </div>
      </div>
    </StageBackdrop>
  );
};

const DualQfContenderSlot: React.FC<{
  qfTie: KnockoutTie | undefined;
  parentMatch?: KnockoutTie;
  defaultIds: [string, string];
  onSelectNation: (teamId: string) => void;
}> = ({ qfTie, parentMatch, defaultIds, onSelectNation }) => {
  const firstId = qfTie?.homeTeamId ?? defaultIds[0];
  const secondId = qfTie?.awayTeamId ?? defaultIds[1];
  const winnerId = qfTie?.winnerId ?? null;

  if (winnerId) {
    const winner = TEAM_BY_ID.get(winnerId);
    if (winner) {
      const parentFinished = Boolean(parentMatch?.winnerId);
      const advancedFromParent = parentFinished && parentMatch?.winnerId === winner.id;
      const eliminatedInParent = parentFinished && parentMatch?.winnerId !== winner.id;
      return (
        <button
          type="button"
          onClick={() => onSelectNation(winner.id)}
          className={`relative z-10 inline-flex items-center gap-2 cursor-pointer transition-all hover:scale-110 ${
            eliminatedInParent ? 'opacity-55' : ''
          }`}
          title={
            advancedFromParent
              ? `${winner.name} (Semi-Final Winner)`
              : eliminatedInParent
              ? `${winner.name} (Eliminated in Semi-Final)`
              : `${winner.name} (Two-Leg QF Winner)`
          }
        >
          <NationalFlag
            code={winner.code}
            name={winner.name}
            shape="diamond"
            size="lg"
            neonColor={!parentFinished || advancedFromParent ? '#22B14C' : undefined}
          />
        </button>
      );
    }
  }

  const teamA = TEAM_BY_ID.get(firstId);
  const teamB = TEAM_BY_ID.get(secondId);

  return (
    <div className="relative z-10 flex items-center">
      {teamA && (
        <button
          type="button"
          onClick={() => onSelectNation(teamA.id)}
          className="relative z-20 -translate-y-1.5 cursor-pointer transition-transform hover:scale-110"
          title={`${teamA.name} (2-Leg QF Contender)`}
        >
          <NationalFlag code={teamA.code} name={teamA.name} shape="diamond" size="md" />
        </button>
      )}
      {teamB && (
        <button
          type="button"
          onClick={() => onSelectNation(teamB.id)}
          className="relative z-10 -ml-3 translate-y-1.5 cursor-pointer transition-transform hover:scale-110"
          title={`${teamB.name} (2-Leg QF Contender)`}
        >
          <NationalFlag code={teamB.code} name={teamB.name} shape="diamond" size="md" />
        </button>
      )}
    </div>
  );
};

export const SemiFinalsBroadcastStage: React.FC<{
  quarterFinals: KnockoutTie[];
  semiFinals: KnockoutTie[];
  finalTie: KnockoutTie | null;
  onSelectNation: (teamId: string) => void;
}> = ({ quarterFinals = [], semiFinals = [], finalTie, onSelectNation }) => {
  const qf1 = quarterFinals[0]; // ESP vs FRA
  const qf2 = quarterFinals[1]; // NOR vs ENG
  const qf3 = quarterFinals[2]; // NED vs POR
  const qf4 = quarterFinals[3]; // BEL vs GER

  const sf1 = semiFinals[0];
  const sf2 = semiFinals[1];

  const finalLeftId = finalTie?.homeTeamId ?? sf1?.winnerId ?? null;
  const finalRightId = finalTie?.awayTeamId ?? sf2?.winnerId ?? null;
  const finLeft = finalLeftId ? TEAM_BY_ID.get(finalLeftId) : undefined;
  const finRight = finalRightId ? TEAM_BY_ID.get(finalRightId) : undefined;

  return (
    <StageBackdrop topRibbon bottomRibbon testId="stage-semifinals">
      <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left: Official UEFA FINALS Dual-Diamond Two-Leg QF -> Semi-Finals -> Final Column */}
        <div className="lg:col-span-7 flex flex-col items-center space-y-2">
          {/* Top Semi-Final: [NED/POR] VS [ESP/FRA] */}
          <div className="w-full max-w-md space-y-2">
            <div className="text-center font-display text-sm sm:text-base font-bold tracking-[0.3em] text-white/95 uppercase">
              SEMI-FINAL
            </div>
            <div className="relative flex items-center justify-center">
              <div className="-mr-4 z-10">
                <DualQfContenderSlot
                  qfTie={qf3}
                  parentMatch={sf1}
                  defaultIds={['ned', 'por']}
                  onSelectNation={onSelectNation}
                />
              </div>

              <div
                className="flex-1 h-11 sm:h-12 bg-gradient-to-b from-white via-[#f2f6fb] to-[#dce4ef] text-[#151e34] shadow-[0_10px_24px_rgba(0,0,0,0.45)] flex items-center justify-center px-6"
                style={{
                  clipPath:
                    'polygon(12px 0%, calc(100% - 12px) 0%, 100% 50%, calc(100% - 12px) 100%, 12px 100%, 0% 50%)',
                }}
              >
                <span className="font-display text-sm sm:text-base font-black tracking-widest text-[#151e34] whitespace-nowrap">
                  {getSlotOrientedMatchScore(sf1, qf3?.winnerId, qf1?.winnerId)}
                </span>
              </div>

              <div className="-ml-4 z-10">
                <DualQfContenderSlot
                  qfTie={qf1}
                  parentMatch={sf1}
                  defaultIds={['esp', 'fra']}
                  onSelectNation={onSelectNation}
                />
              </div>
            </div>
            <div className="text-center text-[10px] font-mono text-slate-300/85">
              {sf1?.winnerId
                ? `SF1 Winner: ${TEAM_BY_ID.get(sf1.winnerId)?.name}${
                    sf1.decidedBy === 'penalties'
                      ? ' (Won on Penalties)'
                      : sf1.decidedBy === 'extra_time'
                      ? ' (AET)'
                      : ''
                  }`
                : `${TEAM_BY_ID.get(qf3?.homeTeamId ?? 'ned')?.code ?? 'NED'}/${TEAM_BY_ID.get(qf3?.awayTeamId ?? 'por')?.code ?? 'POR'} vs ${TEAM_BY_ID.get(qf1?.homeTeamId ?? 'esp')?.code ?? 'ESP'}/${TEAM_BY_ID.get(qf1?.awayTeamId ?? 'fra')?.code ?? 'FRA'} · 9 Jun 2027`}
            </div>
          </div>

          {/* Crisp Vertical Connector Line */}
          <div className="w-[2px] h-7 bg-white/80" aria-hidden="true" />

          {/* Center FINAL Slot: [?] VS [?] */}
          <div className="w-full max-w-sm space-y-2">
            <div className="text-center font-display text-lg sm:text-xl font-bold tracking-[0.34em] text-white uppercase">
              FINAL
            </div>
            <div className="relative flex items-center justify-center">
              <div className="-mr-4 z-10">
                {finLeft ? (
                  <button
                    type="button"
                    onClick={() => onSelectNation(finLeft.id)}
                    className={`cursor-pointer transition-all hover:scale-110 block ${
                      finalTie?.winnerId && finalTie.winnerId !== finLeft.id ? 'opacity-55' : ''
                    }`}
                    title={finLeft.name}
                  >
                    <NationalFlag
                      code={finLeft.code}
                      name={finLeft.name}
                      shape="diamond"
                      size="xl"
                      neonColor={finalTie?.winnerId === finLeft.id ? '#FACC15' : undefined}
                    />
                  </button>
                ) : (
                  <UnknownDiamond size="md" />
                )}
              </div>

              <div
                className="flex-1 h-12 sm:h-14 bg-gradient-to-b from-white via-[#f2f6fb] to-[#dce4ef] text-[#151e34] shadow-[0_12px_28px_rgba(0,0,0,0.45)] flex items-center justify-center px-6"
                style={{
                  clipPath:
                    'polygon(14px 0%, calc(100% - 14px) 0%, 100% 50%, calc(100% - 14px) 100%, 14px 100%, 0% 50%)',
                }}
              >
                <span className="font-display text-base sm:text-lg font-black tracking-widest text-[#151e34] whitespace-nowrap">
                  {getSlotOrientedMatchScore(finalTie ?? undefined, finalLeftId, finalRightId)}
                </span>
              </div>

              <div className="-ml-4 z-10">
                {finRight ? (
                  <button
                    type="button"
                    onClick={() => onSelectNation(finRight.id)}
                    className={`cursor-pointer transition-all hover:scale-110 block ${
                      finalTie?.winnerId && finalTie.winnerId !== finRight.id ? 'opacity-55' : ''
                    }`}
                    title={finRight.name}
                  >
                    <NationalFlag
                      code={finRight.code}
                      name={finRight.name}
                      shape="diamond"
                      size="xl"
                      neonColor={finalTie?.winnerId === finRight.id ? '#FACC15' : undefined}
                    />
                  </button>
                ) : (
                  <UnknownDiamond size="md" />
                )}
              </div>
            </div>
            <div className="text-center text-[10px] font-mono text-sky-200/90">
              {finalTie?.winnerId
                ? `Champion: ${TEAM_BY_ID.get(finalTie.winnerId)?.name}${
                    finalTie.decidedBy === 'penalties'
                      ? ' · Won on Penalties'
                      : finalTie.decidedBy === 'extra_time'
                      ? ' · After Extra Time'
                      : ''
                  }`
                : '13 June 2027 · Championship Final'}
            </div>
          </div>

          {/* Crisp Vertical Connector Line */}
          <div className="w-[2px] h-7 bg-white/80" aria-hidden="true" />

          {/* Bottom Semi-Final: [BEL/GER] VS [NOR/ENG] */}
          <div className="w-full max-w-md space-y-2">
            <div className="text-center font-display text-sm sm:text-base font-bold tracking-[0.3em] text-white/95 uppercase">
              SEMI-FINAL
            </div>
            <div className="relative flex items-center justify-center">
              <div className="-mr-4 z-10">
                <DualQfContenderSlot
                  qfTie={qf4}
                  parentMatch={sf2}
                  defaultIds={['bel', 'ger']}
                  onSelectNation={onSelectNation}
                />
              </div>

              <div
                className="flex-1 h-11 sm:h-12 bg-gradient-to-b from-white via-[#f2f6fb] to-[#dce4ef] text-[#151e34] shadow-[0_10px_24px_rgba(0,0,0,0.45)] flex items-center justify-center px-6"
                style={{
                  clipPath:
                    'polygon(12px 0%, calc(100% - 12px) 0%, 100% 50%, calc(100% - 12px) 100%, 12px 100%, 0% 50%)',
                }}
              >
                <span className="font-display text-sm sm:text-base font-black tracking-widest text-[#151e34] whitespace-nowrap">
                  {getSlotOrientedMatchScore(sf2, qf4?.winnerId, qf2?.winnerId)}
                </span>
              </div>

              <div className="-ml-4 z-10">
                <DualQfContenderSlot
                  qfTie={qf2}
                  parentMatch={sf2}
                  defaultIds={['nor', 'eng']}
                  onSelectNation={onSelectNation}
                />
              </div>
            </div>
            <div className="text-center text-[10px] font-mono text-slate-300/85">
              {sf2?.winnerId
                ? `SF2 Winner: ${TEAM_BY_ID.get(sf2.winnerId)?.name}${
                    sf2.decidedBy === 'penalties'
                      ? ' (Won on Penalties)'
                      : sf2.decidedBy === 'extra_time'
                      ? ' (AET)'
                      : ''
                  }`
                : `${TEAM_BY_ID.get(qf4?.homeTeamId ?? 'bel')?.code ?? 'BEL'}/${TEAM_BY_ID.get(qf4?.awayTeamId ?? 'ger')?.code ?? 'GER'} vs ${TEAM_BY_ID.get(qf2?.homeTeamId ?? 'nor')?.code ?? 'NOR'}/${TEAM_BY_ID.get(qf2?.awayTeamId ?? 'eng')?.code ?? 'ENG'} · 10 Jun 2027`}
            </div>
          </div>
        </div>

        {/* Right: UEFA Nations League Sterling-Silver Trophy & FINALS Brand Lockup */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center space-y-5">
          <div className="relative w-52 sm:w-60 h-72 sm:h-80 rounded-2xl overflow-hidden border border-white/20 bg-[#0d1430] shadow-[0_0_55px_rgba(255,255,255,0.16)]">
            <img
              src={OFFICIAL_TROPHY_IMAGE}
              alt="UEFA Nations League sterling-silver spiral trophy"
              className="w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#12183a]/70 via-transparent to-transparent" />
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3.5 px-4 py-2 rounded-xl bg-[#111736]/90 border border-white/12">
            <NationsLeagueLogo compact inverted />
            <span className="font-display text-3xl sm:text-4xl font-light tracking-[0.18em] text-slate-100 uppercase leading-none">
              FINALS
            </span>
          </div>
        </div>
      </div>

      {/* Automatic Penalty Shootout Broadcast Strip whenever any Finals match was decided on penalties */}
      {(() => {
        const penaltyMatches: Array<{
          tie: KnockoutTie;
          title: string;
          leftId: string | null | undefined;
          rightId: string | null | undefined;
        }> = [];
        if (sf1?.decidedBy === 'penalties') {
          penaltyMatches.push({
            tie: sf1,
            title: 'SEMI-FINAL 1 · PENALTY SHOOTOUT',
            leftId: qf3?.winnerId ?? sf1.homeTeamId,
            rightId: qf1?.winnerId ?? sf1.awayTeamId,
          });
        }
        if (sf2?.decidedBy === 'penalties') {
          penaltyMatches.push({
            tie: sf2,
            title: 'SEMI-FINAL 2 · PENALTY SHOOTOUT',
            leftId: qf4?.winnerId ?? sf2.homeTeamId,
            rightId: qf2?.winnerId ?? sf2.awayTeamId,
          });
        }
        if (finalTie?.decidedBy === 'penalties') {
          penaltyMatches.push({
            tie: finalTie,
            title: '2027 UEFA NATIONS LEAGUE FINAL · PENALTY SHOOTOUT',
            leftId: finalLeftId,
            rightId: finalRightId,
          });
        }
        if (penaltyMatches.length === 0) return null;

        return (
          <div className="max-w-5xl mx-auto mt-6 pt-6 border-t border-white/12 flex flex-wrap items-start justify-center gap-6">
            {penaltyMatches.map(({ tie, title, leftId, rightId }) => {
              const leftTeam = leftId ? TEAM_BY_ID.get(leftId) : undefined;
              const rightTeam = rightId ? TEAM_BY_ID.get(rightId) : undefined;
              const winnerTeam = tie.winnerId ? TEAM_BY_ID.get(tie.winnerId) : undefined;
              if (!leftTeam || !rightTeam || !winnerTeam) return null;
              const shootout = buildPenaltyShootoutData(
                tie.id,
                leftTeam.id,
                rightTeam.id,
                winnerTeam.id,
                winnerTeam.name
              );
              return (
                <PenaltyShootoutCard
                  key={`shootout-${tie.id}`}
                  title={title}
                  teamACode={leftTeam.code}
                  teamBCode={rightTeam.code}
                  teamAKicks={shootout.teamAKicks}
                  teamBKicks={shootout.teamBKicks}
                  winnerBannerText={shootout.winnerBannerText}
                />
              );
            })}
          </div>
        );
      })()}
    </StageBackdrop>
  );
};

export const FinalBroadcastStage: React.FC<{
  finalTie: KnockoutTie | null;
  semiFinals: KnockoutTie[];
  onSelectNation: (teamId: string) => void;
}> = ({ finalTie, semiFinals, onSelectNation }) => {
  const leftId = finalTie?.homeTeamId ?? semiFinals[0]?.winnerId ?? null;
  const rightId = finalTie?.awayTeamId ?? semiFinals[1]?.winnerId ?? null;
  const leftTeam = leftId ? TEAM_BY_ID.get(leftId) : undefined;
  const rightTeam = rightId ? TEAM_BY_ID.get(rightId) : undefined;
  const champion = finalTie?.winnerId ? TEAM_BY_ID.get(finalTie.winnerId) : undefined;

  const leftColors = leftTeam ? getNationalTeamColors(leftTeam.id) : null;
  const rightColors = rightTeam ? getNationalTeamColors(rightTeam.id) : null;

  return (
    <StageBackdrop topRibbon bottomRibbon testId="stage-final">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4">
          <NationsLeagueLogo compact inverted />
          <h3 className="font-display text-4xl sm:text-5xl font-black tracking-[0.08em] text-white uppercase">
            FINAL
          </h3>
          <span className="text-[10px] font-mono px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-sky-200 uppercase">
            13 June 2027
          </span>
        </div>

        {/* Left Finalist Diamond Flag · Center Sterling Spiral Trophy · Right Finalist Diamond Flag */}
        <div className="grid grid-cols-1 md:grid-cols-12 items-center gap-6 py-2">
          <div className="md:col-span-4 flex flex-col items-center gap-3">
            {leftTeam ? (
              <button
                type="button"
                onClick={() => onSelectNation(leftTeam.id)}
                className="group flex flex-col items-center gap-3 cursor-pointer"
              >
                <div
                  className="p-2 transition-transform duration-300 group-hover:scale-105"
                  style={{
                    filter: `drop-shadow(0 0 22px ${leftColors?.accent ?? '#38BDF8'}88)`,
                  }}
                >
                  <NationalFlag
                    code={leftTeam.code}
                    name={leftTeam.name}
                    shape="diamond"
                    size="2xl"
                    neonColor={champion?.id === leftTeam.id ? '#FACC15' : undefined}
                  />
                </div>
                <div className="text-center">
                  <div className="font-display text-xl font-bold tracking-wider uppercase text-white group-hover:text-sky-300">
                    {leftTeam.name}
                  </div>
                  <div className="text-xs font-mono text-slate-300">
                    {finalTie?.leg1HomeGoals !== null && finalTie?.leg1HomeGoals !== undefined
                      ? `Score: ${finalTie.leg1HomeGoals} (SIM)`
                      : `${leftTeam.code} · Finalist 1`}
                  </div>
                </div>
              </button>
            ) : (
              <div className="flex flex-col items-center gap-3">
                <UnknownDiamond size="2xl" />
                <div className="text-xs font-mono text-slate-300 uppercase">Winner Semi-Final 1</div>
              </div>
            )}
          </div>

          <div className="md:col-span-4 flex flex-col items-center justify-center gap-3">
            <div className="relative w-40 sm:w-48 h-56 sm:h-64 rounded-2xl overflow-hidden border border-white/25 bg-[#0a1026] shadow-[0_0_50px_rgba(255,255,255,0.18)]">
              <img
                src={OFFICIAL_TROPHY_IMAGE}
                alt="UEFA Nations League sterling-silver spiral trophy"
                className="w-full h-full object-cover object-center"
              />
            </div>

            {champion ? (
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-400 text-slate-950 font-bold text-xs shadow-lg">
                <Trophy className="w-3.5 h-3.5" />
                <span>
                  {champion.name} · Champion (
                  {finalTie?.decidedBy === 'penalties'
                    ? 'Pens'
                    : finalTie?.decidedBy === 'extra_time'
                    ? 'AET'
                    : 'SIM'}
                  )
                </span>
              </div>
            ) : (
              <div className="text-[11px] font-mono text-sky-200/90 uppercase tracking-widest">
                71 cm Sterling Silver Trophy
              </div>
            )}
          </div>

          <div className="md:col-span-4 flex flex-col items-center gap-3">
            {rightTeam ? (
              <button
                type="button"
                onClick={() => onSelectNation(rightTeam.id)}
                className="group flex flex-col items-center gap-3 cursor-pointer"
              >
                <div
                  className="p-2 transition-transform duration-300 group-hover:scale-105"
                  style={{
                    filter: `drop-shadow(0 0 22px ${rightColors?.accent ?? '#38BDF8'}88)`,
                  }}
                >
                  <NationalFlag
                    code={rightTeam.code}
                    name={rightTeam.name}
                    shape="diamond"
                    size="2xl"
                    neonColor={champion?.id === rightTeam.id ? '#FACC15' : undefined}
                  />
                </div>
                <div className="text-center">
                  <div className="font-display text-xl font-bold tracking-wider uppercase text-white group-hover:text-sky-300">
                    {rightTeam.name}
                  </div>
                  <div className="text-xs font-mono text-slate-300">
                    {finalTie?.leg1AwayGoals !== null && finalTie?.leg1AwayGoals !== undefined
                      ? `Score: ${finalTie.leg1AwayGoals} (SIM)`
                      : `${rightTeam.code} · Finalist 2`}
                  </div>
                </div>
              </button>
            ) : (
              <div className="flex flex-col items-center gap-3">
                <UnknownDiamond size="2xl" />
                <div className="text-xs font-mono text-slate-300 uppercase">Winner Semi-Final 2</div>
              </div>
            )}
          </div>
        </div>

        {finalTie?.decidedBy === 'penalties' && leftTeam && rightTeam && champion && (
          (() => {
            const shootout = buildPenaltyShootoutData(
              finalTie.id,
              leftTeam.id,
              rightTeam.id,
              champion.id,
              champion.name
            );
            return (
              <div className="flex justify-center pt-2">
                <PenaltyShootoutCard
                  title="2027 UEFA NATIONS LEAGUE FINAL · PENALTY SHOOTOUT"
                  teamACode={leftTeam.code}
                  teamBCode={rightTeam.code}
                  teamAKicks={shootout.teamAKicks}
                  teamBKicks={shootout.teamBKicks}
                  winnerBannerText={shootout.winnerBannerText}
                />
              </div>
            );
          })()
        )}
      </div>
    </StageBackdrop>
  );
};

export const KnockoutBroadcastStages: React.FC<KnockoutBroadcastStagesProps> = ({
  quarterFinals,
  playoffs = [],
  semiFinals,
  finalTie,
  onSelectNation,
  defaultTab = 'all',
}) => {
  const [stageTab, setStageTab] = useState<KnockoutStageTab>(defaultTab);

  return (
    <section data-testid="knockout-broadcast-stages" className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            UEFA Broadcast Knockout Representations
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Interactive Quarter-Finals, A/B &amp; B/C Play-offs, Semi-Final bracket flow, and Final Trophy Showdown stages
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Knockout stage broadcast representations"
          className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0c142e] border border-slate-300 dark:border-white/15 max-w-full"
        >
          {(
            [
              { id: 'all', label: 'All Stages' },
              { id: 'qf', label: 'Quarter-Finals' },
              { id: 'playoffs', label: 'Play-offs' },
              { id: 'sf', label: 'Semi-Finals' },
              { id: 'final', label: 'Final' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={stageTab === t.id}
              data-testid={`ko-stage-tab-${t.id}`}
              onClick={() => setStageTab(t.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                stageTab === t.id
                  ? 'unl-active-tab text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={stageTab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2 }}
          className="space-y-6"
        >
          {(stageTab === 'all' || stageTab === 'qf') && (
            <>
              <QuarterFinalLineupBroadcastStage
                quarterFinals={quarterFinals}
                onSelectNation={onSelectNation}
              />
              <QuarterFinalsBroadcastStage
                quarterFinals={quarterFinals}
                onSelectNation={onSelectNation}
              />
            </>
          )}

          {(stageTab === 'all' || stageTab === 'playoffs') && playoffs.length > 0 && (
            <PlayoffsBroadcastStage
              playoffs={playoffs}
              onSelectNation={onSelectNation}
            />
          )}

          {(stageTab === 'all' || stageTab === 'sf') && (
            <SemiFinalsBroadcastStage
              quarterFinals={quarterFinals}
              semiFinals={semiFinals}
              finalTie={finalTie}
              onSelectNation={onSelectNation}
            />
          )}

          {(stageTab === 'all' || stageTab === 'final') && (
            <FinalBroadcastStage
              finalTie={finalTie}
              semiFinals={semiFinals}
              onSelectNation={onSelectNation}
            />
          )}
        </motion.div>
      </AnimatePresence>
    </section>
  );
};
