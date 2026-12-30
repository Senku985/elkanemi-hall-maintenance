import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { RequestCard, RequestHistory } from "@/components/request-view";
import { requireResident } from "@/lib/auth";
import { getPhotoLink } from "@/lib/photo-link";
import { parseId } from "@/lib/requests";
import { createClient } from "@/lib/supabase/server";
import { CancelForm } from "./cancel-form";

export const metadata: Metadata = { title: "Request details" };

export default async function RequestPage({ params }: PageProps<"/requests/[id]">) {
  const resident = await requireResident();
  const id = parseId((await params).id);
  if (id === null) notFound();

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("requests")
    .select("*, request_events (id, kind, status, note, worker_id, actor_id, created_at)")
    .eq("id", id)
    .order("id", { referencedTable: "request_events" })
    .maybeSingle();
  if (error) throw error;
  // Someone else's request looks exactly like one that doesn't exist.
  if (!data) notFound();

  const { request_events, ...request } = data;
  const events = request_events.map((event) => ({
    ...event,
    by: event.actor_id === resident.id ? "you" : "an admin",
  }));

  return (
    <div className="space-y-6">
      <Link href="/requests" className="inline-block py-2 underline underline-offset-4">
        Back to my requests
      </Link>
      <RequestCard request={request} photoUrl={await getPhotoLink(request.photo_path)} />
      <RequestHistory events={events} />
      {request.status === "open" && <CancelForm id={request.id} />}
    </div>
  );
}
