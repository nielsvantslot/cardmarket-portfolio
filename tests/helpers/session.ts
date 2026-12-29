import { stubModule } from './stubModule';

process.env.AUTH_SECRET = 'test-secret';

const jar = new Map<string, string>();

/** Call before requiring a route. Gives it a cookie store that signIn() can fill. */
export function stubCookies() {
  stubModule(require.resolve('next/headers'), {
    cookies: async () => ({
      get: (name: string) => (jar.has(name) ? { value: jar.get(name) } : undefined),
      set: (name: string, value: string) => jar.set(name, value),
    }),
  });
}

export async function signIn() {
  const { createSessionCookie } = require('../../lib/auth') as typeof import('../../lib/auth');
  await createSessionCookie({
    id: 'user-1', email: 'test@example.com', name: null, username: null, publicSlug: null, bio: null,
  });
}
