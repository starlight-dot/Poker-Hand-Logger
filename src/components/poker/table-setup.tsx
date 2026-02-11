'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getPositions } from '@/domain/poker/position';
import type { AnyPosition, BlindStructure, TableType, PlayerSeat } from '@/domain/poker/types';

interface TableSetupProps {
  defaultTableType: TableType;
  blinds: BlindStructure;
  onConfirm: (data: {
    tableType: TableType;
    playerCount: number;
    heroPosition: AnyPosition;
    players: PlayerSeat[];
    meta?: { remainingStack?: number; totalPlayers?: number; remainingPlayers?: number };
  }) => void;
  defaultMeta?: { remainingStack?: number | null; totalPlayers?: number | null; remainingPlayers?: number | null };
}

export function TableSetup({ defaultTableType, blinds, onConfirm, defaultMeta }: TableSetupProps) {
  const [tableType] = useState<TableType>(defaultTableType);
  const maxPlayers = tableType;
  const [playerCount, setPlayerCount] = useState<number>(maxPlayers);
  const positions = getPositions(tableType, playerCount);
  const [heroPosition, setHeroPosition] = useState<AnyPosition>(positions.includes('BTN') ? 'BTN' : positions[positions.length - 1]);
  const [stack, setStack] = useState(defaultMeta?.remainingStack?.toString() ?? '');
  const [totalP, setTotalP] = useState(defaultMeta?.totalPlayers?.toString() ?? '');
  const [remainP, setRemainP] = useState(defaultMeta?.remainingPlayers?.toString() ?? '');

  const handlePlayerCount = (count: number) => {
    setPlayerCount(count);
    const newPositions = getPositions(tableType, count);
    if (!newPositions.includes(heroPosition)) {
      setHeroPosition(newPositions[newPositions.length - 1]);
    }
  };

  const handleConfirm = () => {
    const players: PlayerSeat[] = positions.map((pos) => ({
      position: pos,
      stack: pos === heroPosition && stack ? Number(stack) : null,
      isHero: pos === heroPosition,
    }));

    const meta: { remainingStack?: number; totalPlayers?: number; remainingPlayers?: number } = {};
    if (stack) meta.remainingStack = Number(stack);
    if (totalP) meta.totalPlayers = Number(totalP);
    if (remainP) meta.remainingPlayers = Number(remainP);

    onConfirm({ tableType, playerCount, heroPosition, players, meta });
  };

  return (
    <div className="flex flex-col gap-5 p-5 bg-white rounded-2xl shadow-sm border border-slate-100">
      {/* Blinds info */}
      <div className="rounded-xl bg-indigo-50 p-4 text-center border border-indigo-100">
        <span className="font-[family-name:var(--font-code)] text-base font-semibold text-indigo-600">
          {blinds.sb}/{blinds.bb}
        </span>
        {blinds.ante > 0 && (
          <span className="ml-2 text-sm text-indigo-400">
            ante {blinds.ante}
          </span>
        )}
      </div>

      {/* Player count */}
      <div className="flex flex-col gap-2">
        <label className="text-xs font-medium text-slate-500">인원수</label>
        <div className="flex gap-2">
          {Array.from({ length: maxPlayers - 1 }, (_, i) => i + 2).map((n) => (
            <button
              key={n}
              onClick={() => handlePlayerCount(n)}
              className={`flex h-11 flex-1 items-center justify-center rounded-xl text-sm font-semibold transition-all ${
                playerCount === n
                  ? 'bg-indigo-500 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
              }`}
            >
              {n}
            </button>
          ))}
        </div>
      </div>

      {/* Position selector */}
      <div className="flex flex-col gap-2">
        <label className="text-xs font-medium text-slate-500">히어로 포지션</label>
        <div className="flex flex-wrap gap-2">
          {positions.map((pos) => (
            <button
              key={pos}
              onClick={() => setHeroPosition(pos)}
              className={`flex h-11 min-w-[56px] items-center justify-center rounded-xl px-3 text-xs font-bold transition-all ${
                heroPosition === pos
                  ? 'bg-amber-400 text-amber-900 shadow-sm'
                  : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
              }`}
            >
              {pos}
            </button>
          ))}
        </div>
      </div>

      {/* Meta inputs */}
      <div className="flex flex-col gap-3">
        <label className="text-xs font-medium text-slate-500">메타 정보 (선택)</label>
        <div className="grid grid-cols-3 gap-2">
          <Input
            id="stack"
            placeholder="스택"
            type="number"
            value={stack}
            onChange={(e) => setStack(e.target.value)}
            className="h-11 text-xs"
          />
          <Input
            id="total-players"
            placeholder="총인원"
            type="number"
            value={totalP}
            onChange={(e) => setTotalP(e.target.value)}
            className="h-11 text-xs"
          />
          <Input
            id="remaining-players"
            placeholder="잔여"
            type="number"
            value={remainP}
            onChange={(e) => setRemainP(e.target.value)}
            className="h-11 text-xs"
          />
        </div>
      </div>

      {/* Confirm */}
      <Button onClick={handleConfirm} size="lg" className="mt-2">
        핸드 시작
      </Button>
    </div>
  );
}
