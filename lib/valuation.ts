import type { NormalizedCard, PortfolioEntry } from './types';

/** Euro value of a lot, or null when it has no price or its currency can't be converted. */
export function lotValueEur(
  entry: PortfolioEntry,
  card: NormalizedCard | undefined,
  usdToEur: number | null,
): number | null {
  // Manual prices are entered and shown in the card's own currency.
  const unitPrice = entry.manualPriceOverride ?? card?.price ?? null;
  if (unitPrice == null) return null;

  const value = unitPrice * entry.quantity;
  if (card?.currency !== "USD") return value;
  return usdToEur == null ? null : value * usdToEur;
}

export function summarizeValue(
  entries: PortfolioEntry[],
  cards: Map<string, NormalizedCard>,
  usdToEur: number | null,
) {
  let totalValue = 0;
  let pricedLots = 0;
  let unconvertedLots = 0;

  for (const entry of entries) {
    const card = cards.get(entry.cardId);
    const value = lotValueEur(entry, card, usdToEur);
    if (value != null) {
      totalValue += value;
      pricedLots += 1;
    } else if ((entry.manualPriceOverride ?? card?.price) != null) {
      unconvertedLots += 1;
    }
  }

  return { totalValue, pricedLots, unconvertedLots };
}
