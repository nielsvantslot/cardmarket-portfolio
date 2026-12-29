import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { fakeRateLimit } from './helpers/fakeRateLimit';
import { stubCookies } from './helpers/session';

const rateLimit = fakeRateLimit();
let accounts: string[];

stubCookies();
(globalThis as unknown as { prisma: unknown }).prisma = {
  rateLimit: rateLimit.model,
  user: {
    findUnique: async ({ where }: { where: { email: string } }) => (accounts.includes(where.email) ? { id: 'x' } : null),
    create: async ({ data }: { data: { email: string } }) => {
      accounts.push(data.email);
      return { id: data.email, email: data.email, name: null, username: null, publicSlug: null, bio: null, isPublic: false };
    },
  },
};

const { POST } = require('../app/api/auth/register/route') as typeof import('../app/api/auth/register/route');

function register(email: string, { password = 'longenough', ip = '203.0.113.1' } = {}) {
  return POST(new Request('http://localhost/api/auth/register', {
    method: 'POST',
    headers: { 'x-forwarded-for': ip },
    body: JSON.stringify({ email, password }),
  }));
}

beforeEach((t) => {
  accounts = [];
  rateLimit.counters.clear();
  if ('mock' in t) t.mock.timers.enable({ apis: ['Date'], now: Date.UTC(2026, 0, 1, 12, 0) });
});

test('one address can create five accounts an hour, even all at once', async (t) => {
  const responses = await Promise.all(Array.from({ length: 8 }, (_, i) => register(`user${i}@example.com`)));
  assert.equal(responses.filter((response) => response.status === 200).length, 5);
  assert.equal(accounts.length, 5);

  const refused = await register('late@example.com');
  assert.equal(refused.status, 429);
  assert.equal(refused.headers.get('Retry-After'), '3600');
  assert.match((await refused.json()).error, /Too many sign-up attempts.*60 minutes/);

  t.mock.timers.setTime(Date.UTC(2026, 0, 1, 13, 0));
  assert.equal((await register('late@example.com')).status, 200);
});

test('another address is not affected', async () => {
  for (let i = 0; i < 6; i++) await register(`user${i}@example.com`);
  assert.equal((await register('other@example.com', { ip: '198.51.100.7' })).status, 200);
});

test('checking which emails have an account is limited too', async () => {
  accounts = ['ash@example.com'];
  const statuses: number[] = [];
  for (let i = 0; i < 6; i++) statuses.push((await register('ash@example.com')).status);
  assert.deepEqual(statuses, [409, 409, 409, 409, 409, 429]);
});

test('typing mistakes do not count', async () => {
  for (let i = 0; i < 10; i++) {
    assert.equal((await register('no-at-sign')).status, 400);
    assert.equal((await register('user@example.com', { password: 'short' })).status, 400);
  }
  assert.equal((await register('user@example.com')).status, 200);
});
