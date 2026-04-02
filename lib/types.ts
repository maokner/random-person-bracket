export interface Fighter {
  id: string;
  firstName: string;
  lastName: string;
  picture: string;
  thumbnail: string;
  age: number;
  city: string;
  country: string;
  nationality: string;
  seed: number;
}

export interface Match {
  id: string;
  round: number; // 1=QF, 2=SF, 3=Final
  position: number;
  fighter1Id: string | null;
  fighter2Id: string | null;
  winnerId: string | null; // user's pick
}

export interface TournamentState {
  fighters: Fighter[];
  matches: Match[];
  phase: 'filling' | 'results';
  createdAt: number;
}

export interface LeaderboardEntry {
  id: string;
  date: number;
  agreed: number;
  total: number;
  accuracy: number;
}
