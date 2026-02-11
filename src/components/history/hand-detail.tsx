'use client';

import { CardRow } from '@/components/poker/card-display';
import { LogViewer } from '@/components/poker/log-viewer';
import { Button } from '@/components/ui/button';
import type { Card, HandEvent } from '@/domain/poker/types';

interface HandDetailProps {
  handNumber: number;
  heroPosition: string;
  heroCards: [Card, Card];
  board: Card[] | null;
  events: HandEvent[];
  result: string;
  finalPot: number;
  finalPotBB: number;
  winners: string[];
  playerCount: number;
  remainingStack?: number | null;
  onClose: () => void;
  onDelete?: () => void;
}

const RESULT_COLOR: Record<string, string> = {
  win: 'text-emerald-600',
  lose: 'text-rose-600',
  chop: 'text-violet-600',
  fold: 'text-slate-400',
};

export function HandDetail({
  handNumber,
  heroPosition,
  heroCards,
  board,
  events,
  result,
  finalPot,
  finalPotBB,
  winners,
  playerCount,
  remainingStack,
  onClose,
  onDelete,
}: HandDetailProps) {
  return (
    <div className="flex h-dvh flex-col gap-4 p-4 bg-slate-50">
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="font-semibold text-lg text-slate-800">
            핸드 #{handNumber}
          </span>
          <span className={`text-xs font-bold uppercase px-2 py-1 rounded-lg bg-white ${RESULT_COLOR[result] ?? ''}`}>
            {result}
          </span>
        </div>
        <button
          onClick={onClose}
          className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 hover:bg-white hover:text-slate-600 transition-colors"
        >
          <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <path d="M4 4L12 12M4 12L12 4" />
          </svg>
        </button>
      </div>

      {/* Info */}
      <div className="shrink-0 grid grid-cols-2 gap-3 rounded-2xl bg-white p-4 text-sm shadow-sm border border-slate-100">
        <div>
          <span className="text-slate-400 text-xs">포지션</span>
          <p className="font-semibold text-amber-600">{heroPosition}</p>
        </div>
        <div>
          <span className="text-slate-400 text-xs">인원</span>
          <p className="font-medium text-slate-700">{playerCount}명</p>
        </div>
        <div>
          <span className="text-slate-400 text-xs">최종 팟</span>
          <p className="font-[family-name:var(--font-code)] font-semibold text-indigo-600">
            {finalPotBB}bb
          </p>
        </div>
        <div>
          <span className="text-slate-400 text-xs">승자</span>
          <p className="font-medium text-emerald-600">{winners.join(', ')}</p>
        </div>
        {remainingStack != null && (
          <div className="col-span-2">
            <span className="text-slate-400 text-xs">남은 스택</span>
            <p className="font-medium text-slate-700">{remainingStack.toLocaleString()}</p>
          </div>
        )}
      </div>

      {/* Hero cards */}
      <div className="flex shrink-0 items-center gap-3 bg-white rounded-2xl p-3 shadow-sm border border-slate-100">
        <span className="text-xs font-medium text-amber-600 bg-amber-50 px-2 py-1 rounded-lg">히어로</span>
        <CardRow cards={heroCards} size="md" />
      </div>

      {/* Board */}
      {board && board.length > 0 && (
        <div className="flex shrink-0 items-center gap-3 bg-white rounded-2xl p-3 shadow-sm border border-slate-100">
          <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2 py-1 rounded-lg">보드</span>
          <CardRow cards={board} size="md" />
        </div>
      )}

      {/* Event log - flex-1 to fill remaining space */}
      <div className="flex min-h-0 flex-1 flex-col gap-2">
        <span className="shrink-0 text-xs font-medium text-slate-500">액션 로그</span>
        <LogViewer events={events} />
      </div>

      {/* Actions */}
      <div className="flex shrink-0 gap-3">
        {onDelete && (
          <Button
            variant="ghost"
            onClick={onDelete}
            className="flex-1 text-rose-500 hover:bg-rose-50"
          >
            삭제
          </Button>
        )}
        <Button variant="outline" onClick={onClose} className="flex-1">
          닫기
        </Button>
      </div>
    </div>
  );
}
