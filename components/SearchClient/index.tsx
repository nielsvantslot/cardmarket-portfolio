"use client";

import { useState } from 'react';

import { CardList } from '@/components/CardList';
import {
  FEATURED_POOL_SIZE,
  INITIAL_RENDER_COUNT,
  LOAD_MORE_COUNT,
  SEARCH_DEBOUNCE_MS,
} from '@/components/search/constants';
import { FeaturedGrid } from '@/components/search/FeaturedGrid';
import {
  SearchError,
  SearchResultCount,
} from '@/components/search/SearchMeta';
import { SearchResultItem } from '@/components/search/SearchResultItem';
import { useDebouncedValue } from '@/components/search/useDebouncedValue';
import { useFeaturedCards } from '@/components/search/useFeaturedCards';
import { useSearchResults } from '@/components/search/useSearchResults';
import { useVisibleCount } from '@/components/search/useVisibleCount';
import { SearchField } from '@/components/ui/SearchField';

export function SearchClient() {
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebouncedValue(query, SEARCH_DEBOUNCE_MS);
  const isSearchMode = debouncedQuery.trim().length > 0;

  const { results, error, isSearching } = useSearchResults(debouncedQuery);

  const { visibleCount, hasMoreToShow, sentinelRef } = useVisibleCount({
    initialCount: INITIAL_RENDER_COUNT,
    chunkSize: LOAD_MORE_COUNT,
    totalCount: isSearchMode ? results.length : FEATURED_POOL_SIZE,
    resetKey: debouncedQuery,
  });

  const {
    cardIds: featuredCardIds,
    isLoading: isFeaturedLoading,
    error: featuredError,
  } = useFeaturedCards({
    totalCount: FEATURED_POOL_SIZE,
    visibleCount,
    enabled: !isSearchMode,
  });

  const visibleResults = results.slice(0, visibleCount);

  return (
    <div className="portfolio-shell">
      <SearchField
        value={query}
        onChange={setQuery}
        placeholder="Search: charizard 6, xy95, power keepers..."
        clearLabel="Clear search"
        autoFocusDesktop
        showLeadingIcon
      />
      {error && <SearchError error={error} />}
      {!isSearchMode && featuredError && <SearchError error={featuredError} />}
      <SearchResultCount count={results.length} />

      {!isSearchMode && (
        <FeaturedGrid
          cardIds={featuredCardIds}
          isLoading={isFeaturedLoading}
          visibleCount={visibleCount}
        />
      )}

      {isSearchMode && !error && visibleResults.length === 0 && (
        <CardList
          cards={[]}
          emptyMessage={
            isSearching
              ? 'Searching...'
              : `No cards found for "${debouncedQuery}"`
          }
        />
      )}

      {isSearchMode && !error && visibleResults.length > 0 && (
        <div className="card-grid">
          {visibleResults.map((result) => (
            <SearchResultItem key={result.id} result={result} />
          ))}
        </div>
      )}

      {hasMoreToShow && <div ref={sentinelRef} style={{ height: 1 }} />}
    </div>
  );
}
