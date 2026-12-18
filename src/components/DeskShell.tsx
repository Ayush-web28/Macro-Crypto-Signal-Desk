'use client';

import React, { useEffect, useSyncExternalStore } from 'react';
import {
  Activity,
  History,
  BookOpen,
  Download,
  Pause,
  Play,
  Sparkles,
  RefreshCw,
} from 'lucide-react';

interface DeskShellProps {
  children: React.ReactNode;
  statusLabel?: string;
  lastUpdated?: string | null;
  isBusy?: boolean;
  onGenerate?: () => void;
  onRefreshSignals?: () => void;
  onOpenSources?: () => void;
  onOpenHistory?: () => void;
  onExportMarkdown?: () => void;
  sourcesCount?: number;
  historyCount?: number;
  canExport?: boolean;
}

const MOTION_STORAGE_KEY = 'mcsd-pause-ambient-motion';
const MOTION_EVENT = 'mcsd-motion-change';

function subscribeMotion(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener(MOTION_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(MOTION_EVENT, callback);
  };
}

function getMotionSnapshot(): boolean {
  try {
    return window.localStorage.getItem(MOTION_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function getMotionServerSnapshot(): boolean {
  return false;
}

export function DeskShell({
  children,
  statusLabel = 'Ready',
  lastUpdated = null,
  isBusy = false,
  onGenerate,
  onRefreshSignals,
  onOpenSources,
  onOpenHistory,
  onExportMarkdown,
  sourcesCount = 0,
  historyCount = 0,
  canExport = false,
}: DeskShellProps) {
  const motionPaused = useSyncExternalStore(
    subscribeMotion,
    getMotionSnapshot,
    getMotionServerSnapshot
  );

  useEffect(() => {
    document.body.classList.toggle('pause-ambient-motion', motionPaused);
  }, [motionPaused]);

  const toggleMotion = () => {
    const next = !motionPaused;
    try {
      window.localStorage.setItem(MOTION_STORAGE_KEY, String(next));
      window.dispatchEvent(new Event(MOTION_EVENT));
    } catch {
      document.body.classList.toggle('pause-ambient-motion', next);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>

      {/* Persistent Editorial Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--surface-base)]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-amber-400/30 bg-amber-500/10 text-amber-300"
              aria-hidden="true"
            >
              <Activity className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-display text-lg font-medium tracking-tight text-[var(--text-primary)] sm:text-xl truncate">
                  Macro &amp; Crypto Signal Desk
                </span>
                <span className="hidden rounded border border-amber-400/25 bg-amber-500/10 px-1.5 py-0.5 font-mono-tabular text-[10px] uppercase tracking-wider text-amber-300 sm:inline-block">
                  Research Terminal
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)] truncate">
                Evidence-disciplined synthesis across Fed macro, spot crypto &amp; Polymarket odds
              </p>
            </div>
          </div>

          <nav aria-label="Desk utilities" className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleMotion}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              {motionPaused ? (
                <>
                  <Play className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                  <span>Resume ambient motion</span>
                </>
              ) : (
                <>
                  <Pause className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
                  <span>Pause ambient motion</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenHistory}
              disabled={!onOpenHistory}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:opacity-50"
            >
              <History className="h-3.5 w-3.5" aria-hidden="true" />
              <span>History</span>
              {historyCount > 0 && (
                <span className="rounded bg-white/10 px-1.5 py-0.2 font-mono-tabular text-[11px] text-[var(--text-primary)]">
                  {historyCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenSources}
              disabled={!onOpenSources}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:opacity-50"
            >
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sources</span>
              {sourcesCount > 0 && (
                <span className="rounded bg-white/10 px-1.5 py-0.2 font-mono-tabular text-[11px] text-[var(--text-primary)]">
                  {sourcesCount}
                </span>
              )}
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-7xl flex-1 px-4 pb-28 pt-6 sm:px-6"
      >
        {children}
      </main>

      {/* Footer Disclaimer */}
      <footer className="border-t border-[var(--border-subtle)] bg-[var(--surface-base)]/80 pb-24 pt-5 text-xs text-[var(--text-muted)]">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            <strong className="font-medium text-[var(--text-secondary)]">
              Not financial advice.
            </strong>{' '}
            Public market, ECB daily reference FX, Fed RSS, and Polymarket Gamma feeds are subject to
            upstream availability and reference-rate timing bounds.
          </p>
          <p className="font-mono-tabular text-[11px] text-[var(--text-muted)]">
            {lastUpdated ? `Last sync: ${lastUpdated}` : 'Awaiting live feed sync'}
          </p>
        </div>
      </footer>

      {/* Floating Frosted-Glass Status & Action Dock */}
      <div className="pointer-events-none fixed inset-x-0 bottom-3 z-40 flex justify-center px-3 sm:bottom-4 sm:px-4">
        <div
          role="region"
          aria-label="Desk status and quick actions"
          className="frosted-glass pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-2xl px-2.5 py-2 shadow-2xl shadow-black/60 sm:gap-2 sm:px-3"
        >
          <div className="flex items-center gap-2 px-1.5 sm:px-2" aria-live="polite">
            <span
              className={`h-2 w-2 rounded-full ${
                isBusy ? 'bg-amber-400 ambient-pulse' : 'bg-emerald-400 ambient-pulse'
              }`}
              aria-hidden="true"
            />
            <span className="font-mono-tabular text-[11px] text-[var(--text-secondary)] sm:text-xs">
              {statusLabel}
            </span>
          </div>

          <div className="h-4 w-px bg-[var(--border-subtle)]" aria-hidden="true" />

          <button
            type="button"
            onClick={onRefreshSignals}
            disabled={!onRefreshSignals || isBusy}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-white/5 px-3 py-1 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-white/10 hover:text-[var(--text-primary)] disabled:opacity-45"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isBusy ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Sync Feeds</span>
          </button>

          <button
            type="button"
            onClick={onGenerate}
            disabled={!onGenerate || isBusy}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-1 text-xs font-semibold text-zinc-950 transition-colors hover:bg-amber-300 disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Generate Briefing</span>
          </button>

          <button
            type="button"
            onClick={onExportMarkdown}
            disabled={!canExport || !onExportMarkdown}
            aria-label="Export briefing as Markdown"
            className="inline-flex min-h-8 items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-white/5 px-3 py-1 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-white/10 hover:text-[var(--text-primary)] disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="sr-only sm:not-sr-only">Export .md</span>
          </button>
        </div>
      </div>
    </div>
  );
}
