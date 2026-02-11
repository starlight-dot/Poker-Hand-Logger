'use client';

import { useParams, useRouter } from 'next/navigation';
import { useState, useEffect, useCallback } from 'react';
import { Header } from '@/components/layout/header';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { HandHistoryCard } from '@/components/history/hand-history-card';
import { HandDetail } from '@/components/history/hand-detail';
import type { Card, HandEvent } from '@/domain/poker/types';

interface HandData {
  id: string;
  handNumber: number;
  heroPosition: string;
  heroCards: [Card, Card];
  board: Card[] | null;
  events: HandEvent[];
  result: 'win' | 'lose' | 'chop' | 'fold';
  finalPot: number;
  finalPotBB: number;
  winners: string[];
  playerCount: number;
  remainingStack: number | null;
  createdAt: string;
}

interface LevelData {
  id: string;
  label: string;
  sb: number;
  bb: number;
  ante: number;
}

export default function LevelPage() {
  const params = useParams<{ id: string; levelId: string }>();
  const router = useRouter();
  const tournamentId = params.id;
  const levelId = params.levelId;

  const [hands, setHands] = useState<HandData[]>([]);
  const [level, setLevel] = useState<LevelData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedHandId, setSelectedHandId] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const [handsRes, levelRes] = await Promise.all([
        fetch(`/api/hands?levelId=${levelId}`),
        fetch(`/api/levels/${levelId}`),
      ]);
      if (handsRes.ok) {
        const data = await handsRes.json();
        setHands(data);
      }
      if (levelRes.ok) {
        setLevel(await levelRes.json());
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [levelId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleDelete = useCallback(async (handId: string) => {
    try {
      const res = await fetch(`/api/hands/${handId}`, { method: 'DELETE' });
      if (res.ok) {
        setHands((prev) => prev.filter((h) => h.id !== handId));
        if (selectedHandId === handId) setSelectedHandId(null);
      }
    } catch {
      // ignore
    }
  }, [selectedHandId]);

  const handleExport = useCallback(async (format: 'json' | 'text' | 'pipeline') => {
    setExporting(true);
    try {
      const res = await fetch(`/api/export?levelId=${levelId}&format=${format}`);
      if (!res.ok) return;

      const isText = format === 'text';
      const blob = isText
        ? new Blob([await res.text()], { type: 'text/plain' })
        : new Blob([JSON.stringify(await res.json(), null, 2)], { type: 'application/json' });

      const ext = isText ? 'txt' : 'json';
      const levelLabel = level?.label?.replace(/\s+/g, '_') ?? 'level';
      const filename = `hands_${levelLabel}_${format}.${ext}`;

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      // ignore
    } finally {
      setExporting(false);
    }
  }, [levelId, level]);

  // Stats
  const stats = {
    total: hands.length,
    wins: hands.filter((h) => h.result === 'win').length,
    losses: hands.filter((h) => h.result === 'lose').length,
    folds: hands.filter((h) => h.result === 'fold').length,
    chops: hands.filter((h) => h.result === 'chop').length,
  };

  const selectedHand = selectedHandId
    ? hands.find((h) => h.id === selectedHandId)
    : null;

  if (loading) {
    return (
      <main className="flex min-h-dvh flex-col bg-slate-50">
        <Header title="핸드 히스토리" showBack />
        <div className="flex flex-1 items-center justify-center">
          <span className="text-sm text-slate-400">로딩중...</span>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-dvh flex-col bg-slate-50">
      <Header
        title={level ? `${level.label} (${level.sb}/${level.bb})` : '핸드 히스토리'}
        showBack
        rightAction={
          <Button
            size="sm"
            onClick={() => router.push(`/tournament/${tournamentId}/level/${levelId}/record`)}
            className="h-8 bg-emerald-500 text-white px-3 text-xs hover:bg-emerald-600"
          >
            + 기록
          </Button>
        }
      />

      {/* Detail view overlay */}
      {selectedHand && (
        <div className="fixed inset-0 z-50 flex flex-col bg-background">
          <div className="mx-auto w-full max-w-md">
            <HandDetail
              handNumber={selectedHand.handNumber}
              heroPosition={selectedHand.heroPosition}
              heroCards={selectedHand.heroCards}
              board={selectedHand.board}
              events={selectedHand.events}
              result={selectedHand.result}
              finalPot={selectedHand.finalPot}
              finalPotBB={selectedHand.finalPotBB}
              winners={selectedHand.winners}
              playerCount={selectedHand.playerCount}
              remainingStack={selectedHand.remainingStack}
              onClose={() => setSelectedHandId(null)}
              onDelete={() => handleDelete(selectedHand.id)}
            />
          </div>
        </div>
      )}

      <div className="flex flex-1 flex-col gap-4 p-4">
        {/* Stats bar */}
        {stats.total > 0 && (
          <div className="flex items-center justify-between rounded-xl bg-white px-4 py-3 shadow-sm border border-slate-100">
            <div className="flex gap-3 text-[10px] font-medium">
              <span className="text-slate-500">
                {stats.total}핸드
              </span>
              <span className="text-emerald-600">{stats.wins}W</span>
              <span className="text-rose-500">{stats.losses}L</span>
              <span className="text-slate-400">{stats.folds}F</span>
              {stats.chops > 0 && <span className="text-violet-500">{stats.chops}C</span>}
            </div>
            {stats.total > 0 && (
              <div className="font-[family-name:var(--font-code)] text-[10px] font-semibold text-indigo-600">
                승률 {Math.round((stats.wins / stats.total) * 100)}%
              </div>
            )}
          </div>
        )}

        {/* Hand list */}
        {hands.length === 0 ? (
          <EmptyState
            title="기록된 핸드가 없습니다"
            description="이 레벨의 핸드 기록을 시작하세요"
          >
            <Button
              onClick={() => router.push(`/tournament/${tournamentId}/level/${levelId}/record`)}
              className="mt-2 bg-emerald-500 text-white hover:bg-emerald-600"
            >
              첫 핸드 기록
            </Button>
          </EmptyState>
        ) : (
          <div className="flex flex-col gap-2">
            {hands
              .sort((a, b) => b.handNumber - a.handNumber)
              .map((hand) => (
                <HandHistoryCard
                  key={hand.id}
                  handNumber={hand.handNumber}
                  heroPosition={hand.heroPosition}
                  heroCards={hand.heroCards}
                  board={hand.board}
                  result={hand.result}
                  finalPot={hand.finalPot}
                  finalPotBB={hand.finalPotBB}
                  winners={hand.winners}
                  playerCount={hand.playerCount}
                  isSelected={selectedHandId === hand.id}
                  onClick={() => setSelectedHandId(hand.id)}
                  onDelete={() => handleDelete(hand.id)}
                />
              ))}
          </div>
        )}

        {/* Export section */}
        {hands.length > 0 && (
          <div className="flex flex-col gap-2 border-t border-slate-200 pt-4">
            <span className="text-xs font-medium text-slate-500">내보내기</span>
            <div className="grid grid-cols-3 gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleExport('json')}
                disabled={exporting}
                className="text-xs"
              >
                JSON
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleExport('text')}
                disabled={exporting}
                className="text-xs"
              >
                Text
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleExport('pipeline')}
                disabled={exporting}
                className="text-xs"
              >
                Pipeline
              </Button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
