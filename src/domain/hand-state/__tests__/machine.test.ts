import { describe, it, expect } from 'vitest';
import { handReducer } from '../machine';
import { createInitialHandState } from '../types';
import type { HandState } from '../types';
import type { BlindStructure } from '../../poker/types';

const blinds: BlindStructure = { sb: 100, bb: 200, ante: 25, anteMode: 'bb_ante' };

function setupTable(overrides?: { playerCount?: number; tableType?: 9 | 6 }): HandState {
  const playerCount = overrides?.playerCount ?? 6;
  const tableType = overrides?.tableType ?? 9;
  const positions = tableType === 9
    ? { 6: ['SB', 'BB', 'UTG', 'HJ', 'CO', 'BTN'] }[playerCount] ?? []
    : { 6: ['SB', 'BB', 'UTG', 'MP', 'CO', 'BTN'] }[playerCount] ?? [];

  const players = (positions as string[]).map((pos) => ({
    position: pos as any,
    stack: pos === 'BTN' ? 15000 : null,
    isHero: pos === 'BTN',
  }));

  let state = createInitialHandState();
  state = handReducer(state, {
    type: 'SETUP_TABLE',
    tableType,
    playerCount,
    blinds,
    heroPosition: 'BTN',
    players,
  });

  return state;
}

// ─── Basic Setup ───

describe('SETUP_TABLE', () => {
  it('초기 설정 후 상태 확인', () => {
    const state = setupTable();

    expect(state.phase).toBe('preflop');
    expect(state.playerCount).toBe(6);
    expect(state.pot).toBe(325); // 100 + 200 + 25
    expect(state.currentBet).toBe(200);
    expect(state.currentActor).toBe('UTG');
    expect(state.activePlayers).toEqual(['SB', 'BB', 'UTG', 'HJ', 'CO', 'BTN']);
    expect(state.events).toHaveLength(1);
    expect(state.events[0].type).toBe('hand_start');
  });

  it('커밋먼트 확인 (BB Ante)', () => {
    const state = setupTable();
    expect(state.playerCommitments['SB']).toBe(100);
    expect(state.playerCommitments['BB']).toBe(225); // 200 + 25 ante
    expect(state.playerCommitments['UTG']).toBe(0);
  });
});

// ─── Hero Cards ───

describe('SET_HERO_CARDS', () => {
  it('홀카드 설정', () => {
    let state = setupTable();
    state = handReducer(state, { type: 'SET_HERO_CARDS', cards: ['As', 'Kh'] });

    expect(state.heroCards).toEqual(['As', 'Kh']);
    expect(state.events).toHaveLength(2);
    expect(state.events[1].type).toBe('hole_cards');
  });
});

// ─── Full Hand: Fold-out ───

describe('폴드아웃 핸드', () => {
  it('모두 폴드 → BTN 먹을 (Walk와 유사, BB가 아닌 BTN이 히어로)', () => {
    let state = setupTable();
    state = handReducer(state, { type: 'SET_HERO_CARDS', cards: ['As', 'Kh'] });

    // UTG ~ CO 폴드
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'UTG', action: 'fold' });
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'HJ', action: 'fold' });
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'CO', action: 'fold' });

    // BTN 레이즈
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'BTN', action: 'raise', amount: 500 });

    // SB, BB 폴드
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'SB', action: 'fold' });
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'BB', action: 'fold' });

    expect(state.phase).toBe('complete');
    expect(state.currentActor).toBeNull();
  });

  it('먹을 (Walk): 프리플랍에서 전원 폴드 → BB 승리', () => {
    let state = setupTable();
    state = handReducer(state, { type: 'SET_HERO_CARDS', cards: ['7d', '2c'] });

    // UTG ~ BTN 전원 폴드
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'UTG', action: 'fold' });
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'HJ', action: 'fold' });
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'CO', action: 'fold' });
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'BTN', action: 'fold' });
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'SB', action: 'fold' });

    expect(state.phase).toBe('complete');

    // BB가 유일한 서바이버
    const survivors = state.activePlayers.filter((p) => !state.foldedPlayers.includes(p));
    expect(survivors).toEqual(['BB']);
  });
});

// ─── Full Hand: Flop and beyond ───

describe('풀 핸드 (플랍까지)', () => {
  it('프리플랍 → 플랍 전환', () => {
    let state = setupTable();
    state = handReducer(state, { type: 'SET_HERO_CARDS', cards: ['As', 'Kh'] });

    // UTG raises to 500
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'UTG', action: 'raise', amount: 500 });

    // HJ, CO fold
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'HJ', action: 'fold' });
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'CO', action: 'fold' });

    // BTN calls
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'BTN', action: 'call' });

    // SB folds
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'SB', action: 'fold' });

    // BB calls
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'BB', action: 'call' });

    // 프리플랍 종료 → flop_input 대기
    expect(state.phase).toBe('flop_input');
    expect(state.currentActor).toBeNull();

    // 플랍 딜
    state = handReducer(state, { type: 'DEAL_FLOP', cards: ['Jd', 'Ts', '3c'] });

    expect(state.phase).toBe('flop_action');
    expect(state.board).toEqual(['Jd', 'Ts', '3c']);
    expect(state.currentBet).toBe(0);
    expect(state.currentStreet).toBe('flop');
    // 포스트플랍 첫 액터: BB (SB 폴드했으므로)
    expect(state.currentActor).toBe('BB');
  });
});

// ─── Full Hand: Through River ───

describe('풀 핸드 (리버까지 → 쇼다운)', () => {
  it('HU pot through river → showdown', () => {
    let state = setupTable();
    state = handReducer(state, { type: 'SET_HERO_CARDS', cards: ['As', 'Kh'] });

    // Preflop: UTG~SB fold, BB checks (walk이 아닌 HU로 만들기 위해 CO 레이즈)
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'UTG', action: 'fold' });
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'HJ', action: 'fold' });
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'CO', action: 'raise', amount: 500 });
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'BTN', action: 'call' });
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'SB', action: 'fold' });
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'BB', action: 'fold' });

    expect(state.phase).toBe('flop_input');

    // Flop
    state = handReducer(state, { type: 'DEAL_FLOP', cards: ['Jd', 'Ts', '3c'] });
    expect(state.currentActor).toBe('CO');
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'CO', action: 'bet', amount: 400 });
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'BTN', action: 'call' });

    expect(state.phase).toBe('turn_input');

    // Turn
    state = handReducer(state, { type: 'DEAL_TURN', card: '7h' });
    expect(state.currentActor).toBe('CO');
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'CO', action: 'check' });
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'BTN', action: 'check' });

    expect(state.phase).toBe('river_input');

    // River
    state = handReducer(state, { type: 'DEAL_RIVER', card: '2s' });
    expect(state.currentActor).toBe('CO');
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'CO', action: 'check' });
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'BTN', action: 'check' });

    // 쇼다운
    expect(state.phase).toBe('showdown');
    expect(state.showdownHands['BTN']).toEqual(['As', 'Kh']);
  });
});

// ─── BB Option ───

describe('BB Option', () => {
  it('림프팟에서 BB가 체크하면 플랍으로', () => {
    let state = setupTable();
    state = handReducer(state, { type: 'SET_HERO_CARDS', cards: ['As', 'Kh'] });

    // 전원 콜 (림프)
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'UTG', action: 'call' });
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'HJ', action: 'call' });
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'CO', action: 'call' });
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'BTN', action: 'call' });
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'SB', action: 'call' });

    // BB는 체크 가능 (BB Option)
    expect(state.currentActor).toBe('BB');
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'BB', action: 'check' });

    expect(state.phase).toBe('flop_input');
  });

  it('림프팟에서 BB가 레이즈하면 새 라운드', () => {
    let state = setupTable();
    state = handReducer(state, { type: 'SET_HERO_CARDS', cards: ['As', 'Kh'] });

    // 전원 콜
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'UTG', action: 'call' });
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'HJ', action: 'call' });
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'CO', action: 'call' });
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'BTN', action: 'call' });
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'SB', action: 'call' });

    // BB raises
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'BB', action: 'raise', amount: 800 });

    // 아직 프리플랍, 다른 플레이어들이 대응해야 함
    expect(state.phase).toBe('preflop');
    expect(state.currentActor).toBe('UTG');
    expect(state.lastAggressor).toBe('BB');
  });
});

// ─── Undo ───

describe('UNDO', () => {
  it('마지막 액션 취소', () => {
    let state = setupTable();
    state = handReducer(state, { type: 'SET_HERO_CARDS', cards: ['As', 'Kh'] });

    const beforeAction = { ...state };

    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'UTG', action: 'fold' });
    expect(state.foldedPlayers).toContain('UTG');

    // Undo
    state = handReducer(state, { type: 'UNDO' });
    expect(state.foldedPlayers).not.toContain('UTG');
    expect(state.currentActor).toBe('UTG');
  });

  it('히스토리 없으면 에러', () => {
    const state = createInitialHandState();
    expect(() => handReducer(state, { type: 'UNDO' })).toThrow('No history');
  });
});

// ─── All-in Showdown ───

describe('올인 쇼다운', () => {
  it('프리플랍 올인 → 올인 런아웃', () => {
    let state = setupTable();
    state = handReducer(state, { type: 'SET_HERO_CARDS', cards: ['Qh', 'Qs'] });

    // UTG~CO 폴드
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'UTG', action: 'fold' });
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'HJ', action: 'fold' });
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'CO', action: 'fold' });

    // BTN raises
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'BTN', action: 'raise', amount: 600 });

    // SB all-in
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'SB', action: 'allin', amount: 12000 });

    // 현재 BTN과 BB가 facing allin
    expect(state.facingAllin).toBe(true);

    // BB calls (cover)
    state = handReducer(state, {
      type: 'ALLIN_RESPONSE',
      player: 'BB',
      response: 'call_cover',
    });

    // BTN folds
    state = handReducer(state, {
      type: 'ALLIN_RESPONSE',
      player: 'BTN',
      response: 'fold',
    });

    // 모든 대응 완료 → 올인 런아웃
    expect(state.phase).toBe('allin_runout');

    // 보드 5장 입력
    state = handReducer(state, {
      type: 'ALLIN_RUNOUT_BOARD',
      board: ['Kd', '7s', '2c', '9h', '3d'],
    });

    expect(state.phase).toBe('showdown');
    expect(state.board).toEqual(['Kd', '7s', '2c', '9h', '3d']);
  });
});

// ─── Showdown Wizard ───

describe('쇼다운 위저드', () => {
  it('프리플랍 올인 & 쇼다운 위저드', () => {
    let state = setupTable();
    state = handReducer(state, { type: 'SET_HERO_CARDS', cards: ['Ah', 'Kd'] });

    state = handReducer(state, {
      type: 'SHOWDOWN_WIZARD',
      aggressor: 'SB',
      caller: 'BB',
      effectiveStack: 10000,
    });

    expect(state.phase).toBe('allin_runout');
    expect(state.allinPlayers).toContain('SB');
    expect(state.allinPlayers).toContain('BB');
    // 나머지 전원 폴드
    expect(state.foldedPlayers).toContain('UTG');
    expect(state.foldedPlayers).toContain('BTN');
  });
});

// ─── Validation ───

describe('유효성 검증', () => {
  it('잘못된 페이즈에서 액션 시도 → 에러', () => {
    const state = createInitialHandState(); // phase: setup
    expect(() =>
      handReducer(state, { type: 'SET_HERO_CARDS', cards: ['As', 'Kh'] }),
    ).toThrow('Cannot set hero cards');
  });

  it('현재 액터가 아닌 플레이어의 액션 → 에러', () => {
    const state = setupTable();
    // currentActor = UTG
    expect(() =>
      handReducer(state, { type: 'PLAYER_ACTION', player: 'BB', action: 'fold' }),
    ).toThrow('Not BB\'s turn');
  });

  it('중복 카드 → 에러', () => {
    let state = setupTable();
    state = handReducer(state, { type: 'SET_HERO_CARDS', cards: ['As', 'Kh'] });

    // 전원 콜 → 플랍
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'UTG', action: 'call' });
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'HJ', action: 'fold' });
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'CO', action: 'fold' });
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'BTN', action: 'call' });
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'SB', action: 'fold' });
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'BB', action: 'check' });

    expect(state.phase).toBe('flop_input');

    // 히어로 카드와 중복 → 에러
    expect(() =>
      handReducer(state, { type: 'DEAL_FLOP', cards: ['As', 'Jd', '3c'] }),
    ).toThrow('Card already used');
  });
});

// ─── Event Generation ───

describe('이벤트 생성', () => {
  it('완전한 핸드 이벤트 스트림', () => {
    let state = setupTable();
    state = handReducer(state, { type: 'SET_HERO_CARDS', cards: ['As', 'Kh'] });

    // Preflop: UTG fold, HJ fold, CO raise, BTN call, SB fold, BB fold
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'UTG', action: 'fold' });
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'HJ', action: 'fold' });
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'CO', action: 'raise', amount: 1000 });
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'BTN', action: 'call' });
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'SB', action: 'fold' });
    state = handReducer(state, { type: 'PLAYER_ACTION', player: 'BB', action: 'fold' });

    // 이벤트 타입 검증
    const eventTypes = state.events.map((e) => e.type);
    expect(eventTypes).toEqual([
      'hand_start',
      'hole_cards',
      'action', // UTG fold
      'action', // HJ fold
      'action', // CO raise
      'action', // BTN call
      'action', // SB fold
      'action', // BB fold
    ]);

    // CO raise 이벤트 상세 검증
    const coRaise = state.events[4];
    expect(coRaise.type).toBe('action');
    if (coRaise.type === 'action') {
      expect(coRaise.player).toBe('CO');
      expect(coRaise.action).toBe('raise');
      expect(coRaise.amount).toBe(1000); // CO had 0 commitment
      expect(coRaise.street).toBe('preflop');
    }
  });
});
