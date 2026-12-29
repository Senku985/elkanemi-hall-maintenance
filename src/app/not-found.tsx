import { ButtonLink, PageTitle } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="space-y-4">
      <PageTitle>We can&apos;t find that page</PageTitle>
      <ButtonLink href="/" variant="plain">
        Go to the start
      </ButtonLink>
    </div>
  );
}
