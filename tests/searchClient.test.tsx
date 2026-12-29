import assert from 'node:assert/strict';
import { test } from 'node:test';

import { renderToStaticMarkup } from 'react-dom/server';

import type { NormalizedCard } from '../lib/types';
import { stubModule } from './helpers/stubModule';

const results: NormalizedCard[] = Array.from({ length: 150 }, (_, i) => ({
  id: `set-${i}`, name: `Pikachu ${i}`, price: null, currency: null,
}));
let scrollableCount = 0;

stubModule(require.resolve('../components/CardList/CardList.module.css'), {});
stubModule(require.resolve('next/navigation'), {
  usePathname: () => '/search',
  useRouter: () => ({ push() {} }),
  useSearchParams: () => new URLSearchParams(),
});
stubModule(require.resolve('../lib/authContext'), { useAuth: () => ({ user: null }) });
stubModule(require.resolve('../lib/appNavigationContext'), { useAppNavigation: () => ({}) });
stubModule(require.resolve('../lib/portfolioContext'), { usePortfolioContext: () => ({ entries: [], hydrated: false }) });
stubModule(require.resolve('../components/search/useDebouncedValue'), { useDebouncedValue: () => 'pikachu' });
stubModule(require.resolve('../components/search/useSearchResults'), {
  useSearchResults: () => ({ results, error: null, isSearching: false }),
});
stubModule(require.resolve('../components/search/useVisibleCount'), {
  useVisibleCount: ({ totalCount }: { totalCount: number }) => {
    scrollableCount = totalCount;
    return { visibleCount: totalCount, hasMoreToShow: false, sentinelRef: { current: null } };
  },
});

const { SearchClient } = require('../components/SearchClient') as typeof import('../components/SearchClient');

test('scrolling reaches the last search result', () => {
  const html = renderToStaticMarkup(<SearchClient />);
  assert.equal(scrollableCount, 150);
  assert.match(html, /150 cards found/);
  assert.match(html, /Pikachu 149/);
});
