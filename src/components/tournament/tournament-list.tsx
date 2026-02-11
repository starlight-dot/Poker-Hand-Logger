'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { TournamentForm } from './tournament-form';

interface Tournament {
  id: string;
  name: string;
  tableType: number;
  isOnline: boolean | null;
  createdAt: string;
}

export function TournamentList() {
  const router = useRouter();
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const fetchTournaments = useCallback(async () => {
    const res = await fetch('/api/tournaments');
    const data = await res.json();
    setTournaments(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchTournaments();
  }, [fetchTournaments]);

  const handleCreate = async (data: { name: string; tableType: number; isOnline: boolean }) => {
    await fetch('/api/tournaments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    fetchTournaments();
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('이 토너먼트와 모든 데이터를 삭제하시겠습니까?')) return;
    await fetch(`/api/tournaments/${id}`, { method: 'DELETE' });
    fetchTournaments();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 p-4">
      {tournaments.length === 0 ? (
        <EmptyState
          icon="♠"
          title="토너먼트가 없습니다"
          description="핸드 기록을 시작하려면 토너먼트를 생성하세요"
        >
          <Button onClick={() => setShowForm(true)}>토너먼트 생성</Button>
        </EmptyState>
      ) : (
        <>
          {tournaments.map((t) => (
            <Card
              key={t.id}
              onClick={() => router.push(`/tournament/${t.id}`)}
            >
              <div className="flex items-center justify-between">
                <div className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold text-slate-700">{t.name}</span>
                  <div className="flex items-center gap-2">
                    <Badge>{t.tableType}-Max</Badge>
                    {t.isOnline && <Badge variant="accent">온라인</Badge>}
                    <span className="text-xs text-slate-400">
                      {new Date(t.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
                <button
                  onClick={(e) => handleDelete(t.id, e)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-500 transition-colors"
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M2 4h12M5.33 4V2.67a1.33 1.33 0 011.34-1.34h2.66a1.33 1.33 0 011.34 1.34V4m2 0v9.33a1.33 1.33 0 01-1.34 1.34H4.67a1.33 1.33 0 01-1.34-1.34V4h9.34z" />
                  </svg>
                </button>
              </div>
            </Card>
          ))}
          <Button
            onClick={() => setShowForm(true)}
            variant="outline"
            className="mt-2"
          >
            + 새 토너먼트
          </Button>
        </>
      )}

      <TournamentForm
        open={showForm}
        onClose={() => setShowForm(false)}
        onSubmit={handleCreate}
      />
    </div>
  );
}
