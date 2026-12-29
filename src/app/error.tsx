"use client";

import { Button, PageTitle } from "@/components/ui";

export default function ErrorPage() {
  return (
    <div className="space-y-4">
      <PageTitle>Something went wrong</PageTitle>
      <p className="text-lg">Check your connection and try again.</p>
      <Button onClick={() => window.location.reload()}>Reload</Button>
    </div>
  );
}
