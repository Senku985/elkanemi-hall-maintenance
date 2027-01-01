import type { Metadata } from "next";
import Link from "next/link";

import { PageTitle } from "@/components/ui";
import { ForgotPasswordForm } from "./forgot-password-form";

export const metadata: Metadata = { title: "Forgot password" };

export default function ForgotPasswordPage() {
  return (
    <div className="max-w-md space-y-6">
      <PageTitle>Forgot your password?</PageTitle>
      <p>Enter the email you registered with. We&apos;ll send you a link to choose a new one.</p>
      <ForgotPasswordForm />
      <p>
        <Link href="/login" className="font-semibold underline underline-offset-4">
          Back to log in
        </Link>
      </p>
    </div>
  );
}
