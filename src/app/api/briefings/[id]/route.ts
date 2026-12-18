import { NextResponse } from 'next/server';
import { getBriefingById } from '@/lib/db/briefings-repo';

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const result = await getBriefingById(id);

    if (!result.item) {
      return NextResponse.json({ error: 'Briefing not found' }, { status: 404 });
    }

    return NextResponse.json(result, {
      headers: { 'Cache-Control': 'no-store, max-age=0' },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load briefing' },
      { status: 500 }
    );
  }
}
