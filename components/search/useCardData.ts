"use client";

import {
  useEffect,
  useState,
} from 'react';

import type { NormalizedCard } from '@/lib/types';

interface UseCardDataResult {
  card: NormalizedCard | null;
  isLoading: boolean;
  error: string | null;
}

const CARD_DATA_CACHE = new Map<string, NormalizedCard>();

export function useCardData(cardId: string, signal?: AbortSignal): UseCardDataResult {
  const [card, setCard] = useState<NormalizedCard | null>(() => CARD_DATA_CACHE.get(cardId) ?? null);
  const [isLoading, setIsLoading] = useState(!CARD_DATA_CACHE.has(cardId));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (CARD_DATA_CACHE.has(cardId)) {
      setCard(CARD_DATA_CACHE.get(cardId) ?? null);
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();
    const requestSignal = signal
      ? AbortSignal.any([signal, controller.signal])
      : controller.signal;

    setIsLoading(true);
    setError(null);

    fetch(`https://api.tcgdex.net/v2/en/cards/${encodeURIComponent(cardId)}`, { signal: requestSignal })
      .then((res) => {
        if (!res.ok) throw new Error(`Card fetch failed: ${res.status}`);
        return res.json() as Promise<any>;
      })
      .then((fullCard) => {
        const normalized: NormalizedCard = {
          id: fullCard.id,
          name: fullCard.name,
          image: fullCard.image ? `${fullCard.image}/low.webp` : undefined,
          setName: fullCard.set?.name,
          setId: fullCard.set?.id,
          localId: fullCard.localId,
          rarity: fullCard.rarity,
          price: null,
          currency: null,
        };

        CARD_DATA_CACHE.set(cardId, normalized);
        setCard(normalized);
        setError(null);
        setIsLoading(false);
      })
      .catch((err: unknown) => {
        if (requestSignal.aborted) return;
        const message = err instanceof Error ? err.message : "Failed to fetch card data";
        setError(message);
        setIsLoading(false);
      });

    return () => controller.abort();
  }, [cardId, signal]);

  return { card, isLoading, error };
}
