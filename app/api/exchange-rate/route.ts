import { NextResponse } from 'next/server';

import { fetchUsdToEur } from '@/lib/exchangeRate';

const SIX_HOURS_IN_SECONDS = 60 * 60 * 6;

export async function GET() {
  try {
    const usdToEur = await fetchUsdToEur({
      next: { revalidate: SIX_HOURS_IN_SECONDS },
      signal: AbortSignal.timeout(10_000),
    });
    return NextResponse.json({ usdToEur });
  } catch {
    return NextResponse.json({ error: "Exchange rate unavailable" }, { status: 502 });
  }
}
