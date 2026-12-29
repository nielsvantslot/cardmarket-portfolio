import assert from 'node:assert/strict';
import { test } from 'node:test';

import { renderToStaticMarkup } from 'react-dom/server';

import { stubModule } from './helpers/stubModule';

stubModule(require.resolve('../components/CardItem'), { CardItem: () => null });
stubModule(require.resolve('../components/ui/StatCard/StatCard.module.css'), {});

const { PublicPortfolioClient } = require('../components/PublicPortfolioClient') as typeof import('../components/PublicPortfolioClient');
const render = (bio: string | null) => renderToStaticMarkup(<PublicPortfolioClient ownerName="Ash" bio={bio} entries={[]} />);

test('visitors see the bio, as plain text', () => {
  assert.match(render('I collect <b>Pikachu</b>'), /I collect &lt;b&gt;Pikachu&lt;\/b&gt;/);
});

test('without a bio the page shows the standard line', () => {
  assert.match(render(null), /Public collection snapshot/);
  assert.doesNotMatch(render('Hello'), /Public collection snapshot/);
});
