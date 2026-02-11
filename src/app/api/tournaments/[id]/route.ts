import { NextResponse } from 'next/server';
import { z } from 'zod';
import { tournamentRepo } from '@/data/repositories/tournament.repo';

const UpdateTournamentSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  tableType: z.union([z.literal(6), z.literal(9)]).optional(),
  isOnline: z.boolean().optional(),
});

type Params = { params: { id: string } };

export async function GET(_request: Request, { params }: Params) {
  const tournament = tournamentRepo.findById(params.id);
  if (!tournament) {
    return NextResponse.json({ error: 'Tournament not found' }, { status: 404 });
  }
  return NextResponse.json(tournament);
}

export async function PUT(request: Request, { params }: Params) {
  const body = await request.json();
  const parsed = UpdateTournamentSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const updated = tournamentRepo.update(params.id, parsed.data);
  if (!updated) {
    return NextResponse.json({ error: 'Tournament not found' }, { status: 404 });
  }
  return NextResponse.json(updated);
}

export async function DELETE(_request: Request, { params }: Params) {
  const deleted = tournamentRepo.delete(params.id);
  if (!deleted) {
    return NextResponse.json({ error: 'Tournament not found' }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}
