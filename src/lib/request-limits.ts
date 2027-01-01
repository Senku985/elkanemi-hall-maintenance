import "server-only";

import { createClient } from "@/lib/supabase/server";

// The database enforces these, in the request_limits migration. They are
// repeated here only so the page can explain them.
const MAX_UNFINISHED = 3;
const MAX_PER_DAY = 5;

export const LIMIT_MESSAGES = {
  RL001: `You have ${MAX_UNFINISHED} unfinished requests, which is the most you can have at once. You can send another when one is fixed or cancelled.`,
  RL002: `You have sent ${MAX_PER_DAY} requests in the last 24 hours, which is the most allowed. Please try again later.`,
};

/** Explains why the resident can't send a request now, or returns null if they can. */
export async function getLimitMessage(residentId: string) {
  const supabase = await createClient();
  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const own = () =>
    supabase
      .from("requests")
      .select("id", { count: "exact", head: true })
      .eq("resident_id", residentId);

  const [unfinished, today] = await Promise.all([
    own().in("status", ["open", "in_progress"]),
    own().gt("created_at", dayAgo),
  ]);
  if (unfinished.error) throw unfinished.error;
  if (today.error) throw today.error;

  if ((unfinished.count ?? 0) >= MAX_UNFINISHED) return LIMIT_MESSAGES.RL001;
  if ((today.count ?? 0) >= MAX_PER_DAY) return LIMIT_MESSAGES.RL002;
  return null;
}
