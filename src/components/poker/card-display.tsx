'use client';

import type { Card as CardType, Suit } from '@/domain/poker/types';
import { SUIT_SYMBOLS } from '@/domain/poker/constants';
import { cn } from '@/lib/utils';

const SUIT_CLASS: Record<Suit, string> = {
  s: 'text-slate-900',
  h: 'text-red-500',
  d: 'text-blue-500',
  c: 'text-green-500',
};

interface CardDisplayProps {
  card: CardType;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function CardDisplay({ card, size = 'md', className }: CardDisplayProps) {
  const rank = card[0];
  const suit = card[1] as Suit;

  return (
    <span
      className={cn(
        'inline-flex items-center justify-center rounded-lg bg-white font-[family-name:var(--font-code)] font-bold shadow-sm border border-slate-200',
        SUIT_CLASS[suit],
        size === 'sm' && 'h-6 min-w-[22px] px-1 text-xs',
        size === 'md' && 'h-8 min-w-[30px] px-1.5 text-sm',
        size === 'lg' && 'h-10 min-w-[38px] px-2 text-base',
        className,
      )}
    >
      {rank}{SUIT_SYMBOLS[suit]}
    </span>
  );
}

interface CardRowProps {
  cards: CardType[];
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function CardRow({ cards, size = 'md', className }: CardRowProps) {
  return (
    <div className={cn('flex items-center gap-1', className)}>
      {cards.map((card, i) => (
        <CardDisplay key={`${card}-${i}`} card={card} size={size} />
      ))}
    </div>
  );
}
