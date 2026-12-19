'use client';

import React, { useCallback, useEffect, useState } from 'react';
import type { BriefingMode, BriefingReport, SignalsSnapshot, UserContextSummary } from '@/types';
import { downloadBriefingMarkdown } from '@/lib/export-markdown';
import { DeskShell } from './DeskShell';
import { SignalRegimeStage } from './SignalRegimeStage';
import { QueryControlBar } from './QueryControlBar';
import { SummaryCard } from './SummaryCard';
import { SignalGrid } from './SignalGrid';
import { SourcesDrawer } from './SourcesDrawer';
import { HistoryDrawer } from './HistoryDrawer';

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
  const [saveError, setSaveError] = useState<string | null>(null);

  const [sourcesOpen, setSourcesOpen] = useState<boolean>(false);
  const [historyOpen, setHistoryOpen] = useState<boolean>(false);
  const [historyItems, setHistoryItems] = useState<BriefingReport[]>([]);
  const [historyBackend, setHistoryBackend] = useState<string | null>(null);
  const [historyLoading, setHistoryLoading] = useState<boolean>(false);
  const [historyError, setHistoryError] = useState<string | null>(null);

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

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);
    setHistoryError(null);
    try {
      const res = await fetch('/api/briefings', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      setHistoryItems(Array.isArray(data.items) ? data.items : []);
      setHistoryBackend(data.backend ?? null);
    } catch (err) {
      setHistoryError(err instanceof Error ? err.message : 'Failed to load history');
    } finally {
      setHistoryLoading(false);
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

    fetch('/api/briefings', { cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) return null;
        return await res.json();
      })
      .then((data) => {
        if (active && data) {
          setHistoryItems(Array.isArray(data.items) ? data.items : []);
          setHistoryBackend(data.backend ?? null);
        }
      })
      .catch(() => {
        // Non-blocking on initial mount
      });

    const pollId = window.setInterval(() => {
      fetch('/api/signals', { cache: 'no-store' })
        .then(async (res) => {
          if (!res.ok) return null;
          return (await res.json()) as SignalsSnapshot;
        })
        .then((data) => {
          if (active && data) setSignals(data);
        })
        .catch(() => {
          // Silent background refresh
        });
    }, 30000);

    return () => {
      active = false;
      window.clearInterval(pollId);
    };
  }, []);

  const handleGenerate = useCallback(
    async (overrideQuestion?: string) => {
      setIsGenerating(true);
      setBriefingError(null);
      setSaveError(null);
      const effectiveQuestion = (overrideQuestion ?? question).trim();

      try {
        const res = await fetch('/api/briefing/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode,
            question: effectiveQuestion || undefined,
            userContext,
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
        if (data.saveError) {
          setSaveError(data.saveError);
        } else {
          void loadHistory();
        }
        requestAnimationFrame(() => {
          document
            .getElementById('regime-briefing')
            ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        });
      } catch (err) {
        setBriefingError(err instanceof Error ? err.message : 'Briefing generation failed');
      } finally {
        setIsGenerating(false);
      }
    },
    [mode, question, userContext, loadHistory]
  );

  const handleRetrySave = useCallback(async () => {
    if (!briefing) return;
    setSaveError(null);
    try {
      const res = await fetch('/api/briefings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(briefing),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      void loadHistory();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Retry save failed');
    }
  }, [briefing, loadHistory]);

  const handleOpenSources = () => {
    setSourcesOpen(true);
    document.getElementById('sources-drawer')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSelectHistory = (item: BriefingReport) => {
    setBriefing(item);
    setMode(item.mode);
    setQuestion(item.question);
    setSignals(item.signals);
    setSaveError(null);
    setBriefingError(null);
  };

  const activeSignals = briefing?.signals ?? signals;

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
        activeSignals?.fetchedAt ? new Date(activeSignals.fetchedAt).toLocaleTimeString() : null
      }
      isBusy={isLoadingSignals || isGenerating}
      onRefreshSignals={loadSignals}
      onGenerate={() => handleGenerate()}
      onOpenSources={handleOpenSources}
      onOpenHistory={() => {
        setHistoryOpen(true);
        void loadHistory();
      }}
      onExportMarkdown={() => {
        if (briefing) downloadBriefingMarkdown(briefing);
      }}
      sourcesCount={activeSignals?.sources.length ?? 0}
      historyCount={historyItems.length}
      canExport={Boolean(briefing)}
      feedHealth={
        activeSignals
          ? {
              coinbase: activeSignals.crypto.status,
              ecb: activeSignals.fx.status,
              fed: activeSignals.macro.status,
              polymarket: activeSignals.predictions.status,
            }
          : undefined
      }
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
          isBusy={isGenerating}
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

        {saveError && (
          <div
            role="alert"
            className="flex items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200"
          >
            <span>Briefing generated, but persistence failed: {saveError}</span>
            <button
              type="button"
              onClick={handleRetrySave}
              className="rounded border border-amber-400/30 bg-amber-500/15 px-2.5 py-1 hover:bg-amber-500/25"
            >
              Retry Save
            </button>
          </div>
        )}

        <SummaryCard
          briefing={briefing}
          isGenerating={isGenerating}
          error={briefingError}
          onRetry={() => handleGenerate()}
        />

        <SignalRegimeStage signals={activeSignals} briefing={briefing} />

        <SignalGrid
          signals={activeSignals}
          briefing={briefing}
          deltas={briefing?.deltas ?? null}
          mode={mode}
          isLoading={isLoadingSignals}
          onRetrySignals={loadSignals}
        />

        <SourcesDrawer
          sources={activeSignals?.sources ?? []}
          isOpenExternal={sourcesOpen}
          onToggleExternal={setSourcesOpen}
        />
      </div>

      <HistoryDrawer
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        items={historyItems}
        activeId={briefing?.id ?? null}
        backend={historyBackend}
        isLoading={historyLoading}
        error={historyError}
        onRetry={loadHistory}
        onSelect={handleSelectHistory}
      />
    </DeskShell>
  );
}
