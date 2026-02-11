'use client';

import { CardRow } from '@/components/poker/card-display';
import { Badge } from '@/components/ui/badge';
import type { Card } from '@/domain/poker/types';
import { cn } from '@/lib/utils';

interface HandHistoryCardProps {
  handNumber: number;
  heroPosition: string;
  heroCards: [Card, Card];
  board: Card[] | null;
  result: 'win' | 'lose' | 'chop' | 'fold';
  finalPot: number;
  finalPotBB: number;
  winners: string[];
  playerCount: number;
  isSelected?: boolean;
  onClick?: () => void;
  onDelete?: () => void;
}

const RESULT_STYLE: Record<string, { label: string; className: string }> = {
  win: { label: '승', className: 'bg-emerald-100 text-emerald-600' },
  lose: { label: '패', className: 'bg-rose-100 text-rose-500' },
  chop: { label: '찹', className: 'bg-violet-100 text-violet-600' },
  fold: { label: '폴드', className: 'bg-slate-100 text-slate-400' },
};

export function HandHistoryCard({
  handNumber,
  heroPosition,
  heroCards,
  board,
  result,
  finalPot,
  finalPotBB,
  winners,
  playerCount,
  isSelected,
  onClick,
  onDelete,
}: HandHistoryCardProps) {
  const r = RESULT_STYLE[result] ?? RESULT_STYLE.fold;

  return (
    <div
      onClick={onClick}
      className={cn(
        'flex flex-col gap-2.5 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm transition-all',
        onClick && 'cursor-pointer hover:shadow-md hover:border-slate-200 active:scale-[0.99]',
        isSelected && 'ring-2 ring-indigo-400/50 border-indigo-200',
      )}
    >
      {/* Top row: Hand # + result badge + pot */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="font-[family-name:var(--font-code)] text-xs font-bold text-slate-700">
            #{handNumber}
          </span>
          <span className={cn('rounded-lg px-2 py-0.5 text-[10px] font-bold', r.className)}>
            {r.label}
          </span>
          <Badge variant="outline" className="text-[10px]">
            {heroPosition}
          </Badge>
          <span className="text-[10px] text-slate-400">
            {playerCount}명
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-[family-name:var(--font-code)] text-sm font-bold text-indigo-600">
            {finalPotBB}bb
          </span>
          {onDelete && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-500 transition-colors"
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M3 3L11 11M3 11L11 3" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Middle row: Hero cards + board */}
      <div className="flex items-center gap-3">
        <CardRow cards={heroCards} size="sm" />
        {board && board.length > 0 && (
          <>
            <span className="text-[10px] text-slate-300">|</span>
            <CardRow cards={board} size="sm" />
          </>
        )}
      </div>

      {/* Bottom row: Winner */}
      {result !== 'fold' && winners.length > 0 && (
        <div className="text-[10px] text-slate-400">
          {winners.join(', ')} 승리 · {finalPot.toLocaleString()}
        </div>
      )}
    </div>
  );
}
