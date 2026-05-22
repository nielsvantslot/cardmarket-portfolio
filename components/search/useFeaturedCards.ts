"use client";

import {
  useEffect,
  useRef,
  useState,
} from 'react';

import { searchService } from '@/lib/services/searchService';

import {
  FEATURED_CARD_IDS_FETCH_ERROR,
  loadPersistedFeaturedCardIds,
  mergeUniqueIds,
  persistFeaturedCardIds,
  takeUniqueIds,
} from './featuredCardsPersistence';

interface UseFeaturedCardsOptions {
  totalCount: number;
  visibleCount: number;
  enabled: boolean;
}

interface UseFeaturedCardsResult {
  cardIds: string[];
  isLoading: boolean;
  error: string | null;
}

export function useFeaturedCards({
  totalCount,
  visibleCount,
  enabled,
}: UseFeaturedCardsOptions): UseFeaturedCardsResult {
  const [cardIds, setCardIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(() => enabled);
  const [error, setError] = useState<string | null>(null);
  const hasHydratedFromStorageRef = useRef(false);
  const latestRequestIdRef = useRef(0);

  useEffect(() => {
    if (!enabled) {
      setIsLoading(false);
      setError(null);
      return;
    }

    const neededCount = Math.min(visibleCount, totalCount);
    let currentIds = takeUniqueIds(cardIds, totalCount);

    if (!hasHydratedFromStorageRef.current) {
      hasHydratedFromStorageRef.current = true;
      const persistedIds = loadPersistedFeaturedCardIds();

      if (persistedIds.length > 0) {
        currentIds = takeUniqueIds(persistedIds, totalCount);
        setCardIds(currentIds);
      }
    }

    if (currentIds.length >= neededCount) {
      setIsLoading(false);
      return;
    }

    const existingIds = currentIds;
    const missingCount = Math.max(0, neededCount - existingIds.length);

    let active = true;
    const requestId = ++latestRequestIdRef.current;
    setIsLoading(true);
    setError(null);

    searchService
      .getFeaturedCardIds(missingCount, { excludeIds: existingIds })
      .then((ids) => {
        if (!active || requestId !== latestRequestIdRef.current) return;

        const seen = new Set(existingIds);
        const newUniqueIds = ids.filter((id) => {
          if (seen.has(id)) return false;
          seen.add(id);
          return true;
        });

        const mergedIds = mergeUniqueIds(existingIds, newUniqueIds, totalCount);
        setCardIds(mergedIds);
        persistFeaturedCardIds(mergedIds);
      })
      .catch((err: unknown) => {
        if (!active || requestId !== latestRequestIdRef.current) return;
        const message = err instanceof Error ? err.message : FEATURED_CARD_IDS_FETCH_ERROR;
        setError(message);
      })
      .finally(() => {
        if (!active || requestId !== latestRequestIdRef.current) return;
        setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [enabled, totalCount, visibleCount]);

  return {
    cardIds,
    isLoading,
    error,
  };
}
