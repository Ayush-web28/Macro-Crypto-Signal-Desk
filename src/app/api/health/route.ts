import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: 'macro-crypto-signal-desk',
    timestamp: new Date().toISOString(),
  });
}
