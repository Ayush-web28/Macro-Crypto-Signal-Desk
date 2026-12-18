'use client';

import React from 'react';
import { RefreshCw } from 'lucide-react';
import type { FeedStatus } from '@/types';

interface StatusBadgeProps {
  status: FeedStatus;
  onRetry?: () => void;
  isRetrying?: boolean;
}

const STATUS_STYLES: Record<FeedStatus, { label: string; classes: string }> = {
  live: {
    label: 'Live',
    classes: 'border-emerald-400/30 bg-emerald-500/10 text-emerald-300',
  },
  stale: {
    label: 'Stale',
    classes: 'border-amber-400/30 bg-amber-500/10 text-amber-300',
  },
  unavailable: {
    label: 'Unavailable',
    classes: 'border-rose-400/30 bg-rose-500/10 text-rose-300',
  },
};

export function StatusBadge({ status, onRetry, isRetrying = false }: StatusBadgeProps) {
  const style = STATUS_STYLES[status];

  return (
    <div className="flex items-center gap-1.5">
      <span
        className={`inline-flex items-center rounded-full border px-2 py-0.5 font-mono-tabular text-[10px] uppercase tracking-wider ${style.classes}`}
      >
        {style.label}
      </span>
      {status !== 'live' && onRetry && (
        <button
          type="button"
          onClick={onRetry}
          disabled={isRetrying}
          className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-white/5 px-1.5 py-0.5 text-[11px] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:opacity-50"
        >
          <RefreshCw className={`h-3 w-3 ${isRetrying ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>Retry</span>
        </button>
      )}
    </div>
  );
}
