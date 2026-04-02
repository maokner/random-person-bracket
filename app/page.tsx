'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import type { Fighter, TournamentState } from '@/lib/types';
import { createInitialMatches, seedBracket } from '@/lib/tournament';
import { saveTournament, loadTournament, clearTournament } from '@/lib/storage';

interface RandomUserResult {
  login: { uuid: string };
  name: { first: string; last: string };
  picture: { large: string; medium: string; thumbnail: string };
  dob: { age: number };
  location: { city: string; country: string };
  nat: string;
}

export default function SeedingPage() {
  const router = useRouter();
  const [fighters, setFighters] = useState<Fighter[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [existingTournament, setExistingTournament] = useState<TournamentState | null>(null);
  const dragIndex = useRef<number | null>(null);

  useEffect(() => {
    const existing = loadTournament();
    if (existing && existing.phase === 'filling') {
      setExistingTournament(existing);
      setLoading(false);
    } else {
      fetchFighters();
    }
  }, []);

  async function fetchFighters() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('https://randomuser.me/api/?results=8&gender=male&inc=login,name,picture,dob,location,nat');
      if (!res.ok) throw new Error('Failed to fetch fighters');
      const data = await res.json();
      const mapped: Fighter[] = (data.results as RandomUserResult[]).map((u, i) => ({
        id: u.login.uuid,
        firstName: u.name.first,
        lastName: u.name.last,
        picture: u.picture.large,
        thumbnail: u.picture.thumbnail,
        age: u.dob.age,
        city: u.location.city,
        country: u.location.country,
        nationality: u.nat,
        seed: i + 1,
      }));
      setFighters(mapped);
    } catch {
      setError('Could not load fighters. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }

  function handleDragStart(e: React.DragEvent, index: number) {
    dragIndex.current = index;
    e.dataTransfer.effectAllowed = 'move';
  }

  function handleDragOver(e: React.DragEvent) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  }

  function handleDrop(e: React.DragEvent, dropIndex: number) {
    e.preventDefault();
    if (dragIndex.current === null || dragIndex.current === dropIndex) return;
    const updated = [...fighters];
    const [dragged] = updated.splice(dragIndex.current, 1);
    updated.splice(dropIndex, 0, dragged);
    setFighters(updated.map((f, i) => ({ ...f, seed: i + 1 })));
    dragIndex.current = null;
  }

  function startTournament() {
    const matches = createInitialMatches();
    const seeded = seedBracket(fighters, matches);
    const state: TournamentState = {
      fighters,
      matches: seeded,
      phase: 'filling',
      createdAt: Date.now(),
    };
    saveTournament(state);
    router.push('/bracket');
  }

  if (existingTournament) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-8">
        <div className="text-center max-w-md">
          <div className="text-6xl mb-6">🥊</div>
          <h1 className="text-3xl font-black text-zinc-100 mb-2">Tournament In Progress</h1>
          <p className="text-zinc-400 mb-8">You have an unfinished tournament. Want to continue?</p>
          <div className="flex gap-4 justify-center">
            <button
              onClick={() => router.push('/bracket')}
              className="px-6 py-3 bg-red-600 hover:bg-red-500 text-white font-bold rounded-xl transition-colors"
            >
              Resume Fight
            </button>
            <button
              onClick={() => { clearTournament(); setExistingTournament(null); fetchFighters(); }}
              className="px-6 py-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold rounded-xl transition-colors"
            >
              Start Fresh
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="text-center">
          <div className="text-5xl mb-4 animate-bounce">🥊</div>
          <p className="text-zinc-400 text-lg">Recruiting fighters...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-8">
        <div className="text-center">
          <p className="text-red-400 mb-4">{error}</p>
          <button onClick={fetchFighters} className="px-6 py-3 bg-red-600 hover:bg-red-500 text-white font-bold rounded-xl transition-colors">
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* Header */}
      <div className="border-b border-zinc-800/60 bg-zinc-950/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl">🥊</span>
            <div>
              <h1 className="text-xl font-black tracking-tight">Fight Tournament</h1>
              <p className="text-xs text-zinc-500">Predictor</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={fetchFighters}
              className="text-sm text-zinc-500 hover:text-zinc-300 transition-colors px-3 py-1.5 rounded-lg hover:bg-zinc-800"
            >
              ↺ Reroll
            </button>
            <a href="/leaderboard" className="text-sm text-zinc-500 hover:text-zinc-300 transition-colors px-3 py-1.5 rounded-lg hover:bg-zinc-800">
              🏆 Leaderboard
            </a>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-8">
        <div className="text-center mb-10">
          <h2 className="text-4xl font-black mb-2">
            <span className="text-zinc-100">Seed the</span>{' '}
            <span className="text-red-500">Bracket</span>
          </h2>
          <p className="text-zinc-400 text-lg">
            Drag fighters to reorder seeds. #1 fights #16, #2 fights #15, etc.
          </p>
        </div>

        {/* Fighter Grid */}
        <div className="grid grid-cols-4 gap-3 mb-10">
          {fighters.map((fighter, index) => {
            const flagUrl = `https://flagcdn.com/24x18/${fighter.nationality.toLowerCase()}.png`;
            return (
              <div
                key={fighter.id}
                draggable
                onDragStart={(e) => handleDragStart(e, index)}
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, index)}
                className="group flex flex-col items-center gap-2 p-3 rounded-xl border border-zinc-700/50 bg-zinc-900/60 hover:border-zinc-500/50 cursor-grab active:cursor-grabbing transition-all hover:bg-zinc-900"
              >
                <div className="relative">
                  <div className={`absolute -top-1 -left-1 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black z-10
                    ${index === 0 ? 'bg-amber-500 text-black' : index < 4 ? 'bg-red-600 text-white' : 'bg-zinc-700 text-zinc-300'}`}>
                    {index + 1}
                  </div>
                  <Image
                    src={fighter.picture}
                    alt={`${fighter.firstName} ${fighter.lastName}`}
                    width={64}
                    height={64}
                    className="rounded-full object-cover ring-2 ring-zinc-700 group-hover:ring-zinc-500 transition-all"
                    unoptimized
                  />
                </div>
                <div className="text-center w-full">
                  <p className="text-xs font-bold text-zinc-200 truncate">{fighter.firstName}</p>
                  <p className="text-xs font-bold text-zinc-200 truncate">{fighter.lastName}</p>
                  <div className="flex items-center justify-center gap-1 mt-1">
                    <img src={flagUrl} alt={fighter.nationality} className="h-2.5 rounded-sm" />
                    <span className="text-[10px] text-zinc-500">{fighter.age}y</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Round 1 Preview */}
        <div className="mb-10 p-6 rounded-2xl border border-zinc-800/60 bg-zinc-900/30">
          <h3 className="text-sm font-bold text-zinc-500 uppercase tracking-wider mb-4">Quarterfinal Matchups</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {Array.from({ length: 4 }, (_, i) => {
              const f1 = fighters[i];
              const f2 = fighters[7 - i];
              if (!f1 || !f2) return null;
              return (
                <div key={i} className="flex items-center gap-2 p-2 rounded-lg bg-zinc-800/40 border border-zinc-700/30">
                  <div className="flex flex-col items-center gap-1 flex-1 min-w-0">
                    <Image src={f1.thumbnail} alt="" width={28} height={28} className="rounded-full ring-1 ring-zinc-600" unoptimized />
                    <span className="text-[10px] text-zinc-400 font-medium truncate w-full text-center">{f1.firstName}</span>
                  </div>
                  <span className="text-xs text-zinc-600 font-black flex-shrink-0">vs</span>
                  <div className="flex flex-col items-center gap-1 flex-1 min-w-0">
                    <Image src={f2.thumbnail} alt="" width={28} height={28} className="rounded-full ring-1 ring-zinc-600" unoptimized />
                    <span className="text-[10px] text-zinc-400 font-medium truncate w-full text-center">{f2.firstName}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Start */}
        <div className="text-center">
          <button
            onClick={startTournament}
            className="px-12 py-4 bg-red-600 hover:bg-red-500 active:bg-red-700 text-white font-black text-xl rounded-2xl transition-all shadow-lg shadow-red-900/30 hover:shadow-red-900/50 hover:-translate-y-0.5"
          >
            Generate Bracket →
          </button>
          <p className="text-xs text-zinc-600 mt-3">Fill out your bracket · AI fills its own · See how much you agree</p>
        </div>
      </div>
    </div>
  );
}
