// European Central Bank reference rates, published once per working day.
const RATE_URL = "https://api.frankfurter.dev/v1/latest?base=USD&symbols=EUR";

/** Throws when the rate is unavailable. */
export async function fetchUsdToEur(init: RequestInit): Promise<number> {
  const response = await fetch(RATE_URL, init);
  if (!response.ok) throw new Error(`Rate service returned ${response.status}`);

  const data = (await response.json()) as { rates?: { EUR?: unknown } };
  const usdToEur = data.rates?.EUR;
  if (typeof usdToEur !== "number" || !(usdToEur > 0)) throw new Error("Rate missing from response");
  return usdToEur;
}
