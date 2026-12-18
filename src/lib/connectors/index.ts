import { fetchCryptoSignals } from './coinbase';
import { fetchFxSignals } from './fx';
import { fetchMacroRssSignals } from './rss';
import { fetchPolymarketSignals } from './polymarket';
import type { SignalsSnapshot } from '@/types';

export async function collectLiveSignals(): Promise<SignalsSnapshot> {
  const fetchedAt = new Date().toISOString();

  const [crypto, fx, macro, predictions] = await Promise.all([
    fetchCryptoSignals(),
    fetchFxSignals(),
    fetchMacroRssSignals(),
    fetchPolymarketSignals(),
  ]);

  const sources = [
    ...crypto.citations,
    ...fx.citations,
    ...macro.citations,
    ...predictions.citations,
  ];

  return {
    fetchedAt,
    crypto: {
      status: crypto.status,
      assets: crypto.assets,
      error: crypto.error,
    },
    fx: {
      status: fx.status,
      pairs: fx.pairs,
      methodologyNote: fx.methodologyNote,
      error: fx.error,
    },
    macro: {
      status: macro.status,
      headlines: macro.headlines,
      error: macro.error,
    },
    predictions: {
      status: predictions.status,
      markets: predictions.markets,
      error: predictions.error,
    },
    sources,
  };
}
