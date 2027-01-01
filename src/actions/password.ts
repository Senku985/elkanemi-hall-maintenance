"use server";

import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import {
  type FormState,
  forgotPasswordSchema,
  parseForm,
  resetPasswordSchema,
} from "@/lib/validation";

export async function sendResetEmail(_previous: FormState, formData: FormData): Promise<FormState> {
  const { data, state } = parseForm(forgotPasswordSchema, formData);
  if (state) return state;

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(data.email);
  if (error) console.error("Sending the reset email failed:", error);

  // The same answer every time, even after an error, so nobody can use this
  // form to find out who has an account.
  return {
    success: `If ${data.email} has an account, we've sent it a link. It can take a few minutes, so check your spam folder too.`,
  };
}

export async function resetPassword(
  token: string,
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const { data, state } = parseForm(resetPasswordSchema, formData);
  if (state) return state;

  const supabase = await createClient();
  // Using the link up here, and not when the page opens, stops email scanners
  // that visit every link from spending it before the person does.
  const { error: linkError } = await supabase.auth.verifyOtp({
    type: "recovery",
    token_hash: token,
  });
  if (linkError) {
    return { message: "This link has expired or was already used. Ask for a new one below." };
  }

  const { error } = await supabase.auth.updateUser({ password: data.password });
  // Choosing the old password again is fine: they can log in, which is the goal.
  if (error && error.code !== "same_password") {
    console.error("Changing the password failed:", error);
    await supabase.auth.signOut({ scope: "local" });
    return { message: "We couldn't save that password. Ask for a new link below and try again." };
  }

  // Log out every other device, in case someone else knew the old password.
  await supabase.auth.signOut({ scope: "others" });
  redirect("/");
}
