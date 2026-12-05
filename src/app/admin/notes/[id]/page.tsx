import { notFound } from "next/navigation";
import { hasPermission, requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { ActionForm } from "@/components/action-form";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Checkbox, Field, Forbidden, PageIntro, QueryBanner, SelectField, TextArea } from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { one, type SearchParams } from "@/lib/query";
import { adminDeleteNote, adminEnqueueNote, adminSaveNote } from "@/server/admin-actions";

type Params = Promise<{ id: string }>;

export default async function AdminNotePage({ params, searchParams }: { params: Params; searchParams: Promise<SearchParams> }) {
  const actor = await requireActor();
  if (!hasPermission(actor, "notes.read")) return <Forbidden permission="notes.read" />;
  const { id } = await params;
  const query = await searchParams;
  const note = await prisma.note.findUnique({ where: { id }, include: { tags: { include: { tag: true } }, user: true } });
  if (!note) notFound();
  const [users, collections] = await Promise.all([
    prisma.user.findMany({ orderBy: { name: "asc" } }),
    prisma.collection.findMany({ include: { user: true }, orderBy: { name: "asc" } }),
  ]);
  return (
    <div className="grid max-w-3xl gap-6">
      <PageIntro
        eyebrow={note.user.email}
        title={note.title}
        lede={note.indexedAt ? `Indexed ${formatDateTime(note.indexedAt)}` : "Not indexed yet"}
      />
      <QueryBanner error={one(query, "error")} notice={one(query, "notice")} />
      {hasPermission(actor, "notes.write") ? (
        <ActionForm action={adminSaveNote} submitLabel="Save note">
          <input type="hidden" name="id" value={note.id} />
          <SelectField name="userId" label="Owner" defaultValue={note.userId} options={users.map((user) => ({ value: user.id, label: `${user.name} · ${user.email}` }))} />
          <Field name="title" label="Title" required defaultValue={note.title} />
          <TextArea name="body" label="Body" required rows={12} defaultValue={note.body} />
          <SelectField name="collectionId" label="Collection" defaultValue={note.collectionId ?? ""} options={[{ value: "", label: "No collection" }, ...collections.map((item) => ({ value: item.id, label: `${item.name} · ${item.user.email}` }))]} />
          <Field name="tags" label="Tags" defaultValue={note.tags.map((row) => row.tag.name).join(", ")} />
          <Checkbox name="pinned" label="Pinned" defaultChecked={note.pinned} />
        </ActionForm>
      ) : (
        <p className="whitespace-pre-wrap">{note.body}</p>
      )}
      <div className="flex flex-wrap gap-2">
        {hasPermission(actor, "jobs.run") ? (
          <form action={adminEnqueueNote}>
            <input type="hidden" name="id" value={note.id} />
            <button className="btn btn-ghost" type="submit">Queue MEMORY_INDEX</button>
          </form>
        ) : null}
        {hasPermission(actor, "notes.delete") ? (
          <form action={adminDeleteNote}>
            <input type="hidden" name="id" value={note.id} />
            <ConfirmSubmit label="Delete note" message="Delete this note permanently?" />
          </form>
        ) : null}
      </div>
    </div>
  );
}
