import type { Metadata } from "next";
import { ActionForm } from "@/components/action-form";
import { Field, QueryBanner, TextArea } from "@/components/ui";
import { sendContact } from "@/server/site-actions";
import { one, type SearchParams } from "@/lib/query";

export const metadata: Metadata = {
  title: "Contact",
  description: "Write to the people who keep Memory Agent. Messages are stored for a person to read.",
};

export default async function ContactPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  return (
    <div className="mx-auto grid max-w-xl gap-6 px-4 py-14">
      <div>
        <p className="eyebrow">Contact</p>
        <h1 className="mt-2 text-5xl tracking-tight">Write to a person.</h1>
        <p className="mt-3 text-muted">
          The message is saved in this workspace. There is no autoresponder and no mailing list.
        </p>
      </div>
      <QueryBanner notice={one(params, "notice")} error={one(params, "error")} />
      <ActionForm action={sendContact} submitLabel="Send message">
        <Field name="name" label="Name" required autoComplete="name" />
        <Field name="email" label="Email" type="email" required autoComplete="email" />
        <Field name="subject" label="Subject" required />
        <TextArea name="message" label="Message" required rows={8} />
      </ActionForm>
    </div>
  );
}
