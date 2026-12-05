import { notFound } from "next/navigation";
import { requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { ActionForm } from "@/components/action-form";
import { Checkbox, Field, PageIntro, SelectField, TextArea } from "@/components/ui";
import { updateNote } from "@/server/library-actions";

type Params = Promise<{ id: string }>;

export default async function EditNotePage({ params }: { params: Params }) {
  const actor = await requireActor();
  const { id } = await params;
  const [note, collections] = await Promise.all([
    prisma.note.findFirst({ where: { id, userId: actor.id }, include: { tags: { include: { tag: true } } } }),
    prisma.collection.findMany({ where: { userId: actor.id }, orderBy: { name: "asc" } }),
  ]);
  if (!note) notFound();
  return (
    <div className="grid max-w-3xl gap-6">
      <PageIntro eyebrow="Notes" title="Edit note" />
      <ActionForm action={updateNote} submitLabel="Save changes">
        <input type="hidden" name="id" value={note.id} />
        <Field name="title" label="Title" required defaultValue={note.title} />
        <TextArea name="body" label="Body" required rows={12} defaultValue={note.body} />
        <SelectField
          name="collectionId"
          label="Collection"
          defaultValue={note.collectionId ?? ""}
          options={[{ value: "", label: "No collection" }, ...collections.map((item) => ({ value: item.id, label: item.name }))]}
        />
        <Field name="tags" label="Tags" defaultValue={note.tags.map((row) => row.tag.name).join(", ")} hint="Comma-separated." />
        <Checkbox name="pinned" label="Pin on the dashboard" defaultChecked={note.pinned} />
      </ActionForm>
    </div>
  );
}
