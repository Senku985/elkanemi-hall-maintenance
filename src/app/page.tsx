import { redirect } from "next/navigation";

import { ButtonLink, PageTitle } from "@/components/ui";
import { getProfile, homePath } from "@/lib/auth";

export default async function HomePage() {
  const profile = await getProfile();
  if (profile) redirect(homePath(profile));

  return (
    <div className="space-y-6">
      <PageTitle>Something broken in your room or hall?</PageTitle>
      <p className="max-w-prose text-lg">
        Report it here with a photo. You&apos;ll get a job number and can check its status at any
        time, without scrolling through the group chat.
      </p>
      <div className="flex flex-wrap gap-3">
        <ButtonLink href="/register">Register</ButtonLink>
        <ButtonLink href="/login" variant="plain">
          Log in
        </ButtonLink>
      </div>
      <p className="text-muted">
        For residents of Elkanemi Hall. An admin approves each new account.
      </p>
    </div>
  );
}
