import { NextResponse } from 'next/server';

import {
  createSessionCookie,
  requireSessionUser,
  SESSION_USER_SELECT,
} from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { MAX_BIO_LENGTH } from '@/lib/profile';
import { routeErrorResponse } from '@/lib/routeError';

interface ProfileBody {
  username?: string;
  publicSlug?: string;
  name?: string;
  bio?: string;
  isPublic?: boolean;
}

function normalizeSlug(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function validateUsername(value: string): boolean {
  return /^[a-zA-Z0-9_]{3,24}$/.test(value);
}

function validatePublicSlug(value: string): boolean {
  return /^[a-z0-9-]{3,32}$/.test(value);
}

function isUniqueConstraintError(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === "P2002";
}

export async function GET() {
  try {
    const session = await requireSessionUser();
    const user = await prisma.user.findUnique({
      where: { id: session.id },
      select: SESSION_USER_SELECT,
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ user });
  } catch (error) {
    return routeErrorResponse("GET /api/account/profile", error);
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await requireSessionUser();
    const body = (await request.json()) as ProfileBody;

    const updates: { username?: string; publicSlug?: string; name?: string | null; bio?: string | null; isPublic?: boolean } = {};

    if (body.username !== undefined) {
      const username = body.username.trim();
      if (!validateUsername(username)) {
        return NextResponse.json({ error: "Username must be 3-24 chars (letters, numbers, underscore)." }, { status: 400 });
      }
      updates.username = username;
    }

    if (body.publicSlug !== undefined) {
      const slug = normalizeSlug(body.publicSlug);
      if (!validatePublicSlug(slug)) {
        return NextResponse.json({ error: "Public URL slug must be 3-32 chars (lowercase, numbers, hyphens)." }, { status: 400 });
      }
      updates.publicSlug = slug;
    }

    if (body.name !== undefined) {
      updates.name = body.name.trim() || null;
    }

    if (body.bio !== undefined) {
      const bio = typeof body.bio === "string" ? body.bio.trim() : null;
      if (bio === null || bio.length > MAX_BIO_LENGTH) {
        return NextResponse.json({ error: `Bio can be ${MAX_BIO_LENGTH} characters at most.` }, { status: 400 });
      }
      updates.bio = bio || null;
    }

    if (body.isPublic !== undefined) {
      if (typeof body.isPublic !== "boolean") {
        return NextResponse.json({ error: "isPublic must be true or false." }, { status: 400 });
      }
      if (body.isPublic && !updates.publicSlug) {
        const current = await prisma.user.findUnique({ where: { id: session.id }, select: { publicSlug: true } });
        if (!current?.publicSlug) {
          return NextResponse.json({ error: "Choose a public URL to share your portfolio." }, { status: 400 });
        }
      }
      updates.isPublic = body.isPublic;
    }

    try {
      const user = await prisma.user.update({
        where: { id: session.id },
        data: updates,
        select: SESSION_USER_SELECT,
      });

      await createSessionCookie(user);
      return NextResponse.json({ user });
    } catch (error) {
      if (!isUniqueConstraintError(error)) throw error;
      return NextResponse.json({ error: "Username or public URL is already in use." }, { status: 409 });
    }
  } catch (error) {
    return routeErrorResponse("PATCH /api/account/profile", error);
  }
}
