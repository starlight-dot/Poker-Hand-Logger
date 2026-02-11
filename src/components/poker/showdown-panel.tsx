'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { CardPicker } from './card-picker';
import { CardRow } from './card-display';
import type { HandState } from '@/domain/hand-state/types';
import type { AnyPosition, Card } from '@/domain/poker/types';
import { getSurvivors } from '@/domain/poker/position';
import { determineWinner } from '@/domain/poker/hand-evaluator';

interface ShowdownPanelProps {
  state: HandState;
  onSetShowdownHand: (player: AnyPosition, cards: [Card, Card] | 'muck') => void;
  onFinalize: (winners: AnyPosition[], isChop: boolean) => void;
}

export function ShowdownPanel({ state, onSetShowdownHand, onFinalize }: ShowdownPanelProps) {
  const { showdownHands, board, heroPosition, heroCards, foldedPlayers, activePlayers, allinPlayers } = state;
  const survivors = getSurvivors(activePlayers, foldedPlayers);
  const [pickingFor, setPickingFor] = useState<AnyPosition | null>(null);

  // 이미 사용된 카드 (보드 + 히어로 카드 + 쇼다운 핸드)
  const usedCards: Card[] = [
    ...board,
    ...(heroCards ?? []),
    ...Object.values(showdownHands)
      .filter((v): v is [Card, Card] => v !== 'muck')
      .flat(),
  ];

  // 카드 입력이 필요한 플레이어 (생존자 중 showdownHands에 없는)
  const playersNeedingCards = survivors.filter(
    (p) => !(p in showdownHands),
  );

  // 모든 생존자가 카드를 보여주거나 머크했는지
  const allHandsSet = playersNeedingCards.length === 0;

  // 카드를 보유한 (머크 아닌) 플레이어
  const playersWithCards = survivors.filter(
    (p) => showdownHands[p] && showdownHands[p] !== 'muck',
  );

  // 카드 피커 모드
  if (pickingFor) {
    // 히어로 카드는 이미 usedCards에 포함되어 있으므로, 해당 플레이어 기존 카드 제외 필요
    const playerExisting = showdownHands[pickingFor];
    const existingCards: Card[] = playerExisting && playerExisting !== 'muck' ? [...playerExisting] : [];
    const usedForPicker = usedCards.filter((c) => !existingCards.includes(c));

    return (
      <CardPicker
        selected={existingCards as Card[]}
        requiredCount={2}
        usedCards={usedForPicker}
        label={`${pickingFor} 핸드`}
        onConfirm={(cards) => {
          onSetShowdownHand(pickingFor, cards as [Card, Card]);
          setPickingFor(null);
        }}
      />
    );
  }

  return (
    <div className="flex flex-col gap-3 p-4 bg-white rounded-2xl shadow-sm border border-slate-100">
      <div className="text-center">
        <span className="font-semibold text-sm text-violet-600 bg-violet-50 px-3 py-1 rounded-lg">
          쇼다운
        </span>
      </div>

      {/* 생존 플레이어 목록 */}
      <div className="flex flex-col gap-2">
        {survivors.map((player) => {
          const hand = showdownHands[player];
          const isHero = player === heroPosition;
          const isAllin = allinPlayers.includes(player);

          return (
            <div
              key={player}
              className="flex items-center justify-between rounded-xl bg-slate-50 border border-slate-100 px-3 py-2.5"
            >
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-700">
                  {player}
                </span>
                {isHero && (
                  <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-700">
                    히어로
                  </span>
                )}
                {isAllin && (
                  <span className="rounded-md bg-orange-100 px-1.5 py-0.5 text-[10px] font-medium text-orange-600">
                    All-In
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {hand && hand !== 'muck' ? (
                  <CardRow cards={hand} size="sm" />
                ) : hand === 'muck' ? (
                  <span className="text-xs text-slate-400">머크</span>
                ) : null}

                {!hand && (
                  <div className="flex gap-1">
                    <Button
                      size="sm"
                      onClick={() => setPickingFor(player)}
                      className="h-8 bg-blue-500 text-white px-3 text-xs hover:bg-blue-600"
                    >
                      카드공개
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => onSetShowdownHand(player, 'muck')}
                      className="h-8 bg-slate-200 text-slate-600 px-3 text-xs hover:bg-slate-300"
                    >
                      머크
                    </Button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* 승자 판정 버튼 */}
      {allHandsSet && (
        <div className="flex flex-col gap-3">
          {/* 자동 판정 (카드 2명 이상 공개 + 보드 있음) */}
          {playersWithCards.length >= 2 && board.length >= 3 && (
            <Button
              onClick={() => {
                const result = determineWinner(showdownHands, board);
                if (result.winners.length > 0) {
                  onFinalize(result.winners, result.isChop);
                }
              }}
              className="h-12 bg-indigo-500 text-white text-sm font-bold hover:bg-indigo-600"
            >
              자동 판정
            </Button>
          )}

          {/* 수동 승자 선택 */}
          <div className="text-center text-xs text-slate-400">
            수동 선택
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {playersWithCards.map((player) => (
              <Button
                key={player}
                onClick={() => onFinalize([player], false)}
                className="h-10 bg-emerald-500 text-white px-4 text-xs hover:bg-emerald-600"
              >
                {player} 승리
              </Button>
            ))}
            {playersWithCards.length >= 2 && (
              <Button
                onClick={() => onFinalize(playersWithCards, true)}
                className="h-10 bg-cyan-500 text-white px-4 text-xs hover:bg-cyan-600"
              >
                찹 (나누기)
              </Button>
            )}
          </div>

          {/* 카드 1명만 보유 (나머지 머크) → 자동 승자 */}
          {playersWithCards.length === 1 && (
            <Button
              onClick={() => onFinalize(playersWithCards, false)}
              className="h-12 bg-indigo-500 text-white text-sm hover:bg-indigo-600"
            >
              {playersWithCards[0]} 승리 (상대 머크)
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
