'use client';

import Image from 'next/image';
import type { Fighter } from '@/lib/types';

interface FighterCardProps {
  fighter: Fighter;
  draggable?: boolean;
  onDragStart?: (e: React.DragEvent) => void;
  onDragOver?: (e: React.DragEvent) => void;
  onDrop?: (e: React.DragEvent) => void;
  highlighted?: boolean;
  winner?: boolean;
  loser?: boolean;
  onClick?: () => void;
  compact?: boolean;
}

export default function FighterCard({
  fighter,
  draggable,
  onDragStart,
  onDragOver,
  onDrop,
  highlighted,
  winner,
  loser,
  onClick,
  compact,
}: FighterCardProps) {
  const flagUrl = `https://flagcdn.com/24x18/${fighter.nationality.toLowerCase()}.png`;

  if (compact) {
    return (
      <div
        className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all
          ${winner ? 'bg-amber-500/20 border border-amber-500/50' : ''}
          ${loser ? 'bg-zinc-800/50 border border-zinc-700/50 opacity-50' : ''}
          ${!winner && !loser ? 'bg-zinc-800/80 border border-zinc-700/40' : ''}
          ${onClick ? 'cursor-pointer hover:border-red-500/50' : ''}
        `}
        onClick={onClick}
      >
        <Image
          src={fighter.thumbnail}
          alt={`${fighter.firstName} ${fighter.lastName}`}
          width={32}
          height={32}
          className="rounded-full object-cover ring-1 ring-zinc-600"
          unoptimized
        />
        <div className="flex-1 min-w-0">
          <p className={`text-sm font-semibold truncate ${winner ? 'text-amber-400' : 'text-zinc-200'}`}>
            {fighter.firstName} {fighter.lastName}
          </p>
          <p className="text-xs text-zinc-500">Age {fighter.age} · {fighter.nationality}</p>
        </div>
        {winner && <span className="text-amber-400 text-xs font-bold">WIN</span>}
      </div>
    );
  }

  return (
    <div
      draggable={draggable}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onClick={onClick}
      className={`
        relative group flex flex-col items-center gap-3 p-4 rounded-xl border transition-all select-none
        ${draggable ? 'cursor-grab active:cursor-grabbing' : ''}
        ${onClick ? 'cursor-pointer' : ''}
        ${highlighted ? 'border-red-500/60 bg-red-950/20 shadow-lg shadow-red-900/20' : ''}
        ${winner ? 'border-amber-500/60 bg-amber-950/20 shadow-lg shadow-amber-900/20' : ''}
        ${loser ? 'border-zinc-700/30 bg-zinc-900/30 opacity-40' : ''}
        ${!highlighted && !winner && !loser ? 'border-zinc-700/50 bg-zinc-900/60 hover:border-zinc-500/50' : ''}
      `}
    >
      <div className="relative">
        <div className="absolute inset-0 rounded-full bg-gradient-to-b from-red-500/20 to-transparent blur-md" />
        <Image
          src={fighter.picture}
          alt={`${fighter.firstName} ${fighter.lastName}`}
          width={80}
          height={80}
          className="relative rounded-full object-cover ring-2 ring-zinc-700 group-hover:ring-zinc-500 transition-all"
          unoptimized
        />
        <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-zinc-800 ring-1 ring-zinc-700 flex items-center justify-center text-[10px] font-bold text-zinc-400">
          {fighter.seed}
        </div>
      </div>

      <div className="text-center">
        <p className={`font-bold text-sm leading-tight ${winner ? 'text-amber-400' : 'text-zinc-100'}`}>
          {fighter.firstName}
        </p>
        <p className={`font-bold text-sm leading-tight ${winner ? 'text-amber-400' : 'text-zinc-100'}`}>
          {fighter.lastName}
        </p>
        <div className="flex items-center justify-center gap-1 mt-1">
          <img src={flagUrl} alt={fighter.nationality} className="h-3 rounded-sm" />
          <span className="text-xs text-zinc-500">Age {fighter.age}</span>
        </div>
        <p className="text-xs text-zinc-600 mt-0.5 truncate max-w-[100px]">{fighter.city}</p>
      </div>

      {winner && (
        <div className="absolute -top-2 -right-2 bg-amber-500 text-black text-[10px] font-black px-1.5 py-0.5 rounded-full">
          CHAMP
        </div>
      )}
    </div>
  );
}
