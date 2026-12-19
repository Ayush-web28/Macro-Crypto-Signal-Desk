'use client';

import React, { useId, useState } from 'react';
import { ShieldCheck, AlertTriangle, Eye, Lightbulb, GitCompare } from 'lucide-react';
import type { BriefingReport, ConfidenceLevel } from '@/types';

interface SummaryCardProps {
  briefing: BriefingReport | null;
  isGenerating: boolean;
  error?: string | null;
  onRetry?: () => void;
}

const CONFIDENCE_STYLES: Record<ConfidenceLevel, string> = {
  high: 'border-emerald-400/35 bg-emerald-500/10 text-emerald-300',
  medium: 'border-amber-400/35 bg-amber-500/10 text-amber-300',
  low: 'border-rose-400/35 bg-rose-500/10 text-rose-300',
};

export function SummaryCard({
  briefing,
  isGenerating,
  error,
  onRetry,
}: SummaryCardProps) {
  const [activeTab, setActiveTab] = useState<'synthesis' | 'baseline'>('synthesis');
  const synthTabId = useId();
  const baseTabId = useId();

  if (isGenerating) {
    return (
      <section
        data-section-label="01 — REGIME BRIEFING"
        aria-label="Generating briefing"
        className="editorial-panel rounded-2xl p-5 sm:p-6"
      >
        <div className="flex items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
          <div>
            <p className="section-index">01 — REGIME BRIEFING</p>
            <h2 className="font-display mt-1 text-xl font-medium text-[var(--text-primary)]">
              What Changed &amp; <em className="italic">Confidence Level</em>
            </h2>
          </div>
          <span className="rounded-full border border-[#3a2bff]/40 bg-[#3a2bff]/15 px-3 py-1 font-mono-tabular text-xs text-[#c7c3ff]">
            Synthesizing...
          </span>
        </div>
        <div className="mt-4 space-y-3" aria-busy="true">
          <div className="h-5 w-3/4 rounded bg-white/5" />
          <div className="grid gap-4 pt-2 md:grid-cols-2">
            <div className="editorial-card h-28 rounded-xl p-4 opacity-60" />
            <div className="editorial-card h-28 rounded-xl p-4 opacity-60" />
          </div>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section
        data-section-label="01 — REGIME BRIEFING"
        aria-label="Briefing generation error"
        className="editorial-panel rounded-2xl border-rose-500/35 p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-rose-300">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            <h2 className="font-display text-xl font-medium">Briefing Generation Failed</h2>
          </div>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="rounded-lg border border-rose-400/35 bg-rose-500/15 px-3 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-500/25"
            >
              Retry Briefing
            </button>
          )}
        </div>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">{error}</p>
      </section>
    );
  }

  if (!briefing) {
    return (
      <section
        data-section-label="01 — REGIME BRIEFING"
        aria-label="What Changed and Confidence Level"
        className="editorial-panel rounded-2xl p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
          <div>
            <p className="section-index">01 — REGIME BRIEFING</p>
            <h2 className="font-display mt-1 text-xl font-medium text-[var(--text-primary)]">
              What Changed &amp; <em className="italic">Confidence Level</em>
            </h2>
          </div>
          <span className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 py-1 font-mono-tabular text-xs text-[var(--text-secondary)]">
            Awaiting Run
          </span>
        </div>
        <p className="mt-4 text-sm leading-relaxed text-[var(--text-secondary)]">
          Click <strong className="text-[var(--text-primary)]">Generate Briefing</strong> or select
          one of the key questions to synthesize live Coinbase, ECB reference FX, Fed RSS, and
          Polymarket signals with exact baseline delta tracking.
        </p>
      </section>
    );
  }

  const confClass = CONFIDENCE_STYLES[briefing.confidence.level];
  const cryptoDeltaEntries = Object.entries(briefing.deltas.crypto);
  const fxDeltaEntries = Object.entries(briefing.deltas.fx);
  const predDeltaEntries = Object.entries(briefing.deltas.predictions);

  return (
    <section
      id="regime-briefing"
      data-section-label="01 — REGIME BRIEFING"
      aria-label="What Changed and Confidence Level"
      className="editorial-panel rounded-2xl p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
        <div className="space-y-1">
          <p className="section-index">01 — REGIME BRIEFING</p>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-xl font-medium text-[var(--text-primary)] sm:text-2xl">
              What Changed &amp; <em className="italic">Confidence Level</em>
            </h2>
            <span className="rounded border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2 py-0.5 font-mono-tabular text-[11px] uppercase text-[var(--text-secondary)]">
              {briefing.mode} mode
            </span>
            <span className="rounded border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2 py-0.5 font-mono-tabular text-[11px] text-[var(--text-muted)]">
              {briefing.synthesizer === 'gemini'
                ? `Gemini (${briefing.modelName ?? 'flash'})`
                : 'Deterministic Fallback'}
            </span>
          </div>
          <p className="font-mono-tabular text-xs text-[var(--text-muted)]">
            Generated {new Date(briefing.generatedAt).toLocaleString()}
            {briefing.deltas.baselineGeneratedAt
              ? ` · Baseline: ${new Date(briefing.deltas.baselineGeneratedAt).toLocaleString()}`
              : ' · First saved baseline'}
          </p>
        </div>

        <div className="flex flex-col items-end gap-1">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono-tabular text-xs font-semibold uppercase tracking-wider ${confClass}`}
          >
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Confidence: {briefing.confidence.level}
          </span>
          <span className="font-mono-tabular text-[11px] text-[var(--text-muted)]">
            {briefing.confidence.freshnessScore} · {briefing.confidence.coverageScore}
          </span>
        </div>
      </div>

      {/* Editorial Headline + Handwritten Margin Note */}
      <div className="mt-4 flex flex-col gap-2 lg:flex-row lg:items-start lg:justify-between">
        <p className="font-display text-lg leading-snug text-[var(--text-primary)] sm:text-xl lg:max-w-3xl">
          {briefing.summary.headline}
        </p>
        <p className="font-hand shrink-0 text-lg leading-none text-[#8f88ff] lg:text-right">
          ↳ {briefing.confidence.agreementScore}
        </p>
      </div>

      <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">
        {briefing.confidence.rationale}
      </p>

      {/* Tactile Tab Switch: Observed vs Interpretation vs Baseline Diff */}
      <div
        role="tablist"
        aria-label="Briefing analysis view"
        className="mt-5 flex items-center gap-6 border-b border-[var(--border-hairline)]"
      >
        <button
          type="button"
          id={synthTabId}
          role="tab"
          aria-selected={activeTab === 'synthesis'}
          onClick={() => setActiveTab('synthesis')}
          className={`relative pb-2.5 font-mono-tabular text-xs uppercase tracking-wider transition-colors ${
            activeTab === 'synthesis'
              ? 'text-[var(--text-primary)] after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-[#3a2bff]'
              : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
          }`}
        >
          Observed vs. Interpretation
        </button>
        <button
          type="button"
          id={baseTabId}
          role="tab"
          aria-selected={activeTab === 'baseline'}
          onClick={() => setActiveTab('baseline')}
          className={`relative pb-2.5 font-mono-tabular text-xs uppercase tracking-wider transition-colors ${
            activeTab === 'baseline'
              ? 'text-[var(--text-primary)] after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-[#3a2bff]'
              : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
          }`}
        >
          Baseline Diff ({cryptoDeltaEntries.length + fxDeltaEntries.length + predDeltaEntries.length})
        </button>
      </div>

      {/* Tab Panel 1: Observed vs Interpretation */}
      <div
        role="tabpanel"
        aria-labelledby={synthTabId}
        hidden={activeTab !== 'synthesis'}
        className="mt-4"
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="editorial-card rounded-xl p-4">
            <div className="flex items-center gap-2 font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Observed Changes (Verified Data)</span>
            </div>
            <ul className="mt-2.5 space-y-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              {briefing.summary.observedChanges.map((item, idx) => (
                <li key={idx} className="flex gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="editorial-card rounded-xl p-4">
            <div className="flex items-center gap-2 font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-[#8f88ff]">
              <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Interpretations (Analytical Hypotheses)</span>
            </div>
            <ul className="mt-2.5 space-y-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              {briefing.summary.interpretations.map((item, idx) => (
                <li key={idx} className="flex gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#8f88ff]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {briefing.mode === 'deep' &&
          (briefing.summary.competingHypotheses?.length ||
            briefing.summary.crossSignalNotes?.length) && (
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
              {briefing.summary.competingHypotheses &&
                briefing.summary.competingHypotheses.length > 0 && (
                  <div className="editorial-card rounded-xl p-4">
                    <div className="flex items-center gap-2 font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-sky-300">
                      <GitCompare className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Competing Hypotheses</span>
                    </div>
                    <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {briefing.summary.competingHypotheses.map((item, idx) => (
                        <li key={idx}>• {item}</li>
                      ))}
                    </ul>
                  </div>
                )}
              {briefing.summary.crossSignalNotes &&
                briefing.summary.crossSignalNotes.length > 0 && (
                  <div className="editorial-card rounded-xl p-4">
                    <div className="font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                      Cross-Signal Agreement &amp; Uncertainty
                    </div>
                    <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {briefing.summary.crossSignalNotes.map((item, idx) => (
                        <li key={idx}>• {item}</li>
                      ))}
                      {briefing.summary.uncertaintyNotes.map((note, idx) => (
                        <li key={`u-${idx}`} className="text-[var(--text-muted)]">
                          • {note}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
            </div>
          )}
      </div>

      {/* Tab Panel 2: Baseline Diff Table */}
      <div
        role="tabpanel"
        aria-labelledby={baseTabId}
        hidden={activeTab !== 'baseline'}
        className="mt-4"
      >
        <div className="editorial-card overflow-x-auto rounded-xl p-4">
          <table className="w-full text-left text-xs">
            <caption className="mb-3 text-left font-mono-tabular text-[11px] text-[var(--text-muted)]">
              Code-computed deltas for exact matching symbol, pair, and marketId vs.{' '}
              {briefing.deltas.baselineGeneratedAt
                ? new Date(briefing.deltas.baselineGeneratedAt).toLocaleString()
                : 'no prior baseline'}
            </caption>
            <thead>
              <tr className="border-b border-[var(--border-hairline)] font-mono-tabular text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                <th scope="col" className="pb-2 pr-4">Instrument / Market</th>
                <th scope="col" className="pb-2 pr-4">Prior</th>
                <th scope="col" className="pb-2 pr-4">Current</th>
                <th scope="col" className="pb-2 text-right">Delta</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] font-mono-tabular">
              {cryptoDeltaEntries.map(([sym, d]) => (
                <tr key={sym}>
                  <td className="py-2 pr-4 text-[var(--text-primary)]">{sym}</td>
                  <td className="py-2 pr-4 text-[var(--text-muted)]">
                    {d.previousPrice !== null ? `$${d.previousPrice.toLocaleString()}` : '—'}
                  </td>
                  <td className="py-2 pr-4 text-[var(--text-primary)]">
                    {d.currentPrice !== null ? `$${d.currentPrice.toLocaleString()}` : '—'}
                  </td>
                  <td
                    className={`py-2 text-right ${
                      d.deltaPct === null
                        ? 'text-[var(--text-muted)]'
                        : d.deltaPct >= 0
                          ? 'text-emerald-300'
                          : 'text-rose-300'
                    }`}
                  >
                    {d.deltaPct !== null
                      ? `${d.deltaPct > 0 ? '+' : ''}${d.deltaPct.toFixed(2)}%`
                      : '—'}
                  </td>
                </tr>
              ))}
              {fxDeltaEntries.map(([pair, d]) => (
                <tr key={pair}>
                  <td className="py-2 pr-4 text-[var(--text-primary)]">{pair} (ECB)</td>
                  <td className="py-2 pr-4 text-[var(--text-muted)]">
                    {d.previousRate !== null ? d.previousRate.toFixed(4) : '—'}
                  </td>
                  <td className="py-2 pr-4 text-[var(--text-primary)]">
                    {d.currentRate !== null ? d.currentRate.toFixed(4) : '—'}
                  </td>
                  <td
                    className={`py-2 text-right ${
                      d.deltaPct === null
                        ? 'text-[var(--text-muted)]'
                        : d.deltaPct >= 0
                          ? 'text-emerald-300'
                          : 'text-rose-300'
                    }`}
                  >
                    {d.deltaPct !== null
                      ? `${d.deltaPct > 0 ? '+' : ''}${d.deltaPct.toFixed(2)}%`
                      : '—'}
                  </td>
                </tr>
              ))}
              {predDeltaEntries.map(([marketId, d]) => (
                <tr key={marketId}>
                  <td className="py-2 pr-4 text-[var(--text-primary)] truncate max-w-[220px]">
                    {marketId.slice(0, 18)}…
                  </td>
                  <td className="py-2 pr-4 text-[var(--text-muted)]">
                    {d.previousYesProb !== null ? `${d.previousYesProb}%` : '—'}
                  </td>
                  <td className="py-2 pr-4 text-[var(--text-primary)]">
                    {d.currentYesProb !== null ? `${d.currentYesProb}%` : '—'}
                  </td>
                  <td
                    className={`py-2 text-right ${
                      d.deltaPctPoints === null
                        ? 'text-[var(--text-muted)]'
                        : d.deltaPctPoints >= 0
                          ? 'text-emerald-300'
                          : 'text-rose-300'
                    }`}
                  >
                    {d.deltaPctPoints !== null
                      ? `${d.deltaPctPoints > 0 ? '+' : ''}${d.deltaPctPoints.toFixed(1)} pp`
                      : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
