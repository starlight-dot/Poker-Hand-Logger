import { eq, and, desc } from 'drizzle-orm';
import { v4 as uuid } from 'uuid';
import { db } from '../db';
import { levels, type Level, type NewLevel } from '../schema';

export const levelRepo = {
  findByTournament(tournamentId: string): Level[] {
    return db
      .select()
      .from(levels)
      .where(eq(levels.tournamentId, tournamentId))
      .orderBy(levels.sortOrder)
      .all();
  },

  findById(id: string): Level | undefined {
    return db.select().from(levels).where(eq(levels.id, id)).get();
  },

  create(data: Omit<NewLevel, 'id' | 'createdAt'>): Level {
    const row: NewLevel = {
      id: uuid(),
      ...data,
      createdAt: new Date().toISOString(),
    };
    db.insert(levels).values(row).run();
    return row as Level;
  },

  update(
    id: string,
    data: Partial<Pick<NewLevel, 'label' | 'sb' | 'bb' | 'ante' | 'anteMode' | 'sortOrder'>>,
  ): Level | undefined {
    db.update(levels).set(data).where(eq(levels.id, id)).run();
    return db.select().from(levels).where(eq(levels.id, id)).get();
  },

  delete(id: string): boolean {
    const result = db.delete(levels).where(eq(levels.id, id)).run();
    return result.changes > 0;
  },

  /** 특정 토너먼트의 다음 sortOrder 값 반환 */
  getNextSortOrder(tournamentId: string): number {
    const existing = db
      .select()
      .from(levels)
      .where(eq(levels.tournamentId, tournamentId))
      .orderBy(desc(levels.sortOrder))
      .limit(1)
      .all();
    return existing.length > 0 ? existing[0].sortOrder + 1 : 0;
  },
};
