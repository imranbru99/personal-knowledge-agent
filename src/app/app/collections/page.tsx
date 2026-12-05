import Link from "next/link";
import { requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { ActionForm } from "@/components/action-form";
import { Empty, Field, PageIntro, QueryBanner, TextArea } from "@/components/ui";
import { one, type SearchParams } from "@/lib/query";
import { createCollection } from "@/server/library-actions";

export default async function CollectionsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const actor = await requireActor();
  const params = await searchParams;
  const collections = await prisma.collection.findMany({
    where: { userId: actor.id },
    orderBy: { name: "asc" },
    include: { _count: { select: { notes: true } } },
  });
  return (
    <div className="grid gap-6">
      <PageIntro eyebrow="Collections" title="Places for notes" lede="Name a collection the way you will search for it in six months." />
      <QueryBanner error={one(params, "error")} notice={one(params, "notice")} />
      {collections.length === 0 ? (
        <Empty title="No collections yet" body="A collection is a shelf, not a project code." />
      ) : (
        <ul className="grid gap-3">
          {collections.map((collection) => (
            <li key={collection.id} className="card">
              <h2 className="text-2xl">
                <Link className="no-underline" href={`/app/collections/${collection.id}`}>{collection.name}</Link>
              </h2>
              <p className="mt-1 text-muted">{collection.description || "No description yet."}</p>
              <p className="mt-2 text-sm text-muted">{collection._count.notes} notes</p>
            </li>
          ))}
        </ul>
      )}
      <section className="card max-w-xl">
        <h2 className="text-2xl">New collection</h2>
        <div className="mt-4">
          <ActionForm action={createCollection} submitLabel="Create collection">
            <Field name="name" label="Name" required />
            <TextArea name="description" label="Description" rows={4} />
          </ActionForm>
        </div>
      </section>
    </div>
  );
}
