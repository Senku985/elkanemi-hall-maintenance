import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { PageTitle } from "@/components/ui";
import { getProfile, homePath } from "@/lib/auth";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage() {
  const profile = await getProfile();
  if (profile) redirect(homePath(profile));

  return (
    <div className="max-w-md space-y-6">
      <PageTitle>Log in</PageTitle>
      <LoginForm />
      <p>
        New here?{" "}
        <Link href="/register" className="font-semibold underline underline-offset-4">
          Register
        </Link>
      </p>
      <p>
        <Link href="/forgot-password" className="font-semibold underline underline-offset-4">
          Forgot your password?
        </Link>
      </p>
    </div>
  );
}
