import Link from "next/link";

type TabLinksProps = {
  label: string;
  links: { href: string; label: string; current: boolean }[];
};

export function TabLinks({ label, links }: TabLinksProps) {
  return (
    <nav aria-label={label} className="border-b border-line">
      <ul className="flex flex-wrap gap-x-6">
        {links.map(({ href, label, current }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={current ? "page" : undefined}
              className="-mb-px block border-b-4 border-transparent py-3 font-semibold hover:border-muted aria-[current=page]:border-ink"
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
