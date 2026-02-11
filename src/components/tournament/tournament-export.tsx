'use client';

import { useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';

interface TournamentExportProps {
  tournamentId: string;
  tournamentName: string;
}

export function TournamentExport({ tournamentId, tournamentName }: TournamentExportProps) {
  const [exporting, setExporting] = useState(false);

  const handleExport = useCallback(async (format: 'json' | 'text' | 'pipeline') => {
    setExporting(true);
    try {
      const res = await fetch(`/api/export?tournamentId=${tournamentId}&format=${format}`);
      if (!res.ok) return;

      const isText = format === 'text';
      const blob = isText
        ? new Blob([await res.text()], { type: 'text/plain' })
        : new Blob([JSON.stringify(await res.json(), null, 2)], { type: 'application/json' });

      const ext = isText ? 'txt' : 'json';
      const safeName = tournamentName.replace(/\s+/g, '_');
      const filename = `${safeName}_all_${format}.${ext}`;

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
  }, [tournamentId, tournamentName]);

  return (
    <div className="flex flex-col gap-2 border-t border-slate-200 pt-4">
      <span className="text-xs font-medium text-slate-500">전체 핸드 내보내기</span>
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
  );
}
