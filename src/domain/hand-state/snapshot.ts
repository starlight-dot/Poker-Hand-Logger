import type { HandState } from './types';

/**
 * 현재 상태의 스냅샷 생성 (Undo용)
 * history 필드는 제외하여 메모리 절약 (중첩 방지)
 */
export function createSnapshot(state: HandState): HandState {
  return {
    ...state,
    // 배열/객체는 깊은 복사
    players: [...state.players.map((p) => ({ ...p }))],
    heroCards: state.heroCards ? [...state.heroCards] : null,
    board: [...state.board],
    playerCommitments: { ...state.playerCommitments },
    activePlayers: [...state.activePlayers],
    foldedPlayers: [...state.foldedPlayers],
    allinPlayers: [...state.allinPlayers],
    allinResponders: [...state.allinResponders],
    showdownHands: { ...state.showdownHands },
    winners: [...state.winners],
    events: [...state.events],
    // history는 현재 스택을 유지 (재귀 복사 방지)
    history: [...state.history],
  };
}

/**
 * 스냅샷으로 상태 복원 (Undo 실행)
 * history 스택에서 마지막 상태를 꺼내 복원
 */
export function restoreFromHistory(state: HandState): HandState | null {
  if (state.history.length === 0) return null;

  const previous = state.history[state.history.length - 1];
  return {
    ...previous,
    // 복원된 상태의 history는 마지막 항목을 제거한 것
    history: state.history.slice(0, -1),
  };
}
