import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { renderToStaticMarkup } from 'react-dom/server';

import type { PortfolioEntry } from '../lib/types';
import { stubModule } from './helpers/stubModule';

interface FooterProps {
  searchQty: number;
  userPresent: boolean;
  onSearchIncrement: () => void;
  onSearchDecrement: () => void;
}

const CARD = { id: 'base1-4', name: 'Charizard', price: 300, currency: 'EUR' };

let entries: PortfolioEntry[] = [];
let footer: FooterProps;
let updates: unknown[][] = [];
let hydrated = true;

stubModule(require.resolve('next/navigation'), {
  usePathname: () => '/search',
  useRouter: () => ({ push() {} }),
  useSearchParams: () => new URLSearchParams(),
});
stubModule(require.resolve('../lib/authContext'), { useAuth: () => ({ user: { id: 'user-1' } }) });
stubModule(require.resolve('../lib/appNavigationContext'), {
  useAppNavigation: () => ({ setCardDetailState() {} }),
});
stubModule(require.resolve('../lib/portfolioContext'), {
  usePortfolioContext: () => ({
    entries,
    hydrated,
    addCard: async () => {},
    updateQuantity: async (...args: unknown[]) => { updates.push(args); },
  }),
});
// Captures the props wired to the +/- buttons.
stubModule(require.resolve('../components/CardItem/CardItemFooter'), {
  CardItemFooter: (props: FooterProps) => { footer = props; return null; },
});

const { CardItem } = require('../components/CardItem') as typeof import('../components/CardItem');

function lot(gradingKey: string, quantity: number): PortfolioEntry {
  const [gradingCompany = null, gradingGrade = null] = gradingKey ? gradingKey.split(':') : [];
  return { cardId: CARD.id, gradingKey, gradingCompany, gradingGrade, quantity, manualPriceOverride: null, addedAt: 0 };
}

beforeEach(() => {
  updates = [];
  hydrated = true;
});

test('search buttons step the raw quantity when graded copies are also owned', () => {
  entries = [lot('PSA:10', 2), lot('', 1)];
  renderToStaticMarkup(<CardItem card={CARD} mode="search" />);

  assert.equal(footer.searchQty, 1);
  footer.onSearchIncrement();
  footer.onSearchDecrement();
  assert.deepEqual(updates, [[CARD.id, '', 2], [CARD.id, '', 0]]);
});

test('search offers a first raw copy when only graded copies are owned', () => {
  entries = [lot('PSA:10', 2)];
  renderToStaticMarkup(<CardItem card={CARD} mode="search" />);

  assert.equal(footer.searchQty, 0);
});

test('search controls stay hidden until the portfolio has loaded', () => {
  entries = [];
  hydrated = false;
  renderToStaticMarkup(<CardItem card={CARD} mode="search" />);
  assert.equal(footer.userPresent, false);

  hydrated = true;
  renderToStaticMarkup(<CardItem card={CARD} mode="search" />);
  assert.equal(footer.userPresent, true);
});
