import { hasPermission, requireActor } from "@/lib/actor";
import { ActionForm } from "@/components/action-form";
import { Checkbox, Field, Forbidden, PageIntro, TextArea } from "@/components/ui";
import { savePost } from "@/server/admin-actions";

export default async function NewPostPage() {
  const actor = await requireActor();
  if (!hasPermission(actor, "blog.write")) return <Forbidden permission="blog.write" />;
  return (
    <div className="grid max-w-3xl gap-6">
      <PageIntro eyebrow="Blog" title="New post" lede="Separate paragraphs with a blank line. Start a block with ## for a heading." />
      <ActionForm action={savePost} submitLabel="Save post">
        <Field name="title" label="Title" required />
        <Field name="slug" label="Slug" hint="Leave blank to build one from the title." />
        <TextArea name="excerpt" label="Excerpt" required rows={3} />
        <TextArea name="content" label="Content" required rows={14} />
        <Checkbox name="published" label="Published" />
      </ActionForm>
    </div>
  );
}
