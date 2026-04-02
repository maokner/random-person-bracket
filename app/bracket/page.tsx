'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import type { TournamentState, Fighter, Match } from '@/lib/types';
import { loadTournament, saveTournament } from '@/lib/storage';
import { pickWinner, unpickWinner, getFighter, isComplete, ROUND_LABELS } from '@/lib/tournament';

export default function BracketPage() {
  const router = useRouter();
  const [state, setState] = useState<TournamentState | null>(null);
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);

  useEffect(() => {
    const loaded = loadTournament();
    if (!loaded) { router.push('/'); return; }
    setState(loaded);
  }, [router]);

  function handlePick(matchId: string, fighterId: string) {
    if (!state) return;
    const match = state.matches.find(m => m.id === matchId)!;
    if (match.winnerId === fighterId) {
      const updated = unpickWinner(state, matchId);
      setState(updated);
      saveTournament(updated);
      return;
    }
    const current = match.winnerId ? unpickWinner(state, matchId) : state;
    const updated = pickWinner(current, matchId, fighterId);
    setState(updated);
    saveTournament(updated);
  }

  function handleSubmit() {
    if (!state || !isComplete(state)) return;
    const updated = { ...state, phase: 'results' as const };
    saveTournament(updated);
    router.push('/results');
  }

  if (!state) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="text-zinc-500">Loading bracket...</div>
      </div>
    );
  }

  const pickedCount = state.matches.filter(m => m.winnerId).length;
  const complete = isComplete(state);
  const champion = state.matches.find(m => m.round === 3)?.winnerId
    ? getFighter(state, state.matches.find(m => m.round === 3)!.winnerId)
    : null;
  const byRound = (round: number) =>
    state.matches.filter(m => m.round === round).sort((a, b) => a.position - b.position);

  const selectedMatch = selectedMatchId ? state.matches.find(m => m.id === selectedMatchId) ?? null : null;
  const detailF1 = selectedMatch ? getFighter(state, selectedMatch.fighter1Id) : null;
  const detailF2 = selectedMatch ? getFighter(state, selectedMatch.fighter2Id) : null;

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col">
      {/* Header */}
      <div className="border-b border-zinc-800/60 bg-zinc-950/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-full px-6 py-4 flex items-center justify-between">
          <a href="/" className="text-zinc-500 hover:text-zinc-300 text-sm transition-colors">← Reseed</a>
          <div className="flex items-center gap-3">
            <span className="text-xl">🥊</span>
            <h1 className="text-xl font-black">Your Bracket</h1>
          </div>
          <div className="flex items-center gap-3 text-sm text-zinc-500">
            <span>{pickedCount}/7 picked</span>
            <a href="/leaderboard" className="hover:text-zinc-300 transition-colors">🏆</a>
          </div>
        </div>
      </div>

      {/* Instructions */}
      {!complete && (
        <div className="border-b border-zinc-800/40 bg-zinc-900/30">
          <div className="px-6 py-2 text-center">
            <p className="text-xs text-zinc-500">Click a fighter name to advance them · Click the match header to see fighter details</p>
          </div>
        </div>
      )}

      {/* Main content: detail panel + bracket */}
      <div className="flex-1 flex overflow-hidden">

        {/* Detail Panel */}
        <div className="w-56 flex-shrink-0 border-r border-zinc-800/50 overflow-y-auto">
          <DetailPanel
            match={selectedMatch}
            fighter1={detailF1}
            fighter2={detailF2}
          />
        </div>

        {/* Bracket scroll area — flush left, no centering */}
        <div className="flex-1 overflow-x-auto overflow-y-auto">
          <div className="flex items-start gap-3 p-8 min-w-max">

            <RoundColumn
              label={ROUND_LABELS[1]}
              matches={byRound(1)}
              state={state}
              onPick={handlePick}
              onSelect={setSelectedMatchId}
              selectedMatchId={selectedMatchId}
              containerClass="justify-around"
            />

            <BracketConnector count={2} />

            <RoundColumn
              label={ROUND_LABELS[2]}
              matches={byRound(2)}
              state={state}
              onPick={handlePick}
              onSelect={setSelectedMatchId}
              selectedMatchId={selectedMatchId}
              containerClass="justify-around"
            />

            <BracketConnector count={1} />

            <RoundColumn
              label={ROUND_LABELS[3]}
              matches={byRound(3)}
              state={state}
              onPick={handlePick}
              onSelect={setSelectedMatchId}
              selectedMatchId={selectedMatchId}
              containerClass="justify-center"
            />

            <div className="flex flex-col justify-center pl-2" style={{ height: 480 }}>
              <ChampionSlot fighter={champion} />
            </div>

          </div>
        </div>
      </div>

      {/* Submit bar */}
      <div className={`border-t border-zinc-800/60 transition-all duration-300 ${complete ? 'bg-zinc-900/60' : 'bg-zinc-950/60'}`}>
        <div className="px-6 py-4 flex items-center justify-between">
          <div className="text-sm text-zinc-500">
            {complete
              ? <span className="text-green-400 font-medium">Bracket complete! Ready to challenge the AI.</span>
              : <span>{7 - pickedCount} picks remaining</span>
            }
          </div>
          <button
            onClick={handleSubmit}
            disabled={!complete}
            className={`px-8 py-3 font-black rounded-xl transition-all text-sm
              ${complete
                ? 'bg-red-600 hover:bg-red-500 text-white shadow-lg shadow-red-900/30 hover:-translate-y-0.5'
                : 'bg-zinc-800 text-zinc-600 cursor-not-allowed'
              }`}
          >
            {complete ? 'Submit vs AI →' : `${7 - pickedCount} left`}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Detail Panel ─────────────────────────────────────────────────────────────

function DetailPanel({ match, fighter1, fighter2 }: {
  match: Match | null;
  fighter1: Fighter | null;
  fighter2: Fighter | null;
}) {
  if (!match || (!fighter1 && !fighter2)) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-3 p-6 text-center opacity-40">
        <span className="text-3xl">👆</span>
        <p className="text-xs text-zinc-500 font-medium leading-relaxed">Click a match header to see fighter details</p>
      </div>
    );
  }

  return (
    <div className="p-4 flex flex-col gap-4">
      <p className="text-[10px] font-black text-zinc-600 uppercase tracking-widest">
        {ROUND_LABELS[match.round]} · Match {match.position + 1}
      </p>
      {fighter1 && <FighterDetail fighter={fighter1} />}
      {fighter1 && fighter2 && <div className="flex items-center gap-2"><div className="flex-1 h-px bg-zinc-800/60" /><span className="text-[10px] text-zinc-700 font-bold">vs</span><div className="flex-1 h-px bg-zinc-800/60" /></div>}
      {fighter2 && <FighterDetail fighter={fighter2} />}
    </div>
  );
}

function FighterDetail({ fighter }: { fighter: Fighter }) {
  const flagUrl = `https://flagcdn.com/24x18/${fighter.nationality.toLowerCase()}.png`;
  return (
    <div className="flex flex-col items-center gap-2 text-center">
      <div className="relative">
        <Image
          src={fighter.picture}
          alt={`${fighter.firstName} ${fighter.lastName}`}
          width={72}
          height={72}
          className="rounded-full ring-2 ring-zinc-700 object-cover"
          unoptimized
        />
        <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-zinc-800 ring-1 ring-zinc-700 flex items-center justify-center text-[9px] font-black text-zinc-400">
          {fighter.seed}
        </div>
      </div>
      <div>
        <p className="text-sm font-black text-zinc-100 leading-tight">{fighter.firstName}</p>
        <p className="text-sm font-black text-zinc-100 leading-tight">{fighter.lastName}</p>
      </div>
      <div className="flex flex-col items-center gap-1 text-xs text-zinc-500">
        <div className="flex items-center gap-1.5">
          <img src={flagUrl} alt={fighter.nationality} className="h-3 rounded-sm" />
          <span>{fighter.nationality}</span>
        </div>
        <span>Age {fighter.age}</span>
        <span className="text-zinc-600 text-[11px]">{fighter.city}, {fighter.country}</span>
      </div>
    </div>
  );
}

// ─── Round Column ─────────────────────────────────────────────────────────────

function RoundColumn({ label, matches, state, onPick, onSelect, selectedMatchId, containerClass }: {
  label: string;
  matches: Match[];
  state: TournamentState;
  onPick: (matchId: string, fighterId: string) => void;
  onSelect: (matchId: string) => void;
  selectedMatchId: string | null;
  containerClass: string;
}) {
  return (
    <div className="flex flex-col" style={{ height: 480 }}>
      <p className="text-[10px] font-black text-zinc-600 uppercase tracking-widest text-center mb-3 flex-shrink-0">{label}</p>
      <div className={`flex flex-col flex-1 gap-3 ${containerClass}`}>
        {matches.map(match => (
          <MatchCard
            key={match.id}
            match={match}
            state={state}
            onPick={onPick}
            onSelect={onSelect}
            isSelected={selectedMatchId === match.id}
          />
        ))}
      </div>
    </div>
  );
}

// ─── Match Card ───────────────────────────────────────────────────────────────

function MatchCard({ match, state, onPick, onSelect, isSelected }: {
  match: Match;
  state: TournamentState;
  onPick: (matchId: string, fighterId: string) => void;
  onSelect: (matchId: string) => void;
  isSelected: boolean;
}) {
  const f1 = getFighter(state, match.fighter1Id);
  const f2 = getFighter(state, match.fighter2Id);
  const canPick = !!(f1 && f2);

  return (
    <div className={`w-44 rounded-xl border overflow-hidden transition-all
      ${isSelected ? 'border-zinc-500/70 shadow-lg shadow-zinc-900/40' : match.winnerId ? 'border-zinc-700/40' : canPick ? 'border-zinc-600/50' : 'border-zinc-800/30 opacity-50'}
      bg-zinc-900/70
    `}>
      {/* Clickable header — selects this match for the detail panel */}
      <button
        onClick={() => onSelect(match.id)}
        className={`w-full flex items-center justify-between px-3 py-1.5 transition-colors group
          ${isSelected ? 'bg-zinc-700/50' : 'bg-zinc-800/30 hover:bg-zinc-800/60'}
        `}
      >
        <span className="text-[9px] font-bold text-zinc-600 uppercase tracking-wider group-hover:text-zinc-400 transition-colors">
          Match {match.position + 1}
        </span>
        <span className={`text-[9px] transition-colors ${isSelected ? 'text-zinc-300' : 'text-zinc-700 group-hover:text-zinc-500'}`}>
          ⓘ
        </span>
      </button>
      <div className="h-px bg-zinc-800/40" />
      <FighterRow
        fighter={f1}
        isWinner={match.winnerId === f1?.id}
        isLoser={!!match.winnerId && match.winnerId !== f1?.id}
        canPick={canPick}
        onClick={() => f1 && canPick && onPick(match.id, f1.id)}
      />
      <div className="h-px bg-zinc-800/60" />
      <FighterRow
        fighter={f2}
        isWinner={match.winnerId === f2?.id}
        isLoser={!!match.winnerId && match.winnerId !== f2?.id}
        canPick={canPick}
        onClick={() => f2 && canPick && onPick(match.id, f2.id)}
      />
    </div>
  );
}

// ─── Fighter Row ─────────────────────────────────────────────────────────────

function FighterRow({ fighter, isWinner, isLoser, canPick, onClick }: {
  fighter: Fighter | null;
  isWinner: boolean;
  isLoser: boolean;
  canPick: boolean;
  onClick: () => void;
}) {
  if (!fighter) {
    return (
      <div className="flex items-center gap-2 px-3 py-2.5 h-11">
        <div className="w-6 h-6 rounded-full bg-zinc-800/60 flex-shrink-0" />
        <span className="text-[11px] text-zinc-700 italic">TBD</span>
      </div>
    );
  }

  return (
    <button
      onClick={onClick}
      disabled={!canPick}
      className={`w-full flex items-center gap-2 px-3 py-2.5 h-11 text-left transition-all group
        ${isWinner ? 'bg-red-600/20' : ''}
        ${isLoser ? 'opacity-35' : ''}
        ${canPick && !isWinner ? 'hover:bg-zinc-700/40 cursor-pointer' : ''}
        ${isWinner ? 'cursor-pointer hover:bg-red-600/10' : ''}
        ${!canPick ? 'cursor-default' : ''}
      `}
    >
      <Image
        src={fighter.thumbnail}
        alt={`${fighter.firstName} ${fighter.lastName}`}
        width={24}
        height={24}
        className={`rounded-full ring-1 flex-shrink-0 transition-all
          ${isWinner ? 'ring-red-500/60' : 'ring-zinc-700 group-hover:ring-zinc-500'}
        `}
        unoptimized
      />
      <div className="flex-1 min-w-0">
        <p className={`text-[11px] font-bold truncate leading-tight transition-colors
          ${isWinner ? 'text-red-400' : isLoser ? 'text-zinc-600' : 'text-zinc-300 group-hover:text-zinc-100'}
        `}>
          {fighter.firstName} {fighter.lastName[0]}.
        </p>
        <p className="text-[9px] text-zinc-600 leading-tight">{fighter.nationality} · {fighter.age}y</p>
      </div>
      {isWinner && <span className="text-red-400 text-[10px] flex-shrink-0 font-black">▶</span>}
    </button>
  );
}

// ─── Bracket Connector ────────────────────────────────────────────────────────

function BracketConnector({ count }: { count: number }) {
  return (
    <div className="flex flex-col justify-around self-stretch pt-[26px]" style={{ width: 24 }}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex-1 flex flex-col justify-around">
          <div className="flex-1 border-r border-t border-zinc-800/50 rounded-tr-sm" />
          <div className="flex-1 border-r border-b border-zinc-800/50 rounded-br-sm" />
        </div>
      ))}
    </div>
  );
}

// ─── Champion Slot ────────────────────────────────────────────────────────────

function ChampionSlot({ fighter }: { fighter: Fighter | null }) {
  return (
    <div className={`flex flex-col items-center gap-2 p-3 rounded-xl border w-32 text-center transition-all
      ${fighter ? 'border-amber-500/30 bg-amber-950/10' : 'border-zinc-800/30 bg-zinc-900/20 opacity-40'}
    `}>
      {fighter ? (
        <>
          <div className="relative">
            <div className="absolute inset-0 rounded-full bg-amber-400/20 blur-md" />
            <Image src={fighter.picture} alt="" width={52} height={52} className="relative rounded-full ring-2 ring-amber-500/50" unoptimized />
          </div>
          <div>
            <p className="text-[10px] text-amber-400 font-black uppercase tracking-wider">Champion</p>
            <p className="text-xs font-bold text-zinc-100 leading-tight mt-0.5">{fighter.firstName}</p>
            <p className="text-xs font-bold text-zinc-100 leading-tight">{fighter.lastName}</p>
          </div>
          <span className="text-lg">🏆</span>
        </>
      ) : (
        <>
          <div className="w-12 h-12 rounded-full bg-zinc-800/60" />
          <p className="text-[10px] text-zinc-600 font-bold uppercase tracking-wider">Champion</p>
          <span className="text-lg opacity-30">🏆</span>
        </>
      )}
    </div>
  );
}
