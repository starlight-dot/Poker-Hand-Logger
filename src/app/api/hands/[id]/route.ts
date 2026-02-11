import { NextResponse } from 'next/server';
import { handRepo } from '@/data/repositories/hand.repo';

type Params = { params: { id: string } };

export async function GET(_request: Request, { params }: Params) {
  const hand = handRepo.findById(params.id);
  if (!hand) {
    return NextResponse.json({ error: 'Hand not found' }, { status: 404 });
  }
  return NextResponse.json(hand);
}

export async function DELETE(_request: Request, { params }: Params) {
  const deleted = handRepo.delete(params.id);
  if (!deleted) {
    return NextResponse.json({ error: 'Hand not found' }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}
