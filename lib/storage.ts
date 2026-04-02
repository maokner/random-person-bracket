import type { TournamentState, LeaderboardEntry } from './types';

const TOURNAMENT_KEY = 'fight_tournament_state';
const LEADERBOARD_KEY = 'fight_leaderboard';

export function saveTournament(state: TournamentState): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(TOURNAMENT_KEY, JSON.stringify(state));
}

export function loadTournament(): TournamentState | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(TOURNAMENT_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as TournamentState;
  } catch {
    return null;
  }
}

export function clearTournament(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(TOURNAMENT_KEY);
}

export function loadLeaderboard(): LeaderboardEntry[] {
  if (typeof window === 'undefined') return [];
  const raw = localStorage.getItem(LEADERBOARD_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as LeaderboardEntry[];
  } catch {
    return [];
  }
}

export function saveLeaderboardEntry(entry: LeaderboardEntry): void {
  if (typeof window === 'undefined') return;
  const board = loadLeaderboard();
  board.unshift(entry);
  // Keep last 20 entries
  localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(board.slice(0, 20)));
}
