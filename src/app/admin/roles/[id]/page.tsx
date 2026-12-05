import { notFound } from "next/navigation";
import { hasPermission, requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { ActionForm } from "@/components/action-form";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Field, Forbidden, PageIntro, QueryBanner, TextArea } from "@/components/ui";
import { SYSTEM_ROLES } from "@/lib/permissions";
import { one, type SearchParams } from "@/lib/query";
import { deleteRole, updateRole } from "@/server/admin-actions";

type Params = Promise<{ id: string }>;

export default async function RolePage({ params, searchParams }: { params: Params; searchParams: Promise<SearchParams> }) {
  const actor = await requireActor();
  if (!hasPermission(actor, "roles.read")) return <Forbidden permission="roles.read" />;
  const { id } = await params;
  const query = await searchParams;
  const role = await prisma.role.findUnique({
    where: { id },
    include: { permissions: true, _count: { select: { users: true } } },
  });
  if (!role) notFound();
  const permissions = await prisma.permission.findMany({ orderBy: { key: "asc" } });
  const selected = new Set(role.permissions.map((row) => row.permissionId));
  const system = SYSTEM_ROLES.includes(role.name as (typeof SYSTEM_ROLES)[number]);
  const canWrite = hasPermission(actor, "roles.write");
  return (
    <div className="grid max-w-2xl gap-6">
      <PageIntro eyebrow="Role" title={role.name} lede={role.description || `${role._count.users} people`} />
      <QueryBanner error={one(query, "error")} notice={one(query, "notice")} />
      {canWrite ? (
        <ActionForm action={updateRole} submitLabel="Save role">
          <input type="hidden" name="id" value={role.id} />
          {system ? <p className="text-sm text-muted">This system role keeps its name.</p> : <Field name="name" label="Name" required defaultValue={role.name} />}
          <TextArea name="description" label="Description" rows={3} defaultValue={role.description} />
          <fieldset className="grid gap-2">
            <legend className="text-sm font-semibold">Permissions</legend>
            {permissions.map((permission) => (
              <label key={permission.id} className="flex gap-2 text-sm">
                <input type="checkbox" name="permission" value={permission.id} defaultChecked={selected.has(permission.id)} />
                <span><strong>{permission.key}</strong> — {permission.description}</span>
              </label>
            ))}
          </fieldset>
        </ActionForm>
      ) : (
        <ul className="card grid gap-2 text-sm">
          {permissions.filter((permission) => selected.has(permission.id)).map((permission) => (
            <li key={permission.id}><strong>{permission.key}</strong> — {permission.description}</li>
          ))}
        </ul>
      )}
      {canWrite && !system ? (
        <form action={deleteRole}>
          <input type="hidden" name="id" value={role.id} />
          <ConfirmSubmit label="Delete role" message="Delete this role? It must have no people assigned." />
        </form>
      ) : null}
    </div>
  );
}
