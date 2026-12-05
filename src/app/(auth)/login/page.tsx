import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { Field } from "@/components/ui";
import { login } from "@/server/auth-actions";
import { safeInternalPath } from "@/lib/http";
import { one, type SearchParams } from "@/lib/query";
import { ThemeToggle } from "@/components/theme-toggle";

export const metadata: Metadata = { title: "Sign in", description: "Sign in to your Memory Agent workspace." };

export default async function LoginPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const next = safeInternalPath(one(params, "next"), "");
  return (
    <main id="main" className="mx-auto grid w-full max-w-md flex-1 content-center gap-6 px-4 py-16">
      <div className="flex items-center justify-between">
        <Link href="/" className="text-2xl no-underline">
          Memory Agent
        </Link>
        <ThemeToggle />
      </div>
      <div>
        <h1 className="text-4xl">Sign in</h1>
        <p className="mt-2 text-muted">The session stays in an httpOnly cookie.</p>
      </div>
      <ActionForm action={login} submitLabel="Sign in" pendingLabel="Signing in…">
        <Field name="email" label="Email" type="email" required autoComplete="email" />
        <Field name="password" label="Password" type="password" required autoComplete="current-password" />
        <input type="hidden" name="next" value={next} />
      </ActionForm>
      <p className="text-sm text-muted">
        New here? <Link className="link" href="/register">Create an account</Link>
      </p>
    </main>
  );
}
