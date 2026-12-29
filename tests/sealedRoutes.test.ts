import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { signIn, stubCookies } from './helpers/session';

interface Row {
  id: string; userId: string; name: string; setName: string | null; type: string; condition: string; quantity: number;
  purchasePrice: number | null; currency: string | null; notes: string | null; imageUrl: string | null; createdAt: Date;
}
let rows: Row[];
const matches = (where: { id: string; userId?: string }) => (row: Row) => (
  row.id === where.id && (where.userId === undefined || row.userId === where.userId)
);

stubCookies();
(globalThis as unknown as { prisma: unknown }).prisma = {
  sealedItem: {
    create: async ({ data }: { data: Partial<Row> }) => {
      const row = { id: `item-${rows.length + 1}`, imageUrl: null, createdAt: new Date(5), ...data } as Row;
      rows.push(row);
      return row;
    },
    findFirst: async ({ where }: { where: { id: string; userId: string } }) => rows.find(matches(where)) ?? null,
    update: async ({ where, data }: { where: { id: string }; data: Partial<Row> }) => {
      const row = rows.find(matches(where))!;
      return Object.assign(row, data);
    },
    deleteMany: async ({ where }: { where: { id: string; userId: string } }) => {
      rows = rows.filter((row) => !matches(where)(row));
    },
  },
};

const { POST } = require('../app/api/portfolio/sealed/route') as typeof import('../app/api/portfolio/sealed/route');
const { PATCH, DELETE } = require('../app/api/portfolio/sealed/[id]/route') as typeof import('../app/api/portfolio/sealed/[id]/route');

const BOX = {
  name: 'Booster Box', setName: 'Base Set', type: 'booster-box', condition: 'sealed',
  quantity: 2, purchasePrice: 99.5, currency: 'EUR', notes: 'Dutch',
};
const request = (body: unknown) => new Request('http://localhost/', { method: 'POST', body: JSON.stringify(body) });
const context = (id: string) => ({ params: Promise.resolve({ id }) });
const add = (body: unknown) => POST(request(body));
const edit = (id: string, body: unknown) => PATCH(request(body), context(id));

beforeEach(async () => {
  rows = [];
  await signIn();
});

test('a product is saved as entered', async () => {
  const response = await add(BOX);
  assert.equal(response.status, 200);
  assert.deepEqual((await response.json()).item, { id: 'item-1', ...BOX, addedAt: 5 });
  assert.equal(rows[0].userId, 'user-1');
});

test('only a name, type, condition and quantity are needed', async () => {
  const response = await add({ name: ' Tin ', type: 'tin', condition: 'opened', quantity: 1, setName: ' ', currency: 'EUR' });
  assert.deepEqual((await response.json()).item, {
    id: 'item-1', name: 'Tin', setName: null, type: 'tin', condition: 'opened', quantity: 1,
    purchasePrice: null, currency: null, notes: null, addedAt: 5,
  });
});

const INVALID: [string, object][] = [
  ['an empty name', { name: '  ' }],
  ['a name that is not text', { name: 5 }],
  ['a very long name', { name: 'x'.repeat(121) }],
  ['very long notes', { notes: 'x'.repeat(501) }],
  ['an unknown type', { type: 'toaster' }],
  ['an unknown condition', { condition: 'eaten' }],
  ['no copies', { quantity: 0 }],
  ['half a copy', { quantity: 1.5 }],
  ['a negative price', { purchasePrice: -1 }],
  ['a price that is not a number', { purchasePrice: '10' }],
  ['a price without a known currency', { currency: 'XYZ' }],
];
for (const [name, change] of INVALID) {
  test(`${name} is refused, both when adding and editing`, async () => {
    assert.equal((await add({ ...BOX, ...change })).status, 400);
    assert.equal(rows.length, 0);
    await add(BOX);
    assert.equal((await edit('item-1', change)).status, 400);
    assert.equal(rows[0].name, BOX.name);
  });
}

test('editing one field leaves the others alone', async () => {
  await add(BOX);
  const response = await edit('item-1', { quantity: 5 });
  assert.deepEqual((await response.json()).item, { id: 'item-1', ...BOX, quantity: 5, addedAt: 5 });
});

test('optional fields can be cleared', async () => {
  await add(BOX);
  const { item } = await (await edit('item-1', { setName: null, notes: '', purchasePrice: null })).json();
  assert.deepEqual([item.setName, item.notes, item.purchasePrice, item.currency], [null, null, null, null]);
});

test("someone else's product cannot be edited, taken over or removed", async () => {
  await add(BOX);
  rows[0].userId = 'someone-else';
  assert.equal((await edit('item-1', { name: 'Mine' })).status, 404);
  await DELETE(request({}), context('item-1'));
  assert.deepEqual([rows.length, rows[0].name], [1, BOX.name]);

  rows[0].userId = 'user-1';
  await edit('item-1', { userId: 'someone-else', id: 'other' });
  assert.deepEqual([rows[0].id, rows[0].userId], ['item-1', 'user-1']);
});
