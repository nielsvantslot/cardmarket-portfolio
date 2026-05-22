import { NextRequest } from 'next/server';

import { getFeaturedCardIds } from '@/lib/api';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

function parseExcludedCardIds(request: NextRequest): string[] {
  const allValues = request.nextUrl.searchParams
    .getAll("exclude")
    .flatMap((value) => value.split(","))
    .map((value) => value.trim())
    .filter(Boolean);

  return Array.from(new Set(allValues));
}

export async function GET(request: NextRequest) {
  const countRaw = request.nextUrl.searchParams.get("count");
  const requestedCount = Number.parseInt(countRaw ?? "", 10);
  const count = Number.isNaN(requestedCount) ? 96 : requestedCount;
  const exclude = parseExcludedCardIds(request);

  try {
    const cardIds = await getFeaturedCardIds(count, exclude);
    return Response.json({ cardIds });
  } catch {
    return Response.json({ error: "Failed to fetch featured card IDs" }, { status: 500 });
  }
}
