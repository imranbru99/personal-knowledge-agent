import { notFound } from "next/navigation";
import { hasPermission, requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { ActionForm } from "@/components/action-form";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Field, Forbidden, PageIntro, QueryBanner, SelectField, TextArea } from "@/components/ui";
import { dateInputValue } from "@/lib/format";
import { one, type SearchParams } from "@/lib/query";
import { adminDeleteMemory, adminSaveMemory } from "@/server/admin-actions";

const importance = [1, 2, 3, 4, 5].map((value) => ({ value: String(value), label: String(value) }));
type Params = Promise<{ id: string }>;

export default async function AdminMemoryPage({ params, searchParams }: { params: Params; searchParams: Promise<SearchParams> }) {
  const actor = await requireActor();
  if (!hasPermission(actor, "memories.read")) return <Forbidden permission="memories.read" />;
  const { id } = await params;
  const query = await searchParams;
  const memory = await prisma.memory.findUnique({ where: { id } });
  if (!memory) notFound();
  const users = await prisma.user.findMany({ orderBy: { name: "asc" } });
  return (
    <div className="grid max-w-3xl gap-6">
      <PageIntro eyebrow="Memory" title={memory.title} />
      <QueryBanner error={one(query, "error")} notice={one(query, "notice")} />
      {hasPermission(actor, "memories.write") ? (
        <ActionForm action={adminSaveMemory} submitLabel="Save memory">
          <input type="hidden" name="id" value={memory.id} />
          <SelectField name="userId" label="Owner" defaultValue={memory.userId} options={users.map((user) => ({ value: user.id, label: user.email }))} />
          <Field name="title" label="Title" required defaultValue={memory.title} />
          <TextArea name="content" label="What happened" required rows={8} defaultValue={memory.content} />
          <Field name="source" label="Source" defaultValue={memory.source} />
          <Field name="happenedOn" label="Happened on" type="date" required defaultValue={dateInputValue(memory.happenedOn)} />
          <SelectField name="importance" label="Importance" required defaultValue={String(memory.importance)} options={importance} />
        </ActionForm>
      ) : <p className="whitespace-pre-wrap">{memory.content}</p>}
      {hasPermission(actor, "memories.delete") ? (
        <form action={adminDeleteMemory}>
          <input type="hidden" name="id" value={memory.id} />
          <ConfirmSubmit label="Delete memory" message="Delete this memory permanently?" />
        </form>
      ) : null}
    </div>
  );
}
