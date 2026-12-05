import { notFound } from "next/navigation";
import { hasPermission, requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { ActionForm } from "@/components/action-form";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Field, Forbidden, PageIntro, QueryBanner, SelectField, TextArea } from "@/components/ui";
import { one, type SearchParams } from "@/lib/query";
import { adminDeleteCollection, adminSaveCollection } from "@/server/admin-actions";

type Params = Promise<{ id: string }>;

export default async function AdminCollectionPage({ params, searchParams }: { params: Params; searchParams: Promise<SearchParams> }) {
  const actor = await requireActor();
  const { id } = await params;
  const query = await searchParams;
  const collection = await prisma.collection.findUnique({ where: { id }, include: { notes: true } });
  if (!collection) notFound();
  const users = await prisma.user.findMany({ orderBy: { name: "asc" } });
  return (
    <div className="grid max-w-xl gap-6">
      <PageIntro eyebrow="Collection" title={collection.name} lede={`${collection.notes.length} notes`} />
      <QueryBanner error={one(query, "error")} notice={one(query, "notice")} />
      {hasPermission(actor, "collections.write") ? (
        <>
          <ActionForm action={adminSaveCollection} submitLabel="Save collection">
            <input type="hidden" name="id" value={collection.id} />
            <SelectField name="userId" label="Owner" defaultValue={collection.userId} options={users.map((user) => ({ value: user.id, label: user.email }))} />
            <Field name="name" label="Name" required defaultValue={collection.name} />
            <TextArea name="description" label="Description" rows={4} defaultValue={collection.description} />
          </ActionForm>
          <form action={adminDeleteCollection}>
            <input type="hidden" name="id" value={collection.id} />
            <ConfirmSubmit label="Delete collection" message="Delete this collection? Notes will stay, without a shelf." />
          </form>
        </>
      ) : (
        <Forbidden permission="collections.write" />
      )}
    </div>
  );
}
