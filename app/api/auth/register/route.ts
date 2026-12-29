import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';

import {
  createSessionCookie,
  SESSION_USER_SELECT,
} from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import {
  clientIp,
  countAttempt,
  tooManyAttemptsResponse,
} from '@/lib/rateLimit';

const HOUR_MS = 60 * 60 * 1000;
const MAX_SIGNUPS_PER_IP_PER_HOUR = 5;

interface RegisterBody {
  email?: string;
  password?: string;
}

function isEmail(input: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input);
}

export async function POST(request: Request) {
  const body = (await request.json()) as RegisterBody;
  const email = (body.email ?? "").trim().toLowerCase();
  const password = body.password ?? "";

  if (!isEmail(email)) {
    return NextResponse.json({ error: "Please provide a valid email address." }, { status: 400 });
  }

  if (password.length < 8) {
    return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
  }

  // Emails that already have an account count too, so they can't be probed without limit.
  const { count, retryAfterSeconds } = await countAttempt(HOUR_MS, "register", clientIp(request));
  if (count > MAX_SIGNUPS_PER_IP_PER_HOUR) {
    return tooManyAttemptsResponse("sign-up", retryAfterSeconds);
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      name: null,
    },
    select: SESSION_USER_SELECT,
  });

  await createSessionCookie(user);
  return NextResponse.json({ user });
}
