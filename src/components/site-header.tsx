import Link from "next/link";

import { logout } from "@/actions/auth";
import { getProfile } from "@/lib/auth";

export async function SiteHeader() {
  const profile = await getProfile();

  return (
    <header className="bg-ink text-white">
      <div className="mx-auto flex max-w-2xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="font-condensed text-xl leading-tight font-semibold">
          Elkanemi Hall <span className="text-safety">Maintenance</span>
        </Link>
        {profile && (
          <form action={logout}>
            <button className="min-h-11 cursor-pointer px-2 underline underline-offset-4">
              Log out
            </button>
          </form>
        )}
      </div>
    </header>
  );
}
