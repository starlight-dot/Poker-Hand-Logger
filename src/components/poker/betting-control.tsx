'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { chipsToBB, bbToChips } from '@/lib/chips';
import { getMinRaise } from '@/domain/poker/betting';
import { cn } from '@/lib/utils';

interface BettingControlProps {
  /** 현재 상태 정보 */
  currentBet: number;
  lastRaiseSize: number;
  bb: number;
  pot: number;
  /** 액션 타입: 'bet' | 'raise' | 'allin' */
  actionType: 'bet' | 'raise' | 'allin';
  /** 확인 시 칩 단위로 전달 */
  onConfirm: (chipAmount: number) => void;
  onCancel: () => void;
}

type InputMode = 'chips' | 'bb';

export function BettingControl({
  currentBet,
  lastRaiseSize,
  bb,
  pot,
  actionType,
  onConfirm,
  onCancel,
}: BettingControlProps) {
  const minAmount = actionType === 'allin'
    ? 1
    : actionType === 'bet'
      ? bb
      : getMinRaise(currentBet, lastRaiseSize, bb);

  const [mode, setMode] = useState<InputMode>('chips');
  const [input, setInput] = useState(String(minAmount));

  // 현재 입력값을 칩으로 환산
  const inputNum = Number(input) || 0;
  const chipsValue = mode === 'chips' ? inputNum : bbToChips(inputNum, bb);
  const bbValue = mode === 'bb' ? inputNum : chipsToBB(inputNum, bb);

  const presets = actionType === 'allin'
    ? []
    : [
        { label: 'Min', value: minAmount },
        { label: '2.5x', value: Math.round(bb * 2.5) },
        { label: '3x', value: bb * 3 },
        { label: '½ Pot', value: Math.round(pot / 2) },
        { label: 'Pot', value: pot },
      ].filter((p) => p.value >= minAmount);

  const handlePadPress = (key: string) => {
    if (key === 'backspace') {
      setInput((prev) => prev.length <= 1 ? '0' : prev.slice(0, -1));
    } else if (key === '.') {
      if (mode === 'chips') return; // 칩 모드에서는 소수점 불필요
      if (input.includes('.')) return;
      setInput((prev) => prev + '.');
    } else if (key === 'C') {
      setInput('0');
    } else {
      // 숫자
      setInput((prev) => prev === '0' ? key : prev + key);
    }
  };

  const handlePreset = (chipValue: number) => {
    if (mode === 'chips') {
      setInput(String(chipValue));
    } else {
      setInput(String(chipsToBB(chipValue, bb)));
    }
  };

  const handleModeSwitch = (newMode: InputMode) => {
    if (newMode === mode) return;
    // 모드 전환 시 현재 값 유지하며 변환
    if (newMode === 'bb') {
      setInput(String(chipsToBB(inputNum, bb)));
    } else {
      setInput(String(bbToChips(inputNum, bb)));
    }
    setMode(newMode);
  };

  const handleSubmit = () => {
    if (chipsValue < 1) return;
    onConfirm(chipsValue);
  };

  // 키보드 입력 지원
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key >= '0' && e.key <= '9') {
      handlePadPress(e.key);
    } else if (e.key === 'Backspace') {
      handlePadPress('backspace');
    } else if (e.key === '.' || e.key === ',') {
      handlePadPress('.');
    } else if (e.key === 'Escape') {
      onCancel();
    } else if (e.key === 'Enter') {
      handleSubmit();
    }
  }, [input, mode, chipsValue]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const PAD_KEYS = [
    ['1', '2', '3'],
    ['4', '5', '6'],
    ['7', '8', '9'],
    [mode === 'bb' ? '.' : 'C', '0', 'backspace'],
  ];

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
      {/* Header: action type + mode toggle */}
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-slate-700">
          {actionType === 'bet' ? '벳' : actionType === 'raise' ? '레이즈' : '올인'}
        </span>
        <div className="flex rounded-xl bg-slate-100 p-1">
          <button
            onClick={() => handleModeSwitch('chips')}
            className={cn(
              'rounded-lg px-4 py-1.5 text-xs font-bold transition-all',
              mode === 'chips'
                ? 'bg-white text-slate-800 shadow-sm'
                : 'text-slate-400 hover:text-slate-600',
            )}
          >
            칩
          </button>
          <button
            onClick={() => handleModeSwitch('bb')}
            className={cn(
              'rounded-lg px-4 py-1.5 text-xs font-bold transition-all',
              mode === 'bb'
                ? 'bg-white text-slate-800 shadow-sm'
                : 'text-slate-400 hover:text-slate-600',
            )}
          >
            BB
          </button>
        </div>
      </div>

      {/* Display */}
      <div className="flex flex-col items-center rounded-xl bg-indigo-50 border border-indigo-100 py-4">
        <span className="font-[family-name:var(--font-code)] text-2xl font-bold text-indigo-600">
          {mode === 'chips' ? input : `${input}bb`}
        </span>
        <span className="mt-1 font-[family-name:var(--font-code)] text-xs text-indigo-400">
          {mode === 'chips'
            ? `${bbValue}bb`
            : `${chipsValue} 칩`}
        </span>
      </div>

      {/* Presets */}
      {presets.length > 0 && (
        <div className="flex gap-2">
          {presets.map((p) => (
            <button
              key={p.label}
              onClick={() => handlePreset(p.value)}
              className="flex h-9 flex-1 items-center justify-center rounded-xl bg-slate-100 text-[11px] font-medium text-slate-500 hover:bg-slate-200 hover:text-slate-700 active:scale-95 transition-all"
            >
              {p.label}
            </button>
          ))}
        </div>
      )}

      {/* Numpad */}
      <div className="grid grid-cols-3 gap-2">
        {PAD_KEYS.flat().map((key) => (
          <button
            key={key}
            onClick={() => handlePadPress(key)}
            className={cn(
              'flex h-12 items-center justify-center rounded-xl text-base font-bold transition-all active:scale-95',
              key === 'backspace'
                ? 'bg-rose-100 text-rose-500 hover:bg-rose-200'
                : key === 'C'
                  ? 'bg-amber-100 text-amber-600 hover:bg-amber-200'
                  : key === '.'
                    ? 'bg-slate-100 text-slate-400 hover:bg-slate-200'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200',
            )}
          >
            {key === 'backspace' ? (
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M7 4L2 10L7 16H18V4H7Z" />
                <path d="M11 8L15 12M15 8L11 12" />
              </svg>
            ) : key === 'C' ? (
              'AC'
            ) : (
              key
            )}
          </button>
        ))}
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        <Button variant="ghost" onClick={onCancel} className="flex-1">
          취소
        </Button>
        <Button
          onClick={handleSubmit}
          className={cn(
            'flex-1 text-sm',
            actionType === 'allin'
              ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-white font-bold'
              : 'bg-rose-500 text-white hover:bg-rose-600',
          )}
          disabled={chipsValue < 1}
        >
          {actionType === 'allin'
            ? `ALL-IN ${chipsValue}`
            : `확인 ${chipsValue}`}
        </Button>
      </div>
    </div>
  );
}
