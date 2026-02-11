import type { HandState, HandAction } from './types';
import { validateAction } from './validators';
import { restoreFromHistory } from './snapshot';
import {
  applySetupTable,
  applySetHeroCards,
  applyPlayerAction,
  applyDealFlop,
  applyDealTurn,
  applyDealRiver,
  applyAllinRunoutBoard,
  applySetShowdownHand,
  applyAllinResponse,
  applyShowdownWizard,
  applyFinalize,
} from './actions';

/**
 * Hand State Machine Reducer (순수 함수)
 *
 * 모든 상태 전환의 단일 진입점.
 * 1. 유효성 검증
 * 2. 액션별 핸들러 디스패치
 * 3. 새 HandState 반환 (불변)
 *
 * 검증 실패 시 에러를 throw함 (caller가 처리)
 */
export function handReducer(state: HandState, action: HandAction): HandState {
  // 1. 유효성 검증
  const validation = validateAction(state, action);
  if (!validation.valid) {
    throw new Error(`Invalid action: ${validation.error}`);
  }

  // 2. 액션별 핸들러 디스패치
  switch (action.type) {
    case 'SETUP_TABLE':
      return applySetupTable(state, action);

    case 'SET_HERO_CARDS':
      return applySetHeroCards(state, action);

    case 'PLAYER_ACTION':
      return applyPlayerAction(state, action);

    case 'DEAL_FLOP':
      return applyDealFlop(state, action);

    case 'DEAL_TURN':
      return applyDealTurn(state, action);

    case 'DEAL_RIVER':
      return applyDealRiver(state, action);

    case 'ALLIN_RUNOUT_BOARD':
      return applyAllinRunoutBoard(state, action);

    case 'SET_SHOWDOWN_HAND':
      return applySetShowdownHand(state, action);

    case 'ALLIN_RESPONSE':
      return applyAllinResponse(state, action);

    case 'SHOWDOWN_WIZARD':
      return applyShowdownWizard(state, action);

    case 'FINALIZE':
      return applyFinalize(state, action);

    case 'UNDO': {
      const restored = restoreFromHistory(state);
      if (!restored) {
        throw new Error('No history to undo');
      }
      return restored;
    }

    default: {
      const _exhaustive: never = action;
      throw new Error(`Unknown action type: ${(_exhaustive as HandAction).type}`);
    }
  }
}
