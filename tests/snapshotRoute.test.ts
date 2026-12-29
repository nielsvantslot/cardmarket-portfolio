import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { signIn, stubCookies } from './helpers/session';

interface Snapshot { totalValue: number; totalCards: number; uniqueCards: number; createdAt: Date }

const HOUR = 60 * 60 * 1000;
let snapshots: Snapshot[];
let databaseDown: boolean;

stubCookies();
(globalThis as unknown as { prisma: unknown }).prisma = {
  portfolioSnapshot: {
    findFirst: async () => {
      if (databaseDown) throw new Error('connection refused');
      return snapshots.at(-1) ?? null;
    },
    create: async ({ data }: { data: Omit<Snapshot, 'createdAt'> }) => {
      snapshots.push({ ...data, createdAt: new Date() });
    },
  },
};

const { POST } = require('../app/api/portfolio/snapshot/route') as typeof import('../app/api/portfolio/snapshot/route');

function previous(hoursAgo: number, totalValue: number, totalCards: number) {
  snapshots = [{ totalValue, totalCards, uniqueCards: Math.min(totalCards, 1), createdAt: new Date(Date.now() - hoursAgo * HOUR) }];
}

async function submit(reason: 'daily' | 'portfolio-change', totalValue: number, totalCards: number) {
  const count = snapshots.length;
  const response = await POST(new Request('http://localhost/api/portfolio/snapshot', {
    method: 'POST',
    body: JSON.stringify({ reason, totalValue, totalCards, uniqueCards: Math.min(totalCards, 1) }),
  }));
  return { status: response.status, recorded: snapshots.length > count };
}

beforeEach(async () => {
  await signIn();
  snapshots = [];
  databaseDown = false;
});

test('a change that leaves the totals the same adds no point, however long ago the last one was', async () => {
  previous(2, 100, 3);
  assert.equal((await submit('portfolio-change', 100, 3)).recorded, false);
});

test('a price change is recorded', async () => {
  previous(2, 100, 3);
  assert.equal((await submit('portfolio-change', 120, 3)).recorded, true);
});

test('cards added in an earlier visit are recorded even within a day', async () => {
  previous(2, 100, 3);
  assert.equal((await submit('daily', 130, 4)).recorded, true);
});

test('market prices alone add at most one point per calendar day', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.UTC(2026, 0, 10, 12, 0) });
  await signIn();
  previous(11, 100, 3);
  assert.equal((await submit('daily', 101, 3)).recorded, false);
  previous(13, 100, 3);
  assert.equal((await submit('daily', 101, 3)).recorded, true);
});

test('emptying the portfolio is recorded once', async () => {
  previous(2, 100, 3);
  assert.equal((await submit('daily', 0, 0)).recorded, true);
  assert.equal((await submit('portfolio-change', 0, 0)).recorded, false);
  previous(48, 0, 0);
  assert.equal((await submit('daily', 0, 0)).recorded, false);
});

test('a portfolio that never held a card starts no history', async () => {
  assert.equal((await submit('daily', 0, 0)).recorded, false);
});

test('the first card starts the history', async () => {
  assert.equal((await submit('daily', 10, 1)).recorded, true);
});

test('a database failure is not reported as being signed out', async (t) => {
  t.mock.method(console, 'error', () => {});
  databaseDown = true;
  assert.equal((await submit('daily', 10, 1)).status, 500);
});
