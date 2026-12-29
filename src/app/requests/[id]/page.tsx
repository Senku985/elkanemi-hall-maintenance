import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { StatusTag } from "@/components/status-tag";
import { PageTitle } from "@/components/ui";
import { requireResident } from "@/lib/auth";
import { CATEGORY_LABELS, formatDateTime, jobNumber, STATUS_LABELS } from "@/lib/requests";
import { createClient } from "@/lib/supabase/server";
import { CancelForm } from "./cancel-form";

export const metadata: Metadata = { title: "Request details" };

const PHOTO_LINK_SECONDS = 10 * 60;

export default async function RequestPage({ params }: PageProps<"/requests/[id]">) {
  const resident = await requireResident();
  const { id } = await params;
  if (!/^\d{1,15}$/.test(id)) notFound();

  const supabase = await createClient();
  const { data: request, error } = await supabase
    .from("requests")
    .select("*, request_events (id, status, actor_id, created_at)")
    .eq("id", Number(id))
    .order("id", { referencedTable: "request_events" })
    .maybeSingle();
  if (error) throw error;
  // Someone else's request looks exactly like one that doesn't exist.
  if (!request) notFound();

  let photoUrl: string | undefined;
  if (request.photo_path) {
    // The bucket is private, so create a link that stops working soon.
    const { data } = await supabase.storage
      .from("request-photos")
      .createSignedUrl(request.photo_path, PHOTO_LINK_SECONDS);
    photoUrl = data?.signedUrl;
  }

  return (
    <div className="space-y-6">
      <Link href="/requests" className="inline-block py-2 underline underline-offset-4">
        Back to my requests
      </Link>

      <article className="border border-line bg-paper">
        <div className="flex items-center justify-between border-b border-line px-4 py-3 sm:px-6">
          <p className="font-condensed text-2xl font-semibold">Job {jobNumber(request.id)}</p>
          <StatusTag status={request.status} />
        </div>
        <div className="space-y-6 p-4 sm:p-6">
          <PageTitle>{request.title}</PageTitle>
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1">
            <dt className="text-muted">Category</dt>
            <dd>{CATEGORY_LABELS[request.category]}</dd>
            <dt className="text-muted">Location</dt>
            <dd className="break-words">{request.location}</dd>
          </dl>
          <p className="text-lg break-words whitespace-pre-wrap">{request.description}</p>
          {photoUrl && (
            // eslint-disable-next-line @next/next/no-img-element -- the link expires, so it can't be cached
            <img src={photoUrl} alt={`Photo of the problem: ${request.title}`} className="w-full" />
          )}
          {request.photo_path && !photoUrl && (
            <p className="text-muted">The photo couldn&apos;t be loaded. Reload to try again.</p>
          )}
        </div>
      </article>

      <section>
        <h2 className="font-condensed text-2xl font-semibold">History</h2>
        <ol className="mt-2 space-y-1">
          {request.request_events.map((event) => (
            <li key={event.id}>
              <span className="font-semibold">{STATUS_LABELS[event.status]}</span>{" "}
              <span className="text-muted">
                by {event.actor_id === resident.id ? "you" : "an admin"},{" "}
                {formatDateTime(event.created_at)}
              </span>
            </li>
          ))}
        </ol>
      </section>

      {request.status === "open" && <CancelForm id={request.id} />}
    </div>
  );
}
