import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { editWorker } from "@/actions/admin";
import { PageTitle } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { parseId } from "@/lib/requests";
import { createClient } from "@/lib/supabase/server";
import { WorkerForm } from "../worker-form";

export const metadata: Metadata = { title: "Edit worker" };

export default async function EditWorkerPage({ params }: PageProps<"/admin/workers/[id]">) {
  await requireAdmin();
  const id = parseId((await params).id);
  if (id === null) notFound();

  const supabase = await createClient();
  const { data: worker, error } = await supabase
    .from("workers")
    .select("name, trade, phone, active")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!worker) notFound();

  return (
    <div className="max-w-md space-y-6">
      <Link href="/admin/workers" className="inline-block py-2 underline underline-offset-4">
        Back to workers
      </Link>
      <PageTitle>Edit worker</PageTitle>
      <WorkerForm action={editWorker.bind(null, id)} submitLabel="Save changes" worker={worker} />
    </div>
  );
}
