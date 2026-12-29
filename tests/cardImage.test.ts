import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';

import { normalizeCard, searchCards } from '../lib/api';
import { cardImageUrl } from '../lib/cardImage';
import type { CardFull } from '../lib/types';

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

test("TCGdex's own image is used when it has one", () => {
  const image = 'https://assets.tcgdex.net/en/sm/sm3.5/1';
  assert.equal(cardImageUrl({ id: 'sm3.5-1', image }), `${image}/low.webp`);
});

test('a card without an image gets one from another source', () => {
  const expected = {
    'sm3.5-1': 'https://images.pokemontcg.io/sm35/1.png',
    'ecard3-H01': 'https://images.pokemontcg.io/ecard3/H1.png',
    'ecard2-50a': 'https://images.pokemontcg.io/ecard2/50.png',
    'exu-%3F': 'https://images.pokemontcg.io/ex10/question.png',
    'xya-24a': 'https://images.pokemontcg.io/xy4/24a.png',
    'swsh9tg-TG01': 'https://assets.tcgdex.net/en/swsh/swsh9/TG01/low.webp',
    'mep-032': 'https://images.scrydex.com/pokemon/mep-32/small',
  };
  for (const [id, url] of Object.entries(expected)) assert.equal(cardImageUrl({ id }), url);
});

test('reprints numbered differently elsewhere get their own picture', () => {
  assert.equal(cardImageUrl({ id: 'cel25cc-CC002' }), 'https://images.pokemontcg.io/cel25c/4_A.png');
  // Number 4 and 5 at the other source are Charizard and Delcatty.
  assert.equal(cardImageUrl({ id: '30th-c-004' }), 'https://images.scrydex.com/pokemon/me55c-11g/small');
  assert.equal(cardImageUrl({ id: '30th-c-005' }), 'https://images.scrydex.com/pokemon/me55c-18/small');
});

test('an image TCGdex lists but does not have is replaced', () => {
  assert.equal(
    cardImageUrl({ id: 'dc1-1', image: 'https://assets.tcgdex.net/en/xy/dc1/1' }),
    'https://images.pokemontcg.io/dc1/1.png',
  );
});

test('cards that were not checked get no image, as other sources answer with a wrong picture', () => {
  for (const id of ['mep-999', 'tk-xy-n-1', 'unknown-1', 'nodash', 'constructor-1']) {
    assert.equal(cardImageUrl({ id }), undefined);
  }
});

test('search results and loaded cards show the same replacement', async () => {
  const brief = { id: 'sm3.5-1', localId: '1', name: 'Bulbasaur' };
  globalThis.fetch = (async () => Response.json([brief])) as typeof fetch;
  const [found] = await searchCards('bulbasaur');
  const loaded = normalizeCard({ ...brief, category: 'Pokemon' } as CardFull);
  assert.equal(found.image, 'https://images.pokemontcg.io/sm35/1.png');
  assert.equal(loaded.image, found.image);
});
