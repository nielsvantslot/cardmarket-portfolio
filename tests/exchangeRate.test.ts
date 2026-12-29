import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';

import { GET } from '../app/api/exchange-rate/route';

const realFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = realFetch;
});

function upstream(respond: () => Response) {
  globalThis.fetch = (async () => respond()) as typeof fetch;
}

test('returns the dollar to euro rate', async () => {
  upstream(() => Response.json({ base: 'USD', rates: { EUR: 0.93791 } }));
  const response = await GET();
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { usdToEur: 0.93791 });
});

test('reports an unusable rate instead of passing it on', async () => {
  upstream(() => Response.json({ base: 'USD', rates: {} }));
  assert.equal((await GET()).status, 502);
});

test('reports a failing rate service', async () => {
  upstream(() => new Response(null, { status: 503 }));
  assert.equal((await GET()).status, 502);
});
