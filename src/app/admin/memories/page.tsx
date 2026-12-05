import Link from "next/link";
import { hasPermission, requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { Forbidden, Importance, PageIntro, Pager, PAGE_SIZE, QueryBanner } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { one, pageOf, type SearchParams } from "@/lib/query";

export default async function AdminMemoriesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const actor = await requireActor();
  if (!hasPermission(actor, "memories.read")) return <Forbidden permission="memories.read" />;
  const params = await searchParams;
  const page = pageOf(params);
  const [rows, total] = await Promise.all([
    prisma.memory.findMany({ include: { user: true }, orderBy: { happenedOn: "desc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
    prisma.memory.count(),
  ]);
  return (
    <div className="grid gap-6">
      <PageIntro eyebrow="Library" title="All memories" actions={hasPermission(actor, "memories.write") ? <Link className="btn btn-primary" href="/admin/memories/new">New memory</Link> : null} />
      <QueryBanner error={one(params, "error")} notice={one(params, "notice")} />
      <div className="table-wrap card">
        <table className="data">
          <thead><tr><th>Title</th><th>Owner</th><th>When</th><th>Importance</th></tr></thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td><Link className="link" href={`/admin/memories/${row.id}`}>{row.title}</Link></td>
                <td>{row.user.email}</td>
                <td>{formatDate(row.happenedOn)}</td>
                <td><Importance value={row.importance} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        <Pager page={page} total={total} pathname="/admin/memories" params={{}} />
      </div>
    </div>
  );
}
