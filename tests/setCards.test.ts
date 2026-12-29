import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';

import { getCardsBySetId, getFeaturedCardIds } from '../lib/api';

const CARDS = [
  { id: 'swsh10-1', localId: '1', name: 'Other set', setId: 'swsh10' },
  { id: 'swsh1-1', localId: '1', name: 'Own set', setId: 'swsh1' },
  { id: 'swsh1-2', localId: '2', name: 'Own set', setId: 'swsh1' },
  { id: 'swsh12.5-1', localId: '1', name: 'Other set', setId: 'swsh12.5' },
];

const realFetch = globalThis.fetch;

// Mimics TCGdex: a bare filter value means "contains", an "eq:" prefix means exact.
beforeEach(() => {
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = new URL(String(input));
    if (url.pathname.endsWith('/sets')) {
      return Response.json([{ id: 'swsh1', name: 'Sword & Shield', cardCount: { total: 2, official: 2 } }]);
    }
    if (url.pathname.endsWith('/cards')) {
      const filter = url.searchParams.get('set.id') ?? '';
      const page = Number(url.searchParams.get('pagination:page'));
      const matches = CARDS.filter(({ setId }) => (
        filter.startsWith('eq:') ? setId === filter.slice(3) : setId.includes(filter)
      ));
      return Response.json(page === 1 ? matches : []);
    }
    return new Response(null, { status: 404 });
  }) as typeof fetch;
});

afterEach(() => {
  globalThis.fetch = realFetch;
});

test('a set page only lists cards from that exact set', async () => {
  const cards = await getCardsBySetId('swsh1');
  assert.deepEqual(cards.map((card) => card.id), ['swsh1-1', 'swsh1-2']);
});

test('featured cards are only drawn from the chosen set', async () => {
  const ids = await getFeaturedCardIds(10);
  assert.deepEqual(ids.sort(), ['swsh1-1', 'swsh1-2']);
});
