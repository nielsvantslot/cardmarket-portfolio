import { NextResponse } from 'next/server';

import { requireSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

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

function buildGradingKey(gradingCompany: string | null, gradingGrade: string | null) {
  if (!gradingCompany || !gradingGrade) return "";
  return `${gradingCompany.toUpperCase()}:${gradingGrade.toUpperCase()}`;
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
    const hasManualPriceOverride = Object.prototype.hasOwnProperty.call(body, "manualPriceOverride");

    const delta = Number.isFinite(body.delta) ? Math.trunc(body.delta as number) : 1;

    const existing = await prisma.portfolioCard.findUnique({
      where: {
        userId_cardId_gradingKey: {
          userId: user.id,
          cardId,
          gradingKey,
        },
      },
    });

    const nextQuantity = Math.max(1, (existing?.quantity ?? 0) + delta);
    const manualPriceOverride = gradingKey
      ? (hasManualPriceOverride
          ? normalizeManualPrice(body.manualPriceOverride)
          : (existing?.manualPriceOverride ?? null))
      : null;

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
        manualPriceOverride,
      },
      create: {
        userId: user.id,
        cardId,
        gradingKey,
        gradingCompany,
        gradingGrade,
        manualPriceOverride,
        quantity: nextQuantity,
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
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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
      ? (existing.gradingKey ? normalizeManualPrice(body.manualPriceOverride) : null)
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
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
