import { eq, desc } from 'drizzle-orm';
import { v4 as uuid } from 'uuid';
import { db } from '../db';
import { tournaments, type Tournament, type NewTournament } from '../schema';

export const tournamentRepo = {
  findAll(): Tournament[] {
    return db.select().from(tournaments).orderBy(desc(tournaments.createdAt)).all();
  },

  findById(id: string): Tournament | undefined {
    return db.select().from(tournaments).where(eq(tournaments.id, id)).get();
  },

  create(data: Omit<NewTournament, 'id' | 'createdAt'>): Tournament {
    const row: NewTournament = {
      id: uuid(),
      ...data,
      createdAt: new Date().toISOString(),
    };
    db.insert(tournaments).values(row).run();
    return row as Tournament;
  },

  update(id: string, data: Partial<Pick<NewTournament, 'name' | 'tableType' | 'isOnline'>>): Tournament | undefined {
    db.update(tournaments).set(data).where(eq(tournaments.id, id)).run();
    return db.select().from(tournaments).where(eq(tournaments.id, id)).get();
  },

  delete(id: string): boolean {
    const result = db.delete(tournaments).where(eq(tournaments.id, id)).run();
    return result.changes > 0;
  },
};
