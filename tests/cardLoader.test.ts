import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';

import { loadCards } from '../lib/api';
import { type CardLoaderState, createCardLoader } from '../lib/cardLoader';

const realFetch = globalThis.fetch;
let status: Record<string, number>;
let requested: string[];
let state: CardLoaderState;

beforeEach(() => {
  status = {};
  requested = [];
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const id = decodeURIComponent(String(input).split('/cards/')[1]);
    requested.push(id);
    if (status[id] === 0) throw new TypeError('network down');
    if (status[id]) return new Response(null, { status: status[id] });
    return Response.json({ id, localId: '1', name: `Card ${id}`, pricing: { cardmarket: { unit: 'EUR', avg: 5 } } });
  }) as typeof fetch;
});

afterEach(() => {
  globalThis.fetch = realFetch;
});

const flush = async () => { for (let i = 0; i < 20; i++) await new Promise((resolve) => setImmediate(resolve)); };
const loader = () => createCardLoader({ load: loadCards, onChange: (next) => { state = next; } });

test('a card that no longer exists counts as a card without a price', async () => {
  status = { gone: 404 };
  loader().request(['a', 'gone']);
  await flush();
  assert.equal(state.cards.get('a')?.price, 5);
  assert.deepEqual(state.cards.get('gone'), { id: 'gone', name: 'gone', price: null, currency: null });
  assert.deepEqual(state.failedIds, []);
});

test('a card that failed to load is reported and retried until it works', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  status = { b: 503, c: 0 };
  loader().request(['a', 'b', 'c']);
  await flush();
  assert.deepEqual([state.failedIds, state.loading], [['b', 'c'], false]);

  status = { c: 0 };
  t.mock.timers.tick(5_000);
  await flush();
  assert.deepEqual(state.failedIds, ['c']);

  status = {};
  t.mock.timers.tick(10_000);
  await flush();
  assert.deepEqual([state.failedIds, state.cards.size], [[], 3]);
  assert.deepEqual(requested, ['a', 'b', 'c', 'b', 'c', 'c']);
});

test('cards already loaded or on their way are not requested again', async () => {
  const { request } = loader();
  request(['a']);
  request(['a', 'b']);
  await flush();
  request(['a', 'b']);
  await flush();
  assert.deepEqual(requested, ['a', 'b']);
});

test('a failed card that was removed from the portfolio is forgotten', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  status = { b: 503 };
  const { request } = loader();
  request(['a', 'b']);
  await flush();
  request(['a']);
  assert.deepEqual(state.failedIds, []);
  t.mock.timers.tick(60_000);
  await flush();
  assert.deepEqual(requested, ['a', 'b']);
});

test('retrying stops when the page is left', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  status = { a: 503 };
  const { request, stop } = loader();
  request(['a']);
  await flush();
  stop();
  t.mock.timers.tick(60_000);
  await flush();
  assert.deepEqual(requested, ['a']);
});

test('a card id with special characters is requested correctly', async () => {
  loader().request(['exu-%3F']);
  await flush();
  assert.equal(state.cards.get('exu-%3F')?.name, 'Card exu-%3F');
});
