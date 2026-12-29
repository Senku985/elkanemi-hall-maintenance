import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { ButtonLink, PageTitle } from "@/components/ui";
import { getProfile, homePath } from "@/lib/auth";

export const metadata: Metadata = { title: "Account status" };

export default async function WaitingPage() {
  const profile = await getProfile();
  if (!profile) redirect("/login");
  if (homePath(profile) !== "/waiting") redirect(homePath(profile));

  if (profile.approval === "rejected") {
    return (
      <div className="space-y-4">
        <PageTitle>Your registration wasn&apos;t approved</PageTitle>
        <p className="text-lg">
          The admin couldn&apos;t match {profile.full_name} to room {profile.room_number}. Please
          speak to a hall admin to sort it out.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageTitle>Waiting for approval</PageTitle>
      <p className="text-lg">
        Thanks, {profile.full_name}. An admin needs to confirm that you live in room{" "}
        {profile.room_number}. After that you can report problems here.
      </p>
      {/* A normal page load, so the latest approval is always fetched. */}
      <ButtonLink href="/waiting" variant="plain" prefetch={false}>
        Check again
      </ButtonLink>
    </div>
  );
}
