import Link from "next/link";
import { hasPermission, requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { Forbidden, PageIntro, Pager, PAGE_SIZE, QueryBanner } from "@/components/ui";
import { one, pageOf, type SearchParams } from "@/lib/query";

export default async function UsersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const actor = await requireActor();
  if (!hasPermission(actor, "users.read")) return <Forbidden permission="users.read" />;
  const params = await searchParams;
  const page = pageOf(params);
  const [users, total] = await Promise.all([
    prisma.user.findMany({
      include: { role: true },
      orderBy: { createdAt: "asc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.user.count(),
  ]);
  return (
    <div className="grid gap-6">
      <PageIntro
        eyebrow="People"
        title="Users"
        actions={hasPermission(actor, "users.write") ? <Link className="btn btn-primary" href="/admin/users/new">New user</Link> : null}
      />
      <QueryBanner error={one(params, "error")} notice={one(params, "notice")} />
      <div className="table-wrap card">
        <table className="data">
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th></th></tr></thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id}>
                <td>{user.name}</td>
                <td>{user.email}</td>
                <td>{user.role.name}</td>
                <td><Link className="link" href={`/admin/users/${user.id}`}>Edit</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
        <Pager page={page} total={total} pathname="/admin/users" params={{}} />
      </div>
    </div>
  );
}
