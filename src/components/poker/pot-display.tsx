'use client';

import type { HandState } from '@/domain/hand-state/types';
import { chipsToBB } from '@/lib/chips';
import { CardRow } from './card-display';
import { STREET_LABELS } from '@/domain/poker/constants';

interface PotDisplayProps {
  state: HandState;
}

export function PotDisplay({ state }: PotDisplayProps) {
  const { pot, blinds, board, currentStreet, phase, heroCards, heroPosition, currentActor } = state;
  const bb = blinds.bb;
  const potBB = chipsToBB(pot, bb);

  const isHeroActing = currentActor != null && currentActor === heroPosition;

  return (
    <div className="flex flex-col gap-3 px-4 py-4 bg-white rounded-2xl shadow-sm border border-slate-100">
      {/* Phase + Pot row */}
      <div className="flex items-center justify-between">
        <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-[10px] font-bold uppercase text-slate-500">
          {phase === 'complete'
            ? '완료'
            : phase === 'showdown'
              ? '쇼다운'
              : phase === 'allin_runout'
                ? '올인 런아웃'
                : STREET_LABELS[currentStreet] ?? currentStreet}
        </span>
        <div className="text-right">
          <span className="font-[family-name:var(--font-code)] text-lg font-bold text-indigo-600">
            {potBB}bb
          </span>
          <span className="ml-1.5 font-[family-name:var(--font-code)] text-xs text-slate-400">
            ({pot})
          </span>
        </div>
      </div>

      {/* Current actor banner */}
      {currentActor && (
        <div
          className={`flex items-center justify-center gap-2 rounded-xl py-2.5 ${
            isHeroActing
              ? 'border border-amber-200 bg-amber-50'
              : 'border border-rose-200 bg-rose-50'
          }`}
        >
          <span className="text-xs text-slate-400">액션:</span>
          <span
            className={`font-semibold text-lg ${
              isHeroActing ? 'text-amber-600' : 'text-rose-500'
            }`}
          >
            {currentActor}
          </span>
          {isHeroActing && (
            <span className="rounded-lg bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700">
              내 차례
            </span>
          )}
        </div>
      )}

      {/* Board cards */}
      {board.length > 0 && (
        <div className="flex items-center justify-center gap-1 rounded-xl bg-slate-50 border border-slate-100 py-3">
          <CardRow cards={board} size="lg" />
        </div>
      )}

      {/* Hero cards */}
      {heroCards && (
        <div className="flex items-center justify-center gap-2">
          <span className="text-[10px] font-medium text-amber-600 bg-amber-50 px-2 py-0.5 rounded-md">히어로</span>
          <CardRow cards={heroCards} size="md" />
        </div>
      )}
    </div>
  );
}
