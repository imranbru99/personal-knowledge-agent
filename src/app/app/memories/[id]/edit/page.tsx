import { notFound } from "next/navigation";
import { requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { ActionForm } from "@/components/action-form";
import { Field, PageIntro, SelectField, TextArea } from "@/components/ui";
import { dateInputValue } from "@/lib/format";
import { updateMemory } from "@/server/library-actions";

const importance = [1, 2, 3, 4, 5].map((value) => ({ value: String(value), label: String(value) }));
type Params = Promise<{ id: string }>;

export default async function EditMemoryPage({ params }: { params: Params }) {
  const actor = await requireActor();
  const { id } = await params;
  const memory = await prisma.memory.findFirst({ where: { id, userId: actor.id } });
  if (!memory) notFound();
  return (
    <div className="grid max-w-3xl gap-6">
      <PageIntro eyebrow="Memories" title="Edit memory" />
      <ActionForm action={updateMemory} submitLabel="Save changes">
        <input type="hidden" name="id" value={memory.id} />
        <Field name="title" label="Title" required defaultValue={memory.title} />
        <TextArea name="content" label="What happened" required rows={10} defaultValue={memory.content} />
        <Field name="source" label="Source" defaultValue={memory.source} />
        <Field name="happenedOn" label="Happened on" type="date" required defaultValue={dateInputValue(memory.happenedOn)} />
        <SelectField name="importance" label="Importance" required options={importance} defaultValue={String(memory.importance)} />
      </ActionForm>
    </div>
  );
}
