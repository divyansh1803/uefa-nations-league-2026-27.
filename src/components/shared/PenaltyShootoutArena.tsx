import React, { useId, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Crosshair, Flame, Play, RotateCcw, Sparkles, Target, Zap } from 'lucide-react';
import { InternationalPlayer, NationalTeam } from '../../types/competition';
import { getNationalCaptain } from '../../data/nationalCaptains';
import { getNationalTeamColors } from '../../data/nationalTeamColors';
import { createSeededRng } from '../../engine/simulationEngine';
import { PenaltyShootoutCard } from './BroadcastGraphics';
import { NationalFlag } from './NationalFlag';
import { PersonPortrait } from './PersonPortrait';

export type PenaltyZone = 'Left' | 'Center' | 'Right';
export type PenaltyHeight = 'Top' | 'Low';
export type PenaltyShotStyle = 'Placed Curl' | 'Power Drive' | 'Panenka Chip' | 'Stutter-Step';

export interface ShootoutKickRecord {
  round: number;
  taker: string;
  gkName: string;
  team: 'A' | 'B';
  scored: boolean;
  note: string;
  zone: PenaltyZone;
  height: PenaltyHeight;
  style: PenaltyShotStyle;
  keeperDir: PenaltyZone;
  keeperHeight: PenaltyHeight;
  speedKmh: number;
}

interface PenaltyShootoutArenaProps {
  homeTeam: NationalTeam;
  awayTeam: NationalTeam;
  players: InternationalPlayer[];
  fixtureId?: string;
  initialPreloadedDraw?: boolean;
  compact?: boolean;
  title?: string;
  onSelectNation?: (teamId: string) => void;
}

const ALL_ZONES: PenaltyZone[] = ['Left', 'Center', 'Right'];
const ALL_HEIGHTS: PenaltyHeight[] = ['Top', 'Low'];
const SHOT_STYLES: Array<{
  id: PenaltyShotStyle;
  label: string;
  powerBonus: number;
  convertMod: number;
}> = [
  { id: 'Placed Curl', label: 'Placed Curl', powerBonus: 0, convertMod: 0.04 },
  { id: 'Power Drive', label: 'Power Drive', powerBonus: 18, convertMod: 0.02 },
  { id: 'Panenka Chip', label: 'Panenka Chip', powerBonus: -28, convertMod: -0.04 },
  { id: 'Stutter-Step', label: 'Stutter-Step', powerBonus: -6, convertMod: 0.05 },
];

export function isShootoutComplete(
  kicksList: Array<{ team: 'A' | 'B'; scored: boolean }>
): boolean {
  const aKicks = kicksList.filter((k) => k.team === 'A');
  const bKicks = kicksList.filter((k) => k.team === 'B');
  const aScore = aKicks.filter((k) => k.scored).length;
  const bScore = bKicks.filter((k) => k.scored).length;
  if (aKicks.length <= 5 && bKicks.length <= 5) {
    const remA = 5 - aKicks.length;
    const remB = 5 - bKicks.length;
    if (aScore > bScore + remB || bScore > aScore + remA) return true;
    if (aKicks.length === 5 && bKicks.length === 5 && aScore !== bScore) return true;
    return false;
  }
  return aKicks.length === bKicks.length && aScore !== bScore;
}

function resolveKeeperName(team: NationalTeam, players: InternationalPlayer[]): string {
  const gk = players.find((p) => p.teamId === team.id && p.position === 'GK');
  return gk?.name ?? `${team.code} Goalkeeper`;
}

function resolveTakerName(
  team: NationalTeam,
  players: InternationalPlayer[],
  kickIndex: number
): string {
  const roster = players
    .filter((p) => p.teamId === team.id && p.position !== 'GK')
    .sort((a, b) => b.caps - a.caps);
  return (
    roster[Math.floor(kickIndex / 2) % Math.max(1, roster.length)]?.name ??
    getNationalCaptain(team.id)?.captain ??
    `${team.code} Striker`
  );
}

function buildNextPenaltyKick(
  existingKicks: ShootoutKickRecord[],
  homeTeam: NationalTeam,
  awayTeam: NationalTeam,
  players: InternationalPlayer[],
  zoneChoice: PenaltyZone,
  heightChoice: PenaltyHeight,
  styleChoice: PenaltyShotStyle,
  nonce: number
): ShootoutKickRecord {
  const isTeamA = existingKicks.length % 2 === 0;
  const kickerTeam = isTeamA ? homeTeam : awayTeam;
  const gkTeam = isTeamA ? awayTeam : homeTeam;
  const taker = resolveTakerName(kickerTeam, players, existingKicks.length);
  const gkName = resolveKeeperName(gkTeam, players);

  const seed =
    kickerTeam.eloRating * 13 +
    existingKicks.length * 97 +
    zoneChoice.charCodeAt(0) * 19 +
    heightChoice.charCodeAt(0) * 23 +
    styleChoice.charCodeAt(0) * 11 +
    gkTeam.tactical.defense +
    nonce * 131;
  const rng = createSeededRng(seed);
  const otherZones = ALL_ZONES.filter((z) => z !== zoneChoice);
  const guessChance = styleChoice === 'Stutter-Step' ? 0.25 : 0.35;
  const guessedCorrectly = rng() < guessChance;
  const keeperDir: PenaltyZone = guessedCorrectly
    ? zoneChoice
    : otherZones[rng() < 0.5 ? 0 : 1];
  const keeperHeight: PenaltyHeight = guessedCorrectly && rng() < 0.58 ? heightChoice : rng() < 0.5 ? 'Top' : 'Low';

  const styleMeta = SHOT_STYLES.find((s) => s.id === styleChoice) ?? SHOT_STYLES[0];
  const heightPenalty = heightChoice === 'Top' ? -0.02 : 0.02;
  const baseConvert =
    0.74 +
    (kickerTeam.tactical.setPieces - 70) / 210 +
    styleMeta.convertMod +
    heightPenalty -
    (guessedCorrectly && keeperHeight === heightChoice ? 0.26 : guessedCorrectly ? 0.16 : 0);
  const scored = rng() < Math.max(0.45, Math.min(0.93, baseConvert));
  const speedKmh = Math.round(98 + styleMeta.powerBonus + rng() * 14);

  return {
    round: Math.floor(existingKicks.length / 2) + 1,
    taker,
    gkName,
    team: isTeamA ? 'A' : 'B',
    scored,
    zone: zoneChoice,
    height: heightChoice,
    style: styleChoice,
    keeperDir,
    keeperHeight,
    speedKmh,
    note: scored
      ? `${styleChoice} (${heightChoice} ${zoneChoice}) converted at ${speedKmh} km/h`
      : guessedCorrectly
      ? `Denied! ${gkName.split(' ').slice(-1)[0]} guessed ${zoneChoice}`
      : `Struck the frame (${heightChoice} ${zoneChoice} aim)`,
  };
}

function generateInitialDrawPreview(
  homeTeam: NationalTeam,
  awayTeam: NationalTeam,
  players: InternationalPlayer[],
  fixtureId: string
): ShootoutKickRecord[] {
  let seedVal = 7;
  for (let i = 0; i < fixtureId.length; i++) {
    seedVal += fixtureId.charCodeAt(i) * (i + 1);
  }
  const kicks: ShootoutKickRecord[] = [];
  for (let i = 0; i < 2; i++) {
    const z = ALL_ZONES[(seedVal + i * 2) % ALL_ZONES.length];
    const h = ALL_HEIGHTS[(seedVal + i) % ALL_HEIGHTS.length];
    const st = SHOT_STYLES[(seedVal + i) % SHOT_STYLES.length].id;
    kicks.push(buildNextPenaltyKick(kicks, homeTeam, awayTeam, players, z, h, st, seedVal));
  }
  return kicks;
}

export const PenaltyShootoutArena: React.FC<PenaltyShootoutArenaProps> = ({
  homeTeam,
  awayTeam,
  players,
  fixtureId = 'default-pen',
  initialPreloadedDraw = false,
  compact = false,
  title = 'UEFA NATIONS LEAGUE SHOOTOUT SIMULATOR',
  onSelectNation,
}) => {
  const uid = useId().replace(/:/g, '');
  const [zone, setZone] = useState<PenaltyZone>('Left');
  const [shotHeight, setShotHeight] = useState<PenaltyHeight>('Top');
  const [shotStyle, setShotStyle] = useState<PenaltyShotStyle>('Placed Curl');
  const [showShotMap, setShowShotMap] = useState<boolean>(false);
  const [seedNonce, setSeedNonce] = useState(0);
  const [kicks, setKicks] = useState<ShootoutKickRecord[]>(() =>
    initialPreloadedDraw ? generateInitialDrawPreview(homeTeam, awayTeam, players, fixtureId) : []
  );

  // Sync if fixture or teams change when used inside Match Centre
  const pairKey = `${fixtureId}-${homeTeam.id}-${awayTeam.id}`;
  const [lastPairKey, setLastPairKey] = useState(pairKey);
  if (pairKey !== lastPairKey) {
    setLastPairKey(pairKey);
    setKicks(
      initialPreloadedDraw ? generateInitialDrawPreview(homeTeam, awayTeam, players, fixtureId) : []
    );
    setSeedNonce(0);
  }

  const kicksA = kicks.filter((k) => k.team === 'A');
  const kicksB = kicks.filter((k) => k.team === 'B');
  const scoreA = kicksA.filter((k) => k.scored).length;
  const scoreB = kicksB.filter((k) => k.scored).length;
  const currentRound = Math.floor(kicks.length / 2) + 1;
  const complete = useMemo(() => isShootoutComplete(kicks), [kicks]);
  const winnerTeam = complete ? (scoreA > scoreB ? homeTeam : awayTeam) : null;
  const winnerBannerText = winnerTeam
    ? `${winnerTeam.name.toUpperCase()} WIN ${Math.max(scoreA, scoreB)}-${Math.min(
        scoreA,
        scoreB
      )} ON PENALTIES (SIM)`
    : undefined;

  const isSuddenDeath = currentRound > 5 && !complete;
  const isMatchPoint = useMemo(() => {
    if (complete) return false;
    const diff = Math.abs(scoreA - scoreB);
    const remA = Math.max(0, 5 - kicksA.length);
    const remB = Math.max(0, 5 - kicksB.length);
    return (kicksA.length >= 4 && kicksB.length >= 4 && diff <= 1) || (remA <= 1 && remB <= 1);
  }, [complete, scoreA, scoreB, kicksA.length, kicksB.length]);

  const nextIsA = kicks.length % 2 === 0;
  const nextKickerTeam = nextIsA ? homeTeam : awayTeam;
  const nextGkTeam = nextIsA ? awayTeam : homeTeam;
  const nextTakerName = resolveTakerName(nextKickerTeam, players, kicks.length);
  const nextGkName = resolveKeeperName(nextGkTeam, players);

  const estimatedConversionPct = useMemo(() => {
    const styleMod = SHOT_STYLES.find((s) => s.id === shotStyle)?.convertMod ?? 0;
    const hMod = shotHeight === 'Top' ? -0.02 : 0.02;
    const val = 0.75 + (nextKickerTeam.tactical.setPieces - 70) / 210 + styleMod + hMod;
    return Math.round(Math.max(55, Math.min(91, val * 100)));
  }, [nextKickerTeam, shotStyle, shotHeight]);

  const takeKick = () => {
    if (complete) return;
    setKicks((prev) => {
      if (isShootoutComplete(prev)) return prev;
      return [
        ...prev,
        buildNextPenaltyKick(
          prev,
          homeTeam,
          awayTeam,
          players,
          zone,
          shotHeight,
          shotStyle,
          seedNonce
        ),
      ];
    });
  };

  const simulateAll = () => {
    const nextNonce = complete || kicks.length === 0 ? seedNonce + 1 : seedNonce;
    if (complete || kicks.length === 0) setSeedNonce(nextNonce);
    let cur = complete ? [] : [...kicks];
    let guard = 0;
    while (!isShootoutComplete(cur) && guard < 26) {
      const z =
        guard === 0 && !complete
          ? zone
          : ALL_ZONES[(cur.length + nextNonce) % ALL_ZONES.length];
      const h =
        guard === 0 && !complete
          ? shotHeight
          : ALL_HEIGHTS[(cur.length + nextNonce) % ALL_HEIGHTS.length];
      const st =
        guard === 0 && !complete
          ? shotStyle
          : SHOT_STYLES[(cur.length + nextNonce) % SHOT_STYLES.length].id;
      cur = [
        ...cur,
        buildNextPenaltyKick(cur, homeTeam, awayTeam, players, z, h, st, nextNonce),
      ];
      guard += 1;
    }
    setKicks(cur);
  };

  const resetShootout = () => {
    setKicks([]);
    setSeedNonce((n) => n + 1);
  };

  const lastKick = kicks[kicks.length - 1];
  const targetXMap: Record<PenaltyZone, number> = { Left: 186, Center: 280, Right: 374 };
  const targetYMap: Record<PenaltyHeight, number> = { Top: 48, Low: 92 };
  const previewX = targetXMap[zone];
  const previewY = targetYMap[shotHeight];

  const shotX = lastKick
    ? lastKick.scored
      ? targetXMap[lastKick.zone]
      : lastKick.keeperDir === lastKick.zone
      ? targetXMap[lastKick.zone] + (lastKick.zone === 'Left' ? 12 : lastKick.zone === 'Right' ? -12 : 0)
      : targetXMap[lastKick.zone] + (lastKick.zone === 'Left' ? -24 : 24)
    : 280;
  const shotY = lastKick
    ? lastKick.scored
      ? targetYMap[lastKick.height]
      : lastKick.keeperDir === lastKick.zone
      ? targetYMap[lastKick.height] + 10
      : 28
    : 190;

  const gkTargetX = lastKick
    ? lastKick.keeperDir === 'Left'
      ? -68
      : lastKick.keeperDir === 'Right'
      ? 68
      : 0
    : 0;
  const gkTargetY = lastKick
    ? lastKick.keeperDir !== 'Center'
      ? lastKick.keeperHeight === 'Top'
        ? -14
        : 4
      : 0
    : 0;
  const gkTilt = lastKick
    ? lastKick.keeperDir === 'Left'
      ? -42
      : lastKick.keeperDir === 'Right'
      ? 42
      : 0
    : 0;

  const homeColors = getNationalTeamColors(homeTeam.id);
  const awayColors = getNationalTeamColors(awayTeam.id);
  const kickerTeam = lastKick ? (lastKick.team === 'A' ? homeTeam : awayTeam) : nextKickerTeam;
  const gkTeam = lastKick ? (lastKick.team === 'A' ? awayTeam : homeTeam) : nextGkTeam;
  const kickerColors = lastKick?.team === 'B' ? awayColors : homeColors;
  const gkColors = lastKick?.team === 'B' ? homeColors : awayColors;
  const gkTeamCode = gkTeam.code;

  // Parabolic arc control point (Panenka arcs higher!)
  const styleLift = lastKick?.style === 'Panenka Chip' ? 48 : lastKick?.style === 'Power Drive' ? 14 : 26;
  const ctrlX =
    (280 + shotX) / 2 +
    (lastKick?.style === 'Placed Curl' ? (shotX < 280 ? -28 : 28) : shotX < 280 ? -16 : 16);
  const ctrlY = Math.min(190, shotY) - styleLift;
  const animKey = `${kicks.length}-${seedNonce}`;

  const activeTakerDisplay = lastKick ? lastKick.taker : nextTakerName;
  const activeGkDisplay = lastKick ? lastKick.gkName : nextGkName;

  return (
    <div
      data-testid="penalty-shootout-arena"
      className={`rounded-2xl bg-slate-50 dark:bg-[#081024] border border-sky-500/25 dark:border-sky-400/25 ${
        compact ? 'p-3.5 space-y-3' : 'p-5 space-y-4'
      }`}
    >
      {/* Top Broadcast Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Target className="w-4 h-4 text-[#2B8CE5] shrink-0" />
          <span className="font-display font-bold uppercase tracking-wider text-slate-900 dark:text-white">
            Penalty Shootout Arena
          </span>
          <span className="text-[11px] font-mono font-semibold text-amber-700 dark:text-amber-300">
            · Simulated Tie-Breaker
          </span>
          {(isSuddenDeath || isMatchPoint) && (
            <span className="px-2 py-0.5 rounded bg-rose-500/15 border border-rose-500/35 text-[10px] font-mono font-bold text-rose-600 dark:text-rose-300 uppercase">
              {isSuddenDeath ? `Sudden Death R${currentRound}` : 'Match Point'}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
            <button
              type="button"
              onClick={() => onSelectNation?.(homeTeam.id)}
              className="inline-flex items-center gap-1 hover:text-blue-600 dark:hover:text-sky-400 cursor-pointer"
            >
              <NationalFlag code={homeTeam.code} shape="diamond" size="xs" />
              <span>{homeTeam.code}</span>
            </button>
            <span className="text-slate-400 font-mono">vs</span>
            <button
              type="button"
              onClick={() => onSelectNation?.(awayTeam.id)}
              className="inline-flex items-center gap-1 hover:text-blue-600 dark:hover:text-sky-400 cursor-pointer"
            >
              <span>{awayTeam.code}</span>
              <NationalFlag code={awayTeam.code} shape="diamond" size="xs" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => setShowShotMap((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
              showShotMap
                ? 'bg-[#2B8CE5] border-sky-400 text-white'
                : 'bg-white dark:bg-[#0d1736] border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-200'
            }`}
          >
            <Crosshair className="w-3 h-3" />
            <span>Shot Map ({kicks.length})</span>
          </button>
          <button
            type="button"
            onClick={resetShootout}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-[#0d1736] border border-slate-200 dark:border-white/15 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-sky-400 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Broadcast Taker vs Goalkeeper Matchup HUD */}
      <div className="grid grid-cols-1 sm:grid-cols-3 items-center gap-2.5 rounded-xl bg-white dark:bg-[#0b1530] border border-slate-200 dark:border-white/10 px-3.5 py-2.5 text-xs">
        <div className="flex items-center gap-2.5 min-w-0">
          <PersonPortrait name={activeTakerDisplay} teamId={kickerTeam.id} size="xs" roleLabel="PEN" />
          <div className="min-w-0">
            <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 uppercase">
              {lastKick ? `R${lastKick.round} Taker` : `Next Taker · ${nextKickerTeam.code}`}
            </div>
            <div className="font-bold text-slate-900 dark:text-white truncate">
              {activeTakerDisplay}
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center justify-center text-center">
          <div className="font-mono text-[10px] uppercase tracking-widest text-slate-500 dark:text-slate-400">
            {lastKick ? `${lastKick.style} · ${lastKick.speedKmh} km/h` : `${shotStyle} · Est. Conv`}
          </div>
          <div className="font-mono tabular-nums text-sm font-extrabold text-blue-700 dark:text-sky-300">
            {lastKick
              ? `${lastKick.height} ${lastKick.zone}`
              : `${estimatedConversionPct}% (${shotHeight} ${zone})`}
          </div>
        </div>

        <div className="flex items-center justify-start sm:justify-end gap-2.5 min-w-0">
          <div className="min-w-0 text-left sm:text-right order-2 sm:order-1">
            <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 uppercase">
              Goalkeeper · {gkTeamCode}
            </div>
            <div className="font-bold text-slate-900 dark:text-white truncate">
              {activeGkDisplay}
            </div>
          </div>
          <div className="order-1 sm:order-2">
            <PersonPortrait name={activeGkDisplay} teamId={gkTeam.id} size="xs" roleLabel="GK" />
          </div>
        </div>
      </div>

      {/* Floodlit Broadcast Stadium SVG Stage */}
      <motion.div
        key={`stage-shake-${animKey}`}
        data-testid="penalty-pitch-stage"
        animate={
          lastKick && !lastKick.scored && lastKick.keeperDir !== lastKick.zone
            ? { x: [0, -4, 4, -2, 2, 0] }
            : { x: 0 }
        }
        transition={{ delay: 0.34, duration: 0.28 }}
        className="relative rounded-xl overflow-hidden border border-slate-300 dark:border-sky-400/35 bg-gradient-to-b from-[#060f26] via-[#0b1d3f] to-[#0a3824] p-3 shadow-lg"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2 px-1 text-[11px]">
          <span className="font-mono font-semibold text-sky-300 truncate">
            {lastKick
              ? `R${lastKick.round} · ${lastKick.taker} (${lastKick.team === 'A' ? homeTeam.code : awayTeam.code}) → ${lastKick.height} ${lastKick.zone}`
              : `SPOT READY · ${nextKickerTeam.code} Aim ${shotHeight} ${zone} vs ${awayTeam.code} GK`}
          </span>
          <AnimatePresence mode="wait">
            {lastKick ? (
              <motion.span
                key={`outcome-${animKey}`}
                initial={{ opacity: 0, scale: 0.7, y: -5 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.85 }}
                transition={{ delay: 0.3, type: 'spring', stiffness: 460, damping: 24 }}
                className={`px-2.5 py-0.5 rounded font-mono text-[10px] font-bold tracking-wider shrink-0 ${
                  lastKick.scored
                    ? 'bg-[#22B14C]/25 border border-[#22B14C] text-[#4ADE80]'
                    : lastKick.keeperDir === lastKick.zone
                    ? 'bg-amber-500/25 border border-amber-400 text-amber-200'
                    : 'bg-rose-500/25 border border-rose-400 text-rose-200'
                }`}
              >
                {lastKick.scored
                  ? 'GOAL CONVERTED!'
                  : lastKick.keeperDir === lastKick.zone
                  ? `SAVED BY ${gkTeamCode}!`
                  : 'OFF THE WOODWORK!'}
              </motion.span>
            ) : (
              <motion.span
                key="awaiting-kick"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="px-2.5 py-0.5 rounded font-mono text-[10px] bg-white/10 border border-white/20 text-slate-200 shrink-0"
              >
                SELECT 6-ZONE TARGET &amp; STRIKE
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        <svg
          viewBox="0 0 560 250"
          className={`w-full ${compact ? 'h-44 sm:h-52' : 'h-52 sm:h-64'} select-none`}
          role="img"
          aria-label="Animated UEFA penalty shootout stage with floodlights, net physics, and parabolic ball flight"
        >
          <defs>
            <linearGradient id={`pen-turf-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0e4a2b" />
              <stop offset="55%" stopColor="#146337" />
              <stop offset="100%" stopColor="#187743" />
            </linearGradient>
            <linearGradient id={`pen-flood-l-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="rgba(125,211,252,0.28)" />
              <stop offset="100%" stopColor="rgba(125,211,252,0)" />
            </linearGradient>
            <linearGradient id={`pen-flood-r-${uid}`} x1="1" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(250,204,21,0.2)" />
              <stop offset="100%" stopColor="rgba(250,204,21,0)" />
            </linearGradient>
            <pattern id={`pen-net-${uid}`} width="10" height="10" patternUnits="userSpaceOnUse">
              <path d="M 10 0 L 0 0 0 10" fill="none" stroke="rgba(255,255,255,0.24)" strokeWidth="0.9" />
            </pattern>
          </defs>

          {/* Stadium Night Sky + Animated Sweeping Floodlight Beams */}
          <rect x="0" y="0" width="560" height="122" fill="#061026" />
          <motion.polygon
            points="45,0 165,0 290,122 105,122"
            fill={`url(#pen-flood-l-${uid})`}
            animate={{ opacity: [0.55, 0.9, 0.55] }}
            transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.polygon
            points="515,0 395,0 270,122 455,122"
            fill={`url(#pen-flood-r-${uid})`}
            animate={{ opacity: [0.55, 0.88, 0.55] }}
            transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut' }}
          />
          {/* Crowd Tier Silhouette & Ad Boards */}
          <rect x="0" y="88" width="560" height="22" fill="#0d1b3b" opacity="0.88" />
          <rect x="0" y="109" width="560" height="11" fill="#08132d" stroke="rgba(56,189,248,0.28)" strokeWidth="0.6" />
          <text x="68" y="117" fill="#7DD3FC" fontSize="6.5" fontFamily="JetBrains Mono, monospace" fontWeight="bold" opacity="0.75">
            UEFA NATIONS LEAGUE 2026–27
          </text>
          <text x="415" y="117" fill="#FDE047" fontSize="6.5" fontFamily="JetBrains Mono, monospace" fontWeight="bold" opacity="0.75">
            RESPECT · FAIR PLAY
          </text>

          {/* Mowed Turf Stripes */}
          <rect x="0" y="120" width="560" height="130" fill={`url(#pen-turf-${uid})`} />
          {[0, 1, 2, 3, 4, 5].map((stripe) => (
            <rect
              key={stripe}
              x={stripe * 94}
              y="120"
              width="47"
              height="130"
              fill="rgba(255,255,255,0.03)"
            />
          ))}

          {/* Penalty Box Perspective Lines & Spot */}
          <polygon
            points="78,120 482,120 548,244 12,244"
            fill="none"
            stroke="rgba(255,255,255,0.48)"
            strokeWidth="1.8"
          />
          <path
            d="M 218 244 A 70 42 0 0 1 342 244"
            fill="none"
            stroke="rgba(255,255,255,0.4)"
            strokeWidth="1.5"
          />
          <line x1="125" y1="120" x2="435" y2="120" stroke="rgba(255,255,255,0.82)" strokeWidth="2.4" />
          <circle cx="280" cy="190" r="4.2" fill="#FFFFFF" />

          {/* Goal Net Back + Physics-Style Ripple Bulge when Scored */}
          <motion.path
            key={`net-bulge-${animKey}`}
            d="M 160 36 L 400 36 L 400 120 L 160 120 Z"
            fill={`url(#pen-net-${uid})`}
            animate={
              lastKick?.scored
                ? {
                    d: [
                      'M 160 36 L 400 36 L 400 120 L 160 120 Z',
                      `M 160 36 Q ${shotX} ${Math.max(20, shotY - 12)} 400 36 L 406 120 L 154 120 Z`,
                      'M 160 36 L 400 36 L 400 120 L 160 120 Z',
                    ],
                  }
                : undefined
            }
            transition={{ delay: 0.34, duration: 0.55, ease: 'easeOut' }}
          />
          {lastKick?.scored && (
            <motion.rect
              key={`net-flash-${animKey}`}
              x="160"
              y="36"
              width="240"
              height="84"
              fill={kickerColors.accent === '#FFFFFF' ? '#22B14C' : kickerColors.accent}
              initial={{ opacity: 0.48 }}
              animate={{ opacity: 0 }}
              transition={{ delay: 0.36, duration: 0.6, ease: 'easeOut' }}
            />
          )}

          {/* 6 Clickable Target Zones (Left/Center/Right × Top/Low) */}
          {ALL_ZONES.map((zItem) =>
            ALL_HEIGHTS.map((hItem) => {
              const cx = targetXMap[zItem];
              const cy = targetYMap[hItem];
              const rxX = zItem === 'Left' ? 164 : zItem === 'Center' ? 244 : 324;
              const rxY = hItem === 'Top' ? 38 : 78;
              const selected = zone === zItem && shotHeight === hItem;
              return (
                <g
                  key={`${zItem}-${hItem}`}
                  onClick={() => {
                    setZone(zItem);
                    setShotHeight(hItem);
                  }}
                  className="cursor-pointer"
                >
                  <rect
                    x={rxX}
                    y={rxY}
                    width="72"
                    height="38"
                    rx="5"
                    fill={selected ? 'rgba(56,189,248,0.2)' : 'transparent'}
                    stroke={selected ? 'rgba(56,189,248,0.75)' : 'rgba(255,255,255,0.08)'}
                    strokeDasharray="3 2"
                  />
                  <circle
                    cx={cx}
                    cy={cy}
                    r={selected ? 8.5 : 4.2}
                    fill={selected ? 'rgba(56,189,248,0.22)' : 'none'}
                    stroke={selected ? '#38BDF8' : 'rgba(255,255,255,0.34)'}
                    strokeWidth={selected ? 2 : 1.1}
                  />
                  {selected && (
                    <circle cx={cx} cy={cy} r="2.2" fill="#38BDF8" />
                  )}
                </g>
              );
            })
          )}

          {/* Shot Map Overlay plotting all prior attempts inside Goal Mouth */}
          {showShotMap &&
            kicks.map((k, idx) => {
              const mx = targetXMap[k.zone] + ((idx % 3) - 1) * 9;
              const my = targetYMap[k.height] + (k.scored ? 0 : -10);
              return (
                <g key={`shot-dot-${idx}`}>
                  <circle
                    cx={mx}
                    cy={my}
                    r="5.5"
                    fill={k.scored ? '#22B14C' : '#EF4444'}
                    stroke="#FFFFFF"
                    strokeWidth="1.2"
                    opacity="0.92"
                  />
                  <text
                    x={mx}
                    y={my + 2.5}
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="6"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight="bold"
                  >
                    {k.round}
                  </text>
                </g>
              );
            })}

          {/* Goal Frame (Crossbar & Posts) */}
          <path
            d="M 158 120 L 158 34 L 402 34 L 402 120"
            fill="none"
            stroke="#F8FAFC"
            strokeWidth="4.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Glowing Comet Ball Trajectory Trail */}
          <motion.path
            key={`traj-${zone}-${shotHeight}-${animKey}`}
            d={
              lastKick
                ? `M 280 190 Q ${ctrlX} ${ctrlY} ${shotX} ${shotY}`
                : `M 280 190 Q ${(280 + previewX) / 2} 110 ${previewX} ${previewY}`
            }
            fill="none"
            stroke={lastKick ? kickerColors.accent : '#38BDF8'}
            strokeWidth={lastKick ? '3' : '2'}
            strokeDasharray={lastKick ? '6 4' : '5 4'}
            initial={{ pathLength: 0, opacity: 0.25 }}
            animate={{ pathLength: 1, opacity: lastKick ? 0.9 : 0.68 }}
            transition={{ delay: lastKick ? 0.2 : 0, duration: 0.34, ease: 'easeOut' }}
          />

          {/* Animated Goalkeeper Dive */}
          <motion.g
            key={`gk-${animKey}`}
            initial={{ x: 0, y: 0, rotate: 0 }}
            animate={{
              x: gkTargetX,
              y: gkTargetY,
              rotate: gkTilt,
            }}
            transition={{ delay: lastKick ? 0.2 : 0, type: 'spring', stiffness: 280, damping: 18 }}
            style={{ transformOrigin: '280px 98px' }}
          >
            <ellipse cx="280" cy="118" rx="14" ry="3.5" fill="rgba(0,0,0,0.35)" />
            <rect
              x="268"
              y="72"
              width="24"
              height="32"
              rx="6"
              fill={gkColors.accent === '#FFFFFF' ? '#F5B800' : gkColors.accent}
              stroke="#091026"
              strokeWidth="1.5"
            />
            <circle cx="280" cy="63" r="7.5" fill="#FDE68A" stroke="#091026" strokeWidth="1.4" />
            <line x1="268" y1="78" x2="249" y2="68" stroke="#F5B800" strokeWidth="4.5" strokeLinecap="round" />
            <line x1="292" y1="78" x2="311" y2="68" stroke="#F5B800" strokeWidth="4.5" strokeLinecap="round" />
            <circle cx="248" cy="67" r="4.8" fill="#FFFFFF" stroke="#091026" strokeWidth="1.2" />
            <circle cx="312" cy="67" r="4.8" fill="#FFFFFF" stroke="#091026" strokeWidth="1.2" />
            <line x1="275" y1="104" x2="271" y2="119" stroke="#0F172A" strokeWidth="5" strokeLinecap="round" />
            <line x1="285" y1="104" x2="289" y2="119" stroke="#0F172A" strokeWidth="5" strokeLinecap="round" />
          </motion.g>

          {/* Animated Striker Run-Up + Turf Spray Particles */}
          <motion.g
            key={`striker-${animKey}`}
            initial={lastKick ? { x: 252, y: 234, scale: 1.08 } : { x: 256, y: 222, scale: 1 }}
            animate={
              lastKick
                ? { x: 265, y: 193, scale: 0.96 }
                : { x: 256, y: 222, scale: 1 }
            }
            transition={{ duration: lastKick ? 0.26 : 0.2, ease: [0.22, 1, 0.36, 1] }}
          >
            <ellipse cx="0" cy="18" rx="11" ry="4" fill="rgba(0,0,0,0.42)" />
            <motion.line
              x1="-3"
              y1="6"
              x2="-7"
              y2="17"
              stroke="#0F172A"
              strokeWidth="4.5"
              strokeLinecap="round"
              animate={lastKick ? { x2: [-7, -2, -9] } : {}}
              transition={{ duration: 0.26 }}
            />
            <motion.line
              x1="4"
              y1="6"
              x2="9"
              y2="17"
              stroke="#0F172A"
              strokeWidth="4.5"
              strokeLinecap="round"
              animate={lastKick ? { x2: [9, 15, 13], y2: [17, 10, 15] } : {}}
              transition={{ duration: 0.26 }}
            />
            <rect
              x="-9"
              y="-14"
              width="18"
              height="21"
              rx="4.5"
              fill={kickerColors.primary}
              stroke="#FFFFFF"
              strokeWidth="1.3"
            />
            <circle cx="0" cy="-21" r="6" fill="#FDE68A" stroke="#0F172A" strokeWidth="1.2" />
            <line x1="-9" y1="-10" x2="-15" y2="-3" stroke={kickerColors.primary} strokeWidth="3.5" strokeLinecap="round" />
            <line x1="9" y1="-10" x2="15" y2="-5" stroke={kickerColors.primary} strokeWidth="3.5" strokeLinecap="round" />
          </motion.g>

          {/* 3D Turf Ground Shadow Tracking Underneath Ball */}
          <motion.ellipse
            key={`ball-shadow-${animKey}`}
            cx="280"
            cy="196"
            rx="8"
            ry="3"
            fill="rgba(0,0,0,0.45)"
            initial={{ x: 0, y: 0, opacity: 0.55 }}
            animate={
              lastKick
                ? {
                    x: [0, (ctrlX - 280) * 0.7, shotX - 280],
                    y: [0, -32, -74],
                    scale: [1, 0.85, 0.55],
                    opacity: [0.55, 0.35, 0.15],
                  }
                : { x: 0, y: 0, scale: 1, opacity: 0.5 }
            }
            transition={{ delay: lastKick ? 0.22 : 0, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          />

          {/* Goal Pyro / Save Shockwave Burst */}
          {lastKick && (
            <>
              <motion.circle
                key={`burst-outer-${animKey}`}
                cx={shotX}
                cy={shotY}
                r="22"
                fill="none"
                stroke={lastKick.scored ? '#4ADE80' : lastKick.keeperDir === lastKick.zone ? '#FBBF24' : '#F87171'}
                strokeWidth="2.8"
                initial={{ scale: 0.2, opacity: 0 }}
                animate={{ scale: [0.2, 1.75], opacity: [0.95, 0] }}
                transition={{ delay: 0.35, duration: 0.5, ease: 'easeOut' }}
              />
              {lastKick.scored &&
                [-1, 0, 1].map((dir) => (
                  <motion.circle
                    key={`confetti-${dir}-${animKey}`}
                    cx={shotX}
                    cy={shotY}
                    r="3.2"
                    fill={dir === 0 ? '#FDE047' : kickerColors.accent}
                    initial={{ x: 0, y: 0, opacity: 1 }}
                    animate={{ x: dir * 28, y: -22 + Math.abs(dir) * 8, opacity: 0 }}
                    transition={{ delay: 0.36, duration: 0.55, ease: 'easeOut' }}
                  />
                ))}
            </>
          )}

          {/* Animated Parabolic Ball Flight + Spin */}
          <motion.g
            key={`ball-${animKey}`}
            initial={{ x: 280, y: 190, scale: 1, rotate: 0 }}
            animate={
              lastKick
                ? {
                    x: [280, ctrlX, shotX],
                    y: [190, ctrlY + 12, shotY],
                    scale: [1, 0.86, 0.64],
                    rotate: lastKick.style === 'Power Drive' ? 720 : 480,
                  }
                : { x: 280, y: 190, scale: 1, rotate: 0 }
            }
            transition={{
              delay: lastKick ? 0.22 : 0,
              duration: lastKick ? (lastKick.style === 'Panenka Chip' ? 0.54 : 0.38) : 0.2,
              ease: [0.16, 1, 0.3, 1],
            }}
          >
            <circle cx="0" cy="0" r="9.5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.6" />
            <polygon points="0,-4.8 4,-1 2.8,4 -2.8,4 -4,-1" fill="#0F172A" />
          </motion.g>
        </svg>
      </motion.div>

      {/* Dynamically Centered UEFA Official Shootout Tally & Winner Banner */}
      <div className="flex flex-col items-center gap-3 w-full">
        <PenaltyShootoutCard
          title={title}
          teamACode={homeTeam.code}
          teamBCode={awayTeam.code}
          teamAKicks={kicksA.map((k) => ({ scored: k.scored }))}
          teamBKicks={kicksB.map((k) => ({ scored: k.scored }))}
          teamAScore={scoreA}
          teamBScore={scoreB}
          winnerBannerText={winnerBannerText}
        />
      </div>

      {/* Interactive Aim, Height, Shot Style & Execution Controls */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-center gap-2">
          {ALL_ZONES.map((z) => (
            <motion.button
              key={z}
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => setZone(z)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer whitespace-nowrap shrink-0 ${
                zone === z
                  ? 'border-sky-500 bg-sky-500/20 text-sky-900 dark:text-white'
                  : 'border-slate-200 dark:border-white/12 bg-white dark:bg-[#0d1736] text-slate-700 dark:text-slate-300'
              }`}
            >
              Aim {z}
            </motion.button>
          ))}

          <div className="inline-flex rounded-xl p-0.5 bg-slate-200/80 dark:bg-[#0d1736] border border-slate-200 dark:border-white/12 text-xs">
            {ALL_HEIGHTS.map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => setShotHeight(h)}
                className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                  shotHeight === h
                    ? 'unl-active-tab text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {h} Corner
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2">
          <div className="inline-flex flex-wrap items-center justify-center gap-1 p-1 rounded-xl bg-white dark:bg-[#0d1736] border border-slate-200 dark:border-white/12">
            {SHOT_STYLES.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setShotStyle(st.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                  shotStyle === st.id
                    ? 'bg-slate-900 dark:bg-sky-500 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>

          <motion.button
            type="button"
            whileHover={{ scale: complete ? 1 : 1.03 }}
            whileTap={{ scale: complete ? 1 : 0.96 }}
            disabled={complete}
            onClick={takeKick}
            className="unl-active-tab inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-bold text-white cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Play className="w-3 h-3" />
            <span>
              {complete
                ? `${winnerTeam?.name ?? homeTeam.name} Win ${Math.max(scoreA, scoreB)}-${Math.min(
                    scoreA,
                    scoreB
                  )}`
                : `Take Kick (${currentRound > 5 ? `SD R${currentRound}` : `Round ${currentRound}`})`}
            </span>
          </motion.button>

          <motion.button
            type="button"
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.96 }}
            onClick={simulateAll}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0d1736] text-slate-800 dark:text-slate-100 hover:border-sky-500 dark:hover:border-sky-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-3 h-3 text-amber-500" />
            <span>{complete ? 'Re-Simulate Shootout' : 'Simulate Full Shootout'}</span>
          </motion.button>
        </div>
      </div>

      {/* Kick-by-Kick Sequence Log */}
      {kicks.length > 0 && (
        <div className={`grid grid-cols-1 ${compact ? '' : 'sm:grid-cols-2'} gap-2 pt-1`}>
          <AnimatePresence initial={false}>
            {kicks.map((k, idx) => (
              <motion.div
                key={`${k.round}-${k.team}-${idx}`}
                initial={{ opacity: 0, y: 8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.2, delay: Math.min(idx * 0.02, 0.2) }}
                className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-white dark:bg-[#0d1736] border border-slate-200 dark:border-white/8 text-[11px]"
              >
                <div className="min-w-0">
                  <div className="text-slate-900 dark:text-white font-semibold truncate">
                    R{k.round} ({k.team === 'A' ? homeTeam.code : awayTeam.code}) {k.taker}
                  </div>
                  <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 truncate">
                    {k.style} · {k.height} {k.zone} · {k.speedKmh} km/h
                  </div>
                </div>
                <span
                  className={`shrink-0 ${
                    k.scored
                      ? 'text-emerald-700 dark:text-[#2FC85D] font-bold'
                      : 'text-rose-600 dark:text-[#F04444] font-bold'
                  }`}
                >
                  {k.scored ? 'GOAL' : 'MISSED'}
                </span>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
};
