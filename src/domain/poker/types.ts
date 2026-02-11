// ─── Card Types ───

export type Rank = 'A' | 'K' | 'Q' | 'J' | 'T' | '9' | '8' | '7' | '6' | '5' | '4' | '3' | '2';
export type Suit = 's' | 'h' | 'c' | 'd';
export type Card = `${Rank}${Suit}`;

// ─── Position Types ───

export type Position = 'SB' | 'BB' | 'UTG' | 'UTG1' | 'UTG2' | 'LJ' | 'HJ' | 'CO' | 'BTN';
/** 6-Max 전용 MP 포지션 (9-Max의 HJ에 해당하지 않음) */
export type Position6Max = 'SB' | 'BB' | 'UTG' | 'MP' | 'CO' | 'BTN';
export type AnyPosition = Position | 'MP';
export type TableType = 6 | 9;

// ─── Street Types ───

export type Street = 'preflop' | 'flop' | 'turn' | 'river';

// ─── Action Types ───

export type ActionType = 'fold' | 'check' | 'call' | 'bet' | 'raise' | 'allin';
export type AllinSubtype = 'standard' | 'short_call' | 'rejam';

// ─── Blind Structure ───

export interface BlindStructure {
  sb: number;
  bb: number;
  ante: number;
  anteMode: 'bb_ante' | 'per_person';
}

// ─── Player ───

export interface PlayerSeat {
  position: AnyPosition;
  stack: number | null;
  isHero: boolean;
}

// ─── Hand Events ───

export interface HandStartEvent {
  type: 'hand_start';
  handNumber: number;
  tableType: TableType;
  playerCount: number;
  blinds: BlindStructure;
  players: PlayerSeat[];
  heroPosition: AnyPosition;
  meta?: {
    remainingStack?: number;
    totalPlayers?: number;
    remainingPlayers?: number;
  };
}

export interface HoleCardsEvent {
  type: 'hole_cards';
  cards: [Card, Card];
}

export interface StreetEvent {
  type: 'street';
  street: 'flop' | 'turn' | 'river';
  cards: Card[];
}

export interface ActionEvent {
  type: 'action';
  street: Street;
  player: AnyPosition;
  action: ActionType;
  amount?: number;
  amountBB?: number;
  isAllin?: boolean;
  allinSubtype?: AllinSubtype;
  potAfter: number;
  potAfterBB: number;
}

export interface ShowdownEvent {
  type: 'showdown';
  hands: Record<string, {
    cards: [Card, Card] | null;
    handRank?: string;
  }>;
}

export interface PotAwardedEvent {
  type: 'pot_awarded';
  winners: AnyPosition[];
  amount: number;
  amountBB: number;
  isChop: boolean;
  potType?: 'main' | 'side';
  potIndex?: number;
}

// ─── Hand Event Union ───

export type HandEvent =
  | HandStartEvent
  | HoleCardsEvent
  | StreetEvent
  | ActionEvent
  | ShowdownEvent
  | PotAwardedEvent;

// ─── Completed Hand ───

export interface CompletedHand {
  id: string;
  tournamentId: string;
  levelId: string;
  handNumber: number;
  events: HandEvent[];
  board: Card[];
  heroCards: [Card, Card];
  heroPosition: AnyPosition;
  winners: AnyPosition[];
  finalPot: number;
  finalPotBB: number;
  result: 'win' | 'lose' | 'chop' | 'fold';
  createdAt: string;
}

// ─── Betting Calculation Result ───

export interface BetResult {
  additionalChips: number;
  additionalBB: number;
  newPot: number;
  newPotBB: number;
  newCurrentBet: number;
  newCommitments: Record<string, number>;
  isAllin: boolean;
  allinSubtype?: AllinSubtype;
  refundChips?: number;
  refundTarget?: AnyPosition;
}

// ─── Side Pot ───

export interface SidePot {
  amount: number;
  eligiblePlayers: AnyPosition[];
}
