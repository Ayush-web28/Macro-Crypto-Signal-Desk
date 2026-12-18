import { fetchJsonWithTimeout } from '@/lib/fetch-utils';
import type { FeedStatus, FxPairSignal, SourceCitation } from '@/types';

interface FrankfurterRangeResponse {
  base: string;
  start_date: string;
  end_date: string;
  rates: Record<string, Record<string, number>>;
}

interface FrankfurterLatestResponse {
  base: string;
  date: string;
  rates: Record<string, number>;
}

const FX_METHODOLOGY_NOTE =
  'ECB daily reference rates (via Frankfurter) are published once per TARGET business day (~16:00 CET) and cannot prove intraday co-movement with 24/7 crypto spot prices.';

function formatDateYmd(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function daysSince(ymd: string | null): number {
  if (!ymd) return 999;
  const t = Date.parse(`${ymd}T16:00:00Z`);
  if (Number.isNaN(t)) return 999;
  return (Date.now() - t) / (1000 * 60 * 60 * 24);
}

export async function fetchFxSignals(): Promise<{
  status: FeedStatus;
  pairs: FxPairSignal[];
  methodologyNote: string;
  citations: SourceCitation[];
  error?: string;
}> {
  const sourceUrl = 'https://www.frankfurter.app/';
  const observedAt = new Date().toISOString();

  try {
    // Fetch last ~7 calendar days to capture at least 2 ECB business days
    const startDate = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000);
    const rangeUrl = `https://api.frankfurter.app/${formatDateYmd(startDate)}..?from=USD&to=EUR,JPY,GBP`;

    let dates: string[] = [];
    let ratesByDate: Record<string, Record<string, number>> = {};

    try {
      const rangeData = await fetchJsonWithTimeout<FrankfurterRangeResponse>(rangeUrl, 6500);
      ratesByDate = rangeData.rates ?? {};
      dates = Object.keys(ratesByDate).sort();
    } catch {
      const latestData = await fetchJsonWithTimeout<FrankfurterLatestResponse>(
        'https://api.frankfurter.app/latest?from=USD&to=EUR,JPY,GBP',
        6500
      );
      if (latestData?.date && latestData?.rates) {
        dates = [latestData.date];
        ratesByDate = { [latestData.date]: latestData.rates };
      }
    }

    const latestDate = dates.at(-1) ?? null;
    const prevDate = dates.length >= 2 ? dates[dates.length - 2] : null;
    const latestRates = latestDate ? ratesByDate[latestDate] : null;
    const prevRates = prevDate ? ratesByDate[prevDate] : null;

    if (!latestDate || !latestRates) {
      throw new Error('Frankfurter returned no FX rates');
    }

    // ECB reference rates are considered current within 4 calendar days (accounts for weekends/holidays)
    const ageDays = daysSince(latestDate);
    const baseStatus: FeedStatus = ageDays <= 4.5 ? 'live' : 'stale';

    const buildPair = (
      pair: FxPairSignal['pair'],
      computeRate: (r: Record<string, number>) => number | null
    ): FxPairSignal => {
      const rate = computeRate(latestRates);
      const previousRate = prevRates ? computeRate(prevRates) : null;
      const changePct =
        rate !== null && previousRate !== null && previousRate > 0
          ? ((rate - previousRate) / previousRate) * 100
          : null;

      return {
        pair,
        rate,
        previousRate,
        changePct,
        referenceDate: latestDate,
        observedAt,
        isDailyReference: true,
        status: rate !== null ? baseStatus : 'unavailable',
        sourceUrl,
      };
    };

    const pairs: FxPairSignal[] = [
      buildPair('EUR/USD', (r) => (r.EUR && r.EUR > 0 ? Number((1 / r.EUR).toFixed(4)) : null)),
      buildPair('USD/JPY', (r) => (r.JPY && r.JPY > 0 ? Number(r.JPY.toFixed(2)) : null)),
      buildPair('GBP/USD', (r) => (r.GBP && r.GBP > 0 ? Number((1 / r.GBP).toFixed(4)) : null)),
    ];

    const citations: SourceCitation[] = [
      {
        id: 'frankfurter-ecb-fx',
        title: `ECB Daily Reference FX Rates (as of ${latestDate})`,
        provider: 'Frankfurter / European Central Bank',
        url: sourceUrl,
        observedAt: `${latestDate}T16:00:00Z`,
        status: baseStatus,
        category: 'fx',
        note: FX_METHODOLOGY_NOTE,
      },
    ];

    return {
      status: baseStatus,
      pairs,
      methodologyNote: FX_METHODOLOGY_NOTE,
      citations,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'FX feed unavailable';
    const fallbackPairs: FxPairSignal[] = (['EUR/USD', 'USD/JPY', 'GBP/USD'] as const).map((pair) => ({
      pair,
      rate: null,
      previousRate: null,
      changePct: null,
      referenceDate: null,
      observedAt: null,
      isDailyReference: true,
      status: 'unavailable',
      sourceUrl,
      error: message,
    }));

    return {
      status: 'unavailable',
      pairs: fallbackPairs,
      methodologyNote: FX_METHODOLOGY_NOTE,
      citations: [
        {
          id: 'frankfurter-ecb-fx',
          title: 'ECB Daily Reference FX Rates',
          provider: 'Frankfurter / European Central Bank',
          url: sourceUrl,
          observedAt: null,
          status: 'unavailable',
          category: 'fx',
          note: message,
        },
      ],
      error: message,
    };
  }
}
