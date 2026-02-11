import type { HandState, HandAction } from './types';
import type { Card, ActionType } from '../poker/types';
import { getValidActions } from '../poker/betting';

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

const OK: ValidationResult = { valid: true };

function fail(error: string): ValidationResult {
  return { valid: false, error };
}

/** 카드가 이미 사용 중인지 확인 */
function isCardUsed(card: Card, state: HandState): boolean {
  if (state.heroCards?.includes(card)) return true;
  if (state.board.includes(card)) return true;
  for (const hand of Object.values(state.showdownHands)) {
    if (hand !== 'muck' && hand.includes(card)) return true;
  }
  return false;
}

/** 카드 배열에 중복이 있는지 확인 */
function hasDuplicateCards(cards: readonly Card[]): boolean {
  return new Set(cards).size !== cards.length;
}

export function validateAction(state: HandState, action: HandAction): ValidationResult {
  switch (action.type) {
    case 'SETUP_TABLE': {
      if (state.phase !== 'setup') {
        return fail(`Cannot setup table in phase: ${state.phase}`);
      }
      if (action.playerCount < 2 || action.playerCount > 9) {
        return fail(`Invalid player count: ${action.playerCount}`);
      }
      return OK;
    }

    case 'SET_HERO_CARDS': {
      if (state.phase !== 'preflop') {
        return fail(`Cannot set hero cards in phase: ${state.phase}`);
      }
      if (hasDuplicateCards(action.cards)) {
        return fail('Duplicate cards');
      }
      for (const card of action.cards) {
        if (isCardUsed(card, state)) {
          return fail(`Card already used: ${card}`);
        }
      }
      return OK;
    }

    case 'PLAYER_ACTION': {
      const validPhases = ['preflop', 'flop_action', 'turn_action', 'river_action'];
      if (!validPhases.includes(state.phase)) {
        return fail(`Cannot take action in phase: ${state.phase}`);
      }
      if (state.currentActor !== action.player) {
        return fail(`Not ${action.player}'s turn. Current actor: ${state.currentActor}`);
      }
      const validActions = getValidActions(state);
      if (!validActions.includes(action.action)) {
        return fail(`Invalid action ${action.action}. Valid: ${validActions.join(', ')}`);
      }
      if (['bet', 'raise', 'allin'].includes(action.action) && action.amount === undefined) {
        return fail(`${action.action} requires an amount`);
      }
      return OK;
    }

    case 'DEAL_FLOP': {
      if (state.phase !== 'flop_input') {
        return fail(`Cannot deal flop in phase: ${state.phase}`);
      }
      if (hasDuplicateCards(action.cards)) {
        return fail('Duplicate cards in flop');
      }
      for (const card of action.cards) {
        if (isCardUsed(card, state)) {
          return fail(`Card already used: ${card}`);
        }
      }
      return OK;
    }

    case 'DEAL_TURN': {
      if (state.phase !== 'turn_input') {
        return fail(`Cannot deal turn in phase: ${state.phase}`);
      }
      if (isCardUsed(action.card, state)) {
        return fail(`Card already used: ${action.card}`);
      }
      return OK;
    }

    case 'DEAL_RIVER': {
      if (state.phase !== 'river_input') {
        return fail(`Cannot deal river in phase: ${state.phase}`);
      }
      if (isCardUsed(action.card, state)) {
        return fail(`Card already used: ${action.card}`);
      }
      return OK;
    }

    case 'ALLIN_RUNOUT_BOARD': {
      if (state.phase !== 'allin_runout') {
        return fail(`Cannot set runout board in phase: ${state.phase}`);
      }
      if (action.board.length !== 5) {
        return fail('Runout board must have exactly 5 cards');
      }
      if (hasDuplicateCards(action.board)) {
        return fail('Duplicate cards in board');
      }
      return OK;
    }

    case 'SET_SHOWDOWN_HAND': {
      if (state.phase !== 'showdown') {
        return fail(`Cannot set showdown hand in phase: ${state.phase}`);
      }
      if (action.cards !== 'muck') {
        if (hasDuplicateCards(action.cards)) {
          return fail('Duplicate cards');
        }
        for (const card of action.cards) {
          if (isCardUsed(card, state)) {
            return fail(`Card already used: ${card}`);
          }
        }
      }
      return OK;
    }

    case 'ALLIN_RESPONSE': {
      if (!state.facingAllin) {
        return fail('Not facing an all-in');
      }
      if (state.currentActor !== action.player) {
        return fail(`Not ${action.player}'s turn`);
      }
      return OK;
    }

    case 'SHOWDOWN_WIZARD': {
      if (state.phase !== 'preflop') {
        return fail('Showdown wizard only available in preflop');
      }
      return OK;
    }

    case 'FINALIZE': {
      if (state.phase !== 'showdown' && state.phase !== 'complete') {
        // 폴드아웃도 finalize 가능
        const survivors = state.activePlayers.filter(
          (p) => !state.foldedPlayers.includes(p),
        );
        if (survivors.length > 1) {
          return fail(`Cannot finalize: ${survivors.length} players still active`);
        }
      }
      return OK;
    }

    case 'UNDO': {
      if (state.history.length === 0) {
        return fail('No history to undo');
      }
      return OK;
    }

    default: {
      return fail('Unknown action type');
    }
  }
}
