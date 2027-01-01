"use client";

import { useActionState } from "react";

import { sendResetEmail } from "@/actions/password";
import { Button, SuccessMessage, TextField } from "@/components/ui";

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(sendResetEmail, {});

  return (
    <form action={action} className="space-y-5">
      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        required
        defaultValue={state.values?.email}
        errors={state.errors?.email}
      />
      <Button disabled={pending} className="w-full">
        {pending ? "Sending…" : "Send link"}
      </Button>
      <SuccessMessage>{state.success}</SuccessMessage>
    </form>
  );
}
