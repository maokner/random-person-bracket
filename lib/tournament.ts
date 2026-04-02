import type { Fighter, Match, TournamentState } from './types';

// 8-fighter bracket: QF (r1, 4 matches) → SF (r2, 2 matches) → Final (r3, 1 match) = 7 fights
export function createInitialMatches(): Match[] {
  const matches: Match[] = [];
  for (let i = 0; i < 4; i++) {
    matches.push({ id: `r1-${i}`, round: 1, position: i, fighter1Id: null, fighter2Id: null, winnerId: null });
  }
  for (let i = 0; i < 2; i++) {
    matches.push({ id: `r2-${i}`, round: 2, position: i, fighter1Id: null, fighter2Id: null, winnerId: null });
  }
  matches.push({ id: 'final', round: 3, position: 0, fighter1Id: null, fighter2Id: null, winnerId: null });
  return matches;
}

export function seedBracket(fighters: Fighter[], matches: Match[]): Match[] {
  const updated = matches.map(m => ({ ...m }));
  const sorted = [...fighters].sort((a, b) => a.seed - b.seed);
  // 1v8, 2v7, 3v6, 4v5
  for (let i = 0; i < 4; i++) {
    const match = updated.find(m => m.round === 1 && m.position === i)!;
    match.fighter1Id = sorted[i].id;
    match.fighter2Id = sorted[7 - i].id;
  }
  return updated;
}

export function pickWinner(state: TournamentState, matchId: string, winnerId: string): TournamentState {
  const matches = state.matches.map(m => ({ ...m }));
  const match = matches.find(m => m.id === matchId)!;
  match.winnerId = winnerId;

  // Populate winner into next round
  if (match.round < 3) {
    const nextMatch = matches.find(m => m.round === match.round + 1 && m.position === Math.floor(match.position / 2))!;
    if (match.position % 2 === 0) {
      nextMatch.fighter1Id = winnerId;
    } else {
      nextMatch.fighter2Id = winnerId;
    }
  }

  const allPicked = matches.every(m => !m.fighter1Id || !m.fighter2Id || m.winnerId);
  return { ...state, matches, phase: allPicked ? 'results' : 'filling' };
}

export function unpickWinner(state: TournamentState, matchId: string): TournamentState {
  // Clear a pick and cascade-clear all downstream picks that depended on it
  const matches = state.matches.map(m => ({ ...m }));
  const match = matches.find(m => m.id === matchId)!;
  const oldWinner = match.winnerId;
  match.winnerId = null;

  if (!oldWinner || match.round >= 3) return { ...state, matches, phase: 'filling' };

  // Clear the slot in the next round and cascade
  function cascade(round: number, position: number, fighterId: string) {
    const next = matches.find(m => m.round === round && m.position === position);
    if (!next) return;
    if (next.fighter1Id === fighterId) next.fighter1Id = null;
    if (next.fighter2Id === fighterId) next.fighter2Id = null;
    // If next had a winner that depended on this, clear it too
    if (next.winnerId) {
      const winner = next.winnerId;
      next.winnerId = null;
      if (round < 3) cascade(round + 1, Math.floor(position / 2), winner);
    }
  }

  cascade(match.round + 1, Math.floor(match.position / 2), oldWinner);
  return { ...state, matches, phase: 'filling' };
}

export function getFighter(state: TournamentState, id: string | null): Fighter | null {
  if (!id) return null;
  return state.fighters.find(f => f.id === id) ?? null;
}

export function isComplete(state: TournamentState): boolean {
  return state.matches.every(m => !m.fighter1Id || !m.fighter2Id || m.winnerId);
}

export const ROUND_LABELS: Record<number, string> = {
  1: 'Quarterfinals',
  2: 'Semifinals',
  3: 'Final',
};
