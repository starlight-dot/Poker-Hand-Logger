'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { LevelForm } from './level-form';
import { TournamentExport } from './tournament-export';

interface Level {
  id: string;
  tournamentId: string;
  label: string;
  sb: number;
  bb: number;
  ante: number;
  anteMode: string;
  sortOrder: number;
  createdAt: string;
}

interface LevelManagerProps {
  tournamentId: string;
  tournamentName: string;
  tableType: number;
}

export function LevelManager({ tournamentId, tournamentName, tableType }: LevelManagerProps) {
  const router = useRouter();
  const [levels, setLevels] = useState<Level[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingLevel, setEditingLevel] = useState<Level | null>(null);

  const fetchLevels = useCallback(async () => {
    const res = await fetch(`/api/levels?tournamentId=${tournamentId}`);
    const data = await res.json();
    setLevels(data);
    setLoading(false);
  }, [tournamentId]);

  useEffect(() => {
    fetchLevels();
  }, [fetchLevels]);

  const handleCreate = async (data: {
    label: string;
    sb: number;
    bb: number;
    ante: number;
    anteMode: string;
  }) => {
    await fetch('/api/levels', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...data, tournamentId }),
    });
    fetchLevels();
  };

  const handleUpdate = async (data: {
    label: string;
    sb: number;
    bb: number;
    ante: number;
    anteMode: string;
  }) => {
    if (!editingLevel) return;
    await fetch(`/api/levels/${editingLevel.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    setEditingLevel(null);
    fetchLevels();
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('이 레벨과 모든 핸드를 삭제하시겠습니까?')) return;
    await fetch(`/api/levels/${id}`, { method: 'DELETE' });
    fetchLevels();
  };

  const nextLabel = `Lv.${levels.length + 1}`;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 p-4">
      {/* Tournament info */}
      <div className="flex items-center gap-2 pb-2 mb-1">
        <Badge>{tableType}-Max</Badge>
        <span className="text-xs text-slate-500">{tournamentName}</span>
      </div>

      {levels.length === 0 ? (
        <EmptyState
          icon="♦"
          title="레벨이 없습니다"
          description="핸드 기록을 시작하려면 블라인드 레벨을 추가하세요"
        >
          <Button onClick={() => setShowForm(true)}>레벨 추가</Button>
        </EmptyState>
      ) : (
        <>
          {levels.map((level) => (
            <Card key={level.id}>
              <div className="flex items-center justify-between">
                <div
                  className="flex flex-1 cursor-pointer flex-col gap-1"
                  onClick={() => router.push(`/tournament/${tournamentId}/level/${level.id}`)}
                >
                  <span className="text-sm font-semibold text-slate-700">{level.label}</span>
                  <div className="flex items-center gap-2 font-[family-name:var(--font-code)] text-xs">
                    <span className="text-indigo-600 font-medium">
                      {level.sb}/{level.bb}
                    </span>
                    {level.ante > 0 && (
                      <span className="text-slate-400">
                        ante {level.ante}
                        {level.anteMode === 'per_person' ? ' (pp)' : ''}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  {/* Record button */}
                  <Button
                    size="sm"
                    onClick={() =>
                      router.push(`/tournament/${tournamentId}/level/${level.id}/record`)
                    }
                    className="bg-emerald-500 text-white text-xs hover:bg-emerald-600"
                  >
                    REC
                  </Button>

                  {/* Edit */}
                  <button
                    onClick={() => setEditingLevel(level)}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
                  >
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M10 1.5l2.5 2.5L4 12.5H1.5V10L10 1.5z" />
                    </svg>
                  </button>

                  {/* Delete */}
                  <button
                    onClick={(e) => handleDelete(level.id, e)}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-500 transition-colors"
                  >
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M1.75 3.5h10.5M4.67 3.5V2.33a1.17 1.17 0 011.16-1.16h2.34a1.17 1.17 0 011.16 1.16V3.5m1.75 0v8.17a1.17 1.17 0 01-1.16 1.16H4.08a1.17 1.17 0 01-1.16-1.16V3.5h8.16z" />
                    </svg>
                  </button>
                </div>
              </div>
            </Card>
          ))}

          <Button
            onClick={() => setShowForm(true)}
            variant="outline"
            className="mt-2"
          >
            + 레벨 추가
          </Button>
        </>
      )}

      {/* Tournament Export */}
      {levels.length > 0 && (
        <TournamentExport
          tournamentId={tournamentId}
          tournamentName={tournamentName}
        />
      )}

      {/* Create form */}
      <LevelForm
        open={showForm}
        onClose={() => setShowForm(false)}
        onSubmit={handleCreate}
        nextLabel={nextLabel}
      />

      {/* Edit form */}
      {editingLevel && (
        <LevelForm
          open={true}
          onClose={() => setEditingLevel(null)}
          onSubmit={handleUpdate}
          initial={{
            label: editingLevel.label,
            sb: editingLevel.sb,
            bb: editingLevel.bb,
            ante: editingLevel.ante,
            anteMode: editingLevel.anteMode,
          }}
        />
      )}
    </div>
  );
}
