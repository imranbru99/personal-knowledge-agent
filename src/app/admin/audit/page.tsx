import { hasPermission, requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { ActionForm } from "@/components/action-form";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Field, Forbidden, PageIntro, QueryBanner, TextArea } from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { one, type SearchParams } from "@/lib/query";
import { createAudit, deleteAudit } from "@/server/admin-actions";

export default async function AuditPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const actor = await requireActor();
  if (!hasPermission(actor, "audit.read")) return <Forbidden permission="audit.read" />;
  const params = await searchParams;
  const entity = one(params, "entity");
  const rows = await prisma.auditLog.findMany({
    where: entity ? { entity } : {},
    include: { user: true },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  const entities = await prisma.auditLog.findMany({ distinct: ["entity"], select: { entity: true }, orderBy: { entity: "asc" } });
  return (
    <div className="grid gap-6">
      <PageIntro eyebrow="System" title="Audit log" lede="Entries are written by the app. You can add a note or remove a row. Existing text is not rewritten." />
      <QueryBanner error={one(params, "error")} notice={one(params, "notice")} />
      <form className="flex gap-2" action="/admin/audit">
        <label className="grid gap-1 text-sm" htmlFor="entity">Entity
          <select id="entity" className="select" name="entity" defaultValue={entity}>
            <option value="">All</option>
            {entities.map((item) => <option key={item.entity} value={item.entity}>{item.entity}</option>)}
          </select>
        </label>
        <button className="btn btn-ghost self-end" type="submit">Filter</button>
      </form>
      <div className="table-wrap card">
        <table className="data">
          <thead><tr><th>When</th><th>Who</th><th>Action</th><th>Entity</th><th>Detail</th><th></th></tr></thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>{formatDateTime(row.createdAt)}</td>
                <td>{row.user?.email ?? "system"}</td>
                <td>{row.action}</td>
                <td>{row.entity}</td>
                <td>{row.meta}</td>
                <td>
                  {hasPermission(actor, "audit.write") ? (
                    <form action={deleteAudit}>
                      <input type="hidden" name="id" value={row.id} />
                      <ConfirmSubmit label="Delete" message="Remove this audit entry?" />
                    </form>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {hasPermission(actor, "audit.write") ? (
        <section className="card max-w-xl">
          <h2 className="text-2xl">Record a note</h2>
          <div className="mt-4">
            <ActionForm action={createAudit} submitLabel="Add audit note">
              <Field name="actionName" label="Action" required hint="A short verb, such as note." />
              <Field name="entity" label="Entity" required hint="What it concerns, such as Setting." />
              <TextArea name="meta" label="Detail" rows={3} />
            </ActionForm>
          </div>
        </section>
      ) : null}
    </div>
  );
}
