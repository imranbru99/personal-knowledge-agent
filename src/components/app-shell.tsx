import Link from "next/link";
import { logout } from "@/server/auth-actions";
import { ThemeToggle } from "./theme-toggle";
import { currentPath } from "@/lib/path";
import type { Actor } from "@/lib/actor";
import { hasPermission } from "@/lib/actor";

const links = [
  { href: "/app", label: "Dashboard" },
  { href: "/app/notes", label: "Notes" },
  { href: "/app/memories", label: "Memories" },
  { href: "/app/collections", label: "Collections" },
  { href: "/app/search", label: "Search" },
  { href: "/app/profile", label: "Profile" },
  { href: "/app/settings", label: "Settings" },
];

export async function AppShell({ actor, children }: { actor: Actor; children: React.ReactNode }) {
  const path = await currentPath();
  return (
    <div className="mx-auto grid w-full max-w-6xl flex-1 gap-6 px-4 py-6 md:grid-cols-[220px_1fr]">
      <aside className="card h-fit">
        <p className="eyebrow">Workspace</p>
        <p className="mt-2 text-lg">{actor.name}</p>
        <p className="text-sm text-muted">{actor.roleName}</p>
        <nav className="mt-4 grid gap-2" aria-label="Workspace">
          {links.map((link) => {
            const current = link.href === "/app" ? path === "/app" : path === link.href || path.startsWith(`${link.href}/`);
            return (
              <Link key={link.href} href={link.href} className="nav-link" aria-current={current ? "page" : undefined}>
                {link.label}
              </Link>
            );
          })}
          {hasPermission(actor, "admin.access") ? (
            <Link href="/admin" className="nav-link">
              Admin
            </Link>
          ) : null}
        </nav>
        <div className="mt-4 flex flex-wrap gap-2">
          <ThemeToggle />
          <form action={logout}>
            <button className="btn btn-ghost btn-small" type="submit">
              Sign out
            </button>
          </form>
        </div>
      </aside>
      <div>{children}</div>
    </div>
  );
}
