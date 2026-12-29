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
import { createSaveQueue } from './saveQueue';
import { createSealedMutations } from './sealedMutations';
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

  const queue = useMemo(() => createSaveQueue({
    reload: async () => {
      const data = await service.getPortfolio();
      return () => {
        setEntries(data.entries ?? []);
        setSealedItems(data.sealedItems ?? []);
        setError((prev) => (prev === "load" ? null : prev));
      };
    },
    onSettledChange: setSettled,
    onError: (failed, cause) => setError(failed && toPortfolioError(failed, cause)),
  }), [service]);
  const { refresh } = queue;

  const cardMutations = useMemo(() => createCardMutations({
    service,
    queue,
    setEntries,
    onSaved: () => setPortfolioMutationVersion((prev) => prev + 1),
  }), [queue, service]);
  const sealedMutations = useMemo(
    () => createSealedMutations({ service, queue, setSealedItems }),
    [queue, service]
  );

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
    hasCard,
    ...cardMutations,
    ...sealedMutations,
    recordSnapshot,
  };
}
