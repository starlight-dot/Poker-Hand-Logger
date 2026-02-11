'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { Header } from '@/components/layout/header';
import { LevelManager } from '@/components/tournament/level-manager';

interface Tournament {
  id: string;
  name: string;
  tableType: number;
  isOnline: boolean | null;
}

export default function TournamentPage() {
  const params = useParams<{ id: string }>();
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetch_tournament() {
      const res = await fetch(`/api/tournaments/${params.id}`);
      if (!res.ok) {
        setError('토너먼트를 찾을 수 없습니다');
        setLoading(false);
        return;
      }
      const data = await res.json();
      setTournament(data);
      setLoading(false);
    }
    fetch_tournament();
  }, [params.id]);

  if (loading) {
    return (
      <main className="flex min-h-dvh flex-col bg-slate-50">
        <Header title="로딩중..." showBack />
        <div className="flex flex-1 items-center justify-center">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
        </div>
      </main>
    );
  }

  if (error || !tournament) {
    return (
      <main className="flex min-h-dvh flex-col bg-slate-50">
        <Header title="오류" showBack />
        <div className="flex flex-1 items-center justify-center">
          <p className="text-sm text-rose-500">{error ?? '토너먼트를 찾을 수 없습니다'}</p>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-dvh flex-col bg-slate-50">
      <Header title={tournament.name} showBack />
      <LevelManager
        tournamentId={tournament.id}
        tournamentName={tournament.name}
        tableType={tournament.tableType}
      />
    </main>
  );
}
