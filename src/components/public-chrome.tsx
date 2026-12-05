import Link from "next/link";
import { logout } from "@/server/auth-actions";
import { ThemeToggle } from "./theme-toggle";
import { currentPath } from "@/lib/path";
import type { Actor } from "@/lib/actor";

const links = [
  { href: "/about", label: "About" },
  { href: "/features", label: "Features" },
  { href: "/pricing", label: "Pricing" },
  { href: "/blog", label: "Blog" },
  { href: "/contact", label: "Contact" },
];

function Nav({ path }: { path: string }) {
  return (
    <nav className="flex flex-wrap items-center gap-4" aria-label="Primary">
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className="nav-link"
          aria-current={path === link.href || path.startsWith(`${link.href}/`) ? "page" : undefined}
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );
}

export async function PublicHeader({ actor }: { actor: Actor | null }) {
  const path = await currentPath();
  return (
    <header className="border-b border-line">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4">
        <Link href="/" className="text-2xl tracking-tight no-underline">
          Memory Agent
        </Link>
        <div className="hidden md:block">
          <Nav path={path} />
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          {actor ? (
            <>
              <Link className="btn btn-primary btn-small" href={actor.permissions.has("admin.access") ? "/admin" : "/app"}>
                Open workspace
              </Link>
              <form action={logout}>
                <button className="btn btn-ghost btn-small" type="submit">
                  Sign out
                </button>
              </form>
            </>
          ) : (
            <>
              <Link className="btn btn-ghost btn-small" href="/login">
                Sign in
              </Link>
              <Link className="btn btn-primary btn-small" href="/register">
                Create account
              </Link>
            </>
          )}
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-4 pb-4 md:hidden">
        <Nav path={path} />
      </div>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="mt-auto border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm text-muted">
        <p>A quiet place for notes, collections, and memories.</p>
        <nav className="flex gap-4" aria-label="Legal">
          <Link className="nav-link" href="/privacy">
            Privacy
          </Link>
          <Link className="nav-link" href="/terms">
            Terms
          </Link>
          <Link className="nav-link" href="/contact">
            Contact
          </Link>
        </nav>
      </div>
    </footer>
  );
}
