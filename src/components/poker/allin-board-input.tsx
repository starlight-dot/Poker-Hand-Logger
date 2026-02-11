'use client';

import { CardPicker } from './card-picker';
import { CardRow } from './card-display';
import type { HandState } from '@/domain/hand-state/types';
import type { Card } from '@/domain/poker/types';

interface AllinBoardInputProps {
  state: HandState;
  onSubmitBoard: (board: Card[]) => void;
}

export function AllinBoardInput({ state, onSubmitBoard }: AllinBoardInputProps) {
  const { board, heroCards } = state;
  const existingBoardLen = board.length;
  const remainingCards = 5 - existingBoardLen;

  // 이미 사용된 카드
  const usedCards: Card[] = [
    ...board,
    ...(heroCards ?? []),
    ...Object.values(state.showdownHands)
      .filter((v): v is [Card, Card] => v !== 'muck')
      .flat(),
  ];

  return (
    <div className="flex flex-col gap-3 p-4 bg-white rounded-2xl shadow-sm border border-slate-100">
      <div className="text-center">
        <span className="font-semibold text-sm text-orange-600 bg-orange-50 px-3 py-1 rounded-lg">
          올인 런아웃
        </span>
        <p className="mt-2 text-xs text-slate-400">
          보드 5장을 입력하세요
        </p>
      </div>

      {/* 기존 보드 카드 표시 */}
      {existingBoardLen > 0 && (
        <div className="flex items-center justify-center gap-2 bg-slate-50 rounded-xl py-2 border border-slate-100">
          <span className="text-[10px] text-slate-400">현재:</span>
          <CardRow cards={board} size="md" />
        </div>
      )}

      <CardPicker
        selected={[]}
        requiredCount={remainingCards}
        usedCards={usedCards}
        label={`보드 카드 ${remainingCards}장 선택`}
        onConfirm={(cards) => {
          const fullBoard = [...board, ...cards];
          onSubmitBoard(fullBoard as Card[]);
        }}
      />
    </div>
  );
}
