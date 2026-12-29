import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { renderToStaticMarkup } from 'react-dom/server';

import { type PortfolioError, toPortfolioError } from '../lib/portfolioError';
import { ApiClientError } from '../lib/services/httpClient';
import { stubModule } from './helpers/stubModule';

let error: PortfolioError | null;
let user: { id: string } | null;

beforeEach(() => {
  error = null;
  user = { id: 'user-1' };
});

stubModule(require.resolve('../lib/authContext'), { useAuth: () => ({ user }) });
stubModule(require.resolve('../lib/portfolioContext'), {
  usePortfolioContext: () => ({ error, dismissError() {} }),
});
stubModule(require.resolve('../components/ui/PortfolioErrorBanner/PortfolioErrorBanner.module.css'), {});

const { PortfolioErrorBanner } = require('../components/ui/PortfolioErrorBanner') as typeof import('../components/ui/PortfolioErrorBanner');

const render = () => renderToStaticMarkup(<PortfolioErrorBanner />);

test('nothing is shown while everything works', () => {
  assert.equal(render(), '');
});

test('a failed save is announced', () => {
  error = 'save';
  assert.match(render(), /role="alert".*couldn&#x27;t be saved/);
});

test('a failed load is announced', () => {
  error = 'load';
  assert.match(render(), /role="alert".*couldn&#x27;t be loaded/);
});

test('an expired session offers a way to sign in', () => {
  error = toPortfolioError('save', new ApiClientError('Unauthorized', 401));
  assert.match(render(), /role="alert".*href="\/login"/);
});

test('a server failure is not mistaken for an expired session', () => {
  assert.equal(toPortfolioError('save', new ApiClientError('Internal server error', 500)), 'save');
});

test('nothing is shown after logging out', () => {
  error = 'session';
  user = null;
  assert.equal(render(), '');
});
