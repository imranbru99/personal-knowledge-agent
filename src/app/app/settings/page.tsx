import { requireActor } from "@/lib/actor";
import { ActionForm } from "@/components/action-form";
import { Checkbox, Field, PageIntro, QueryBanner, SelectField } from "@/components/ui";
import { TIMEZONES } from "@/lib/site";
import { one, type SearchParams } from "@/lib/query";
import { changePassword, updatePreferences } from "@/server/library-actions";

export default async function SettingsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const actor = await requireActor();
  const params = await searchParams;
  return (
    <div className="grid max-w-xl gap-8">
      <PageIntro eyebrow="Settings" title="Workspace preferences" lede="Timezone is stored on your account. The digest toggle is saved and is not emailed." />
      <QueryBanner error={one(params, "error")} notice={one(params, "notice")} />
      <section className="card">
        <h2 className="text-2xl">Preferences</h2>
        <div className="mt-4">
          <ActionForm action={updatePreferences} submitLabel="Save preferences">
            <SelectField
              name="timezone"
              label="Timezone"
              defaultValue={actor.timezone}
              options={TIMEZONES.map((zone) => ({ value: zone, label: zone }))}
            />
            <Checkbox name="digestEnabled" label="Keep a weekly digest preference on this account" defaultChecked={actor.digestEnabled} />
          </ActionForm>
        </div>
      </section>
      <section className="card">
        <h2 className="text-2xl">Password</h2>
        <div className="mt-4">
          <ActionForm action={changePassword} submitLabel="Update password">
            <Field name="currentPassword" label="Current password" type="password" required autoComplete="current-password" />
            <Field name="nextPassword" label="New password" type="password" required autoComplete="new-password" hint="At least 8 characters." />
          </ActionForm>
        </div>
      </section>
    </div>
  );
}
