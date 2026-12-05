import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { Field } from "@/components/ui";
import { register } from "@/server/auth-actions";
import { ThemeToggle } from "@/components/theme-toggle";

export const metadata: Metadata = { title: "Create account", description: "Open a personal Memory Agent library." };

export default function RegisterPage() {
  return (
    <main id="main" className="mx-auto grid w-full max-w-md flex-1 content-center gap-6 px-4 py-16">
      <div className="flex items-center justify-between">
        <Link href="/" className="text-2xl no-underline">
          Memory Agent
        </Link>
        <ThemeToggle />
      </div>
      <div>
        <h1 className="text-4xl">Create an account</h1>
        <p className="mt-2 text-muted">You will start as a personal library. An admin can change roles later.</p>
      </div>
      <ActionForm action={register} submitLabel="Create account" pendingLabel="Creating…">
        <Field name="name" label="Name" required autoComplete="name" />
        <Field name="email" label="Email" type="email" required autoComplete="email" />
        <Field name="password" label="Password" type="password" required autoComplete="new-password" hint="At least 8 characters." />
      </ActionForm>
      <p className="text-sm text-muted">
        Already have a library? <Link className="link" href="/login">Sign in</Link>
      </p>
    </main>
  );
}
