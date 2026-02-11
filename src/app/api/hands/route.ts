import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handRepo } from '@/data/repositories/hand.repo';

const CreateHandSchema = z.object({
  tournamentId: z.string().uuid(),
  levelId: z.string().uuid(),
  handNumber: z.number().int().positive(),
  events: z.array(z.record(z.unknown())),
  heroPosition: z.string(),
  heroCards: z.array(z.string()).length(2),
  board: z.array(z.string()).nullable().default(null),
  winners: z.array(z.string()),
  finalPot: z.number().int().min(0),
  finalPotBB: z.number().min(0),
  result: z.enum(['win', 'lose', 'chop', 'fold']),
  playerCount: z.number().int().positive(),
  remainingStack: z.number().int().nullable().optional(),
  totalPlayers: z.number().int().nullable().optional(),
  remainingPlayers: z.number().int().nullable().optional(),
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const levelId = searchParams.get('levelId');
  const tournamentId = searchParams.get('tournamentId');

  if (levelId) {
    const handsList = handRepo.findByLevel(levelId);
    return NextResponse.json(handsList);
  }

  if (tournamentId) {
    const handsList = handRepo.findByTournament(tournamentId);
    return NextResponse.json(handsList);
  }

  return NextResponse.json(
    { error: 'levelId or tournamentId query parameter required' },
    { status: 400 },
  );
}

export async function POST(request: Request) {
  const body = await request.json();
  const parsed = CreateHandSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const hand = handRepo.create({
    ...parsed.data,
    events: parsed.data.events as unknown as string,
    heroCards: parsed.data.heroCards as unknown as string,
    board: parsed.data.board as unknown as string | null,
    winners: parsed.data.winners as unknown as string,
    finalPotBB: Math.round(parsed.data.finalPotBB),
  });

  return NextResponse.json(hand, { status: 201 });
}
