import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Award,
  GripVertical,
  Image as ImageIcon,
  Lock,
  RotateCcw,
  Search,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { InternationalPlayer, LeagueId, NationalTeam } from '../../types/competition';
import { TEAM_BY_ID } from '../../data/nationalTeams';
import { HISTORICAL_UNL_FINALS_POTM } from '../../data/potmAwardsData';
import { computeNationSquadPlayers } from '../../engine/squadAnalytics';
import {
  POTF_BUSQUETS_IMAGE,
  POTF_MENDES_IMAGE,
  POTF_TROPHY_IMAGE,
  POTM_TROPHY_IMAGE,
  TOTT_2019_IMAGE,
} from '../../data/teamPhotos';
import { NationalFlag } from '../shared/NationalFlag';
import { MosaicRibbonBar } from '../shared/NationsBrand';
import { PersonPortrait } from '../shared/PersonPortrait';
import {
  UefaPlayerOfTheFinalsBroadcastCard,
  UefaPlayerOfTheFinalsLowerThird,
} from '../shared/UefaBroadcastSuite';

interface TottSlotSpec {
  id: string;
  role: string;
  category: InternationalPlayer['position'];
  x: number;
  y: number;
}

const TOTT_FORMATIONS: Record<string, TottSlotSpec[]> = {
  '4-3-3': [
    { id: 'gk', role: 'GK', category: 'GK', x: 50, y: 86 },
    { id: 'lb', role: 'LB', category: 'DEF', x: 16, y: 68 },
    { id: 'lcb', role: 'LCB', category: 'DEF', x: 38, y: 71 },
    { id: 'rcb', role: 'RCB', category: 'DEF', x: 62, y: 71 },
    { id: 'rb', role: 'RB', category: 'DEF', x: 84, y: 68 },
    { id: 'lcm', role: 'LCM', category: 'MID', x: 26, y: 47 },
    { id: 'cdm', role: 'CDM', category: 'MID', x: 50, y: 52 },
    { id: 'rcm', role: 'RCM', category: 'MID', x: 74, y: 47 },
    { id: 'lw', role: 'LW', category: 'FWD', x: 20, y: 23 },
    { id: 'st', role: 'ST', category: 'FWD', x: 50, y: 16 },
    { id: 'rw', role: 'RW', category: 'FWD', x: 80, y: 23 },
  ],
  '4-2-3-1': [
    { id: 'gk', role: 'GK', category: 'GK', x: 50, y: 86 },
    { id: 'lb', role: 'LB', category: 'DEF', x: 16, y: 69 },
    { id: 'lcb', role: 'LCB', category: 'DEF', x: 38, y: 72 },
    { id: 'rcb', role: 'RCB', category: 'DEF', x: 62, y: 72 },
    { id: 'rb', role: 'RB', category: 'DEF', x: 84, y: 69 },
    { id: 'ldm', role: 'LDM', category: 'MID', x: 36, y: 54 },
    { id: 'rdm', role: 'RDM', category: 'MID', x: 64, y: 54 },
    { id: 'lam', role: 'LAM', category: 'MID', x: 20, y: 34 },
    { id: 'cam', role: 'CAM', category: 'MID', x: 50, y: 34 },
    { id: 'ram', role: 'RAM', category: 'FWD', x: 80, y: 34 },
    { id: 'st', role: 'ST', category: 'FWD', x: 50, y: 15 },
  ],
  '3-4-3': [
    { id: 'gk', role: 'GK', category: 'GK', x: 50, y: 86 },
    { id: 'lcb', role: 'LCB', category: 'DEF', x: 26, y: 70 },
    { id: 'cb', role: 'CB', category: 'DEF', x: 50, y: 72 },
    { id: 'rcb', role: 'RCB', category: 'DEF', x: 74, y: 70 },
    { id: 'lwb', role: 'LWB', category: 'DEF', x: 16, y: 49 },
    { id: 'lcm', role: 'LCM', category: 'MID', x: 38, y: 50 },
    { id: 'rcm', role: 'RCM', category: 'MID', x: 62, y: 50 },
    { id: 'rwb', role: 'RWB', category: 'DEF', x: 84, y: 49 },
    { id: 'lw', role: 'LW', category: 'FWD', x: 22, y: 22 },
    { id: 'st', role: 'ST', category: 'FWD', x: 50, y: 16 },
    { id: 'rw', role: 'RW', category: 'FWD', x: 78, y: 22 },
  ],
  '3-5-2': [
    { id: 'gk', role: 'GK', category: 'GK', x: 50, y: 86 },
    { id: 'lcb', role: 'LCB', category: 'DEF', x: 26, y: 71 },
    { id: 'cb', role: 'CB', category: 'DEF', x: 50, y: 73 },
    { id: 'rcb', role: 'RCB', category: 'DEF', x: 74, y: 71 },
    { id: 'lwb', role: 'LWB', category: 'DEF', x: 16, y: 48 },
    { id: 'lcm', role: 'LCM', category: 'MID', x: 35, y: 46 },
    { id: 'cdm', role: 'CDM', category: 'MID', x: 50, y: 55 },
    { id: 'rcm', role: 'RCM', category: 'MID', x: 65, y: 46 },
    { id: 'rwb', role: 'RWB', category: 'DEF', x: 84, y: 48 },
    { id: 'lst', role: 'LST', category: 'FWD', x: 35, y: 18 },
    { id: 'rst', role: 'RST', category: 'FWD', x: 65, y: 18 },
  ],
};

interface SelectedSlotPlayer {
  id: string;
  name: string;
  teamId: string;
  teamCode: string;
  teamName: string;
  position: InternationalPlayer['position'];
  club: string;
  goals: number;
  assists: number;
}

interface OfficialPotfRecord {
  id: string;
  editionHost: string;
  hostTeamCode: string;
  officialAwardTitle: string;
  winner: string;
  teamId: string;
  presentationMatchVenue: string;
  awardSponsor: string;
  performanceNotes: string;
  trophyImage: string;
  showcaseImage: string;
}

const TOTT_STORAGE_KEY = 'unl_tott_builder_v1';

const HOST_CODE_BY_EDITION: Record<string, string> = {
  'unl-2019-potf': 'POR',
  'unl-2021-potf': 'ITA',
  'unl-2023-potf': 'NED',
  'unl-2025-potf': 'GER',
};

const OFFICIAL_POTF_RECORDS: OfficialPotfRecord[] = HISTORICAL_UNL_FINALS_POTM.map((item) => ({
  id: item.id,
  editionHost: item.editionLabel,
  hostTeamCode: HOST_CODE_BY_EDITION[item.id] ?? item.teamCode,
  officialAwardTitle: item.awardTitle,
  winner: `${item.playerName} (${item.teamName})`,
  teamId: item.teamId,
  presentationMatchVenue: item.presentationMatch,
  awardSponsor: item.awardSponsor,
  performanceNotes: item.performanceNotes,
  trophyImage: item.id === 'unl-2025-potf' ? POTF_MENDES_IMAGE : POTF_TROPHY_IMAGE,
  showcaseImage: item.showcaseImage,
}));

const PlayerOfFinalsAwardEmblem: React.FC<{ className?: string }> = ({
  className = 'w-6 h-6',
}) => (
  <svg
    viewBox="0 0 48 48"
    className={className}
    aria-label="UEFA Nations League Player of the Finals Award Icon"
  >
    <defs>
      <linearGradient id="potf-silver-grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="45%" stopColor="#cbd5e1" />
        <stop offset="100%" stopColor="#64748b" />
      </linearGradient>
      <linearGradient id="potf-gold-ring" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#f5b800" />
        <stop offset="50%" stopColor="#fde047" />
        <stop offset="100%" stopColor="#d97706" />
      </linearGradient>
    </defs>
    <circle cx="24" cy="24" r="22" fill="#0b1536" stroke="url(#potf-gold-ring)" strokeWidth="1.8" />
    {/* Sculptural Sterling Spiral Figure */}
    <path
      d="M24 8 C26.5 8 28 9.8 27.2 12 L25 14 L29 19 C31 21 29.5 24 27 23.5 L24 22 L21 31 L27 31 L26 36 L17 36 L19 25 L16 20 C15 18 17 15.5 19.5 16.5 L22 17.5 L22.5 12 C22.2 10 22.8 8 24 8 Z"
      fill="url(#potf-silver-grad)"
    />
    {/* Plinth */}
    <rect x="16" y="36.5" width="16" height="4" rx="1.2" fill="url(#potf-gold-ring)" />
    {/* Mosaic accent dot */}
    <circle cx="31.5" cy="14" r="2.2" fill="#2fc85d" />
  </svg>
);

const PRESET_2019_FEDEX: SelectedSlotPlayer[] = [
  { id: 'p2019-gk', name: 'Jordan Pickford', teamId: 'eng', teamCode: 'ENG', teamName: 'England', position: 'GK', club: 'Everton', goals: 0, assists: 0 },
  { id: 'p2019-lb', name: 'Raphaël Guerreiro', teamId: 'por', teamCode: 'POR', teamName: 'Portugal', position: 'DEF', club: 'Borussia Dortmund', goals: 0, assists: 1 },
  { id: 'p2019-lcb', name: 'Manuel Akanji', teamId: 'sui', teamCode: 'SUI', teamName: 'Switzerland', position: 'DEF', club: 'Borussia Dortmund', goals: 0, assists: 0 },
  { id: 'p2019-rcb', name: 'Rúben Dias', teamId: 'por', teamCode: 'POR', teamName: 'Portugal', position: 'DEF', club: 'Benfica', goals: 0, assists: 0 },
  { id: 'p2019-rb', name: 'Matthijs de Ligt', teamId: 'ned', teamCode: 'NED', teamName: 'Netherlands', position: 'DEF', club: 'Ajax', goals: 1, assists: 0 },
  { id: 'p2019-lcm', name: 'Bernardo Silva', teamId: 'por', teamCode: 'POR', teamName: 'Portugal', position: 'MID', club: 'Manchester City', goals: 0, assists: 2 },
  { id: 'p2019-cdm', name: 'Marten de Roon', teamId: 'ned', teamCode: 'NED', teamName: 'Netherlands', position: 'MID', club: 'Atalanta', goals: 0, assists: 0 },
  { id: 'p2019-rcm', name: 'Frenkie de Jong', teamId: 'ned', teamCode: 'NED', teamName: 'Netherlands', position: 'MID', club: 'Ajax', goals: 0, assists: 1 },
  { id: 'p2019-lw', name: 'Memphis Depay', teamId: 'ned', teamCode: 'NED', teamName: 'Netherlands', position: 'FWD', club: 'Lyon', goals: 2, assists: 2 },
  { id: 'p2019-st', name: 'Cristiano Ronaldo', teamId: 'por', teamCode: 'POR', teamName: 'Portugal', position: 'FWD', club: 'Juventus', goals: 3, assists: 0 },
  { id: 'p2019-rw', name: 'Kevin Mbabu', teamId: 'sui', teamCode: 'SUI', teamName: 'Switzerland', position: 'DEF', club: 'Young Boys', goals: 0, assists: 1 },
];

interface TeamOfTournamentBuilderProps {
  teams: NationalTeam[];
  players: InternationalPlayer[];
  onSelectNation: (teamId: string) => void;
}

function playerToSlot(p: InternationalPlayer): SelectedSlotPlayer {
  return {
    id: p.id,
    name: p.name,
    teamId: p.teamId,
    teamCode: p.teamCode,
    teamName: p.teamName,
    position: p.position,
    club: p.club,
    goals: p.cycle2026Goals ?? p.unlGoals,
    assists: p.cycle2026Assists ?? p.unlAssists,
  };
}

function buildBest2026Preset(
  players: InternationalPlayer[],
  formation: string
): Record<string, SelectedSlotPlayer | null> {
  const slots = TOTT_FORMATIONS[formation] ?? TOTT_FORMATIONS['4-3-3'];
  const used = new Set<string>();
  const sorted = [...players].sort(
    (a, b) =>
      (b.cycle2026Goals ?? b.unlGoals) * 2 +
      (b.cycle2026Assists ?? b.unlAssists) * 1.5 -
      ((a.cycle2026Goals ?? a.unlGoals) * 2 + (a.cycle2026Assists ?? a.unlAssists) * 1.5)
  );
  const out: Record<string, SelectedSlotPlayer | null> = {};
  for (const s of slots) {
    const pick =
      sorted.find((p) => p.position === s.category && !used.has(p.id)) ??
      sorted.find((p) => !used.has(p.id));
    if (pick) {
      used.add(pick.id);
      out[s.id] = playerToSlot(pick);
    } else {
      out[s.id] = null;
    }
  }
  return out;
}

export const TeamOfTournamentBuilder: React.FC<TeamOfTournamentBuilderProps> = ({
  teams,
  players,
  onSelectNation,
}) => {
  const [formation, setFormation] = useState<string>('4-3-3');
  const [slotMap, setSlotMap] = useState<Record<string, SelectedSlotPlayer | null>>(() => {
    try {
      const raw = typeof window !== 'undefined' ? window.localStorage.getItem(TOTT_STORAGE_KEY) : null;
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.slotMap) return parsed.slotMap;
      }
    } catch {
      // ignore storage errors
    }
    return buildBest2026Preset(players, '4-3-3');
  });

  const [activeSlotId, setActiveSlotId] = useState<string>('st');
  const [poolSearch, setPoolSearch] = useState('');
  const [poolPos, setPoolPos] = useState<'ALL' | InternationalPlayer['position']>('ALL');
  const [poolLeague, setPoolLeague] = useState<'ALL' | LeagueId>('ALL');
  const [onlyLatestXi, setOnlyLatestXi] = useState<boolean>(false);
  const [draggedPoolPlayer, setDraggedPoolPlayer] = useState<SelectedSlotPlayer | null>(null);
  const [draggedFromSlotId, setDraggedFromSlotId] = useState<string | null>(null);

  const [selectedGalleryRowId, setSelectedGalleryRowId] = useState<string>('unl-2025-potf');

  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(TOTT_STORAGE_KEY, JSON.stringify({ formation, slotMap }));
      }
    } catch {
      // ignore
    }
  }, [formation, slotMap]);

  const activeSlots = TOTT_FORMATIONS[formation] ?? TOTT_FORMATIONS['4-3-3'];

  const unifiedPool = useMemo(() => {
    const dbByKey = new Map<string, InternationalPlayer>();
    for (const p of players) {
      dbByKey.set(`${p.teamId}:${p.name.toLowerCase()}`, p);
    }

    const combined: Array<
      SelectedSlotPlayer & {
        league: LeagueId;
        isLatestStarter: boolean;
        rating: number;
        roleLabel: string;
      }
    > = [];
    const seen = new Set<string>();

    for (const t of teams) {
      const squad = computeNationSquadPlayers(t, players);
      for (const sp of squad) {
        const key = `${sp.teamId}:${sp.name.toLowerCase()}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const dbMatch = dbByKey.get(key);
        combined.push({
          id: sp.id,
          name: sp.name,
          teamId: sp.teamId,
          teamCode: sp.teamCode,
          teamName: sp.teamName,
          position: sp.category,
          club: dbMatch?.club ?? sp.club,
          goals: dbMatch ? dbMatch.cycle2026Goals ?? dbMatch.unlGoals : sp.unlGoals ?? 0,
          assists: dbMatch ? dbMatch.cycle2026Assists ?? dbMatch.unlAssists : sp.unlAssists ?? 0,
          league: sp.league,
          isLatestStarter: sp.isLatestStarter,
          rating: sp.rating,
          roleLabel: sp.roleLabel,
        });
      }
    }

    return combined;
  }, [teams, players]);

  const filteredPool = useMemo(() => {
    const q = poolSearch.trim().toLowerCase();
    return unifiedPool
      .filter((p) => {
        if (onlyLatestXi && !p.isLatestStarter) return false;
        if (poolPos !== 'ALL' && p.position !== poolPos) return false;
        if (poolLeague !== 'ALL' && p.league !== poolLeague) return false;
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          p.teamName.toLowerCase().includes(q) ||
          p.teamCode.toLowerCase().includes(q) ||
          p.club.toLowerCase().includes(q) ||
          p.roleLabel.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const scoreA = a.goals * 2 + a.assists * 1.5 + (a.isLatestStarter ? 2 : 0) + a.rating * 0.1;
        const scoreB = b.goals * 2 + b.assists * 1.5 + (b.isLatestStarter ? 2 : 0) + b.rating * 0.1;
        return scoreB - scoreA;
      })
      .slice(0, q || onlyLatestXi ? 250 : 140);
  }, [unifiedPool, poolSearch, poolPos, poolLeague, onlyLatestXi]);

  const assignPlayerToSlot = (targetSlotId: string, player: SelectedSlotPlayer) => {
    setSlotMap((prev) => {
      const next = { ...prev };
      // Remove duplicate player if already placed elsewhere
      for (const k of Object.keys(next)) {
        if (next[k]?.id === player.id) {
          next[k] = null;
        }
      }
      next[targetSlotId] = player;
      return next;
    });
    setActiveSlotId(targetSlotId);
  };

  const handleDropOnSlot = (targetSlotId: string) => {
    if (draggedPoolPlayer) {
      assignPlayerToSlot(targetSlotId, draggedPoolPlayer);
      setDraggedPoolPlayer(null);
      return;
    }
    if (draggedFromSlotId && draggedFromSlotId !== targetSlotId) {
      setSlotMap((prev) => {
        const next = { ...prev };
        const sourcePlayer = next[draggedFromSlotId] ?? null;
        const targetPlayer = next[targetSlotId] ?? null;
        next[targetSlotId] = sourcePlayer;
        next[draggedFromSlotId] = targetPlayer;
        return next;
      });
      setDraggedFromSlotId(null);
      setActiveSlotId(targetSlotId);
    }
  };

  const load2019Preset = () => {
    setFormation('4-3-3');
    const slots = TOTT_FORMATIONS['4-3-3'];
    const map: Record<string, SelectedSlotPlayer | null> = {};
    slots.forEach((s, idx) => {
      map[s.id] = PRESET_2019_FEDEX[idx] ?? null;
    });
    setSlotMap(map);
  };

  const load2026Preset = () => {
    setSlotMap(buildBest2026Preset(players, formation));
  };

  const filledCount = activeSlots.filter((s) => Boolean(slotMap[s.id])).length;
  const assignedPlayerIds = useMemo(
    () =>
      new Set(
        Object.values(slotMap)
          .filter((p): p is SelectedSlotPlayer => Boolean(p))
          .map((p) => p.id)
      ),
    [slotMap]
  );

  const selectedGalleryRow =
    OFFICIAL_POTF_RECORDS.find((r) => r.id === selectedGalleryRowId) ??
    OFFICIAL_POTF_RECORDS[OFFICIAL_POTF_RECORDS.length - 1];
  const selectedBroadcastTeam =
    TEAM_BY_ID.get(selectedGalleryRow?.teamId ?? 'por') ?? teams[0];

  return (
    <section
      data-testid="team-of-tournament-builder"
      className="w-full max-w-full min-w-0 overflow-x-hidden space-y-6"
    >
      {/* 1. Interactive Drag-and-Drop Team of the Tournament Pitch Builder */}
      <div className="unl-glass w-full min-w-0 rounded-2xl border border-slate-200 dark:border-sky-400/25 p-3.5 sm:p-5 space-y-4 overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-200 dark:border-white/10 pb-4 min-w-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Users className="w-5 h-5 text-blue-600 dark:text-sky-300 shrink-0" />
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                Interactive Team of the Tournament Builder
              </h2>
              <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold shrink-0">
                {filledCount}/11 SELECTED · DRAG &amp; DROP
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              Drag any player from the 54-nation squad pool onto a formation slot, drag slots to swap positions, or click a slot + player to assign.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 min-w-0 max-w-full">
            {Object.keys(TOTT_FORMATIONS).map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setFormation(fmt)}
                className={`px-2.5 py-1 rounded-lg font-mono text-xs font-bold cursor-pointer ${
                  formation === fmt
                    ? 'unl-active-tab text-white'
                    : 'bg-slate-100 dark:bg-[#0a1024] border border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-300'
                }`}
              >
                {fmt}
              </button>
            ))}
            <button
              type="button"
              onClick={load2026Preset}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>2026–27 Best XI</span>
            </button>
            <button
              type="button"
              onClick={load2019Preset}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>2019 FedEx XI</span>
            </button>
            <button
              type="button"
              onClick={() => setSlotMap({})}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-white/10 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch min-w-0">
          {/* Left 7 Cols: Drag-and-Drop Pitch Canvas */}
          <div className="lg:col-span-7 w-full min-w-0">
            <div
              className="relative w-full h-[420px] sm:h-[490px] lg:h-[540px] rounded-2xl overflow-hidden border-2 border-emerald-950/75 dark:border-emerald-400/25 shadow-2xl select-none"
              style={{
                background:
                  'repeating-linear-gradient(180deg, #0b3a24 0%, #0b3a24 10%, #0f472d 10%, #0f472d 20%)',
              }}
            >
              <svg
                viewBox="0 0 100 110"
                preserveAspectRatio="none"
                className="absolute inset-0 w-full h-full pointer-events-none"
                aria-hidden="true"
              >
                <rect x="4" y="4" width="92" height="102" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="0.6" />
                <line x1="4" y1="55" x2="96" y2="55" stroke="rgba(255,255,255,0.38)" strokeWidth="0.6" />
                <circle cx="50" cy="55" r="10.5" fill="none" stroke="rgba(255,255,255,0.38)" strokeWidth="0.6" />
                <rect x="23" y="4" width="54" height="15" fill="none" stroke="rgba(255,255,255,0.38)" strokeWidth="0.6" />
                <rect x="23" y="91" width="54" height="15" fill="none" stroke="rgba(255,255,255,0.38)" strokeWidth="0.6" />
              </svg>

              {activeSlots.map((slot) => {
                const assigned = slotMap[slot.id] ?? null;
                const isActive = activeSlotId === slot.id;
                return (
                  <div
                    key={slot.id}
                    draggable={Boolean(assigned)}
                    onDragStart={() => {
                      if (assigned) {
                        setDraggedFromSlotId(slot.id);
                        setDraggedPoolPlayer(null);
                      }
                    }}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      handleDropOnSlot(slot.id);
                    }}
                    onClick={() => setActiveSlotId(slot.id)}
                    style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
                    data-testid={`tott-slot-${slot.id}`}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center cursor-pointer transition-transform touch-manipulation ${
                      isActive ? 'z-30 scale-105 sm:scale-110' : 'z-20 hover:scale-105'
                    }`}
                  >
                    <div
                      className={`relative w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl border-2 flex items-center justify-center shadow-xl transition-all ${
                        assigned
                          ? 'bg-[#071028]/95 border-amber-300/85'
                          : isActive
                          ? 'bg-sky-500/40 border-white border-dashed'
                          : 'bg-[#071028]/65 border-white/45 border-dashed'
                      } ${isActive ? 'ring-2 ring-sky-300/80 ring-offset-1 ring-offset-[#0b3a24]' : ''}`}
                    >
                      {assigned ? (
                        <>
                          <PersonPortrait
                            name={assigned.name}
                            teamId={assigned.teamId}
                            size="xs"
                            shape="circle"
                          />
                          <div className="absolute -bottom-1.5 -right-1.5 pointer-events-none">
                            <NationalFlag code={assigned.teamCode} shape="diamond" size="xs" />
                          </div>
                        </>
                      ) : (
                        <span className="font-mono text-[9px] sm:text-[10px] font-bold text-white/90">
                          +{slot.role}
                        </span>
                      )}
                      <span className="absolute -top-2 -left-1.5 px-1 rounded bg-[#050814] text-[#F5B800] border border-white/25 font-mono text-[8px] font-bold leading-tight pointer-events-none">
                        {slot.role}
                      </span>
                    </div>
                    <span className="mt-1 px-1.5 sm:px-2 py-0.5 rounded bg-[#050814]/92 text-white border border-white/25 text-[9px] sm:text-[10px] font-bold whitespace-nowrap max-w-[76px] sm:max-w-[104px] truncate shadow pointer-events-none">
                      {assigned ? assigned.name.split(' ').slice(-1)[0] : `Drop ${slot.role}`}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right 5 Cols: Searchable Draggable Player Pool */}
          <div className="lg:col-span-5 w-full min-w-0 rounded-2xl border border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-[#0a1024] p-3.5 sm:p-4 flex flex-col gap-3 lg:h-[540px] overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs shrink-0 min-w-0">
              <span className="font-bold text-slate-900 dark:text-white min-w-0">
                Player Pool · Drag or Click to Assign{' '}
                <span className="text-blue-600 dark:text-sky-300 font-mono">
                  [{activeSlots.find((s) => s.id === activeSlotId)?.role ?? 'SLOT'}]
                </span>
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setOnlyLatestXi((prev) => !prev)}
                  className={`px-2 py-1 rounded-md text-[10px] font-mono font-bold border transition-colors cursor-pointer ${
                    onlyLatestXi
                      ? 'bg-emerald-600 text-white border-emerald-500'
                      : 'bg-white dark:bg-[#101835] text-slate-600 dark:text-slate-300 border-slate-300 dark:border-white/15'
                  }`}
                >
                  {onlyLatestXi ? 'Latest XI ✓' : 'Latest XI'}
                </button>
                <span className="font-mono text-[10px] text-slate-500 tabular-nums">{filteredPool.length} shown</span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 shrink-0 w-full min-w-0">
              <div className="relative col-span-2 sm:flex-1 sm:min-w-[140px] min-w-0">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={poolSearch}
                  onChange={(e) => setPoolSearch(e.target.value)}
                  placeholder="Search player, nation, role, club..."
                  className="w-full min-w-0 pl-8 pr-2.5 py-1.5 rounded-lg bg-white dark:bg-[#101835] border border-slate-300 dark:border-white/15 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-400/60"
                />
              </div>
              <select
                value={poolPos}
                onChange={(e) => setPoolPos(e.target.value as 'ALL' | InternationalPlayer['position'])}
                aria-label="Filter player pool by position"
                className="w-full min-w-0 sm:w-auto px-2 py-1.5 rounded-lg bg-white dark:bg-[#101835] border border-slate-300 dark:border-white/15 text-xs text-slate-900 dark:text-white shrink-0"
              >
                <option value="ALL">All Pos</option>
                <option value="GK">GK</option>
                <option value="DEF">DEF</option>
                <option value="MID">MID</option>
                <option value="FWD">FWD</option>
              </select>
              <select
                value={poolLeague}
                onChange={(e) => setPoolLeague(e.target.value as 'ALL' | LeagueId)}
                aria-label="Filter player pool by league"
                className="w-full min-w-0 sm:w-auto px-2 py-1.5 rounded-lg bg-white dark:bg-[#101835] border border-slate-300 dark:border-white/15 text-xs text-slate-900 dark:text-white shrink-0"
              >
                <option value="ALL">All Lgs</option>
                <option value="A">Lg A</option>
                <option value="B">Lg B</option>
                <option value="C">Lg C</option>
                <option value="D">Lg D</option>
              </select>
            </div>

            <div className="flex-1 min-h-[280px] max-h-[420px] lg:min-h-0 lg:max-h-none overflow-y-auto overflow-x-hidden overscroll-contain space-y-1.5 pr-1 w-full">
              {filteredPool.map((p) => {
                const isAssigned = assignedPlayerIds.has(p.id);
                const slotObj: SelectedSlotPlayer = {
                  id: p.id,
                  name: p.name,
                  teamId: p.teamId,
                  teamCode: p.teamCode,
                  teamName: p.teamName,
                  position: p.position,
                  club: p.club,
                  goals: p.goals,
                  assists: p.assists,
                };
                return (
                  <div
                    key={p.id}
                    draggable
                    onDragStart={() => {
                      setDraggedPoolPlayer(slotObj);
                      setDraggedFromSlotId(null);
                    }}
                    onClick={() => assignPlayerToSlot(activeSlotId, slotObj)}
                    className={`w-full min-w-0 overflow-hidden flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border transition-colors cursor-grab active:cursor-grabbing ${
                      isAssigned
                        ? 'bg-emerald-50/90 dark:bg-emerald-950/35 border-emerald-400/60 dark:border-emerald-400/40'
                        : 'bg-white dark:bg-[#101835] border-slate-200 dark:border-white/10 hover:border-blue-500 dark:hover:border-sky-400'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <GripVertical className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="shrink-0 flex items-center">
                        <NationalFlag code={p.teamCode} size="xs" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white min-w-0">
                          <span className="truncate">{p.name}</span>
                          {p.isLatestStarter && (
                            <span className="px-1 py-0 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-mono text-[9px] font-bold shrink-0">
                              XI
                            </span>
                          )}
                          {isAssigned && (
                            <span className="px-1 py-0 rounded bg-sky-500/15 text-sky-700 dark:text-sky-300 font-mono text-[9px] font-bold shrink-0">
                              IN XI
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                          {p.roleLabel || p.position} · {p.teamName} · {p.club}
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0 font-mono tabular-nums pl-1">
                      <div className="text-[11px] font-bold text-emerald-700 dark:text-[#2FC85D] whitespace-nowrap">
                        {p.goals > 0 || p.assists > 0 ? `${p.goals}G ${p.assists}A` : `OVR ${p.rating}`}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* 2. Permanent Official UEFA Nations League — Player of the Finals (2019–2025) Honour Roll */}
      <div className="w-full max-w-full min-w-0 rounded-2xl overflow-hidden border border-sky-400/25 bg-gradient-to-b from-[#0b132b] via-[#0e193a] to-[#080f24] text-white shadow-2xl">
        <div className="p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/12 bg-white/[0.02] min-w-0">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.18em] text-[#F5B800] font-bold">
              <PlayerOfFinalsAwardEmblem className="w-5 h-5 shrink-0" />
              <span>Official Finals Silverware &amp; Permanent Honour Roll</span>
            </div>
            <h3 className="font-display text-xl sm:text-2xl font-bold text-white mt-0.5">
              UEFA Nations League — Player of the Finals (2019–2025)
            </h3>
            <p className="text-xs text-slate-300 mt-1">
              Click any official edition row below to spotlight its winner and presentation visuals in the live UEFA TV Broadcast panel.
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.06] border border-amber-400/35 text-[10px] font-mono font-bold uppercase tracking-wider text-amber-300 shrink-0 self-start sm:self-auto">
            <Lock className="w-3.5 h-3.5" />
            <span>Verified Official Archive</span>
          </div>
        </div>

        <div className="w-full max-w-full overflow-x-auto p-3.5 sm:p-5">
          <table className="w-full text-left text-xs border-separate border-spacing-y-2.5" data-testid="official-potf-table">
            <thead>
              <tr className="text-[10px] font-mono uppercase tracking-[0.14em] text-sky-300/90">
                <th className="pb-2 pl-3 pr-2">Trophy</th>
                <th className="pb-2 px-3">Edition &amp; Host</th>
                <th className="pb-2 px-3">Official Award Title &amp; Sponsor</th>
                <th className="pb-2 px-3">Winner &amp; Nation</th>
                <th className="pb-2 px-3">Presentation Match &amp; Venue</th>
                <th className="pb-2 pl-3 pr-4">Tournament Performance &amp; Notes</th>
              </tr>
            </thead>
            <tbody>
              {OFFICIAL_POTF_RECORDS.map((row) => {
                const isSelected = selectedGalleryRow?.id === row.id;
                const winnerTeam = TEAM_BY_ID.get(row.teamId) ?? teams[0];
                const cleanWinnerName = row.winner.replace(/\s*\(.*?\)\s*/g, '').trim();
                const [matchLine, venueLine] = row.presentationMatchVenue.split(/\s*·\s*(.+)/);
                const resolvedHostCode =
                  row.hostTeamCode || HOST_CODE_BY_EDITION[row.id] || winnerTeam.code;

                return (
                  <tr
                    key={row.id}
                    onClick={() => setSelectedGalleryRowId(row.id)}
                    className={`transition-all cursor-pointer align-middle ${
                      isSelected
                        ? 'bg-gradient-to-r from-[#17285c] via-[#13224c] to-[#0f1b3f] ring-1 ring-amber-400/75 shadow-lg'
                        : 'bg-white/[0.04] hover:bg-white/[0.08]'
                    }`}
                  >
                    {/* 1. Uncropped Studio Trophy Pedestal + Award Crest */}
                    <td className="py-3 pl-3 pr-2 rounded-l-xl">
                      <div className="relative w-14 h-16 rounded-xl bg-gradient-to-b from-[#172347] to-[#060b1c] border border-amber-400/40 p-1 flex items-center justify-center shadow-inner">
                        <img
                          src={row.trophyImage}
                          alt={`${row.officialAwardTitle} Trophy`}
                          referrerPolicy="no-referrer"
                          className={`w-full h-full ${
                            row.trophyImage === POTF_MENDES_IMAGE
                              ? 'object-cover object-top rounded-lg'
                              : 'object-contain object-center'
                          }`}
                        />
                        <div className="absolute -bottom-1.5 -right-1.5">
                          <PlayerOfFinalsAwardEmblem className="w-5 h-5 drop-shadow" />
                        </div>
                      </div>
                    </td>

                    {/* 2. Edition & Host with Host Diamond Flag */}
                    <td className="py-3 px-3 min-w-[155px]">
                      <div className="flex items-center gap-2.5">
                        <NationalFlag code={resolvedHostCode} shape="diamond" size="sm" />
                        <div>
                          <div className="font-display text-sm font-black tracking-wide text-white">
                            {row.editionHost}
                          </div>
                          <div className="text-[10px] font-mono text-sky-300 uppercase">
                            Host: {resolvedHostCode}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* 3. Official Award Title & Sponsor Badge */}
                    <td className="py-3 px-3 min-w-[195px]">
                      <div className="space-y-1">
                        <div className="font-semibold text-white leading-snug">
                          {row.officialAwardTitle}
                        </div>
                        <span className="inline-block px-2 py-0.5 rounded-md bg-white/10 border border-white/15 font-mono text-[10px] text-amber-300">
                          {row.awardSponsor}
                        </span>
                      </div>
                    </td>

                    {/* 4. Winner Portrait + Nation Flag + Name */}
                    <td className="py-3 px-3 min-w-[205px]">
                      <div className="flex items-center gap-2.5">
                        <PersonPortrait
                          name={cleanWinnerName || row.winner}
                          teamId={winnerTeam.id}
                          size="sm"
                          shape="circle"
                        />
                        <div className="min-w-0">
                          <div className="font-display text-sm font-black text-white truncate">
                            {cleanWinnerName || row.winner}
                          </div>
                          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono text-emerald-300">
                            <NationalFlag code={winnerTeam.code} shape="diamond" size="xs" />
                            <span>{winnerTeam.name}</span>
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* 5. Presentation Match & Venue */}
                    <td className="py-3 px-3 min-w-[235px]">
                      <div className="space-y-0.5">
                        <div className="font-bold text-amber-300">{matchLine}</div>
                        {venueLine && (
                          <div className="text-[11px] text-slate-300 leading-snug">{venueLine}</div>
                        )}
                      </div>
                    </td>

                    {/* 6. Tournament Performance & Notes */}
                    <td className="py-3 pl-3 pr-4 min-w-[240px] text-slate-200 leading-relaxed rounded-r-xl">
                      {row.performanceNotes}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <MosaicRibbonBar heightClass="h-1.5" />
      </div>

      {/* 3. Live UEFA Broadcast Card + Uncropped Official Archive Gallery (2019–2025) */}
      <div className="w-full max-w-full min-w-0 space-y-4">
        {selectedGalleryRow && selectedBroadcastTeam && (
          <UefaPlayerOfTheFinalsBroadcastCard
            editionLabel={selectedGalleryRow.editionHost}
            awardTitle={selectedGalleryRow.officialAwardTitle}
            playerName={selectedGalleryRow.winner.replace(/\s*\(.*?\)\s*/g, '')}
            team={selectedBroadcastTeam}
            presentationMatch={selectedGalleryRow.presentationMatchVenue}
            awardSponsor={selectedGalleryRow.awardSponsor}
            performanceNotes={selectedGalleryRow.performanceNotes}
            showcaseImage={selectedGalleryRow.showcaseImage}
            onSelectNation={onSelectNation}
          />
        )}

        <div className="unl-glass w-full max-w-full min-w-0 rounded-2xl border border-slate-200 dark:border-white/12 p-3.5 sm:p-5 space-y-4 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <ImageIcon className="w-4 h-4 text-amber-500 dark:text-[#F5B800] shrink-0" />
              <h3 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                Player of the Finals &amp; Team of the Tournament Official Visuals (2019–2025)
              </h3>
            </div>
            <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
              Click any showcase card to load its edition in the live UEFA broadcast bar above
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch w-full min-w-0">
            {/* 2025 FEATURED HERO CARD (7 Cols): Nuno Mendes Portrait + Trophy Presentation + Live Broadcast Lower-Third */}
            <motion.button
              type="button"
              whileHover={{ y: -3 }}
              onClick={() => setSelectedGalleryRowId('unl-2025-potf')}
              className={`lg:col-span-7 w-full min-w-0 text-left rounded-2xl overflow-hidden border transition-all cursor-pointer flex flex-col justify-between bg-[#070d20] ${
                selectedGalleryRowId === 'unl-2025-potf'
                  ? 'border-amber-400 ring-2 ring-amber-400/60 shadow-2xl'
                  : 'border-slate-200 dark:border-white/12 hover:border-sky-400'
              }`}
            >
              <div className="relative min-h-[280px] sm:min-h-[320px] w-full min-w-0 overflow-hidden bg-gradient-to-br from-[#0e291d] via-[#0c1a3c] to-[#060b1c] p-3.5 sm:p-4 flex flex-col justify-between">
                <img
                  src="/assets/aistudio/Portugal_cfd27178.jpg"
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-20 mix-blend-luminosity"
                />
                {/* Ambient Portugal glow */}
                <div
                  className="pointer-events-none absolute -top-12 -left-10 w-64 h-64 rounded-full blur-3xl opacity-35"
                  style={{ background: 'radial-gradient(circle, #e52b2b 0%, #006600 60%, transparent 100%)' }}
                />
                <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
                  <span className="px-2.5 py-1 rounded-md bg-slate-950/90 border border-amber-400/55 font-mono text-[10px] font-bold text-[#F5B800]">
                    2025 · POR 2–2 ESP (5–3 PENS) · MUNICH
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 font-mono text-[10px] font-bold text-emerald-200">
                    <PlayerOfFinalsAwardEmblem className="w-4 h-4 shrink-0" />
                    <span>PLAYER OF THE FINALS + FINAL POTM</span>
                  </span>
                </div>

                {/* Center Stage: Nuno Mendes Portrait + Silver POTF Trophy & Match POTM Presentation */}
                <div className="relative z-10 my-3 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center min-w-0">
                  <div className="sm:col-span-6 relative h-[196px] sm:h-[192px] rounded-xl overflow-hidden border border-white/20 bg-[#071024] shadow-xl min-w-0 pt-0 ml-0 sm:mr-[123px]">
                    <img
                      src={POTF_MENDES_IMAGE}
                      alt="Nuno Mendes holding trophy at 2025 UEFA Nations League Finals in Munich"
                      referrerPolicy="no-referrer"
                      className="w-full sm:w-[297px] h-[187.4px] ml-[1px] sm:mr-[28px] mb-[6px] mt-[2px] border-0 rounded-none object-cover object-top"
                    />
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#050814]/90 to-transparent" />
                    <div className="absolute bottom-2 left-2.5 flex items-center gap-1.5">
                      <NationalFlag code="POR" shape="diamond" size="xs" />
                      <span className="font-display text-xs font-black uppercase tracking-wider text-white drop-shadow">
                        Nuno Mendes · Munich
                      </span>
                    </div>
                  </div>

                  {/* Trophy Presentation Pedestal */}
                  <div className="sm:col-span-6 flex items-stretch gap-2.5 h-40 sm:h-48 min-w-0">
                    <div className="flex-1 min-w-0 sm:ml-[-120px] rounded-xl border border-amber-400/45 bg-gradient-to-b from-[#172858]/90 via-[#0b1430] to-[#050918] p-2 flex flex-col items-center justify-between shadow-xl">
                      <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-amber-300 text-center">
                        POTF Silverware
                      </span>
                      <div className="flex-1 w-full min-h-0 flex items-center justify-center py-1">
                        <img
                          src={POTF_TROPHY_IMAGE}
                          alt="UEFA Nations League Player of the Finals Trophy"
                          referrerPolicy="no-referrer"
                          className="h-full max-h-28 w-auto object-contain drop-shadow-[0_6px_14px_rgba(245,184,0,0.28)]"
                        />
                      </div>
                      <span className="font-mono text-[8px] text-slate-300 uppercase">Hisense Award</span>
                    </div>

                    <div className="flex flex-1 min-w-0 rounded-xl border border-emerald-400/35 bg-gradient-to-b from-[#112a24]/90 via-[#0a1728] to-[#050918] p-2 flex-col items-center justify-between shadow-xl">
                      <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-emerald-300 text-center">
                        Final POTM
                      </span>
                      <div className="flex-1 w-full min-h-0 flex items-center justify-center py-1">
                        <img
                          src={POTM_TROPHY_IMAGE}
                          alt="2025 Final Player of the Match Trophy"
                          referrerPolicy="no-referrer"
                          className="w-full h-full max-h-24 object-cover rounded-lg"
                        />
                      </div>
                      <span className="font-mono text-[8px] text-slate-300 uppercase">Munich Final</span>
                    </div>
                  </div>
                </div>

                {/* Live UEFA TV Broadcast Lower-Third Overlay */}
                <div className="relative z-20 min-w-0">
                  <UefaPlayerOfTheFinalsLowerThird
                    playerName="Nuno Mendes"
                    team={TEAM_BY_ID.get('por') ?? teams[0]}
                    awardLabel="PLAYER OF THE FINALS"
                    showPitchBackdrop={false}
                    compact
                  />
                </div>
              </div>

              <div className="p-3.5 bg-white dark:bg-[#0c142e] border-t border-white/10 flex flex-wrap items-center justify-between gap-2 min-w-0">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
                    <NationalFlag code="POR" shape="diamond" size="xs" />
                    <span>2025 · Germany (Munich)</span>
                  </div>
                  <div className="text-[11px] text-slate-600 dark:text-slate-300">
                    Nuno Mendes (Portugal) — Equalizer goal (26&apos;), converted shoot-out penalty, Final POTM &amp; Player of the Finals
                  </div>
                </div>
                <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 font-bold shrink-0">
                  FEATURED PRESENTATION
                </span>
              </div>
            </motion.button>

            {/* 2023 ROTTERDAM CARD (5 Cols): Vertical 1:3 Silver Trophy Pedestal + Rodri Spotlight */}
            <motion.button
              type="button"
              whileHover={{ y: -3 }}
              onClick={() => setSelectedGalleryRowId('unl-2023-potf')}
              className={`lg:col-span-5 w-full min-w-0 text-left rounded-2xl overflow-hidden border transition-all cursor-pointer flex flex-col justify-between bg-[#080f24] ${
                selectedGalleryRowId === 'unl-2023-potf'
                  ? 'border-amber-400 ring-2 ring-amber-400/60 shadow-2xl'
                  : 'border-slate-200 dark:border-white/12 hover:border-sky-400'
              }`}
            >
              <div className="relative flex-1 min-h-[260px] sm:min-h-[320px] bg-gradient-to-br from-[#1b1536] via-[#0e1b44] to-[#060b1c] p-3.5 sm:p-4 flex flex-col sm:flex-row items-center gap-3.5 sm:gap-4 min-w-0">
                {/* Native tall vertical trophy frame (1:3) */}
                <div className="w-24 sm:w-28 h-48 sm:h-64 shrink-0 rounded-xl border border-amber-400/45 bg-gradient-to-b from-[#1b2b5e] via-[#0b132b] to-[#050814] p-2 flex flex-col items-center justify-center shadow-2xl">
                  <img
                    src={POTF_TROPHY_IMAGE}
                    alt="Rodri 2023 Official Player of the Finals Trophy"
                    referrerPolicy="no-referrer"
                    className="h-full w-auto object-contain drop-shadow-[0_10px_20px_rgba(255,255,255,0.2)]"
                  />
                </div>

                {/* Right dossier & custom Player of the Finals crest */}
                <div className="w-full flex-1 min-w-0 flex flex-col justify-between h-full py-1 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="px-2 py-0.5 rounded bg-slate-950/90 border border-amber-400/50 font-mono text-[10px] font-bold text-[#F5B800]">
                      2023 · ESP 5–4 PENS
                    </span>
                    <span className="font-mono text-[9px] text-sky-300 uppercase">De Kuip · Rotterdam</span>
                  </div>

                  <div className="flex items-center gap-3 min-w-0">
                    <PersonPortrait name="Rodri" teamId="esp" size="lg" shape="circle" />
                    <div className="min-w-0">
                      <div className="font-mono text-[10px] uppercase tracking-wider text-amber-300 font-bold">
                        Player of the Finals
                      </div>
                      <div className="font-display text-2xl font-black text-white uppercase truncate">
                        Rodri
                      </div>
                      <div className="inline-flex items-center gap-1.5 text-xs text-slate-200">
                        <NationalFlag code="ESP" shape="diamond" size="xs" />
                        <span>Spain</span>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl bg-white/[0.06] border border-white/12 p-2.5 text-[11px] text-slate-200 leading-relaxed">
                    Played all 210&apos; across Italy SF &amp; Croatia Final (0–0 a.e.t.), converting Spain&apos;s decisive penalty in the 5–4 shoot-out win.
                  </div>
                </div>
              </div>

              <div className="p-3.5 bg-white dark:bg-[#0c142e] border-t border-white/10 min-w-0">
                <div className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
                  <NationalFlag code="ESP" shape="diamond" size="xs" />
                  <span>2023 · Netherlands (Rotterdam)</span>
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-300">
                  Rodri (Spain) — Official Sterling Player of the Finals Silverware
                </div>
              </div>
            </motion.button>

            {/* 2021 MILAN CARD (6 Cols): Native 1:1 Hisense Representation + San Siro Notes */}
            <motion.button
              type="button"
              whileHover={{ y: -3 }}
              onClick={() => setSelectedGalleryRowId('unl-2021-potf')}
              className={`lg:col-span-6 w-full min-w-0 text-left rounded-2xl overflow-hidden border transition-all cursor-pointer flex flex-col sm:flex-row bg-[#080f24] ${
                selectedGalleryRowId === 'unl-2021-potf'
                  ? 'border-amber-400 ring-2 ring-amber-400/60 shadow-2xl'
                  : 'border-slate-200 dark:border-white/12 hover:border-sky-400'
              }`}
            >
              <div className="w-full max-h-64 sm:max-h-none sm:w-48 md:w-52 aspect-square shrink-0 bg-[#060b1c] p-2 flex items-center justify-center">
                <img
                  src={POTF_BUSQUETS_IMAGE}
                  alt="2021 Italy (San Siro) — Sergio Busquets Hisense Player of the Finals"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain rounded-xl"
                />
              </div>
              <div className="flex-1 min-w-0 p-4 bg-white dark:bg-[#0c142e] flex flex-col justify-between gap-2">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="px-2 py-0.5 rounded bg-slate-900 text-[#F5B800] border border-amber-400/40 font-mono text-[10px] font-bold">
                      2021 · ESP 1–2 FRA
                    </span>
                    <span className="font-mono text-[10px] text-slate-500 dark:text-sky-300">
                      San Siro · Milan
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
                    <NationalFlag code="ESP" shape="diamond" size="xs" />
                    <span>2021 · Italy (San Siro)</span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Sergio Busquets (Spain captain) — Hisense Player of the Finals. Assisted Oyarzabal&apos;s opener; sole winner from a runner-up side.
                  </p>
                </div>
                <div className="flex items-center gap-2 pt-2 border-t border-slate-200 dark:border-white/10">
                  <PersonPortrait name="Sergio Busquets" teamId="esp" size="xs" shape="circle" />
                  <span className="text-[11px] font-mono text-emerald-700 dark:text-emerald-300 font-semibold">
                    180&apos; Played · 1 Final Assist
                  </span>
                </div>
              </div>
            </motion.button>

            {/* 2019 PORTO CARD (6 Cols): Native 1:1 FedEx Team of the Tournament + Bernardo Silva */}
            <motion.button
              type="button"
              whileHover={{ y: -3 }}
              onClick={() => setSelectedGalleryRowId('unl-2019-potf')}
              className={`lg:col-span-6 w-full min-w-0 text-left rounded-2xl overflow-hidden border transition-all cursor-pointer flex flex-col sm:flex-row bg-[#080f24] ${
                selectedGalleryRowId === 'unl-2019-potf'
                  ? 'border-amber-400 ring-2 ring-amber-400/60 shadow-2xl'
                  : 'border-slate-200 dark:border-white/12 hover:border-sky-400'
              }`}
            >
              <div className="w-full max-h-64 sm:max-h-none sm:w-48 md:w-52 aspect-square shrink-0 bg-[#060b1c] p-2 flex items-center justify-center">
                <img
                  src={TOTT_2019_IMAGE}
                  alt="2019 Portugal — FedEx Team of the Tournament"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain rounded-xl"
                />
              </div>
              <div className="flex-1 min-w-0 p-4 bg-white dark:bg-[#0c142e] flex flex-col justify-between gap-2">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="px-2 py-0.5 rounded bg-slate-900 text-[#F5B800] border border-amber-400/40 font-mono text-[10px] font-bold">
                      2019 · POR 1–0 NED
                    </span>
                    <span className="font-mono text-[10px] text-slate-500 dark:text-sky-300">
                      Estádio do Dragão · Porto
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
                    <NationalFlag code="POR" shape="diamond" size="xs" />
                    <span>2019 · Portugal</span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    FedEx Team of the Tournament &amp; inaugural Player of the Tournament: Bernardo Silva (assisted Guedes&apos;s 60&apos; match-winner).
                  </p>
                </div>
                <div className="flex items-center gap-2 pt-2 border-t border-slate-200 dark:border-white/10">
                  <PersonPortrait name="Bernardo Silva" teamId="por" size="xs" shape="circle" />
                  <span className="text-[11px] font-mono text-emerald-700 dark:text-emerald-300 font-semibold">
                    180&apos; Played · 2 Finals Assists
                  </span>
                </div>
              </div>
            </motion.button>
          </div>
        </div>
      </div>
    </section>
  );
};
