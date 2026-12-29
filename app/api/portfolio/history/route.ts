import { NextResponse } from 'next/server';

import { requireSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { routeErrorResponse } from '@/lib/routeError';

export async function GET() {
  try {
    const user = await requireSessionUser();

    const snapshots = await prisma.portfolioSnapshot.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "asc" },
      select: {
        totalValue: true,
        totalCards: true,
        uniqueCards: true,
        createdAt: true,
      },
    });

    return NextResponse.json({
      snapshots: snapshots.map((item: { totalValue: number; totalCards: number; uniqueCards: number; createdAt: Date }) => ({
        totalValue: item.totalValue,
        totalCards: item.totalCards,
        uniqueCards: item.uniqueCards,
        createdAt: item.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    return routeErrorResponse("GET /api/portfolio/history", error);
  }
}
