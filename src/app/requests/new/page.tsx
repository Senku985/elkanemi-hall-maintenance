import type { Metadata } from "next";

import { PageTitle } from "@/components/ui";
import { requireResident } from "@/lib/auth";
import { RequestForm } from "./request-form";

export const metadata: Metadata = { title: "Report a problem" };

export default async function NewRequestPage() {
  const resident = await requireResident();

  return (
    <div className="space-y-6">
      <PageTitle>Report a problem</PageTitle>
      <RequestForm defaultLocation={`Room ${resident.room_number}`} />
    </div>
  );
}
