import { PositionCategory, getPositionCategory, getLatestLineup } from '../data/latestLineups';
import { InternationalPlayer, NationalTeam } from '../types/competition';

export interface PlayerInjuryStatus {
  playerId: string;
  playerName: string;
  teamId: string;
  position: PositionCategory;
  condition: string;
  severity: 'Minor Knock' | 'Caution' | 'Rest Advised';
  fitnessPct: number;
  tacticalPenalty: number;
  matchesRemaining: number;
  reportedNote: string;
  rested?: boolean;
}

const MINOR_CONDITIONS: Array<{
  condition: string;
  severity: PlayerInjuryStatus['severity'];
  fitnessRange: [number, number];
  penalty: number;
  matches: number;
}> = [
  {
    condition: 'Tight Hamstring',
    severity: 'Caution',
    fitnessRange: [71, 79],
    penalty: 5,
    matches: 1,
  },
  {
    condition: 'Mild Calf Strain',
    severity: 'Rest Advised',
    fitnessRange: [64, 72],
    penalty: 7,
    matches: 2,
  },
  {
    condition: 'Ankle Knock',
    severity: 'Minor Knock',
    fitnessRange: [76, 84],
    penalty: 3,
    matches: 1,
  },
  {
    condition: 'Adductor Fatigue',
    severity: 'Caution',
    fitnessRange: [72, 80],
    penalty: 4,
    matches: 1,
  },
  {
    condition: 'Bruised Metatarsal',
    severity: 'Rest Advised',
    fitnessRange: [66, 74],
    penalty: 6,
    matches: 2,
  },
];

function deterministicHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Seeds realistic initial simulated camp fitness issues across a handful of top nations
 * so tactical rotation is immediately visible and actionable (clearly labeled as simulated).
 */
export function buildInitialSimulatedInjuries(
  teams: NationalTeam[],
  playersPool: InternationalPlayer[]
): Record<string, PlayerInjuryStatus> {
  const result: Record<string, PlayerInjuryStatus> = {};
  const featuredTeams = teams.filter((t) => t.league === 'A' || t.league === 'B').slice(0, 12);

  featuredTeams.forEach((team, idx) => {
    const teamPlayers = playersPool.filter(
      (p) => p.teamId === team.id && p.position !== 'GK'
    );
    const lineup = getLatestLineup(team.id);
    const targetPlayer = teamPlayers[idx % Math.max(1, teamPlayers.length)];

    if (targetPlayer) {
      const template = MINOR_CONDITIONS[idx % MINOR_CONDITIONS.length];
      const fitnessPct =
        template.fitnessRange[0] +
        (deterministicHash(`${team.id}-${targetPlayer.id}`) %
          (template.fitnessRange[1] - template.fitnessRange[0] + 1));

      result[targetPlayer.id] = {
        playerId: targetPlayer.id,
        playerName: targetPlayer.name,
        teamId: team.id,
        position: targetPlayer.position,
        condition: template.condition,
        severity: template.severity,
        fitnessPct,
        tacticalPenalty: template.penalty,
        matchesRemaining: template.matches,
        reportedNote: `Simulated medical bulletin: minor ${template.condition.toLowerCase()} flagged in national camp.`,
      };
    } else if (lineup && lineup.players.length > 3) {
      const lp = lineup.players[(idx + 2) % lineup.players.length];
      const template = MINOR_CONDITIONS[idx % MINOR_CONDITIONS.length];
      const synthId = `xi-${team.id}-${(idx + 2) % lineup.players.length}-${lp.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')}`;
      result[synthId] = {
        playerId: synthId,
        playerName: lp.name,
        teamId: team.id,
        position: getPositionCategory(lp.position),
        condition: template.condition,
        severity: template.severity,
        fitnessPct: template.fitnessRange[0] + 2,
        tacticalPenalty: template.penalty,
        matchesRemaining: template.matches,
        reportedNote: `Simulated medical bulletin: minor ${template.condition.toLowerCase()} flagged in national camp.`,
      };
    }
  });

  return result;
}

/**
 * Progresses existing injuries by 1 match cycle and randomly generates minor
 * tournament match fitness issues for nations that just played.
 */
export function updateInjuriesAfterMatches(
  current: Record<string, PlayerInjuryStatus>,
  teamIdsInMatches: string[],
  playersPool: InternationalPlayer[],
  matchContextLabel: string,
  rng: () => number = Math.random
): {
  nextInjuries: Record<string, PlayerInjuryStatus>;
  newlyReported: PlayerInjuryStatus[];
} {
  const next: Record<string, PlayerInjuryStatus> = {};
  const uniquePlayed = Array.from(new Set(teamIdsInMatches));

  // Tick down existing injuries for teams that played (rested players recover faster)
  for (const [id, inj] of Object.entries(current)) {
    if (!uniquePlayed.includes(inj.teamId)) {
      next[id] = inj;
      continue;
    }
    const recoveryStep = inj.rested ? 2 : 1;
    const remaining = inj.matchesRemaining - recoveryStep;
    if (remaining > 0) {
      next[id] = {
        ...inj,
        matchesRemaining: remaining,
        fitnessPct: Math.min(92, inj.fitnessPct + (inj.rested ? 10 : 5)),
      };
    }
  }

  const newlyReported: PlayerInjuryStatus[] = [];

  for (const teamId of uniquePlayed) {
    // ~24% chance per played match that a team picks up a minor knock
    if (rng() > 0.24) continue;

    const candidates = playersPool.filter(
      (p) => p.teamId === teamId && p.position !== 'GK' && !next[p.id]
    );
    let chosenId: string | null = null;
    let chosenName: string | null = null;
    let chosenPos: PositionCategory = 'MID';

    if (candidates.length > 0) {
      const picked = candidates[Math.floor(rng() * candidates.length)];
      chosenId = picked.id;
      chosenName = picked.name;
      chosenPos = picked.position;
    } else {
      const lineup = getLatestLineup(teamId);
      if (lineup && lineup.players.length > 1) {
        const outfield = lineup.players.slice(1);
        const idx = Math.floor(rng() * outfield.length);
        const lp = outfield[idx];
        chosenId = `xi-${teamId}-${idx + 1}-${lp.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')}`;
        chosenName = lp.name;
        chosenPos = getPositionCategory(lp.position);
      }
    }

    if (!chosenId || !chosenName || next[chosenId]) continue;

    const template = MINOR_CONDITIONS[Math.floor(rng() * MINOR_CONDITIONS.length)];
    const fitnessPct =
      template.fitnessRange[0] +
      Math.floor(rng() * (template.fitnessRange[1] - template.fitnessRange[0] + 1));

    const newStatus: PlayerInjuryStatus = {
      playerId: chosenId,
      playerName: chosenName,
      teamId,
      position: chosenPos,
      condition: template.condition,
      severity: template.severity,
      fitnessPct,
      tacticalPenalty: template.penalty,
      matchesRemaining: template.matches,
      reportedNote: `Simulated knock during ${matchContextLabel}: ${template.condition}. Rotation advised.`,
    };
    next[chosenId] = newStatus;
    newlyReported.push(newStatus);
  }

  return { nextInjuries: next, newlyReported };
}

/**
 * Allows interactive generation of a simulated minor knock for a single nation
 * inside the Tactical Board so coaches can test squad rotation decisions on demand.
 */
export function generateTeamFitnessIncident(
  teamId: string,
  current: Record<string, PlayerInjuryStatus>,
  playersPool: InternationalPlayer[],
  candidateIds?: string[],
  rng: () => number = Math.random
): Record<string, PlayerInjuryStatus> {
  const next = { ...current };
  const teamPool = playersPool.filter((p) => p.teamId === teamId && p.position !== 'GK');
  const eligiblePool = candidateIds
    ? teamPool.filter((p) => candidateIds.includes(p.id) && !next[p.id])
    : teamPool.filter((p) => !next[p.id]);

  let target = eligiblePool[Math.floor(rng() * eligiblePool.length)];
  if (!target && teamPool.length > 0) {
    target = teamPool.find((p) => !next[p.id]) ?? teamPool[0];
  }

  if (target) {
    const template = MINOR_CONDITIONS[Math.floor(rng() * MINOR_CONDITIONS.length)];
    const fitnessPct =
      template.fitnessRange[0] +
      Math.floor(rng() * (template.fitnessRange[1] - template.fitnessRange[0] + 1));
    next[target.id] = {
      playerId: target.id,
      playerName: target.name,
      teamId,
      position: target.position,
      condition: template.condition,
      severity: template.severity,
      fitnessPct,
      tacticalPenalty: template.penalty,
      matchesRemaining: template.matches,
      reportedNote: `Simulated matchday fitness scan: ${template.condition} detected. Squad rotation recommended.`,
    };
    return next;
  }

  // Fallback to latest lineup outfield player
  const lineup = getLatestLineup(teamId);
  if (lineup && lineup.players.length > 1) {
    const outfield = lineup.players.slice(1);
    const idx = Math.floor(rng() * outfield.length);
    const lp = outfield[idx];
    const synthId = `xi-${teamId}-${idx + 1}-${lp.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')}`;
    const template = MINOR_CONDITIONS[Math.floor(rng() * MINOR_CONDITIONS.length)];
    next[synthId] = {
      playerId: synthId,
      playerName: lp.name,
      teamId,
      position: getPositionCategory(lp.position),
      condition: template.condition,
      severity: template.severity,
      fitnessPct: template.fitnessRange[0] + 3,
      tacticalPenalty: template.penalty,
      matchesRemaining: template.matches,
      reportedNote: `Simulated matchday fitness scan: ${template.condition} detected. Squad rotation recommended.`,
    };
  }

  return next;
}
