import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { PageTitle } from "@/components/ui";
import { getProfile, homePath } from "@/lib/auth";

export const metadata: Metadata = { title: "Admin" };

export default async function AdminPage() {
  const profile = await getProfile();
  if (!profile) redirect("/login");
  if (profile.role !== "admin") redirect(homePath(profile));

  return (
    <div className="space-y-4">
      <PageTitle>Admin dashboard</PageTitle>
      <p className="text-lg">The dashboard is the next part to be built.</p>
    </div>
  );
}
