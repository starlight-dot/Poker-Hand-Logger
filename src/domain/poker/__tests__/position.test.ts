import { describe, it, expect } from 'vitest';
import {
  getPositions,
  getFirstActor,
  getNextActor,
  getSurvivorCount,
  getSurvivors,
  isStreetComplete,
} from '../position';

// ─── getPositions ───

describe('getPositions', () => {
  it('9-max 9명', () => {
    expect(getPositions(9, 9)).toEqual(['SB', 'BB', 'UTG', 'UTG1', 'UTG2', 'LJ', 'HJ', 'CO', 'BTN']);
  });

  it('9-max 6명', () => {
    expect(getPositions(9, 6)).toEqual(['SB', 'BB', 'UTG', 'HJ', 'CO', 'BTN']);
  });

  it('9-max 2명 (헤즈업)', () => {
    expect(getPositions(9, 2)).toEqual(['SB', 'BB']);
  });

  it('6-max 6명 — MP 포지션 사용', () => {
    expect(getPositions(6, 6)).toEqual(['SB', 'BB', 'UTG', 'MP', 'CO', 'BTN']);
  });

  it('6-max 3명', () => {
    expect(getPositions(6, 3)).toEqual(['SB', 'BB', 'BTN']);
  });

  it('잘못된 인원수에 대해 에러 발생', () => {
    expect(() => getPositions(9, 10)).toThrow();
    expect(() => getPositions(9, 1)).toThrow();
  });
});

// ─── getFirstActor ───

describe('getFirstActor', () => {
  describe('프리플랍', () => {
    it('9-max 6명 — UTG가 첫 액터', () => {
      const positions = ['SB', 'BB', 'UTG', 'HJ', 'CO', 'BTN'] as const;
      expect(getFirstActor(positions, [], [], 'preflop', 9)).toBe('UTG');
    });

    it('9-max 9명 — UTG가 첫 액터', () => {
      const positions = ['SB', 'BB', 'UTG', 'UTG1', 'UTG2', 'LJ', 'HJ', 'CO', 'BTN'] as const;
      expect(getFirstActor(positions, [], [], 'preflop', 9)).toBe('UTG');
    });

    it('6-max 6명 — UTG가 첫 액터', () => {
      const positions = ['SB', 'BB', 'UTG', 'MP', 'CO', 'BTN'] as const;
      expect(getFirstActor(positions, [], [], 'preflop', 6)).toBe('UTG');
    });

    it('UTG가 폴드한 경우 — 다음 서바이버', () => {
      const positions = ['SB', 'BB', 'UTG', 'HJ', 'CO', 'BTN'] as const;
      expect(getFirstActor(positions, ['UTG'], [], 'preflop', 9)).toBe('HJ');
    });

    it('헤즈업 — SB가 첫 액터 (프리플랍에서 SB가 먼저)', () => {
      const positions = ['SB', 'BB'] as const;
      // 프리플랍: BB 다음부터 탐색 → SB(순환)
      // 마스터: SB BB → BB 다음 = UTG... 없으므로 순환하면 SB
      expect(getFirstActor(positions, [], [], 'preflop', 9)).toBe('SB');
    });

    it('올인 플레이어 건너뜀', () => {
      const positions = ['SB', 'BB', 'UTG', 'HJ', 'CO', 'BTN'] as const;
      expect(getFirstActor(positions, [], ['UTG'], 'preflop', 9)).toBe('HJ');
    });
  });

  describe('포스트플랍', () => {
    it('9-max — SB가 첫 액터', () => {
      const positions = ['SB', 'BB', 'UTG', 'HJ', 'CO', 'BTN'] as const;
      expect(getFirstActor(positions, [], [], 'flop', 9)).toBe('SB');
    });

    it('SB가 폴드한 경우 — BB가 첫 액터', () => {
      const positions = ['SB', 'BB', 'UTG', 'HJ', 'CO', 'BTN'] as const;
      expect(getFirstActor(positions, ['SB'], [], 'flop', 9)).toBe('BB');
    });

    it('SB, BB 둘 다 폴드 — UTG가 첫 액터', () => {
      const positions = ['SB', 'BB', 'UTG', 'HJ', 'CO', 'BTN'] as const;
      expect(getFirstActor(positions, ['SB', 'BB'], [], 'flop', 9)).toBe('UTG');
    });

    it('CO, BTN만 남은 경우 — CO가 첫 액터', () => {
      const positions = ['SB', 'BB', 'UTG', 'HJ', 'CO', 'BTN'] as const;
      expect(getFirstActor(positions, ['SB', 'BB', 'UTG', 'HJ'], [], 'flop', 9)).toBe('CO');
    });

    it('서바이버 0명 — null 반환', () => {
      const positions = ['SB', 'BB'] as const;
      expect(getFirstActor(positions, ['SB', 'BB'], [], 'flop', 9)).toBeNull();
    });
  });
});

// ─── getNextActor ───

describe('getNextActor', () => {
  it('UTG 다음은 HJ (9-max 6명)', () => {
    const positions = ['SB', 'BB', 'UTG', 'HJ', 'CO', 'BTN'] as const;
    expect(getNextActor(positions, 'UTG', [], 9)).toBe('HJ');
  });

  it('BTN 다음은 SB (순환)', () => {
    const positions = ['SB', 'BB', 'UTG', 'HJ', 'CO', 'BTN'] as const;
    expect(getNextActor(positions, 'BTN', [], 9)).toBe('SB');
  });

  it('폴드한 플레이어 건너뜀', () => {
    const positions = ['SB', 'BB', 'UTG', 'HJ', 'CO', 'BTN'] as const;
    expect(getNextActor(positions, 'UTG', ['HJ'], 9)).toBe('CO');
  });

  it('다수 폴드 건너뜀', () => {
    const positions = ['SB', 'BB', 'UTG', 'HJ', 'CO', 'BTN'] as const;
    expect(getNextActor(positions, 'UTG', ['HJ', 'CO', 'BTN'], 9)).toBe('SB');
  });

  it('후보 없으면 null', () => {
    const positions = ['SB', 'BB'] as const;
    expect(getNextActor(positions, 'SB', ['BB'], 9)).toBeNull();
  });

  it('6-max MP 다음은 CO', () => {
    const positions = ['SB', 'BB', 'UTG', 'MP', 'CO', 'BTN'] as const;
    expect(getNextActor(positions, 'MP', [], 6)).toBe('CO');
  });
});

// ─── getSurvivorCount / getSurvivors ───

describe('getSurvivorCount', () => {
  it('폴드 없으면 전원 서바이버', () => {
    expect(getSurvivorCount(['SB', 'BB', 'UTG'], [])).toBe(3);
  });

  it('1명 폴드', () => {
    expect(getSurvivorCount(['SB', 'BB', 'UTG'], ['UTG'])).toBe(2);
  });
});

describe('getSurvivors', () => {
  it('폴드 플레이어 제외', () => {
    expect(getSurvivors(['SB', 'BB', 'UTG', 'CO'], ['UTG'])).toEqual(['SB', 'BB', 'CO']);
  });
});

// ─── isStreetComplete ───

describe('isStreetComplete', () => {
  const base6Players = ['SB', 'BB', 'UTG', 'HJ', 'CO', 'BTN'] as const;

  describe('프리플랍', () => {
    it('Bet/Raise 직후에는 종료되지 않음', () => {
      expect(isStreetComplete({
        street: 'preflop',
        currentActor: 'UTG',
        activePositions: base6Players,
        foldedPlayers: [],
        allinPlayers: [],
        lastAggressor: 'UTG',
        streetFirstActor: 'UTG',
        actionJustTaken: 'raise',
        tableType: 9,
      })).toBe(false);
    });

    it('레이즈 팟: 액션이 어그레서에게 돌아오면 종료', () => {
      // UTG raises, HJ calls, CO calls, BTN folds, SB folds, BB calls
      // 다음 액터 = UTG = lastAggressor → 종료
      expect(isStreetComplete({
        street: 'preflop',
        currentActor: 'BB',
        activePositions: base6Players,
        foldedPlayers: ['BTN', 'SB'],
        allinPlayers: [],
        lastAggressor: 'UTG',
        streetFirstActor: 'UTG',
        actionJustTaken: 'other',
        tableType: 9,
      })).toBe(true);
    });

    it('림프팟: BB가 행동하면 종료', () => {
      // UTG calls, HJ folds, CO calls, BTN calls, SB calls, BB checks
      expect(isStreetComplete({
        street: 'preflop',
        currentActor: 'BB',
        activePositions: base6Players,
        foldedPlayers: ['HJ'],
        allinPlayers: [],
        lastAggressor: null,
        streetFirstActor: 'UTG',
        actionJustTaken: 'other',
        tableType: 9,
      })).toBe(true);
    });

    it('림프팟: BB 전에는 종료되지 않음', () => {
      expect(isStreetComplete({
        street: 'preflop',
        currentActor: 'SB',
        activePositions: base6Players,
        foldedPlayers: ['HJ'],
        allinPlayers: [],
        lastAggressor: null,
        streetFirstActor: 'UTG',
        actionJustTaken: 'other',
        tableType: 9,
      })).toBe(false);
    });
  });

  describe('포스트플랍', () => {
    it('베팅 있었음: 어그레서에게 돌아오면 종료', () => {
      // SB checks, BB bets, SB calls → 다음 = BB = lastAggressor
      expect(isStreetComplete({
        street: 'flop',
        currentActor: 'SB',
        activePositions: ['SB', 'BB'],
        foldedPlayers: [],
        allinPlayers: [],
        lastAggressor: 'BB',
        streetFirstActor: 'SB',
        actionJustTaken: 'other',
        tableType: 9,
      })).toBe(true);
    });

    it('체크어라운드: firstActor에게 돌아오면 종료', () => {
      // SB checks, BB checks → 다음 = SB = streetFirstActor
      expect(isStreetComplete({
        street: 'flop',
        currentActor: 'BB',
        activePositions: ['SB', 'BB'],
        foldedPlayers: [],
        allinPlayers: [],
        lastAggressor: null,
        streetFirstActor: 'SB',
        actionJustTaken: 'other',
        tableType: 9,
      })).toBe(true);
    });

    it('3명 체크어라운드: 마지막 체크 후 종료', () => {
      // CO checks, BTN checks → CO, BTN만 남음, firstActor=CO
      // 다음 액터 = CO = streetFirstActor → 종료
      expect(isStreetComplete({
        street: 'flop',
        currentActor: 'BTN',
        activePositions: ['SB', 'BB', 'CO', 'BTN'],
        foldedPlayers: ['SB', 'BB'],
        allinPlayers: [],
        lastAggressor: null,
        streetFirstActor: 'CO',
        actionJustTaken: 'other',
        tableType: 9,
      })).toBe(true);
    });
  });

  describe('폴드아웃', () => {
    it('서바이버 1명이면 즉시 종료', () => {
      expect(isStreetComplete({
        street: 'preflop',
        currentActor: 'UTG',
        activePositions: base6Players,
        foldedPlayers: ['SB', 'BB', 'HJ', 'CO', 'BTN'],
        allinPlayers: [],
        lastAggressor: null,
        streetFirstActor: 'UTG',
        actionJustTaken: 'other',
        tableType: 9,
      })).toBe(true);
    });
  });
});
