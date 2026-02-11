/**
 * 파이프라인 내보내기 함수
 * ① 핸드 로그 → ② 타임스탬프 에디터 → ③ Remotion HUD 렌더러
 *
 * pipeline/ 레이어: domain/ 타입만 import 가능
 */

import type { TimestampSession, RemotionInput, TimestampedSession } from './types';
import type { StoredHand } from './hand-to-events';
import { extractAllEvents } from './hand-to-events';

// ─── ② 타임스탬프 에디터용 내보내기 ───

/**
 * 저장된 핸드들을 타임스탬프 에디터 입력 형식으로 변환
 *
 * 타임스탬프 에디터가 할 일:
 * 1. 영상을 보면서 각 이벤트에 타임스탬프를 매핑
 * 2. TimestampSession → TimestampedSession 으로 변환
 */
export function exportForTimestampEditor(
  hands: StoredHand[],
  videoFile: string,
): TimestampSession {
  return {
    videoFile,
    videoStartTime: new Date().toISOString(),
    hands: extractAllEvents(hands),
  };
}

// ─── ③ Remotion 입력 스켈레톤 생성 ───

/**
 * Remotion 렌더러 입력 스켈레톤 생성
 *
 * 실제 사용 시:
 * 1. exportForTimestampEditor()로 TimestampSession 생성
 * 2. 타임스탬프 에디터에서 TimestampedSession 완성
 * 3. buildRemotionInput()으로 Remotion 입력 생성
 */
export function buildRemotionInput(
  session: TimestampedSession,
  videoConfig: {
    src: string;
    durationSeconds: number;
    fps: number;
  },
  hudConfig?: Partial<RemotionInput['hudConfig']>,
): RemotionInput {
  return {
    video: videoConfig,
    session,
    hudConfig: {
      template: hudConfig?.template ?? 'default',
      position: hudConfig?.position ?? 'bottom',
      showStats: hudConfig?.showStats ?? true,
      cardStyle: hudConfig?.cardStyle ?? 'classic',
    },
  };
}

// ─── 핸드 텍스트 포맷터 (재사용 가능) ───

import type { HandEvent, ActionEvent, ShowdownEvent, HandStartEvent } from '@/domain/poker/types';

/** 카드를 그대로 출력 (예: As, Kh) */
function formatCard(card: string): string {
  return card;
}

function formatCards(cards: string[]): string {
  return cards.map(formatCard).join(' ');
}

/** BB 단위를 소수점 1자리로 포맷 */
function formatBB(bb: number): string {
  // 정수면 정수로, 아니면 소수점 1자리
  return bb % 1 === 0 ? String(bb) : bb.toFixed(1);
}

/** 숫자에 천단위 콤마 추가 */
function formatChips(chips: number): string {
  return chips.toLocaleString('en-US');
}

export interface TextExportHand {
  handNumber: number;
  heroPosition: string;
  heroCards: string[];
  board: string[] | null;
  events: HandEvent[];
  finalPot: number;
  finalPotBB: number;
  result: string;
  winners: string[];
  tournamentName?: string;
  levelLabel?: string;
}

/** 단일 핸드를 기존 포맷과 동일한 텍스트로 변환 */
export function formatHandAsText(hand: TextExportHand): string {
  const lines: string[] = [];

  // 헤더: [토너먼트명] 레벨
  const tournamentLabel = hand.tournamentName ?? 'Tournament';
  const levelLabel = hand.levelLabel ?? '';
  lines.push(`[${tournamentLabel}] ${levelLabel}`);

  // 핸드 정보: [#번호] 포지션 카드
  lines.push(`[#${hand.handNumber}] ${hand.heroPosition} ${hand.heroCards.join('')}`);

  // 보드
  if (hand.board && hand.board.length > 0) {
    lines.push(`Board: ${formatCards(hand.board)}`);
  }

  // 블라인드 정보 찾기
  const startEvent = hand.events.find(e => e.type === 'hand_start') as HandStartEvent | undefined;
  if (startEvent) {
    const blindStr = `${formatChips(startEvent.blinds.sb)}/${formatChips(startEvent.blinds.bb)}`;
    const anteStr = startEvent.blinds.ante > 0 ? ` (${formatChips(startEvent.blinds.ante)})` : '';
    lines.push(`Blinds: ${blindStr}${anteStr}`);
  }

  // 이벤트 처리
  let currentStreet = 'preflop';
  const showdownHands: Record<string, string[]> = {};
  let showdownEvent: ShowdownEvent | null = null;

  for (const event of hand.events) {
    switch (event.type) {
      case 'action': {
        const e = event as ActionEvent;

        // 액션 포맷
        let actionStr = '';

        if (e.action === 'fold') {
          actionStr = `${e.player} Fold`;
        } else if (e.action === 'check') {
          actionStr = `${e.player} Check`;
        } else if (e.action === 'call') {
          const bbAmount = e.amountBB ?? 0;
          const chipAmount = e.amount ?? 0;
          actionStr = `${e.player} Call ${formatBB(bbAmount)}bb (${formatChips(chipAmount)})`;
        } else if (e.action === 'bet') {
          const bbAmount = e.amountBB ?? 0;
          const chipAmount = e.amount ?? 0;
          actionStr = `${e.player} Bet ${formatBB(bbAmount)}bb (${formatChips(chipAmount)})`;
        } else if (e.action === 'raise') {
          const bbAmount = e.amountBB ?? 0;
          const chipAmount = e.amount ?? 0;
          actionStr = `${e.player} Raise ${formatBB(bbAmount)}bb (${formatChips(chipAmount)})`;
        } else if (e.action === 'allin') {
          const bbAmount = e.amountBB ?? 0;
          const chipAmount = e.amount ?? 0;
          if (e.allinSubtype === 'rejam') {
            actionStr = `${e.player} RE-JAM (${formatChips(chipAmount)})`;
          } else if (e.allinSubtype === 'short_call') {
            actionStr = `${e.player} ALL-IN ${formatBB(bbAmount)}bb (${formatChips(chipAmount)}) (Short)`;
          } else {
            actionStr = `${e.player} ALL-IN ${formatBB(bbAmount)}bb (${formatChips(chipAmount)})`;
          }
        }

        // 팟 표시
        const potBB = e.potAfterBB ?? 0;
        const potChips = e.potAfter ?? 0;
        actionStr += ` | Pot: ${formatBB(potBB)}bb (${formatChips(potChips)})`;

        lines.push(actionStr);
        break;
      }

      case 'street': {
        // 이전 스트릿 종료 구분선 추가
        lines.push('');
        lines.push(`====== ${currentStreet.toUpperCase()} ======`);
        lines.push('');

        // 새 스트릿 시작 구분선
        lines.push(`====== ${event.street.toUpperCase()} ======`);
        currentStreet = event.street;
        break;
      }

      case 'showdown': {
        showdownEvent = event as ShowdownEvent;
        // 쇼다운 핸드 정보 수집
        for (const [pos, handInfo] of Object.entries(showdownEvent.hands)) {
          if (handInfo.cards && handInfo.cards !== null) {
            showdownHands[pos] = handInfo.cards as string[];
          }
        }
        break;
      }

      case 'pot_awarded': {
        // 쇼다운 표시
        if (Object.keys(showdownHands).length > 0) {
          lines.push('');
          lines.push('[SHOWDOWN]');
          const showdownParts = Object.entries(showdownHands)
            .map(([pos, cards]) => `${pos}: ${cards.join('')}`)
            .join(' vs ');
          lines.push(showdownParts);
        }

        // 승자 표시
        const winnersStr = event.winners.join(', ');
        const potBB = event.amountBB ?? hand.finalPotBB ?? 0;
        const potChips = event.amount ?? hand.finalPot ?? 0;
        const chopStr = event.isChop ? ' (CHOP)' : '';
        lines.push(`WINNER: ${winnersStr}${chopStr} | Pot: ${formatBB(potBB)}bb (${formatChips(potChips)})`);
        break;
      }
    }
  }

  // 핸드 구분선
  lines.push('');
  lines.push('====================');

  return lines.join('\n');
}

/** 여러 핸드를 텍스트로 변환 */
export function formatHandsAsText(hands: TextExportHand[]): string {
  return hands.map(formatHandAsText).join('\n\n');
}
