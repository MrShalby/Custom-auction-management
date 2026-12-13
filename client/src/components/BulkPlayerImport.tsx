import { createPortal } from 'react-dom';
import React, { useMemo, useState } from 'react';
import { X, FileText, ClipboardPaste } from 'lucide-react';
import { parsePlayerImportText, type ParsedPlayerImport } from '../lib/parsePlayerImport';

const EXAMPLE = `Virat Sharma, batsman
Rohit Patel <bowler>
Hardik Singh | all rounder
MS Dhoni - wk
Jasprit Bumrah, 15000, bowl
# lines starting with # are ignored`;

interface BulkPlayerImportProps {
  isOpen: boolean;
  onClose: () => void;
  defaultBasePrice?: number;
  onImport: (rows: { name: string; role: string; base_price: number }[]) => Promise<void>;
}

export const BulkPlayerImport: React.FC<BulkPlayerImportProps> = ({
  isOpen,
  onClose,
  defaultBasePrice = 10000,
  onImport,
}) => {
  const [text, setText] = useState('');
  const [basePrice, setBasePrice] = useState(defaultBasePrice);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  const parsed = useMemo(
    () => parsePlayerImportText(text, basePrice > 0 ? basePrice : defaultBasePrice),
    [text, basePrice, defaultBasePrice]
  );

  if (!isOpen) return null;

  async function handleImport() {
    if (parsed.players.length === 0) {
      setError('Add at least one player line to import.');
      return;
    }
    setError('');
    setPending(true);
    try {
      await onImport(
        parsed.players.map((row: ParsedPlayerImport) => ({
          name: row.name,
          role: row.role,
          base_price: row.base_price,
        }))
      );
      setText('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed.');
    } finally {
      setPending(false);
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070b18]/60 backdrop-blur-sm p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="bulk-import-title"
        className="flex max-h-[calc(100dvh-2rem)] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-premium animate-scale-in"
      >
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/50 px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-primary">
              <ClipboardPaste className="h-5 w-5" />
            </span>
            <div>
              <h3 id="bulk-import-title" className="text-lg font-semibold text-slate-800">
                Paste player list
              </h3>
              <p className="text-xs text-slate-500">One player per line — name plus role in any supported format</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-6">
          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 text-xs text-slate-600 leading-relaxed">
            <p className="mb-2 flex items-center gap-2 font-semibold text-slate-800">
              <FileText className="h-4 w-4 text-primary" />
              Supported formats
            </p>
            <ul className="list-inside list-disc space-y-1">
              <li><code className="text-[11px]">Name, batsman</code> or <code className="text-[11px]">bat / bowl / ar / wk</code></li>
              <li><code className="text-[11px]">Name &lt;bowler&gt;</code></li>
              <li><code className="text-[11px]">Name | all rounder</code></li>
              <li><code className="text-[11px]">Name - wicketkeeper</code></li>
              <li><code className="text-[11px]">Name, 15000, bowler</code> (custom base price)</li>
              <li>Name only → role <strong>Unspecified</strong></li>
            </ul>
          </div>

          <div className="flex flex-wrap items-end gap-4">
            <div className="min-w-[140px] flex-1 space-y-1">
              <label className="block text-sm font-medium text-slate-700">Default base price</label>
              <input
                type="number"
                min={1}
                step={5000}
                value={basePrice}
                onChange={(e) => setBasePrice(parseInt(e.target.value, 10) || defaultBasePrice)}
                className="input tabular-nums"
              />
            </div>
            <button
              type="button"
              className="btn-secondary text-xs"
              onClick={() => setText(EXAMPLE)}
            >
              Insert example
            </button>
          </div>

          <div className="space-y-1">
            <label className="block text-sm font-medium text-slate-700">Players (one per line)</label>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={10}
              placeholder={EXAMPLE}
              className="input resize-y font-mono text-sm leading-relaxed"
              spellCheck={false}
            />
          </div>

          {parsed.players.length > 0 && (
            <div className="rounded-2xl border border-emerald-200/60 bg-emerald-50/50 p-4">
              <p className="text-xs font-bold text-emerald-800">
                Ready to add: {parsed.players.length} player{parsed.players.length === 1 ? '' : 's'}
              </p>
              <ul className="mt-2 max-h-32 space-y-1 overflow-y-auto text-xs text-slate-700">
                {parsed.players.slice(0, 12).map((p: ParsedPlayerImport) => (
                  <li key={`${p.lineNumber}-${p.name}`}>
                    <span className="font-semibold">{p.name}</span>
                    <span className="text-slate-400"> · </span>
                    {p.role}
                    <span className="text-slate-400"> · </span>
                    {p.base_price.toLocaleString()} coins
                  </li>
                ))}
                {parsed.players.length > 12 && (
                  <li className="text-slate-500">…and {parsed.players.length - 12} more</li>
                )}
              </ul>
            </div>
          )}

          {error && (
            <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-100 px-6 py-4">
          <button type="button" onClick={onClose} className="btn-secondary" disabled={pending}>
            Cancel
          </button>
          <button
            type="button"
            onClick={handleImport}
            disabled={pending || parsed.players.length === 0}
            className="btn-gradient-blue disabled:opacity-40"
          >
            {pending ? 'Adding…' : `Add ${parsed.players.length || ''} players`}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};