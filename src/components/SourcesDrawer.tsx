'use client';

import React, { useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, ExternalLink } from 'lucide-react';
import type { SourceCitation } from '@/types';
import { StatusBadge } from './StatusBadge';

interface SourcesDrawerProps {
  sources: SourceCitation[];
  isOpenExternal?: boolean;
  onToggleExternal?: (open: boolean) => void;
}

export function SourcesDrawer({
  sources,
  isOpenExternal,
  onToggleExternal,
}: SourcesDrawerProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = isOpenExternal ?? internalOpen;

  const setOpen = (next: boolean) => {
    setInternalOpen(next);
    onToggleExternal?.(next);
  };

  return (
    <section
      id="sources-drawer"
      aria-label="Sources and Citations"
      className="editorial-panel rounded-2xl p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-medium text-[var(--text-primary)]">
          <button
            type="button"
            aria-expanded={isOpen}
            onClick={() => setOpen(!isOpen)}
            className="flex items-center gap-2 text-left hover:text-amber-300"
          >
            <BookOpen className="h-4 w-4 text-amber-300" aria-hidden="true" />
            <span>Sources &amp; Citations</span>
            <span className="rounded bg-white/10 px-2 py-0.5 font-mono-tabular text-xs text-[var(--text-secondary)]">
              {sources.length}
            </span>
            {isOpen ? (
              <ChevronUp className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
            )}
          </button>
        </h2>
        <span className="font-mono-tabular text-xs text-[var(--text-muted)]">
          {isOpen ? 'Click to collapse' : 'Click to inspect timestamps & availability'}
        </span>
      </div>

      {isOpen && (
        <div className="mt-4 grid grid-cols-1 gap-2.5 border-t border-[var(--border-subtle)] pt-4 md:grid-cols-2">
          {sources.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">No source citations loaded yet.</p>
          ) : (
            sources.map((src) => (
              <div key={src.id} className="editorial-card rounded-xl p-3">
                <div className="flex items-start justify-between gap-2">
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noreferrer"
                    className="group flex items-start gap-1.5 text-xs font-medium text-[var(--text-primary)] hover:text-amber-300"
                  >
                    <span>{src.title}</span>
                    <ExternalLink
                      className="mt-0.5 h-3 w-3 shrink-0 text-[var(--text-muted)] group-hover:text-amber-300"
                      aria-hidden="true"
                    />
                  </a>
                  <StatusBadge status={src.status} />
                </div>
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 font-mono-tabular text-[10px] text-[var(--text-muted)]">
                  <span>{src.provider}</span>
                  <span>
                    {src.observedAt ? new Date(src.observedAt).toLocaleString() : 'No timestamp'}
                  </span>
                </div>
                {src.note && (
                  <p className="mt-1.5 text-[11px] leading-snug text-[var(--text-muted)]">
                    {src.note}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </section>
  );
}
