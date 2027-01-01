import { PhotoButton } from "@/components/photo-button";
import { StatusTag } from "@/components/status-tag";
import { PageTitle } from "@/components/ui";
import { CATEGORY_LABELS, formatDateTime, jobNumber, STATUS_LABELS } from "@/lib/requests";
import type { Tables } from "@/lib/supabase/database.types";

type RequestCardProps = {
  request: Tables<"requests">;
  /** Extra rows for the details list, as [label, value]. */
  extraDetails?: [string, React.ReactNode][];
};

/** The job card. Residents and admins see the same one. */
export function RequestCard({ request, extraDetails = [] }: RequestCardProps) {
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
        {request.photo_path && <PhotoButton requestId={request.id} title={request.title} />}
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

const LATEST = 3;

/** Newest first. Older entries are tucked away so a long job stays readable. */
export function RequestHistory({ events }: { events: HistoryEvent[] }) {
  const newestFirst = events.toReversed();
  const older = newestFirst.slice(LATEST);

  return (
    <section className="space-y-3">
      <h2 className="font-condensed text-2xl font-semibold">History</h2>
      <EventList events={newestFirst.slice(0, LATEST)} />
      {older.length > 0 && (
        <details className="group flex flex-col gap-3">
          <summary className="w-fit cursor-pointer py-3 font-semibold underline underline-offset-4">
            <span className="group-open:hidden">Show all {events.length}</span>
            <span className="hidden group-open:inline">Show fewer</span>
          </summary>
          <EventList events={older} />
        </details>
      )}
    </section>
  );
}

function EventList({ events }: { events: HistoryEvent[] }) {
  return (
    <ol className="space-y-3">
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
  );
}

function describe(event: HistoryEvent) {
  if (event.kind === "note") return "Note left";
  if (event.kind === "status") return STATUS_LABELS[event.status];
  if (event.worker_id === null) return "Worker removed";
  return event.workerName ? `${event.workerName} assigned` : "Worker assigned";
}
