import { fetchJsonWithTimeout } from '@/lib/fetch-utils';
import type { FeedStatus, PredictionMarketSignal, SourceCitation } from '@/types';

interface GammaMarket {
  id?: string;
  conditionId?: string;
  question?: string;
  slug?: string;
  outcomePrices?: string | string[];
  outcomes?: string | string[];
  volume24hr?: number | string;
  endDate?: string;
  updatedAt?: string;
  active?: boolean;
  closed?: boolean;
  events?: Array<{ slug?: string }>;
}

const MACRO_KEYWORDS: Array<{
  pattern: RegExp;
  topic: PredictionMarketSignal['topic'];
}> = [
  { pattern: /\b(fomc|fed|federal reserve|powell|rate cut|rate hike|basis points|bps)\b/i, topic: 'fomc' },
  { pattern: /\b(cpi|pce|inflation|consumer price)\b/i, topic: 'inflation' },
  { pattern: /\b(recession|gdp|unemployment|hard landing)\b/i, topic: 'recession' },
  { pattern: /\b(interest rate|fed funds|treasury|yield)\b/i, topic: 'rates' },
];

function parseJsonArray(raw: string | string[] | undefined): string[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.map(String);
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function classifyTopic(question: string): PredictionMarketSignal['topic'] | null {
  for (const rule of MACRO_KEYWORDS) {
    if (rule.pattern.test(question)) {
      return rule.topic;
    }
  }
  return null;
}

export async function fetchPolymarketSignals(): Promise<{
  status: FeedStatus;
  markets: PredictionMarketSignal[];
  citations: SourceCitation[];
  error?: string;
}> {
  const apiUrl =
    'https://gamma-api.polymarket.com/markets?active=true&closed=false&limit=100&order=volume24hr&ascending=false';
  const observedAt = new Date().toISOString();

  try {
    const rawMarkets = await fetchJsonWithTimeout<GammaMarket[]>(apiUrl, 7500);
    if (!Array.isArray(rawMarkets)) {
      throw new Error('Unexpected Polymarket Gamma response format');
    }

    const filtered: PredictionMarketSignal[] = [];

    for (const m of rawMarkets) {
      if (!m.question || m.closed || m.active === false) continue;
      const topic = classifyTopic(m.question);
      if (!topic) continue;

      const prices = parseJsonArray(m.outcomePrices).map((p) => Number.parseFloat(p));
      const yesProbRaw = Number.isFinite(prices[0]) ? prices[0] : null;
      const noProbRaw = Number.isFinite(prices[1]) ? prices[1] : null;

      const yesProbability =
        yesProbRaw !== null ? Number((yesProbRaw * 100).toFixed(1)) : null;
      const noProbability =
        noProbRaw !== null ? Number((noProbRaw * 100).toFixed(1)) : null;

      const eventSlug = m.events?.[0]?.slug;
      const url = eventSlug
        ? `https://polymarket.com/event/${eventSlug}`
        : m.slug
          ? `https://polymarket.com/market/${m.slug}`
          : 'https://polymarket.com';

      const vol =
        typeof m.volume24hr === 'number'
          ? m.volume24hr
          : typeof m.volume24hr === 'string'
            ? Number.parseFloat(m.volume24hr)
            : null;

      filtered.push({
        marketId: m.conditionId || m.id || m.slug || m.question.slice(0, 32),
        question: m.question,
        url,
        yesProbability,
        noProbability,
        volume24hr: vol !== null && Number.isFinite(vol) ? Math.round(vol) : null,
        endDate: m.endDate ?? null,
        updatedAt: m.updatedAt ?? observedAt,
        topic,
        status: yesProbability !== null ? 'live' : 'stale',
      });

      if (filtered.length >= 8) break;
    }

    const status: FeedStatus = filtered.length > 0 ? 'live' : 'stale';

    const citations: SourceCitation[] = [
      {
        id: 'polymarket-gamma',
        title: `Polymarket Active Macro & Fed Markets (${filtered.length} matched)`,
        provider: 'Polymarket Gamma Public API',
        url: 'https://polymarket.com',
        observedAt,
        status,
        category: 'prediction',
        note:
          filtered.length === 0
            ? 'No active FOMC/CPI/recession markets matched in top 100 by 24h volume'
            : undefined,
      },
    ];

    return {
      status,
      markets: filtered,
      citations,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Polymarket Gamma API unavailable';
    return {
      status: 'unavailable',
      markets: [],
      citations: [
        {
          id: 'polymarket-gamma',
          title: 'Polymarket Active Macro & Fed Markets',
          provider: 'Polymarket Gamma Public API',
          url: 'https://polymarket.com',
          observedAt: null,
          status: 'unavailable',
          category: 'prediction',
          note: message,
        },
      ],
      error: message,
    };
  }
}
