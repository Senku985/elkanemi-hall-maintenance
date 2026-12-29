import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { PageTitle } from "@/components/ui";
import { getProfile, homePath } from "@/lib/auth";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Register" };

export default async function RegisterPage() {
  const profile = await getProfile();
  if (profile) redirect(homePath(profile));

  return (
    <div className="max-w-md space-y-6">
      <PageTitle>Register</PageTitle>
      <p>An admin checks your name and room number before you can report a problem.</p>
      <RegisterForm />
      <p>
        Already registered?{" "}
        <Link href="/login" className="font-semibold underline underline-offset-4">
          Log in
        </Link>
      </p>
    </div>
  );
}
