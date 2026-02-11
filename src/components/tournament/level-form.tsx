'use client';

import { useState } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';

interface LevelFormProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: {
    label: string;
    sb: number;
    bb: number;
    ante: number;
    anteMode: string;
  }) => void;
  initial?: {
    label: string;
    sb: number;
    bb: number;
    ante: number;
    anteMode: string;
  };
  nextLabel?: string;
}

export function LevelForm({ open, onClose, onSubmit, initial, nextLabel }: LevelFormProps) {
  const [label, setLabel] = useState(initial?.label ?? nextLabel ?? 'Lv.1');
  const [sb, setSb] = useState(String(initial?.sb ?? ''));
  const [bb, setBb] = useState(String(initial?.bb ?? ''));
  const [ante, setAnte] = useState(String(initial?.ante ?? '0'));
  const [anteMode, setAnteMode] = useState(initial?.anteMode ?? 'bb_ante');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const sbNum = Number(sb);
    const bbNum = Number(bb);
    const anteNum = Number(ante);
    if (!sbNum || !bbNum) return;

    onSubmit({
      label: label.trim() || 'Lv.1',
      sb: sbNum,
      bb: bbNum,
      ante: anteNum || 0,
      anteMode,
    });

    // 다음 입력을 위해 리셋하지 않음 (모달이 닫힘)
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} title={initial ? '레벨 수정' : '새 레벨'}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          id="level-label"
          label="레벨명"
          placeholder="Lv.5"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          autoFocus
        />

        <div className="grid grid-cols-2 gap-3">
          <Input
            id="level-sb"
            label="SB"
            type="number"
            placeholder="100"
            value={sb}
            onChange={(e) => setSb(e.target.value)}
          />
          <Input
            id="level-bb"
            label="BB"
            type="number"
            placeholder="200"
            value={bb}
            onChange={(e) => setBb(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Input
            id="level-ante"
            label="Ante"
            type="number"
            placeholder="0"
            value={ante}
            onChange={(e) => setAnte(e.target.value)}
          />
          <Select
            id="level-ante-mode"
            label="앤티 모드"
            value={anteMode}
            onChange={(e) => setAnteMode(e.target.value)}
            options={[
              { value: 'bb_ante', label: 'BB 앤티' },
              { value: 'per_person', label: '인당 앤티' },
            ]}
          />
        </div>

        <div className="flex gap-3 pt-2">
          <Button type="button" variant="ghost" onClick={onClose} className="flex-1">
            취소
          </Button>
          <Button type="submit" className="flex-1" disabled={!sb || !bb}>
            {initial ? '수정' : '레벨 추가'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
