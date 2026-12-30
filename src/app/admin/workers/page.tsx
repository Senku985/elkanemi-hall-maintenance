import type { Metadata } from "next";
import Link from "next/link";

import { addWorker } from "@/actions/admin";
import { PageTitle } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { WorkerForm } from "./worker-form";

export const metadata: Metadata = { title: "Workers" };

export default async function WorkersPage() {
  await requireAdmin();
  const supabase = await createClient();
  const { data: workers, error } = await supabase
    .from("workers")
    .select("id, name, trade, phone, active")
    .order("active", { ascending: false })
    .order("name");
  if (error) throw error;

  return (
    <div className="space-y-6">
      <PageTitle>Workers</PageTitle>

      {workers.length === 0 ? (
        <p className="text-lg">Add the plumbers, electricians and others you call for repairs.</p>
      ) : (
        <ul className="divide-y divide-line border border-line bg-paper">
          {workers.map((worker) => (
            <li key={worker.id} className="flex items-center justify-between gap-4 p-4">
              <div className="min-w-0">
                <p className="text-lg font-semibold break-words">
                  {worker.name}
                  {!worker.active && " (inactive)"}
                </p>
                <p className="break-words">
                  {worker.trade},{" "}
                  <a
                    href={`tel:${worker.phone.replaceAll(" ", "")}`}
                    className="underline underline-offset-4"
                  >
                    {worker.phone}
                  </a>
                </p>
              </div>
              <Link
                href={`/admin/workers/${worker.id}`}
                aria-label={`Edit ${worker.name}`}
                className="p-3 font-semibold underline underline-offset-4"
              >
                Edit
              </Link>
            </li>
          ))}
        </ul>
      )}

      <section className="max-w-md space-y-4">
        <h2 className="font-condensed text-2xl font-semibold">Add a worker</h2>
        <WorkerForm action={addWorker} submitLabel="Add worker" />
      </section>
    </div>
  );
}
