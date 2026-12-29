import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { SignJWT } from 'jose';
import { renderToStaticMarkup } from 'react-dom/server';

import type { AuthUser } from '../lib/types';
import { cookieJar, signIn, stubCookies } from './helpers/session';
import { stubModule } from './helpers/stubModule';

const NEW_USER: AuthUser = {
  id: 'user-1', email: 'test@example.com', name: null, username: 'ash', publicSlug: null, bio: null, isPublic: false,
};
let user: AuthUser;

stubCookies();
stubModule(require.resolve('next/navigation'), {
  useRouter: () => ({ push() {} }),
  notFound: () => { throw new Error('NOT_FOUND'); },
});
stubModule(require.resolve('../components/PublicPortfolioClient'), {
  PublicPortfolioClient: (props: { ownerName: string }) => <pre>{JSON.stringify(props)}</pre>,
});
stubModule(require.resolve('../components/forms/forms.module.css'), {});
stubModule(require.resolve('../lib/authContext'), { useAuth: () => ({ refreshAuth: async () => {} }) });
(globalThis as unknown as { prisma: unknown }).prisma = {
  user: {
    findUnique: async ({ where }: { where: { id?: string; publicSlug?: string } }) => (
      where.id === user.id || (where.publicSlug && where.publicSlug === user.publicSlug)
        ? { ...user, portfolioCards: [] }
        : null
    ),
    update: async ({ data }: { data: Partial<AuthUser> }) => {
      user = { ...user, ...data };
      return user;
    },
  },
};

const { getSessionUser } = require('../lib/auth') as typeof import('../lib/auth');
const { PATCH } = require('../app/api/account/profile/route') as typeof import('../app/api/account/profile/route');
const { ProfileEditor } = require('../components/ProfileEditor') as typeof import('../components/ProfileEditor');
const page = require('../app/u/[slug]/page') as typeof import('../app/u/[slug]/page');

const visit = async (slug: string) => renderToStaticMarkup(await page.default({ params: Promise.resolve({ slug }) }));
const save = (body: object) => PATCH(new Request('http://localhost/', { method: 'PATCH', body: JSON.stringify(body) }));

beforeEach(async () => {
  user = { ...NEW_USER };
  await signIn();
});

test('a public portfolio can be visited', async () => {
  user = { ...user, publicSlug: 'ash', isPublic: true };
  assert.match(await visit('ash'), /ash/);
});

test('a private portfolio looks the same as one that does not exist', async () => {
  user = { ...user, publicSlug: 'ash', isPublic: false };
  await assert.rejects(visit('ash'), /NOT_FOUND/);
  await assert.rejects(visit('nobody'), /NOT_FOUND/);
});

test('visitors get the bio', async () => {
  user = { ...user, publicSlug: 'ash', isPublic: true, bio: 'Kanto only' };
  assert.match(await visit('ash'), /Kanto only/);
});

test('a bio has a maximum length, because it is part of the login cookie', async () => {
  assert.equal((await save({ bio: 'é'.repeat(300) })).status, 200);
  const response = await save({ bio: 'x'.repeat(301) });
  assert.equal(response.status, 400);
  assert.match((await response.json()).error, /300 characters/);
  assert.equal((await save({ bio: 5 })).status, 400);
  assert.equal(user.bio, 'é'.repeat(300));
});

test('sharing can be turned on and off, keeping the URL', async () => {
  assert.equal((await save({ isPublic: true, publicSlug: 'ash' })).status, 200);
  assert.match(await visit('ash'), /ash/);
  assert.equal((await getSessionUser())?.isPublic, true);

  assert.equal((await save({ isPublic: false })).status, 200);
  await assert.rejects(visit('ash'), /NOT_FOUND/);
  assert.equal(user.publicSlug, 'ash');

  assert.equal((await save({ isPublic: true })).status, 200);
  assert.match(await visit('ash'), /ash/);
});

test('sharing needs a public URL', async () => {
  const response = await save({ isPublic: true });
  assert.equal(response.status, 400);
  assert.match((await response.json()).error, /public URL/);
  assert.equal(user.isPublic, false);
});

test('only true or false is accepted for sharing', async () => {
  assert.equal((await save({ isPublic: 'false', publicSlug: 'ash' })).status, 400);
});

test('saving other details does not change who can see the portfolio', async () => {
  user = { ...user, publicSlug: 'ash', isPublic: true };
  await save({ name: 'Ash' });
  assert.equal(user.isPublic, true);
});

test('someone who was logged in before this setting existed keeps their public link', async () => {
  const token = await new SignJWT({ sub: 'user-1', email: 'test@example.com', publicSlug: 'ash' })
    .setProtectedHeader({ alg: 'HS256' })
    .sign(new TextEncoder().encode(process.env.AUTH_SECRET));
  cookieJar.set('cv_session', token);
  assert.equal((await getSessionUser())?.isPublic, true);
});

test('the profile form only asks for a public URL when sharing is on', () => {
  const form = (isPublic: boolean) => renderToStaticMarkup(
    <ProfileEditor mode="settings" initialUser={{ ...NEW_USER, isPublic }} title="" description="" />
  );
  assert.match(form(false), /type="checkbox"/);
  assert.doesNotMatch(form(false), /Public URL/);
  assert.match(form(true), /Public URL/);
});
