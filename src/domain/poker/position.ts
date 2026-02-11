import type { AnyPosition, Street, TableType } from './types';
import { getPositionMap, getMasterPositions } from './constants';

/**
 * 테이블 타입과 인원수에 따른 활성 포지션 배열 반환
 */
export function getPositions(tableType: TableType, playerCount: number): AnyPosition[] {
  const map = getPositionMap(tableType);
  const positions = map[playerCount];
  if (!positions) {
    throw new Error(`Invalid playerCount ${playerCount} for ${tableType}-max table`);
  }
  return [...positions];
}

/**
 * 마스터 순서에서 특정 포지션의 인덱스를 찾는다.
 * 6-Max MP는 마스터 순서에 포함되어 있으므로 직접 검색.
 */
function getMasterIndex(position: AnyPosition, tableType: TableType): number {
  const master = getMasterPositions(tableType);
  return master.indexOf(position);
}

/**
 * 각 스트릿에서 처음으로 행동할 플레이어를 결정.
 *
 * - 프리플랍: BB의 다음 포지션부터 탐색 (UTG부터)
 * - 포스트플랍: BTN의 다음 포지션부터 탐색 (SB부터)
 *
 * 폴드/올인 플레이어는 건너뜀.
 */
export function getFirstActor(
  activePositions: readonly AnyPosition[],
  foldedPlayers: readonly AnyPosition[],
  allinPlayers: readonly AnyPosition[],
  street: Street,
  tableType: TableType,
): AnyPosition | null {
  const survivors = activePositions.filter(
    (p) => !foldedPlayers.includes(p) && !allinPlayers.includes(p),
  );

  if (survivors.length === 0) return null;

  const master = getMasterPositions(tableType);

  // 시작점: 프리플랍은 BB 다음, 포스트플랍은 BTN 다음
  const startAfter = street === 'preflop' ? 'BB' : 'BTN';
  const startIdx = master.indexOf(startAfter);

  // 마스터 순서를 따라 순환하며 서바이버에 포함된 첫 포지션 반환
  for (let i = 1; i <= master.length; i++) {
    const idx = (startIdx + i) % master.length;
    const pos = master[idx];
    if (survivors.includes(pos)) {
      return pos;
    }
  }

  return null;
}

/**
 * 현재 액터 다음으로 행동할 플레이어를 찾는다.
 * 마스터 순서에서 현재 포지션의 다음부터 순환 탐색.
 *
 * excludePlayers: 폴드 + 올인 등 건너뛸 플레이어 목록
 */
export function getNextActor(
  activePositions: readonly AnyPosition[],
  currentPosition: AnyPosition,
  excludePlayers: readonly AnyPosition[],
  tableType: TableType,
): AnyPosition | null {
  const candidates = activePositions.filter(
    (p) => !excludePlayers.includes(p) && p !== currentPosition,
  );

  if (candidates.length === 0) return null;

  const master = getMasterPositions(tableType);
  const currentIdx = master.indexOf(currentPosition);

  if (currentIdx === -1) {
    // 현재 포지션을 찾지 못한 경우 (이론적으로 발생하면 안 됨)
    return candidates[0] ?? null;
  }

  for (let i = 1; i <= master.length; i++) {
    const idx = (currentIdx + i) % master.length;
    const pos = master[idx];
    if (candidates.includes(pos)) {
      return pos;
    }
  }

  return null;
}

/**
 * 서바이버 수 계산 (폴드하지 않은 플레이어)
 */
export function getSurvivorCount(
  activePositions: readonly AnyPosition[],
  foldedPlayers: readonly AnyPosition[],
): number {
  return activePositions.filter((p) => !foldedPlayers.includes(p)).length;
}

/**
 * 서바이버 목록 반환
 */
export function getSurvivors(
  activePositions: readonly AnyPosition[],
  foldedPlayers: readonly AnyPosition[],
): AnyPosition[] {
  return activePositions.filter((p) => !foldedPlayers.includes(p));
}

/**
 * 베팅 라운드가 종료되었는지 판정.
 *
 * Bet/Raise 직후에는 절대 종료되지 않음.
 *
 * 프리플랍:
 *   - 레이즈가 있었음: 다음 액터 === lastAggressor → 종료
 *   - 림프팟: actor === BB → 종료
 *
 * 포스트플랍:
 *   - 베팅 있었음: 다음 액터 === lastAggressor → 종료
 *   - 체크어라운드: 다음 액터 === streetFirstActor → 종료
 */
export function isStreetComplete(params: {
  street: Street;
  currentActor: AnyPosition;
  activePositions: readonly AnyPosition[];
  foldedPlayers: readonly AnyPosition[];
  allinPlayers: readonly AnyPosition[];
  lastAggressor: AnyPosition | null;
  streetFirstActor: AnyPosition | null;
  actionJustTaken: 'bet' | 'raise' | 'other';
  tableType: TableType;
}): boolean {
  const {
    street,
    currentActor,
    activePositions,
    foldedPlayers,
    allinPlayers,
    lastAggressor,
    streetFirstActor,
    actionJustTaken,
    tableType,
  } = params;

  // Bet/Raise 직후에는 절대 라운드가 끝나지 않음
  if (actionJustTaken === 'bet' || actionJustTaken === 'raise') {
    return false;
  }

  // 폴드아웃 체크: 서바이버가 1명 이하면 즉시 종료
  const survivors = activePositions.filter((p) => !foldedPlayers.includes(p));
  if (survivors.length <= 1) {
    return true;
  }

  // 다음 액터 결정 (폴드만 제외, 올인은 포함하여 순서 판단에 사용)
  const excludeForNext = [...foldedPlayers, ...allinPlayers];
  const nextActor = getNextActor(activePositions, currentActor, excludeForNext, tableType);

  // 행동 가능한 플레이어가 없으면 종료
  if (nextActor === null) {
    return true;
  }

  if (street === 'preflop') {
    if (lastAggressor !== null) {
      // Case A: 레이즈가 있었던 팟 — 다음 액터가 lastAggressor면 종료
      return nextActor === lastAggressor;
    }
    // Case B: 림프팟 — 현재 액터가 BB면 종료 (BB가 마지막 행동)
    return currentActor === 'BB';
  }

  // 포스트플랍
  if (lastAggressor !== null) {
    // Case A: 베팅이 있었던 경우 — 다음 액터가 lastAggressor면 종료
    return nextActor === lastAggressor;
  }
  // Case B: 체크어라운드 — 다음 액터가 streetFirstActor면 종료
  return nextActor === streetFirstActor;
}
