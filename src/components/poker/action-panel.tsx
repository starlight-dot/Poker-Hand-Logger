'use client';

import { Button } from '@/components/ui/button';
import { BettingControl } from './betting-control';
import { getValidActions } from '@/domain/poker/betting';
import { getSurvivors } from '@/domain/poker/position';
import type { HandState } from '@/domain/hand-state/types';
import type { ActionType, AnyPosition } from '@/domain/poker/types';
import { chipsToBB } from '@/lib/chips';

interface ActionPanelProps {
  state: HandState;
  isBettingMode: boolean;
  isAllInMode: boolean;
  onAction: (action: ActionType, amount?: number) => void;
  onAllinResponse: (response: 'fold' | 'call_cover' | 'short_allin' | 'rejam', amount?: number) => void;
  onShowdownWizard: () => void;
  setBettingMode: (on: boolean) => void;
  setAllInMode: (on: boolean) => void;
}

export function ActionPanel({
  state,
  isBettingMode,
  isAllInMode,
  onAction,
  onAllinResponse,
  onShowdownWizard,
  setBettingMode,
  setAllInMode,
}: ActionPanelProps) {
  const { currentActor, pot, currentBet, blinds, facingAllin, foldedPlayers, activePlayers, currentStreet, playerCommitments, lastRaiseSize } = state;
  const bb = blinds.bb;
  const survivors = getSurvivors(activePlayers, foldedPlayers);

  // 승자 화면: 서바이버 1명
  if (survivors.length <= 1 && !currentActor) {
    return (
      <div className="flex flex-col items-center gap-4 p-5 bg-white rounded-2xl shadow-sm border border-slate-100">
        <div className="text-center">
          <p className="font-semibold text-lg text-emerald-600">
            승리
          </p>
          <p className="mt-1 text-sm font-medium text-slate-700">
            {survivors[0] ?? '?'}
          </p>
          <p className="mt-1 text-xs text-slate-400">상대 전원 폴드</p>
          <p className="mt-3 font-[family-name:var(--font-code)] text-lg text-indigo-600">
            Pot: {chipsToBB(pot, bb)}bb ({pot})
          </p>
        </div>
      </div>
    );
  }

  if (!currentActor) return null;

  const isHero = currentActor === state.heroPosition;

  // 베팅 컨트롤 모드
  if (isBettingMode) {
    const validActions = getValidActions(state);
    const actionType = validActions.includes('raise') ? 'raise' : 'bet';
    return (
      <BettingControl
        currentBet={currentBet}
        lastRaiseSize={lastRaiseSize}
        bb={bb}
        pot={pot}
        actionType={actionType}
        onConfirm={(amount) => {
          onAction(actionType, amount);
        }}
        onCancel={() => setBettingMode(false)}
      />
    );
  }

  // 올인 금액 입력 모드
  if (isAllInMode) {
    return (
      <BettingControl
        currentBet={currentBet}
        lastRaiseSize={lastRaiseSize}
        bb={bb}
        pot={pot}
        actionType="allin"
        onConfirm={(amount) => {
          if (facingAllin) {
            // facing allin: rejam 또는 short_allin 판단
            if (amount >= currentBet) {
              onAllinResponse('rejam', amount);
            } else {
              onAllinResponse('short_allin', amount);
            }
          } else {
            onAction('allin', amount);
          }
        }}
        onCancel={() => setAllInMode(false)}
      />
    );
  }

  // Facing All-In 모드
  if (facingAllin) {
    const callAmount = Math.max(0, currentBet - (playerCommitments[currentActor] ?? 0));
    const callBB = chipsToBB(callAmount, bb);

    return (
      <div className="flex flex-col gap-3 p-4 bg-white rounded-2xl shadow-sm border border-slate-100">
        <div
          className={`flex items-center justify-center gap-3 rounded-xl border-2 py-3 ${
            isHero
              ? 'border-amber-300 bg-amber-50'
              : 'border-rose-200 bg-rose-50'
          }`}
        >
          <span
            className={`font-semibold text-xl ${
              isHero ? 'text-amber-600' : 'text-rose-500 animate-pulse'
            }`}
          >
            {currentActor}
          </span>
          {isHero && (
            <span className="rounded-lg bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-700">
              내 차례
            </span>
          )}
          <span className="rounded-lg bg-orange-100 px-3 py-1 text-sm font-semibold text-orange-600">
            올인 대응
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Button
            onClick={() => onAllinResponse('fold')}
            className="h-14 bg-slate-200 text-slate-700 text-sm hover:bg-slate-300"
          >
            Fold
          </Button>
          <Button
            onClick={() => onAllinResponse('call_cover')}
            className="h-14 bg-blue-500 text-white text-sm hover:bg-blue-600"
          >
            Call {callBB}bb
          </Button>
          <Button
            onClick={() => setBettingMode(true)}
            className="h-14 bg-rose-500 text-white text-sm hover:bg-rose-600"
          >
            레이즈
          </Button>
          <Button
            onClick={() => setAllInMode(true)}
            className="h-14 bg-gradient-to-r from-amber-400 to-orange-500 text-sm font-bold text-white"
          >
            리잼 / 숏올인
          </Button>
        </div>
      </div>
    );
  }

  // 일반 액션 모드
  const validActions = getValidActions(state);
  const callAmount = Math.max(0, currentBet - (playerCommitments[currentActor] ?? 0));
  const callBB = chipsToBB(callAmount, bb);

  return (
    <div className="flex flex-col gap-3 p-4 bg-white rounded-2xl shadow-sm border border-slate-100">
      {/* Current actor indicator */}
      <div
        className={`flex items-center justify-center gap-3 rounded-xl border-2 py-3 ${
          isHero
            ? 'border-amber-300 bg-amber-50'
            : 'border-rose-200 bg-rose-50'
        }`}
      >
        <span
          className={`font-semibold text-xl ${
            isHero ? 'text-amber-600' : 'text-rose-500 animate-pulse'
          }`}
        >
          {currentActor}
        </span>
        {isHero && (
          <span className="rounded-lg bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-700 animate-pulse">
            내 차례
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        {/* Fold */}
        <Button
          onClick={() => onAction('fold')}
          className="h-14 bg-slate-200 text-slate-700 text-sm hover:bg-slate-300"
        >
          Fold
        </Button>

        {/* Check or Call */}
        {validActions.includes('check') ? (
          <Button
            onClick={() => onAction('check')}
            className="h-14 bg-emerald-500 text-white text-sm hover:bg-emerald-600"
          >
            Check
          </Button>
        ) : validActions.includes('call') ? (
          <Button
            onClick={() => onAction('call')}
            className="h-14 bg-blue-500 text-white text-sm hover:bg-blue-600"
          >
            Call {callBB}bb
          </Button>
        ) : null}

        {/* Bet or Raise */}
        {(validActions.includes('bet') || validActions.includes('raise')) && (
          <Button
            onClick={() => setBettingMode(true)}
            className="h-14 bg-rose-500 text-white text-sm hover:bg-rose-600"
          >
            {validActions.includes('raise') ? '레이즈' : '벳'}
          </Button>
        )}

        {/* All-In */}
        <Button
          onClick={() => setAllInMode(true)}
          className="h-14 bg-gradient-to-r from-amber-400 to-orange-500 text-sm font-bold text-white"
        >
          All-In
        </Button>
      </div>

      {/* Showdown Wizard (프리플랍에서만) */}
      {currentStreet === 'preflop' && (
        <Button
          variant="outline"
          onClick={onShowdownWizard}
          className="mt-1 h-10 text-xs"
        >
          올인 & 쇼다운 (보드 직접입력)
        </Button>
      )}
    </div>
  );
}
