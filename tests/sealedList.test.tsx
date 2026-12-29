import assert from 'node:assert/strict';
import { test } from 'node:test';

import { renderToStaticMarkup } from 'react-dom/server';

import type { SealedProduct } from '../lib/types';
import { stubModule } from './helpers/stubModule';

let sealedItems: SealedProduct[] = [];
stubModule(require.resolve('../components/forms/forms.module.css'), {});
stubModule(require.resolve('../components/ui/StatCard/StatCard.module.css'), {});
stubModule(require.resolve('../lib/portfolioContext'), { usePortfolioContext: () => ({ sealedItems, hydrated: true }) });

const { SealedList } = require('../components/SealedList') as typeof import('../components/SealedList');
const render = () => renderToStaticMarkup(<SealedList />);

const item = (id: string, change: Partial<SealedProduct>): SealedProduct => ({
  id, name: id, setName: null, type: 'etb', condition: 'sealed', quantity: 1,
  purchasePrice: null, currency: null, notes: null, addedAt: 0, ...change,
});

test('without products it explains what to add', () => {
  assert.match(render(), /No sealed products yet/);
});

test('products are listed, and the amounts paid are totalled per currency', () => {
  sealedItems = [
    item('Celebrations', { quantity: 2, purchasePrice: 50, currency: 'EUR' }),
    item('Shrouded Fable', { purchasePrice: 20.5, currency: 'EUR' }),
    item('Hidden Fates', { quantity: 3, purchasePrice: 10, currency: 'USD' }),
    item('Gift', {}),
  ];
  const html = render();
  assert.match(html, /Celebrations/);
  assert.match(html, /Elite Trainer Box/);
  assert.match(html, /€120\.50 \+ \$30\.00/);
  assert.match(html, />7</);
});
