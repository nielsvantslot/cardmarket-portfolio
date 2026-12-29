import assert from 'node:assert/strict';
import { test } from 'node:test';

import { signIn, stubCookies } from './helpers/session';

let failure: Error;
const fail = async () => { throw failure; };

stubCookies();
(globalThis as unknown as { prisma: unknown }).prisma = {
  user: { findUnique: fail, update: fail },
  sealedItem: { create: fail, findFirst: fail, deleteMany: fail },
};

const profile = require('../app/api/account/profile/route') as typeof import('../app/api/account/profile/route');
const sealed = require('../app/api/portfolio/sealed/route') as typeof import('../app/api/portfolio/sealed/route');
const sealedItem = require('../app/api/portfolio/sealed/[id]/route') as typeof import('../app/api/portfolio/sealed/[id]/route');

const request = (body = '{"name":"Booster box","type":"booster-box","condition":"sealed","quantity":1}') => new Request('http://localhost/', { method: 'POST', body });
const context = { params: Promise.resolve({ id: 'item-1' }) };

const ROUTES: [string, (body?: string) => Promise<Response>][] = [
  ['GET profile', () => profile.GET()],
  ['PATCH profile', (body) => profile.PATCH(request(body))],
  ['POST sealed', (body) => sealed.POST(request(body))],
  ['PATCH sealed item', (body) => sealedItem.PATCH(request(body), context)],
  ['DELETE sealed item', () => sealedItem.DELETE(request(), context)],
];

for (const [name, call] of ROUTES) {
  test(`${name} refuses a signed-out request`, async () => {
    assert.equal((await call()).status, 401);
  });
}

// Registered after the signed-out tests: top-level tests run in order.
test('signed in', async (t) => {
  await signIn();
  t.mock.method(console, 'error', () => {});

  for (const [name, call] of ROUTES) {
    await t.test(`${name} reports a database failure as a server error`, async () => {
      failure = new Error('connection refused');
      assert.equal((await call()).status, 500);
    });
  }

  for (const [name, call] of ROUTES.filter(([route]) => /POST|PATCH/.test(route))) {
    await t.test(`${name} reports unreadable input as a bad request`, async () => {
      assert.equal((await call('{not json')).status, 400);
    });
  }

  await t.test('a username that is taken is still reported as such', async () => {
    failure = Object.assign(new Error('Unique constraint failed'), { code: 'P2002' });
    const response = await profile.PATCH(request('{"username":"checker"}'));
    assert.equal(response.status, 409);
    assert.match((await response.json()).error, /already in use/);
  });
});
