import { buildGradingKey } from './gradingKey';
import type { PortfolioService } from './services/portfolioService';
import type { PortfolioEntry } from './types';

type GradedCardInput = Parameters<PortfolioService["addGradedCard"]>[0];

interface CardMutationsOptions {
  service: PortfolioService;
  setEntries: (update: (prev: PortfolioEntry[]) => PortfolioEntry[]) => void;
  /** Fetches the portfolio and returns a function that puts it on screen. */
  reload: () => Promise<() => void>;
  /** Called after each change the server has accepted. */
  onSaved: () => void;
  /** False while the screen may differ from the server, true once they match again. */
  onSettledChange: (settled: boolean) => void;
  /** Called when a save or load fails, and with null when a new change starts. */
  onError: (failed: "save" | "load" | null, error?: unknown) => void;
}

/**
 * Changes show on screen immediately, so the next click builds on them, and are
 * sent one at a time so a slow request can't overwrite a newer one. When a save
 * fails, the server's version is loaded once nothing is left to send.
 */
export function createCardMutations({ service, setEntries, reload, onSaved, onSettledChange, onError }: CardMutationsOptions) {
  let queue: Promise<void> = Promise.resolve();
  let pending = 0;
  let needsReload = false;

  function enqueue(send: () => Promise<unknown>): Promise<void> {
    pending += 1;
    onSettledChange(false);
    const sent = queue.then(send).then(() => undefined);

    const settle = async () => {
      pending -= 1;
      if (pending > 0) return;
      if (needsReload) {
        const apply = await reload();
        // A change made during the reload isn't in its result; its own settle reloads again.
        if (pending > 0) return;
        needsReload = false;
        apply();
      }
      onSettledChange(true);
    };

    queue = sent
      .catch((error: unknown) => {
        needsReload = true;
        onError("save", error);
      })
      .then(settle)
      // Keep the queue going if the reload fails; needsReload makes the next change retry it.
      .catch((error: unknown) => onError("load", error));
    return sent;
  }

  /** Resolves to whether the change was saved; failures are reported through onError. */
  function change(update: (prev: PortfolioEntry[]) => PortfolioEntry[], send: () => Promise<unknown>): Promise<boolean> {
    onError(null);
    setEntries(update);
    return enqueue(async () => {
      await send();
      onSaved();
    }).then(() => true, () => false);
  }

  function updateLot(
    cardId: string,
    gradingKey: string,
    update: (entry: PortfolioEntry) => PortfolioEntry | null,
  ) {
    return (prev: PortfolioEntry[]) => prev.flatMap((entry) => (
      entry.cardId === cardId && entry.gradingKey === gradingKey ? update(entry) ?? [] : [entry]
    ));
  }

  function addToLot(added: PortfolioEntry) {
    return (prev: PortfolioEntry[]) => {
      const exists = prev.some((entry) => entry.cardId === added.cardId && entry.gradingKey === added.gradingKey);
      if (!exists) return [...prev, added];
      return updateLot(added.cardId, added.gradingKey, (entry) => ({
        ...entry,
        quantity: entry.quantity + added.quantity,
        manualPriceOverride: added.manualPriceOverride ?? entry.manualPriceOverride,
      }))(prev);
    };
  }

  return {
    /** Loads the portfolio from the server, after any changes still being sent. */
    refresh(): Promise<void> {
      needsReload = true;
      void enqueue(async () => undefined);
      return queue;
    },

    addCard(cardId: string) {
      return change(
        addToLot({
          cardId,
          quantity: 1,
          gradingKey: "",
          gradingCompany: null,
          gradingGrade: null,
          manualPriceOverride: null,
          addedAt: Date.now(),
        }),
        () => service.addCard(cardId),
      );
    },

    addGradedCard(input: GradedCardInput) {
      return change(
        addToLot({
          cardId: input.cardId,
          quantity: Math.max(1, Math.trunc(input.quantity ?? 1)),
          gradingKey: buildGradingKey(input.gradingCompany, input.gradingGrade),
          gradingCompany: input.gradingCompany,
          gradingGrade: input.gradingGrade,
          manualPriceOverride: input.manualPriceOverride ?? null,
          addedAt: Date.now(),
        }),
        () => service.addGradedCard(input),
      );
    },

    removeCard(cardId: string, gradingKey: string) {
      return change(
        updateLot(cardId, gradingKey, () => null),
        () => service.removeCard(cardId, gradingKey),
      );
    },

    updateQuantity(cardId: string, gradingKey: string, quantity: number) {
      return change(
        updateLot(cardId, gradingKey, (entry) => (quantity > 0 ? { ...entry, quantity } : null)),
        () => service.updateCardQuantity(cardId, gradingKey, quantity),
      );
    },

    updateManualPriceOverride(cardId: string, gradingKey: string, manualPriceOverride: number | null) {
      return change(
        updateLot(cardId, gradingKey, (entry) => ({ ...entry, manualPriceOverride })),
        () => service.updateManualPriceOverride(cardId, gradingKey, manualPriceOverride),
      );
    },
  };
}
