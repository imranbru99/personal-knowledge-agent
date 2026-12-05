import { hasPermission, requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { ActionForm } from "@/components/action-form";
import { Field, Forbidden, PageIntro, SelectField, TextArea } from "@/components/ui";
import { createUser } from "@/server/admin-actions";

export default async function NewUserPage() {
  const actor = await requireActor();
  if (!hasPermission(actor, "users.write")) return <Forbidden permission="users.write" />;
  const roles = await prisma.role.findMany({ orderBy: { name: "asc" } });
  const userRole = roles.find((role) => role.name === "USER");
  return (
    <div className="grid max-w-xl gap-6">
      <PageIntro eyebrow="People" title="New user" lede={hasPermission(actor, "roles.write") ? "Choose a role." : "Staff accounts create personal libraries. Only an admin can assign another role."} />
      <ActionForm action={createUser} submitLabel="Create user">
        <Field name="name" label="Name" required />
        <Field name="email" label="Email" type="email" required />
        <Field name="password" label="Temporary password" type="password" required hint="At least 8 characters. Share it with the person directly." />
        <TextArea name="bio" label="Bio" rows={4} />
        {hasPermission(actor, "roles.write") ? (
          <SelectField name="roleId" label="Role" required defaultValue={userRole?.id} options={roles.map((role) => ({ value: role.id, label: role.name }))} />
        ) : null}
      </ActionForm>
    </div>
  );
}
