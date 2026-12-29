import { createHmac } from 'node:crypto';

import { NextResponse } from 'next/server';

import { prisma } from './prisma';

export function clientIp(request: Request): string {
  // Vercel sets this header itself. On another host, make sure the proxy overwrites it.
  return request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
}

/**
 * Counts an attempt in the current time window. Call it before doing the work it
 * protects, so simultaneous attempts can't all pass.
 */
export async function countAttempt(windowMs: number, ...parts: [name: string, ...values: string[]]) {
  const now = Date.now();
  const windowIndex = Math.floor(now / windowMs);
  const windowEnd = (windowIndex + 1) * windowMs;
  // Includes the time window, so every window starts at zero, and hides emails and addresses.
  const key = createHmac("sha256", process.env.AUTH_SECRET ?? "")
    .update(JSON.stringify([windowIndex, ...parts]))
    .digest("hex");

  const { count } = await prisma.rateLimit.upsert({
    where: { key },
    create: { key, count: 1, expiresAt: new Date(windowEnd) },
    update: { count: { increment: 1 } },
  });

  // The first attempt in a window is a cheap moment to clean up old counters.
  if (count === 1) {
    await prisma.rateLimit.deleteMany({ where: { expiresAt: { lt: new Date(now) } } });
  }

  return { key, count, retryAfterSeconds: Math.ceil((windowEnd - now) / 1000) };
}

export function tooManyAttemptsResponse(attempts: string, retryAfterSeconds: number) {
  const minutes = Math.ceil(retryAfterSeconds / 60);
  return NextResponse.json(
    { error: `Too many ${attempts} attempts. Try again in ${minutes} ${minutes === 1 ? "minute" : "minutes"}.` },
    { status: 429, headers: { "Retry-After": String(retryAfterSeconds) } },
  );
}
