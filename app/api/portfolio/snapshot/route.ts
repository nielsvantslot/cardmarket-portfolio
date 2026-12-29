import { NextResponse } from 'next/server';

import { requireSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { routeErrorResponse } from '@/lib/routeError';

interface SnapshotBody {
  totalValue?: number;
  totalCards?: number;
  uniqueCards?: number;
  reason?: "daily" | "portfolio-change";
}

const DAILY_SNAPSHOT_COOLDOWN_MS = 1000 * 60 * 60 * 24;
const VALUE_EPSILON = 0.0001;

interface Totals {
  totalValue: number;
  totalCards: number;
  uniqueCards: number;
}

function shouldRecord(
  reason: "daily" | "portfolio-change",
  next: Totals,
  latest: (Totals & { createdAt: Date }) | null,
): boolean {
  // History starts with the first card.
  if (!latest) return next.totalCards > 0;

  // Also catches edits from a visit that never opened the portfolio page.
  if (latest.totalCards !== next.totalCards || latest.uniqueCards !== next.uniqueCards) return true;
  if (next.totalCards === 0) return false;

  if (reason === "portfolio-change") return Math.abs(latest.totalValue - next.totalValue) >= VALUE_EPSILON;
  return Date.now() - latest.createdAt.getTime() >= DAILY_SNAPSHOT_COOLDOWN_MS;
}

export async function POST(request: Request) {
  try {
    const user = await requireSessionUser();
    const body = (await request.json()) as SnapshotBody;
    const reason = body.reason === "portfolio-change" ? "portfolio-change" : "daily";

    const totalValue = Number(body.totalValue ?? 0);
    const totalCards = Math.max(0, Math.trunc(body.totalCards ?? 0));
    const uniqueCards = Math.max(0, Math.trunc(body.uniqueCards ?? 0));

    if (!Number.isFinite(totalValue)) {
      return NextResponse.json({ error: "Invalid totalValue" }, { status: 400 });
    }

    const latest = await prisma.portfolioSnapshot.findFirst({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      select: {
        createdAt: true,
        totalValue: true,
        totalCards: true,
        uniqueCards: true,
      },
    });

    if (!shouldRecord(reason, { totalValue, totalCards, uniqueCards }, latest)) {
      return NextResponse.json({ skipped: true });
    }

    await prisma.portfolioSnapshot.create({
      data: {
        userId: user.id,
        totalValue,
        totalCards,
        uniqueCards,
      },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    return routeErrorResponse("POST /api/portfolio/snapshot", error);
  }
}
