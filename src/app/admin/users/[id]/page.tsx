import { notFound } from "next/navigation";
import { hasPermission, requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { ActionForm } from "@/components/action-form";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Checkbox, Field, Forbidden, PageIntro, QueryBanner, SelectField, TextArea } from "@/components/ui";
import { TIMEZONES } from "@/lib/site";
import { one, type SearchParams } from "@/lib/query";
import { deleteUser, updateUser } from "@/server/admin-actions";

type Params = Promise<{ id: string }>;

export default async function EditUserPage({ params, searchParams }: { params: Params; searchParams: Promise<SearchParams> }) {
  const actor = await requireActor();
  if (!hasPermission(actor, "users.write")) return <Forbidden permission="users.write" />;
  const { id } = await params;
  const query = await searchParams;
  const [user, roles] = await Promise.all([
    prisma.user.findUnique({ where: { id }, include: { role: true } }),
    prisma.role.findMany({ orderBy: { name: "asc" } }),
  ]);
  if (!user) notFound();
  return (
    <div className="grid max-w-xl gap-6">
      <PageIntro eyebrow={user.role.name} title={user.name} lede={user.email} />
      <QueryBanner error={one(query, "error")} notice={one(query, "notice")} />
      <ActionForm action={updateUser} submitLabel="Save account">
        <input type="hidden" name="id" value={user.id} />
        <Field name="name" label="Name" required defaultValue={user.name} />
        <Field name="email" label="Email" type="email" required defaultValue={user.email} />
        <TextArea name="bio" label="Bio" rows={4} defaultValue={user.bio} />
        <SelectField name="timezone" label="Timezone" defaultValue={user.timezone} options={TIMEZONES.map((zone) => ({ value: zone, label: zone }))} />
        <Checkbox name="digestEnabled" label="Digest preference stored" defaultChecked={user.digestEnabled} />
        {hasPermission(actor, "roles.write") ? (
          <SelectField name="roleId" label="Role" defaultValue={user.roleId} options={roles.map((role) => ({ value: role.id, label: role.name }))} />
        ) : (
          <p className="text-sm text-muted">Role: {user.role.name}. Staff cannot change roles.</p>
        )}
        <Field name="password" label="New password" type="password" hint="Leave blank to keep the current password." />
      </ActionForm>
      {hasPermission(actor, "users.delete") && actor.id !== user.id ? (
        <form action={deleteUser}>
          <input type="hidden" name="id" value={user.id} />
          <ConfirmSubmit label="Delete user" message="Delete this account and their notes, memories, and collections?" />
        </form>
      ) : null}
    </div>
  );
}
