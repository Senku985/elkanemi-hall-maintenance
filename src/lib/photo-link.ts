import "server-only";

import { createClient } from "@/lib/supabase/server";

const LINK_SECONDS = 10 * 60;

/** The photo bucket is private, so create a link that stops working soon. */
export async function getPhotoLink(path: string | null) {
  if (!path) return undefined;
  const supabase = await createClient();
  const { data } = await supabase.storage
    .from("request-photos")
    .createSignedUrl(path, LINK_SECONDS);
  return data?.signedUrl;
}
