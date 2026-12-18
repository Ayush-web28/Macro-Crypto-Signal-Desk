'use client';

import React, { useId, useState } from 'react';

interface SparklineProps {
  data: number[];
  symbol: string;
  positive?: boolean;
}

export function Sparkline({ data, symbol, positive = true }: SparklineProps) {
  const gradientId = useId();
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (!data || data.length < 2) {
    return (
      <div
        className="flex h-12 items-center justify-center rounded-lg border border-dashed border-[var(--border-subtle)] text-[11px] font-mono-tabular text-[var(--text-muted)]"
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

  const points = data.map((val, idx) => {
    const x = (idx / (data.length - 1)) * width;
    const y = height - padY - ((val - min) / range) * (height - padY * 2);
    return { x, y, val };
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
              stroke="rgba(242, 239, 233, 0.2)"
              strokeDasharray="2 2"
            />
            <circle
              cx={activePoint.x}
              cy={activePoint.y}
              r="3.2"
              fill={strokeColor}
              stroke="#0b0d10"
              strokeWidth="1.5"
            />
          </>
        )}
      </svg>
      {activePoint && (
        <div className="pointer-events-none absolute -top-6 right-0 rounded bg-zinc-900/95 px-1.5 py-0.5 font-mono-tabular text-[10px] text-[var(--text-primary)] ring-1 ring-white/15">
          ${activePoint.val.toLocaleString('en-US', { maximumFractionDigits: 2 })}
        </div>
      )}
    </div>
  );
}
