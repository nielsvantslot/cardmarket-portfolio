import { redirect } from 'next/navigation';

import { ProfileEditor } from '@/components/ProfileEditor';
import {
  getSessionUser,
  SESSION_USER_SELECT,
} from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export default async function SettingsPage() {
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

  return (
    <ProfileEditor
      mode="settings"
      initialUser={user}
      title="Account settings"
      description="Update your profile and choose who can see your portfolio."
    />
  );
}
