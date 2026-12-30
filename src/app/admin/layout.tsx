import { AdminNav } from "./admin-nav";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  // Layouts don't rerun on every navigation, so each page checks again.
  await requireAdmin();
  const supabase = await createClient();
  const { count } = await supabase
    .from("profiles")
    .select("id", { count: "exact", head: true })
    .eq("role", "resident")
    .eq("approval", "pending");

  return (
    <div className="space-y-6">
      <AdminNav pending={count ?? 0} />
      {children}
    </div>
  );
}
