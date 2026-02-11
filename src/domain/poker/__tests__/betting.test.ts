import { describe, it, expect } from 'vitest';
import { getValidActions, calculateBet, getMinRaise } from '../betting';
import type { HandState } from '../../hand-state/types';
import { createInitialHandState } from '../../hand-state/types';

function makeState(overrides: Partial<HandState>): HandState {
  return { ...createInitialHandState(), ...overrides };
}

// ─── getValidActions ───

describe('getValidActions', () => {
  it('BB Option: 프리플랍, BB 차례, 레이즈 없음 → fold, check, raise, allin', () => {
    const state = makeState({
      currentStreet: 'preflop',
      currentActor: 'BB',
      currentBet: 200,
      blinds: { sb: 100, bb: 200, ante: 0, anteMode: 'bb_ante' },
      playerCommitments: { SB: 100, BB: 200 },
    });
    expect(getValidActions(state)).toEqual(['fold', 'check', 'raise', 'allin']);
  });

  it('포스트플랍, 베팅 없음 → fold, check, bet, allin', () => {
    const state = makeState({
      currentStreet: 'flop',
      currentActor: 'SB',
      currentBet: 0,
      blinds: { sb: 100, bb: 200, ante: 0, anteMode: 'bb_ante' },
      playerCommitments: { SB: 0, BB: 0 },
    });
    expect(getValidActions(state)).toEqual(['fold', 'check', 'bet', 'allin']);
  });

  it('베팅이 있는 상태 → fold, call, raise, allin', () => {
    const state = makeState({
      currentStreet: 'flop',
      currentActor: 'BB',
      currentBet: 600,
      blinds: { sb: 100, bb: 200, ante: 0, anteMode: 'bb_ante' },
      playerCommitments: { SB: 600, BB: 0 },
    });
    expect(getValidActions(state)).toEqual(['fold', 'call', 'raise', 'allin']);
  });

  it('현재 액터 없으면 빈 배열', () => {
    const state = makeState({ currentActor: null });
    expect(getValidActions(state)).toEqual([]);
  });

  it('프리플랍에서 BB가 레이즈에 직면 → fold, call, raise, allin', () => {
    const state = makeState({
      currentStreet: 'preflop',
      currentActor: 'BB',
      currentBet: 600,
      blinds: { sb: 100, bb: 200, ante: 0, anteMode: 'bb_ante' },
      playerCommitments: { SB: 100, BB: 200, UTG: 600 },
    });
    expect(getValidActions(state)).toEqual(['fold', 'call', 'raise', 'allin']);
  });
});

// ─── calculateBet ───

describe('calculateBet', () => {
  const blinds = { sb: 100, bb: 200, ante: 25, anteMode: 'bb_ante' as const };

  it('FOLD: 추가 칩 없음', () => {
    const state = makeState({ pot: 500, currentBet: 200, playerCommitments: { UTG: 0 }, blinds });
    const result = calculateBet(state, 'UTG', 'fold');
    expect(result.additionalChips).toBe(0);
    expect(result.newPot).toBe(500);
  });

  it('CHECK: 추가 칩 없음', () => {
    const state = makeState({ pot: 500, currentBet: 0, playerCommitments: { SB: 0 }, blinds });
    const result = calculateBet(state, 'SB', 'check');
    expect(result.additionalChips).toBe(0);
    expect(result.newPot).toBe(500);
  });

  it('CALL: currentBet - playerCommitment', () => {
    const state = makeState({ pot: 1000, currentBet: 600, playerCommitments: { BB: 200 }, blinds });
    const result = calculateBet(state, 'BB', 'call');
    expect(result.additionalChips).toBe(400); // 600 - 200
    expect(result.newPot).toBe(1400);
    expect(result.newCommitments['BB']).toBe(600);
  });

  it('CALL: SB가 프리플랍에서 콜 (차액만)', () => {
    const state = makeState({ pot: 325, currentBet: 200, playerCommitments: { SB: 100, BB: 225 }, blinds });
    const result = calculateBet(state, 'SB', 'call');
    expect(result.additionalChips).toBe(100); // 200 - 100
    expect(result.newPot).toBe(425);
  });

  it('BET: 새 베팅', () => {
    const state = makeState({ pot: 500, currentBet: 0, playerCommitments: { SB: 0 }, blinds });
    const result = calculateBet(state, 'SB', 'bet', 400);
    expect(result.additionalChips).toBe(400);
    expect(result.newPot).toBe(900);
    expect(result.newCurrentBet).toBe(400);
    expect(result.newCommitments['SB']).toBe(400);
  });

  it('RAISE: 기존 커밋먼트 고려한 추가 칩', () => {
    const state = makeState({ pot: 1000, currentBet: 600, playerCommitments: { SB: 100, CO: 600 }, blinds });
    const result = calculateBet(state, 'SB', 'raise', 1500);
    expect(result.additionalChips).toBe(1400); // 1500 - 100
    expect(result.newPot).toBe(2400);
    expect(result.newCurrentBet).toBe(1500);
  });

  it('ALLIN (standard): 현재 베팅 이상', () => {
    const state = makeState({
      pot: 1000, currentBet: 600,
      playerCommitments: { UTG: 0 },
      blinds, lastAggressor: null,
    });
    const result = calculateBet(state, 'UTG', 'allin', 8000);
    expect(result.isAllin).toBe(true);
    expect(result.allinSubtype).toBe('rejam');
    expect(result.additionalChips).toBe(8000);
    expect(result.newCurrentBet).toBe(8000);
  });

  it('ALLIN (short_call): 현재 베팅 미만 → 리펀드', () => {
    const state = makeState({
      pot: 5000, currentBet: 3000,
      playerCommitments: { SB: 100 },
      blinds, lastAggressor: 'UTG',
    });
    const result = calculateBet(state, 'SB', 'allin', 1500);
    expect(result.isAllin).toBe(true);
    expect(result.allinSubtype).toBe('short_call');
    expect(result.additionalChips).toBe(1400); // 1500 - 100
    expect(result.refundChips).toBe(1500); // 3000 - 1500
    expect(result.refundTarget).toBe('UTG');
    // newPot = 5000 + 1400 - 1500 = 4900
    expect(result.newPot).toBe(4900);
  });

  it('BET에 amount 없으면 에러', () => {
    const state = makeState({ pot: 0, currentBet: 0, playerCommitments: {}, blinds });
    expect(() => calculateBet(state, 'SB', 'bet')).toThrow();
  });
});

// ─── getMinRaise ───

describe('getMinRaise', () => {
  it('기본: currentBet + bb', () => {
    expect(getMinRaise(200, 0, 200)).toBe(400);
  });

  it('이전 레이즈 크기 있음: currentBet + lastRaiseSize', () => {
    // 200 → 600 (raise size 400) → min re-raise = 600 + 400 = 1000
    expect(getMinRaise(600, 400, 200)).toBe(1000);
  });

  it('3-bet: lastRaiseSize 기준', () => {
    // 200 → 600 (raise 400) → 1600 (raise 1000) → min 4-bet = 1600 + 1000 = 2600
    expect(getMinRaise(1600, 1000, 200)).toBe(2600);
  });
});
