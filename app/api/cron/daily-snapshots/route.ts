import { NextResponse } from 'next/server';

import { recordDailySnapshots } from '@/lib/dailySnapshots';
import { routeErrorResponse } from '@/lib/routeError';

export const maxDuration = 60;

/** Called once a day by Vercel, which sends CRON_SECRET along. See vercel.json. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    return NextResponse.json(await recordDailySnapshots());
  } catch (error) {
    return routeErrorResponse("GET /api/cron/daily-snapshots", error);
  }
}
