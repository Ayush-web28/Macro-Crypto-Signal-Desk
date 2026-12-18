import { NextResponse } from 'next/server';
import { collectLiveSignals } from '@/lib/connectors';
import { getLatestBriefing, saveBriefing } from '@/lib/db/briefings-repo';
import { computeBaselineDeltas } from '@/lib/briefing/deltas';
import { synthesizeBriefing } from '@/lib/briefing/synthesizer';
import type { BriefingMode, SignalsSnapshot, UserContextSummary } from '@/types';

interface GenerateRequestBody {
  mode?: BriefingMode;
  question?: string;
  userContext?: UserContextSummary | null;
  signals?: SignalsSnapshot;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as GenerateRequestBody;
    const mode: BriefingMode = body.mode === 'deep' ? 'deep' : 'quick';
    const question =
      typeof body.question === 'string' && body.question.trim().length > 0
        ? body.question.trim()
        : 'What changed across BTC-USD, macro/Fed signals, and Polymarket rate odds today?';

    const signals = body.signals ?? (await collectLiveSignals());
    const baseline = await getLatestBriefing();
    const deltas = computeBaselineDeltas(signals, baseline);

    const briefing = await synthesizeBriefing({
      mode,
      question,
      signals,
      deltas,
      userContext: body.userContext ?? null,
    });

    let backend: string | null = null;
    let saveError: string | null = null;

    try {
      const saved = await saveBriefing(briefing);
      backend = saved.backend;
    } catch (err) {
      saveError = err instanceof Error ? err.message : 'Failed to persist briefing';
    }

    return NextResponse.json(
      {
        briefing,
        backend,
        saveError,
      },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to generate briefing' },
      { status: 500 }
    );
  }
}
