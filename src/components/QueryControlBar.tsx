'use client';

import React, { useId, useRef, useState } from 'react';
import { Sparkles, Upload, X, FileText, ArrowRight } from 'lucide-react';
import type { BriefingMode, UserContextSummary } from '@/types';

interface QueryControlBarProps {
  mode: BriefingMode;
  onModeChange: (mode: BriefingMode) => void;
  question: string;
  onQuestionChange: (q: string) => void;
  onSubmitQuestion: (customQuestion?: string) => void;
  userContext: UserContextSummary | null;
  onUserContextChange: (ctx: UserContextSummary | null) => void;
  isBusy: boolean;
}

const KEY_QUESTIONS = [
  'Why did BTC move relative to EUR/USD today?',
  'Are Fed rate odds shifting on Polymarket?',
] as const;

export function QueryControlBar({
  mode,
  onModeChange,
  question,
  onQuestionChange,
  onSubmitQuestion,
  userContext,
  onUserContextChange,
  isBusy,
}: QueryControlBarProps) {
  const inputId = useId();
  const fileInputId = useId();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isParsingFile, setIsParsingFile] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError(null);
    setIsParsingFile(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/context/parse', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to parse file');
      }
      onUserContextChange(data.summary as UserContextSummary);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'File upload failed');
      onUserContextChange(null);
    } finally {
      setIsParsingFile(false);
      if (fileRef.current) {
        fileRef.current.value = '';
      }
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmitQuestion();
  };

  return (
    <section
      data-section-label="03 — QUERY & CONTEXT"
      aria-label="Briefing controls and context"
      className="editorial-panel rounded-2xl p-5 sm:p-6"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="section-index">03 — QUERY &amp; CONTEXT</p>
          <h1 className="font-display mt-1.5 text-2xl font-medium tracking-tight text-[var(--text-primary)] sm:text-3xl">
            Cross-Market <em className="italic text-[#8f88ff]">Macro &amp; Crypto</em> Briefing
          </h1>
        </div>

        {/* Mode Toggle + Primary Generate */}
        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label="Briefing depth mode"
            className="inline-flex rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-base)] p-1"
          >
            {(['quick', 'deep'] as const).map((m) => {
              const active = mode === m;
              return (
                <button
                  key={m}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onModeChange(m)}
                  className={`rounded-lg px-3 py-1.5 font-mono-tabular text-xs font-medium capitalize transition-colors ${
                    active
                      ? 'bg-[#3a2bff] text-[#f4f0e8]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {m}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => onSubmitQuestion()}
            disabled={isBusy}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-[#3a2bff] px-4 py-2 text-xs font-semibold text-[#f4f0e8] transition-colors hover:bg-[#4b3dff] disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isBusy ? 'Working...' : 'Generate Briefing'}</span>
          </button>
        </div>
      </div>

      {/* Key Questions + Custom Prompt + Private File Upload */}
      <div className="mt-5 space-y-3 border-t border-[var(--border-hairline)] pt-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono-tabular text-[10px] uppercase tracking-widest text-[var(--text-muted)]">
            Key Questions:
          </span>
          {KEY_QUESTIONS.map((kq) => (
            <button
              key={kq}
              type="button"
              disabled={isBusy}
              onClick={() => {
                onQuestionChange(kq);
                onSubmitQuestion(kq);
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 py-1 text-xs text-[var(--text-secondary)] transition-colors hover:border-[#8f88ff]/50 hover:text-[var(--text-primary)] disabled:opacity-50"
            >
              <span>{kq}</span>
              <ArrowRight className="h-3 w-3 text-[#8f88ff]" aria-hidden="true" />
            </button>
          ))}
        </div>

        <form onSubmit={handleFormSubmit} className="flex flex-col gap-2.5 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label
              htmlFor={inputId}
              className="mb-1 block font-mono-tabular text-[10px] uppercase tracking-widest text-[var(--text-muted)]"
            >
              Custom Research Question
            </label>
            <input
              id={inputId}
              type="text"
              value={question}
              onChange={(e) => onQuestionChange(e.target.value)}
              placeholder="Ask about BTC-USD, Fed rate path, CPI, or your uploaded portfolio/calendar..."
              className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-base)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#8f88ff]"
            />
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor={fileInputId}
              className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              <Upload className="h-3.5 w-3.5 text-[#8f88ff]" aria-hidden="true" />
              <span>{isParsingFile ? 'Parsing...' : 'Add Context (.csv/.json/.txt/.ics)'}</span>
            </label>
            <input
              ref={fileRef}
              id={fileInputId}
              type="file"
              accept=".csv,.json,.txt,.ics"
              onChange={handleFileChange}
              className="sr-only"
            />

            <button
              type="submit"
              disabled={isBusy}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[#3a2bff]/60 bg-[#3a2bff]/20 px-4 py-2 text-xs font-semibold text-[#c7c3ff] transition-colors hover:bg-[#3a2bff]/35 disabled:opacity-50"
            >
              <span>Run</span>
            </button>
          </div>
        </form>

        {uploadError && (
          <p role="alert" className="text-xs text-rose-300">
            {uploadError}
          </p>
        )}

        {userContext && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#3a2bff]/40 bg-[#3a2bff]/10 px-3 py-2 text-xs">
            <div className="flex items-center gap-2 text-[var(--text-secondary)]">
              <FileText className="h-3.5 w-3.5 text-[#8f88ff]" aria-hidden="true" />
              <span className="font-medium text-[var(--text-primary)]">{userContext.fileName}</span>
              <span className="font-mono-tabular text-[11px] text-[var(--text-muted)]">
                ({userContext.fileType} · {userContext.itemCount} entries)
              </span>
            </div>
            <button
              type="button"
              onClick={() => onUserContextChange(null)}
              className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] text-[var(--text-muted)] hover:bg-white/10 hover:text-[var(--text-primary)]"
            >
              <X className="h-3 w-3" aria-hidden="true" />
              <span>Remove</span>
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
