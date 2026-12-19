import { GoogleGenAI } from '@google/genai';
import type {
  BaselineDeltas,
  BriefingMode,
  BriefingReport,
  SignalsSnapshot,
  UserContextSummary,
} from '@/types';
import { computeEvidenceConfidence } from './confidence';

interface SynthesizedBody {
  headline: string;
  observedChanges: string[];
  interpretations: string[];
  competingHypotheses?: string[];
  crossSignalNotes?: string[];
  uncertaintyNotes: string[];
  columns: {
    macroFed: string[];
    cryptoWatchlist: string[];
    predictionOdds: string[];
  };
}

function fmtUsd(val: number | null): string {
  if (val === null) return 'N/A';
  return val >= 1000
    ? `$${val.toLocaleString('en-US', { maximumFractionDigits: 2 })}`
    : `$${val.toFixed(2)}`;
}

function fmtPct(val: number | null): string {
  if (val === null) return 'N/A';
  const sign = val > 0 ? '+' : '';
  return `${sign}${val.toFixed(2)}%`;
}

function buildDeterministicBriefing(
  mode: BriefingMode,
  question: string,
  signals: SignalsSnapshot,
  deltas: BaselineDeltas,
  userContext?: UserContextSummary | null
): SynthesizedBody {
  const btc = signals.crypto.assets.find((a) => a.symbol === 'BTC-USD');
  const eth = signals.crypto.assets.find((a) => a.symbol === 'ETH-USD');
  const sol = signals.crypto.assets.find((a) => a.symbol === 'SOL-USD');
  const eurusd = signals.fx.pairs.find((p) => p.pair === 'EUR/USD');
  const topMarkets = signals.predictions.markets.slice(0, 3);
  const topHeadlines = signals.macro.headlines.slice(0, 3);

  const qLower = question.toLowerCase();
  const asksFedOrPolymarket = /\b(fed|fomc|polymarket|rate|cut|hike|odds|powell)\b/.test(qLower);
  const asksFxOrEur = /\b(eur|usd|fx|jpy|gbp|ecb|dollar|currency|co-movement)\b/.test(qLower);
  const asksAltOrCrypto = /\b(eth|sol|alt|ethereum|solana|crypto|dominance|rotation)\b/.test(qLower);
  const asksInflationOrRecession = /\b(cpi|pce|inflation|recession|macro|gdp|jobs)\b/.test(qLower);

  const btcDelta = deltas.crypto['BTC-USD']?.deltaPct ?? null;
  const btcDirection =
    btc?.change24hPct !== null && btc?.change24hPct !== undefined
      ? btc.change24hPct >= 0
        ? 'advanced'
        : 'pulled back'
      : 'traded';

  let headline: string;
  if (asksFedOrPolymarket && topMarkets.length > 0) {
    const m0 = topMarkets[0];
    const mDelta = deltas.predictions[m0.marketId]?.deltaPctPoints ?? null;
    headline = `Polymarket prices "${m0.question}" at ${m0.yesProbability ?? 'N/A'}% Yes${
      mDelta !== null ? ` (${mDelta > 0 ? '+' : ''}${mDelta.toFixed(1)} pp vs. baseline)` : ''
    }, while BTC-USD trades at ${fmtUsd(btc?.price ?? null)} (${fmtPct(btc?.change24hPct ?? null)} 24h).`;
  } else if (asksAltOrCrypto && eth && sol) {
    headline = `Crypto cross-section: BTC-USD ${fmtUsd(btc?.price ?? null)} (${fmtPct(btc?.change24hPct ?? null)}), ETH-USD ${fmtUsd(eth.price)} (${fmtPct(eth.change24hPct)}), and SOL-USD ${fmtUsd(sol.price)} (${fmtPct(sol.change24hPct)}) over 24h.`;
  } else if (asksInflationOrRecession && topHeadlines.length > 0) {
    headline = `Macro & inflation focus: "${topHeadlines[0].title}" (${topHeadlines[0].source}) alongside BTC-USD at ${fmtUsd(btc?.price ?? null)} and ${signals.predictions.markets.length} active macro contracts.`;
  } else if (btc?.price !== null && btc?.price !== undefined) {
    headline = `BTC-USD ${btcDirection} to ${fmtUsd(btc.price)} (${fmtPct(btc.change24hPct)} 24h) alongside ${
      eurusd?.rate ? `ECB EUR/USD at ${eurusd.rate.toFixed(4)}` : 'unavailable ECB FX'
    } and ${signals.predictions.markets.length} active macro Polymarket contracts.`;
  } else {
    headline = `Signal desk snapshot collected at ${signals.fetchedAt}; Coinbase BTC-USD spot is currently unavailable.`;
  }

  const observedChanges: string[] = [
    btc?.price !== null && btc?.price !== undefined
      ? `BTC-USD spot is ${fmtUsd(btc.price)} (${fmtPct(btc.change24hPct)} over 24h${
          btcDelta !== null ? `, ${fmtPct(btcDelta)} vs. prior saved baseline` : ''
        }) as of ${btc.observedAt ?? signals.fetchedAt}.`
      : 'BTC-USD spot feed from Coinbase is currently unavailable.',
    eurusd?.rate !== null && eurusd?.rate !== undefined
      ? `ECB daily reference EUR/USD is ${eurusd.rate.toFixed(4)} (${fmtPct(
          eurusd.changePct
        )} vs. prior ECB business day, reference date ${eurusd.referenceDate ?? 'unknown'}).`
      : 'ECB/Frankfurter daily reference FX feed is currently unavailable.',
    topMarkets.length > 0
      ? `Top Polymarket macro contract "${topMarkets[0].question}" prices Yes at ${
          topMarkets[0].yesProbability ?? 'N/A'
        }%${
          deltas.predictions[topMarkets[0].marketId]?.deltaPctPoints !== null &&
          deltas.predictions[topMarkets[0].marketId]?.deltaPctPoints !== undefined
            ? ` (${
                (deltas.predictions[topMarkets[0].marketId]?.deltaPctPoints ?? 0) > 0 ? '+' : ''
              }${deltas.predictions[topMarkets[0].marketId]?.deltaPctPoints?.toFixed(1)} pp vs. baseline)`
            : ''
        }.`
      : 'No active Fed/CPI/recession Polymarket contracts were returned.',
  ];

  if (asksAltOrCrypto && eth && sol) {
    observedChanges.splice(
      1,
      0,
      `ETH-USD is ${fmtUsd(eth.price)} (${fmtPct(eth.change24hPct)} 24h) and SOL-USD is ${fmtUsd(
        sol.price
      )} (${fmtPct(sol.change24hPct)} 24h).`
    );
  }

  if ((mode === 'deep' || asksInflationOrRecession || asksFedOrPolymarket) && topHeadlines.length > 0) {
    observedChanges.push(
      `Latest Fed/macro RSS item: "${topHeadlines[0].title}" (${topHeadlines[0].source}).`
    );
  }

  if (userContext) {
    observedChanges.push(
      `User-supplied local context (${userContext.fileName}, ${userContext.itemCount} parsed entries) was included in this desk run.`
    );
  }

  const interpretations: string[] = [];
  if (asksFedOrPolymarket) {
    interpretations.push(
      topMarkets.length > 0
        ? `In response to "${question}", Polymarket's ${topMarkets[0].yesProbability ?? 'N/A'}% pricing on "${topMarkets[0].question}" anchors near-term rate expectations; watch whether baseline pp deltas widen alongside Fed press releases.`
        : `In response to "${question}", Polymarket rate contracts were unavailable in this run, so Fed RSS releases remain the primary policy anchor.`
    );
  } else if (asksAltOrCrypto) {
    interpretations.push(
      `In response to "${question}", comparing BTC-USD (${fmtPct(btc?.change24hPct ?? null)}) against ETH-USD (${fmtPct(eth?.change24hPct ?? null)}) and SOL-USD (${fmtPct(sol?.change24hPct ?? null)}) shows whether crypto risk appetite is broad-based or concentrated in BTC.`
    );
  } else if (asksInflationOrRecession) {
    interpretations.push(
      `In response to "${question}", macro headline flow and Polymarket CPI/recession odds should be read together as regime context rather than direct intraday crypto triggers.`
    );
  } else {
    interpretations.push(
      `Relative to the prompt ("${question}"), spot crypto repricing should be weighed against 24h liquidity and rate-path expectations rather than daily ECB FX alone.`
    );
  }

  interpretations.push(
    asksFxOrEur || eurusd?.rate !== null
      ? 'Because ECB EUR/USD is a once-daily reference fix (~16:00 CET), any apparent alignment or divergence with 24/7 BTC-USD cannot establish intraday causality.'
      : 'Missing FX reference data limits cross-currency USD strength attribution in this run.'
  );

  if (userContext && userContext.highlights.length > 0) {
    interpretations.push(
      `Uploaded context (${userContext.fileName}) highlights: ${userContext.highlights
        .slice(0, 2)
        .join('; ')}.`
    );
  }

  const bulletCap = mode === 'quick' ? 3 : 5;

  const macroFed = [
    eurusd?.rate !== null && eurusd?.rate !== undefined
      ? `EUR/USD ECB daily ref: ${eurusd.rate.toFixed(4)} (${fmtPct(eurusd.changePct)} d/d, ref ${eurusd.referenceDate}).`
      : 'ECB daily FX reference unavailable.',
    ...topHeadlines.map((h) => `${h.source}: ${h.title}`),
    'Methodology bound: Daily ECB reference FX cannot prove intraday co-movement with crypto.',
  ].slice(0, bulletCap);

  const cryptoWatchlist = [btc, eth, sol]
    .filter((a): a is NonNullable<typeof a> => Boolean(a))
    .map((a) => {
      const bDelta = deltas.crypto[a.symbol]?.deltaPct ?? null;
      return `${a.symbol}: ${fmtUsd(a.price)} (${fmtPct(a.change24hPct)} 24h${
        bDelta !== null ? `, ${fmtPct(bDelta)} vs. baseline` : ''
      })`;
    })
    .slice(0, bulletCap);

  const predictionOdds = (
    topMarkets.length > 0
      ? topMarkets.map((m) => {
          const mDelta = deltas.predictions[m.marketId]?.deltaPctPoints ?? null;
          const deltaText =
            mDelta !== null ? ` (${mDelta > 0 ? '+' : ''}${mDelta.toFixed(1)} pp vs. baseline)` : '';
          return `${m.question}: ${m.yesProbability ?? 'N/A'}% Yes${deltaText}`;
        })
      : ['No active FOMC, CPI, or recession Polymarket contracts matched.']
  ).slice(0, bulletCap);

  const uncertaintyNotes = [
    'ECB daily FX rates reflect a single daily snapshot, whereas Coinbase crypto spot trades 24/7.',
    signals.crypto.status !== 'live' ||
    signals.fx.status !== 'live' ||
    signals.macro.status !== 'live' ||
    signals.predictions.status !== 'live'
      ? 'One or more upstream public feeds reported stale or unavailable status during this run.'
      : 'All four public feed pillars responded within timeout bounds; upstream revisions or thin Polymarket orderbooks may still affect precision.',
  ];

  if (mode === 'quick') {
    return {
      headline,
      observedChanges: observedChanges.slice(0, 3),
      interpretations: interpretations.slice(0, 2),
      uncertaintyNotes,
      columns: { macroFed, cryptoWatchlist, predictionOdds },
    };
  }

  return {
    headline,
    observedChanges,
    interpretations,
    competingHypotheses: [
      'Hypothesis A (Macro-Rate Driven): Crypto beta is responding primarily to shifting FOMC/CPI expectations reflected in Polymarket and Fed communications.',
      'Hypothesis B (Crypto-Native Flow): BTC-USD, ETH-USD, and SOL-USD moves reflect venue-specific spot/derivatives positioning independent of daily FX reference fixes.',
    ],
    crossSignalNotes: [
      `Crypto vs. Baseline: ${
        deltas.baselineGeneratedAt
          ? `Compared against saved snapshot from ${deltas.baselineGeneratedAt}.`
          : 'No prior saved baseline available yet; future runs will compute exact symbol/pair/marketId deltas.'
      }`,
      `Feed Coverage: Crypto (${signals.crypto.status}), FX (${signals.fx.status}), Macro RSS (${signals.macro.status}), Polymarket (${signals.predictions.status}).`,
    ],
    uncertaintyNotes,
    columns: { macroFed, cryptoWatchlist, predictionOdds },
  };
}

export async function synthesizeBriefing(params: {
  mode: BriefingMode;
  question: string;
  signals: SignalsSnapshot;
  deltas: BaselineDeltas;
  userContext?: UserContextSummary | null;
}): Promise<BriefingReport> {
  const { mode, question, signals, deltas, userContext } = params;
  const confidence = computeEvidenceConfidence(signals);
  const generatedAt = new Date().toISOString();
  const id = `brief_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const modelName = process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash';

  if (apiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey });
      const compactInput = {
        mode,
        question,
        crypto: signals.crypto.assets.map((a) => ({
          symbol: a.symbol,
          price: a.price,
          change24hPct: a.change24hPct,
          observedAt: a.observedAt,
          status: a.status,
          baselineDeltaPct: deltas.crypto[a.symbol]?.deltaPct ?? null,
        })),
        fx: signals.fx.pairs.map((p) => ({
          pair: p.pair,
          rate: p.rate,
          changePct: p.changePct,
          referenceDate: p.referenceDate,
          isDailyReference: p.isDailyReference,
          baselineDeltaPct: deltas.fx[p.pair]?.deltaPct ?? null,
        })),
        macroHeadlines: signals.macro.headlines.slice(0, 6).map((h) => ({
          title: h.title,
          source: h.source,
          publishedAt: h.publishedAt,
        })),
        predictionMarkets: signals.predictions.markets.slice(0, 6).map((m) => ({
          marketId: m.marketId,
          question: m.question,
          yesProbability: m.yesProbability,
          baselineDeltaPctPoints: deltas.predictions[m.marketId]?.deltaPctPoints ?? null,
        })),
        userContext: userContext
          ? {
              fileName: userContext.fileName,
              itemCount: userContext.itemCount,
              highlights: userContext.highlights.slice(0, 8),
            }
          : null,
      };

      const prompt = `You are an institutional macro & crypto research analyst writing an evidence-disciplined briefing.
Strict rules:
1. Emphasize BTC-USD in the headline and observedChanges.
2. Strictly separate Observed Changes (only verifiable numbers/dates from the JSON) from Interpretations (analytical hypotheses).
3. Explicitly note that ECB daily reference FX (EUR/USD) cannot prove intraday co-movement with 24/7 crypto spot.
4. Never invent prices, probabilities, or dates not present in the input JSON.
5. Mode is "${mode}". If "quick": 1-sentence headline, max 3 observedChanges, max 2 interpretations, 2-3 concise bullets per column. If "deep": include competingHypotheses (2-3 items) and crossSignalNotes (2-3 items) and 3-5 bullets per column.

Return ONLY valid JSON matching this TypeScript shape:
{
  "headline": string,
  "observedChanges": string[],
  "interpretations": string[],
  "competingHypotheses": string[],
  "crossSignalNotes": string[],
  "uncertaintyNotes": string[],
  "columns": {
    "macroFed": string[],
    "cryptoWatchlist": string[],
    "predictionOdds": string[]
  }
}

Input Data:
${JSON.stringify(compactInput)}`;

      const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.2,
        },
      });

      const text = response.text?.trim();
      if (text) {
        const parsed = JSON.parse(text) as SynthesizedBody;
        if (
          parsed &&
          typeof parsed.headline === 'string' &&
          Array.isArray(parsed.observedChanges) &&
          Array.isArray(parsed.interpretations) &&
          parsed.columns &&
          Array.isArray(parsed.columns.macroFed) &&
          Array.isArray(parsed.columns.cryptoWatchlist) &&
          Array.isArray(parsed.columns.predictionOdds)
        ) {
          return {
            id,
            generatedAt,
            mode,
            question,
            userContext: userContext ?? null,
            confidence,
            summary: {
              headline: parsed.headline,
              observedChanges: parsed.observedChanges,
              interpretations: parsed.interpretations,
              competingHypotheses: mode === 'deep' ? parsed.competingHypotheses ?? [] : undefined,
              crossSignalNotes: mode === 'deep' ? parsed.crossSignalNotes ?? [] : undefined,
              uncertaintyNotes: parsed.uncertaintyNotes ?? [],
            },
            columns: parsed.columns,
            signals,
            deltas,
            synthesizer: 'gemini',
            modelName,
          };
        }
      }
    } catch {
      // Fall through cleanly to deterministic fallback
    }
  }

  const fallback = buildDeterministicBriefing(mode, question, signals, deltas, userContext);

  return {
    id,
    generatedAt,
    mode,
    question,
    userContext: userContext ?? null,
    confidence,
    summary: {
      headline: fallback.headline,
      observedChanges: fallback.observedChanges,
      interpretations: fallback.interpretations,
      competingHypotheses: fallback.competingHypotheses,
      crossSignalNotes: fallback.crossSignalNotes,
      uncertaintyNotes: fallback.uncertaintyNotes,
    },
    columns: fallback.columns,
    signals,
    deltas,
    synthesizer: 'deterministic-fallback',
  };
}
