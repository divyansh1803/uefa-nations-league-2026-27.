import React from 'react';
import { motion } from 'motion/react';
import { Activity, Info, Scale } from 'lucide-react';
import { RefereeBiasProfile } from '../../engine/refereeBiasEngine';

interface RefereeBiasIndicatorProps {
  profile: RefereeBiasProfile;
  onSelectMatch?: (fixtureId: string) => void;
}

const TIER_BADGE_STYLES: Record<
  RefereeBiasProfile['skewTier'],
  { pill: string; bar: string; score: string }
> = {
  Balanced: {
    pill: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35',
    bar: '#10B981',
    score: 'text-emerald-600 dark:text-emerald-300',
  },
  'Moderate Skew': {
    pill: 'bg-amber-500/15 text-amber-700 dark:text-[#F5B800] border-amber-500/40',
    bar: '#F5B800',
    score: 'text-amber-600 dark:text-[#F5B800]',
  },
  'High Statistical Skew': {
    pill: 'bg-rose-500/15 text-rose-700 dark:text-[#F04444] border-rose-500/40',
    bar: '#F04444',
    score: 'text-rose-600 dark:text-[#F04444]',
  },
};

export const RefereeBiasIndicator: React.FC<RefereeBiasIndicatorProps> = ({
  profile,
  onSelectMatch,
}) => {
  const tierStyle = TIER_BADGE_STYLES[profile.skewTier];

  // Clamp needle position to [4%, 96%] for clean visual framing
  const normalizedNeedlePct = Math.max(
    4,
    Math.min(96, 50 + profile.homeAwaySkewPct * 0.46)
  );
  const absSkewWidthPct = Math.min(50, Math.abs(profile.homeAwaySkewPct) * 0.5);
  const isAwaySkew = profile.homeAwaySkewPct >= 0;

  const totalYellows = profile.homeYellowCards + profile.awayYellowCards;
  const homeYellowPct =
    totalYellows > 0 ? Math.round((profile.homeYellowCards / totalYellows) * 100) : 50;
  const totalReds = profile.homeRedCards + profile.awayRedCards;
  const homeRedPct =
    totalReds > 0 ? Math.round((profile.homeRedCards / totalReds) * 100) : 50;

  return (
    <div
      data-testid="referee-bias-indicator"
      className="rounded-xl border border-slate-200 dark:border-white/12 bg-slate-50/85 dark:bg-[#0a1024]/90 p-3.5 space-y-3"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-sky-500/12 border border-sky-500/30 flex items-center justify-center shrink-0">
            <Scale className="w-3.5 h-3.5 text-sky-600 dark:text-sky-300" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <span>Referee Bias Indicator</span>
              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-white/10 text-slate-600 dark:text-slate-300">
                Skew {profile.skewIndex}/100
              </span>
            </div>
            <div className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
              Card Distribution Skew · Past &amp; Simulated Matches
            </div>
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10.5px] font-semibold ${tierStyle.pill}`}
        >
          <Activity className="w-3 h-3" />
          <span>{profile.skewTier}</span>
        </span>
      </div>

      {/* Diverging Home vs Away Skew Meter */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[10.5px] font-mono">
          <span className="text-sky-700 dark:text-sky-300 font-semibold">
            Home Cards ({profile.homeTotalCards})
          </span>
          <span
            className={`font-bold ${
              profile.skewDirection === 'balanced'
                ? 'text-emerald-700 dark:text-emerald-300'
                : profile.skewDirection === 'away_skew'
                ? 'text-amber-700 dark:text-[#F5B800]'
                : 'text-sky-700 dark:text-sky-300'
            }`}
          >
            {profile.directionLabel} ({profile.homeAwaySkewPct > 0 ? '+' : ''}
            {profile.homeAwaySkewPct}%)
          </span>
          <span className="text-amber-700 dark:text-[#F5B800] font-semibold">
            Away Cards ({profile.awayTotalCards})
          </span>
        </div>

        {/* Track */}
        <div className="relative h-3 rounded-full bg-slate-200 dark:bg-[#131d3b] overflow-hidden border border-slate-300/70 dark:border-white/10">
          {/* Center Zero Line */}
          <div className="absolute left-1/2 top-0 bottom-0 w-px bg-slate-400/70 dark:bg-white/30 z-10" />

          {/* Diverging Fill from Center */}
          <motion.div
            key={`${profile.canonicalName}-skew-fill`}
            initial={{ width: 0 }}
            animate={{
              width: `${absSkewWidthPct}%`,
              left: isAwaySkew ? '50%' : `${50 - absSkewWidthPct}%`,
            }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className="absolute top-0 bottom-0"
            style={{
              background: isAwaySkew
                ? 'linear-gradient(90deg, rgba(245,184,0,0.65), rgba(240,68,68,0.85))'
                : 'linear-gradient(270deg, rgba(56,189,248,0.65), rgba(37,99,235,0.85))',
            }}
          />

          {/* Needle Marker */}
          <motion.div
            key={`${profile.canonicalName}-needle`}
            initial={{ left: '50%' }}
            animate={{ left: `${normalizedNeedlePct}%` }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className="absolute top-0 bottom-0 w-1.5 -ml-[3px] rounded-full bg-white shadow-[0_0_6px_rgba(0,0,0,0.45)] z-20"
          />
        </div>

        <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 dark:text-slate-400">
          <span>{profile.homeSharePct}% Home Share</span>
          <span>Balanced (0%)</span>
          <span>{profile.awaySharePct}% Away Share</span>
        </div>
      </div>

      {/* Yellow & Red Distribution Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {/* Yellow Card Distribution */}
        <div className="rounded-lg bg-white/80 dark:bg-[#101835] border border-slate-200 dark:border-white/10 p-2.5 space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-amber-700 dark:text-[#F5B800] flex items-center gap-1.5">
              <span className="w-2 h-3 rounded-[2px] bg-[#F5B800] inline-block" />
              Yellow Card Split
            </span>
            <span
              className={`font-mono font-bold ${
                profile.yellowRateDelta >= 0.6
                  ? 'text-amber-700 dark:text-[#F5B800]'
                  : profile.yellowRateDelta <= -0.6
                  ? 'text-sky-700 dark:text-sky-300'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {profile.yellowRateDelta >= 0 ? '+' : ''}
              {profile.yellowRateDelta}/m vs avg
            </span>
          </div>

          <div className="h-1.5 rounded-full bg-slate-200 dark:bg-[#1a2548] overflow-hidden flex">
            <div
              className="h-full bg-sky-400 transition-all duration-300"
              style={{ width: `${homeYellowPct}%` }}
              title={`Home Yellows: ${profile.homeYellowCards}`}
            />
            <div
              className="h-full bg-[#F5B800] transition-all duration-300"
              style={{ width: `${100 - homeYellowPct}%` }}
              title={`Away Yellows: ${profile.awayYellowCards}`}
            />
          </div>

          <div className="flex items-center justify-between text-[10px] font-mono text-slate-600 dark:text-slate-400">
            <span>
              H: <strong className="text-slate-900 dark:text-white">{profile.homeYellowCards}Y</strong>
            </span>
            <span>
              {profile.yellowRatePerMatch}/m (cohort {profile.cohortYellowPerMatch})
            </span>
            <span>
              A: <strong className="text-slate-900 dark:text-white">{profile.awayYellowCards}Y</strong>
            </span>
          </div>
        </div>

        {/* Red Card Distribution */}
        <div className="rounded-lg bg-white/80 dark:bg-[#101835] border border-slate-200 dark:border-white/10 p-2.5 space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-rose-700 dark:text-[#F04444] flex items-center gap-1.5">
              <span className="w-2 h-3 rounded-[2px] bg-[#E52B2B] inline-block" />
              Red Card Split
            </span>
            <span
              className={`font-mono font-bold ${
                profile.redRateDelta >= 0.15
                  ? 'text-rose-600 dark:text-[#F04444]'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {profile.redSharePct}% share ({profile.redShareDelta >= 0 ? '+' : ''}
              {profile.redShareDelta}%)
            </span>
          </div>

          <div className="h-1.5 rounded-full bg-slate-200 dark:bg-[#1a2548] overflow-hidden flex">
            {totalReds > 0 ? (
              <>
                <div
                  className="h-full bg-sky-400 transition-all duration-300"
                  style={{ width: `${homeRedPct}%` }}
                  title={`Home Reds: ${profile.homeRedCards}`}
                />
                <div
                  className="h-full bg-[#E52B2B] transition-all duration-300"
                  style={{ width: `${100 - homeRedPct}%` }}
                  title={`Away Reds: ${profile.awayRedCards}`}
                />
              </>
            ) : (
              <div className="h-full w-full bg-slate-300 dark:bg-white/10" />
            )}
          </div>

          <div className="flex items-center justify-between text-[10px] font-mono text-slate-600 dark:text-slate-400">
            <span>
              H: <strong className="text-slate-900 dark:text-white">{profile.homeRedCards}R</strong>
            </span>
            <span>
              {profile.redRatePerMatch}/m (cohort {profile.cohortRedPerMatch})
            </span>
            <span>
              A: <strong className="text-slate-900 dark:text-white">{profile.awayRedCards}R</strong>
            </span>
          </div>
        </div>
      </div>

      {/* Match-by-Match Distribution Strip */}
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-1 text-[10.5px]">
          <span className="font-semibold text-slate-700 dark:text-slate-300">
            Match Card Ledger ({profile.officialMatches} official · {profile.simulatedMatches} simulated)
          </span>
          <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
            Sample: {profile.sampleConfidence}
          </span>
        </div>

        {profile.simulatedMatches > 0 && (
          <div className="text-[10.5px] font-mono px-2 py-1 rounded-md bg-sky-500/10 border border-sky-500/25 text-sky-700 dark:text-sky-300">
            Simulated Fixtures Split: {profile.simulatedHomeCards} Home vs {profile.simulatedAwayCards} Away cards across {profile.simulatedMatches} sim match{profile.simulatedMatches === 1 ? '' : 'es'}
          </div>
        )}

        <div className="flex flex-wrap gap-1.5">
          {profile.matchTimeline.map((m) => {
            const homeCards = m.homeYellows + m.homeReds;
            const awayCards = m.awayYellows + m.awayReds;
            return (
              <button
                key={m.fixtureId}
                type="button"
                onClick={() => onSelectMatch?.(m.fixtureId)}
                title={`${m.homeName} (${m.homeYellows}Y/${m.homeReds}R) vs ${m.awayName} (${m.awayYellows}Y/${m.awayReds}R)`}
                className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border text-[10px] font-mono transition-colors ${
                  onSelectMatch
                    ? 'cursor-pointer hover:border-sky-400'
                    : 'cursor-default'
                } bg-white dark:bg-[#101835] border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200`}
              >
                <span className="text-slate-400">MD{m.matchday}</span>
                <span className="font-bold">
                  {m.homeCode}–{m.awayCode}
                </span>
                <span className="text-sky-600 dark:text-sky-300">{homeCards}</span>
                <span className="text-slate-400">:</span>
                <span className="text-amber-600 dark:text-[#F5B800]">{awayCards}</span>
                {(m.homeReds > 0 || m.awayReds > 0) && (
                  <span className="px-1 rounded bg-rose-500/20 text-rose-600 dark:text-[#F04444] font-bold">
                    {m.homeReds + m.awayReds}R
                  </span>
                )}
                {m.isSimulated && (
                  <span className="px-1 rounded bg-sky-500/15 text-sky-600 dark:text-sky-300 text-[9px] font-bold">
                    SIM
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Summary & Disclaimer */}
      <div className="pt-1.5 border-t border-slate-200 dark:border-white/10 space-y-1">
        <p className="text-[11px] text-slate-700 dark:text-slate-300 leading-snug">
          {profile.summaryNote}
        </p>
        <p className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
          <Info className="w-3 h-3 shrink-0 text-slate-400" />
          <span>
            Simulated &amp; modelled statistical card-skew indicator; small samples show natural variance and do not assert real-world officiating bias.
          </span>
        </p>
      </div>
    </div>
  );
};
