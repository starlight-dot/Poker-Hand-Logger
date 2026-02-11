import type { HandState, HandAction, AllinResponseType } from './types';
import type {
  AnyPosition,
  Card,
  ActionEvent,
  HandStartEvent,
  HoleCardsEvent,
  StreetEvent,
  PotAwardedEvent,
  ShowdownEvent,
  ActionType,
} from '../poker/types';
import { getPositions, getFirstActor, getNextActor, getSurvivors } from '../poker/position';
import { isStreetComplete } from '../poker/position';
import { calculateBet } from '../poker/betting';
import { calculateInitialPot, calculateInitialCommitments } from '../poker/pot';
import { getPhaseAfterStreet } from '../poker/street';
import { chipsToBB } from '../../lib/chips';
import { createSnapshot } from './snapshot';
import { determineWinner, evaluateHand } from '../poker/hand-evaluator';

// ─── Helper: 스냅샷을 history에 추가하는 패턴 ───

function withSnapshot(state: HandState): HandState {
  return {
    ...state,
    history: [...state.history, createSnapshot(state)],
  };
}

// ─── SETUP_TABLE ───

export function applySetupTable(state: HandState, action: Extract<HandAction, { type: 'SETUP_TABLE' }>): HandState {
  const positions = getPositions(action.tableType, action.playerCount);
  const pot = calculateInitialPot(action.blinds, action.playerCount);
  const commitments = calculateInitialCommitments(action.blinds, positions);

  // 프리플랍 첫 액터
  const firstActor = getFirstActor(positions, [], [], 'preflop', action.tableType);

  const handStartEvent: HandStartEvent = {
    type: 'hand_start',
    handNumber: 0, // caller가 설정
    tableType: action.tableType,
    playerCount: action.playerCount,
    blinds: action.blinds,
    players: action.players,
    heroPosition: action.heroPosition,
    meta: action.meta,
  };

  return {
    ...state,
    phase: 'preflop',
    tableType: action.tableType,
    playerCount: action.playerCount,
    blinds: action.blinds,
    players: action.players,
    heroPosition: action.heroPosition,
    activePlayers: [...positions],
    foldedPlayers: [],
    allinPlayers: [],
    currentStreet: 'preflop',
    currentBet: action.blinds.bb,
    pot,
    playerCommitments: commitments,
    lastRaiseSize: 0,
    lastAggressor: null,
    streetFirstActor: firstActor,
    streetActionTaken: false,
    currentActor: firstActor,
    heroCards: null,
    board: [],
    facingAllin: false,
    allinAggressor: null,
    allinResponders: [],
    showdownHands: {},
    winners: [],
    winningHandDesc: null,
    events: [handStartEvent],
    history: [],
  };
}

// ─── SET_HERO_CARDS ───

export function applySetHeroCards(state: HandState, action: Extract<HandAction, { type: 'SET_HERO_CARDS' }>): HandState {
  const s = withSnapshot(state);
  const event: HoleCardsEvent = {
    type: 'hole_cards',
    cards: action.cards,
  };

  return {
    ...s,
    heroCards: action.cards,
    events: [...s.events, event],
  };
}

// ─── PLAYER_ACTION ───

export function applyPlayerAction(state: HandState, action: Extract<HandAction, { type: 'PLAYER_ACTION' }>): HandState {
  const s = withSnapshot(state);
  const { player, action: actionType, amount } = action;
  const bb = s.blinds.bb;

  const betResult = calculateBet(s, player, actionType, amount);

  // 이벤트 생성
  const event: ActionEvent = {
    type: 'action',
    street: s.currentStreet,
    player,
    action: actionType,
    amount: betResult.additionalChips > 0 ? betResult.additionalChips : undefined,
    amountBB: betResult.additionalBB > 0 ? betResult.additionalBB : undefined,
    isAllin: betResult.isAllin || undefined,
    allinSubtype: betResult.allinSubtype,
    potAfter: betResult.newPot,
    potAfterBB: betResult.newPotBB,
  };

  // 새 상태 구성
  let newState: HandState = {
    ...s,
    pot: betResult.newPot,
    currentBet: betResult.newCurrentBet,
    playerCommitments: betResult.newCommitments,
    events: [...s.events, event],
    streetActionTaken: true,
  };

  // Fold 처리
  if (actionType === 'fold') {
    newState = {
      ...newState,
      foldedPlayers: [...newState.foldedPlayers, player],
    };
  }

  // All-in 처리
  if (betResult.isAllin) {
    newState = {
      ...newState,
      allinPlayers: [...newState.allinPlayers, player],
    };
  }

  // Bet/Raise → lastAggressor 업데이트
  if (actionType === 'bet' || actionType === 'raise') {
    const raiseSize = (amount ?? 0) - s.currentBet;
    newState = {
      ...newState,
      lastAggressor: player,
      lastRaiseSize: Math.max(raiseSize, 0),
    };
  }

  // All-in이 currentBet 이상이면 aggressor
  if (betResult.isAllin && betResult.newCurrentBet > s.currentBet) {
    const raiseSize = betResult.newCurrentBet - s.currentBet;
    newState = {
      ...newState,
      lastAggressor: player,
      lastRaiseSize: Math.max(raiseSize, 0),
    };
  }

  // 폴드아웃 체크
  const survivors = getSurvivors(newState.activePlayers, newState.foldedPlayers);
  if (survivors.length <= 1) {
    return {
      ...newState,
      currentActor: null,
      phase: 'complete',
    };
  }

  // 올인 후 처리: 행동 가능한 플레이어 확인
  if (betResult.isAllin) {
    return handlePostAllin(newState, player);
  }

  // 스트릿 완료 체크
  const actionCategory: 'bet' | 'raise' | 'other' =
    actionType === 'bet' ? 'bet' :
    actionType === 'raise' ? 'raise' : 'other';

  const streetDone = isStreetComplete({
    street: newState.currentStreet,
    currentActor: player,
    activePositions: newState.activePlayers,
    foldedPlayers: newState.foldedPlayers,
    allinPlayers: newState.allinPlayers,
    lastAggressor: newState.lastAggressor,
    streetFirstActor: newState.streetFirstActor,
    actionJustTaken: actionCategory,
    tableType: newState.tableType,
  });

  if (streetDone) {
    return transitionToNextStreet(newState);
  }

  // 다음 액터 결정
  const excludeForNext = [...newState.foldedPlayers, ...newState.allinPlayers];
  const nextActor = getNextActor(newState.activePlayers, player, excludeForNext, newState.tableType);

  return {
    ...newState,
    currentActor: nextActor,
  };
}

// ─── All-in 후 처리 ───

function handlePostAllin(state: HandState, allinPlayer: AnyPosition): HandState {
  const playersWhoCanAct = state.activePlayers.filter(
    (p) => !state.foldedPlayers.includes(p) && !state.allinPlayers.includes(p),
  );

  if (playersWhoCanAct.length === 0) {
    // 전원 올인/폴드 → 올인 쇼다운
    return {
      ...state,
      currentActor: null,
      phase: 'allin_runout',
      facingAllin: false,
    };
  }

  if (playersWhoCanAct.length >= 1) {
    // 남은 플레이어에게 Facing All-In
    const excludeForNext = [...state.foldedPlayers, ...state.allinPlayers];
    const nextActor = getNextActor(state.activePlayers, allinPlayer, excludeForNext, state.tableType);

    if (!nextActor) {
      return {
        ...state,
        currentActor: null,
        phase: 'allin_runout',
        facingAllin: false,
      };
    }

    return {
      ...state,
      currentActor: nextActor,
      facingAllin: true,
      allinAggressor: allinPlayer,
    };
  }

  return state;
}

// ─── ALLIN_RESPONSE ───

export function applyAllinResponse(state: HandState, action: Extract<HandAction, { type: 'ALLIN_RESPONSE' }>): HandState {
  const s = withSnapshot(state);
  const { player, response, amount } = action;
  const bb = s.blinds.bb;

  switch (response) {
    case 'fold': {
      const event: ActionEvent = {
        type: 'action',
        street: s.currentStreet,
        player,
        action: 'fold',
        potAfter: s.pot,
        potAfterBB: chipsToBB(s.pot, bb),
      };

      const newState: HandState = {
        ...s,
        foldedPlayers: [...s.foldedPlayers, player],
        allinResponders: [...s.allinResponders, player],
        events: [...s.events, event],
      };

      return checkAllinResponseComplete(newState, player);
    }

    case 'call_cover': {
      const callAmount = Math.max(0, s.currentBet - (s.playerCommitments[player] ?? 0));
      const newPot = s.pot + callAmount;
      const newCommitments = { ...s.playerCommitments, [player]: s.currentBet };

      const event: ActionEvent = {
        type: 'action',
        street: s.currentStreet,
        player,
        action: 'call',
        amount: callAmount,
        amountBB: chipsToBB(callAmount, bb),
        potAfter: newPot,
        potAfterBB: chipsToBB(newPot, bb),
      };

      const newState: HandState = {
        ...s,
        pot: newPot,
        playerCommitments: newCommitments,
        allinResponders: [...s.allinResponders, player],
        events: [...s.events, event],
      };

      return checkAllinResponseComplete(newState, player);
    }

    case 'short_allin': {
      if (amount === undefined) throw new Error('short_allin requires amount');
      const priorCommitment = s.playerCommitments[player] ?? 0;
      const additionalChips = Math.max(0, amount - priorCommitment);

      // 숏 올인: 추가 칩만 팟에 합산 (리펀드는 팟에서 빼지 않음 — 사이드팟 처리용)
      const newPot = s.pot + additionalChips;

      const event: ActionEvent = {
        type: 'action',
        street: s.currentStreet,
        player,
        action: 'allin',
        amount: additionalChips,
        amountBB: chipsToBB(additionalChips, bb),
        isAllin: true,
        allinSubtype: 'short_call',
        potAfter: newPot,
        potAfterBB: chipsToBB(newPot, bb),
      };

      const newState: HandState = {
        ...s,
        pot: newPot,
        playerCommitments: { ...s.playerCommitments, [player]: amount },
        allinResponders: [...s.allinResponders, player],
        allinPlayers: [...s.allinPlayers, player],
        events: [...s.events, event],
      };

      return checkAllinResponseComplete(newState, player);
    }

    case 'rejam': {
      if (amount === undefined) throw new Error('rejam requires amount');
      const priorCommitment = s.playerCommitments[player] ?? 0;
      const additionalChips = Math.max(0, amount - priorCommitment);
      const newPot = s.pot + additionalChips;

      const event: ActionEvent = {
        type: 'action',
        street: s.currentStreet,
        player,
        action: 'allin',
        amount: additionalChips,
        amountBB: chipsToBB(additionalChips, bb),
        isAllin: true,
        allinSubtype: 'rejam',
        potAfter: newPot,
        potAfterBB: chipsToBB(newPot, bb),
      };

      // 이전 어그레서를 responders에 추가, 커버 콜러 리셋
      let newResponders = s.allinResponders.filter((p) => s.allinPlayers.includes(p));
      if (s.allinAggressor && s.allinAggressor !== player) {
        newResponders = [...newResponders, s.allinAggressor];
      }

      const newState: HandState = {
        ...s,
        pot: newPot,
        currentBet: amount,
        playerCommitments: { ...s.playerCommitments, [player]: amount },
        allinPlayers: [...s.allinPlayers, player],
        allinAggressor: player,
        allinResponders: newResponders,
        lastAggressor: player,
        lastRaiseSize: amount - s.currentBet,
        events: [...s.events, event],
      };

      // 행동 가능한 플레이어 확인
      const canAct = newState.activePlayers.filter(
        (p) => !newState.foldedPlayers.includes(p) && !newState.allinPlayers.includes(p),
      );

      if (canAct.length === 0) {
        return {
          ...newState,
          currentActor: null,
          phase: 'allin_runout',
          facingAllin: false,
        };
      }

      const excludeForNext = [...newState.foldedPlayers, ...newState.allinPlayers];
      const nextActor = getNextActor(newState.activePlayers, player, excludeForNext, newState.tableType);

      return {
        ...newState,
        currentActor: nextActor,
        facingAllin: nextActor !== null,
      };
    }

    case 'raise': {
      // Raise는 일반 PLAYER_ACTION으로 처리되어야 함
      // facingAllin을 해제하고 일반 액션으로 전환
      return {
        ...s,
        facingAllin: false,
      };
    }

    default: {
      const _exhaustive: never = response;
      throw new Error(`Unknown response: ${_exhaustive}`);
    }
  }
}

/** 올인 대응 완료 여부 체크 후 다음 상태 결정 */
function checkAllinResponseComplete(state: HandState, respondedPlayer: AnyPosition): HandState {
  const survivors = getSurvivors(state.activePlayers, state.foldedPlayers);

  // 폴드아웃: 1명 이하
  if (survivors.length <= 1) {
    return {
      ...state,
      currentActor: null,
      phase: 'complete',
      facingAllin: false,
    };
  }

  // 대응이 필요한 플레이어 확인
  const responded = new Set([
    ...state.allinResponders,
    ...state.allinPlayers,
    ...(state.allinAggressor ? [state.allinAggressor] : []),
    ...state.foldedPlayers,
  ]);

  const needResponse = state.activePlayers.filter((p) => !responded.has(p));

  if (needResponse.length === 0) {
    // 모든 플레이어 대응 완료
    const playersWhoCanAct = state.activePlayers.filter(
      (p) => !state.foldedPlayers.includes(p) && !state.allinPlayers.includes(p),
    );

    if (playersWhoCanAct.length <= 1) {
      // 올인 쇼다운
      return {
        ...state,
        currentActor: null,
        phase: 'allin_runout',
        facingAllin: false,
      };
    }

    // 아직 베팅할 수 있는 플레이어가 남음 → 다음 스트릿
    return transitionToNextStreet({
      ...state,
      facingAllin: false,
    });
  }

  // 아직 대응할 플레이어 있음 → 다음 플레이어
  const excludeForNext = [...state.foldedPlayers, ...state.allinPlayers, ...state.allinResponders];
  const nextActor = getNextActor(state.activePlayers, respondedPlayer, excludeForNext, state.tableType);

  return {
    ...state,
    currentActor: nextActor,
    facingAllin: nextActor !== null,
  };
}

// ─── DEAL CARDS ───

export function applyDealFlop(state: HandState, action: Extract<HandAction, { type: 'DEAL_FLOP' }>): HandState {
  const s = withSnapshot(state);
  const event: StreetEvent = { type: 'street', street: 'flop', cards: [...action.cards] };

  const firstActor = getFirstActor(
    s.activePlayers, s.foldedPlayers, s.allinPlayers, 'flop', s.tableType,
  );

  return {
    ...s,
    phase: 'flop_action',
    currentStreet: 'flop',
    board: [...action.cards],
    currentBet: 0,
    playerCommitments: resetCommitments(s.activePlayers, s.foldedPlayers),
    lastAggressor: null,
    lastRaiseSize: 0,
    streetFirstActor: firstActor,
    streetActionTaken: false,
    currentActor: firstActor,
    facingAllin: false,
    allinAggressor: null,
    allinResponders: [],
    events: [...s.events, event],
  };
}

export function applyDealTurn(state: HandState, action: Extract<HandAction, { type: 'DEAL_TURN' }>): HandState {
  const s = withSnapshot(state);
  const event: StreetEvent = { type: 'street', street: 'turn', cards: [action.card] };

  const firstActor = getFirstActor(
    s.activePlayers, s.foldedPlayers, s.allinPlayers, 'turn', s.tableType,
  );

  return {
    ...s,
    phase: 'turn_action',
    currentStreet: 'turn',
    board: [...s.board, action.card],
    currentBet: 0,
    playerCommitments: resetCommitments(s.activePlayers, s.foldedPlayers),
    lastAggressor: null,
    lastRaiseSize: 0,
    streetFirstActor: firstActor,
    streetActionTaken: false,
    currentActor: firstActor,
    facingAllin: false,
    allinAggressor: null,
    allinResponders: [],
    events: [...s.events, event],
  };
}

export function applyDealRiver(state: HandState, action: Extract<HandAction, { type: 'DEAL_RIVER' }>): HandState {
  const s = withSnapshot(state);
  const event: StreetEvent = { type: 'street', street: 'river', cards: [action.card] };

  const firstActor = getFirstActor(
    s.activePlayers, s.foldedPlayers, s.allinPlayers, 'river', s.tableType,
  );

  return {
    ...s,
    phase: 'river_action',
    currentStreet: 'river',
    board: [...s.board, action.card],
    currentBet: 0,
    playerCommitments: resetCommitments(s.activePlayers, s.foldedPlayers),
    lastAggressor: null,
    lastRaiseSize: 0,
    streetFirstActor: firstActor,
    streetActionTaken: false,
    currentActor: firstActor,
    facingAllin: false,
    allinAggressor: null,
    allinResponders: [],
    events: [...s.events, event],
  };
}

// ─── ALLIN_RUNOUT_BOARD ───

export function applyAllinRunoutBoard(state: HandState, action: Extract<HandAction, { type: 'ALLIN_RUNOUT_BOARD' }>): HandState {
  const s = withSnapshot(state);

  // 보드에 빠진 스트릿 이벤트 생성
  const events = [...s.events];
  const existingBoardLen = s.board.length;
  const newBoard = action.board;

  if (existingBoardLen < 3) {
    events.push({ type: 'street', street: 'flop', cards: newBoard.slice(0, 3) });
  }
  if (existingBoardLen < 4 && newBoard.length >= 4) {
    events.push({ type: 'street', street: 'turn', cards: [newBoard[3]] });
  }
  if (existingBoardLen < 5 && newBoard.length >= 5) {
    events.push({ type: 'street', street: 'river', cards: [newBoard[4]] });
  }

  return {
    ...s,
    phase: 'showdown',
    board: [...newBoard],
    currentActor: null,
    showdownHands: s.heroCards
      ? { [s.heroPosition]: s.heroCards }
      : {},
    events,
  };
}

// ─── SET_SHOWDOWN_HAND ───

export function applySetShowdownHand(state: HandState, action: Extract<HandAction, { type: 'SET_SHOWDOWN_HAND' }>): HandState {
  const s = withSnapshot(state);

  return {
    ...s,
    showdownHands: {
      ...s.showdownHands,
      [action.player]: action.cards,
    },
  };
}

// ─── SHOWDOWN_WIZARD ───

export function applyShowdownWizard(state: HandState, action: Extract<HandAction, { type: 'SHOWDOWN_WIZARD' }>): HandState {
  const s = withSnapshot(state);
  const bb = s.blinds.bb;
  const { aggressor, caller, effectiveStack } = action;

  const events = [...s.events];
  const stack = effectiveStack ?? s.pot;

  // 올인 이벤트
  const allinEvent: ActionEvent = {
    type: 'action',
    street: 'preflop',
    player: aggressor,
    action: 'allin',
    amount: stack,
    amountBB: chipsToBB(stack, bb),
    isAllin: true,
    allinSubtype: 'standard',
    potAfter: s.pot + stack,
    potAfterBB: chipsToBB(s.pot + stack, bb),
  };
  events.push(allinEvent);

  // 콜 이벤트
  const callEvent: ActionEvent = {
    type: 'action',
    street: 'preflop',
    player: caller,
    action: 'call',
    amount: stack,
    amountBB: chipsToBB(stack, bb),
    potAfter: s.pot + stack * 2,
    potAfterBB: chipsToBB(s.pot + stack * 2, bb),
  };
  events.push(callEvent);

  // 나머지 플레이어 전원 폴드 처리
  const otherPlayers = s.activePlayers.filter(
    (p) => p !== aggressor && p !== caller && !s.foldedPlayers.includes(p),
  );
  const newFolded = [...s.foldedPlayers, ...otherPlayers];

  return {
    ...s,
    phase: 'allin_runout',
    pot: s.pot + stack * 2,
    currentActor: null,
    allinPlayers: [aggressor, caller],
    foldedPlayers: newFolded,
    facingAllin: false,
    showdownHands: s.heroCards
      ? { [s.heroPosition]: s.heroCards }
      : {},
    events,
  };
}

// ─── FINALIZE ───

export function applyFinalize(state: HandState, action: Extract<HandAction, { type: 'FINALIZE' }>): HandState {
  const bb = state.blinds.bb;
  const newEvents = [...state.events];

  // 쇼다운 핸드가 있으면 ShowdownEvent 생성 (핸드 랭크 포함)
  let handDesc: string | null = null;
  if (Object.keys(state.showdownHands).length > 0) {
    const showdownHands: Record<string, { cards: [Card, Card] | null; handRank?: string }> = {};

    for (const [pos, cards] of Object.entries(state.showdownHands)) {
      if (cards && cards !== 'muck') {
        let handRank: string | undefined;
        // 보드가 있으면 핸드 랭크 계산
        if (state.board.length >= 3) {
          try {
            const evalResult = evaluateHand(cards as [Card, Card], state.board);
            handRank = evalResult.description;
          } catch {
            // pokersolver 에러 무시
          }
        }
        showdownHands[pos] = { cards: cards as [Card, Card], handRank };
      } else {
        showdownHands[pos] = { cards: null };
      }
    }

    const showdownEvent: ShowdownEvent = {
      type: 'showdown',
      hands: showdownHands,
    };
    newEvents.push(showdownEvent);

    // 승리 핸드 설명 생성
    if (state.board.length >= 3) {
      try {
        const result = determineWinner(state.showdownHands, state.board);
        handDesc = result.winningHandDesc || null;
      } catch {
        // pokersolver 에러 무시
      }
    }
  }

  const potAwardedEvent: PotAwardedEvent = {
    type: 'pot_awarded',
    winners: action.winners,
    amount: state.pot,
    amountBB: chipsToBB(state.pot, bb),
    isChop: action.isChop,
  };
  newEvents.push(potAwardedEvent);

  return {
    ...state,
    phase: 'complete',
    winners: action.winners,
    winningHandDesc: handDesc,
    events: newEvents,
  };
}

// ─── Internal helpers ───

function resetCommitments(
  activePlayers: readonly AnyPosition[],
  foldedPlayers: readonly AnyPosition[],
): Record<string, number> {
  const commitments: Record<string, number> = {};
  for (const p of activePlayers) {
    if (!foldedPlayers.includes(p)) {
      commitments[p] = 0;
    }
  }
  return commitments;
}

/** 스트릿 완료 후 다음 스트릿으로 전환 */
function transitionToNextStreet(state: HandState): HandState {
  const nextPhase = getPhaseAfterStreet(state.currentStreet);

  // 리버 완료 → 쇼다운
  if (nextPhase === 'showdown') {
    return {
      ...state,
      phase: 'showdown',
      currentActor: null,
      showdownHands: state.heroCards
        ? { [state.heroPosition]: state.heroCards }
        : {},
    };
  }

  // 다음 스트릿 카드 입력 대기
  return {
    ...state,
    phase: nextPhase,
    currentActor: null,
    facingAllin: false,
    allinAggressor: null,
    allinResponders: [],
  };
}
