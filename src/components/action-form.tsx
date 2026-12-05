"use client";

import { useActionState } from "react";
import type { FormState } from "@/lib/forms";

export function ActionForm({
  action,
  children,
  submitLabel,
  pendingLabel = "Saving…",
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  children: React.ReactNode;
  submitLabel: string;
  pendingLabel?: string;
}) {
  const [state, formAction, pending] = useActionState(action, { error: "" });
  return (
    <form action={formAction} className="grid gap-4" aria-busy={pending}>
      {state.error ? (
        <p className="banner banner-error" role="alert">
          {state.error}
        </p>
      ) : null}
      {children}
      <div>
        <button className="btn btn-primary" type="submit" disabled={pending}>
          {pending ? pendingLabel : submitLabel}
        </button>
      </div>
    </form>
  );
}
