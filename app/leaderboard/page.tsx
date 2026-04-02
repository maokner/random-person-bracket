'use client';

import { useEffect, useState } from 'react';
import type { LeaderboardEntry } from '@/lib/types';
import { loadLeaderboard } from '@/lib/storage';

export default function LeaderboardPage() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);

  useEffect(() => {
    setEntries(loadLeaderboard());
  }, []);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* Header */}
      <div className="border-b border-zinc-800/60 bg-zinc-950/80 backdrop-blur-sm">
        <div className="max-w-2xl mx-auto px-6 py-4 flex items-center justify-between">
          <a href="/" className="text-zinc-500 hover:text-zinc-300 transition-colors text-sm">← Home</a>
          <h1 className="text-xl font-black">🏆 Leaderboard</h1>
          <div className="w-16" />
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-6 py-10">
        <div className="text-center mb-10">
          <h2 className="text-3xl font-black mb-2">Your Sessions</h2>
          <p className="text-zinc-500">How often do you agree with the AI?</p>
        </div>

        {entries.length === 0 ? (
          <div className="text-center py-20">
            <div className="text-5xl mb-4">🥊</div>
            <p className="text-zinc-500 text-lg mb-2">No sessions yet</p>
            <p className="text-zinc-600 text-sm mb-8">Complete a tournament and save your score to appear here</p>
            <a
              href="/"
              className="px-6 py-3 bg-red-600 hover:bg-red-500 text-white font-bold rounded-xl transition-colors inline-block"
            >
              Start a Tournament
            </a>
          </div>
        ) : (
          <>
            {/* Stats summary */}
            <div className="grid grid-cols-3 gap-4 mb-8">
              <div className="p-4 rounded-xl bg-zinc-900/60 border border-zinc-800/60 text-center">
                <p className="text-xs text-zinc-500 uppercase tracking-wider mb-1">Sessions</p>
                <p className="text-2xl font-black text-zinc-100">{entries.length}</p>
              </div>
              <div className="p-4 rounded-xl bg-zinc-900/60 border border-zinc-800/60 text-center">
                <p className="text-xs text-zinc-500 uppercase tracking-wider mb-1">Best</p>
                <p className="text-2xl font-black text-amber-400">
                  {Math.max(...entries.map(e => e.accuracy))}%
                </p>
              </div>
              <div className="p-4 rounded-xl bg-zinc-900/60 border border-zinc-800/60 text-center">
                <p className="text-xs text-zinc-500 uppercase tracking-wider mb-1">Avg</p>
                <p className="text-2xl font-black text-zinc-100">
                  {Math.round(entries.reduce((s, e) => s + e.accuracy, 0) / entries.length)}%
                </p>
              </div>
            </div>

            {/* Entries list */}
            <div className="flex flex-col gap-3">
              {entries.map((entry, i) => {
                const date = new Date(entry.date);
                const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
                const timeStr = date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
                const isBest = entry.accuracy === Math.max(...entries.map(e => e.accuracy));

                return (
                  <div
                    key={entry.id}
                    className={`flex items-center gap-4 p-4 rounded-xl border transition-all
                      ${isBest && i === entries.findIndex(e => e.accuracy === Math.max(...entries.map(x => x.accuracy)))
                        ? 'border-amber-500/30 bg-amber-950/10'
                        : 'border-zinc-700/40 bg-zinc-900/40'
                      }
                    `}
                  >
                    {/* Rank */}
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-black flex-shrink-0
                      ${i === 0 ? 'bg-amber-500 text-black' : i === 1 ? 'bg-zinc-400 text-black' : i === 2 ? 'bg-orange-700 text-white' : 'bg-zinc-800 text-zinc-400'}
                    `}>
                      {i + 1}
                    </div>

                    {/* Accuracy bar */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs text-zinc-500">{dateStr} · {timeStr}</span>
                        <span className="text-sm text-zinc-400">{entry.agreed}/{entry.total} agreed with AI</span>
                      </div>
                      <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            entry.accuracy >= 80 ? 'bg-green-500' :
                            entry.accuracy >= 60 ? 'bg-amber-500' :
                            entry.accuracy >= 40 ? 'bg-orange-500' : 'bg-red-500'
                          }`}
                          style={{ width: `${entry.accuracy}%` }}
                        />
                      </div>
                    </div>

                    {/* Score */}
                    <div className={`text-2xl font-black flex-shrink-0 ${
                      entry.accuracy >= 80 ? 'text-green-400' :
                      entry.accuracy >= 60 ? 'text-amber-400' :
                      entry.accuracy >= 40 ? 'text-orange-400' : 'text-red-400'
                    }`}>
                      {entry.accuracy}%
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="text-center mt-8">
              <a
                href="/"
                className="px-6 py-3 bg-red-600 hover:bg-red-500 text-white font-bold rounded-xl transition-colors inline-block"
              >
                New Tournament
              </a>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
