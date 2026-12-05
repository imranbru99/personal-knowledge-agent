import Link from "next/link";
import { hasPermission, requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { Forbidden, PageIntro, Pager, PAGE_SIZE, QueryBanner } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { one, pageOf, type SearchParams } from "@/lib/query";

export default async function AdminNotesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const actor = await requireActor();
  if (!hasPermission(actor, "notes.read")) return <Forbidden permission="notes.read" />;
  const params = await searchParams;
  const page = pageOf(params);
  const q = one(params, "q");
  const where = q ? { OR: [{ title: { contains: q } }, { body: { contains: q } }] } : {};
  const [notes, total] = await Promise.all([
    prisma.note.findMany({
      where,
      include: { user: true, collection: true },
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.note.count({ where }),
  ]);
  return (
    <div className="grid gap-6">
      <PageIntro eyebrow="Library" title="All notes" actions={hasPermission(actor, "notes.write") ? <Link className="btn btn-primary" href="/admin/notes/new">New note</Link> : null} />
      <QueryBanner error={one(params, "error")} notice={one(params, "notice")} />
      <form className="flex gap-2" action="/admin/notes">
        <label className="sr-only" htmlFor="note-q">Search notes</label>
        <input id="note-q" className="field" name="q" defaultValue={q} placeholder="Search title or body" />
        <button className="btn btn-ghost" type="submit">Search</button>
      </form>
      <div className="table-wrap card">
        <table className="data">
          <thead><tr><th>Title</th><th>Owner</th><th>Collection</th><th>Indexed</th><th>Updated</th></tr></thead>
          <tbody>
            {notes.map((note) => (
              <tr key={note.id}>
                <td><Link className="link" href={`/admin/notes/${note.id}`}>{note.title}</Link></td>
                <td>{note.user.email}</td>
                <td>{note.collection?.name ?? "—"}</td>
                <td>{note.indexedAt ? formatDate(note.indexedAt) : "No"}</td>
                <td>{formatDate(note.updatedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <Pager page={page} total={total} pathname="/admin/notes" params={{ q }} />
      </div>
    </div>
  );
}
