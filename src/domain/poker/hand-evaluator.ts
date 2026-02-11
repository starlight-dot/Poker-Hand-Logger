import type { AnyPosition, Card } from './types';

// pokersolver의 타입 정의 (DefinitelyTyped에 없으므로 인라인)
interface PokerSolverHand {
  name: string;
  descr: string;
  rank: number;
  cards: unknown[];
}

interface PokerSolverStatic {
  solve(cards: string[]): PokerSolverHand;
  winners(hands: PokerSolverHand[]): PokerSolverHand[];
}

const pokersolver = require('pokersolver'); // eslint-disable-line
const PokerHand = pokersolver.Hand as PokerSolverStatic;

/**
 * 카드 포맷 변환: 내부 형식 → pokersolver 형식
 * 내부: "As", "Kh", "Td" → pokersolver: "As", "Kh", "Td" (동일)
 * pokersolver는 대문자 T를 인식함
 */
function toSolverCard(card: Card): string {
  return card;
}

/**
 * 핸드 평가 결과
 */
export interface EvaluationResult {
  rank: number;
  name: string;
  description: string;
}

/**
 * 단일 핸드 평가 (홀카드 + 보드 = 5~7장)
 */
export function evaluateHand(holeCards: [Card, Card], board: Card[]): EvaluationResult {
  const allCards = [...holeCards, ...board].map(toSolverCard);
  const solved = PokerHand.solve(allCards);

  return {
    rank: solved.rank,
    name: solved.name,
    description: solved.descr,
  };
}

/**
 * 승자 판정
 *
 * 1. Muck 제외하고 카드 보유 플레이어만 평가
 * 2. 카드 보유 1명 → 자동 승자 (나머지 전원 Muck)
 * 3. 2명 이상 → pokersolver로 평가 후 winners 결정
 * 4. 쵸핑(동점) 가능
 */
export function determineWinner(
  showdownHands: Record<string, [Card, Card] | 'muck'>,
  board: Card[],
): {
  winners: AnyPosition[];
  winningHandDesc: string;
  isChop: boolean;
} {
  // 실제 카드가 있는 플레이어만 필터
  const playersWithCards = Object.entries(showdownHands)
    .filter((entry): entry is [string, [Card, Card]] => entry[1] !== 'muck')
    .map(([position, cards]) => ({ position: position as AnyPosition, cards }));

  if (playersWithCards.length === 0) {
    return { winners: [], winningHandDesc: '', isChop: false };
  }

  if (playersWithCards.length === 1) {
    return {
      winners: [playersWithCards[0].position],
      winningHandDesc: '상대방 Muck',
      isChop: false,
    };
  }

  // 각 플레이어 핸드 평가
  const solvedHands = playersWithCards.map((p) => {
    const allCards = [...p.cards, ...board].map(toSolverCard);
    return {
      position: p.position,
      solved: PokerHand.solve(allCards),
    };
  });

  // 승자 결정
  const winnerHands = PokerHand.winners(solvedHands.map((s) => s.solved));

  // 승자 핸드에 해당하는 포지션 찾기
  const winnerPositions: AnyPosition[] = [];
  for (const winner of winnerHands) {
    const match = solvedHands.find((s) => s.solved === winner);
    if (match && !winnerPositions.includes(match.position)) {
      winnerPositions.push(match.position);
    }
  }

  return {
    winners: winnerPositions,
    winningHandDesc: winnerHands[0]?.descr ?? '',
    isChop: winnerPositions.length > 1,
  };
}
