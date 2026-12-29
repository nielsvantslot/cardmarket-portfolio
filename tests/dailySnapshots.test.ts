import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';

interface Lot { cardId: string; quantity: number; gradingKey: string; gradingCompany: null; gradingGrade: null; manualPriceOverride: number | null; createdAt: Date }
interface Snapshot { totalValue: number; totalCards: number; uniqueCards: number; createdAt: Date }
interface Owner { id: string; portfolioCards: Lot[]; snapshots: Snapshot[] }

const NOW = Date.UTC(2026, 0, 10, 3, 0);
const HOUR = 60 * 60 * 1000;

let users: Owner[];
let created: (Omit<Snapshot, 'createdAt'> & { userId: string })[];
let failures: Record<string, number>;
let requests: { url: string; init?: RequestInit }[];

(globalThis as unknown as { prisma: unknown }).prisma = {
  user: { findMany: async () => users },
  portfolioSnapshot: { createMany: async ({ data }: { data: typeof created }) => { created.push(...data); } },
};

const { GET } = require('../app/api/cron/daily-snapshots/route') as typeof import('../app/api/cron/daily-snapshots/route');
const realFetch = globalThis.fetch;

const PRICES: Record<string, object> = {
  eur: { cardmarket: { unit: 'EUR', avg: 10 } },
  usd: { tcgplayer: { unit: 'USD', normal: { marketPrice: 20 } } },
};

beforeEach((t) => {
  process.env.CRON_SECRET = 'cron-secret';
  users = [];
  created = [];
  failures = {};
  requests = [];
  if ('mock' in t) {
    t.mock.timers.enable({ apis: ['Date'], now: NOW });
    t.mock.method(console, 'error', () => {});
    t.mock.method(console, 'warn', () => {});
  }
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    requests.push({ url, init });
    const key = url.includes('/cards/') ? url.split('/cards/')[1] : 'rate';
    if (failures[key] > 0) {
      failures[key] -= 1;
      return new Response(null, { status: 503 });
    }
    if (key === 'rate') return Response.json({ rates: { EUR: 0.5 } });
    if (!PRICES[key]) return new Response(null, { status: 404 });
    return Response.json({ id: key, localId: '1', name: key, pricing: PRICES[key] });
  }) as typeof fetch;
});

afterEach(() => {
  globalThis.fetch = realFetch;
});

const lot = (cardId: string, quantity: number, manualPriceOverride: number | null = null): Lot => (
  { cardId, quantity, gradingKey: '', gradingCompany: null, gradingGrade: null, manualPriceOverride, createdAt: new Date(0) }
);
const snapshot = (hoursAgo: number, totalValue: number, totalCards: number, uniqueCards = 1): Snapshot => (
  { totalValue, totalCards, uniqueCards, createdAt: new Date(NOW - hoursAgo * HOUR) }
);
const run = (authorization = 'Bearer cron-secret') => GET(new Request('http://localhost/api/cron/daily-snapshots', { headers: { authorization } }));

test('records every portfolio in euros', async () => {
  users = [
    { id: 'ash', portfolioCards: [lot('eur', 3), lot('usd', 2)], snapshots: [snapshot(24, 1, 5, 2)] },
    { id: 'misty', portfolioCards: [lot('eur', 1, 99)], snapshots: [] },
  ];
  const response = await run();
  assert.equal(response.status, 200);
  assert.deepEqual(created, [
    { userId: 'ash', totalValue: 50, totalCards: 5, uniqueCards: 2 },
    { userId: 'misty', totalValue: 99, totalCards: 1, uniqueCards: 1 },
  ]);
  assert.deepEqual(await response.json(), { portfolios: 2, recorded: 2, incomplete: 0 });
});

test('running slightly earlier than yesterday does not skip a day', async () => {
  users = [{ id: 'ash', portfolioCards: [lot('eur', 1)], snapshots: [snapshot(23.5, 10, 1)] }];
  await run();
  assert.equal(created.length, 1);
});

test('running twice on one day adds one point', async () => {
  users = [{ id: 'ash', portfolioCards: [lot('eur', 1)], snapshots: [snapshot(1, 10, 1)] }];
  await run();
  assert.equal(created.length, 0);
});

test('a portfolio emptied since the last point is recorded as empty, once', async () => {
  users = [
    { id: 'ash', portfolioCards: [], snapshots: [snapshot(24, 10, 1)] },
    { id: 'misty', portfolioCards: [], snapshots: [snapshot(24, 0, 0, 0)] },
  ];
  await run();
  assert.deepEqual(created, [{ userId: 'ash', totalValue: 0, totalCards: 0, uniqueCards: 0 }]);
});

test('a card that keeps failing only holds back the portfolios that contain it', async () => {
  failures = { usd: 99 };
  users = [
    { id: 'ash', portfolioCards: [lot('eur', 1), lot('usd', 1)], snapshots: [] },
    { id: 'misty', portfolioCards: [lot('eur', 1)], snapshots: [] },
  ];
  const response = await run();
  assert.deepEqual(created.map((point) => point.userId), ['misty']);
  assert.equal((await response.json()).incomplete, 1);
});

test('a card that fails once is tried again', async () => {
  failures = { eur: 1 };
  users = [{ id: 'ash', portfolioCards: [lot('eur', 1)], snapshots: [] }];
  await run();
  assert.equal(created[0]?.totalValue, 10);
});

test('without an exchange rate, only portfolios with dollar prices are held back', async () => {
  failures = { rate: 99 };
  users = [
    { id: 'ash', portfolioCards: [lot('usd', 1)], snapshots: [] },
    { id: 'misty', portfolioCards: [lot('eur', 1)], snapshots: [] },
  ];
  await run();
  assert.deepEqual(created.map((point) => point.userId), ['misty']);
});

test('a card that no longer exists does not hold back the portfolio', async () => {
  users = [{ id: 'ash', portfolioCards: [lot('gone', 1), lot('eur', 1)], snapshots: [] }];
  await run();
  assert.equal(created[0]?.totalValue, 10);
});

test('a card owned by several people is fetched once, fresh and with a time limit', async () => {
  users = ['ash', 'misty'].map((id) => ({ id, portfolioCards: [lot('eur', 1)], snapshots: [] }));
  await run();
  const cardRequests = requests.filter(({ url }) => url.includes('/cards/'));
  assert.equal(cardRequests.length, 1);
  assert.ok(requests.every(({ init }) => init?.cache === 'no-store' && init.signal instanceof AbortSignal));
});

test('refuses anyone without the secret', async () => {
  users = [{ id: 'ash', portfolioCards: [lot('eur', 1)], snapshots: [] }];
  assert.equal((await run('Bearer wrong')).status, 401);
  assert.equal((await run('')).status, 401);
  delete process.env.CRON_SECRET;
  assert.equal((await run('Bearer undefined')).status, 401);
  assert.equal((await run('Bearer ')).status, 401);
  assert.equal(created.length, 0);
});

test('raw and graded copies of a card count separately, like on the portfolio page', async () => {
  users = [{ id: 'ash', portfolioCards: [lot('eur', 1), { ...lot('eur', 2), gradingKey: 'PSA-10' }], snapshots: [] }];
  await run();
  assert.deepEqual(created, [{ userId: 'ash', totalValue: 30, totalCards: 3, uniqueCards: 2 }]);
});

test('a card that never answers does not stop other portfolios from being recorded', async () => {
  const { recordDailySnapshots } = require('../lib/dailySnapshots') as typeof import('../lib/dailySnapshots');
  const answer = globalThis.fetch;
  globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
    if (!String(input).endsWith('/cards/usd')) return answer(input, init);
    return new Promise((_, reject) => {
      if (init?.signal?.aborted) reject(init.signal.reason);
      init?.signal?.addEventListener('abort', () => reject(init.signal?.reason));
    });
  }) as typeof fetch;
  users = [
    { id: 'ash', portfolioCards: [lot('usd', 1)], snapshots: [] },
    { id: 'misty', portfolioCards: [lot('eur', 1)], snapshots: [] },
  ];
  // Keeps the process alive: abort timers don't.
  const keepAlive = setTimeout(() => {}, 5_000);
  const result = await recordDailySnapshots({ timeLimitMs: 50 });
  clearTimeout(keepAlive);
  assert.deepEqual(result, { portfolios: 2, recorded: 1, incomplete: 1 });
  assert.deepEqual(created.map((point) => point.userId), ['misty']);
});
