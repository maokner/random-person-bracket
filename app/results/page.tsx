'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import type { TournamentState, Fighter, Match } from '@/lib/types';
import { loadTournament, clearTournament, saveLeaderboardEntry } from '@/lib/storage';
import { getFighter, ROUND_LABELS } from '@/lib/tournament';
import type { AiBracketResult } from '@/app/api/bracket/route';

type PageState = 'calculating' | 'done';

export default function ResultsPage() {
  const router = useRouter();
  const [state, setState] = useState<TournamentState | null>(null);
  const [aiResult, setAiResult] = useState<AiBracketResult | null>(null);
  const [pageState, setPageState] = useState<PageState>('calculating');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const loaded = loadTournament();
    if (!loaded) { router.push('/'); return; }
    setState(loaded);
    fetchAiBracket(loaded);
  }, [router]);

  async function fetchAiBracket(tournament: TournamentState) {
    try {
      const res = await fetch('/api/bracket', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fighters: tournament.fighters, matches: tournament.matches }),
      });
      const data: AiBracketResult = await res.json();
      setAiResult(data);
    } catch {
      const picks: Record<string, string> = {};
      ['r1-0','r1-1','r1-2','r1-3','r2-0','r2-1','final'].forEach(id => {
        const match = tournament.matches.find(m => m.id === id);
        if (match?.fighter1Id && match?.fighter2Id) {
          picks[id] = Math.random() < 0.5 ? match.fighter1Id : match.fighter2Id;
        }
      });
      setAiResult({ picks, reasoning: 'The AI went with pure instinct.' });
    } finally {
      setPageState('done');
    }
  }

  function handleSave() {
    if (!state || !aiResult || saved) return;
    const matches = state.matches.filter(m => m.winnerId);
    const agreed = matches.filter(m => aiResult.picks[m.id] === m.winnerId).length;
    const total = matches.length;
    saveLeaderboardEntry({
      id: crypto.randomUUID(),
      date: Date.now(),
      agreed,
      total,
      accuracy: total > 0 ? Math.round(agreed / total * 100) : 0,
    });
    setSaved(true);
  }

  if (!state || pageState === 'calculating') {
    return (
      <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center gap-6">
        <div className="relative w-20 h-20">
          <div className="absolute inset-0 rounded-full border-4 border-zinc-800" />
          <div className="absolute inset-0 rounded-full border-4 border-t-red-500 animate-spin" />
          <div className="absolute inset-0 flex items-center justify-center text-2xl">🤖</div>
        </div>
        <div className="text-center">
          <p className="text-xl font-black text-zinc-100">Calculating your score...</p>
          <p className="text-zinc-500 text-sm mt-1">AI is filling out its own bracket</p>
        </div>
        <div className="flex gap-1.5">
          {[0,1,2].map(i => (
            <div key={i} className="w-2 h-2 rounded-full bg-red-600 animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
          ))}
        </div>
      </div>
    );
  }

  const userPicks = Object.fromEntries(state.matches.filter(m => m.winnerId).map(m => [m.id, m.winnerId!]));
  const aiPicks = aiResult?.picks ?? {};
  const allMatchIds = ['r1-0','r1-1','r1-2','r1-3','r2-0','r2-1','final'];
  const agreed = allMatchIds.filter(id => userPicks[id] && aiPicks[id] && userPicks[id] === aiPicks[id]).length;
  const total = allMatchIds.filter(id => userPicks[id] || aiPicks[id]).length;
  const score = total > 0 ? Math.round(agreed / total * 100) : 0;

  const userChampion = getFighter(state, userPicks['final'] ?? null);
  const aiChampion = getFighter(state, aiPicks['final'] ?? null);
  const championsMatch = userChampion?.id === aiChampion?.id;

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* Header */}
      <div className="border-b border-zinc-800/60 bg-zinc-950/80 backdrop-blur-sm">
        <div className="max-w-full px-6 py-4 flex items-center justify-between">
          <a href="/bracket" className="text-zinc-500 hover:text-zinc-300 text-sm transition-colors">← Bracket</a>
          <h1 className="text-xl font-black">Results</h1>
          <a href="/leaderboard" className="text-sm text-zinc-500 hover:text-zinc-300 transition-colors">🏆</a>
        </div>
      </div>

      {/* Score + reasoning */}
      <div className="max-w-2xl mx-auto px-6 pt-8 pb-6">
        <div className="text-center mb-6">
          <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-3">Agreement Score</p>
          <div className="inline-flex flex-col items-center gap-2 p-8 rounded-3xl border border-zinc-800/60 bg-zinc-900/40">
            <p className={`text-7xl font-black ${score >= 70 ? 'text-green-400' : score >= 40 ? 'text-amber-400' : 'text-red-400'}`}>
              {score}%
            </p>
            <p className="text-zinc-400 text-sm">{agreed} of {total} picks matched the AI</p>
            <p className="text-xs text-zinc-600 italic mt-1">
              {score === 100 ? '🤯 Perfect mind meld with the AI!' :
               score >= 70 ? '🧠 You think like the AI.' :
               score >= 40 ? '🤔 You see things differently.' :
               '🔥 Totally opposite brackets!'}
            </p>
          </div>
        </div>

        {aiResult?.reasoning && !aiResult.reasoning.startsWith('[') && (
          <div className="p-4 rounded-xl bg-zinc-900/40 border border-zinc-800/60">
            <p className="text-xs text-zinc-500 font-bold uppercase tracking-wider mb-2">🤖 AI&apos;s strategy</p>
            <p className="text-sm text-zinc-300 italic">&ldquo;{aiResult.reasoning}&rdquo;</p>
          </div>
        )}
      </div>

      {/* Bracket comparison — legend */}
      <div className="max-w-full px-6 pb-3 flex items-center justify-center gap-6">
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-red-500/70 flex-shrink-0" />
          <span className="text-xs text-zinc-400 font-medium">You 👤</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-blue-500/70 flex-shrink-0" />
          <span className="text-xs text-zinc-400 font-medium">AI 🤖</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-green-400 font-bold">✓</span>
          <span className="text-xs text-zinc-500">Agreed</span>
          <span className="text-xs text-zinc-600 ml-2 font-bold">✗</span>
          <span className="text-xs text-zinc-500">Different</span>
        </div>
      </div>

      {/* Visual bracket */}
      <div className="overflow-x-auto pb-6">
        <div className="flex items-start gap-3 px-8 py-2 min-w-max">

          <CompareRoundColumn
            label={ROUND_LABELS[1]}
            matches={state.matches.filter(m => m.round === 1).sort((a, b) => a.position - b.position)}
            state={state}
            userPicks={userPicks}
            aiPicks={aiPicks}
            containerClass="justify-around"
          />

          <BracketConnector count={2} />

          <CompareRoundColumn
            label={ROUND_LABELS[2]}
            matches={state.matches.filter(m => m.round === 2).sort((a, b) => a.position - b.position)}
            state={state}
            userPicks={userPicks}
            aiPicks={aiPicks}
            containerClass="justify-around"
          />

          <BracketConnector count={1} />

          <CompareRoundColumn
            label={ROUND_LABELS[3]}
            matches={state.matches.filter(m => m.round === 3)}
            state={state}
            userPicks={userPicks}
            aiPicks={aiPicks}
            containerClass="justify-center"
          />

          {/* Champions */}
          <div className="flex flex-col justify-center pl-2" style={{ height: 480 }}>
            <div className={`flex flex-col items-center gap-3 p-4 rounded-xl border w-36 text-center
              ${championsMatch ? 'border-green-500/30 bg-green-950/10' : 'border-zinc-700/40 bg-zinc-900/30'}
            `}>
              <p className="text-[10px] font-black text-zinc-500 uppercase tracking-wider">Champions</p>

              <div className="flex flex-col items-center gap-1">
                <span className="text-[9px] text-red-400 font-bold uppercase tracking-wider">You</span>
                {userChampion ? (
                  <>
                    <Image src={userChampion.picture} alt="" width={44} height={44} className="rounded-full ring-2 ring-red-500/50" unoptimized />
                    <p className="text-[10px] font-bold text-red-400 leading-tight">{userChampion.firstName}</p>
                    <p className="text-[10px] font-bold text-red-400 leading-tight">{userChampion.lastName}</p>
                  </>
                ) : <div className="w-11 h-11 rounded-full bg-zinc-800/60" />}
              </div>

              <div className="text-lg">{championsMatch ? '🤝' : '⚔️'}</div>

              <div className="flex flex-col items-center gap-1">
                <span className="text-[9px] text-blue-400 font-bold uppercase tracking-wider">AI</span>
                {aiChampion ? (
                  <>
                    <Image src={aiChampion.picture} alt="" width={44} height={44} className="rounded-full ring-2 ring-blue-500/50" unoptimized />
                    <p className="text-[10px] font-bold text-blue-400 leading-tight">{aiChampion.firstName}</p>
                    <p className="text-[10px] font-bold text-blue-400 leading-tight">{aiChampion.lastName}</p>
                  </>
                ) : <div className="w-11 h-11 rounded-full bg-zinc-800/60" />}
              </div>

              <span className={`text-[10px] font-black ${championsMatch ? 'text-green-400' : 'text-zinc-600'}`}>
                {championsMatch ? '✓ Same!' : '✗ Different'}
              </span>
            </div>
          </div>

        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-3 justify-center pb-10">
        {!saved ? (
          <button onClick={handleSave} className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-black font-black rounded-xl transition-colors text-sm">
            Save Score 🏆
          </button>
        ) : (
          <span className="px-5 py-2.5 bg-zinc-800 text-zinc-400 font-bold rounded-xl text-sm">✓ Saved</span>
        )}
        <button onClick={() => { clearTournament(); router.push('/'); }} className="px-5 py-2.5 bg-red-600 hover:bg-red-500 text-white font-black rounded-xl transition-colors text-sm">
          New Tournament
        </button>
        <a href="/leaderboard" className="px-5 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold rounded-xl transition-colors text-sm">
          Leaderboard
        </a>
      </div>
    </div>
  );
}

// ─── Compare Round Column ─────────────────────────────────────────────────────

function CompareRoundColumn({ label, matches, state, userPicks, aiPicks, containerClass }: {
  label: string;
  matches: Match[];
  state: TournamentState;
  userPicks: Record<string, string>;
  aiPicks: Record<string, string>;
  containerClass: string;
}) {
  return (
    <div className="flex flex-col" style={{ height: 480 }}>
      <p className="text-[10px] font-black text-zinc-600 uppercase tracking-widest text-center mb-3 flex-shrink-0">{label}</p>
      <div className={`flex flex-col flex-1 gap-3 ${containerClass}`}>
        {matches.map(match => (
          <CompareMatchCard
            key={match.id}
            match={match}
            state={state}
            userWinnerId={userPicks[match.id] ?? null}
            aiWinnerId={aiPicks[match.id] ?? null}
          />
        ))}
      </div>
    </div>
  );
}

// ─── Compare Match Card ───────────────────────────────────────────────────────

function CompareMatchCard({ match, state, userWinnerId, aiWinnerId }: {
  match: Match;
  state: TournamentState;
  userWinnerId: string | null;
  aiWinnerId: string | null;
}) {
  const f1 = getFighter(state, match.fighter1Id);
  const f2 = getFighter(state, match.fighter2Id);
  if (!f1 || !f2) return (
    <div className="w-48 rounded-xl border border-zinc-800/30 bg-zinc-900/20 opacity-40" style={{ height: 90 }} />
  );

  const agreed = userWinnerId && aiWinnerId && userWinnerId === aiWinnerId;

  return (
    <div className={`w-48 rounded-xl border overflow-hidden
      ${agreed ? 'border-green-500/30 bg-zinc-900/60' : 'border-zinc-700/40 bg-zinc-900/60'}
    `}>
      <CompareFighterRow fighter={f1} userPicked={userWinnerId === f1.id} aiPicked={aiWinnerId === f1.id} />
      <div className="h-px bg-zinc-800/60" />
      <CompareFighterRow fighter={f2} userPicked={userWinnerId === f2.id} aiPicked={aiWinnerId === f2.id} />
      {/* Agreement badge */}
      <div className={`flex items-center justify-center gap-1 py-1 text-[9px] font-black
        ${agreed ? 'bg-green-950/30 text-green-500' : 'bg-zinc-800/40 text-zinc-600'}
      `}>
        <span>{agreed ? '✓ Agreed' : userWinnerId && aiWinnerId ? '✗ Different' : '—'}</span>
      </div>
    </div>
  );
}

// ─── Compare Fighter Row ──────────────────────────────────────────────────────

function CompareFighterRow({ fighter, userPicked, aiPicked }: {
  fighter: Fighter;
  userPicked: boolean;
  aiPicked: boolean;
}) {
  const isAnyWinner = userPicked || aiPicked;

  return (
    <div className={`flex items-center gap-2 px-2.5 py-2 h-11 transition-all
      ${!isAnyWinner ? 'opacity-40' : ''}
    `}>
      <Image
        src={fighter.thumbnail}
        alt={`${fighter.firstName} ${fighter.lastName}`}
        width={22}
        height={22}
        className="rounded-full ring-1 ring-zinc-700 flex-shrink-0"
        unoptimized
      />
      <div className="flex-1 min-w-0">
        <p className={`text-[10px] font-bold truncate leading-tight ${isAnyWinner ? 'text-zinc-200' : 'text-zinc-600'}`}>
          {fighter.firstName} {fighter.lastName[0]}.
        </p>
        <p className="text-[8px] text-zinc-600 leading-tight">{fighter.nationality} · {fighter.age}y</p>
      </div>
      {/* Pick indicators */}
      <div className="flex gap-0.5 flex-shrink-0">
        <span className={`w-3 h-3 rounded-full flex-shrink-0 transition-all ${userPicked ? 'bg-red-500' : 'bg-zinc-800'}`} title="Your pick" />
        <span className={`w-3 h-3 rounded-full flex-shrink-0 transition-all ${aiPicked ? 'bg-blue-500' : 'bg-zinc-800'}`} title="AI pick" />
      </div>
    </div>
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
