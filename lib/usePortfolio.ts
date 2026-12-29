"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { useAuth } from './authContext';
import { createCardMutations } from './cardMutations';
import {
  type PortfolioError,
  toPortfolioError,
} from './portfolioError';
import {
  portfolioService,
  type PortfolioService,
  type SnapshotInput,
} from './services/portfolioService';
import { createSnapshotRecorder } from './snapshotRecorder';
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
  const [settled, setSettled] = useState(false);
  const [error, setError] = useState<PortfolioError | null>(null);

  const cardMutations = useMemo(() => createCardMutations({
    service,
    setEntries,
    reload: async () => {
      const data = await service.getPortfolio();
      return () => {
        setEntries(data.entries ?? []);
        setSealedItems(data.sealedItems ?? []);
        setError((prev) => (prev === "load" ? null : prev));
      };
    },
    onSaved: () => setPortfolioMutationVersion((prev) => prev + 1),
    onSettledChange: setSettled,
    onError: (failed, cause) => setError(failed && toPortfolioError(failed, cause)),
  }), [service]);
  const { refresh, addCard, addGradedCard, removeCard, updateQuantity, updateManualPriceOverride } = cardMutations;

  // Load portfolio data once the user is confirmed, reset when logged out
  useEffect(() => {
    if (user) {
      setError(null);
      void refresh().finally(() => setHydrated(true));
    } else {
      setEntries([]);
      setSealedItems([]);
      setHydrated(false);
    }
  }, [user, refresh]);

  const dismissError = useCallback(() => setError(null), []);

  const hasCard = useCallback(
    (cardId: string) => entries.some((entry) => entry.cardId === cardId),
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

  const snapshotRecorder = useMemo(() => createSnapshotRecorder(service), [service]);
  const recordSnapshot = useCallback(
    (totals: Omit<SnapshotInput, "reason">) => snapshotRecorder.record(totals, portfolioMutationVersion),
    [portfolioMutationVersion, snapshotRecorder]
  );

  return {
    entries,
    sealedItems,
    hydrated,
    settled,
    error,
    dismissError,
    addCard,
    addGradedCard,
    removeCard,
    updateQuantity,
    updateManualPriceOverride,
    hasCard,
    addSealedItem,
    removeSealedItem,
    updateSealedItem,
    recordSnapshot,
  };
}
