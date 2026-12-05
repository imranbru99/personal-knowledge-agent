import Link from "next/link";
import { requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { Empty, PageIntro, Pager, PAGE_SIZE, QueryBanner } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { one, pageOf, type SearchParams } from "@/lib/query";

export default async function NotesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const actor = await requireActor();
  const params = await searchParams;
  const q = one(params, "q");
  const collection = one(params, "collection");
  const tag = one(params, "tag");
  const page = pageOf(params);
  const where = {
    userId: actor.id,
    ...(q ? { OR: [{ title: { contains: q } }, { body: { contains: q } }] } : {}),
    ...(collection ? { collectionId: collection } : {}),
    ...(tag ? { tags: { some: { tag: { name: tag } } } } : {}),
  };
  const [notes, total, collections, tags] = await Promise.all([
    prisma.note.findMany({
      where,
      include: { collection: true, tags: { include: { tag: true } } },
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.note.count({ where }),
    prisma.collection.findMany({ where: { userId: actor.id }, orderBy: { name: "asc" } }),
    prisma.tag.findMany({ orderBy: { name: "asc" } }),
  ]);
  const filter = { q, collection, tag };

  return (
    <div className="grid gap-6">
      <PageIntro
        eyebrow="Notes"
        title="Your notes"
        lede="Filter by a word, a collection, or a tag."
        actions={<Link className="btn btn-primary" href="/app/notes/new">New note</Link>}
      />
      <QueryBanner error={one(params, "error")} notice={one(params, "notice")} />
      <form className="card grid gap-3 md:grid-cols-4" action="/app/notes">
        <label className="grid gap-1 text-sm">
          Word
          <input className="field" name="q" defaultValue={q} />
        </label>
        <label className="grid gap-1 text-sm">
          Collection
          <select className="select" name="collection" defaultValue={collection}>
            <option value="">Any</option>
            {collections.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          Tag
          <select className="select" name="tag" defaultValue={tag}>
            <option value="">Any</option>
            {tags.map((item) => <option key={item.id} value={item.name}>{item.name}</option>)}
          </select>
        </label>
        <div className="self-end">
          <button className="btn btn-ghost" type="submit">Filter</button>
        </div>
      </form>
      {notes.length === 0 ? (
        <Empty title="No notes in this view" body="Write one, or clear the filter." href="/app/notes/new" action="New note" />
      ) : (
        <div className="table-wrap card">
          <table className="data">
            <thead>
              <tr><th>Title</th><th>Collection</th><th>Tags</th><th>Updated</th></tr>
            </thead>
            <tbody>
              {notes.map((note) => (
                <tr key={note.id}>
                  <td>
                    <Link className="link" href={`/app/notes/${note.id}`}>{note.pinned ? "Pinned · " : ""}{note.title}</Link>
                  </td>
                  <td>{note.collection?.name ?? "—"}</td>
                  <td>{note.tags.map((row) => row.tag.name).join(", ") || "—"}</td>
                  <td>{formatDate(note.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pager page={page} total={total} pathname="/app/notes" params={filter} />
        </div>
      )}
    </div>
  );
}
