import { hasPermission, requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { ActionForm } from "@/components/action-form";
import { Field, Forbidden, PageIntro, TextArea } from "@/components/ui";
import { createRole } from "@/server/admin-actions";

export default async function NewRolePage() {
  const actor = await requireActor();
  if (!hasPermission(actor, "roles.write")) return <Forbidden permission="roles.write" />;
  const permissions = await prisma.permission.findMany({ orderBy: { key: "asc" } });
  return (
    <div className="grid max-w-2xl gap-6">
      <PageIntro eyebrow="Roles" title="New role" />
      <ActionForm action={createRole} submitLabel="Create role">
        <Field name="name" label="Name" required hint="Stored in uppercase, such as EDITOR." />
        <TextArea name="description" label="Description" rows={3} />
        <fieldset className="grid gap-2">
          <legend className="text-sm font-semibold">Permissions</legend>
          {permissions.map((permission) => (
            <label key={permission.id} className="flex gap-2 text-sm">
              <input type="checkbox" name="permission" value={permission.id} />
              <span><strong>{permission.key}</strong> — {permission.description}</span>
            </label>
          ))}
        </fieldset>
      </ActionForm>
    </div>
  );
}
