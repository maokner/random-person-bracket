import { NextRequest, NextResponse } from 'next/server';
import type { Fighter, Match } from '@/lib/types';

interface BracketRequest {
  fighters: Fighter[];
  matches: Match[]; // round-1 matches pre-seeded; later rounds empty
}

export interface AiBracketResult {
  // matchId → winnerId (fighter id)
  picks: Record<string, string>;
  reasoning: string;
}

function randomBracket(fighters: Fighter[], matches: Match[]): AiBracketResult {
  const picks: Record<string, string> = {};
  const resolved = new Map<string, string>(); // matchId → winnerId

  const simulate = (match: Match, allMatches: Match[]): string => {
    if (resolved.has(match.id)) return resolved.get(match.id)!;

    let f1Id = match.fighter1Id;
    let f2Id = match.fighter2Id;

    // For later rounds, get winners from previous round
    if (!f1Id || !f2Id) {
      const feeders = allMatches.filter(m => m.round === match.round - 1 && Math.floor(m.position / 2) === match.position);
      const feeder0 = feeders.find(m => m.position % 2 === 0);
      const feeder1 = feeders.find(m => m.position % 2 === 1);
      if (feeder0) f1Id = simulate(feeder0, allMatches);
      if (feeder1) f2Id = simulate(feeder1, allMatches);
    }

    const winner = Math.random() < 0.5 ? (f1Id ?? '') : (f2Id ?? '');
    picks[match.id] = winner;
    resolved.set(match.id, winner);
    return winner;
  };

  for (let round = 1; round <= 3; round++) {
    matches.filter(m => m.round === round).forEach(m => simulate(m, matches));
  }

  return { picks, reasoning: '[No AI key — random bracket generated]' };
}

export async function POST(req: NextRequest) {
  const { fighters, matches }: BracketRequest = await req.json();
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    return NextResponse.json(randomBracket(fighters, matches));
  }

  // Build a readable fighter list and QF matchups for the prompt
  const fighterMap = Object.fromEntries(fighters.map(f => [f.id, f]));
  const qfMatches = matches.filter(m => m.round === 1).sort((a, b) => a.position - b.position);

  const matchupLines = qfMatches.map(m => {
    const f1 = fighterMap[m.fighter1Id!];
    const f2 = fighterMap[m.fighter2Id!];
    return `QF Match ${m.position + 1} (id: ${m.id}): ${f1.firstName} ${f1.lastName} (${f1.nationality}, age ${f1.age}, from ${f1.city}) VS ${f2.firstName} ${f2.lastName} (${f2.nationality}, age ${f2.age}, from ${f2.city})`;
  }).join('\n');

  const prompt = `You are a dramatic fight tournament commentator. Fill out a complete 8-person single-elimination bracket.

The bracket has 3 rounds:
- Quarterfinals (QF): 4 matches → 4 winners
- Semifinals (SF): 2 matches using QF winners → 2 winners
- Final: 1 match using SF winners → champion

QF matchups:
${matchupLines}

Rules:
- Pick a winner for each QF match
- SF match 0: winner of QF match 1 vs winner of QF match 2
- SF match 1: winner of QF match 3 vs winner of QF match 4
- Final: winner of SF match 0 vs winner of SF match 1
- Base picks on age, nationality, name energy, city, or pure vibes — have fun with it

Respond ONLY with valid JSON in this exact shape:
{
  "picks": {
    "r1-0": "<fighter_id>",
    "r1-1": "<fighter_id>",
    "r1-2": "<fighter_id>",
    "r1-3": "<fighter_id>",
    "r2-0": "<fighter_id>",
    "r2-1": "<fighter_id>",
    "final": "<fighter_id>"
  },
  "reasoning": "<2-3 fun sentences about your overall bracket strategy>"
}

Fighter IDs to use:
${fighters.map(f => `${f.id} = ${f.firstName} ${f.lastName}`).join('\n')}`;

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' },
        max_tokens: 500,
      }),
    });

    if (!response.ok) throw new Error(`OpenAI ${response.status}`);

    const data = await response.json();
    const parsed = JSON.parse(data.choices[0].message.content) as AiBracketResult;

    // Validate: every pick must be a real fighter id
    const validIds = new Set(fighters.map(f => f.id));
    const matchIds = ['r1-0', 'r1-1', 'r1-2', 'r1-3', 'r2-0', 'r2-1', 'final'];
    for (const mid of matchIds) {
      if (!validIds.has(parsed.picks[mid])) {
        // Fall back to random for invalid picks
        return NextResponse.json(randomBracket(fighters, matches));
      }
    }

    return NextResponse.json(parsed);
  } catch (err) {
    console.error('AI bracket error:', err);
    return NextResponse.json(randomBracket(fighters, matches));
  }
}
