import Link from "next/link";
import { requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { PageIntro, QueryBanner } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { startOfMonth } from "@/lib/format";
import { one, type SearchParams } from "@/lib/query";
import { markNotificationRead } from "@/server/library-actions";

export default async function DashboardPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const actor = await requireActor();
  const params = await searchParams;
  const month = startOfMonth();
  const [recent, pinned, memories, recalls, notifications, noteCount, memoryCount] = await Promise.all([
    prisma.note.findMany({ where: { userId: actor.id }, orderBy: { updatedAt: "desc" }, take: 5, include: { collection: true } }),
    prisma.note.findMany({ where: { userId: actor.id, pinned: true }, orderBy: { updatedAt: "desc" }, take: 5 }),
    prisma.memory.findMany({ where: { userId: actor.id, happenedOn: { gte: month } }, orderBy: { happenedOn: "desc" } }),
    prisma.recallQuery.findMany({ where: { userId: actor.id }, orderBy: { createdAt: "desc" }, take: 5 }),
    prisma.notification.findMany({ where: { userId: actor.id }, orderBy: { createdAt: "desc" }, take: 5 }),
    prisma.note.count({ where: { userId: actor.id } }),
    prisma.memory.count({ where: { userId: actor.id } }),
  ]);

  return (
    <div className="grid gap-8">
      <PageIntro
        eyebrow="Dashboard"
        title={`Good to see you, ${actor.name.split(" ")[0]}.`}
        lede={`${noteCount} notes and ${memoryCount} memories in this library.`}
        actions={
          <>
            <Link className="btn btn-primary" href="/app/notes/new">New note</Link>
            <Link className="btn btn-ghost" href="/app/search">Search</Link>
          </>
        }
      />
      <QueryBanner error={one(params, "error")} notice={one(params, "notice")} />
      <section className="grid gap-4 md:grid-cols-2">
        <article className="card">
          <h2 className="text-2xl">Recent notes</h2>
          <ul className="mt-3 grid gap-3">
            {recent.length === 0 ? <li className="text-muted">No notes yet.</li> : recent.map((note) => (
              <li key={note.id}>
                <Link className="link" href={`/app/notes/${note.id}`}>{note.title}</Link>
                <p className="text-sm text-muted">{note.collection?.name ?? "No collection"} · {formatDate(note.updatedAt)}</p>
              </li>
            ))}
          </ul>
        </article>
        <article className="card">
          <h2 className="text-2xl">Pinned</h2>
          <ul className="mt-3 grid gap-3">
            {pinned.length === 0 ? <li className="text-muted">Pin a note when Monday will need it.</li> : pinned.map((note) => (
              <li key={note.id}>
                <Link className="link" href={`/app/notes/${note.id}`}>{note.title}</Link>
              </li>
            ))}
          </ul>
        </article>
        <article className="card">
          <h2 className="text-2xl">Memories this month</h2>
          <p className="mt-1 text-sm text-muted">{memories.length} recorded this month.</p>
          <ul className="mt-3 grid gap-3">
            {memories.length === 0 ? <li className="text-muted">Nothing dated in this month yet.</li> : memories.map((memory) => (
              <li key={memory.id}>
                <Link className="link" href={`/app/memories/${memory.id}`}>{memory.title}</Link>
                <p className="text-sm text-muted">{formatDate(memory.happenedOn)} · importance {memory.importance}</p>
              </li>
            ))}
          </ul>
        </article>
        <article className="card">
          <h2 className="text-2xl">Last recalls</h2>
          <ul className="mt-3 grid gap-3">
            {recalls.length === 0 ? <li className="text-muted">Saved searches will gather here.</li> : recalls.map((recall) => (
              <li key={recall.id}>
                <Link className="link" href={`/app/search?q=${encodeURIComponent(recall.query)}`}>{recall.query}</Link>
                <p className="text-sm text-muted">{recall.resultCount} results · {formatDate(recall.createdAt)}</p>
              </li>
            ))}
          </ul>
        </article>
      </section>
      <section className="card">
        <h2 className="text-2xl">Notifications</h2>
        <ul className="mt-3 grid gap-3">
          {notifications.length === 0 ? <li className="text-muted">No messages.</li> : notifications.map((item) => (
            <li key={item.id} className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold">{item.title}</p>
                <p className="text-sm text-muted">{item.body}</p>
              </div>
              {item.read ? <span className="text-sm text-muted">Read</span> : (
                <form action={markNotificationRead}>
                  <input type="hidden" name="id" value={item.id} />
                  <button className="btn btn-ghost btn-small" type="submit">Mark read</button>
                </form>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
