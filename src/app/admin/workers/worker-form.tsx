"use client";

import { useActionState } from "react";

import { Button, FormMessage, SuccessMessage, TextField } from "@/components/ui";
import type { FormState } from "@/lib/validation";

type Props = {
  action: (previous: FormState, formData: FormData) => Promise<FormState>;
  submitLabel: string;
  /** Pass a worker to edit them. Leave it out to add a new one. */
  worker?: { name: string; trade: string; phone: string; active: boolean };
};

export function WorkerForm({ action: save, submitLabel, worker }: Props) {
  const [state, action, pending] = useActionState(save, {});
  const values = state.values ?? worker;

  return (
    <form action={action} className="space-y-5">
      <FormMessage>{state.message}</FormMessage>
      <TextField
        label="Name"
        name="name"
        autoComplete="off"
        required
        minLength={2}
        maxLength={80}
        defaultValue={values?.name}
        errors={state.errors?.name}
      />
      <TextField
        label="Trade"
        name="trade"
        hint="Such as Plumber or Electrician."
        autoComplete="off"
        required
        minLength={2}
        maxLength={40}
        defaultValue={values?.trade}
        errors={state.errors?.trade}
      />
      <TextField
        label="Phone"
        name="phone"
        type="tel"
        autoComplete="off"
        required
        defaultValue={values?.phone}
        errors={state.errors?.phone}
      />
      {worker && (
        <label className="flex min-h-12 items-center gap-3 font-semibold">
          <input
            type="checkbox"
            name="active"
            defaultChecked={state.values ? state.values.active === "on" : worker.active}
            className="size-6"
          />
          Available for new jobs
        </label>
      )}
      <div className="flex flex-wrap items-center gap-4">
        <Button disabled={pending}>{pending ? "Saving…" : submitLabel}</Button>
        <SuccessMessage>{state.success}</SuccessMessage>
      </div>
    </form>
  );
}
