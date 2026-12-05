import { requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { ActionForm } from "@/components/action-form";
import { Checkbox, Field, PageIntro, SelectField, TextArea } from "@/components/ui";
import { createNote } from "@/server/library-actions";

export default async function NewNotePage() {
  const actor = await requireActor();
  const collections = await prisma.collection.findMany({ where: { userId: actor.id }, orderBy: { name: "asc" } });
  return (
    <div className="grid max-w-3xl gap-6">
      <PageIntro eyebrow="Notes" title="New note" lede="Write the thing you would otherwise try to hold in your head." />
      <ActionForm action={createNote} submitLabel="Save note">
        <Field name="title" label="Title" required />
        <TextArea name="body" label="Body" required rows={12} />
        <SelectField
          name="collectionId"
          label="Collection"
          options={[{ value: "", label: "No collection" }, ...collections.map((item) => ({ value: item.id, label: item.name }))]}
        />
        <Field name="tags" label="Tags" hint="Comma-separated, such as dispatch, handoff." />
        <Checkbox name="pinned" label="Pin on the dashboard" />
      </ActionForm>
    </div>
  );
}
