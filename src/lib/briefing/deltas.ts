import type { BaselineDeltas, BriefingReport, SignalsSnapshot } from '@/types';

export function computeBaselineDeltas(
  current: SignalsSnapshot,
  baseline: BriefingReport | null
): BaselineDeltas {
  const crypto: BaselineDeltas['crypto'] = {};
  const fx: BaselineDeltas['fx'] = {};
  const predictions: BaselineDeltas['predictions'] = {};

  const prevCryptoMap = new Map(
    (baseline?.signals?.crypto?.assets ?? []).map((a) => [a.symbol, a])
  );
  for (const asset of current.crypto.assets) {
    const prev = prevCryptoMap.get(asset.symbol);
    const previousPrice = prev?.price ?? null;
    const currentPrice = asset.price;
    const deltaAbs =
      previousPrice !== null && currentPrice !== null
        ? Number((currentPrice - previousPrice).toFixed(4))
        : null;
    const deltaPct =
      previousPrice !== null && currentPrice !== null && previousPrice > 0
        ? Number((((currentPrice - previousPrice) / previousPrice) * 100).toFixed(2))
        : null;

    crypto[asset.symbol] = {
      previousPrice,
      currentPrice,
      deltaAbs,
      deltaPct,
    };
  }

  const prevFxMap = new Map(
    (baseline?.signals?.fx?.pairs ?? []).map((p) => [p.pair, p])
  );
  for (const pair of current.fx.pairs) {
    const prev = prevFxMap.get(pair.pair);
    const previousRate = prev?.rate ?? null;
    const currentRate = pair.rate;
    const deltaAbs =
      previousRate !== null && currentRate !== null
        ? Number((currentRate - previousRate).toFixed(4))
        : null;
    const deltaPct =
      previousRate !== null && currentRate !== null && previousRate > 0
        ? Number((((currentRate - previousRate) / previousRate) * 100).toFixed(2))
        : null;

    fx[pair.pair] = {
      previousRate,
      currentRate,
      deltaAbs,
      deltaPct,
    };
  }

  const prevPredMap = new Map(
    (baseline?.signals?.predictions?.markets ?? []).map((m) => [m.marketId, m])
  );
  for (const market of current.predictions.markets) {
    const prev = prevPredMap.get(market.marketId);
    const previousYesProb = prev?.yesProbability ?? null;
    const currentYesProb = market.yesProbability;
    const deltaPctPoints =
      previousYesProb !== null && currentYesProb !== null
        ? Number((currentYesProb - previousYesProb).toFixed(1))
        : null;

    predictions[market.marketId] = {
      previousYesProb,
      currentYesProb,
      deltaPctPoints,
    };
  }

  return {
    baselineId: baseline?.id ?? null,
    baselineGeneratedAt: baseline?.generatedAt ?? null,
    crypto,
    fx,
    predictions,
  };
}
