import { describe, it, expect } from 'vitest';
import {
  calculateInitialPot,
  calculateInitialCommitments,
  calculateSidePots,
} from '../pot';

// ─── calculateInitialPot ───

describe('calculateInitialPot', () => {
  it('BB Ante (오프라인): SB + BB + ante', () => {
    expect(calculateInitialPot({ sb: 100, bb: 200, ante: 25, anteMode: 'bb_ante' }, 6)).toBe(325);
  });

  it('BB Ante, ante 없음', () => {
    expect(calculateInitialPot({ sb: 50, bb: 100, ante: 0, anteMode: 'bb_ante' }, 9)).toBe(150);
  });

  it('Per-Person Ante (온라인): SB + BB + ante × playerCount', () => {
    expect(calculateInitialPot({ sb: 100, bb: 200, ante: 25, anteMode: 'per_person' }, 6)).toBe(450);
    // 100 + 200 + 25*6 = 450
  });

  it('Per-Person Ante, 9명', () => {
    expect(calculateInitialPot({ sb: 100, bb: 200, ante: 25, anteMode: 'per_person' }, 9)).toBe(525);
    // 100 + 200 + 25*9 = 525
  });
});

// ─── calculateInitialCommitments ───

describe('calculateInitialCommitments', () => {
  it('BB Ante: SB=sb, BB=bb+ante, 나머지=0', () => {
    const result = calculateInitialCommitments(
      { sb: 100, bb: 200, ante: 25, anteMode: 'bb_ante' },
      ['SB', 'BB', 'UTG', 'CO', 'BTN'],
    );
    expect(result).toEqual({
      SB: 100,
      BB: 225, // 200 + 25
      UTG: 0,
      CO: 0,
      BTN: 0,
    });
  });

  it('Per-Person: SB=sb, BB=bb만 (앤티는 커밋먼트에 미포함)', () => {
    const result = calculateInitialCommitments(
      { sb: 100, bb: 200, ante: 25, anteMode: 'per_person' },
      ['SB', 'BB', 'UTG', 'CO', 'BTN'],
    );
    expect(result).toEqual({
      SB: 100,
      BB: 200,
      UTG: 0,
      CO: 0,
      BTN: 0,
    });
  });

  it('ante 없는 경우', () => {
    const result = calculateInitialCommitments(
      { sb: 50, bb: 100, ante: 0, anteMode: 'bb_ante' },
      ['SB', 'BB', 'UTG'],
    );
    expect(result).toEqual({
      SB: 50,
      BB: 100,
      UTG: 0,
    });
  });
});

// ─── calculateSidePots ───

describe('calculateSidePots', () => {
  it('올인 없는 단일 팟', () => {
    const pots = calculateSidePots([
      { position: 'SB', committed: 200, isFolded: false },
      { position: 'BB', committed: 200, isFolded: false },
    ]);
    expect(pots).toEqual([
      { amount: 400, eligiblePlayers: ['SB', 'BB'] },
    ]);
  });

  it('숏스택 올인 → 메인팟 + 사이드팟', () => {
    // SB(숏스택): 100 올인, BB: 200, UTG: 200
    const pots = calculateSidePots([
      { position: 'SB', committed: 100, isFolded: false },
      { position: 'BB', committed: 200, isFolded: false },
      { position: 'UTG', committed: 200, isFolded: false },
    ]);
    // 메인팟: 100 × 3 = 300 (SB, BB, UTG 참여)
    // 사이드팟: 100 × 2 = 200 (BB, UTG만 참여)
    expect(pots).toEqual([
      { amount: 300, eligiblePlayers: ['SB', 'BB', 'UTG'] },
      { amount: 200, eligiblePlayers: ['BB', 'UTG'] },
    ]);
  });

  it('3단계 사이드팟', () => {
    // A: 50, B: 150, C: 300, D: 300
    const pots = calculateSidePots([
      { position: 'SB', committed: 50, isFolded: false },
      { position: 'BB', committed: 150, isFolded: false },
      { position: 'UTG', committed: 300, isFolded: false },
      { position: 'CO', committed: 300, isFolded: false },
    ]);
    // 레벨 50: 50 × 4 = 200 (전원)
    // 레벨 150: 100 × 3 = 300 (BB, UTG, CO)
    // 레벨 300: 150 × 2 = 300 (UTG, CO)
    expect(pots).toEqual([
      { amount: 200, eligiblePlayers: ['SB', 'BB', 'UTG', 'CO'] },
      { amount: 300, eligiblePlayers: ['BB', 'UTG', 'CO'] },
      { amount: 300, eligiblePlayers: ['UTG', 'CO'] },
    ]);
  });

  it('폴드한 플레이어는 eligiblePlayers에서 제외되지만 금액에는 기여', () => {
    // SB: 200 (폴드), BB: 200, UTG: 200
    const pots = calculateSidePots([
      { position: 'SB', committed: 200, isFolded: true },
      { position: 'BB', committed: 200, isFolded: false },
      { position: 'UTG', committed: 200, isFolded: false },
    ]);
    // 200 × 3 = 600, but SB is folded → eligible: BB, UTG
    expect(pots).toEqual([
      { amount: 600, eligiblePlayers: ['BB', 'UTG'] },
    ]);
  });

  it('커밋 0인 플레이어 무시', () => {
    const pots = calculateSidePots([
      { position: 'SB', committed: 0, isFolded: true },
      { position: 'BB', committed: 200, isFolded: false },
      { position: 'UTG', committed: 200, isFolded: false },
    ]);
    expect(pots).toEqual([
      { amount: 400, eligiblePlayers: ['BB', 'UTG'] },
    ]);
  });

  it('빈 배열', () => {
    expect(calculateSidePots([])).toEqual([]);
  });
});
