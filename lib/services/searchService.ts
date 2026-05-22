import type {
  NormalizedCard,
  SetBrief,
} from '@/lib/types';

import { requestJson } from './httpClient';

export type SearchSet = Pick<SetBrief, "id" | "name" | "cardCount" | "logo" | "symbol" | "releaseDate">;
export interface FeaturedCardIdsOptions {
  excludeIds?: string[];
  signal?: AbortSignal;
}

export interface SearchService {
  getSets(query?: string): Promise<{ sets: SearchSet[] }>;
  getCardsBySetId(setId: string): Promise<{ cards: NormalizedCard[] }>;
  getFeaturedCardIds(count: number, options?: FeaturedCardIdsOptions): Promise<string[]>;
  searchCards(query: string, signal?: AbortSignal): Promise<NormalizedCard[]>;
}

export const searchService: SearchService = {
  async getSets(query = "") {
    const params = new URLSearchParams({ type: "sets" });
    const trimmed = query.trim();
    if (trimmed) {
      params.set("q", trimmed);
    }
    return requestJson<{ sets: SearchSet[] }>(`/api/search?${params.toString()}`);
  },

  async getCardsBySetId(setId: string) {
    return requestJson<{ cards: NormalizedCard[] }>(`/api/search?setId=${encodeURIComponent(setId)}`);
  },

  async getFeaturedCardIds(count: number, options?: FeaturedCardIdsOptions) {
    const params = new URLSearchParams({ count: String(count) });
    const uniqueExcludeIds = Array.from(new Set(options?.excludeIds ?? []));
    for (const id of uniqueExcludeIds) {
      params.append("exclude", id);
    }

    const res = await fetch(`/api/search/featured?${params.toString()}`, { signal: options?.signal });
    if (!res.ok) {
      throw new Error("Failed to fetch featured card IDs");
    }
    const data = (await res.json()) as { cardIds?: string[] };
    return data.cardIds ?? [];
  },

  async searchCards(query: string, signal?: AbortSignal) {
    const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`, { signal });
    if (!res.ok) {
      throw new Error("Search failed");
    }
    const data = (await res.json()) as { cards?: NormalizedCard[] };
    return data.cards ?? [];
  },
};
