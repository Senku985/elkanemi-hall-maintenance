"use server";

import { getProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const LINK_SECONDS = 10 * 60;

/**
 * Makes a short-lived link to a request's photo. It is only called when someone
 * presses the button. The access rules decide whose photos this person can see.
 */
export async function getPhotoLink(requestId: number): Promise<string | null> {
  if (!(await getProfile())) return null;

  const supabase = await createClient();
  const { data: request } = await supabase
    .from("requests")
    .select("photo_path")
    .eq("id", requestId)
    .maybeSingle();
  if (!request?.photo_path) return null;

  const { data, error } = await supabase.storage
    .from("request-photos")
    .createSignedUrl(request.photo_path, LINK_SECONDS);
  if (error) console.error("Creating a photo link failed:", error);
  return data?.signedUrl ?? null;
}
