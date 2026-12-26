import { redirect } from "next/navigation";
import { authIsRequired, getDashboardPath } from "@/lib/auth-utils";
import { db } from "@/lib/db";
import GoogleProfileOnboarding from "@/components/google-profile-onboarding";

export const dynamic = "force-dynamic";

export default async function GoogleOnboardingPage() {
  const session = await authIsRequired();
  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: { name: true, image: true, username: true, profession: true, onboardingCompleted: true },
  });
  if (!user || (user.onboardingCompleted && user.username && user.profession)) {
    redirect(getDashboardPath(session.user.role));
  }
  return (
    <GoogleProfileOnboarding
      name={user.name ?? ""}
      initialImage={user.image ?? null}
      required
    />
  );
}
