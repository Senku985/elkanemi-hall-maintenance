"use client";

import { useActionState } from "react";

import { resetPassword } from "@/actions/password";
import { Button, FormMessage, TextField } from "@/components/ui";

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(resetPassword.bind(null, token), {});

  return (
    <form action={action} className="space-y-5">
      <FormMessage>{state.message}</FormMessage>
      <TextField
        label="New password"
        name="password"
        type="password"
        hint="At least 8 characters."
        autoComplete="new-password"
        required
        minLength={8}
        maxLength={72}
        errors={state.errors?.password}
      />
      <Button disabled={pending} className="w-full">
        {pending ? "Saving…" : "Save and log in"}
      </Button>
    </form>
  );
}
