/**
 * 칩 ↔ BB 변환 유틸리티
 * 모든 금액 계산의 기본 단위 변환
 */

/** 칩을 BB 단위로 변환 (소수점 첫째 자리) */
export function chipsToBB(chips: number, bb: number): number {
  if (bb === 0) return 0;
  return Math.round((chips / bb) * 10) / 10;
}

/** BB를 칩으로 변환 (정수) */
export function bbToChips(bbAmount: number, bb: number): number {
  return Math.round(bbAmount * bb);
}
