import { NextResponse } from 'next/server';

import { requireSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { routeErrorResponse } from '@/lib/routeError';
import {
  parseSealedInput,
  toSealedProduct,
} from '@/lib/sealedProduct';

/** Changes only the given fields; null or an empty text clears an optional one. */
export async function PATCH(request: Request, context: RouteContext<"/api/portfolio/sealed/[id]">) {
  try {
    const user = await requireSessionUser();
    const { id } = await context.params;
    const patch = (await request.json()) as object | null;

    const existing = await prisma.sealedItem.findFirst({ where: { id, userId: user.id } });
    if (!existing) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const parsed = parseSealedInput({ ...toSealedProduct(existing), ...patch });
    if ("error" in parsed) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const updated = await prisma.sealedItem.update({ where: { id }, data: parsed.input });
    return NextResponse.json({ item: toSealedProduct(updated) });
  } catch (error) {
    return routeErrorResponse("PATCH /api/portfolio/sealed/[id]", error);
  }
}

export async function DELETE(_request: Request, context: RouteContext<"/api/portfolio/sealed/[id]">) {
  try {
    const user = await requireSessionUser();
    const { id } = await context.params;

    await prisma.sealedItem.deleteMany({ where: { id, userId: user.id } });
    return NextResponse.json({ removed: true });
  } catch (error) {
    return routeErrorResponse("DELETE /api/portfolio/sealed/[id]", error);
  }
}
