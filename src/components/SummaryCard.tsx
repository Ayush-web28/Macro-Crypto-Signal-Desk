'use client';

import React from 'react';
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
  if (isGenerating) {
    return (
      <section
        aria-label="Generating briefing"
        className="editorial-panel rounded-2xl p-5 sm:p-6"
      >
        <div className="flex items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <h2 className="font-display text-xl font-medium text-[var(--text-primary)]">
            What Changed &amp; Confidence Level
          </h2>
          <span className="rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1 font-mono-tabular text-xs text-amber-300">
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
        aria-label="Briefing generation error"
        className="editorial-panel rounded-2xl border-rose-500/30 p-5 sm:p-6"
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
        aria-label="What Changed and Confidence Level"
        className="editorial-panel rounded-2xl p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
          <h2 className="font-display text-xl font-medium text-[var(--text-primary)]">
            What Changed &amp; Confidence Level
          </h2>
          <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-1 font-mono-tabular text-xs text-[var(--text-secondary)]">
            No briefing generated yet
          </span>
        </div>
        <p className="mt-4 text-sm leading-relaxed text-[var(--text-secondary)]">
          Click <strong className="text-[var(--text-primary)]">Generate Briefing</strong> or select
          one of the key questions to synthesize live Coinbase, ECB reference FX, Fed RSS, and
          Polymarket signals with baseline delta tracking.
        </p>
      </section>
    );
  }

  const confClass = CONFIDENCE_STYLES[briefing.confidence.level];

  return (
    <section
      aria-label="What Changed and Confidence Level"
      className="editorial-panel rounded-2xl p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-xl font-medium text-[var(--text-primary)] sm:text-2xl">
              What Changed &amp; Confidence Level
            </h2>
            <span className="rounded border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2 py-0.5 font-mono-tabular text-[11px] uppercase text-[var(--text-secondary)]">
              {briefing.mode} mode
            </span>
            <span className="rounded border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2 py-0.5 font-mono-tabular text-[11px] text-[var(--text-muted)]">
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

      {/* Headline */}
      <p className="mt-4 font-display text-lg leading-snug text-[var(--text-primary)] sm:text-xl">
        {briefing.summary.headline}
      </p>

      {/* Confidence Rationale */}
      <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">
        {briefing.confidence.rationale}
      </p>

      {/* Strict Separation: Observed Changes vs Interpretations */}
      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="editorial-card rounded-xl p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-300">
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Observed Changes (Verified Data)</span>
          </div>
          <ul className="mt-2.5 space-y-2 text-sm leading-relaxed text-[var(--text-secondary)]">
            {briefing.summary.observedChanges.map((item, idx) => (
              <li key={idx} className="flex gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="editorial-card rounded-xl p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-300">
            <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Interpretations (Analytical Hypotheses)</span>
          </div>
          <ul className="mt-2.5 space-y-2 text-sm leading-relaxed text-[var(--text-secondary)]">
            {briefing.summary.interpretations.map((item, idx) => (
              <li key={idx} className="flex gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Deep Mode Extensions */}
      {briefing.mode === 'deep' &&
        (briefing.summary.competingHypotheses?.length ||
          briefing.summary.crossSignalNotes?.length) && (
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {briefing.summary.competingHypotheses &&
              briefing.summary.competingHypotheses.length > 0 && (
                <div className="editorial-card rounded-xl p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-300">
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
                  <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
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
    </section>
  );
}
