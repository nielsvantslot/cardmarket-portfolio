import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';

import { searchCards } from '../lib/api';

const realFetch = globalThis.fetch;
let detailRequests: number;
let cards: { id: string; localId: string; name: string; image?: string }[];

beforeEach(() => {
  detailRequests = 0;
  cards = Array.from({ length: 246 }, (_, i) => ({ id: `set-${i}`, localId: String(i), name: 'Pikachu' }));
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = new URL(String(input));
    if (!url.pathname.endsWith('/cards')) {
      detailRequests += 1;
      return new Response(null, { status: 404 });
    }
    const name = url.searchParams.get('name')?.toLowerCase();
    const matches = name ? cards.filter((card) => card.name.toLowerCase().includes(name)) : [];
    return Response.json(matches.slice(0, Number(url.searchParams.get('pagination:itemsPerPage'))));
  }) as typeof fetch;
});

afterEach(() => {
  globalThis.fetch = realFetch;
});

test('a search returns every matching card', async () => {
  assert.equal((await searchCards('pikachu')).length, 246);
});

test('a search does not look up each card separately', async () => {
  await searchCards('pikachu');
  assert.equal(detailRequests, 0);
});

test('TCG Pocket cards are left out, including promos without an image', async () => {
  cards = [
    { id: 'base1-58', localId: '58', name: 'Pikachu' },
    { id: 'A1-094', localId: '094', name: 'Pikachu' },
    { id: 'P-A-009', localId: '009', name: 'Pikachu' },
    { id: 'bw1-1', localId: '1', name: 'Pikachu' },
  ];
  assert.deepEqual((await searchCards('pikachu')).map((card) => card.id), ['base1-58', 'bw1-1']);
});
