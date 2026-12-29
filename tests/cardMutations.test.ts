import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { createCardMutations } from '../lib/cardMutations';
import { buildGradingKey } from '../lib/gradingKey';
import { createSaveQueue } from '../lib/saveQueue';
import type { PortfolioService } from '../lib/services/portfolioService';
import type { PortfolioEntry } from '../lib/types';

const CARD = 'base1-4';

function lot(quantity: number, gradingKey = ''): PortfolioEntry {
  const [gradingCompany = null, gradingGrade = null] = gradingKey ? gradingKey.split(':') : [];
  return { cardId: CARD, quantity, gradingKey, gradingCompany, gradingGrade, manualPriceOverride: null, addedAt: 0 };
}

const tick = (ms = 1) => new Promise((resolve) => setTimeout(resolve, ms));

let screen: PortfolioEntry[];
let server: PortfolioEntry[];
let failNext: boolean;
let latency: number[];
let settled: boolean;
let errors: (string | null)[];
let failReload: boolean;

// An in-memory server. `latency` sets how long each successive request takes.
async function request(change: () => void) {
  await tick(latency.shift() ?? 1);
  if (failNext) {
    failNext = false;
    throw new Error('offline');
  }
  change();
}

function add(gradingKey: string, quantity: number, manualPriceOverride: number | null = null) {
  const existing = server.find((entry) => entry.gradingKey === gradingKey);
  const next = {
    ...lot((existing?.quantity ?? 0) + quantity, gradingKey),
    manualPriceOverride: manualPriceOverride ?? existing?.manualPriceOverride ?? null,
  };
  server = [...server.filter((entry) => entry !== existing), next];
  return next;
}

const service = {
  addCard: async () => {
    let entry!: PortfolioEntry;
    await request(() => { entry = add('', 1); });
    return { entry };
  },
  addGradedCard: async (input: Parameters<PortfolioService['addGradedCard']>[0]) => {
    let entry!: PortfolioEntry;
    await request(() => {
      entry = add(buildGradingKey(input.gradingCompany, input.gradingGrade), input.quantity ?? 1, input.manualPriceOverride);
    });
    return { entry };
  },
  updateCardQuantity: async (_cardId: string, gradingKey: string, quantity: number) => {
    await request(() => {
      server = server
        .map((entry) => (entry.gradingKey === gradingKey ? { ...entry, quantity } : entry))
        .filter((entry) => entry.quantity > 0);
    });
    return {};
  },
} as unknown as PortfolioService;

function mutations() {
  const queue = createSaveQueue({
    reload: async () => {
      const snapshot = server;
      await tick();
      if (failReload) throw new Error('offline');
      return () => { screen = snapshot; };
    },
    onSettledChange: (value) => { settled = value; },
    onError: (failed) => { errors.push(failed); },
  });
  return {
    refresh: queue.refresh,
    ...createCardMutations({ service, queue, setEntries: (update) => { screen = update(screen); }, onSaved: () => {} }),
  };
}

const quantity = (entries: PortfolioEntry[], key = '') => entries.find((entry) => entry.gradingKey === key)?.quantity ?? 0;

beforeEach(() => {
  screen = [lot(1)];
  server = [lot(1)];
  failNext = false;
  latency = [];
  settled = true;
  errors = [];
  failReload = false;
});

test('two fast "+" clicks both count', async () => {
  const { updateQuantity } = mutations();
  // Each click sends the quantity on screen plus one, like the steppers do.
  await Promise.all([
    updateQuantity(CARD, '', quantity(screen) + 1),
    updateQuantity(CARD, '', quantity(screen) + 1),
  ]);
  assert.deepEqual([quantity(screen), quantity(server)], [3, 3]);
});

test('a slow first save cannot overwrite a later one', async () => {
  latency = [20, 1];
  const { updateQuantity } = mutations();
  await Promise.all([updateQuantity(CARD, '', 2), updateQuantity(CARD, '', 3)]);
  assert.deepEqual([quantity(screen), quantity(server)], [3, 3]);
});

test('"+" right after adding a raw copy counts both', async () => {
  const { addCard, updateQuantity } = mutations();
  await Promise.all([addCard(CARD), updateQuantity(CARD, '', quantity(screen) + 1)]);
  assert.deepEqual([quantity(screen), quantity(server)], [3, 3]);
});

test('"+" right after adding a graded copy counts both', async () => {
  screen = [lot(1, 'PSA:10')];
  server = [lot(1, 'PSA:10')];
  const { addGradedCard, updateQuantity } = mutations();
  await Promise.all([
    addGradedCard({ cardId: CARD, gradingCompany: 'PSA', gradingGrade: '10', quantity: 2 }),
    updateQuantity(CARD, 'PSA:10', quantity(screen, 'PSA:10') + 1),
  ]);
  assert.deepEqual([quantity(screen, 'PSA:10'), quantity(server, 'PSA:10')], [4, 4]);
});

test('a failed save reports it and puts the server quantity back on screen', async () => {
  failNext = true;
  const { updateQuantity } = mutations();
  const save = updateQuantity(CARD, '', quantity(screen) + 1);
  assert.equal(quantity(screen), 2);
  assert.equal(await save, false);
  assert.equal(errors.at(-1), 'save');
  await tick(20);
  assert.equal(quantity(screen), 1);
});

test('a save made while the portfolio is loading stays on screen', async () => {
  const { refresh, addCard } = mutations();
  const loading = refresh();
  await tick(0);
  await Promise.all([loading, addCard(CARD)]);
  await tick(20);
  assert.deepEqual([quantity(screen), quantity(server)], [2, 2]);
});

test('is not settled until every queued save is done', async () => {
  const { updateQuantity } = mutations();
  const first = updateQuantity(CARD, '', 2);
  const second = updateQuantity(CARD, '', 3);
  assert.equal(settled, false);
  await first;
  await tick(0);
  assert.equal(settled, false);
  await second;
  await tick(5);
  assert.equal(settled, true);
});

test('after a failed save, settles only once the server quantity is back', async () => {
  failNext = true;
  const { updateQuantity } = mutations();
  await updateQuantity(CARD, '', 2);
  assert.deepEqual([settled, quantity(screen)], [false, 2]);
  await tick(20);
  assert.deepEqual([settled, quantity(screen)], [true, 1]);
});

test('the next change clears an earlier error', async () => {
  failNext = true;
  const { updateQuantity } = mutations();
  await updateQuantity(CARD, '', 2);
  await tick(20);
  assert.equal(await updateQuantity(CARD, '', 2), true);
  assert.deepEqual(errors, [null, 'save', null]);
});

test('a portfolio that cannot be loaded is reported', async () => {
  failReload = true;
  await mutations().refresh();
  assert.deepEqual([errors, settled], [['load'], false]);
});
