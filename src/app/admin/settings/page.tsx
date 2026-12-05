import { hasPermission, requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { ActionForm } from "@/components/action-form";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Field, Forbidden, PageIntro, QueryBanner } from "@/components/ui";
import { PROTECTED_SETTINGS } from "@/lib/settings";
import { one, type SearchParams } from "@/lib/query";
import { deleteSetting, saveSetting } from "@/server/admin-actions";

export default async function SettingsAdminPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const actor = await requireActor();
  if (!hasPermission(actor, "settings.write")) return <Forbidden permission="settings.write" />;
  const params = await searchParams;
  const editKey = one(params, "edit");
  const settings = await prisma.setting.findMany({ orderBy: { key: "asc" } });
  const editing = settings.find((setting) => setting.key === editKey);
  return (
    <div className="grid gap-6">
      <PageIntro eyebrow="System" title="Settings" lede="recallEnabled turns ranked recall on or off. Search still lists matches when it is false. siteName, supportEmail, and recallEnabled can be edited, not deleted." />
      <QueryBanner error={one(params, "error")} notice={one(params, "notice")} />
      <div className="table-wrap card">
        <table className="data">
          <thead><tr><th>Key</th><th>Value</th><th></th></tr></thead>
          <tbody>
            {settings.map((setting) => (
              <tr key={setting.id}>
                <td>{setting.key}</td>
                <td className="max-w-md break-all">{setting.value}</td>
                <td className="flex gap-2">
                  <a className="btn btn-ghost btn-small" href={`/admin/settings?edit=${encodeURIComponent(setting.key)}`}>Edit</a>
                  {PROTECTED_SETTINGS.includes(setting.key as (typeof PROTECTED_SETTINGS)[number]) ? null : (
                    <form action={deleteSetting}>
                      <input type="hidden" name="key" value={setting.key} />
                      <ConfirmSubmit label="Delete" message={`Delete the setting ${setting.key}?`} />
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <section className="card max-w-xl">
        <h2 className="text-2xl">{editing ? `Edit ${editing.key}` : "Add or update a setting"}</h2>
        <div className="mt-4">
          <ActionForm action={saveSetting} submitLabel="Save setting">
            <Field name="key" label="Key" required defaultValue={editing?.key ?? ""} hint="recallEnabled accepts true or false." />
            <Field name="value" label="Value" required defaultValue={editing?.value ?? ""} />
          </ActionForm>
        </div>
      </section>
    </div>
  );
}
