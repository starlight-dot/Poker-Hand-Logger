import type { ActionType, AnyPosition, BetResult } from './types';
import type { HandState } from '../hand-state/types';
import { chipsToBB } from '../../lib/chips';

/**
 * 현재 상태에서 유효한 액션 목록 반환
 *
 * BB Option: 프리플랍, BB차례, 레이즈 없음 → Check/Raise
 * currentBet === 0: Check/Bet
 * currentBet > 0: Fold/Call/Raise
 * All-In: 항상 가능
 * Fold: 항상 가능
 */
export function getValidActions(state: HandState): ActionType[] {
  const { currentStreet, currentActor, currentBet, blinds, playerCommitments } = state;

  if (!currentActor) return [];

  const actions: ActionType[] = [];
  const playerCommitment = playerCommitments[currentActor] ?? 0;

  // BB Option: 프리플랍에서 BB 차례이고 아무도 레이즈 안 함
  const isBBOption =
    currentStreet === 'preflop' &&
    currentActor === 'BB' &&
    currentBet <= blinds.bb;

  if (isBBOption) {
    // BB는 Check 또는 Raise 가능
    actions.push('fold', 'check', 'raise', 'allin');
  } else if (currentBet === 0 || playerCommitment >= currentBet) {
    // 베팅 없는 상태 또는 이미 매칭된 상태
    actions.push('fold', 'check', 'bet', 'allin');
  } else {
    // 베팅이 있는 상태
    actions.push('fold', 'call', 'raise', 'allin');
  }

  return actions;
}

/**
 * 베팅 계산
 *
 * 각 액션 타입에 따라 추가 칩, 새 팟, 새 커밋먼트 등을 계산.
 */
export function calculateBet(
  state: HandState,
  player: AnyPosition,
  action: ActionType,
  amount?: number,
): BetResult {
  const { pot, currentBet, playerCommitments, blinds } = state;
  const bb = blinds.bb;
  const playerPriorCommitment = playerCommitments[player] ?? 0;

  const newCommitments = { ...playerCommitments };
  let additionalChips = 0;
  let newCurrentBet = currentBet;
  let isAllin = false;
  let allinSubtype: BetResult['allinSubtype'] = undefined;
  let refundChips: number | undefined = undefined;
  let refundTarget: AnyPosition | undefined = undefined;

  switch (action) {
    case 'fold':
    case 'check':
      // 추가 칩 없음
      break;

    case 'call': {
      additionalChips = Math.max(0, currentBet - playerPriorCommitment);
      newCommitments[player] = currentBet;
      break;
    }

    case 'bet':
    case 'raise': {
      if (amount === undefined || amount <= 0) {
        throw new Error(`${action} requires a positive amount`);
      }
      // amount는 총 베팅 금액 (칩 단위)
      additionalChips = Math.max(0, amount - playerPriorCommitment);
      newCommitments[player] = amount;
      newCurrentBet = amount;
      break;
    }

    case 'allin': {
      if (amount === undefined || amount <= 0) {
        throw new Error('allin requires a positive amount');
      }
      isAllin = true;
      const totalCommitment = amount;
      additionalChips = Math.max(0, totalCommitment - playerPriorCommitment);
      newCommitments[player] = totalCommitment;

      if (totalCommitment >= currentBet) {
        // 올인이 현재 베팅 이상 → standard 올인 또는 rejam
        if (currentBet > 0 && totalCommitment > currentBet) {
          allinSubtype = 'rejam';
        } else {
          allinSubtype = 'standard';
        }
        newCurrentBet = totalCommitment;
      } else {
        // 올인 for less (숏콜)
        allinSubtype = 'short_call';
        // 리펀드: 차액을 마지막 어그레서에게 반환
        refundChips = currentBet - totalCommitment;
        refundTarget = state.lastAggressor ?? undefined;
        // currentBet은 유지 (올인 for less는 베팅 레벨을 바꾸지 않음)
      }
      break;
    }

    default: {
      const _exhaustive: never = action;
      throw new Error(`Unknown action: ${_exhaustive}`);
    }
  }

  const newPot = pot + additionalChips - (refundChips ?? 0);
  const newPotBB = chipsToBB(newPot, bb);
  const additionalBB = chipsToBB(additionalChips, bb);

  return {
    additionalChips,
    additionalBB,
    newPot,
    newPotBB,
    newCurrentBet,
    newCommitments,
    isAllin,
    allinSubtype,
    refundChips,
    refundTarget,
  };
}

/**
 * 최소 레이즈 금액 계산 (칩 단위)
 *
 * 최소 레이즈 = currentBet + lastRaiseSize
 * lastRaiseSize가 없으면 = currentBet + bb
 */
export function getMinRaise(currentBet: number, lastRaiseSize: number, bb: number): number {
  const raiseIncrement = lastRaiseSize > 0 ? lastRaiseSize : bb;
  return currentBet + raiseIncrement;
}

/**
 * 최대 베팅 = 플레이어의 남은 스택
 */
export function getMaxBet(playerStack: number): number {
  return playerStack;
}
