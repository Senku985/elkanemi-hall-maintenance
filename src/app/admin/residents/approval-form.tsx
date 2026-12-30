"use client";

import { useActionState } from "react";

import { setApproval } from "@/actions/admin";
import { Button, FormMessage } from "@/components/ui";
import type { FormState } from "@/lib/validation";

type Props = { id: string; name: string; approval: "pending" | "approved" | "rejected" };

export function ApprovalForm({ id, name, approval }: Props) {
  // The button that was pressed adds its own value to the form.
  const [state, action, pending] = useActionState(
    (_previous: FormState, formData: FormData) =>
      setApproval(id, formData.get("approval") === "approved" ? "approved" : "rejected"),
    {},
  );

  return (
    <form action={action} className="space-y-2">
      <FormMessage>{state.message}</FormMessage>
      <div className="flex gap-3">
        {approval !== "approved" && (
          <Button
            name="approval"
            value="approved"
            disabled={pending}
            aria-label={`Approve ${name}`}
          >
            Approve
          </Button>
        )}
        {approval !== "rejected" && (
          <Button
            name="approval"
            value="rejected"
            variant="plain"
            disabled={pending}
            aria-label={approval === "approved" ? `Remove access for ${name}` : `Reject ${name}`}
          >
            {approval === "approved" ? "Remove access" : "Reject"}
          </Button>
        )}
      </div>
    </form>
  );
}
