import type { Metadata } from "next";
import Link from "next/link";

import { StatusTag } from "@/components/status-tag";
import { ButtonLink, PageTitle } from "@/components/ui";
import { requireResident } from "@/lib/auth";
import { CATEGORY_LABELS, formatDate, jobNumber } from "@/lib/requests";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "My requests" };

export default async function RequestsPage() {
  await requireResident();
  const supabase = await createClient();
  // No filter by resident here: the access rules return only their own rows.
  const { data: requests, error } = await supabase
    .from("requests")
    .select("id, title, category, status, created_at")
    .order("created_at", { ascending: false });
  if (error) throw error;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageTitle>My requests</PageTitle>
        <ButtonLink href="/requests/new">Report a problem</ButtonLink>
      </div>

      {requests.length === 0 ? (
        <p className="text-lg">
          You haven&apos;t reported anything yet. When you do, its status will show here.
        </p>
      ) : (
        <ul className="divide-y divide-line border border-line bg-paper">
          {requests.map((request) => (
            <li key={request.id}>
              <Link
                href={`/requests/${request.id}`}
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
                  <span className="block text-muted">
                    {CATEGORY_LABELS[request.category]}, {formatDate(request.created_at)}
                  </span>
                </span>
                <StatusTag status={request.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
