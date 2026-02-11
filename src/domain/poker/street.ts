import type { Street } from './types';
import type { HandPhase } from '../hand-state/types';

/** 현재 스트릿의 다음 스트릿 반환. river 이후는 null */
export function getNextStreet(current: Street): Street | null {
  switch (current) {
    case 'preflop': return 'flop';
    case 'flop': return 'turn';
    case 'turn': return 'river';
    case 'river': return null;
    default: {
      const _exhaustive: never = current;
      throw new Error(`Unknown street: ${_exhaustive}`);
    }
  }
}

/** 스트릿 완료 후 다음 페이즈 결정 */
export function getPhaseAfterStreet(current: Street): HandPhase {
  switch (current) {
    case 'preflop': return 'flop_input';
    case 'flop': return 'turn_input';
    case 'turn': return 'river_input';
    case 'river': return 'showdown';
    default: {
      const _exhaustive: never = current;
      throw new Error(`Unknown street: ${_exhaustive}`);
    }
  }
}

/** 카드 입력 완료 후 액션 페이즈 결정 */
export function getActionPhaseForStreet(street: Street): HandPhase {
  switch (street) {
    case 'preflop': return 'preflop';
    case 'flop': return 'flop_action';
    case 'turn': return 'turn_action';
    case 'river': return 'river_action';
    default: {
      const _exhaustive: never = street;
      throw new Error(`Unknown street: ${_exhaustive}`);
    }
  }
}

/** Street를 순서 번호로 변환 (비교용) */
export function streetOrder(street: Street): number {
  switch (street) {
    case 'preflop': return 0;
    case 'flop': return 1;
    case 'turn': return 2;
    case 'river': return 3;
    default: return -1;
  }
}
