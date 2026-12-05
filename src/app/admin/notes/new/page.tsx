import { hasPermission, requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { ActionForm } from "@/components/action-form";
import { Checkbox, Field, Forbidden, PageIntro, SelectField, TextArea } from "@/components/ui";
import { adminSaveNote } from "@/server/admin-actions";

export default async function AdminNewNotePage() {
  const actor = await requireActor();
  if (!hasPermission(actor, "notes.write")) return <Forbidden permission="notes.write" />;
  const [users, collections] = await Promise.all([
    prisma.user.findMany({ orderBy: { name: "asc" } }),
    prisma.collection.findMany({ include: { user: true }, orderBy: { name: "asc" } }),
  ]);
  return (
    <div className="grid max-w-3xl gap-6">
      <PageIntro eyebrow="Notes" title="New note" />
      <ActionForm action={adminSaveNote} submitLabel="Save note">
        <SelectField name="userId" label="Owner" required options={users.map((user) => ({ value: user.id, label: `${user.name} · ${user.email}` }))} />
        <Field name="title" label="Title" required />
        <TextArea name="body" label="Body" required rows={12} />
        <SelectField name="collectionId" label="Collection" options={[{ value: "", label: "No collection" }, ...collections.map((item) => ({ value: item.id, label: `${item.name} · ${item.user.email}` }))]} />
        <Field name="tags" label="Tags" hint="Comma-separated." />
        <Checkbox name="pinned" label="Pinned" />
      </ActionForm>
    </div>
  );
}
