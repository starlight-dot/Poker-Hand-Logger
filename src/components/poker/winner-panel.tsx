'use client';

import { Button } from '@/components/ui/button';
import { CardRow } from './card-display';
import type { HandState } from '@/domain/hand-state/types';
import { chipsToBB } from '@/lib/chips';
import { getSurvivors } from '@/domain/poker/position';

interface WinnerPanelProps {
  state: HandState;
  onSaveAndNext: () => void;
  onSaveAndEnd: () => void;
}

export function WinnerPanel({ state, onSaveAndNext, onSaveAndEnd }: WinnerPanelProps) {
  const { winners, pot, blinds, board, heroCards, heroPosition, foldedPlayers, activePlayers, showdownHands, winningHandDesc } = state;
  const bb = blinds.bb;
  const potBB = chipsToBB(pot, bb);
  const survivors = getSurvivors(activePlayers, foldedPlayers);

  // 승자가 없으면 서바이버가 승자
  const actualWinners = winners.length > 0 ? winners : survivors.length === 1 ? survivors : [];
  const isChop = actualWinners.length > 1;
  const isFoldOut = survivors.length <= 1 && Object.keys(showdownHands).length === 0;

  return (
    <div className="flex flex-col items-center gap-5 p-5 bg-white rounded-2xl shadow-sm border border-slate-100">
      {/* Trophy / Winner title */}
      <div className="text-center">
        <p className="font-semibold text-lg text-emerald-600 animate-pulse">
          {isChop ? '찹' : '승자'}
        </p>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
          {actualWinners.map((w) => (
            <span
              key={w}
              className="rounded-xl bg-emerald-50 px-4 py-1.5 text-sm font-bold text-emerald-600 border border-emerald-100"
            >
              {w}
              {w === heroPosition ? ' (히어로)' : ''}
            </span>
          ))}
        </div>
      </div>

      {/* Winning hand description */}
      {winningHandDesc && (
        <p className="text-xs text-slate-500">{winningHandDesc}</p>
      )}
      {isFoldOut && (
        <p className="text-xs text-slate-400">상대 전원 폴드</p>
      )}

      {/* Pot amount */}
      <div className="text-center bg-indigo-50 rounded-xl px-6 py-3 border border-indigo-100">
        <span className="font-[family-name:var(--font-code)] text-2xl font-bold text-indigo-600">
          {potBB}bb
        </span>
        <span className="ml-2 font-[family-name:var(--font-code)] text-sm text-indigo-400">
          ({pot})
        </span>
      </div>

      {/* Board */}
      {board.length > 0 && (
        <div className="flex flex-col items-center gap-1.5">
          <span className="text-[10px] font-medium text-slate-400">보드</span>
          <CardRow cards={board} size="md" />
        </div>
      )}

      {/* Showdown hands */}
      {Object.keys(showdownHands).length > 0 && (
        <div className="flex flex-col gap-1.5 bg-slate-50 rounded-xl p-3 border border-slate-100">
          {Object.entries(showdownHands).map(([pos, hand]) => (
            <div key={pos} className="flex items-center gap-2">
              <span className="w-12 text-right text-xs font-medium text-slate-500">{pos}</span>
              {hand !== 'muck' ? (
                <CardRow cards={hand} size="sm" />
              ) : (
                <span className="text-xs text-slate-400">머크</span>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Hero cards (if not in showdown hands) */}
      {heroCards && !(heroPosition in showdownHands) && (
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-medium text-amber-600 bg-amber-50 px-2 py-0.5 rounded-md">히어로</span>
          <CardRow cards={heroCards} size="sm" />
        </div>
      )}

      {/* Actions */}
      <div className="flex w-full gap-3 mt-2">
        <Button
          onClick={onSaveAndNext}
          className="h-12 flex-1 text-sm"
        >
          저장 & 다음 핸드
        </Button>
        <Button
          variant="outline"
          onClick={onSaveAndEnd}
          className="h-12 flex-1 text-sm"
        >
          저장 & 종료
        </Button>
      </div>
    </div>
  );
}
