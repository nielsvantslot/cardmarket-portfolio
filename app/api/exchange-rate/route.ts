import { NextResponse } from 'next/server';

// European Central Bank reference rates, published once per working day.
const RATE_URL = "https://api.frankfurter.dev/v1/latest?base=USD&symbols=EUR";
const SIX_HOURS_IN_SECONDS = 60 * 60 * 6;

export async function GET() {
  try {
    const response = await fetch(RATE_URL, {
      next: { revalidate: SIX_HOURS_IN_SECONDS },
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error(`Rate service returned ${response.status}`);

    const data = (await response.json()) as { rates?: { EUR?: unknown } };
    const usdToEur = data.rates?.EUR;
    if (typeof usdToEur !== "number" || !(usdToEur > 0)) throw new Error("Rate missing from response");

    return NextResponse.json({ usdToEur });
  } catch {
    return NextResponse.json({ error: "Exchange rate unavailable" }, { status: 502 });
  }
}
