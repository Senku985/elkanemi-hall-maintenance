import { StatusTag } from "@/components/status-tag";
import { PageTitle } from "@/components/ui";
import { CATEGORY_LABELS, formatDateTime, jobNumber, STATUS_LABELS } from "@/lib/requests";
import type { Tables } from "@/lib/supabase/database.types";

type RequestCardProps = {
  request: Tables<"requests">;
  photoUrl?: string;
  /** Extra rows for the details list, as [label, value]. */
  extraDetails?: [string, React.ReactNode][];
};

/** The job card. Residents and admins see the same one. */
export function RequestCard({ request, photoUrl, extraDetails = [] }: RequestCardProps) {
  const details: [string, React.ReactNode][] = [
    ["Category", CATEGORY_LABELS[request.category]],
    ["Location", request.location],
    ...extraDetails,
  ];

  return (
    <article className="border border-line bg-paper">
      <div className="flex items-center justify-between border-b border-line px-4 py-3 sm:px-6">
        <p className="font-condensed text-2xl font-semibold">Job {jobNumber(request.id)}</p>
        <StatusTag status={request.status} />
      </div>
      <div className="space-y-6 p-4 sm:p-6">
        <PageTitle>{request.title}</PageTitle>
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1">
          {details.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-muted">{label}</dt>
              <dd className="min-w-0 break-words">{value}</dd>
            </div>
          ))}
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
  );
}

type HistoryEvent = Pick<
  Tables<"request_events">,
  "id" | "kind" | "status" | "note" | "worker_id" | "created_at"
> & {
  /** Who did it, in words: "you", "an admin" or a name. */
  by: string;
  workerName?: string;
};

export function RequestHistory({ events }: { events: HistoryEvent[] }) {
  return (
    <section>
      <h2 className="font-condensed text-2xl font-semibold">History</h2>
      <ol className="mt-2 space-y-3">
        {events.map((event) => (
          <li key={event.id}>
            {event.kind === "note" && (
              <p className="border border-line bg-paper p-3 text-lg break-words whitespace-pre-wrap">
                {event.note}
              </p>
            )}
            <span className="font-semibold">{describe(event)}</span>{" "}
            <span className="text-muted">
              by {event.by}, {formatDateTime(event.created_at)}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function describe(event: HistoryEvent) {
  if (event.kind === "note") return "Note left";
  if (event.kind === "status") return STATUS_LABELS[event.status];
  if (event.worker_id === null) return "Worker removed";
  return event.workerName ? `${event.workerName} assigned` : "Worker assigned";
}
