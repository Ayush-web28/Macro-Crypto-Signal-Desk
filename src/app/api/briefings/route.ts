import { NextResponse } from 'next/server';
import { listLatestBriefings, saveBriefing } from '@/lib/db/briefings-repo';
import { validateBriefingPayload } from '@/lib/db/validation';
import type { BriefingReport } from '@/types';

export async function GET() {
  try {
    const result = await listLatestBriefings(10);
    return NextResponse.json(result, {
      headers: { 'Cache-Control': 'no-store, max-age=0' },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to list briefings' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const validation = validateBriefingPayload(body);

    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const result = await saveBriefing(body as BriefingReport);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to save briefing' },
      { status: 500 }
    );
  }
}
