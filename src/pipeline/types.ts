import type { HandEvent } from '@/domain/poker/types';

// ─── Timestamp Editor Input ───

/** 타임스탬프 에디터가 받는 포맷 — 핸드 이벤트 목록 */
export interface TimestampSession {
  videoFile: string;
  videoStartTime: string;
  hands: {
    handId: string;
    events: HandEvent[];
  }[];
}

// ─── Timestamp Editor Output ───

/** 타임스탬프 에디터의 출력 — 타임스탬프가 붙은 이벤트 */
export interface TimestampedSession {
  videoFile: string;
  hands: {
    handId: string;
    events: (HandEvent & { timestamp: number })[];
  }[];
}

// ─── Remotion Input ───

/** Remotion HUD 렌더러가 받는 포맷 */
export interface RemotionInput {
  video: {
    src: string;
    durationSeconds: number;
    fps: number;
  };
  session: TimestampedSession;
  hudConfig: {
    template: string;
    position: 'top' | 'bottom';
    showStats: boolean;
    cardStyle: 'classic' | 'pixel';
  };
}
