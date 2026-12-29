import { NextResponse } from 'next/server';

/** 401 only when there is no valid session; anything else is logged and reported as a 500. */
export function routeErrorResponse(route: string, error: unknown) {
  if (error instanceof Error && error.message === "UNAUTHORIZED") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  console.error(`[${route}]`, error);
  return NextResponse.json({ error: "Internal server error" }, { status: 500 });
}
