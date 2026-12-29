import { NextResponse } from 'next/server';

import { requireSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { routeErrorResponse } from '@/lib/routeError';
import {
  isChangeSnapshotDue,
  isDailySnapshotDue,
} from '@/lib/snapshotRule';

interface SnapshotBody {
  totalValue?: number;
  totalCards?: number;
  uniqueCards?: number;
  reason?: "daily" | "portfolio-change";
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

    const totals = { totalValue, totalCards, uniqueCards };
    const isDue = reason === "portfolio-change" ? isChangeSnapshotDue(totals, latest) : isDailySnapshotDue(totals, latest);
    if (!isDue) {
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
