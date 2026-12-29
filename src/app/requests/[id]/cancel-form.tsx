"use client";

import { useActionState, useState } from "react";

import { cancelRequest } from "@/actions/requests";
import { Button, FormMessage } from "@/components/ui";

export function CancelForm({ id }: { id: number }) {
  const [confirming, setConfirming] = useState(false);
  const [state, action, pending] = useActionState(cancelRequest.bind(null, id), {});

  if (!confirming) {
    return (
      <Button variant="plain" onClick={() => setConfirming(true)}>
        Cancel this request
      </Button>
    );
  }
  return (
    <form action={action} className="space-y-3">
      <FormMessage>{state.message}</FormMessage>
      <p>Cancel this request? You can&apos;t undo this, but you can send a new one.</p>
      <div className="flex flex-wrap gap-3">
        <Button disabled={pending}>{pending ? "Cancelling…" : "Yes, cancel it"}</Button>
        <Button type="button" variant="plain" onClick={() => setConfirming(false)}>
          Keep it
        </Button>
      </div>
    </form>
  );
}
