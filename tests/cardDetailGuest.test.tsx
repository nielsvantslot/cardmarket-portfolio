import assert from 'node:assert/strict';
import { test } from 'node:test';

import { renderToStaticMarkup } from 'react-dom/server';

import type { AuthUser } from '../lib/types';
import { stubModule } from './helpers/stubModule';

stubModule(require.resolve('next/navigation'), { useRouter: () => ({ push() {}, back() {} }) });

const { AppNavigationProvider } = require('../lib/appNavigationContext') as typeof import('../lib/appNavigationContext');
const { AuthProvider } = require('../lib/authContext') as typeof import('../lib/authContext');
const { PortfolioProvider } = require('../lib/portfolioContext') as typeof import('../lib/portfolioContext');
const { CardDetailPage } = require('../components/CardDetailPage') as typeof import('../components/CardDetailPage');

const USER: AuthUser = {
  id: 'user-1', email: 'test@example.com', name: null, username: null, publicSlug: null, bio: null, isPublic: false,
};

function renderPage(user: AuthUser | null) {
  return renderToStaticMarkup(
    <AuthProvider initialUser={user}>
      <AppNavigationProvider>
        <PortfolioProvider>
          <CardDetailPage cardId="base1-4" />
        </PortfolioProvider>
      </AppNavigationProvider>
    </AuthProvider>
  );
}

test('a logged-out visitor sees the card page with a login prompt', () => {
  const html = renderPage(null);
  assert.match(html, /base1-4/);
  assert.match(html, /Go to login/);
  assert.doesNotMatch(html, /Loading portfolio/);
});

test('a logged-in user still waits for their portfolio to load', () => {
  assert.match(renderPage(USER), /Loading portfolio/);
});
