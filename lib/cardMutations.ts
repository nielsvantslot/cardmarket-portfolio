import { buildGradingKey } from './gradingKey';
import type { SaveQueue } from './saveQueue';
import type { PortfolioService } from './services/portfolioService';
import type { PortfolioEntry } from './types';

type GradedCardInput = Parameters<PortfolioService["addGradedCard"]>[0];

interface CardMutationsOptions {
  service: PortfolioService;
  queue: SaveQueue;
  setEntries: (update: (prev: PortfolioEntry[]) => PortfolioEntry[]) => void;
  /** Called after each change the server has accepted. */
  onSaved: () => void;
}

/** Changes show on screen immediately, so the next click builds on them. */
export function createCardMutations({ service, queue, setEntries, onSaved }: CardMutationsOptions) {
  /** Resolves to whether the change was saved. */
  function change(update: (prev: PortfolioEntry[]) => PortfolioEntry[], send: () => Promise<unknown>): Promise<boolean> {
    setEntries(update);
    return queue.save(async () => {
      await send();
      onSaved();
    });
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
