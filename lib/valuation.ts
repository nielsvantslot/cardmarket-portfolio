import type { NormalizedCard, PortfolioEntry } from './types';

type Lot = Pick<PortfolioEntry, "cardId" | "quantity" | "manualPriceOverride">;

/** Euro value of a lot, or null when it has no price or its currency can't be converted. */
export function lotValueEur(
  entry: Lot,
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

export function formatEur(value: number): string {
  return `€${value.toFixed(2)}`;
}

export function summarizeValue(
  entries: Lot[],
  cards: Map<string, NormalizedCard>,
  usdToEur: number | null,
) {
  let totalValue = 0;
  let pricedCopies = 0;
  let unconvertedLots = 0;

  for (const entry of entries) {
    const card = cards.get(entry.cardId);
    const value = lotValueEur(entry, card, usdToEur);
    if (value != null) {
      totalValue += value;
      pricedCopies += entry.quantity;
    } else if ((entry.manualPriceOverride ?? card?.price) != null) {
      unconvertedLots += 1;
    }
  }

  return { totalValue, pricedCopies, unconvertedLots };
}
