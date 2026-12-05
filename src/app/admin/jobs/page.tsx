import { hasPermission, requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Forbidden, PageIntro, QueryBanner } from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { one, type SearchParams } from "@/lib/query";
import { deleteJob, enqueueUnindexed, retryJob, runJobs } from "@/server/admin-actions";

export default async function JobsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const actor = await requireActor();
  if (!hasPermission(actor, "jobs.read")) return <Forbidden permission="jobs.read" />;
  const params = await searchParams;
  const status = one(params, "status");
  const jobs = await prisma.job.findMany({
    where: status ? { status } : {},
    include: { user: true },
    orderBy: { createdAt: "desc" },
    take: 80,
  });
  const canRun = hasPermission(actor, "jobs.run");
  return (
    <div className="grid gap-6">
      <PageIntro
        eyebrow="System"
        title="Job queue"
        lede="MEMORY_INDEX carries { noteId } and sets indexedAt. A later embedding step can replace that work without changing this screen."
      />
      <QueryBanner error={one(params, "error")} notice={one(params, "notice")} />
      {canRun ? (
        <div className="flex flex-wrap gap-2">
          <form action={runJobs}><button className="btn btn-primary" type="submit">Run pending jobs</button></form>
          <form action={enqueueUnindexed}><button className="btn btn-ghost" type="submit">Queue unindexed notes</button></form>
        </div>
      ) : null}
      <form className="flex gap-2" action="/admin/jobs">
        <label className="text-sm" htmlFor="status">Status
          <select id="status" className="select" name="status" defaultValue={status}>
            <option value="">All</option>
            {["PENDING", "RUNNING", "DONE", "FAILED"].map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <button className="btn btn-ghost self-end" type="submit">Filter</button>
      </form>
      <div className="table-wrap card">
        <table className="data">
          <thead><tr><th>Type</th><th>Status</th><th>Payload</th><th>Error</th><th>Created</th><th></th></tr></thead>
          <tbody>
            {jobs.map((job) => (
              <tr key={job.id}>
                <td>{job.type}</td>
                <td>{job.status} · {job.attempts}</td>
                <td className="max-w-xs break-all">{job.payload}</td>
                <td>{job.lastError || "—"}</td>
                <td>{formatDateTime(job.createdAt)}{job.user ? ` · ${job.user.email}` : ""}</td>
                <td className="flex gap-2">
                  {canRun && job.status === "FAILED" ? (
                    <form action={retryJob}>
                      <input type="hidden" name="id" value={job.id} />
                      <button className="btn btn-ghost btn-small" type="submit">Retry</button>
                    </form>
                  ) : null}
                  {canRun && job.status !== "RUNNING" ? (
                    <form action={deleteJob}>
                      <input type="hidden" name="id" value={job.id} />
                      <ConfirmSubmit label="Delete" message="Remove this job from the queue?" />
                    </form>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-sm text-muted">The same worker runs from the terminal with npm run jobs.</p>
    </div>
  );
}
