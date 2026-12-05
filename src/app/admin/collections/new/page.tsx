import { hasPermission, requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { ActionForm } from "@/components/action-form";
import { Field, Forbidden, PageIntro, SelectField, TextArea } from "@/components/ui";
import { adminSaveCollection } from "@/server/admin-actions";

export default async function AdminNewCollectionPage() {
  const actor = await requireActor();
  if (!hasPermission(actor, "collections.write")) return <Forbidden permission="collections.write" />;
  const users = await prisma.user.findMany({ orderBy: { name: "asc" } });
  return (
    <div className="grid max-w-xl gap-6">
      <PageIntro eyebrow="Collections" title="New collection" />
      <ActionForm action={adminSaveCollection} submitLabel="Save collection">
        <SelectField name="userId" label="Owner" required options={users.map((user) => ({ value: user.id, label: user.email }))} />
        <Field name="name" label="Name" required />
        <TextArea name="description" label="Description" rows={4} />
      </ActionForm>
    </div>
  );
}
