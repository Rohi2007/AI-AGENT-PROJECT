import { NextResponse } from 'next/server';
import { listStudioLedger } from '@/lib/studio-store';

export async function GET() {
  try {
    const ledger = listStudioLedger();
    return NextResponse.json(ledger);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to load Rudra Studios ledger.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
