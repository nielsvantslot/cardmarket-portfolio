import { createHmac } from 'node:crypto';

import { prisma } from './prisma';

const WINDOW_MS = 15 * 60 * 1000;
/** Per email and address together, so a stranger can't lock the owner out. */
const MAX_PER_ACCOUNT_AND_IP = 5;
/** Per address, to stop one machine from trying many accounts. */
const MAX_PER_IP = 50;

type LoginAttempt =
  | { allowed: false; retryAfterSeconds: number }
  | { allowed: true; succeeded: () => Promise<void> };

function clientIp(request: Request): string {
  // Vercel sets this header itself. On another host, make sure the proxy overwrites it.
  return request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
}

/** Includes the time window, so every window starts at zero, and hides the email and address. */
function counterKey(windowIndex: number, ...parts: string[]): string {
  return createHmac("sha256", process.env.AUTH_SECRET ?? "")
    .update(JSON.stringify([windowIndex, ...parts]))
    .digest("hex");
}

async function countAttempt(key: string, expiresAt: Date): Promise<number> {
  const { count } = await prisma.rateLimit.upsert({
    where: { key },
    create: { key, count: 1, expiresAt },
    update: { count: { increment: 1 } },
  });
  return count;
}

/**
 * Counts a login attempt. Call it before checking the password, so simultaneous
 * attempts can't all pass, and call succeeded() when the password was right.
 */
export async function startLoginAttempt(request: Request, email: string): Promise<LoginAttempt> {
  const now = Date.now();
  const windowIndex = Math.floor(now / WINDOW_MS);
  const windowEnd = (windowIndex + 1) * WINDOW_MS;
  const expiresAt = new Date(windowEnd);

  const ip = clientIp(request);
  const accountKey = counterKey(windowIndex, "account", email, ip);
  const ipKey = counterKey(windowIndex, "ip", ip);

  const [accountCount, ipCount] = await Promise.all([
    countAttempt(accountKey, expiresAt),
    countAttempt(ipKey, expiresAt),
  ]);

  // An address's first attempt in a window is a cheap moment to clean up old counters.
  if (ipCount === 1) {
    await prisma.rateLimit.deleteMany({ where: { expiresAt: { lt: new Date(now) } } });
  }

  if (accountCount > MAX_PER_ACCOUNT_AND_IP || ipCount > MAX_PER_IP) {
    return { allowed: false, retryAfterSeconds: Math.ceil((windowEnd - now) / 1000) };
  }

  return {
    allowed: true,
    async succeeded() {
      await Promise.all([
        prisma.rateLimit.deleteMany({ where: { key: accountKey } }),
        prisma.rateLimit.updateMany({ where: { key: ipKey }, data: { count: { decrement: 1 } } }),
      ]);
    },
  };
}
