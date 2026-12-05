import Link from "next/link";
import { hasPermission, requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { Forbidden, PageIntro, QueryBanner } from "@/components/ui";
import { one, type SearchParams } from "@/lib/query";

export default async function AdminCollectionsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const actor = await requireActor();
  if (!hasPermission(actor, "collections.write") && !hasPermission(actor, "notes.read")) return <Forbidden permission="notes.read" />;
  const params = await searchParams;
  const rows = await prisma.collection.findMany({ include: { user: true, _count: { select: { notes: true } } }, orderBy: { name: "asc" } });
  return (
    <div className="grid gap-6">
      <PageIntro eyebrow="Library" title="Collections" actions={hasPermission(actor, "collections.write") ? <Link className="btn btn-primary" href="/admin/collections/new">New collection</Link> : null} />
      <QueryBanner error={one(params, "error")} notice={one(params, "notice")} />
      <div className="table-wrap card">
        <table className="data">
          <thead><tr><th>Name</th><th>Owner</th><th>Notes</th></tr></thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td><Link className="link" href={`/admin/collections/${row.id}`}>{row.name}</Link></td>
                <td>{row.user.email}</td>
                <td>{row._count.notes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
