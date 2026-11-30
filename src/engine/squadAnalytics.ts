import {
  FORMATION_TEMPLATES,
  LATEST_LINEUPS,
  LatestLineupPlayer,
  PositionCategory,
  getLatestLineup,
  getPositionCategory,
} from '../data/latestLineups';
import { getNationalCaptain } from '../data/nationalCaptains';
import { NATIONAL_TEAMS } from '../data/nationalTeams';
import { INTERNATIONAL_PLAYERS } from '../data/players';
import { InternationalPlayer, LeagueId, NationalTeam } from '../types/competition';

export interface RatedSquadPlayer {
  id: string;
  name: string;
  teamId: string;
  teamCode: string;
  teamName: string;
  league: LeagueId;
  category: PositionCategory;
  roleLabel: string;
  shirtNumber: number;
  club: string;
  rating: number;
  isFeatured: boolean;
  isLatestStarter: boolean;
  isCaptain: boolean;
  isMatchdayCaptain: boolean;
  caps?: number;
  unlGoals?: number;
  unlAssists?: number;
}

export interface PositionDepthBucket {
  category: PositionCategory;
  count: number;
  avgRating: number;
  topRating: number;
  topPlayers: RatedSquadPlayer[];
}

export interface NationSquadDepth {
  team: NationalTeam;
  totalTracked: number;
  overallRating: number;
  overallRank: number;
  buckets: Record<PositionCategory, PositionDepthBucket>;
  allPlayers: RatedSquadPlayer[];
}

function normalizePlayerName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function clampRating(val: number): number {
  return Math.max(58, Math.min(96, Math.round(val)));
}

function teamBaseRating(team: NationalTeam, category: PositionCategory): number {
  const eloTerm = (team.eloRating - 1250) / 36; // ~0..24
  const leagueBonus =
    team.league === 'A' ? 6 : team.league === 'B' ? 3 : team.league === 'C' ? 0 : -2;
  const sectorScore =
    category === 'FWD'
      ? team.tactical.attack
      : category === 'MID'
      ? team.tactical.midfield
      : team.tactical.defense;
  const sectorDelta = (sectorScore - 72) * 0.28;
  return clampRating(62 + eloTerm + leagueBonus + sectorDelta);
}

export function computePlayerEstimatedRating(
  player: InternationalPlayer,
  team: NationalTeam
): number {
  const base = teamBaseRating(team, player.position);
  const capBonus = Math.min(5, player.caps / 24);
  const outputBonus = Math.min(
    7,
    player.unlGoals * 0.35 +
      player.unlAssists * 0.4 +
      (player.cycle2026Goals ?? 0) * 0.75 +
      (player.cycle2026Assists ?? 0) * 0.65
  );
  const captainBonus = player.isCaptain ? 2 : 0;
  return clampRating(base + capBonus * 0.7 + outputBonus * 0.65 + captainBonus);
}

export function computeNationSquadPlayers(
  team: NationalTeam,
  playersPool: InternationalPlayer[] = INTERNATIONAL_PLAYERS
): RatedSquadPlayer[] {
  const latest = getLatestLineup(team.id);
  const capRecord = getNationalCaptain(team.id);
  const regularCapNorm = capRecord?.captain ? normalizePlayerName(capRecord.captain) : '';
  const mdCapNorm = capRecord?.matchdayCaptain
    ? normalizePlayerName(capRecord.matchdayCaptain)
    : regularCapNorm;

  const latestStarterMap = new Map<string, LatestLineupPlayer>();
  if (latest) {
    for (const lp of latest.players) {
      latestStarterMap.set(normalizePlayerName(lp.name), lp);
    }
  }

  const byNorm = new Map<string, RatedSquadPlayer>();

  // 1. Add featured / database international players for this nation
  for (const p of playersPool) {
    if (p.teamId !== team.id) continue;
    const norm = normalizePlayerName(p.name);
    const starter = latestStarterMap.get(norm);
    const rating = computePlayerEstimatedRating(p, team);
    byNorm.set(norm, {
      id: p.id,
      name: p.name,
      teamId: team.id,
      teamCode: team.code,
      teamName: team.name,
      league: team.league,
      category: p.position,
      roleLabel: starter?.roleLabel ?? p.position,
      shirtNumber: starter?.shirtNumber ?? p.shirtNumber,
      club: p.club,
      rating,
      isFeatured: true,
      isLatestStarter: Boolean(starter),
      isCaptain: p.isCaptain || (regularCapNorm !== '' && norm === regularCapNorm),
      isMatchdayCaptain: Boolean(starter?.isCaptain) || (mdCapNorm !== '' && norm === mdCapNorm),
      caps: p.caps,
      unlGoals: p.unlGoals,
      unlAssists: p.unlAssists,
    });
  }

  // 2. Add remaining starters from latest Nov 2026 line-up
  if (latest) {
    latest.players.forEach((lp, idx) => {
      const norm = normalizePlayerName(lp.name);
      if (byNorm.has(norm)) return;
      const cat = getPositionCategory(lp.position);
      const base = teamBaseRating(team, cat);
      const starterBonus = lp.isCaptain ? 3 : idx % 3 === 0 ? 2 : 1;
      byNorm.set(norm, {
        id: `xi-${team.id}-${idx}-${norm.replace(/\s+/g, '-')}`,
        name: lp.name,
        teamId: team.id,
        teamCode: team.code,
        teamName: team.name,
        league: team.league,
        category: cat,
        roleLabel: lp.roleLabel,
        shirtNumber: lp.shirtNumber ?? idx + 1,
        club: `${team.name} National Pool`,
        rating: clampRating(base + starterBonus),
        isFeatured: false,
        isLatestStarter: true,
        isCaptain: regularCapNorm !== '' && norm === regularCapNorm,
        isMatchdayCaptain: Boolean(lp.isCaptain) || (mdCapNorm !== '' && norm === mdCapNorm),
      });
    });
  }

  return Array.from(byNorm.values()).sort(
    (a, b) => b.rating - a.rating || (a.caps ?? 0) - (b.caps ?? 0) || a.name.localeCompare(b.name)
  );
}

export function buildAllNationSquadDepths(
  teams: NationalTeam[] = NATIONAL_TEAMS,
  playersPool: InternationalPlayer[] = INTERNATIONAL_PLAYERS
): NationSquadDepth[] {
  const categories: PositionCategory[] = ['GK', 'DEF', 'MID', 'FWD'];

  const raw = teams.map((team) => {
    const allPlayers = computeNationSquadPlayers(team, playersPool);
    const buckets = {} as Record<PositionCategory, PositionDepthBucket>;

    for (const cat of categories) {
      const list = allPlayers
        .filter((p) => p.category === cat)
        .sort((a, b) => b.rating - a.rating);
      const count = list.length;
      const avgRating =
        count > 0
          ? Math.round(list.reduce((sum, item) => sum + item.rating, 0) / count)
          : teamBaseRating(team, cat) - 2;
      const topRating = count > 0 ? list[0].rating : avgRating;
      buckets[cat] = {
        category: cat,
        count,
        avgRating,
        topRating,
        topPlayers: list.slice(0, 4),
      };
    }

    const overallRating =
      allPlayers.length > 0
        ? Number(
            (allPlayers.reduce((sum, p) => sum + p.rating, 0) / allPlayers.length).toFixed(1)
          )
        : teamBaseRating(team, 'MID');

    return {
      team,
      totalTracked: allPlayers.length,
      overallRating,
      overallRank: 1,
      buckets,
      allPlayers,
    };
  });

  const sortedByRating = [...raw].sort(
    (a, b) => b.overallRating - a.overallRating || b.team.eloRating - a.team.eloRating
  );
  const rankMap = new Map<string, number>();
  sortedByRating.forEach((item, idx) => {
    rankMap.set(item.team.id, idx + 1);
  });

  return raw
    .map((item) => ({
      ...item,
      overallRank: rankMap.get(item.team.id) ?? 54,
    }))
    .sort((a, b) => a.overallRank - b.overallRank);
}

export interface TacticalSlotAssignment {
  slotIndex: number;
  position: string;
  roleLabel: string;
  x: number;
  y: number;
  player: RatedSquadPlayer;
  isExactRoleMatch: boolean;
}

export function buildHighestRatedXiForFormation(
  team: NationalTeam,
  formation: string,
  playersPool: InternationalPlayer[] = INTERNATIONAL_PLAYERS
): {
  formation: string;
  slots: TacticalSlotAssignment[];
  averageRating: number;
} {
  const template =
    FORMATION_TEMPLATES[formation] ??
    FORMATION_TEMPLATES[team.formation] ??
    FORMATION_TEMPLATES['4-3-3'];

  const pool = [...computeNationSquadPlayers(team, playersPool)];
  const used = new Set<string>();
  const slots: TacticalSlotAssignment[] = [];

  // Pass 1: exact positional category matches sorted highest rating first
  const remainingIndices: number[] = [];
  template.forEach((slot, idx) => {
    const slotCat = getPositionCategory(slot.position);
    const candidate = pool.find((p) => !used.has(p.id) && p.category === slotCat);
    if (candidate) {
      used.add(candidate.id);
      slots[idx] = {
        slotIndex: idx,
        position: slot.position,
        roleLabel: slot.roleLabel,
        x: slot.x,
        y: slot.y,
        player: candidate,
        isExactRoleMatch: true,
      };
    } else {
      remainingIndices.push(idx);
    }
  });

  // Pass 2: fill any missing slots with highest-rated remaining outfield/squad players
  for (const idx of remainingIndices) {
    const slot = template[idx];
    const slotCat = getPositionCategory(slot.position);
    const fallback =
      pool.find((p) => !used.has(p.id) && p.category !== 'GK') ??
      pool.find((p) => !used.has(p.id));
    const player: RatedSquadPlayer = fallback ?? {
      id: `synth-${team.id}-${idx}`,
      name: `${team.code} Squad #${idx + 1}`,
      teamId: team.id,
      teamCode: team.code,
      teamName: team.name,
      league: team.league,
      category: slotCat,
      roleLabel: slot.roleLabel,
      shirtNumber: idx + 1,
      club: `${team.name} National Pool`,
      rating: teamBaseRating(team, slotCat),
      isFeatured: false,
      isLatestStarter: false,
      isCaptain: false,
      isMatchdayCaptain: false,
    };
    used.add(player.id);
    slots[idx] = {
      slotIndex: idx,
      position: slot.position,
      roleLabel: slot.roleLabel,
      x: slot.x,
      y: slot.y,
      player,
      isExactRoleMatch: player.category === slotCat,
    };
  }

  const averageRating = Number(
    (slots.reduce((sum, s) => sum + s.player.rating, 0) / Math.max(1, slots.length)).toFixed(1)
  );

  return { formation, slots, averageRating };
}

export function getLatestLineupCoverageCount(): number {
  return LATEST_LINEUPS.length;
}
