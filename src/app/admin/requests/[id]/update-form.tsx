"use client";

import { useActionState } from "react";

import { updateRequest } from "@/actions/admin";
import { Button, FormMessage, SelectField, SuccessMessage, TextArea } from "@/components/ui";
import { STATUS_LABELS, type RequestStatus } from "@/lib/requests";

type Props = {
  id: number;
  status: RequestStatus;
  workerId: number | null;
  workers: { id: number; name: string; trade: string; active: boolean }[];
};

export function UpdateForm({ id, status, workerId, workers }: Props) {
  const [state, action, pending] = useActionState(updateRequest.bind(null, id), {});
  const { values, errors } = state;
  const chosenStatus = values?.status ?? status;
  const chosenWorker = values?.worker_id ?? String(workerId ?? "");

  return (
    <form action={action} className="space-y-5 border border-line bg-paper p-4 sm:p-6">
      <h2 className="font-condensed text-2xl font-semibold">Update this request</h2>
      <FormMessage>{state.message}</FormMessage>
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField
          key={`s-${chosenStatus}`}
          label="Status"
          name="status"
          defaultValue={chosenStatus}
          errors={errors?.status}
        >
          {(["open", "in_progress", "fixed"] as const).map((value) => (
            <option key={value} value={value}>
              {STATUS_LABELS[value]}
            </option>
          ))}
        </SelectField>
        <SelectField
          key={`w-${chosenWorker}`}
          label="Worker"
          name="worker_id"
          defaultValue={chosenWorker}
          errors={errors?.worker_id}
        >
          <option value="">Nobody yet</option>
          {workers.map((worker) => (
            <option key={worker.id} value={worker.id}>
              {worker.name}, {worker.trade}
              {!worker.active && " (inactive)"}
            </option>
          ))}
        </SelectField>
      </div>
      <TextArea
        label="Note (optional)"
        name="note"
        hint="The resident will see this."
        rows={3}
        maxLength={500}
        defaultValue={values?.note}
        errors={errors?.note}
      />
      <div className="flex flex-wrap items-center gap-4">
        <Button disabled={pending}>{pending ? "Saving…" : "Save changes"}</Button>
        <SuccessMessage>{state.success}</SuccessMessage>
      </div>
    </form>
  );
}
