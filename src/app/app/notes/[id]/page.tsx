import Link from "next/link";
import { notFound } from "next/navigation";
import { requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { PageIntro, QueryBanner } from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { one, type SearchParams } from "@/lib/query";
import { deleteNote, enqueueOwnIndex } from "@/server/library-actions";

type Params = Promise<{ id: string }>;

export default async function NotePage({ params, searchParams }: { params: Params; searchParams: Promise<SearchParams> }) {
  const actor = await requireActor();
  const { id } = await params;
  const query = await searchParams;
  const note = await prisma.note.findFirst({
    where: { id, userId: actor.id },
    include: { collection: true, tags: { include: { tag: true } } },
  });
  if (!note) notFound();
  return (
    <article className="grid max-w-3xl gap-6">
      <PageIntro
        eyebrow={note.collection?.name ?? "Note"}
        title={note.title}
        lede={note.pinned ? "Pinned" : undefined}
        actions={<Link className="btn btn-primary" href={`/app/notes/${note.id}/edit`}>Edit</Link>}
      />
      <QueryBanner error={one(query, "error")} notice={one(query, "notice")} />
      <p className="whitespace-pre-wrap text-lg leading-relaxed">{note.body}</p>
      <p className="text-sm text-muted">
        Tags: {note.tags.map((row) => row.tag.name).join(", ") || "none"} · Updated {formatDateTime(note.updatedAt)}
        {note.indexedAt ? ` · Indexed ${formatDateTime(note.indexedAt)}` : " · Not indexed yet"}
      </p>
      <div className="flex flex-wrap gap-2">
        <form action={enqueueOwnIndex}>
          <input type="hidden" name="id" value={note.id} />
          <button className="btn btn-ghost" type="submit">Queue for indexing</button>
        </form>
        <form action={deleteNote}>
          <input type="hidden" name="id" value={note.id} />
          <ConfirmSubmit label="Delete note" message="Delete this note permanently?" />
        </form>
      </div>
    </article>
  );
}
