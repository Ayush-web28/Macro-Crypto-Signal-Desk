'use client';

import React, { useCallback, useEffect, useState } from 'react';
import type { BriefingMode, BriefingReport, SignalsSnapshot, UserContextSummary } from '@/types';
import { DeskShell } from './DeskShell';
import { QueryControlBar } from './QueryControlBar';
import { SummaryCard } from './SummaryCard';
import { SignalGrid } from './SignalGrid';

export function SignalDeskClient() {
  const [signals, setSignals] = useState<SignalsSnapshot | null>(null);
  const [briefing, setBriefing] = useState<BriefingReport | null>(null);
  const [mode, setMode] = useState<BriefingMode>('quick');
  const [question, setQuestion] = useState<string>('');
  const [userContext, setUserContext] = useState<UserContextSummary | null>(null);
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

  const handleGenerate = useCallback(
    async (overrideQuestion?: string) => {
      setIsGenerating(true);
      setBriefingError(null);
      const effectiveQuestion = (overrideQuestion ?? question).trim();

      try {
        const res = await fetch('/api/briefing/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode,
            question: effectiveQuestion || undefined,
            userContext,
            signals,
          }),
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
    },
    [mode, question, userContext, signals]
  );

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
      onGenerate={() => handleGenerate()}
      sourcesCount={signals?.sources.length ?? 0}
    >
      <div className="space-y-6">
        <QueryControlBar
          mode={mode}
          onModeChange={setMode}
          question={question}
          onQuestionChange={setQuestion}
          onSubmitQuestion={(q) => handleGenerate(q)}
          userContext={userContext}
          onUserContextChange={setUserContext}
          isBusy={isLoadingSignals || isGenerating}
        />

        {signalsError && (
          <div
            role="alert"
            className="flex items-center justify-between gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200"
          >
            <span>Feed sync error: {signalsError}</span>
            <button
              type="button"
              onClick={loadSignals}
              className="rounded border border-rose-400/30 bg-rose-500/15 px-2.5 py-1 hover:bg-rose-500/25"
            >
              Retry Feeds
            </button>
          </div>
        )}

        <SummaryCard
          briefing={briefing}
          isGenerating={isGenerating}
          error={briefingError}
          onRetry={() => handleGenerate()}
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
