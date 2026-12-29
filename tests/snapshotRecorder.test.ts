import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import type { SnapshotInput } from '../lib/services/portfolioService';
import { createSnapshotRecorder } from '../lib/snapshotRecorder';

const TOTALS = { totalValue: 100, totalCards: 3, uniqueCards: 1 };

let reasons: SnapshotInput['reason'][];
let respond: () => { ok?: boolean; skipped?: boolean };

const recorder = () => createSnapshotRecorder({
  submitSnapshot: async (snapshot) => {
    reasons.push(snapshot.reason);
    return respond();
  },
});

beforeEach(() => {
  reasons = [];
  respond = () => ({ ok: true });
});

test('an edit is reported as a change only once', async () => {
  const { record } = recorder();
  await record(TOTALS, 0);
  await record(TOTALS, 1);
  await record(TOTALS, 1);
  await record(TOTALS, 2);
  assert.deepEqual(reasons, ['daily', 'portfolio-change', 'daily', 'portfolio-change']);
});

test('an edit is reported again when recording it failed', async () => {
  const { record } = recorder();
  respond = () => { throw new Error('offline'); };
  assert.equal(await record(TOTALS, 1), false);
  respond = () => ({ ok: true });
  assert.equal(await record(TOTALS, 1), true);
  assert.deepEqual(reasons, ['portfolio-change', 'portfolio-change']);
});

test('tells whether a new point was added, so the chart can refresh', async () => {
  const { record } = recorder();
  respond = () => ({ skipped: true });
  assert.equal(await record(TOTALS, 0), false);
});
