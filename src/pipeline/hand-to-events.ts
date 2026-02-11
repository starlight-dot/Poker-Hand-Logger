/**
 * DB 핸드 레코드 → 클린 이벤트 스트림 변환
 * pipeline/ 레이어: domain/ 타입만 import 가능
 */

import type {
  HandEvent,
  ActionEvent,
  HandStartEvent,
  HoleCardsEvent,
  StreetEvent,
  PotAwardedEvent,
  Card,
  AnyPosition,
  Street,
} from '@/domain/poker/types';

// ─── DB에서 가져온 핸드 구조 (data/ 타입 직접 import 안 함) ───

export interface StoredHand {
  id: string;
  tournamentId: string;
  levelId: string;
  handNumber: number;
  events: HandEvent[];
  heroPosition: string;
  heroCards: string[];
  board: string[] | null;
  winners: string[];
  finalPot: number;
  finalPotBB: number;
  result: string;
  playerCount: number;
  remainingStack?: number | null;
  totalPlayers?: number | null;
  remainingPlayers?: number | null;
  createdAt: string;
}

// ─── 이벤트 스트림 추출 ───

/** DB 핸드에서 이벤트 스트림만 추출 */
export function extractEvents(hand: StoredHand): HandEvent[] {
  return hand.events;
}

/** 여러 핸드에서 이벤트 스트림 배열 추출 */
export function extractAllEvents(hands: StoredHand[]): { handId: string; events: HandEvent[] }[] {
  return hands.map((h) => ({
    handId: h.id,
    events: extractEvents(h),
  }));
}

// ─── 이벤트에서 핸드 요약 재구성 ───

export interface HandSummaryFromEvents {
  handNumber: number;
  heroPosition: AnyPosition;
  heroCards: [Card, Card] | null;
  board: Card[];
  winners: AnyPosition[];
  finalPot: number;
  finalPotBB: number;
  playerCount: number;
  streets: Street[];
  actionCount: number;
  isAllinShowdown: boolean;
}

/** 이벤트 스트림만으로 핸드 요약 재구성 (events가 source of truth) */
export function rebuildSummaryFromEvents(events: HandEvent[]): HandSummaryFromEvents {
  let handNumber = 0;
  let heroPosition: AnyPosition = 'BTN';
  let heroCards: [Card, Card] | null = null;
  const board: Card[] = [];
  let winners: AnyPosition[] = [];
  let finalPot = 0;
  let finalPotBB = 0;
  let playerCount = 0;
  const streets = new Set<Street>();
  let actionCount = 0;
  let isAllinShowdown = false;

  for (const event of events) {
    switch (event.type) {
      case 'hand_start': {
        const e = event as HandStartEvent;
        handNumber = e.handNumber;
        heroPosition = e.heroPosition;
        playerCount = e.playerCount;
        break;
      }
      case 'hole_cards': {
        const e = event as HoleCardsEvent;
        heroCards = e.cards;
        break;
      }
      case 'street': {
        const e = event as StreetEvent;
        streets.add(e.street);
        board.push(...e.cards);
        break;
      }
      case 'action': {
        const e = event as ActionEvent;
        streets.add(e.street);
        actionCount++;
        finalPot = e.potAfter;
        finalPotBB = e.potAfterBB;
        if (e.isAllin) isAllinShowdown = true;
        break;
      }
      case 'pot_awarded': {
        const e = event as PotAwardedEvent;
        winners = e.winners;
        finalPot = e.amount;
        finalPotBB = e.amountBB;
        break;
      }
    }
  }

  return {
    handNumber,
    heroPosition,
    heroCards,
    board,
    winners,
    finalPot,
    finalPotBB,
    playerCount,
    streets: Array.from(streets),
    actionCount,
    isAllinShowdown,
  };
}

// ─── 이벤트 필터링 유틸 ───

/** 특정 스트릿의 액션 이벤트만 추출 */
export function getStreetActions(events: HandEvent[], street: Street): ActionEvent[] {
  return events.filter(
    (e): e is ActionEvent => e.type === 'action' && e.street === street,
  );
}

/** 특정 플레이어의 액션만 추출 */
export function getPlayerActions(events: HandEvent[], player: AnyPosition): ActionEvent[] {
  return events.filter(
    (e): e is ActionEvent => e.type === 'action' && e.player === player,
  );
}

/** VPIP 이벤트 여부 (프리플랍에서 자발적 팟 참여) */
export function isVPIP(events: HandEvent[], player: AnyPosition): boolean {
  const preflopActions = getStreetActions(events, 'preflop')
    .filter((e) => e.player === player);

  return preflopActions.some(
    (e) => e.action === 'call' || e.action === 'raise' || e.action === 'bet' || e.action === 'allin',
  );
}

/** PFR 여부 (프리플랍 레이즈) */
export function isPFR(events: HandEvent[], player: AnyPosition): boolean {
  const preflopActions = getStreetActions(events, 'preflop')
    .filter((e) => e.player === player);

  return preflopActions.some(
    (e) => e.action === 'raise' || e.action === 'allin',
  );
}
