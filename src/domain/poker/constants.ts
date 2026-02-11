import type { AnyPosition, Rank, Suit, TableType } from './types';

// ─── Master Position Order ───
// 모든 "다음 액터" 결정에 이 순서가 사용됨

export const MASTER_POSITIONS_9: readonly AnyPosition[] = [
  'SB', 'BB', 'UTG', 'UTG1', 'UTG2', 'LJ', 'HJ', 'CO', 'BTN',
] as const;

export const MASTER_POSITIONS_6: readonly AnyPosition[] = [
  'SB', 'BB', 'UTG', 'MP', 'CO', 'BTN',
] as const;

// ─── Position Maps by Player Count ───

/** 9-Max 테이블: 인원별 활성 포지션 */
export const POSITION_MAP_9: Record<number, readonly AnyPosition[]> = {
  9: ['SB', 'BB', 'UTG', 'UTG1', 'UTG2', 'LJ', 'HJ', 'CO', 'BTN'],
  8: ['SB', 'BB', 'UTG', 'UTG1', 'LJ', 'HJ', 'CO', 'BTN'],
  7: ['SB', 'BB', 'UTG', 'LJ', 'HJ', 'CO', 'BTN'],
  6: ['SB', 'BB', 'UTG', 'HJ', 'CO', 'BTN'],
  5: ['SB', 'BB', 'UTG', 'CO', 'BTN'],
  4: ['SB', 'BB', 'CO', 'BTN'],
  3: ['SB', 'BB', 'BTN'],
  2: ['SB', 'BB'],
} as const;

/** 6-Max 테이블: 인원별 활성 포지션 */
export const POSITION_MAP_6: Record<number, readonly AnyPosition[]> = {
  6: ['SB', 'BB', 'UTG', 'MP', 'CO', 'BTN'],
  5: ['SB', 'BB', 'UTG', 'CO', 'BTN'],
  4: ['SB', 'BB', 'CO', 'BTN'],
  3: ['SB', 'BB', 'BTN'],
  2: ['SB', 'BB'],
} as const;

// ─── Helper to get position map ───

export function getPositionMap(tableType: TableType): Record<number, readonly AnyPosition[]> {
  return tableType === 9 ? POSITION_MAP_9 : POSITION_MAP_6;
}

export function getMasterPositions(tableType: TableType): readonly AnyPosition[] {
  return tableType === 9 ? MASTER_POSITIONS_9 : MASTER_POSITIONS_6;
}

// ─── Cards ───

export const RANKS: readonly Rank[] = [
  'A', 'K', 'Q', 'J', 'T', '9', '8', '7', '6', '5', '4', '3', '2',
] as const;

export const SUITS: readonly Suit[] = ['s', 'c', 'h', 'd'] as const;

export const SUIT_SYMBOLS: Record<Suit, string> = {
  s: '\u2660', // ♠
  h: '\u2665', // ♥
  c: '\u2663', // ♣
  d: '\u2666', // ♦
};

export const SUIT_COLORS: Record<Suit, string> = {
  s: 'var(--color-suit-spade)',
  h: 'var(--color-suit-heart)',
  c: 'var(--color-suit-club)',
  d: 'var(--color-suit-diamond)',
};

// ─── Street Labels ───

export const STREET_LABELS: Record<string, string> = {
  preflop: '프리플랍',
  flop: '플랍',
  turn: '턴',
  river: '리버',
};

// ─── Action Labels ───

export const ACTION_LABELS: Record<string, string> = {
  fold: '폴드',
  check: '체크',
  call: '콜',
  bet: '벳',
  raise: '레이즈',
  allin: '올인',
};
