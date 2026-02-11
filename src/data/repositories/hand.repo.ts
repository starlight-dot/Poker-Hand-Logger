import { eq, and, desc } from 'drizzle-orm';
import { v4 as uuid } from 'uuid';
import { db } from '../db';
import { hands, type Hand, type NewHand } from '../schema';
import type { CompletedHand } from '@/domain/poker/types';

export const handRepo = {
  findByLevel(levelId: string): Hand[] {
    return db
      .select()
      .from(hands)
      .where(eq(hands.levelId, levelId))
      .orderBy(desc(hands.handNumber))
      .all();
  },

  findByTournament(tournamentId: string): Hand[] {
    return db
      .select()
      .from(hands)
      .where(eq(hands.tournamentId, tournamentId))
      .orderBy(desc(hands.createdAt))
      .all();
  },

  findById(id: string): Hand | undefined {
    return db.select().from(hands).where(eq(hands.id, id)).get();
  },

  /** CompletedHand 도메인 객체로부터 DB에 저장 */
  createFromCompleted(hand: CompletedHand): Hand {
    const row: NewHand = {
      id: hand.id,
      tournamentId: hand.tournamentId,
      levelId: hand.levelId,
      handNumber: hand.handNumber,
      events: hand.events as unknown as string,
      heroPosition: hand.heroPosition,
      heroCards: hand.heroCards as unknown as string,
      board: hand.board.length > 0 ? (hand.board as unknown as string) : null,
      winners: hand.winners as unknown as string,
      finalPot: hand.finalPot,
      finalPotBB: Math.round(hand.finalPotBB),
      result: hand.result,
      playerCount: hand.events.find((e) => e.type === 'hand_start')
        ? (hand.events.find((e) => e.type === 'hand_start') as { playerCount: number }).playerCount
        : 0,
      createdAt: hand.createdAt,
    };

    // 메타데이터 추출
    const startEvent = hand.events.find((e) => e.type === 'hand_start');
    if (startEvent && startEvent.type === 'hand_start' && startEvent.meta) {
      row.remainingStack = startEvent.meta.remainingStack ?? null;
      row.totalPlayers = startEvent.meta.totalPlayers ?? null;
      row.remainingPlayers = startEvent.meta.remainingPlayers ?? null;
    }

    db.insert(hands).values(row).run();
    return row as Hand;
  },

  create(data: Omit<NewHand, 'id' | 'createdAt'>): Hand {
    const row: NewHand = {
      id: uuid(),
      ...data,
      createdAt: new Date().toISOString(),
    };
    db.insert(hands).values(row).run();
    return row as Hand;
  },

  delete(id: string): boolean {
    const result = db.delete(hands).where(eq(hands.id, id)).run();
    return result.changes > 0;
  },

  /** 특정 레벨의 다음 핸드 번호 */
  getNextHandNumber(levelId: string): number {
    const existing = db
      .select()
      .from(hands)
      .where(eq(hands.levelId, levelId))
      .orderBy(desc(hands.handNumber))
      .limit(1)
      .all();
    return existing.length > 0 ? existing[0].handNumber + 1 : 1;
  },

  /** 특정 레벨의 핸드 수 */
  countByLevel(levelId: string): number {
    return db
      .select()
      .from(hands)
      .where(eq(hands.levelId, levelId))
      .all()
      .length;
  },
};
