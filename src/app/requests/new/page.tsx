import type { Metadata } from "next";

import { ButtonLink, PageTitle } from "@/components/ui";
import { requireResident } from "@/lib/auth";
import { getLimitMessage } from "@/lib/request-limits";
import { RequestForm } from "./request-form";

export const metadata: Metadata = { title: "Report a problem" };

export default async function NewRequestPage() {
  const resident = await requireResident();
  const limitMessage = await getLimitMessage(resident.id);

  return (
    <div className="space-y-6">
      <PageTitle>Report a problem</PageTitle>
      {limitMessage ? (
        <>
          <p className="text-lg">{limitMessage}</p>
          <ButtonLink href="/requests" variant="plain">
            Back to my requests
          </ButtonLink>
        </>
      ) : (
        <RequestForm defaultLocation={`Room ${resident.room_number}`} />
      )}
    </div>
  );
}
