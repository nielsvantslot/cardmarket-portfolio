import { NextResponse } from 'next/server';

import { requireSessionUser } from '@/lib/auth';
import { buildGradingKey } from '@/lib/gradingKey';
import { prisma } from '@/lib/prisma';
import { routeErrorResponse } from '@/lib/routeError';

interface CardBody {
  cardId?: string;
  gradingKey?: string;
  quantity?: number;
  delta?: number;
  gradingCompany?: string;
  gradingGrade?: string;
  manualPriceOverride?: number | null;
}

function normalizeGradingValue(value: unknown, maxLength: number) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLength);
}

function normalizeManualPrice(value: unknown) {
  if (value == null) return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return Number(parsed.toFixed(2));
}

export async function POST(request: Request) {
  try {
    const user = await requireSessionUser();
    const body = (await request.json()) as CardBody;
    const cardId = (body.cardId ?? "").trim();

    if (!cardId) {
      return NextResponse.json({ error: "cardId is required" }, { status: 400 });
    }

    const gradingCompany = normalizeGradingValue(body.gradingCompany, 40);
    const gradingGrade = normalizeGradingValue(body.gradingGrade, 20);
    if (Boolean(gradingCompany) !== Boolean(gradingGrade)) {
      return NextResponse.json(
        { error: "gradingCompany and gradingGrade are both required for graded cards" },
        { status: 400 }
      );
    }

    const gradingKey = buildGradingKey(gradingCompany, gradingGrade);

    const added = Number.isFinite(body.delta) ? Math.max(1, Math.trunc(body.delta as number)) : 1;
    const manualPriceOverride = normalizeManualPrice(body.manualPriceOverride);

    const entry = await prisma.portfolioCard.upsert({
      where: {
        userId_cardId_gradingKey: {
          userId: user.id,
          cardId,
          gradingKey,
        },
      },
      update: {
        // Incremented by the database so simultaneous adds are all counted.
        quantity: { increment: added },
        // A blank price keeps the lot's saved override; clearing it goes through PATCH.
        manualPriceOverride: manualPriceOverride ?? undefined,
      },
      create: {
        userId: user.id,
        cardId,
        gradingKey,
        gradingCompany,
        gradingGrade,
        manualPriceOverride,
        quantity: added,
      },
      select: {
        cardId: true,
        quantity: true,
        gradingKey: true,
        gradingCompany: true,
        gradingGrade: true,
        manualPriceOverride: true,
        createdAt: true,
      },
    });

    return NextResponse.json({
      entry: {
        cardId: entry.cardId,
        quantity: entry.quantity,
        gradingKey: entry.gradingKey,
        gradingCompany: entry.gradingCompany,
        gradingGrade: entry.gradingGrade,
        manualPriceOverride: entry.manualPriceOverride,
        addedAt: entry.createdAt.getTime(),
      },
    });
  } catch (error) {
    return routeErrorResponse("POST /api/portfolio/cards", error);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireSessionUser();
    const body = (await request.json()) as CardBody;
    const cardId = (body.cardId ?? "").trim();
    const gradingKey = (body.gradingKey ?? "").trim();
    const quantity = Number.isFinite(body.quantity) ? Math.trunc(body.quantity as number) : null;
    const hasManualPricePatch = Object.prototype.hasOwnProperty.call(body, "manualPriceOverride");

    if (!cardId) {
      return NextResponse.json({ error: "cardId is required" }, { status: 400 });
    }

    if (!hasManualPricePatch && quantity != null && quantity <= 0) {
      await prisma.portfolioCard.deleteMany({ where: { userId: user.id, cardId, gradingKey } });
      return NextResponse.json({ removed: true });
    }

    const existing = await prisma.portfolioCard.findUnique({
      where: {
        userId_cardId_gradingKey: {
          userId: user.id,
          cardId,
          gradingKey,
        },
      },
      select: {
        quantity: true,
        gradingKey: true,
        gradingCompany: true,
        gradingGrade: true,
        manualPriceOverride: true,
      },
    });

    if (!existing) {
      return NextResponse.json({ error: "Portfolio lot not found" }, { status: 404 });
    }

    const nextQuantity = quantity ?? existing?.quantity ?? 1;

    if (nextQuantity <= 0) {
      await prisma.portfolioCard.deleteMany({ where: { userId: user.id, cardId, gradingKey } });
      return NextResponse.json({ removed: true });
    }

    const nextManualPriceOverride = hasManualPricePatch
      ? normalizeManualPrice(body.manualPriceOverride)
      : existing.manualPriceOverride;

    const entry = await prisma.portfolioCard.upsert({
      where: {
        userId_cardId_gradingKey: {
          userId: user.id,
          cardId,
          gradingKey,
        },
      },
      update: {
        quantity: nextQuantity,
        manualPriceOverride: nextManualPriceOverride,
      },
      create: {
        userId: user.id,
        cardId,
        quantity: nextQuantity,
        gradingKey: existing.gradingKey,
        gradingCompany: existing.gradingCompany,
        gradingGrade: existing.gradingGrade,
        manualPriceOverride: nextManualPriceOverride,
      },
      select: {
        cardId: true,
        quantity: true,
        gradingKey: true,
        gradingCompany: true,
        gradingGrade: true,
        manualPriceOverride: true,
        createdAt: true,
      },
    });

    return NextResponse.json({
      entry: {
        cardId: entry.cardId,
        quantity: entry.quantity,
        gradingKey: entry.gradingKey,
        gradingCompany: entry.gradingCompany,
        gradingGrade: entry.gradingGrade,
        manualPriceOverride: entry.manualPriceOverride,
        addedAt: entry.createdAt.getTime(),
      },
    });
  } catch (error) {
    return routeErrorResponse("PATCH /api/portfolio/cards", error);
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await requireSessionUser();
    const url = new URL(request.url);
    const cardId = (url.searchParams.get("cardId") ?? "").trim();
    const gradingKey = (url.searchParams.get("gradingKey") ?? "").trim();

    if (!cardId) {
      return NextResponse.json({ error: "cardId is required" }, { status: 400 });
    }

    await prisma.portfolioCard.deleteMany({ where: { userId: user.id, cardId, gradingKey } });
    return NextResponse.json({ removed: true });
  } catch (error) {
    return routeErrorResponse("DELETE /api/portfolio/cards", error);
  }
}
