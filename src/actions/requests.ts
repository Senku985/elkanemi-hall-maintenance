"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";

import { requireResident } from "@/lib/auth";
import { detectImageType, MAX_PHOTO_BYTES } from "@/lib/photo";
import { LIMIT_MESSAGES } from "@/lib/request-limits";
import { createClient } from "@/lib/supabase/server";
import { type FormState, parseForm, requestSchema } from "@/lib/validation";

export async function createRequest(_previous: FormState, formData: FormData): Promise<FormState> {
  const resident = await requireResident();
  const { data, state } = parseForm(requestSchema, formData);
  if (state) return state;

  const supabase = await createClient();
  let photoPath: string | null = null;

  const photo = formData.get("photo");
  if (photo instanceof File && photo.size > 0) {
    if (photo.size > MAX_PHOTO_BYTES) {
      return { values: data, errors: { photo: ["The photo must be smaller than 2 MB."] } };
    }
    const bytes = new Uint8Array(await photo.arrayBuffer());
    const image = detectImageType(bytes);
    if (!image) {
      return { values: data, errors: { photo: ["Use a JPEG, PNG or WebP photo."] } };
    }

    // The access rules only allow uploads into a folder named after the user.
    photoPath = `${resident.id}/${crypto.randomUUID()}.${image.extension}`;
    const { error } = await supabase.storage
      .from("request-photos")
      .upload(photoPath, bytes, { contentType: image.type });
    if (error) {
      console.error("Photo upload failed:", error);
      return { values: data, errors: { photo: ["The photo didn't upload. Please try again."] } };
    }
  }

  const { data: created, error } = await supabase
    .from("requests")
    .insert({ ...data, photo_path: photoPath })
    .select("id")
    .single();

  if (error) {
    if (photoPath) await supabase.storage.from("request-photos").remove([photoPath]);
    if (error.code === "RL001" || error.code === "RL002") {
      return { values: data, message: LIMIT_MESSAGES[error.code] };
    }
    console.error("Saving the request failed:", error);
    return { values: data, message: "We couldn't save your request. Please try again." };
  }
  redirect(`/requests/${created.id}`);
}

export async function cancelRequest(id: number): Promise<FormState> {
  await requireResident();
  const supabase = await createClient();

  // The access rules limit this to the resident's own request while it is open.
  const { data, error } = await supabase
    .from("requests")
    .update({ status: "cancelled" })
    .eq("id", id)
    .eq("status", "open")
    .select("id");

  if (error) console.error("Cancelling failed:", error);
  if (error || data.length === 0) {
    return { message: "This request can no longer be cancelled. Reload to see its latest status." };
  }
  refresh();
  return {};
}
