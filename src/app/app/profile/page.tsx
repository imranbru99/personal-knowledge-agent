import { requireActor } from "@/lib/actor";
import { ActionForm } from "@/components/action-form";
import { Field, PageIntro, QueryBanner, TextArea } from "@/components/ui";
import { one, type SearchParams } from "@/lib/query";
import { updateProfile } from "@/server/library-actions";

export default async function ProfilePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const actor = await requireActor();
  const params = await searchParams;
  return (
    <div className="grid max-w-xl gap-6">
      <PageIntro eyebrow="Profile" title="How you appear" lede="Email changes ask for your current password. Role changes are an admin’s job." />
      <QueryBanner error={one(params, "error")} notice={one(params, "notice")} />
      <ActionForm action={updateProfile} submitLabel="Save profile">
        <Field name="name" label="Name" required defaultValue={actor.name} />
        <Field name="email" label="Email" type="email" required defaultValue={actor.email} />
        <TextArea name="bio" label="Bio" rows={5} defaultValue={actor.bio} />
        <Field name="currentPassword" label="Current password" type="password" autoComplete="current-password" hint="Required only if you change the email." />
      </ActionForm>
      <p className="text-sm text-muted">Role: {actor.roleName}</p>
    </div>
  );
}
