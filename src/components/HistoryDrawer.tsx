'use client';

import React, { useEffect, useRef } from 'react';
import { X, History, RefreshCw, Clock } from 'lucide-react';
import type { BriefingReport } from '@/types';

interface HistoryDrawerProps {
  open: boolean;
  onClose: () => void;
  items: BriefingReport[];
  activeId?: string | null;
  backend?: string | null;
  isLoading: boolean;
  error?: string | null;
  onRetry: () => void;
  onSelect: (briefing: BriefingReport) => void;
}

export function HistoryDrawer({
  open,
  onClose,
  items,
  activeId,
  backend,
  isLoading,
  error,
  onRetry,
  onSelect,
}: HistoryDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="history-drawer-title"
      className="m-auto w-full max-w-2xl rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-0 text-[var(--text-primary)] shadow-2xl backdrop:bg-black/75 backdrop:backdrop-blur-sm"
    >
      <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-5 py-4">
        <div className="flex items-center gap-2.5">
          <History className="h-4 w-4 text-[#8f88ff]" aria-hidden="true" />
          <h2 id="history-drawer-title" className="font-display text-xl font-medium">
            Briefing <em className="italic">Archive</em> (Latest 10)
          </h2>
          {backend && (
            <span className="rounded border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2 py-0.5 font-mono-tabular text-[10px] uppercase text-[var(--text-muted)]">
              {backend}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close history panel"
          className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-white/10 hover:text-[var(--text-primary)]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="max-h-[70dvh] overflow-y-auto p-5">
        {isLoading ? (
          <p className="text-xs text-[var(--text-muted)]">Loading saved briefings...</p>
        ) : error ? (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
            <span>Failed to load history: {error}</span>
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1 rounded border border-rose-400/30 bg-rose-500/15 px-2.5 py-1 hover:bg-rose-500/25"
            >
              <RefreshCw className="h-3 w-3" aria-hidden="true" />
              <span>Retry</span>
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border-hairline)] p-6 text-center">
            <Clock className="mx-auto h-6 w-6 text-[var(--text-muted)]" aria-hidden="true" />
            <p className="mt-2 text-sm font-medium text-[var(--text-primary)]">
              No saved briefings yet
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Generate your first briefing to save a snapshot and unlock baseline delta comparisons.
            </p>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {items.map((item, idx) => {
              const isCurrent = item.id === activeId;
              const spineIndex = String(idx + 1).padStart(2, '0');
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelect(item);
                      onClose();
                    }}
                    className={`flex w-full items-stretch overflow-hidden rounded-xl border text-left transition-colors ${
                      isCurrent
                        ? 'border-[#3a2bff]/60 bg-[#3a2bff]/15'
                        : 'border-[var(--border-hairline)] bg-[var(--surface-card)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="flex w-11 shrink-0 items-center justify-center border-r border-[var(--border-hairline)] bg-[var(--surface-base)]/60 font-mono-tabular text-xs font-semibold text-[#8f88ff]">
                      {spineIndex}
                    </div>
                    <div className="flex-1 p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono-tabular text-[11px] text-[#8f88ff]">
                          {new Date(item.generatedAt).toLocaleString()}
                        </span>
                        <div className="flex items-center gap-1.5 font-mono-tabular text-[10px] uppercase text-[var(--text-muted)]">
                          <span>{item.mode}</span>
                          <span>·</span>
                          <span>Conf: {item.confidence.level}</span>
                        </div>
                      </div>
                      <p className="mt-1.5 text-xs font-medium text-[var(--text-primary)] line-clamp-2">
                        {item.summary.headline}
                      </p>
                      <p className="mt-1 text-[11px] text-[var(--text-muted)] line-clamp-1">
                        Q: {item.question}
                      </p>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </dialog>
  );
}
