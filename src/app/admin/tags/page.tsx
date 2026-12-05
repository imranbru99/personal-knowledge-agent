import Link from "next/link";
import { hasPermission, requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { ActionForm } from "@/components/action-form";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Field, Forbidden, PageIntro, QueryBanner } from "@/components/ui";
import { one, type SearchParams } from "@/lib/query";
import { createTag, deleteTag, updateTag } from "@/server/admin-actions";

export default async function TagsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const actor = await requireActor();
  if (!hasPermission(actor, "notes.read")) return <Forbidden permission="notes.read" />;
  const params = await searchParams;
  const editId = one(params, "edit");
  const tags = await prisma.tag.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { notes: true } } } });
  const editing = tags.find((tag) => tag.id === editId);
  return (
    <div className="grid gap-6">
      <PageIntro eyebrow="Library" title="Tags" lede="Tags are shared across the workspace so a search word stays stable." />
      <QueryBanner error={one(params, "error")} notice={one(params, "notice")} />
      <div className="table-wrap card">
        <table className="data">
          <thead><tr><th>Name</th><th>Notes</th><th></th></tr></thead>
          <tbody>
            {tags.map((tag) => (
              <tr key={tag.id}>
                <td>{tag.name}</td>
                <td>{tag._count.notes}</td>
                <td className="flex gap-2">
                  <Link className="btn btn-ghost btn-small" href={`/admin/tags?edit=${tag.id}`}>Rename</Link>
                  {hasPermission(actor, "notes.write") ? (
                    <form action={deleteTag}>
                      <input type="hidden" name="id" value={tag.id} />
                      <ConfirmSubmit label="Delete" message={`Delete the tag “${tag.name}”?`} />
                    </form>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {hasPermission(actor, "notes.write") ? (
        <div className="grid gap-4 md:grid-cols-2">
          <section className="card">
            <h2 className="text-2xl">New tag</h2>
            <div className="mt-4">
              <ActionForm action={createTag} submitLabel="Create tag">
                <Field idPrefix="create" name="name" label="Name" required />
              </ActionForm>
            </div>
          </section>
          {editing ? (
            <section className="card">
              <h2 className="text-2xl">Rename {editing.name}</h2>
              <div className="mt-4">
                <ActionForm action={updateTag} submitLabel="Save tag">
                  <input type="hidden" name="id" value={editing.id} />
                  <Field idPrefix="edit" name="name" label="Name" required defaultValue={editing.name} />
                </ActionForm>
              </div>
            </section>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
