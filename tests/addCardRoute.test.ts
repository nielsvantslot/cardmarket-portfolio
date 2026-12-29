import assert from 'node:assert/strict';
import { before, beforeEach, test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';

import { stubModule } from './helpers/stubModule';

interface Row {
  userId: string;
  cardId: string;
  gradingKey: string;
  gradingCompany: string | null;
  gradingGrade: string | null;
  quantity: number;
  manualPriceOverride: number | null;
  createdAt: Date;
}

interface RowUpdate {
  quantity: number | { increment: number };
  manualPriceOverride?: number | null;
}

process.env.AUTH_SECRET = 'test-secret';

const cookieJar = new Map<string, string>();
stubModule(require.resolve('next/headers'), {
  cookies: async () => ({
    get: (name: string) => (cookieJar.has(name) ? { value: cookieJar.get(name) } : undefined),
    set: (name: string, value: string) => cookieJar.set(name, value),
  }),
});

// lib/prisma reuses globalThis.prisma, so no database connection is made.
let row: Row | null = null;
let databaseDown = false;
(globalThis as unknown as { prisma: unknown }).prisma = {
  portfolioCard: {
    findUnique: async () => {
      const found = row;
      await delay(10); // Leaves room for another request to read the same row.
      return found;
    },
    upsert: async ({ create, update }: { create: Omit<Row, 'createdAt'>; update: RowUpdate }) => {
      if (databaseDown) throw new Error('connection refused');
      if (!row) {
        row = { ...create, createdAt: new Date() };
        return row;
      }
      // Like Prisma: undefined leaves a column alone, { increment } adds to it.
      const { quantity, manualPriceOverride = row.manualPriceOverride } = update;
      row = {
        ...row,
        manualPriceOverride,
        quantity: typeof quantity === 'number' ? quantity : row.quantity + quantity.increment,
      };
      return row;
    },
  },
};

const { createSessionCookie } = require('../lib/auth') as typeof import('../lib/auth');
const { POST } = require('../app/api/portfolio/cards/route') as typeof import('../app/api/portfolio/cards/route');

async function addPsa10(manualPriceOverride: number | null) {
  const response = await POST(new Request('http://localhost/api/portfolio/cards', {
    method: 'POST',
    body: JSON.stringify({
      cardId: 'base1-4',
      gradingCompany: 'PSA',
      gradingGrade: '10',
      manualPriceOverride,
      delta: 1,
    }),
  }));
  assert.equal(response.status, 200);
  const { entry } = await response.json();
  return { quantity: entry.quantity, manualPriceOverride: entry.manualPriceOverride };
}

before(() => createSessionCookie({
  id: 'user-1', email: 'test@example.com', name: null, username: null, publicSlug: null, bio: null, isPublic: false,
}));

beforeEach(() => {
  row = null;
});

test('adding another graded copy without a price keeps the saved price', async () => {
  await addPsa10(500);
  assert.deepEqual(await addPsa10(null), { quantity: 2, manualPriceOverride: 500 });
});

test('adding another graded copy with a price replaces the saved price', async () => {
  await addPsa10(500);
  assert.deepEqual(await addPsa10(650), { quantity: 2, manualPriceOverride: 650 });
});

test('a first graded copy without a price has no override', async () => {
  assert.deepEqual(await addPsa10(null), { quantity: 1, manualPriceOverride: null });
});

test('copies added at the same moment are all counted', async () => {
  await addPsa10(null);
  await Promise.all([addPsa10(null), addPsa10(null)]);
  assert.equal(row?.quantity, 3);
});

function addRaw() {
  return POST(new Request('http://localhost/api/portfolio/cards', {
    method: 'POST',
    body: JSON.stringify({ cardId: 'base1-4' }),
  }));
}

test('a database failure is not reported as being signed out', async (t) => {
  t.mock.method(console, 'error', () => {});
  databaseDown = true;
  t.after(() => { databaseDown = false; });
  assert.equal((await addRaw()).status, 500);
});

test('adding a card while signed out is refused as unauthorized', async (t) => {
  const session = [...cookieJar];
  cookieJar.clear();
  t.after(() => { session.forEach(([name, value]) => cookieJar.set(name, value)); });
  assert.equal((await addRaw()).status, 401);
});
