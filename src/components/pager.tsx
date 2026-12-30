import Link from "next/link";

export const PAGE_SIZE = 25;

/** Reads ?page= safely: anything odd means page 1. */
export function parsePage(value: string | undefined) {
  return value && /^[1-9]\d{0,3}$/.test(value) ? Number(value) : 1;
}

/** The first and last row of a page, as Supabase's range() expects. */
export function pageRange(page: number): [number, number] {
  return [(page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1];
}

type PagerProps = {
  page: number;
  hasNext: boolean;
  path: string;
  /** Current filters, kept when changing page. */
  params: Record<string, string>;
};

export function Pager({ page, hasNext, path, params }: PagerProps) {
  if (page === 1 && !hasNext) return null;
  const href = (target: number) =>
    `${path}?${new URLSearchParams({ ...params, page: String(target) })}`;

  return (
    <nav aria-label="Pages" className="flex items-center gap-6">
      {page > 1 && (
        <Link href={href(page - 1)} className="py-3 font-semibold underline underline-offset-4">
          Previous
        </Link>
      )}
      <span className="text-muted">Page {page}</span>
      {hasNext && (
        <Link href={href(page + 1)} className="py-3 font-semibold underline underline-offset-4">
          Next
        </Link>
      )}
    </nav>
  );
}
