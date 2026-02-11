import { NextResponse } from 'next/server';
import { z } from 'zod';
import { levelRepo } from '@/data/repositories/level.repo';

const UpdateLevelSchema = z.object({
  label: z.string().min(1).max(50).optional(),
  sb: z.number().int().positive().optional(),
  bb: z.number().int().positive().optional(),
  ante: z.number().int().min(0).optional(),
  anteMode: z.enum(['bb_ante', 'per_person']).optional(),
  sortOrder: z.number().int().min(0).optional(),
});

type Params = { params: { id: string } };

export async function GET(_request: Request, { params }: Params) {
  const level = levelRepo.findById(params.id);
  if (!level) {
    return NextResponse.json({ error: 'Level not found' }, { status: 404 });
  }
  return NextResponse.json(level);
}

export async function PUT(request: Request, { params }: Params) {
  const body = await request.json();
  const parsed = UpdateLevelSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const updated = levelRepo.update(params.id, parsed.data);
  if (!updated) {
    return NextResponse.json({ error: 'Level not found' }, { status: 404 });
  }
  return NextResponse.json(updated);
}

export async function DELETE(_request: Request, { params }: Params) {
  const deleted = levelRepo.delete(params.id);
  if (!deleted) {
    return NextResponse.json({ error: 'Level not found' }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}
