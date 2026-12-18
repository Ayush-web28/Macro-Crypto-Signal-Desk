export type BriefingMode = 'quick' | 'deep';

export type ConfidenceLevel = 'low' | 'medium' | 'high';

export type FeedStatus = 'live' | 'stale' | 'unavailable';

export interface SourceCitation {
  id: string;
  title: string;
  provider: string;
  url: string;
  observedAt: string | null;
  status: FeedStatus;
  category: 'crypto' | 'fx' | 'macro' | 'prediction' | 'user_context';
  note?: string;
}

export interface CryptoAssetSignal {
  symbol: 'BTC-USD' | 'ETH-USD' | 'SOL-USD';
  name: string;
  price: number | null;
  open24h: number | null;
  high24h: number | null;
  low24h: number | null;
  volume24h: number | null;
  change24hPct: number | null;
  sparkline: number[];
  observedAt: string | null;
  status: FeedStatus;
  sourceUrl: string;
  error?: string;
}

export interface FxPairSignal {
  pair: 'EUR/USD' | 'USD/JPY' | 'GBP/USD';
  rate: number | null;
  previousRate: number | null;
  changePct: number | null;
  referenceDate: string | null;
  observedAt: string | null;
  isDailyReference: true;
  status: FeedStatus;
  sourceUrl: string;
  error?: string;
}

export interface MacroHeadline {
  id: string;
  title: string;
  url: string;
  publishedAt: string | null;
  source: string;
  summary: string;
  category: 'fed' | 'inflation' | 'macro' | 'crypto';
}

export interface PredictionMarketSignal {
  marketId: string;
  question: string;
  url: string;
  yesProbability: number | null; // 0 to 100
  noProbability: number | null; // 0 to 100
  volume24hr: number | null;
  endDate: string | null;
  updatedAt: string | null;
  topic: 'fomc' | 'inflation' | 'recession' | 'rates';
  status: FeedStatus;
}

export interface SignalsSnapshot {
  fetchedAt: string;
  crypto: {
    status: FeedStatus;
    assets: CryptoAssetSignal[];
    error?: string;
  };
  fx: {
    status: FeedStatus;
    pairs: FxPairSignal[];
    methodologyNote: string;
    error?: string;
  };
  macro: {
    status: FeedStatus;
    headlines: MacroHeadline[];
    error?: string;
  };
  predictions: {
    status: FeedStatus;
    markets: PredictionMarketSignal[];
    error?: string;
  };
  sources: SourceCitation[];
}

export interface BaselineDeltas {
  baselineId: string | null;
  baselineGeneratedAt: string | null;
  crypto: Record<
    string,
    {
      previousPrice: number | null;
      currentPrice: number | null;
      deltaAbs: number | null;
      deltaPct: number | null;
    }
  >;
  fx: Record<
    string,
    {
      previousRate: number | null;
      currentRate: number | null;
      deltaAbs: number | null;
      deltaPct: number | null;
    }
  >;
  predictions: Record<
    string,
    {
      previousYesProb: number | null;
      currentYesProb: number | null;
      deltaPctPoints: number | null;
    }
  >;
}

export interface UserContextSummary {
  fileName: string;
  fileType: string;
  itemCount: number;
  highlights: string[];
  rawPreview: string;
}

export interface BriefingReport {
  id: string;
  generatedAt: string;
  mode: BriefingMode;
  question: string;
  userContext?: UserContextSummary | null;
  confidence: {
    level: ConfidenceLevel;
    rationale: string;
    freshnessScore: string;
    coverageScore: string;
    agreementScore: string;
  };
  summary: {
    headline: string;
    observedChanges: string[];
    interpretations: string[];
    competingHypotheses?: string[];
    crossSignalNotes?: string[];
    uncertaintyNotes: string[];
  };
  columns: {
    macroFed: string[];
    cryptoWatchlist: string[];
    predictionOdds: string[];
  };
  signals: SignalsSnapshot;
  deltas: BaselineDeltas;
  synthesizer: 'gemini' | 'deterministic-fallback';
  modelName?: string;
}
