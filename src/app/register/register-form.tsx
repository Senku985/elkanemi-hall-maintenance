"use client";

import { useActionState } from "react";

import { register } from "@/actions/auth";
import { Button, FormMessage, TextField } from "@/components/ui";

export function RegisterForm() {
  const [state, action, pending] = useActionState(register, {});

  return (
    <form action={action} className="space-y-5">
      <FormMessage>{state.message}</FormMessage>
      <TextField
        label="Full name"
        name="full_name"
        autoComplete="name"
        required
        minLength={2}
        maxLength={80}
        defaultValue={state.values?.full_name}
        errors={state.errors?.full_name}
      />
      <TextField
        label="Room number"
        name="room_number"
        autoComplete="off"
        required
        maxLength={12}
        defaultValue={state.values?.room_number}
        errors={state.errors?.room_number}
      />
      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        required
        defaultValue={state.values?.email}
        errors={state.errors?.email}
      />
      <TextField
        label="Password"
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
        {pending ? "Registering…" : "Register"}
      </Button>
    </form>
  );
}
