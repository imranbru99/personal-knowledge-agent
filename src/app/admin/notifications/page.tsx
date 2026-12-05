import { hasPermission, requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { ActionForm } from "@/components/action-form";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Checkbox, Field, Forbidden, PageIntro, QueryBanner, SelectField, TextArea } from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { one, type SearchParams } from "@/lib/query";
import { createNotification, deleteNotification, updateNotification } from "@/server/admin-actions";

export default async function NotificationsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const actor = await requireActor();
  if (!hasPermission(actor, "notifications.write")) return <Forbidden permission="notifications.write" />;
  const params = await searchParams;
  const editId = one(params, "edit");
  const [rows, users] = await Promise.all([
    prisma.notification.findMany({ include: { user: true }, orderBy: { createdAt: "desc" }, take: 80 }),
    prisma.user.findMany({ orderBy: { name: "asc" } }),
  ]);
  const editing = rows.find((row) => row.id === editId);
  return (
    <div className="grid gap-6">
      <PageIntro eyebrow="System" title="Notifications" lede="Each notice belongs to one person. “Everyone” writes one row per account." />
      <QueryBanner error={one(params, "error")} notice={one(params, "notice")} />
      <div className="table-wrap card">
        <table className="data">
          <thead><tr><th>Title</th><th>Person</th><th>Read</th><th>When</th><th></th></tr></thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>{row.title}</td>
                <td>{row.user.email}</td>
                <td>{row.read ? "Yes" : "No"}</td>
                <td>{formatDateTime(row.createdAt)}</td>
                <td className="flex gap-2">
                  <a className="btn btn-ghost btn-small" href={`/admin/notifications?edit=${row.id}`}>Edit</a>
                  <form action={deleteNotification}>
                    <input type="hidden" name="id" value={row.id} />
                    <ConfirmSubmit label="Delete" message="Delete this notification?" />
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card">
          <h2 className="text-2xl">Send</h2>
          <div className="mt-4">
            <ActionForm action={createNotification} submitLabel="Send notification">
              <SelectField idPrefix="send" name="userId" label="Recipient" options={[{ value: "", label: "Choose…" }, ...users.map((user) => ({ value: user.id, label: user.email }))]} />
              <Checkbox name="everyone" label="Send to every account instead" />
              <Field idPrefix="send" name="title" label="Title" required />
              <TextArea idPrefix="send" name="body" label="Message" required rows={4} />
            </ActionForm>
          </div>
        </section>
        {editing ? (
          <section className="card">
            <h2 className="text-2xl">Edit</h2>
            <div className="mt-4">
              <ActionForm action={updateNotification} submitLabel="Save notification">
                <input type="hidden" name="id" value={editing.id} />
                <Field idPrefix="edit" name="title" label="Title" required defaultValue={editing.title} />
                <TextArea idPrefix="edit" name="body" label="Message" required rows={4} defaultValue={editing.body} />
                <Checkbox name="read" label="Mark read" defaultChecked={editing.read} />
              </ActionForm>
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}
