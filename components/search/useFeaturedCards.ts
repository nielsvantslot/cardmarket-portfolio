"use client";

import {
  useEffect,
  useRef,
  useState,
} from 'react';

import { searchService } from '@/lib/services/searchService';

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

interface PersistedFeaturedCardIds {
  ids: string[];
  savedAt: number;
}

const FEATURED_CARD_IDS_SESSION_STORAGE_KEY = 'featured-card-ids:v1';
const FEATURED_CARD_IDS_SESSION_TTL_MS = 6 * 60 * 60 * 1000;

function takeUniqueIds(ids: string[], limit: number): string[] {
  const seen = new Set<string>();
  const unique: string[] = [];

  for (const id of ids) {
    if (!id || seen.has(id)) continue;
    seen.add(id);
    unique.push(id);
    if (unique.length >= limit) {
      return unique;
    }
  }

  return unique;
}

function mergeUniqueIds(existingIds: string[], incomingIds: string[], limit: number): string[] {
  return takeUniqueIds([...existingIds, ...incomingIds], limit);
}

function loadPersistedCardIds(): PersistedFeaturedCardIds | null {
  if (typeof window === 'undefined') return null;

  try {
    const raw = window.sessionStorage.getItem(FEATURED_CARD_IDS_SESSION_STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<PersistedFeaturedCardIds>;
    if (!Array.isArray(parsed.ids) || typeof parsed.savedAt !== 'number') {
      return null;
    }

    const isExpired = Date.now() - parsed.savedAt > FEATURED_CARD_IDS_SESSION_TTL_MS;
    if (isExpired) {
      window.sessionStorage.removeItem(FEATURED_CARD_IDS_SESSION_STORAGE_KEY);
      return null;
    }

    return {
      ids: parsed.ids,
      savedAt: parsed.savedAt,
    };
  } catch {
    return null;
  }
}

function persistCardIds(ids: string[]) {
  if (typeof window === 'undefined') return;

  try {
    const payload: PersistedFeaturedCardIds = {
      ids,
      savedAt: Date.now(),
    };
    window.sessionStorage.setItem(FEATURED_CARD_IDS_SESSION_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Storage failures should not block rendering featured cards.
  }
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
      return;
    }

    const neededCount = Math.min(visibleCount, totalCount);
    let currentIds = takeUniqueIds(cardIds, totalCount);

    if (!hasHydratedFromStorageRef.current) {
      hasHydratedFromStorageRef.current = true;
      const persisted = loadPersistedCardIds();

      if (persisted && persisted.ids.length > 0) {
        currentIds = takeUniqueIds(persisted.ids, totalCount);
        setCardIds(currentIds);
      }
    }

    if (currentIds.length >= neededCount) {
      setIsLoading(false);
      return;
    }

    const existingIds = currentIds;
    const missingCount = Math.max(0, neededCount - existingIds.length);
    if (missingCount === 0) {
      setIsLoading(false);
      return;
    }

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
        persistCardIds(mergedIds);
      })
      .catch((err: unknown) => {
        if (!active || requestId !== latestRequestIdRef.current) return;
        const message = err instanceof Error ? err.message : "Failed to fetch featured card IDs";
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
