import { hasPermission, requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Forbidden, PageIntro, QueryBanner } from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { one, type SearchParams } from "@/lib/query";
import { deleteContact, updateContact } from "@/server/admin-actions";

const statuses = ["NEW", "READ", "ARCHIVED"];

export default async function ContactsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const actor = await requireActor();
  if (!hasPermission(actor, "contacts.read")) return <Forbidden permission="contacts.read" />;
  const params = await searchParams;
  const rows = await prisma.contactMessage.findMany({ orderBy: { createdAt: "desc" } });
  return (
    <div className="grid gap-6">
      <PageIntro eyebrow="Site" title="Messages" lede="Public contact forms land here." />
      <QueryBanner error={one(params, "error")} notice={one(params, "notice")} />
      {rows.length === 0 ? <p className="text-muted">No messages yet.</p> : rows.map((row) => (
        <article key={row.id} className="card grid gap-2">
          <h2 className="text-2xl">{row.subject}</h2>
          <p className="text-sm text-muted">{row.name} · {row.email} · {formatDateTime(row.createdAt)} · {row.status}</p>
          <p className="whitespace-pre-wrap">{row.message}</p>
          <form className="flex flex-wrap items-end gap-2" action={updateContact}>
            <input type="hidden" name="id" value={row.id} />
            <label className="text-sm" htmlFor={`status-${row.id}`}>Status
              <select id={`status-${row.id}`} className="select" name="status" defaultValue={row.status}>
                {statuses.map((status) => <option key={status}>{status}</option>)}
              </select>
            </label>
            <button className="btn btn-ghost btn-small" type="submit">Update</button>
          </form>
          <form action={deleteContact}>
            <input type="hidden" name="id" value={row.id} />
            <ConfirmSubmit label="Delete message" message="Delete this message?" />
          </form>
        </article>
      ))}
    </div>
  );
}
