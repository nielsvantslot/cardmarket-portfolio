import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { createSaveQueue } from '../lib/saveQueue';
import { createSealedMutations } from '../lib/sealedMutations';
import type { PortfolioService } from '../lib/services/portfolioService';
import type { SealedInput, SealedProduct } from '../lib/types';

const BOX: SealedInput = {
  name: 'Booster Box', setName: null, type: 'booster-box', condition: 'sealed',
  quantity: 1, purchasePrice: null, currency: null, notes: null,
};
const tick = (ms = 1) => new Promise((resolve) => setTimeout(resolve, ms));

let screen: SealedProduct[];
let server: SealedProduct[];
let failNext: boolean;
let latency: number[];
let errors: (string | null)[];

async function request<T>(change: () => T): Promise<T> {
  await tick(latency.shift() ?? 1);
  if (failNext) {
    failNext = false;
    throw new Error('offline');
  }
  return change();
}

const service = {
  addSealedItem: (input: SealedInput) => request(() => {
    const item = { ...input, id: 'new', addedAt: 1 };
    server = [item, ...server];
    return { item };
  }),
  updateSealedItem: (id: string, patch: Partial<SealedInput>) => request(() => {
    server = server.map((item) => (item.id === id ? { ...item, ...patch } : item));
    return { item: server.find((item) => item.id === id)! };
  }),
  removeSealedItem: (id: string) => request(() => {
    server = server.filter((item) => item.id !== id);
    return { removed: true as const };
  }),
} as unknown as PortfolioService;

function mutations() {
  const queue = createSaveQueue({
    reload: async () => {
      const snapshot = server;
      await tick();
      return () => { screen = snapshot; };
    },
    onSettledChange: () => {},
    onError: (failed) => { errors.push(failed); },
  });
  return createSealedMutations({ service, queue, setSealedItems: (update) => { screen = update(screen); } });
}

beforeEach(() => {
  server = [{ ...BOX, id: 'box', addedAt: 0 }];
  screen = server;
  failNext = false;
  latency = [];
  errors = [];
});

test('fast "+" clicks all count, even when the first save is slow', async () => {
  latency = [20, 1, 1];
  const { updateSealedItem } = mutations();
  const click = () => updateSealedItem('box', { quantity: screen[0].quantity + 1 });
  await Promise.all([click(), click(), click()]);
  assert.deepEqual([screen[0].quantity, server[0].quantity], [4, 4]);
});

test('a failed change is reported and undone on screen', async () => {
  failNext = true;
  assert.equal(await mutations().removeSealedItem('box'), false);
  await tick(20);
  assert.equal(screen.length, 1);
  assert.deepEqual(errors, [null, 'save']);
});

test('an added product appears first, once it is saved', async () => {
  const saving = mutations().addSealedItem(BOX);
  assert.equal(screen.length, 1);
  assert.equal(await saving, true);
  assert.deepEqual(screen.map((item) => item.id), ['new', 'box']);
});

test('a product that could not be added is reported and not shown', async () => {
  failNext = true;
  assert.equal(await mutations().addSealedItem(BOX), false);
  await tick(20);
  assert.deepEqual(screen.map((item) => item.id), ['box']);
  assert.equal(errors.at(-1), 'save');
});
