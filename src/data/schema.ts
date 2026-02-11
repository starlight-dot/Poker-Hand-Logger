import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';

// ─── Tournaments ───

export const tournaments = sqliteTable('tournaments', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  tableType: integer('table_type').notNull(),     // 6 or 9
  isOnline: integer('is_online', { mode: 'boolean' }).default(false),
  createdAt: text('created_at').notNull(),
});

// ─── Levels ───

export const levels = sqliteTable('levels', {
  id: text('id').primaryKey(),
  tournamentId: text('tournament_id')
    .notNull()
    .references(() => tournaments.id, { onDelete: 'cascade' }),
  label: text('label').notNull(),
  sb: integer('sb').notNull(),
  bb: integer('bb').notNull(),
  ante: integer('ante').notNull().default(0),
  anteMode: text('ante_mode').notNull().default('bb_ante'),
  sortOrder: integer('sort_order').notNull(),
  createdAt: text('created_at').notNull(),
});

// ─── Hands ───

export const hands = sqliteTable('hands', {
  id: text('id').primaryKey(),
  tournamentId: text('tournament_id')
    .notNull()
    .references(() => tournaments.id, { onDelete: 'cascade' }),
  levelId: text('level_id')
    .notNull()
    .references(() => levels.id, { onDelete: 'cascade' }),
  handNumber: integer('hand_number').notNull(),

  // 구조화된 이벤트 스트림 (JSON) — Source of Truth
  events: text('events', { mode: 'json' }).notNull(),

  // 조회 편의를 위한 파생 필드
  heroPosition: text('hero_position').notNull(),
  heroCards: text('hero_cards', { mode: 'json' }).notNull(),
  board: text('board', { mode: 'json' }),
  winners: text('winners', { mode: 'json' }).notNull(),
  finalPot: integer('final_pot').notNull(),
  finalPotBB: integer('final_pot_bb').notNull(),
  result: text('result').notNull(),   // 'win' | 'lose' | 'chop' | 'fold'

  // 메타데이터
  playerCount: integer('player_count').notNull(),
  remainingStack: integer('remaining_stack'),
  totalPlayers: integer('total_players'),
  remainingPlayers: integer('remaining_players'),

  createdAt: text('created_at').notNull(),
});

// ─── Type exports for repository layer ───

export type Tournament = typeof tournaments.$inferSelect;
export type NewTournament = typeof tournaments.$inferInsert;

export type Level = typeof levels.$inferSelect;
export type NewLevel = typeof levels.$inferInsert;

export type Hand = typeof hands.$inferSelect;
export type NewHand = typeof hands.$inferInsert;
