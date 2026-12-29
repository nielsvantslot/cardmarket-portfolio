import { NextResponse } from 'next/server';

/**
 * 401 only when there is no valid session and 400 for a body that isn't JSON.
 * Anything else is logged and reported as a 500.
 */
export function routeErrorResponse(route: string, error: unknown) {
  if (error instanceof Error && error.message === "UNAUTHORIZED") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (error instanceof SyntaxError) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  console.error(`[${route}]`, error);
  return NextResponse.json({ error: "Internal server error" }, { status: 500 });
}
