'use client';

import { useState } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';

interface TournamentFormProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: { name: string; tableType: number; isOnline: boolean }) => void;
  initial?: { name: string; tableType: number; isOnline: boolean };
}

export function TournamentForm({ open, onClose, onSubmit, initial }: TournamentFormProps) {
  const [name, setName] = useState(initial?.name ?? '');
  const [tableType, setTableType] = useState(String(initial?.tableType ?? 9));
  const [isOnline, setIsOnline] = useState(initial?.isOnline ?? false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSubmit({ name: name.trim(), tableType: Number(tableType), isOnline });
    setName('');
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} title={initial ? '토너먼트 수정' : '새 토너먼트'}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          id="tournament-name"
          label="토너먼트 이름"
          placeholder="슈퍼컵, 주간 게임..."
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoFocus
        />

        <Select
          id="table-type"
          label="테이블 타입"
          value={tableType}
          onChange={(e) => setTableType(e.target.value)}
          options={[
            { value: '9', label: '9-Max' },
            { value: '6', label: '6-Max' },
          ]}
        />

        <label className="flex items-center gap-3 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={isOnline}
            onChange={(e) => setIsOnline(e.target.checked)}
            className="h-5 w-5 rounded-md border-slate-300 bg-white accent-indigo-500"
          />
          온라인 토너먼트 (인당 앤티)
        </label>

        <div className="flex gap-3 pt-2">
          <Button type="button" variant="ghost" onClick={onClose} className="flex-1">
            취소
          </Button>
          <Button type="submit" className="flex-1" disabled={!name.trim()}>
            {initial ? '수정' : '생성'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
