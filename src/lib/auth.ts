import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import { createClient } from "@/lib/supabase/server";

/** The signed-in person's profile, or null. Cached for the current request. */
export const getProfile = cache(async () => {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) return null;

  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, room_number, role, approval")
    .eq("id", auth.claims.sub)
    .maybeSingle();
  if (error) throw error;
  return data;
});

export type Profile = NonNullable<Awaited<ReturnType<typeof getProfile>>>;

/** Where each kind of user belongs. */
export function homePath(profile: Pick<Profile, "role" | "approval">) {
  if (profile.role === "admin") return "/admin";
  return profile.approval === "approved" ? "/requests" : "/waiting";
}

/** Call at the top of every resident page and action. */
export async function requireResident(): Promise<Profile> {
  const profile = await getProfile();
  if (!profile) redirect("/login");
  if (homePath(profile) !== "/requests") redirect(homePath(profile));
  return profile;
}

/** Call at the top of every admin page and action. */
export async function requireAdmin(): Promise<Profile> {
  const profile = await getProfile();
  if (!profile) redirect("/login");
  if (profile.role !== "admin") redirect(homePath(profile));
  return profile;
}
