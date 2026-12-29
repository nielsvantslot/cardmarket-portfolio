import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { NormalizedCard, PortfolioEntry } from '../lib/types';
import { formatEur, summarizeValue } from '../lib/valuation';

function entry(cardId: string, quantity: number, manualPriceOverride: number | null = null): PortfolioEntry {
  return { cardId, quantity, gradingKey: '', gradingCompany: null, gradingGrade: null, manualPriceOverride, addedAt: 0 };
}

const CARDS = new Map<string, NormalizedCard>([
  ['eur', { id: 'eur', name: 'Euro card', price: 10, currency: 'EUR' }],
  ['usd', { id: 'usd', name: 'Dollar card', price: 20, currency: 'USD' }],
  ['none', { id: 'none', name: 'Unpriced card', price: null, currency: null }],
]);

test('dollar prices are converted before being added to the euro total', () => {
  const summary = summarizeValue([entry('eur', 1), entry('usd', 2)], CARDS, 0.5);
  assert.deepEqual(summary, { totalValue: 30, pricedCopies: 3, unconvertedLots: 0 });
});

test('a manual price on a dollar card is converted too, as it is shown in dollars', () => {
  assert.equal(summarizeValue([entry('usd', 1, 100)], CARDS, 0.5).totalValue, 50);
});

test('a manual price on a card without a market price counts as euros', () => {
  assert.equal(summarizeValue([entry('none', 1, 100)], CARDS, 0.5).totalValue, 100);
});

test('without an exchange rate, dollar cards are left out and reported', () => {
  const summary = summarizeValue([entry('eur', 1), entry('usd', 2), entry('none', 1)], CARDS, null);
  assert.deepEqual(summary, { totalValue: 10, pricedCopies: 1, unconvertedLots: 1 });
});

test('the average is per copy, not per different card', () => {
  const { totalValue, pricedCopies } = summarizeValue([entry('eur', 7), entry('none', 5)], CARDS, 0.5);
  assert.equal(totalValue / pricedCopies, 10);
});

test('euro amounts start with the euro sign', () => {
  assert.equal(formatEur(985.171), '€985.17');
});
