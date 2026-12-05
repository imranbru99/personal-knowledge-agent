import Link from "next/link";
import { hasPermission, requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { Forbidden, PageIntro, QueryBanner } from "@/components/ui";
import { one, type SearchParams } from "@/lib/query";

export default async function RolesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const actor = await requireActor();
  if (!hasPermission(actor, "roles.read")) return <Forbidden permission="roles.read" />;
  const params = await searchParams;
  const roles = await prisma.role.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { users: true, permissions: true } } },
  });
  return (
    <div className="grid gap-6">
      <PageIntro
        eyebrow="People"
        title="Roles"
        lede="Permissions are checked in the database on every change."
        actions={hasPermission(actor, "roles.write") ? <Link className="btn btn-primary" href="/admin/roles/new">New role</Link> : null}
      />
      <QueryBanner error={one(params, "error")} notice={one(params, "notice")} />
      {!hasPermission(actor, "roles.write") ? <p className="text-sm text-muted">Staff can review roles. Only an admin can change them.</p> : null}
      <ul className="grid gap-3">
        {roles.map((role) => (
          <li key={role.id} className="card">
            <h2 className="text-2xl"><Link className="no-underline" href={`/admin/roles/${role.id}`}>{role.name}</Link></h2>
            <p className="mt-1 text-muted">{role.description}</p>
            <p className="mt-2 text-sm text-muted">{role._count.permissions} permissions · {role._count.users} people</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
