import type { BriefingReport, ConfidenceLevel, SignalsSnapshot } from '@/types';

export function computeEvidenceConfidence(
  signals: SignalsSnapshot
): BriefingReport['confidence'] {
  const pillarStatuses = [
    signals.crypto.status,
    signals.fx.status,
    signals.macro.status,
    signals.predictions.status,
  ];

  const liveCount = pillarStatuses.filter((s) => s === 'live').length;
  const availableCount = pillarStatuses.filter((s) => s !== 'unavailable').length;

  const btc = signals.crypto.assets.find((a) => a.symbol === 'BTC-USD');
  const eth = signals.crypto.assets.find((a) => a.symbol === 'ETH-USD');
  const btcChg = btc?.change24hPct ?? null;
  const ethChg = eth?.change24hPct ?? null;

  let agreementScore = 'Mixed / Insufficient';
  let agreementNumeric = 1;
  if (btcChg !== null && ethChg !== null) {
    const sameSign = (btcChg >= 0 && ethChg >= 0) || (btcChg < 0 && ethChg < 0);
    agreementScore = sameSign
      ? 'Aligned across major crypto spot pairs'
      : 'Divergent between BTC-USD and ETH-USD';
    agreementNumeric = sameSign ? 2 : 1;
  }

  const freshnessScore = `${liveCount}/4 feeds live`;
  const coverageScore = `${availableCount}/4 pillars available`;

  let level: ConfidenceLevel = 'low';
  if (liveCount >= 3 && availableCount === 4 && agreementNumeric === 2) {
    level = 'high';
  } else if (availableCount >= 3 && liveCount >= 2) {
    level = 'medium';
  }

  const rationale = `Rated ${level.toUpperCase()} based strictly on evidence freshness (${freshnessScore}), pillar coverage (${coverageScore}), and cross-asset direction (${agreementScore.toLowerCase()}) — not as a price forecast. Note: ECB daily reference FX cannot verify intraday co-movement.`;

  return {
    level,
    rationale,
    freshnessScore,
    coverageScore,
    agreementScore,
  };
}
