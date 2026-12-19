'use client';

import React, { useEffect, useState, useSyncExternalStore } from 'react';
import Lenis from 'lenis';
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
import type { FeedStatus } from '@/types';

export interface FeedHealthSummary {
  coinbase: FeedStatus;
  ecb: FeedStatus;
  fed: FeedStatus;
  polymarket: FeedStatus;
}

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
  feedHealth?: FeedHealthSummary;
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

const HEALTH_DOT: Record<FeedStatus, string> = {
  live: 'bg-emerald-400',
  stale: 'bg-amber-400',
  unavailable: 'bg-rose-400',
};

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
  feedHealth,
}: DeskShellProps) {
  const motionPaused = useSyncExternalStore(
    subscribeMotion,
    getMotionSnapshot,
    getMotionServerSnapshot
  );

  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeSection, setActiveSection] = useState('01 — QUERY & CONTEXT');

  useEffect(() => {
    document.body.classList.toggle('pause-ambient-motion', motionPaused);
  }, [motionPaused]);

  // Lenis smooth scroll + scroll progress tracking
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const updateProgressFromScroll = (progress: number) => {
      const clamped = Math.max(0, Math.min(1, progress));
      setScrollProgress(Math.round(clamped * 100));
      document.documentElement.style.setProperty('--scroll-progress', clamped.toFixed(4));
    };

    const handleNativeScroll = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const pct = scrollable > 0 ? window.scrollY / scrollable : 0;
      updateProgressFromScroll(pct);
    };

    if (motionPaused || prefersReduced) {
      window.addEventListener('scroll', handleNativeScroll, { passive: true });
      handleNativeScroll();
      return () => window.removeEventListener('scroll', handleNativeScroll);
    }

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    lenis.on('scroll', ({ progress }: { progress: number }) => {
      updateProgressFromScroll(progress);
    });

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    const resizeObserver = new ResizeObserver(() => {
      lenis.resize();
    });
    resizeObserver.observe(document.body);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      lenis.destroy();
    };
  }, [motionPaused]);

  // Section scrollspy via IntersectionObserver
  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>('[data-section-label]'));
    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const label = entry.target.getAttribute('data-section-label');
            if (label) setActiveSection(label);
          }
        }
      },
      { rootMargin: '-25% 0px -60% 0px', threshold: 0 }
    );

    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, [children]);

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
      <div
        className="scroll-progress-bar"
        data-progress={scrollProgress}
        aria-hidden="true"
      />

      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>

      {/* Persistent Editorial Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-hairline)] bg-[var(--surface-base)]/88 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#3a2bff]/50 bg-[#3a2bff]/15 text-[#8f88ff]"
              aria-hidden="true"
            >
              <Activity className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-display text-lg font-medium tracking-tight text-[var(--text-primary)] sm:text-xl truncate">
                  Macro &amp; Crypto <em className="italic text-[#8f88ff]">Signal Desk</em>
                </span>
                <span className="hidden rounded border border-[var(--border-hairline)] bg-[var(--surface-card)] px-1.5 py-0.5 font-mono-tabular text-[10px] uppercase tracking-widest text-[var(--text-secondary)] sm:inline-block">
                  Editorial Terminal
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
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              {motionPaused ? (
                <>
                  <Play className="h-3.5 w-3.5 text-[#8f88ff]" aria-hidden="true" />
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
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:opacity-50"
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
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:opacity-50"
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
        className="mx-auto w-full max-w-7xl flex-1 px-4 pb-32 pt-6 sm:px-6"
      >
        {children}
      </main>

      {/* Footer Disclaimer */}
      <footer className="border-t border-[var(--border-hairline)] bg-[var(--surface-base)]/85 pb-28 pt-5 text-xs text-[var(--text-muted)]">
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
          data-progress={scrollProgress}
          className="frosted-glass pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-2xl px-2.5 py-2 shadow-2xl shadow-black/70 sm:gap-2.5 sm:px-3.5"
        >
          {/* Active section + live status */}
          <div className="flex items-center gap-2 px-1.5" aria-live="polite">
            <span
              className={`h-2 w-2 rounded-full ${
                isBusy ? 'bg-[#8f88ff] ambient-pulse' : 'bg-emerald-400 ambient-pulse'
              }`}
              aria-hidden="true"
            />
            <span className="hidden font-mono-tabular text-[10px] tracking-widest text-[#8f88ff] md:inline">
              {activeSection}
            </span>
            <span className="hidden text-[var(--border-strong)] md:inline" aria-hidden="true">
              ·
            </span>
            <span className="font-mono-tabular text-[11px] text-[var(--text-secondary)]">
              {statusLabel}
            </span>
          </div>

          {/* Live Feed Health Pills */}
          {feedHealth && (
            <div
              className="hidden items-center gap-2 border-l border-[var(--border-hairline)] pl-2.5 font-mono-tabular text-[10px] tracking-wider text-[var(--text-muted)] lg:flex"
              aria-label="Feed health status"
            >
              {(
                [
                  ['COINBASE', feedHealth.coinbase],
                  ['ECB', feedHealth.ecb],
                  ['FED', feedHealth.fed],
                  ['POLYMARKET', feedHealth.polymarket],
                ] as const
              ).map(([label, st]) => (
                <span key={label} className="inline-flex items-center gap-1">
                  <span className={`h-1.5 w-1.5 rounded-full ${HEALTH_DOT[st]}`} aria-hidden="true" />
                  <span>{label}</span>
                </span>
              ))}
            </div>
          )}

          <div className="h-4 w-px bg-[var(--border-hairline)]" aria-hidden="true" />

          <button
            type="button"
            onClick={onRefreshSignals}
            disabled={!onRefreshSignals || isBusy}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-white/5 px-3 py-1 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-white/10 hover:text-[var(--text-primary)] disabled:opacity-45"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isBusy ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Sync Feeds</span>
          </button>

          <button
            type="button"
            onClick={onGenerate}
            disabled={!onGenerate || isBusy}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-xl bg-[#3a2bff] px-3.5 py-1 text-xs font-semibold text-[#f4f0e8] transition-colors hover:bg-[#4b3dff] disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Generate Briefing</span>
          </button>

          <button
            type="button"
            onClick={onExportMarkdown}
            disabled={!canExport || !onExportMarkdown}
            aria-label="Export briefing as Markdown"
            className="inline-flex min-h-8 items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-white/5 px-3 py-1 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-white/10 hover:text-[var(--text-primary)] disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="sr-only sm:not-sr-only">Export .md</span>
          </button>
        </div>
      </div>
    </div>
  );
}
