import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import bcrypt from 'bcryptjs';

import { stubModule } from './helpers/stubModule';

process.env.AUTH_SECRET = 'test-secret';

stubModule(require.resolve('next/headers'), { cookies: async () => ({ set() {} }) });

const PASSWORD = 'correct horse';
const passwordHash = bcrypt.hashSync(PASSWORD, 4);
const EMAILS = ['ash@example.com', 'misty@example.com'];

interface Counter { key: string; count: number; expiresAt: Date }

let counters: Map<string, Counter>;
let passwordChecks: number;

(globalThis as unknown as { prisma: unknown }).prisma = {
  user: {
    findUnique: async ({ where }: { where: { email: string } }) => {
      passwordChecks += 1;
      return EMAILS.includes(where.email)
        ? { id: where.email, email: where.email, name: null, username: null, publicSlug: null, bio: null, passwordHash }
        : null;
    },
  },
  rateLimit: {
    upsert: async ({ where, create }: { where: { key: string }; create: Counter }) => {
      const existing = counters.get(where.key);
      const next = existing ? { ...existing, count: existing.count + 1 } : create;
      counters.set(where.key, next);
      return next;
    },
    updateMany: async ({ where, data }: { where: { key: string }; data: { count: { decrement: number } } }) => {
      const existing = counters.get(where.key);
      if (existing) counters.set(where.key, { ...existing, count: existing.count - data.count.decrement });
    },
    deleteMany: async ({ where }: { where: { key?: string; expiresAt?: { lt: Date } } }) => {
      for (const [key, counter] of counters) {
        if (key === where.key || (where.expiresAt && counter.expiresAt < where.expiresAt.lt)) counters.delete(key);
      }
    },
  },
};

const { POST } = require('../app/api/auth/login/route') as typeof import('../app/api/auth/login/route');

function login(password: string, { email = EMAILS[0], ip = '203.0.113.1' } = {}) {
  return POST(new Request('http://localhost/api/auth/login', {
    method: 'POST',
    headers: { 'x-forwarded-for': ip },
    body: JSON.stringify({ email, password }),
  }));
}

async function fail(times: number, options?: Parameters<typeof login>[1]) {
  const statuses: number[] = [];
  for (let i = 0; i < times; i++) statuses.push((await login('wrong', options)).status);
  return statuses;
}

beforeEach((t) => {
  counters = new Map();
  passwordChecks = 0;
  if ('mock' in t) t.mock.timers.enable({ apis: ['Date'], now: Date.UTC(2026, 0, 1, 12, 0) });
});

test('the sixth attempt is refused, even with the right password', async () => {
  assert.deepEqual(await fail(5), [401, 401, 401, 401, 401]);

  const response = await login(PASSWORD);
  assert.equal(response.status, 429);
  assert.equal(response.headers.get('Retry-After'), '900');
  assert.match((await response.json()).error, /Too many login attempts.*15 minutes/);
});

test('attempts sent at the same moment cannot exceed the limit', async () => {
  const responses = await Promise.all(Array.from({ length: 20 }, () => login('wrong')));
  assert.equal(responses.filter((response) => response.status === 401).length, 5);
  assert.equal(passwordChecks, 5);
});

test('login works again after the waiting time', async (t) => {
  await fail(6);
  t.mock.timers.setTime(Date.UTC(2026, 0, 1, 12, 15));
  assert.equal((await login(PASSWORD)).status, 200);
});

test('a successful login clears earlier mistakes', async () => {
  await fail(4);
  assert.equal((await login(PASSWORD)).status, 200);
  assert.deepEqual(await fail(5), [401, 401, 401, 401, 401]);
});

test('someone else guessing does not lock the owner out', async () => {
  await fail(10, { ip: '198.51.100.7' });
  assert.equal((await login(PASSWORD)).status, 200);
});

test('changing the capitals in the email does not give extra attempts', async () => {
  await fail(5);
  assert.deepEqual(await fail(1, { email: 'ASH@example.com ' }), [429]);
});

test('one address cannot keep guessing across many accounts', async () => {
  for (let i = 0; i < 50; i++) await login('wrong', { email: `user${i}@example.com` });
  assert.equal((await login('wrong', { email: 'another@example.com' })).status, 429);
});

test('successful logins do not use up the shared address limit', async () => {
  for (let i = 0; i < 60; i++) assert.equal((await login(PASSWORD)).status, 200);
});

test('stored counters reveal no email or IP address and expired ones are removed', async (t) => {
  await fail(1);
  assert.doesNotMatch(JSON.stringify([...counters]), /ash|203\.0/);
  t.mock.timers.setTime(Date.UTC(2026, 0, 1, 13, 0));
  await fail(1);
  assert.equal(counters.size, 2);
});
