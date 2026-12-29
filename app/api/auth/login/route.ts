import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';

import { createSessionCookie } from '@/lib/auth';
import { startLoginAttempt } from '@/lib/loginLimit';
import { prisma } from '@/lib/prisma';

interface LoginBody {
  email?: string;
  password?: string;
}

export async function POST(request: Request) {
  const body = (await request.json()) as LoginBody;
  const email = (body.email ?? "").trim().toLowerCase();
  const password = body.password ?? "";

  const attempt = await startLoginAttempt(request, email);
  if (!attempt.allowed) {
    const minutes = Math.ceil(attempt.retryAfterSeconds / 60);
    return NextResponse.json(
      { error: `Too many login attempts. Try again in ${minutes} ${minutes === 1 ? "minute" : "minutes"}.` },
      { status: 429, headers: { "Retry-After": String(attempt.retryAfterSeconds) } },
    );
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
  }

  await attempt.succeeded();

  const sessionUser = {
    id: user.id,
    email: user.email,
    name: user.name,
    username: user.username,
    publicSlug: user.publicSlug,
    bio: user.bio,
  };
  await createSessionCookie(sessionUser);

  return NextResponse.json({ user: sessionUser });
}
