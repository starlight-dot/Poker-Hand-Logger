import { NextResponse } from 'next/server';
import { z } from 'zod';
import { tournamentRepo } from '@/data/repositories/tournament.repo';

const CreateTournamentSchema = z.object({
  name: z.string().min(1).max(100),
  tableType: z.union([z.literal(6), z.literal(9)]),
  isOnline: z.boolean().optional().default(false),
});

export async function GET() {
  const tournaments = tournamentRepo.findAll();
  return NextResponse.json(tournaments);
}

export async function POST(request: Request) {
  const body = await request.json();
  const parsed = CreateTournamentSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const tournament = tournamentRepo.create(parsed.data);
  return NextResponse.json(tournament, { status: 201 });
}
