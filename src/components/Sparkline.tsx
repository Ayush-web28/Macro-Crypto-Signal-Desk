'use client';

import React, { useId, useState } from 'react';

interface SparklineProps {
  data: number[];
  symbol: string;
  positive?: boolean;
  observedAt?: string | null;
}

export function Sparkline({
  data,
  symbol,
  positive = true,
  observedAt = null,
}: SparklineProps) {
  const gradientId = useId();
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (!data || data.length < 2) {
    return (
      <div
        className="flex h-12 items-center justify-center rounded-lg border border-dashed border-[var(--border-hairline)] text-[11px] font-mono-tabular text-[var(--text-muted)]"
        aria-label={`${symbol} 24-hour sparkline unavailable`}
      >
        No 24h candle history
      </div>
    );
  }

  const width = 220;
  const height = 48;
  const padY = 5;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const parsedBaseMs = observedAt ? Date.parse(observedAt) : Number.NaN;
  const hasBaseTime = Number.isFinite(parsedBaseMs);

  const points = data.map((val, idx) => {
    const x = (idx / (data.length - 1)) * width;
    const y = height - padY - ((val - min) / range) * (height - padY * 2);
    const hoursAgo = data.length - 1 - idx;
    const pointTime = hasBaseTime
      ? new Date(parsedBaseMs - hoursAgo * 3600 * 1000).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        })
      : hoursAgo === 0
        ? 'Now'
        : `-${hoursAgo}h`;
    return { x, y, val, pointTime };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;

  const strokeColor = positive ? '#34d399' : '#fb7185';
  const activePoint = hoverIdx !== null ? points[hoverIdx] : null;

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const idx = Math.round(relX * (points.length - 1));
    setHoverIdx(idx);
  };

  const handleKeyDown = (e: React.KeyboardEvent<SVGSVGElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setHoverIdx((prev) => (prev === null ? 0 : Math.min(points.length - 1, prev + 1)));
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setHoverIdx((prev) => (prev === null ? points.length - 1 : Math.max(0, prev - 1)));
    } else if (e.key === 'Escape') {
      setHoverIdx(null);
    }
  };

  return (
    <div className="relative">
      <svg
        role="img"
        tabIndex={0}
        aria-label={`${symbol} 24-hour sparkline. Use left and right arrow keys to inspect hourly prices.`}
        viewBox={`0 0 ${width} ${height}`}
        className="h-12 w-full overflow-visible cursor-crosshair rounded"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoverIdx(null)}
        onBlur={() => setHoverIdx(null)}
        onKeyDown={handleKeyDown}
      >
        <title>
          {symbol} 24-hour hourly close sparkline from{' '}
          {min.toLocaleString('en-US', { maximumFractionDigits: 2 })} to{' '}
          {max.toLocaleString('en-US', { maximumFractionDigits: 2 })}
        </title>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0.28" />
            <stop offset="100%" stopColor={strokeColor} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={areaPath} fill={`url(#${gradientId})`} />
        <path
          d={linePath}
          fill="none"
          stroke={strokeColor}
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {activePoint && (
          <>
            <line
              x1={activePoint.x}
              y1={0}
              x2={activePoint.x}
              y2={height}
              stroke="rgba(244, 240, 232, 0.25)"
              strokeDasharray="2 2"
            />
            <circle
              cx={activePoint.x}
              cy={activePoint.y}
              r="3.4"
              fill={strokeColor}
              stroke="#0c0d0f"
              strokeWidth="1.5"
            />
          </>
        )}
      </svg>
      {activePoint && (
        <div className="pointer-events-none absolute -top-7 right-0 rounded-md border border-[var(--border-strong)] bg-[var(--surface-base)]/95 px-2 py-0.5 font-mono-tabular text-[10px] text-[var(--text-primary)] shadow-lg">
          {activePoint.pointTime} · ${activePoint.val.toLocaleString('en-US', { maximumFractionDigits: 2 })}
        </div>
      )}
    </div>
  );
}
