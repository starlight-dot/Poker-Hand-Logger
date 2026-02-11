import { NextResponse } from 'next/server';
import { z } from 'zod';
import { levelRepo } from '@/data/repositories/level.repo';

const CreateLevelSchema = z.object({
  tournamentId: z.string().uuid(),
  label: z.string().min(1).max(50),
  sb: z.number().int().positive(),
  bb: z.number().int().positive(),
  ante: z.number().int().min(0).default(0),
  anteMode: z.enum(['bb_ante', 'per_person']).default('bb_ante'),
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const tournamentId = searchParams.get('tournamentId');

  if (!tournamentId) {
    return NextResponse.json(
      { error: 'tournamentId query parameter required' },
      { status: 400 },
    );
  }

  const levels = levelRepo.findByTournament(tournamentId);
  return NextResponse.json(levels);
}

export async function POST(request: Request) {
  const body = await request.json();
  const parsed = CreateLevelSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const sortOrder = levelRepo.getNextSortOrder(parsed.data.tournamentId);
  const level = levelRepo.create({ ...parsed.data, sortOrder });
  return NextResponse.json(level, { status: 201 });
}
