import Link from "next/link";
import { notFound } from "next/navigation";
import { requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { ActionForm } from "@/components/action-form";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Field, PageIntro, TextArea } from "@/components/ui";
import { deleteCollection, updateCollection } from "@/server/library-actions";

type Params = Promise<{ id: string }>;

export default async function CollectionPage({ params }: { params: Params }) {
  const actor = await requireActor();
  const { id } = await params;
  const collection = await prisma.collection.findFirst({
    where: { id, userId: actor.id },
    include: { notes: { orderBy: { updatedAt: "desc" } } },
  });
  if (!collection) notFound();
  return (
    <div className="grid max-w-3xl gap-6">
      <PageIntro eyebrow="Collection" title={collection.name} lede={collection.description || undefined} />
      <ul className="grid gap-2">
        {collection.notes.length === 0 ? <li className="text-muted">No notes on this shelf yet.</li> : collection.notes.map((note) => (
          <li key={note.id}><Link className="link" href={`/app/notes/${note.id}`}>{note.title}</Link></li>
        ))}
      </ul>
      <section className="card">
        <h2 className="text-2xl">Rename</h2>
        <div className="mt-4">
          <ActionForm action={updateCollection} submitLabel="Save collection">
            <input type="hidden" name="id" value={collection.id} />
            <Field name="name" label="Name" required defaultValue={collection.name} />
            <TextArea name="description" label="Description" rows={4} defaultValue={collection.description} />
          </ActionForm>
        </div>
      </section>
      <form action={deleteCollection}>
        <input type="hidden" name="id" value={collection.id} />
        <ConfirmSubmit label="Delete collection" message="Delete this collection? Notes will remain, without a shelf." />
      </form>
    </div>
  );
}
