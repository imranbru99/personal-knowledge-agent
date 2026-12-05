import { hasPermission, requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { ActionForm } from "@/components/action-form";
import { Field, Forbidden, PageIntro, SelectField, TextArea } from "@/components/ui";
import { adminSaveMemory } from "@/server/admin-actions";

const importance = [1, 2, 3, 4, 5].map((value) => ({ value: String(value), label: String(value) }));

export default async function AdminNewMemoryPage() {
  const actor = await requireActor();
  if (!hasPermission(actor, "memories.write")) return <Forbidden permission="memories.write" />;
  const users = await prisma.user.findMany({ orderBy: { name: "asc" } });
  return (
    <div className="grid max-w-3xl gap-6">
      <PageIntro eyebrow="Memories" title="New memory" />
      <ActionForm action={adminSaveMemory} submitLabel="Save memory">
        <SelectField name="userId" label="Owner" required options={users.map((user) => ({ value: user.id, label: user.email }))} />
        <Field name="title" label="Title" required />
        <TextArea name="content" label="What happened" required rows={8} />
        <Field name="source" label="Source" />
        <Field name="happenedOn" label="Happened on" type="date" required />
        <SelectField name="importance" label="Importance" required defaultValue="3" options={importance} />
      </ActionForm>
    </div>
  );
}
