import { DeskShell } from '@/components/DeskShell';

export default function HomePage() {
  return (
    <DeskShell statusLabel="Shell Ready · Phase 2">
      <div className="space-y-6">
        {/* Editorial Hero / Query Control Bar Placeholder */}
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
            <div className="font-mono-tabular text-xs text-[var(--text-muted)]">
              Quick / Deep · Private Context · Baseline Diff
            </div>
          </div>
        </section>

        {/* Top Summary Card Skeleton */}
        <section
          aria-label="What Changed and Confidence Level"
          className="editorial-panel rounded-2xl p-5 sm:p-6"
        >
          <div className="flex items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
            <h2 className="font-display text-xl font-medium text-[var(--text-primary)]">
              What Changed &amp; Confidence Level
            </h2>
            <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-1 font-mono-tabular text-xs text-[var(--text-secondary)]">
              Awaiting Briefing
            </span>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-[var(--text-secondary)]">
            Live public connectors (Coinbase, Frankfurter/ECB, Federal Reserve RSS, Polymarket Gamma)
            and AI synthesis will populate this desk in upcoming phases.
          </p>
        </section>

        {/* 3-Column Signal Grid Skeleton */}
        <section aria-label="Signal Grid" className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {[
            {
              title: 'Macro & Fed',
              subtitle: 'Fed releases, headlines & ECB daily reference FX',
            },
            {
              title: 'Crypto Watchlist',
              subtitle: 'BTC-USD, ETH-USD, SOL-USD spot & 24h deltas',
            },
            {
              title: 'Prediction Odds',
              subtitle: 'Polymarket active Fed, CPI & recession markets',
            },
          ].map((col) => (
            <div key={col.title} className="editorial-panel flex flex-col rounded-2xl p-5">
              <div className="border-b border-[var(--border-subtle)] pb-3">
                <h2 className="font-display text-lg font-medium text-[var(--text-primary)]">
                  {col.title}
                </h2>
                <p className="mt-0.5 text-xs text-[var(--text-muted)]">{col.subtitle}</p>
              </div>
              <div className="mt-4 space-y-3">
                <div className="editorial-card h-16 rounded-xl p-3 opacity-60" />
                <div className="editorial-card h-16 rounded-xl p-3 opacity-45" />
                <div className="editorial-card h-16 rounded-xl p-3 opacity-30" />
              </div>
            </div>
          ))}
        </section>
      </div>
    </DeskShell>
  );
}
