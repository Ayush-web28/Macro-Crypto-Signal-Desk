'use client';

import React from 'react';
import { ExternalLink, Info } from 'lucide-react';
import type { BaselineDeltas, BriefingMode, BriefingReport, SignalsSnapshot } from '@/types';
import { Sparkline } from './Sparkline';
import { StatusBadge } from './StatusBadge';

interface SignalGridProps {
  signals: SignalsSnapshot | null;
  briefing: BriefingReport | null;
  deltas: BaselineDeltas | null;
  mode: BriefingMode;
  isLoading: boolean;
  onRetrySignals: () => void;
}

function formatPrice(val: number | null): string {
  if (val === null) return '—';
  return val >= 1000
    ? `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : `$${val.toFixed(2)}`;
}

function formatSignedPct(val: number | null, suffix = '%'): string {
  if (val === null) return '—';
  const sign = val > 0 ? '+' : '';
  return `${sign}${val.toFixed(2)}${suffix}`;
}

export function SignalGrid({
  signals,
  briefing,
  deltas,
  mode,
  isLoading,
  onRetrySignals,
}: SignalGridProps) {
  if (!signals && isLoading) {
    return (
      <section
        data-section-label="02 — LIVE SIGNAL GRID"
        aria-label="Signal Grid loading"
        className="grid grid-cols-1 gap-5 lg:grid-cols-3"
      >
        {['Macro & Fed', 'Crypto Watchlist', 'Prediction Odds'].map((title) => (
          <div key={title} className="editorial-panel rounded-2xl p-5" aria-busy="true">
            <h2 className="font-display text-lg font-medium text-[var(--text-primary)]">{title}</h2>
            <div className="mt-4 space-y-3">
              <div className="editorial-card h-20 rounded-xl opacity-50" />
              <div className="editorial-card h-20 rounded-xl opacity-35" />
              <div className="editorial-card h-20 rounded-xl opacity-25" />
            </div>
          </div>
        ))}
      </section>
    );
  }

  const macroStatus = signals?.macro.status ?? 'unavailable';
  const fxStatus = signals?.fx.status ?? 'unavailable';
  const cryptoStatus = signals?.crypto.status ?? 'unavailable';
  const predStatus = signals?.predictions.status ?? 'unavailable';

  const macroSummaryBullets = briefing?.columns.macroFed ?? [];
  const cryptoSummaryBullets = briefing?.columns.cryptoWatchlist ?? [];
  const predSummaryBullets = briefing?.columns.predictionOdds ?? [];

  return (
    <section
      data-section-label="02 — LIVE SIGNAL GRID"
      aria-label="Signal Grid"
      className="space-y-3"
    >
      <div className="flex items-center justify-between px-1">
        <p className="section-index">02 — LIVE SIGNAL GRID</p>
        <span className="font-mono-tabular text-[10px] uppercase tracking-widest text-[var(--text-muted)]">
          3-Column Swiss Terminal
        </span>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Column 1: Macro & Fed */}
        <article className="editorial-panel flex flex-col rounded-2xl p-5">
          <div className="flex items-start justify-between gap-2 border-b border-[var(--border-hairline)] pb-3">
            <div>
              <h2 className="font-display text-lg font-medium text-[var(--text-primary)]">
                Macro &amp; <em className="italic">Fed</em>
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                Fed releases, macro RSS &amp; ECB daily FX
              </p>
            </div>
            <StatusBadge
              status={
                macroStatus === 'live' && fxStatus === 'live'
                  ? 'live'
                  : macroStatus === 'unavailable' && fxStatus === 'unavailable'
                    ? 'unavailable'
                    : 'stale'
              }
              onRetry={onRetrySignals}
              isRetrying={isLoading}
            />
          </div>

          {/* FX Reference Rates */}
          <div className="mt-4 space-y-2">
            <div className="grid grid-cols-3 gap-2">
              {(signals?.fx.pairs ?? []).map((pair) => {
                const bDelta = deltas?.fx[pair.pair]?.deltaPct ?? null;
                return (
                  <div key={pair.pair} className="editorial-card rounded-xl p-2.5">
                    <div className="font-mono-tabular text-[10px] tracking-wider text-[var(--text-muted)]">
                      {pair.pair}
                    </div>
                    <div className="mt-0.5 font-mono-tabular text-sm font-semibold text-[var(--text-primary)]">
                      {pair.rate !== null ? pair.rate.toFixed(pair.pair === 'USD/JPY' ? 2 : 4) : '—'}
                    </div>
                    <div
                      className={`font-mono-tabular text-[11px] ${
                        (pair.changePct ?? 0) >= 0 ? 'text-emerald-300' : 'text-rose-300'
                      }`}
                    >
                      {formatSignedPct(pair.changePct)} d/d
                    </div>
                    {bDelta !== null && (
                      <div className="font-mono-tabular text-[10px] text-[#8f88ff]">
                        Δ {formatSignedPct(bDelta)}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex items-start gap-2 rounded-xl border border-amber-400/25 bg-amber-500/5 p-2.5 text-[11px] leading-relaxed text-amber-200/85">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
              <span>
                {signals?.fx.methodologyNote ??
                  'ECB daily reference FX rates are published once per business day and cannot prove intraday co-movement.'}
              </span>
            </div>
          </div>

          {macroSummaryBullets.length > 0 && (
            <ul className="mt-4 space-y-1.5 border-t border-[var(--border-hairline)] pt-3 text-xs leading-relaxed text-[var(--text-secondary)]">
              {macroSummaryBullets.slice(0, mode === 'quick' ? 3 : 5).map((b, i) => (
                <li key={i}>• {b}</li>
              ))}
            </ul>
          )}

          {/* Live Headlines */}
          <div className="mt-4 space-y-2 border-t border-[var(--border-hairline)] pt-3">
            <div className="font-mono-tabular text-[10px] uppercase tracking-widest text-[var(--text-muted)]">
              Latest Fed &amp; Macro Releases
            </div>
            {signals?.macro.headlines.length ? (
              <ul className="space-y-2">
                {signals.macro.headlines.slice(0, mode === 'quick' ? 4 : 7).map((h) => (
                  <li key={h.id} className="editorial-card rounded-xl p-2.5">
                    <a
                      href={h.url}
                      target="_blank"
                      rel="noreferrer"
                      className="group flex items-start justify-between gap-2 text-xs font-medium text-[var(--text-primary)] hover:text-[#8f88ff]"
                    >
                      <span className="line-clamp-2">{h.title}</span>
                      <ExternalLink
                        className="mt-0.5 h-3 w-3 shrink-0 text-[var(--text-muted)] group-hover:text-[#8f88ff]"
                        aria-hidden="true"
                      />
                    </a>
                    <div className="mt-1 flex items-center justify-between font-mono-tabular text-[10px] text-[var(--text-muted)]">
                      <span>{h.source}</span>
                      <span>
                        {h.publishedAt ? new Date(h.publishedAt).toLocaleDateString() : 'Undated'}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-[var(--text-muted)]">
                {signals?.macro.error ?? 'No Fed/macro RSS items available.'}
              </p>
            )}
          </div>
        </article>

        {/* Column 2: Crypto Watchlist */}
        <article className="editorial-panel flex flex-col rounded-2xl p-5">
          <div className="flex items-start justify-between gap-2 border-b border-[var(--border-hairline)] pb-3">
            <div>
              <h2 className="font-display text-lg font-medium text-[var(--text-primary)]">
                Crypto <em className="italic">Watchlist</em>
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                Coinbase spot, 24h sparklines &amp; baseline deltas
              </p>
            </div>
            <StatusBadge
              status={cryptoStatus}
              onRetry={onRetrySignals}
              isRetrying={isLoading}
            />
          </div>

          <div className="mt-4 space-y-3">
            {(signals?.crypto.assets ?? []).map((asset) => {
              const positive = (asset.change24hPct ?? 0) >= 0;
              const bDelta = deltas?.crypto[asset.symbol];
              return (
                <div key={asset.symbol} className="group editorial-card rounded-xl p-3.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <div>
                      <span className="font-mono-tabular text-sm font-semibold text-[var(--text-primary)]">
                        {asset.symbol}
                      </span>
                      <span className="ml-2 text-xs text-[var(--text-muted)]">{asset.name}</span>
                    </div>
                    <div className="text-right">
                      <div className="font-mono-tabular text-base font-semibold text-[var(--text-primary)]">
                        {formatPrice(asset.price)}
                      </div>
                      <div
                        className={`font-mono-tabular text-xs ${
                          positive ? 'text-emerald-300' : 'text-rose-300'
                        }`}
                      >
                        {formatSignedPct(asset.change24hPct)} (24h)
                      </div>
                    </div>
                  </div>

                  <div className="mt-3">
                    <Sparkline
                      data={asset.sparkline}
                      symbol={asset.symbol}
                      positive={positive}
                      observedAt={asset.observedAt}
                    />
                  </div>

                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 font-mono-tabular text-[10px] text-[var(--text-muted)]">
                    <span>
                      {asset.observedAt
                        ? `Obs: ${new Date(asset.observedAt).toLocaleTimeString()}`
                        : 'Timestamp unavailable'}
                    </span>
                    {bDelta && bDelta.deltaPct !== null ? (
                      <span className="text-[#8f88ff]">
                        vs. baseline: {formatSignedPct(bDelta.deltaPct)}
                      </span>
                    ) : (
                      <span>Status: {asset.status}</span>
                    )}
                  </div>

                  {/* Hover-revealed 24h range metadata */}
                  {(asset.high24h !== null || asset.low24h !== null) && (
                    <div className="mt-1.5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-1.5 font-mono-tabular text-[10px] text-[var(--text-muted)] opacity-75 transition-opacity group-hover:opacity-100">
                      <span>24h L: {formatPrice(asset.low24h)}</span>
                      <span>24h H: {formatPrice(asset.high24h)}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {cryptoSummaryBullets.length > 0 && (
            <ul className="mt-4 space-y-1.5 border-t border-[var(--border-hairline)] pt-3 text-xs leading-relaxed text-[var(--text-secondary)]">
              {cryptoSummaryBullets.slice(0, mode === 'quick' ? 3 : 5).map((b, i) => (
                <li key={i}>• {b}</li>
              ))}
            </ul>
          )}
        </article>

        {/* Column 3: Prediction Odds */}
        <article className="editorial-panel flex flex-col rounded-2xl p-5">
          <div className="flex items-start justify-between gap-2 border-b border-[var(--border-hairline)] pb-3">
            <div>
              <h2 className="font-display text-lg font-medium text-[var(--text-primary)]">
                Prediction <em className="italic">Odds</em>
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                Polymarket active FOMC, CPI &amp; recession contracts
              </p>
            </div>
            <StatusBadge
              status={predStatus}
              onRetry={onRetrySignals}
              isRetrying={isLoading}
            />
          </div>

          {predSummaryBullets.length > 0 && (
            <ul className="mt-4 space-y-1.5 border-b border-[var(--border-hairline)] pb-3 text-xs leading-relaxed text-[var(--text-secondary)]">
              {predSummaryBullets.slice(0, mode === 'quick' ? 3 : 5).map((b, i) => (
                <li key={i}>• {b}</li>
              ))}
            </ul>
          )}

          <div className="mt-4 space-y-2.5">
            {signals?.predictions.markets.length ? (
              signals.predictions.markets
                .slice(0, mode === 'quick' ? 5 : 8)
                .map((market) => {
                  const prob = market.yesProbability ?? 0;
                  const pDelta = deltas?.predictions[market.marketId]?.deltaPctPoints ?? null;

                  return (
                    <div key={market.marketId} className="editorial-card rounded-xl p-3">
                      <div className="flex items-start justify-between gap-2">
                        <a
                          href={market.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs font-medium leading-snug text-[var(--text-primary)] hover:text-[#8f88ff]"
                        >
                          {market.question}
                        </a>
                        <span className="shrink-0 font-mono-tabular text-sm font-semibold text-[#8f88ff]">
                          {market.yesProbability !== null ? `${market.yesProbability}%` : '—'}
                        </span>
                      </div>

                      <div
                        className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10"
                        aria-hidden="true"
                      >
                        <div
                          className="h-full rounded-full bg-[#3a2bff]"
                          style={{ width: `${Math.max(2, Math.min(100, prob))}%` }}
                        />
                      </div>

                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 font-mono-tabular text-[10px] text-[var(--text-muted)]">
                        <span className="uppercase">{market.topic}</span>
                        <div className="flex items-center gap-2">
                          {pDelta !== null && (
                            <span
                              className={
                                pDelta >= 0 ? 'text-emerald-300' : 'text-rose-300'
                              }
                            >
                              {pDelta > 0 ? '+' : ''}
                              {pDelta.toFixed(1)} pp vs. baseline
                            </span>
                          )}
                          {market.volume24hr !== null && (
                            <span>Vol24h: ${market.volume24hr.toLocaleString()}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
            ) : (
              <p className="text-xs text-[var(--text-muted)]">
                {signals?.predictions.error ?? 'No active FOMC/CPI/recession markets returned.'}
              </p>
            )}
          </div>
        </article>
      </div>
    </section>
  );
}
