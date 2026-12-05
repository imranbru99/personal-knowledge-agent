import { hasPermission, requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { Forbidden, PageIntro } from "@/components/ui";

export default async function ExportPage() {
  const actor = await requireActor();
  if (!hasPermission(actor, "export.notes")) return <Forbidden permission="export.notes" />;
  const count = await prisma.note.count();
  return (
    <div className="grid max-w-xl gap-6">
      <PageIntro
        eyebrow="System"
        title="Export notes"
        lede={`${count} notes will be written as CSV, including title, body, collection, tags, pin, index time, and author.`}
      />
      <a className="btn btn-primary w-fit" href="/admin/export/notes">Download notes.csv</a>
    </div>
  );
}
