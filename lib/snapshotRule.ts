export interface Totals {
  totalValue: number;
  totalCards: number;
  uniqueCards: number;
}

type Counts = Omit<Totals, "totalValue">;

const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const VALUE_EPSILON = 0.0001;

/** Whether the history needs a point without an edit by the user: at most one per UTC day. */
export function isDailySnapshotDue(next: Counts, latest: (Counts & { createdAt: Date }) | null): boolean {
  // History starts with the first card.
  if (!latest) return next.totalCards > 0;

  // Also catches edits from a visit that never opened the portfolio page.
  if (latest.totalCards !== next.totalCards || latest.uniqueCards !== next.uniqueCards) return true;
  if (next.totalCards === 0) return false;

  // Calendar days rather than 24 hours, so a slightly earlier run doesn't skip a day.
  return Math.floor(Date.now() / ONE_DAY_MS) > Math.floor(latest.createdAt.getTime() / ONE_DAY_MS);
}

/** Whether an edit by the user changed the totals. */
export function isChangeSnapshotDue(next: Totals, latest: Totals | null): boolean {
  if (!latest) return next.totalCards > 0;
  return latest.totalCards !== next.totalCards
    || latest.uniqueCards !== next.uniqueCards
    || (next.totalCards > 0 && Math.abs(latest.totalValue - next.totalValue) >= VALUE_EPSILON);
}
