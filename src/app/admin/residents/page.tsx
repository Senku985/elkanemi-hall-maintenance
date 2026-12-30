import type { Metadata } from "next";
import Form from "next/form";

import { pageRange, Pager, PAGE_SIZE, parsePage } from "@/components/pager";
import { Button, PageTitle, SelectField, TextField } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/requests";
import { createClient } from "@/lib/supabase/server";
import { ApprovalForm } from "./approval-form";

export const metadata: Metadata = { title: "Residents" };

const LABELS = { pending: "Waiting", approved: "Approved", rejected: "Rejected" };
type Approval = keyof typeof LABELS;

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export default async function ResidentsPage({ searchParams }: PageProps<"/admin/residents">) {
  await requireAdmin();

  const query = await searchParams;
  const requested = first(query.show) ?? "";
  const show = (requested in LABELS ? requested : "pending") as Approval;
  const room = (first(query.room) ?? "").trim().toUpperCase();
  const page = parsePage(first(query.page));
  const [from, to] = pageRange(page);

  const supabase = await createClient();
  let search = supabase
    .from("profiles")
    .select("id, full_name, room_number, email, approval, created_at")
    .eq("role", "resident")
    .eq("approval", show)
    .order("created_at")
    .range(from, to + 1);
  if (room) search = search.eq("room_number", room);
  const { data, error } = await search;
  if (error) throw error;
  const residents = data.slice(0, PAGE_SIZE);

  return (
    <div className="space-y-6">
      <PageTitle>Residents</PageTitle>

      <Form
        action="/admin/residents"
        className="grid grid-cols-2 items-end gap-4 sm:grid-cols-[1fr_7rem_auto]"
      >
        <SelectField key={`s-${show}`} label="Show" name="show" defaultValue={show}>
          {Object.entries(LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </SelectField>
        <TextField key={`r-${room}`} label="Room" name="room" defaultValue={room} maxLength={12} />
        <Button variant="plain" className="max-sm:col-span-2">
          Filter
        </Button>
      </Form>

      {residents.length === 0 ? (
        <p className="text-lg">
          {show === "pending" && !room ? "Nobody is waiting for approval." : "No residents match."}
        </p>
      ) : (
        <ul className="divide-y divide-line border border-line bg-paper">
          {residents.map((resident) => (
            <li
              key={resident.id}
              className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 p-4"
            >
              <div className="min-w-0">
                <p className="text-lg font-semibold break-words">
                  {resident.full_name}, room {resident.room_number}
                </p>
                <p className="break-words text-muted">
                  {resident.email}, registered {formatDate(resident.created_at)}
                </p>
              </div>
              <ApprovalForm
                id={resident.id}
                name={resident.full_name}
                approval={resident.approval}
              />
            </li>
          ))}
        </ul>
      )}
      <Pager
        page={page}
        hasNext={data.length > PAGE_SIZE}
        path="/admin/residents"
        params={{ show, room }}
      />
    </div>
  );
}
