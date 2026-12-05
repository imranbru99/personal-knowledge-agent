import Link from "next/link";
import { requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { Empty, Importance, PageIntro, Pager, PAGE_SIZE, QueryBanner } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { one, pageOf, type SearchParams } from "@/lib/query";

export default async function MemoriesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const actor = await requireActor();
  const params = await searchParams;
  const q = one(params, "q");
  const page = pageOf(params);
  const where = {
    userId: actor.id,
    ...(q ? { OR: [{ title: { contains: q } }, { content: { contains: q } }, { source: { contains: q } }] } : {}),
  };
  const [memories, total] = await Promise.all([
    prisma.memory.findMany({
      where,
      orderBy: { happenedOn: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.memory.count({ where }),
  ]);
  return (
    <div className="grid gap-6">
      <PageIntro
        eyebrow="Memories"
        title="What happened"
        lede="A memory keeps the day, the source, and how much it mattered."
        actions={<Link className="btn btn-primary" href="/app/memories/new">New memory</Link>}
      />
      <QueryBanner error={one(params, "error")} notice={one(params, "notice")} />
      <form className="card flex flex-wrap items-end gap-3" action="/app/memories">
        <label className="grid flex-1 gap-1 text-sm">
          Word
          <input className="field" name="q" defaultValue={q} />
        </label>
        <button className="btn btn-ghost" type="submit">Filter</button>
      </form>
      {memories.length === 0 ? (
        <Empty title="No memories yet" body="Record a moment while the detail is still sharp." href="/app/memories/new" action="New memory" />
      ) : (
        <div className="table-wrap card">
          <table className="data">
            <thead><tr><th>Title</th><th>When</th><th>Importance</th><th>Source</th></tr></thead>
            <tbody>
              {memories.map((memory) => (
                <tr key={memory.id}>
                  <td><Link className="link" href={`/app/memories/${memory.id}`}>{memory.title}</Link></td>
                  <td>{formatDate(memory.happenedOn)}</td>
                  <td><Importance value={memory.importance} /></td>
                  <td>{memory.source || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pager page={page} total={total} pathname="/app/memories" params={{ q }} />
        </div>
      )}
    </div>
  );
}
