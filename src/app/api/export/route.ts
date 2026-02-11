import { NextResponse } from 'next/server';
import { handRepo } from '@/data/repositories/hand.repo';
import { tournamentRepo } from '@/data/repositories/tournament.repo';
import { levelRepo } from '@/data/repositories/level.repo';
import {
  formatHandsAsText,
  exportForTimestampEditor,
} from '@/pipeline/export-for-remotion';
import type { HandEvent } from '@/domain/poker/types';
import type { StoredHand } from '@/pipeline/hand-to-events';
import type { TextExportHand } from '@/pipeline/export-for-remotion';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const tournamentId = searchParams.get('tournamentId');
  const levelId = searchParams.get('levelId');
  const format = searchParams.get('format') ?? 'json';
  const videoFile = searchParams.get('videoFile') ?? '';

  if (!tournamentId && !levelId) {
    return NextResponse.json(
      { error: 'tournamentId or levelId required' },
      { status: 400 },
    );
  }

  const handsList = levelId
    ? handRepo.findByLevel(levelId)
    : handRepo.findByTournament(tournamentId!);

  // ─── Text format ───
  if (format === 'text') {
    // 토너먼트 정보 조회
    const tournament = tournamentId
      ? tournamentRepo.findById(tournamentId)
      : handsList[0]
        ? tournamentRepo.findById(handsList[0].tournamentId)
        : null;

    // 레벨 정보 매핑
    const levelMap = new Map<string, string>();
    if (tournament) {
      const levels = levelRepo.findByTournament(tournament.id);
      for (const level of levels) {
        levelMap.set(level.id, level.label);
      }
    }

    const textHands: TextExportHand[] = handsList.map((h) => ({
      handNumber: h.handNumber,
      heroPosition: h.heroPosition,
      heroCards: h.heroCards as string[],
      board: h.board as string[] | null,
      events: h.events as unknown as HandEvent[],
      finalPot: h.finalPot,
      finalPotBB: h.finalPotBB,
      result: h.result,
      winners: h.winners as string[],
      tournamentName: tournament?.name ?? 'Tournament',
      levelLabel: levelMap.get(h.levelId) ?? '',
    }));

    const text = formatHandsAsText(textHands);
    return new NextResponse(text, {
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }

  // ─── Pipeline format (event streams for timestamp editor) ───
  if (format === 'pipeline') {
    const tournament = tournamentId
      ? tournamentRepo.findById(tournamentId)
      : undefined;

    const storedHands: StoredHand[] = handsList.map((h) => ({
      id: h.id,
      tournamentId: h.tournamentId,
      levelId: h.levelId,
      handNumber: h.handNumber,
      events: h.events as unknown as HandEvent[],
      heroPosition: h.heroPosition,
      heroCards: h.heroCards as string[],
      board: h.board as string[] | null,
      winners: h.winners as string[],
      finalPot: h.finalPot,
      finalPotBB: h.finalPotBB,
      result: h.result,
      playerCount: h.playerCount,
      remainingStack: h.remainingStack,
      totalPlayers: h.totalPlayers,
      remainingPlayers: h.remainingPlayers,
      createdAt: h.createdAt,
    }));

    return NextResponse.json({
      tournament: tournament ?? null,
      hands: storedHands.map((h) => ({
        handId: h.id,
        events: h.events,
      })),
    });
  }

  // ─── Timestamp Editor format (structured for ② pipeline step) ───
  if (format === 'timestamp_editor') {
    const storedHands: StoredHand[] = handsList.map((h) => ({
      id: h.id,
      tournamentId: h.tournamentId,
      levelId: h.levelId,
      handNumber: h.handNumber,
      events: h.events as unknown as HandEvent[],
      heroPosition: h.heroPosition,
      heroCards: h.heroCards as string[],
      board: h.board as string[] | null,
      winners: h.winners as string[],
      finalPot: h.finalPot,
      finalPotBB: h.finalPotBB,
      result: h.result,
      playerCount: h.playerCount,
      remainingStack: h.remainingStack,
      totalPlayers: h.totalPlayers,
      remainingPlayers: h.remainingPlayers,
      createdAt: h.createdAt,
    }));

    const session = exportForTimestampEditor(storedHands, videoFile);
    return NextResponse.json(session);
  }

  // ─── Default JSON (full hand records) ───
  return NextResponse.json(handsList);
}
