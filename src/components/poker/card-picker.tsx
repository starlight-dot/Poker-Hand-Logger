'use client';

import { useState } from 'react';
import type { Card as CardType, Rank, Suit } from '@/domain/poker/types';
import { RANKS, SUITS, SUIT_SYMBOLS } from '@/domain/poker/constants';
import { Button } from '@/components/ui/button';
import { CardRow } from './card-display';
import { cn } from '@/lib/utils';

const SUIT_BG: Record<Suit, string> = {
  s: 'bg-slate-600 text-white',
  h: 'bg-rose-500 text-white',
  d: 'bg-blue-500 text-white',
  c: 'bg-emerald-500 text-white',
};

const SUIT_HEADER: Record<Suit, string> = {
  s: 'bg-slate-700 text-white',
  h: 'bg-rose-600 text-white',
  d: 'bg-blue-600 text-white',
  c: 'bg-emerald-600 text-white',
};

const SUIT_BG_DISABLED = 'bg-slate-100 text-slate-300';

interface CardPickerProps {
  /** 현재 선택된 카드 */
  selected: CardType[];
  /** 필요한 카드 수 */
  requiredCount: number;
  /** 이미 사용된(선택 불가) 카드 */
  usedCards: CardType[];
  /** 확인 콜백 */
  onConfirm: (cards: CardType[]) => void;
  /** 레이블 */
  label: string;
}

export function CardPicker({ selected, requiredCount, usedCards, onConfirm, label }: CardPickerProps) {
  const [picking, setPicking] = useState<CardType[]>([...selected]);

  const isUsed = (card: CardType) => usedCards.includes(card);
  const isPicked = (card: CardType) => picking.includes(card);

  const toggleCard = (card: CardType) => {
    if (isUsed(card)) return;

    if (isPicked(card)) {
      setPicking(picking.filter((c) => c !== card));
    } else {
      if (picking.length >= requiredCount) {
        // 자동 교체: 마지막 카드를 새 카드로
        setPicking([...picking.slice(0, -1), card]);
      } else {
        setPicking([...picking, card]);
      }
    }
  };

  const canConfirm = picking.length === requiredCount;

  return (
    <div className="flex flex-col gap-3 p-4 bg-white rounded-2xl shadow-sm border border-slate-100">
      {/* Header: label + selected cards */}
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{label}</span>
        <div className="flex items-center gap-2">
          {picking.length > 0 && <CardRow cards={picking} size="md" />}
          <span className="font-[family-name:var(--font-code)] text-xs text-slate-400">
            {picking.length}/{requiredCount}
          </span>
        </div>
      </div>

      {/* Card grid: 4 suits × 13 ranks */}
      <div className="flex flex-col gap-1">
        {SUITS.map((suit) => (
          <div key={suit} className="flex gap-0.5">
            {/* Suit header */}
            <div className={cn(
              'flex h-9 w-9 shrink-0 items-center justify-center rounded text-base',
              SUIT_HEADER[suit],
            )}>
              {SUIT_SYMBOLS[suit]}
            </div>
            {RANKS.map((rank) => {
              const card = `${rank}${suit}` as CardType;
              const used = isUsed(card);
              const picked = isPicked(card);

              return (
                <button
                  key={card}
                  onClick={() => toggleCard(card)}
                  disabled={used}
                  className={cn(
                    'flex h-9 flex-1 items-center justify-center rounded-lg text-[10px] font-bold transition-all',
                    used
                      ? SUIT_BG_DISABLED
                      : picked
                        ? 'ring-2 ring-amber-400 ring-offset-1 scale-95 ' + SUIT_BG[suit]
                        : SUIT_BG[suit] + ' active:scale-90 hover:opacity-90',
                  )}
                >
                  {rank}{SUIT_SYMBOLS[suit]}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        <Button
          variant="ghost"
          onClick={() => setPicking([])}
          className="flex-1"
          disabled={picking.length === 0}
        >
          초기화
        </Button>
        <Button
          onClick={() => onConfirm(picking)}
          className="flex-1"
          disabled={!canConfirm}
        >
          확인
        </Button>
      </div>
    </div>
  );
}
