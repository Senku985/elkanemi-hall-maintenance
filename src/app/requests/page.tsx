import type { Metadata } from "next";
import Link from "next/link";

import { pageRange, Pager, PAGE_SIZE, parsePage } from "@/components/pager";
import { StatusTag } from "@/components/status-tag";
import { TabLinks } from "@/components/tab-links";
import { ButtonLink, PageTitle } from "@/components/ui";
import { requireResident } from "@/lib/auth";
import { CATEGORY_LABELS, formatDate, jobNumber } from "@/lib/requests";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "My requests" };

export default async function RequestsPage({ searchParams }: PageProps<"/requests">) {
  await requireResident();
  const query = await searchParams;
  const finished = query.show === "finished";
  const page = parsePage(typeof query.page === "string" ? query.page : undefined);
  const [from, to] = pageRange(page);

  const supabase = await createClient();
  // No filter by resident here: the access rules return only their own rows.
  const { data, error } = await supabase
    .from("requests")
    .select("id, title, category, status, created_at")
    .in("status", finished ? ["fixed", "cancelled"] : ["open", "in_progress"])
    .order("created_at", { ascending: false })
    .range(from, to + 1); // one extra row shows whether there is a next page
  if (error) throw error;
  const requests = data.slice(0, PAGE_SIZE);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageTitle>My requests</PageTitle>
        <ButtonLink href="/requests/new">Report a problem</ButtonLink>
      </div>

      <TabLinks
        label="My requests"
        links={[
          { href: "/requests", label: "Active", current: !finished },
          { href: "/requests?show=finished", label: "Finished", current: finished },
        ]}
      />

      {requests.length === 0 ? (
        <p className="text-lg">
          {finished
            ? "Requests that are fixed or cancelled will move here."
            : "You have no active requests. When you report a problem, its status will show here."}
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
      <Pager
        page={page}
        hasNext={data.length > PAGE_SIZE}
        path="/requests"
        params={finished ? { show: "finished" } : {}}
      />
    </div>
  );
}
