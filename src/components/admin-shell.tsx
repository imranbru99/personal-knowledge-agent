import Link from "next/link";
import { logout } from "@/server/auth-actions";
import { ThemeToggle } from "./theme-toggle";
import { currentPath } from "@/lib/path";
import type { Actor } from "@/lib/actor";

const groups = [
  { label: "Overview", links: [{ href: "/admin", label: "Dashboard" }] },
  {
    label: "People",
    links: [
      { href: "/admin/users", label: "Users" },
      { href: "/admin/roles", label: "Roles" },
    ],
  },
  {
    label: "Library",
    links: [
      { href: "/admin/notes", label: "Notes" },
      { href: "/admin/memories", label: "Memories" },
      { href: "/admin/collections", label: "Collections" },
      { href: "/admin/tags", label: "Tags" },
      { href: "/admin/recalls", label: "Recalls" },
    ],
  },
  {
    label: "System",
    links: [
      { href: "/admin/jobs", label: "Jobs" },
      { href: "/admin/audit", label: "Audit" },
      { href: "/admin/settings", label: "Settings" },
      { href: "/admin/notifications", label: "Notifications" },
      { href: "/admin/export", label: "Export" },
    ],
  },
  {
    label: "Site",
    links: [
      { href: "/admin/blog", label: "Blog" },
      { href: "/admin/contacts", label: "Messages" },
      { href: "/admin/testimonials", label: "Testimonials" },
      { href: "/admin/pricing", label: "Pricing" },
      { href: "/admin/media", label: "Media" },
    ],
  },
];

export async function AdminShell({ actor, children }: { actor: Actor; children: React.ReactNode }) {
  const path = await currentPath();
  return (
    <div className="mx-auto grid w-full max-w-6xl flex-1 gap-6 px-4 py-6 md:grid-cols-[220px_1fr]">
      <aside className="card h-fit">
        <p className="eyebrow">Admin</p>
        <p className="mt-2 text-lg">{actor.name}</p>
        <p className="text-sm text-muted">{actor.roleName}</p>
        <nav className="mt-4 grid gap-4" aria-label="Admin">
          {groups.map((group) => (
            <div key={group.label}>
              <p className="text-xs font-bold tracking-wide text-muted uppercase">{group.label}</p>
              <div className="mt-2 grid gap-1">
                {group.links.map((link) => {
                  const current =
                    link.href === "/admin" ? path === "/admin" : path === link.href || path.startsWith(`${link.href}/`);
                  return (
                    <Link key={link.href} href={link.href} className="nav-link" aria-current={current ? "page" : undefined}>
                      {link.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link className="btn btn-ghost btn-small" href="/app">
            Workspace
          </Link>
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
