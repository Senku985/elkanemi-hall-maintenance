"use server";

import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import { type FormState, loginSchema, parseForm, registerSchema } from "@/lib/validation";

export async function register(_previous: FormState, formData: FormData): Promise<FormState> {
  const { data, state } = parseForm(registerSchema, formData);
  if (state) return state;

  const { email, password, full_name, room_number } = data;
  const values = { email, full_name, room_number };

  const supabase = await createClient();
  const { data: result, error } = await supabase.auth.signUp({
    email,
    password,
    // A database trigger copies these into the profiles table.
    options: { data: { full_name, room_number } },
  });

  if (error?.code === "user_already_exists") {
    return { values, errors: { email: ["This email already has an account. Log in instead."] } };
  }
  if (error?.code === "weak_password") {
    return { values, errors: { password: ["Choose a stronger password."] } };
  }
  if (error) {
    console.error("Registration failed:", error);
    return { values, message: "We couldn't create your account. Please try again shortly." };
  }
  // No session means the Supabase project still asks for email confirmation.
  if (!result.session) {
    return { values, message: "Check your email to confirm your address, then log in." };
  }
  redirect("/waiting");
}

export async function login(_previous: FormState, formData: FormData): Promise<FormState> {
  const { data, state } = parseForm(loginSchema, formData);
  if (state) return state;

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(data);
  if (error) {
    const values = { email: data.email };
    // The same message for a wrong email or password, so nobody can use this
    // form to find out who has an account.
    if (error.code === "invalid_credentials") {
      return { values, message: "That email and password don't match." };
    }
    console.error("Login failed:", error);
    return { values, message: "We couldn't log you in. Please try again shortly." };
  }
  // The home page sends each person to the right place.
  redirect("/");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
