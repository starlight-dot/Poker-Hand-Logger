'use client';

import { useRef, useEffect } from 'react';
import type { HandEvent, ActionEvent, StreetEvent, HandStartEvent, HoleCardsEvent, PotAwardedEvent, ShowdownEvent } from '@/domain/poker/types';
import { cn } from '@/lib/utils';

interface LogViewerProps {
  events: HandEvent[];
  className?: string;
}

/** 숫자에 천단위 콤마 추가 */
function formatChips(chips: number): string {
  return chips.toLocaleString('en-US');
}

/** BB 단위를 소수점 1자리로 포맷 */
function formatBB(bb: number): string {
  return bb % 1 === 0 ? String(bb) : bb.toFixed(1);
}

// 액션 타입별 스타일
const ACTION_STYLES: Record<string, { bg: string; text: string; label: string }> = {
  fold: { bg: 'bg-slate-100', text: 'text-slate-500', label: 'FOLD' },
  check: { bg: 'bg-emerald-50', text: 'text-emerald-600', label: 'CHECK' },
  call: { bg: 'bg-blue-50', text: 'text-blue-600', label: 'CALL' },
  bet: { bg: 'bg-rose-50', text: 'text-rose-600', label: 'BET' },
  raise: { bg: 'bg-rose-50', text: 'text-rose-600', label: 'RAISE' },
  allin: { bg: 'bg-orange-50', text: 'text-orange-600', label: 'ALL-IN' },
};

function EventCard({ event }: { event: HandEvent }) {
  switch (event.type) {
    case 'hand_start': {
      const e = event as HandStartEvent;
      return (
        <div className="flex items-center gap-2 py-1.5 text-slate-400 text-[10px]">
          <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
          <span>Blinds {formatChips(e.blinds.sb)}/{formatChips(e.blinds.bb)}</span>
          {e.blinds.ante > 0 && <span className="text-slate-300">ante {formatChips(e.blinds.ante)}</span>}
        </div>
      );
    }

    case 'hole_cards': {
      const e = event as HoleCardsEvent;
      return (
        <div className="flex items-center gap-2 py-1.5">
          <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-700 text-[10px] font-semibold">
            HERO
          </span>
          <span className="font-mono text-xs font-bold text-slate-700">
            {e.cards.join(' ')}
          </span>
        </div>
      );
    }

    case 'street': {
      const e = event as StreetEvent;
      const streetColors: Record<string, string> = {
        flop: 'from-emerald-500 to-teal-500',
        turn: 'from-blue-500 to-indigo-500',
        river: 'from-violet-500 to-purple-500',
      };
      return (
        <div className="my-2 flex items-center gap-3">
          <div className={cn(
            'px-3 py-1 rounded-full text-[10px] font-bold text-white bg-gradient-to-r',
            streetColors[e.street] ?? 'from-slate-500 to-slate-600'
          )}>
            {e.street.toUpperCase()}
          </div>
          <div className="flex gap-1">
            {e.cards.map((card, i) => (
              <span key={i} className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[11px] font-mono font-bold text-slate-700 shadow-sm">
                {card}
              </span>
            ))}
          </div>
          <div className="flex-1 h-px bg-gradient-to-r from-slate-200 to-transparent" />
        </div>
      );
    }

    case 'action': {
      const e = event as ActionEvent;
      const style = ACTION_STYLES[e.action] ?? ACTION_STYLES.fold;

      // 올인 서브타입 처리
      let actionLabel = style.label;
      if (e.action === 'allin') {
        if (e.allinSubtype === 'rejam') actionLabel = 'RE-JAM';
        else if (e.allinSubtype === 'short_call') actionLabel = 'SHORT';
      }

      const showAmount = e.action !== 'fold' && e.action !== 'check';

      return (
        <div className="flex items-center gap-2 py-1.5">
          {/* Player */}
          <span className="w-10 text-right text-[11px] font-semibold text-slate-600 shrink-0">
            {e.player}
          </span>

          {/* Action badge */}
          <span className={cn(
            'px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0',
            style.bg, style.text
          )}>
            {actionLabel}
          </span>

          {/* Amount */}
          {showAmount && (
            <span className="font-mono text-[11px] text-slate-600">
              <span className="font-semibold">{formatBB(e.amountBB ?? 0)}</span>
              <span className="text-slate-400">bb</span>
            </span>
          )}

          {/* Spacer */}
          <span className="flex-1" />

          {/* Pot after */}
          <span className="font-mono text-[10px] text-slate-400">
            <span className="text-slate-300">pot</span> {formatBB(e.potAfterBB ?? 0)}
          </span>
        </div>
      );
    }

    case 'showdown': {
      const e = event as ShowdownEvent;
      const hands = Object.entries(e.hands).filter(([, info]) => info.cards);
      return (
        <div className="my-3 rounded-2xl bg-gradient-to-br from-violet-50 to-purple-50 border border-violet-200 overflow-hidden">
          {/* Header */}
          <div className="px-4 py-2 bg-gradient-to-r from-violet-500 to-purple-500">
            <div className="flex items-center gap-2">
              <span className="text-base">🃏</span>
              <span className="text-xs font-bold text-white tracking-wide">SHOWDOWN</span>
            </div>
          </div>

          {/* Hands */}
          <div className="p-3 space-y-2">
            {hands.map(([pos, info]) => (
              <div key={pos} className="flex items-center justify-between bg-white/70 rounded-xl px-3 py-2">
                <div className="flex items-center gap-3">
                  {/* Position badge */}
                  <span className="w-12 text-center px-2 py-1 rounded-lg bg-violet-100 text-violet-700 text-[11px] font-bold">
                    {pos}
                  </span>
                  {/* Cards */}
                  <div className="flex gap-1">
                    {(info.cards as string[]).map((card, i) => (
                      <span key={i} className="px-2 py-1 rounded-lg bg-white border border-slate-200 text-xs font-mono font-bold text-slate-800 shadow-sm">
                        {card}
                      </span>
                    ))}
                  </div>
                </div>
                {/* Hand rank */}
                {info.handRank && (
                  <span className="text-[10px] font-medium text-violet-500 bg-violet-100 px-2 py-1 rounded-md">
                    {info.handRank}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      );
    }

    case 'pot_awarded': {
      const e = event as PotAwardedEvent;
      return (
        <div className="my-3 rounded-2xl bg-gradient-to-br from-amber-50 via-yellow-50 to-emerald-50 border border-amber-200 overflow-hidden">
          {/* Header */}
          <div className="px-4 py-2 bg-gradient-to-r from-amber-400 via-yellow-400 to-emerald-400">
            <div className="flex items-center gap-2">
              <span className="text-xl">🏆</span>
              <span className="text-sm font-bold text-white drop-shadow">
                {e.isChop ? 'CHOP!' : 'WINNER!'}
              </span>
            </div>
          </div>

          {/* Content */}
          <div className="p-4">
            <div className="flex items-center justify-between">
              {/* Winners */}
              <div className="flex flex-wrap gap-2">
                {e.winners.map((winner) => (
                  <div key={winner} className="flex items-center gap-2 bg-white rounded-xl px-3 py-2 shadow-sm border border-emerald-100">
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                    <span className="text-sm font-bold text-emerald-700">{winner}</span>
                  </div>
                ))}
              </div>

              {/* Pot amount */}
              <div className="text-right bg-white rounded-xl px-4 py-2 shadow-sm border border-amber-100">
                <div className="font-mono text-xl font-bold text-amber-600">
                  {formatBB(e.amountBB)}bb
                </div>
                <div className="text-[10px] text-slate-400">
                  {formatChips(e.amount)} chips
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    default:
      return (
        <div className="py-1 text-[10px] text-slate-400">
          {JSON.stringify(event)}
        </div>
      );
  }
}

export function LogViewer({ events, className }: LogViewerProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [events.length]);

  if (events.length === 0) return null;

  return (
    <div
      ref={scrollRef}
      className={cn(
        'min-h-0 flex-1 overflow-y-auto rounded-2xl bg-white border border-slate-100 px-4 py-3 shadow-sm',
        className,
      )}
    >
      {events.map((event, i) => (
        <EventCard key={i} event={event} />
      ))}
    </div>
  );
}
