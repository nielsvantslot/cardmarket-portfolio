import { redirect } from 'next/navigation';

import { ProfileEditor } from '@/components/ProfileEditor';
import {
  getSessionUser,
  SESSION_USER_SELECT,
} from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export default async function OnboardingPage() {
  const session = await getSessionUser();
  if (!session) {
    redirect("/login");
  }

  const user = await prisma.user.findUnique({
    where: { id: session.id },
    select: SESSION_USER_SELECT,
  });

  if (!user) {
    redirect("/login");
  }

  if (user.username) {
    redirect("/portfolio");
  }

  return (
    <ProfileEditor
      mode="onboarding"
      initialUser={user}
      title="Set up your profile"
      description="Choose a username before you continue. Your portfolio is private unless you share it."
    />
  );
}
