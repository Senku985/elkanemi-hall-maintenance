import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { RequestCard, RequestHistory } from "@/components/request-view";
import { requireAdmin } from "@/lib/auth";
import { getPhotoLink } from "@/lib/photo-link";
import { parseId } from "@/lib/requests";
import { createClient } from "@/lib/supabase/server";
import { UpdateForm } from "./update-form";

export const metadata: Metadata = { title: "Manage request" };

export default async function AdminRequestPage({ params }: PageProps<"/admin/requests/[id]">) {
  await requireAdmin();
  const id = parseId((await params).id);
  if (id === null) notFound();

  const supabase = await createClient();
  const [{ data, error }, { data: workers, error: workersError }] = await Promise.all([
    supabase
      .from("requests")
      .select(
        `*,
         resident:profiles!requests_resident_id_fkey (full_name, room_number, email),
         worker:workers (name, trade, phone),
         request_events (
           id, kind, status, note, worker_id, created_at,
           actor:profiles (full_name),
           worker:workers (name)
         )`,
      )
      .eq("id", id)
      .order("id", { referencedTable: "request_events" })
      .maybeSingle(),
    supabase.from("workers").select("id, name, trade, active").order("name"),
  ]);
  if (error) throw error;
  if (workersError) throw workersError;
  if (!data) notFound();

  const { request_events, resident, worker, ...request } = data;
  const events = request_events.map(({ actor, worker, ...event }) => ({
    ...event,
    by: actor?.full_name ?? "a hall admin",
    workerName: worker?.name,
  }));
  // Someone switched off stays in the list only where they are already assigned.
  const choices = workers.filter((choice) => choice.active || choice.id === request.worker_id);

  return (
    <div className="space-y-6">
      <Link href="/admin" className="inline-block py-2 underline underline-offset-4">
        Back to all requests
      </Link>
      <RequestCard
        request={request}
        photoUrl={await getPhotoLink(request.photo_path)}
        extraDetails={[
          ["Resident", `${resident.full_name}, room ${resident.room_number}`],
          [
            "Email",
            <ContactLink key="email" href={`mailto:${resident.email}`} text={resident.email} />,
          ],
          [
            "Worker",
            worker ? (
              <>
                {worker.name}, {worker.trade},{" "}
                <ContactLink href={`tel:${worker.phone.replaceAll(" ", "")}`} text={worker.phone} />
              </>
            ) : (
              "Nobody yet"
            ),
          ],
        ]}
      />
      {request.status === "cancelled" ? (
        <p>The resident cancelled this request, so it can&apos;t be changed.</p>
      ) : (
        <UpdateForm
          id={request.id}
          status={request.status}
          workerId={request.worker_id}
          workers={choices}
        />
      )}
      <RequestHistory events={events} />
    </div>
  );
}

function ContactLink({ href, text }: { href: string; text: string }) {
  return (
    <a href={href} className="underline underline-offset-4">
      {text}
    </a>
  );
}
