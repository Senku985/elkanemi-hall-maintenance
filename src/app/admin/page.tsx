import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";

import { pageRange, Pager, PAGE_SIZE, parsePage } from "@/components/pager";
import { StatusTag } from "@/components/status-tag";
import { Button, PageTitle, SelectField, TextField } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import {
  CATEGORY_LABELS,
  formatDate,
  jobNumber,
  STATUS_LABELS,
  type RequestCategory,
  type RequestStatus,
} from "@/lib/requests";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "All requests" };

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export default async function AdminRequestsPage({ searchParams }: PageProps<"/admin">) {
  await requireAdmin();

  // Filters live in the web address, so a filtered list can be bookmarked.
  const query = await searchParams;
  const status = first(query.status) ?? "todo";
  const category = first(query.category) ?? "";
  const room = (first(query.room) ?? "").trim().toUpperCase();
  const page = parsePage(first(query.page));
  const [from, to] = pageRange(page);

  const supabase = await createClient();
  let search = supabase
    .from("requests")
    .select(
      `id, title, category, status, created_at,
       resident:profiles!requests_resident_id_fkey!inner (full_name, room_number),
       worker:workers (name)`,
    )
    .range(from, to + 1); // one extra row shows whether there is a next page

  if (status === "todo") search = search.in("status", ["open", "in_progress"]);
  else if (status in STATUS_LABELS) search = search.eq("status", status as RequestStatus);
  if (category in CATEGORY_LABELS) search = search.eq("category", category as RequestCategory);
  if (room) search = search.eq("resident.room_number", room);

  // Work still to do is listed oldest first, so nobody waits forever.
  const { data, error } = await search.order("created_at", { ascending: status === "todo" });
  if (error) throw error;
  const requests = data.slice(0, PAGE_SIZE);

  return (
    <div className="space-y-6">
      <PageTitle>Requests</PageTitle>

      <Form
        action="/admin"
        className="grid grid-cols-2 items-end gap-4 sm:grid-cols-[1fr_1fr_7rem_auto]"
      >
        <SelectField key={`s-${status}`} label="Status" name="status" defaultValue={status}>
          <option value="todo">To do</option>
          {Object.entries(STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
          <option value="all">All</option>
        </SelectField>
        <SelectField key={`c-${category}`} label="Category" name="category" defaultValue={category}>
          <option value="">All</option>
          {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </SelectField>
        <TextField key={`r-${room}`} label="Room" name="room" defaultValue={room} maxLength={12} />
        <Button variant="plain">Filter</Button>
      </Form>

      {requests.length === 0 ? (
        <p className="text-lg">No requests match these filters.</p>
      ) : (
        <ul className="divide-y divide-line border border-line bg-paper">
          {requests.map((request) => (
            <li key={request.id}>
              <Link
                href={`/admin/requests/${request.id}`}
                className="flex items-start gap-4 p-4 hover:bg-floor"
              >
                <span className="font-condensed text-2xl leading-7 font-semibold">
                  <span className="sr-only">Job </span>
                  {jobNumber(request.id)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-lg leading-7 font-semibold break-words">
                    {request.title}
                  </span>
                  <span className="block break-words">
                    Room {request.resident.room_number}, {request.resident.full_name}
                  </span>
                  <span className="block text-muted">
                    {CATEGORY_LABELS[request.category]}, {formatDate(request.created_at)}
                    {request.worker && `, ${request.worker.name}`}
                  </span>
                </span>
                <StatusTag status={request.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Pager
        page={page}
        hasNext={data.length > PAGE_SIZE}
        path="/admin"
        params={{ status, category, room }}
      />
    </div>
  );
}
