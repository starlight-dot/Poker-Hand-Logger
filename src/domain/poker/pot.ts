import type { AnyPosition, BlindStructure, SidePot } from './types';

/**
 * 초기 팟 계산
 *
 * BB Ante (오프라인): SB + BB + ante
 * Per-Person Ante (온라인): SB + BB + (ante × playerCount)
 */
export function calculateInitialPot(blinds: BlindStructure, playerCount: number): number {
  const { sb, bb, ante, anteMode } = blinds;

  if (anteMode === 'per_person') {
    return sb + bb + ante * playerCount;
  }
  // bb_ante: BB가 앤티 전액 납부
  return sb + bb + ante;
}

/**
 * 초기 커밋먼트 계산 (프리플랍 시작 시)
 *
 * BB Ante: SB = sb, BB = bb + ante, 나머지 = 0
 * Per-Person: SB = sb, BB = bb, 나머지 = 0
 *   (앤티는 팟에 기여하지만 커밋먼트에 포함되지 않음)
 */
export function calculateInitialCommitments(
  blinds: BlindStructure,
  positions: readonly AnyPosition[],
): Record<string, number> {
  const commitments: Record<string, number> = {};
  const { sb, bb, ante, anteMode } = blinds;

  for (const pos of positions) {
    if (pos === 'SB') {
      commitments[pos] = sb;
    } else if (pos === 'BB') {
      commitments[pos] = anteMode === 'bb_ante' ? bb + ante : bb;
    } else {
      commitments[pos] = 0;
    }
  }

  return commitments;
}

/**
 * 사이드팟 계산
 *
 * 올인 플레이어가 있을 때, 각 팟에 참여할 수 있는 플레이어를 결정.
 * committed 기준으로 정렬 후 레이어 단위로 분리.
 */
export function calculateSidePots(
  players: { position: AnyPosition; committed: number; isFolded: boolean }[],
): SidePot[] {
  // 커밋 금액 기준 오름차순 정렬 (폴드 안 한 플레이어만 팟에 참여)
  const sorted = [...players]
    .filter((p) => p.committed > 0)
    .sort((a, b) => a.committed - b.committed);

  if (sorted.length === 0) return [];

  const pots: SidePot[] = [];
  let prevLevel = 0;

  // 고유 커밋 레벨 추출
  const levels = Array.from(new Set(sorted.map((p) => p.committed))).sort((a, b) => a - b);

  for (const level of levels) {
    const layerAmount = level - prevLevel;
    if (layerAmount <= 0) continue;

    // 이 레이어에 기여하는 플레이어: committed >= level인 모든 플레이어
    const contributors = sorted.filter((p) => p.committed >= level);
    const potAmount = layerAmount * contributors.length;

    // 팟에 참여 가능한 플레이어: 이 레이어에 기여 + 폴드하지 않은 플레이어
    const eligible = contributors
      .filter((p) => !p.isFolded)
      .map((p) => p.position);

    pots.push({
      amount: potAmount,
      eligiblePlayers: eligible,
    });

    prevLevel = level;
  }

  return pots;
}
