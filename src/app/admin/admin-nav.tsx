"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function AdminNav({ pending }: { pending: number }) {
  const path = usePathname();
  const links = [
    {
      href: "/admin",
      label: "Requests",
      current: path === "/admin" || path.startsWith("/admin/requests"),
    },
    {
      href: "/admin/residents",
      label: pending ? `Residents (${pending} waiting)` : "Residents",
      current: path.startsWith("/admin/residents"),
    },
    { href: "/admin/workers", label: "Workers", current: path.startsWith("/admin/workers") },
  ];

  return (
    <nav aria-label="Admin" className="-mt-4 border-b border-line">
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
