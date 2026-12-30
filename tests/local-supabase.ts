import { execFileSync } from "node:child_process";
import { createClient } from "@supabase/supabase-js";

import type { Database } from "../src/lib/supabase/database.types";

// Always reads the local stack, so tests can never touch the live database.
const output = execFileSync("npx", ["supabase", "status", "-o", "json"], {
  encoding: "utf8",
  stdio: ["ignore", "pipe", "ignore"],
});
const status = JSON.parse(output.slice(output.indexOf("{"))) as Record<string, string>;
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(status.API_URL)) {
  throw new Error("Tests only run against a local Supabase stack");
}

const options = { auth: { persistSession: false, autoRefreshToken: false } };

export const PASSWORD = "correct-horse-battery";
export const uniqueEmail = (name: string) => `${name}-${crypto.randomUUID()}@example.com`;

/** A visitor with no account. */
export const visitor = () =>
  createClient<Database>(status.API_URL, status.PUBLISHABLE_KEY, options);

/** Skips all access rules. For setting up test data only. */
export const superuser = createClient<Database>(status.API_URL, status.SECRET_KEY, options);

/** Registers through the public API, exactly as the website does. */
export async function registerUser(name: string, extraData: Record<string, string> = {}) {
  const client = visitor();
  const { data, error } = await client.auth.signUp({
    email: uniqueEmail(name.toLowerCase()),
    password: PASSWORD,
    options: { data: { full_name: `${name} Test`, room_number: "t1", ...extraData } },
  });
  if (error || !data.user) throw error ?? new Error("No user");
  return { client, id: data.user.id };
}

export async function setApproval(id: string, approval: "approved" | "rejected") {
  const { error } = await superuser.from("profiles").update({ approval }).eq("id", id);
  if (error) throw error;
}

/** Admins are made by hand: nothing on the website can promote anyone. */
export async function makeAdmin(id: string) {
  const { error } = await superuser.from("profiles").update({ role: "admin" }).eq("id", id);
  if (error) throw error;
}
