'use client';

import React, { useCallback, useEffect, useState } from 'react';
import type { BriefingMode, BriefingReport, SignalsSnapshot } from '@/types';
import { DeskShell } from './DeskShell';
import { SummaryCard } from './SummaryCard';
import { SignalGrid } from './SignalGrid';

export function SignalDeskClient() {
  const [signals, setSignals] = useState<SignalsSnapshot | null>(null);
  const [briefing, setBriefing] = useState<BriefingReport | null>(null);
  const [mode] = useState<BriefingMode>('quick');
  const [isLoadingSignals, setIsLoadingSignals] = useState<boolean>(true);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [signalsError, setSignalsError] = useState<string | null>(null);
  const [briefingError, setBriefingError] = useState<string | null>(null);

  const loadSignals = useCallback(async () => {
    setIsLoadingSignals(true);
    setSignalsError(null);
    try {
      const res = await fetch('/api/signals', { cache: 'no-store' });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = (await res.json()) as SignalsSnapshot;
      setSignals(data);
    } catch (err) {
      setSignalsError(err instanceof Error ? err.message : 'Failed to load live signals');
    } finally {
      setIsLoadingSignals(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/signals', { cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return (await res.json()) as SignalsSnapshot;
      })
      .then((data) => {
        if (active) setSignals(data);
      })
      .catch((err) => {
        if (active) {
          setSignalsError(err instanceof Error ? err.message : 'Failed to load live signals');
        }
      })
      .finally(() => {
        if (active) setIsLoadingSignals(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleGenerate = useCallback(async () => {
    setIsGenerating(true);
    setBriefingError(null);
    try {
      const res = await fetch('/api/briefing/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, signals }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      setBriefing(data.briefing);
      if (data.briefing?.signals) {
        setSignals(data.briefing.signals);
      }
    } catch (err) {
      setBriefingError(err instanceof Error ? err.message : 'Briefing generation failed');
    } finally {
      setIsGenerating(false);
    }
  }, [mode, signals]);

  const statusLabel = isGenerating
    ? 'Synthesizing briefing...'
    : isLoadingSignals
      ? 'Syncing live feeds...'
      : signalsError
        ? 'Feed sync error'
        : 'Live feeds synced';

  return (
    <DeskShell
      statusLabel={statusLabel}
      lastUpdated={
        signals?.fetchedAt ? new Date(signals.fetchedAt).toLocaleTimeString() : null
      }
      isBusy={isLoadingSignals || isGenerating}
      onRefreshSignals={loadSignals}
      onGenerate={handleGenerate}
      sourcesCount={signals?.sources.length ?? 0}
    >
      <div className="space-y-6">
        <section className="editorial-panel rounded-2xl p-5 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono-tabular text-[11px] uppercase tracking-widest text-amber-300/90">
                Daily Signal Desk
              </p>
              <h1 className="font-display mt-1 text-2xl font-medium tracking-tight text-[var(--text-primary)] sm:text-3xl">
                Cross-Market Macro &amp; Crypto Briefing
              </h1>
            </div>
            {signalsError && (
              <div className="flex items-center gap-2 text-xs text-rose-300">
                <span>Feed error: {signalsError}</span>
                <button
                  type="button"
                  onClick={loadSignals}
                  className="rounded border border-rose-400/30 bg-rose-500/10 px-2 py-1 hover:bg-rose-500/20"
                >
                  Retry
                </button>
              </div>
            )}
          </div>
        </section>

        <SummaryCard
          briefing={briefing}
          isGenerating={isGenerating}
          error={briefingError}
          onRetry={handleGenerate}
        />

        <SignalGrid
          signals={briefing?.signals ?? signals}
          briefing={briefing}
          deltas={briefing?.deltas ?? null}
          mode={mode}
          isLoading={isLoadingSignals}
          onRetrySignals={loadSignals}
        />
      </div>
    </DeskShell>
  );
}
