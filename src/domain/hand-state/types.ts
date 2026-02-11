import type {
  AnyPosition,
  BlindStructure,
  Card,
  HandEvent,
  PlayerSeat,
  Street,
  TableType,
  ActionType,
} from '../poker/types';

// ─── Hand Phase ───

export type HandPhase =
  | 'setup'
  | 'preflop'
  | 'flop_input'
  | 'flop_action'
  | 'turn_input'
  | 'turn_action'
  | 'river_input'
  | 'river_action'
  | 'showdown'
  | 'allin_runout'
  | 'complete';

// ─── Hand State ───

export interface HandState {
  // 진행 상태
  phase: HandPhase;

  // 테이블 정보
  tableType: TableType;
  playerCount: number;
  blinds: BlindStructure;
  players: PlayerSeat[];
  heroPosition: AnyPosition;

  // 카드
  heroCards: [Card, Card] | null;
  board: Card[];

  // 베팅 상태
  currentStreet: Street;
  currentBet: number;
  pot: number;
  playerCommitments: Record<string, number>;
  lastRaiseSize: number;
  lastAggressor: AnyPosition | null;
  streetFirstActor: AnyPosition | null;
  streetActionTaken: boolean;

  // 플레이어 상태
  activePlayers: AnyPosition[];
  foldedPlayers: AnyPosition[];
  allinPlayers: AnyPosition[];
  currentActor: AnyPosition | null;

  // 올인 추적
  facingAllin: boolean;
  allinAggressor: AnyPosition | null;
  allinResponders: AnyPosition[];

  // 쇼다운
  showdownHands: Record<string, [Card, Card] | 'muck'>;
  winners: AnyPosition[];
  winningHandDesc: string | null;

  // 이벤트 기록
  events: HandEvent[];

  // Undo 스택
  history: HandState[];
}

// ─── Hand Actions (State Machine Inputs) ───

export type HandAction =
  | { type: 'SETUP_TABLE'; tableType: TableType; playerCount: number; blinds: BlindStructure; heroPosition: AnyPosition; players: PlayerSeat[]; meta?: { remainingStack?: number; totalPlayers?: number; remainingPlayers?: number } }
  | { type: 'SET_HERO_CARDS'; cards: [Card, Card] }
  | { type: 'PLAYER_ACTION'; player: AnyPosition; action: ActionType; amount?: number }
  | { type: 'DEAL_FLOP'; cards: [Card, Card, Card] }
  | { type: 'DEAL_TURN'; card: Card }
  | { type: 'DEAL_RIVER'; card: Card }
  | { type: 'ALLIN_RUNOUT_BOARD'; board: Card[] }
  | { type: 'SET_SHOWDOWN_HAND'; player: AnyPosition; cards: [Card, Card] | 'muck' }
  | { type: 'ALLIN_RESPONSE'; player: AnyPosition; response: AllinResponseType; amount?: number }
  | { type: 'SHOWDOWN_WIZARD'; aggressor: AnyPosition; caller: AnyPosition; effectiveStack?: number }
  | { type: 'FINALIZE'; winners: AnyPosition[]; isChop: boolean }
  | { type: 'UNDO' };

// ─── All-in Response Types ───

export type AllinResponseType = 'fold' | 'call_cover' | 'short_allin' | 'raise' | 'rejam';

// ─── Initial State Factory ───

export function createInitialHandState(): HandState {
  return {
    phase: 'setup',
    tableType: 9,
    playerCount: 9,
    blinds: { sb: 0, bb: 0, ante: 0, anteMode: 'bb_ante' },
    players: [],
    heroPosition: 'BTN',
    heroCards: null,
    board: [],
    currentStreet: 'preflop',
    currentBet: 0,
    pot: 0,
    playerCommitments: {},
    lastRaiseSize: 0,
    lastAggressor: null,
    streetFirstActor: null,
    streetActionTaken: false,
    activePlayers: [],
    foldedPlayers: [],
    allinPlayers: [],
    currentActor: null,
    facingAllin: false,
    allinAggressor: null,
    allinResponders: [],
    showdownHands: {},
    winners: [],
    winningHandDesc: null,
    events: [],
    history: [],
  };
}
