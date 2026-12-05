import Link from "next/link";
import { hasPermission, requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { ActionForm } from "@/components/action-form";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Field, Forbidden, PageIntro, QueryBanner, SelectField } from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { one, type SearchParams } from "@/lib/query";
import { adminCreateRecall, deleteRecall } from "@/server/admin-actions";
import { recallEnabled } from "@/lib/settings";

export default async function RecallsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const actor = await requireActor();
  if (!hasPermission(actor, "recalls.read")) return <Forbidden permission="recalls.read" />;
  const params = await searchParams;
  const [rows, users, enabled] = await Promise.all([
    prisma.recallQuery.findMany({ include: { user: true }, orderBy: { createdAt: "desc" }, take: 100 }),
    prisma.user.findMany({ orderBy: { name: "asc" } }),
    recallEnabled(),
  ]);
  return (
    <div className="grid gap-6">
      <PageIntro eyebrow="Library" title="Saved recalls" lede={enabled ? "Saving runs the same ranking as the search page." : "Recall is off. Turn on recallEnabled before saving a new one."} />
      <QueryBanner error={one(params, "error")} notice={one(params, "notice")} />
      <div className="table-wrap card">
        <table className="data">
          <thead><tr><th>Query</th><th>Person</th><th>Results</th><th>When</th><th></th></tr></thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td><Link className="link" href={`/app/search?q=${encodeURIComponent(row.query)}`}>{row.query}</Link></td>
                <td>{row.user.email}</td>
                <td>{row.resultCount}</td>
                <td>{formatDateTime(row.createdAt)}</td>
                <td>
                  <form action={deleteRecall}>
                    <input type="hidden" name="id" value={row.id} />
                    <ConfirmSubmit label="Delete" message="Delete this saved recall?" />
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <section className="card max-w-xl">
        <h2 className="text-2xl">Run and save a recall</h2>
        <div className="mt-4">
          <ActionForm action={adminCreateRecall} submitLabel="Save recall">
            <SelectField name="userId" label="Library" required options={users.map((user) => ({ value: user.id, label: user.email }))} />
            <Field name="query" label="Query" required />
          </ActionForm>
        </div>
      </section>
    </div>
  );
}
