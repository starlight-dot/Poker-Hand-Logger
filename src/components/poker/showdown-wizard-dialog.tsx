'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import type { HandState } from '@/domain/hand-state/types';
import type { AnyPosition } from '@/domain/poker/types';
import { getSurvivors } from '@/domain/poker/position';

interface ShowdownWizardDialogProps {
  state: HandState;
  onConfirm: (aggressor: AnyPosition, caller: AnyPosition, effectiveStack?: number) => void;
  onCancel: () => void;
}

export function ShowdownWizardDialog({ state, onConfirm, onCancel }: ShowdownWizardDialogProps) {
  const survivors = getSurvivors(state.activePlayers, state.foldedPlayers);
  const [aggressor, setAggressor] = useState<AnyPosition | null>(
    state.lastAggressor ?? null,
  );
  const [caller, setCaller] = useState<AnyPosition | null>(null);
  const [stack, setStack] = useState('');

  const canConfirm = aggressor && caller && aggressor !== caller;

  return (
    <div className="flex flex-col gap-4 p-4 bg-white rounded-2xl shadow-sm border border-slate-100">
      <div className="text-center">
        <span className="font-semibold text-sm text-orange-600 bg-orange-50 px-3 py-1 rounded-lg">
          올인 & 쇼다운
        </span>
        <p className="mt-2 text-xs text-slate-400">
          프리플랍 올인 & 콜 빠른 기록
        </p>
      </div>

      {/* Aggressor selection */}
      <div className="flex flex-col gap-2">
        <label className="text-xs font-medium text-slate-500">어그레서 (올인)</label>
        <div className="flex flex-wrap gap-2">
          {survivors.map((pos) => (
            <button
              key={pos}
              onClick={() => setAggressor(pos)}
              className={`flex h-11 min-w-[56px] items-center justify-center rounded-xl px-3 text-xs font-bold transition-all ${
                aggressor === pos
                  ? 'bg-amber-400 text-amber-900 shadow-sm'
                  : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
              }`}
            >
              {pos}
            </button>
          ))}
        </div>
      </div>

      {/* Caller selection */}
      <div className="flex flex-col gap-2">
        <label className="text-xs font-medium text-slate-500">콜러</label>
        <div className="flex flex-wrap gap-2">
          {survivors
            .filter((p) => p !== aggressor)
            .map((pos) => (
              <button
                key={pos}
                onClick={() => setCaller(pos)}
                className={`flex h-11 min-w-[56px] items-center justify-center rounded-xl px-3 text-xs font-bold transition-all ${
                  caller === pos
                    ? 'bg-blue-500 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                }`}
              >
                {pos}
              </button>
            ))}
        </div>
      </div>

      {/* Effective stack (optional) */}
      <div className="flex flex-col gap-2">
        <label className="text-xs font-medium text-slate-500">
          이펙티브 스택 (선택)
        </label>
        <input
          type="number"
          value={stack}
          onChange={(e) => setStack(e.target.value)}
          placeholder="비워두면 자동"
          className="h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-center font-[family-name:var(--font-code)] text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400"
        />
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        <Button variant="ghost" onClick={onCancel} className="flex-1">
          취소
        </Button>
        <Button
          onClick={() => {
            if (aggressor && caller) {
              onConfirm(aggressor, caller, stack ? Number(stack) : undefined);
            }
          }}
          disabled={!canConfirm}
          className="flex-1 bg-orange-500 text-white hover:bg-orange-600"
        >
          확인
        </Button>
      </div>
    </div>
  );
}
