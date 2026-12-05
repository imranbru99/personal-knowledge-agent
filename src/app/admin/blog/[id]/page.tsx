import { notFound } from "next/navigation";
import { hasPermission, requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { ActionForm } from "@/components/action-form";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Checkbox, Field, Forbidden, PageIntro, QueryBanner, TextArea } from "@/components/ui";
import { one, type SearchParams } from "@/lib/query";
import { deletePost, savePost } from "@/server/admin-actions";

type Params = Promise<{ id: string }>;

export default async function EditPostPage({ params, searchParams }: { params: Params; searchParams: Promise<SearchParams> }) {
  const actor = await requireActor();
  if (!hasPermission(actor, "blog.write")) return <Forbidden permission="blog.write" />;
  const { id } = await params;
  const query = await searchParams;
  const post = await prisma.blogPost.findUnique({ where: { id } });
  if (!post) notFound();
  return (
    <div className="grid max-w-3xl gap-6">
      <PageIntro eyebrow={post.published ? "Published" : "Draft"} title={post.title} />
      <QueryBanner error={one(query, "error")} notice={one(query, "notice")} />
      <ActionForm action={savePost} submitLabel="Save post">
        <input type="hidden" name="id" value={post.id} />
        <Field name="title" label="Title" required defaultValue={post.title} />
        <Field name="slug" label="Slug" defaultValue={post.slug} />
        <TextArea name="excerpt" label="Excerpt" required rows={3} defaultValue={post.excerpt} />
        <TextArea name="content" label="Content" required rows={14} defaultValue={post.content} />
        <Checkbox name="published" label="Published" defaultChecked={post.published} />
      </ActionForm>
      <form action={deletePost}>
        <input type="hidden" name="id" value={post.id} />
        <ConfirmSubmit label="Delete post" message="Delete this post?" />
      </form>
    </div>
  );
}
