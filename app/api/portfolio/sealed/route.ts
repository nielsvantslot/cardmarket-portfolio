import { NextResponse } from 'next/server';

import { requireSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { routeErrorResponse } from '@/lib/routeError';
import {
  parseSealedInput,
  toSealedProduct,
} from '@/lib/sealedProduct';

export async function POST(request: Request) {
  try {
    const user = await requireSessionUser();
    const parsed = parseSealedInput(await request.json());
    if ("error" in parsed) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const created = await prisma.sealedItem.create({ data: { userId: user.id, ...parsed.input } });
    return NextResponse.json({ item: toSealedProduct(created) });
  } catch (error) {
    return routeErrorResponse("POST /api/portfolio/sealed", error);
  }
}
