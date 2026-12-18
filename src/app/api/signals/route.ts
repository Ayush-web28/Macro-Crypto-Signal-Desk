import { NextResponse } from 'next/server';
import { collectLiveSignals } from '@/lib/connectors';

export async function GET() {
  try {
    const snapshot = await collectLiveSignals();
    return NextResponse.json(snapshot, {
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : 'Failed to collect live signals',
      },
      { status: 500 }
    );
  }
}
