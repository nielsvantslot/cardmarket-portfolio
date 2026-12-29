interface Counter { key: string; count: number; expiresAt: Date }

/** In-memory stand-in for prisma.rateLimit. */
export function fakeRateLimit() {
  const counters = new Map<string, Counter>();
  return {
    counters,
    model: {
      upsert: async ({ where, create }: { where: { key: string }; create: Counter }) => {
        const existing = counters.get(where.key);
        const next = existing ? { ...existing, count: existing.count + 1 } : create;
        counters.set(where.key, next);
        return next;
      },
      updateMany: async ({ where, data }: { where: { key: string }; data: { count: { decrement: number } } }) => {
        const existing = counters.get(where.key);
        if (existing) counters.set(where.key, { ...existing, count: existing.count - data.count.decrement });
      },
      deleteMany: async ({ where }: { where: { key?: string; expiresAt?: { lt: Date } } }) => {
        for (const [key, counter] of counters) {
          if (key === where.key || (where.expiresAt && counter.expiresAt < where.expiresAt.lt)) counters.delete(key);
        }
      },
    },
  };
}
