"use client";

import { usePathname } from "next/navigation";

import { TabLinks } from "@/components/tab-links";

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
    <div className="-mt-4">
      <TabLinks label="Admin" links={links} />
    </div>
  );
}
