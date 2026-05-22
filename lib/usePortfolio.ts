"use client";

import {
  useCallback,
  useEffect,
  useState,
} from 'react';

import { useAuth } from './authContext';
import {
  portfolioService,
  type PortfolioService,
} from './services/portfolioService';
import type {
  PortfolioEntry,
  SealedProduct,
} from './types';

export function usePortfolio(service: PortfolioService = portfolioService) {
  const { user } = useAuth();
  const [entries, setEntries] = useState<PortfolioEntry[]>([]);
  const [sealedItems, setSealedItems] = useState<SealedProduct[]>([]);
  const [portfolioMutationVersion, setPortfolioMutationVersion] = useState(0);
  const [hydrated, setHydrated] = useState(false);

  const loadPortfolio = useCallback(async () => {
    const data = await service.getPortfolio();
    setEntries(data.entries ?? []);
    setSealedItems(data.sealedItems ?? []);
  }, [service]);

  // Load portfolio data once the user is confirmed, reset when logged out
  useEffect(() => {
    if (user) {
      void loadPortfolio().finally(() => setHydrated(true));
    } else {
      setEntries([]);
      setSealedItems([]);
      setHydrated(false);
    }
  }, [user, loadPortfolio]);

  const addCard = useCallback(async (cardId: string) => {
    await service.addCard(cardId);

    setEntries((prev) => {
      const existing = prev.find((entry) => entry.cardId === cardId && entry.gradingKey === "");
      if (!existing) {
        return [
          ...prev,
          {
            cardId,
            quantity: 1,
            gradingKey: "",
            gradingCompany: null,
            gradingGrade: null,
            manualPriceOverride: null,
            addedAt: Date.now(),
          },
        ];
      }
      return prev.map((entry) =>
        (entry.cardId === cardId && entry.gradingKey === "")
          ? { ...entry, quantity: entry.quantity + 1 }
          : entry
      );
    });
    setPortfolioMutationVersion((prev) => prev + 1);
  }, [service]);

  const addGradedCard = useCallback(async (input: {
    cardId: string;
    gradingCompany: string;
    gradingGrade: string;
    manualPriceOverride?: number | null;
    quantity?: number;
  }) => {
    const response = await service.addGradedCard(input);
    const entry = response.entry;

    setEntries((prev) => {
      const existing = prev.find((current) =>
        current.cardId === entry.cardId && current.gradingKey === entry.gradingKey
      );

      if (!existing) {
        return [...prev, entry];
      }

      return prev.map((current) => {
        if (current.cardId !== entry.cardId || current.gradingKey !== entry.gradingKey) return current;
        return entry;
      });
    });
    setPortfolioMutationVersion((prev) => prev + 1);
  }, [service]);

  const removeCard = useCallback(async (cardId: string, gradingKey: string) => {
    await service.removeCard(cardId, gradingKey);

    setEntries((prev) => prev.filter((entry) => !(entry.cardId === cardId && entry.gradingKey === gradingKey)));
    setPortfolioMutationVersion((prev) => prev + 1);
  }, [service]);

  const updateQuantity = useCallback(async (cardId: string, gradingKey: string, quantity: number) => {
    await service.updateCardQuantity(cardId, gradingKey, quantity);

    setEntries((prev) => {
      if (quantity <= 0) {
        return prev.filter((entry) => !(entry.cardId === cardId && entry.gradingKey === gradingKey));
      }

      return prev.map((entry) =>
        (entry.cardId === cardId && entry.gradingKey === gradingKey)
          ? { ...entry, quantity }
          : entry
      );
    });
    setPortfolioMutationVersion((prev) => prev + 1);
  }, [service]);

  const updateManualPriceOverride = useCallback(async (cardId: string, gradingKey: string, manualPriceOverride: number | null) => {
    await service.updateManualPriceOverride(cardId, gradingKey, manualPriceOverride);

    setEntries((prev) => prev.map((entry) => {
      if (entry.cardId !== cardId || entry.gradingKey !== gradingKey) return entry;
      return {
        ...entry,
        manualPriceOverride,
      };
    }));
    setPortfolioMutationVersion((prev) => prev + 1);
  }, [service]);

  const hasCard = useCallback(
    (cardId: string) => entries.some((entry) => entry.cardId === cardId),
    [entries]
  );

  const getQuantity = useCallback(
    (cardId: string) => entries
      .filter((entry) => entry.cardId === cardId)
      .reduce((sum, entry) => sum + entry.quantity, 0),
    [entries]
  );

  const addSealedItem = useCallback(async (item: Omit<SealedProduct, "id" | "addedAt">) => {
    const data = await service.addSealedItem(item);

    setSealedItems((prev) => [data.item, ...prev]);
  }, [service]);

  const removeSealedItem = useCallback(async (id: string) => {
    await service.removeSealedItem(id);

    setSealedItems((prev) => prev.filter((item) => item.id !== id));
  }, [service]);

  const updateSealedItem = useCallback(async (id: string, patch: Partial<SealedProduct>) => {
    const data = await service.updateSealedItem(id, patch);

    setSealedItems((prev) => prev.map((item) => (item.id === id ? data.item : item)));
  }, [service]);

  const submitSnapshot = useCallback(async (snapshot: {
    totalValue: number;
    totalCards: number;
    uniqueCards: number;
    reason?: "daily" | "portfolio-change";
  }) => {
    await service.submitSnapshot(snapshot);
  }, [service]);

  return {
    entries,
    sealedItems,
    hydrated,
    addCard,
    addGradedCard,
    removeCard,
    updateQuantity,
    updateManualPriceOverride,
    hasCard,
    getQuantity,
    portfolioMutationVersion,
    addSealedItem,
    removeSealedItem,
    updateSealedItem,
    submitSnapshot,
  };
}
