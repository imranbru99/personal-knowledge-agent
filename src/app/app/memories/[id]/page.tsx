import Link from "next/link";
import { notFound } from "next/navigation";
import { requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Importance, PageIntro, QueryBanner } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { one, type SearchParams } from "@/lib/query";
import { deleteMemory } from "@/server/library-actions";

type Params = Promise<{ id: string }>;

export default async function MemoryPage({ params, searchParams }: { params: Params; searchParams: Promise<SearchParams> }) {
  const actor = await requireActor();
  const { id } = await params;
  const query = await searchParams;
  const memory = await prisma.memory.findFirst({ where: { id, userId: actor.id } });
  if (!memory) notFound();
  return (
    <article className="grid max-w-3xl gap-6">
      <PageIntro
        eyebrow={memory.source || "Memory"}
        title={memory.title}
        lede={formatDate(memory.happenedOn)}
        actions={<Link className="btn btn-primary" href={`/app/memories/${memory.id}/edit`}>Edit</Link>}
      />
      <QueryBanner error={one(query, "error")} notice={one(query, "notice")} />
      <p><Importance value={memory.importance} /></p>
      <p className="whitespace-pre-wrap text-lg leading-relaxed">{memory.content}</p>
      <form action={deleteMemory}>
        <input type="hidden" name="id" value={memory.id} />
        <ConfirmSubmit label="Delete memory" message="Delete this memory permanently?" />
      </form>
    </article>
  );
}
