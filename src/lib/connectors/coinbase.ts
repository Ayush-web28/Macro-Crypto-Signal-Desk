import { fetchJsonWithTimeout, isTimestampStale } from '@/lib/fetch-utils';
import type { CryptoAssetSignal, FeedStatus, SourceCitation } from '@/types';

interface CoinbaseTickerResponse {
  price?: string;
  time?: string;
  volume?: string;
}

interface CoinbaseStatsResponse {
  open?: string;
  high?: string;
  low?: string;
  last?: string;
  volume?: string;
}

// [timestamp_sec, low, high, open, close, volume]
type CoinbaseCandle = [number, number, number, number, number, number];

const ASSETS: Array<{ symbol: CryptoAssetSignal['symbol']; name: string }> = [
  { symbol: 'BTC-USD', name: 'Bitcoin' },
  { symbol: 'ETH-USD', name: 'Ethereum' },
  { symbol: 'SOL-USD', name: 'Solana' },
];

function toNumber(val: string | number | undefined | null): number | null {
  if (val === undefined || val === null) return null;
  const num = typeof val === 'number' ? val : Number.parseFloat(val);
  return Number.isFinite(num) ? num : null;
}

async function fetchSingleAsset(
  symbol: CryptoAssetSignal['symbol'],
  name: string
): Promise<CryptoAssetSignal> {
  const baseUrl = `https://api.exchange.coinbase.com/products/${symbol}`;
  const sourceUrl = `https://www.coinbase.com/advanced-trade/spot/${symbol}`;

  try {
    const [tickerRes, statsRes, candlesRes] = await Promise.allSettled([
      fetchJsonWithTimeout<CoinbaseTickerResponse>(`${baseUrl}/ticker`, 6500),
      fetchJsonWithTimeout<CoinbaseStatsResponse>(`${baseUrl}/stats`, 6500),
      fetchJsonWithTimeout<CoinbaseCandle[]>(`${baseUrl}/candles?granularity=3600`, 6500),
    ]);

    const ticker = tickerRes.status === 'fulfilled' ? tickerRes.value : null;
    const stats = statsRes.status === 'fulfilled' ? statsRes.value : null;
    const candles = candlesRes.status === 'fulfilled' && Array.isArray(candlesRes.value)
      ? candlesRes.value
      : [];

    const price = toNumber(ticker?.price) ?? toNumber(stats?.last);
    const open24h = toNumber(stats?.open);
    const high24h = toNumber(stats?.high);
    const low24h = toNumber(stats?.low);
    const volume24h = toNumber(ticker?.volume) ?? toNumber(stats?.volume);
    const observedAt = ticker?.time ?? (price !== null ? new Date().toISOString() : null);

    const change24hPct =
      price !== null && open24h !== null && open24h > 0
        ? ((price - open24h) / open24h) * 100
        : null;

    // Candles come newest-first; take latest 24 and sort ascending for left-to-right sparkline
    const sparkline = candles
      .slice(0, 24)
      .sort((a, b) => a[0] - b[0])
      .map((c) => c[4])
      .filter((n) => Number.isFinite(n));

    let status: FeedStatus = 'live';
    if (price === null) {
      status = 'unavailable';
    } else if (isTimestampStale(observedAt, 15 * 60 * 1000)) {
      status = 'stale';
    }

    return {
      symbol,
      name,
      price,
      open24h,
      high24h,
      low24h,
      volume24h,
      change24hPct,
      sparkline,
      observedAt,
      status,
      sourceUrl,
    };
  } catch (err) {
    return {
      symbol,
      name,
      price: null,
      open24h: null,
      high24h: null,
      low24h: null,
      volume24h: null,
      change24hPct: null,
      sparkline: [],
      observedAt: null,
      status: 'unavailable',
      sourceUrl,
      error: err instanceof Error ? err.message : 'Coinbase fetch failed',
    };
  }
}

export async function fetchCryptoSignals(): Promise<{
  status: FeedStatus;
  assets: CryptoAssetSignal[];
  citations: SourceCitation[];
  error?: string;
}> {
  const assets = await Promise.all(ASSETS.map((a) => fetchSingleAsset(a.symbol, a.name)));

  const liveCount = assets.filter((a) => a.status === 'live').length;
  const unavailableCount = assets.filter((a) => a.status === 'unavailable').length;

  let status: FeedStatus = 'live';
  if (unavailableCount === assets.length) status = 'unavailable';
  else if (liveCount < assets.length) status = 'stale';

  const citations: SourceCitation[] = assets.map((asset) => ({
    id: `coinbase-${asset.symbol.toLowerCase()}`,
    title: `Coinbase Spot ${asset.symbol} (${asset.name})`,
    provider: 'Coinbase Exchange Public API',
    url: asset.sourceUrl,
    observedAt: asset.observedAt,
    status: asset.status,
    category: 'crypto',
    note: asset.error,
  }));

  return {
    status,
    assets,
    citations,
    error: unavailableCount === assets.length ? 'All Coinbase spot feeds unavailable' : undefined,
  };
}
