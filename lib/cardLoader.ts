import { type LoadedCards, normalizeCard } from './api';
import type { NormalizedCard } from './types';

const FIRST_RETRY_MS = 5_000;
const MAX_RETRY_MS = 5 * 60 * 1000;

export interface CardLoaderState {
  /** Cards that no longer exist are included, without a price. */
  cards: Map<string, NormalizedCard>;
  /** Cards that couldn't be loaded; these are retried automatically. */
  failedIds: string[];
  loading: boolean;
}

interface CardLoaderOptions {
  load: (ids: string[]) => Promise<LoadedCards>;
  onChange: (state: CardLoaderState) => void;
}

export function createCardLoader({ load, onChange }: CardLoaderOptions) {
  const cards = new Map<string, NormalizedCard>();
  const inFlight = new Set<string>();
  const failed = new Set<string>();
  let retryTimer: ReturnType<typeof setTimeout> | null = null;
  let retries = 0;
  let stopped = false;

  function emit() {
    onChange({ cards: new Map(cards), failedIds: [...failed], loading: inFlight.size > 0 });
  }

  function clearRetry() {
    if (retryTimer) clearTimeout(retryTimer);
    retryTimer = null;
  }

  function scheduleRetry() {
    if (failed.size === 0) {
      retries = 0;
      clearRetry();
      return;
    }
    if (stopped || retryTimer) return;
    const delay = Math.min(FIRST_RETRY_MS * 2 ** retries, MAX_RETRY_MS);
    retries += 1;
    retryTimer = setTimeout(() => {
      retryTimer = null;
      void fetchCards([...failed]);
    }, delay);
  }

  async function fetchCards(ids: string[]) {
    ids.forEach((id) => inFlight.add(id));
    emit();

    const result = await load(ids);
    for (const id of ids) {
      inFlight.delete(id);
      failed.delete(id);
      const card = result.cards.get(id);
      if (card) cards.set(id, normalizeCard(card));
      else if (result.notFound.has(id)) cards.set(id, { id, name: id, price: null, currency: null });
      else failed.add(id);
    }
    scheduleRetry();
    emit();
  }

  return {
    /** Loads whichever of these cards aren't loaded yet. Pass every card that is needed. */
    request(ids: string[]) {
      stopped = false;
      const wanted = new Set(ids);
      const hadFailures = failed.size;
      failed.forEach((id) => {
        if (!wanted.has(id)) failed.delete(id);
      });
      scheduleRetry();

      const missing = [...wanted].filter((id) => !cards.has(id) && !inFlight.has(id) && !failed.has(id));
      if (missing.length > 0) void fetchCards(missing);
      else if (failed.size !== hadFailures) emit();
    },

    /** Cancels pending retries; request() starts them again. */
    stop() {
      stopped = true;
      clearRetry();
    },
  };
}
