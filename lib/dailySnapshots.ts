import {
  loadCards,
  normalizeCard,
} from './api';
import { fetchUsdToEur } from './exchangeRate';
import { prisma } from './prisma';
import { isDailySnapshotDue } from './snapshotRule';
import type { NormalizedCard } from './types';
import { summarizeValue } from './valuation';

const REQUEST_TIMEOUT_MS = 10_000;

/**
 * Adds today's point to the history of every portfolio that doesn't have one yet,
 * so running it again on the same day is harmless. Portfolios whose value can't be
 * determined completely are left out. After `timeLimitMs`, prices that haven't
 * loaded count as unavailable, so the other portfolios are still recorded.
 */
export async function recordDailySnapshots({ timeLimitMs = 40_000 } = {}) {
  const deadline = AbortSignal.timeout(timeLimitMs);
  const freshRequest = (): RequestInit => ({
    cache: "no-store",
    signal: AbortSignal.any([deadline, AbortSignal.timeout(REQUEST_TIMEOUT_MS)]),
  });

  const users = await prisma.user.findMany({
    where: { OR: [{ portfolioCards: { some: {} } }, { snapshots: { some: {} } }] },
    select: {
      id: true,
      portfolioCards: { select: { cardId: true, quantity: true, manualPriceOverride: true } },
      snapshots: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { totalCards: true, uniqueCards: true, createdAt: true },
      },
    },
  });

  const due = users
    .map(({ id, portfolioCards, snapshots }) => ({
      userId: id,
      lots: portfolioCards,
      latest: snapshots[0] ?? null,
      // Counted like on the portfolio page: raw and graded copies are separate lots.
      totalCards: portfolioCards.reduce((sum, lot) => sum + lot.quantity, 0),
      uniqueCards: portfolioCards.length,
    }))
    .filter((portfolio) => isDailySnapshotDue(portfolio, portfolio.latest));

  const cardIds = [...new Set(due.flatMap(({ lots }) => lots.map((lot) => lot.cardId)))];
  const [{ cards, failedIds }, usdToEur] = await Promise.all([
    loadFreshCards(cardIds, freshRequest),
    fetchUsdToEur(freshRequest())
      .catch(() => fetchUsdToEur(freshRequest()))
      .catch(() => null),
  ]);

  const points = due.flatMap(({ userId, lots, totalCards, uniqueCards }) => {
    if (lots.some((lot) => failedIds.has(lot.cardId))) return [];
    const { totalValue, unconvertedLots } = summarizeValue(lots, cards, usdToEur);
    return unconvertedLots > 0 ? [] : [{ userId, totalValue, totalCards, uniqueCards }];
  });
  if (points.length > 0) await prisma.portfolioSnapshot.createMany({ data: points });

  const incomplete = due.length - points.length;
  if (incomplete > 0) {
    console.warn(
      `Daily snapshots: skipped ${incomplete} of ${due.length} portfolios `
      + `(${failedIds.size} cards failed to load, exchange rate ${usdToEur == null ? "unavailable" : "available"})`,
    );
  }
  return { portfolios: users.length, recorded: points.length, incomplete };
}

async function loadFreshCards(ids: string[], request: () => RequestInit) {
  const cards = new Map<string, NormalizedCard>();
  let failedIds = ids;

  for (let attempt = 0; attempt < 2 && failedIds.length > 0; attempt++) {
    const loaded = await loadCards(failedIds, request);
    loaded.cards.forEach((card, id) => cards.set(id, normalizeCard(card)));
    // Cards that no longer exist simply have no price.
    failedIds = failedIds.filter((id) => !loaded.cards.has(id) && !loaded.notFound.has(id));
  }

  return { cards, failedIds: new Set(failedIds) };
}
