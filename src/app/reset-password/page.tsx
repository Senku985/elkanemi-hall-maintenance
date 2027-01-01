import type { Metadata } from "next";
import Link from "next/link";

import { PageTitle } from "@/components/ui";
import { ResetPasswordForm } from "./reset-password-form";

export const metadata: Metadata = { title: "Choose a new password" };

export default async function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  const { token } = await searchParams;

  return (
    <div className="max-w-md space-y-6">
      <PageTitle>Choose a new password</PageTitle>
      {typeof token === "string" && token ? (
        <ResetPasswordForm token={token} />
      ) : (
        <p>This link is incomplete. Open it again from the email, or ask for a new one.</p>
      )}
      <p>
        <Link href="/forgot-password" className="font-semibold underline underline-offset-4">
          Ask for a new link
        </Link>
      </p>
    </div>
  );
}
