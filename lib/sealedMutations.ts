import type { SaveQueue } from './saveQueue';
import type { PortfolioService } from './services/portfolioService';
import type {
  SealedInput,
  SealedProduct,
} from './types';

interface SealedMutationsOptions {
  service: PortfolioService;
  queue: SaveQueue;
  setSealedItems: (update: (prev: SealedProduct[]) => SealedProduct[]) => void;
}

/** Each resolves to whether the change was saved. Edits and removals show immediately. */
export function createSealedMutations({ service, queue, setSealedItems }: SealedMutationsOptions) {
  return {
    /** The product shows once saved, because the server gives it its id. */
    addSealedItem(input: SealedInput) {
      return queue.save(async () => {
        const { item } = await service.addSealedItem(input);
        setSealedItems((prev) => [item, ...prev]);
      });
    },

    updateSealedItem(id: string, patch: Partial<SealedInput>) {
      setSealedItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
      return queue.save(() => service.updateSealedItem(id, patch));
    },

    removeSealedItem(id: string) {
      setSealedItems((prev) => prev.filter((item) => item.id !== id));
      return queue.save(() => service.removeSealedItem(id));
    },
  };
}
