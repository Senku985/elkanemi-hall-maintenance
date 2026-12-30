"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";

import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { type FormState, parseForm, updateRequestSchema, workerSchema } from "@/lib/validation";

export async function updateRequest(
  id: number,
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireAdmin();
  const { data, state } = parseForm(updateRequestSchema, formData);
  if (state) return state;

  const supabase = await createClient();
  // One database function, so the status, worker and note are saved together.
  const { error } = await supabase.rpc("admin_update_request", {
    p_request_id: id,
    p_status: data.status,
    p_worker_id: data.worker_id,
    p_note: data.note,
  });

  if (error) {
    const values = { note: data.note, status: data.status };
    if (error.code === "P0002") {
      return { values, message: "The resident has cancelled this request. Reload to see it." };
    }
    if (error.code === "22023") {
      return { values, errors: { worker_id: ["This worker is no longer active."] } };
    }
    console.error("Updating the request failed:", error);
    return { values, message: "We couldn't save your changes. Please try again." };
  }
  refresh();
  return { success: "Saved." };
}

export async function setApproval(
  residentId: string,
  approval: "approved" | "rejected",
): Promise<FormState> {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .update({ approval })
    .eq("id", residentId)
    .select("id");

  if (error || data.length === 0) {
    console.error("Changing the approval failed:", error);
    return { message: "We couldn't save that. Please try again." };
  }
  refresh();
  return {};
}

export async function addWorker(_previous: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const { data, state } = parseForm(workerSchema, formData);
  if (state) return state;

  const supabase = await createClient();
  const { error } = await supabase.from("workers").insert(data);
  if (error) {
    console.error("Adding the worker failed:", error);
    return { values: data, message: "We couldn't add this worker. Please try again." };
  }
  refresh();
  return { success: `${data.name} added.` };
}

export async function editWorker(
  id: number,
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireAdmin();
  const { data, state } = parseForm(workerSchema, formData);
  if (state) return state;

  const active = formData.get("active") === "on";
  const supabase = await createClient();
  const { data: saved, error } = await supabase
    .from("workers")
    .update({ ...data, active })
    .eq("id", id)
    .select("id");
  if (error || saved.length === 0) {
    console.error("Editing the worker failed:", error);
    return {
      values: { ...data, active: active ? "on" : "" },
      message: "We couldn't save your changes. Please try again.",
    };
  }
  redirect("/admin/workers");
}
