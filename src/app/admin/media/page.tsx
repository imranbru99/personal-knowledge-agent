import { hasPermission, requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { ActionForm } from "@/components/action-form";
import { Field, Forbidden, PageIntro, QueryBanner, TextArea } from "@/components/ui";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { one, type SearchParams } from "@/lib/query";
import { deleteMedia, saveMedia } from "@/server/admin-actions";

export default async function MediaPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const actor = await requireActor();
  if (!hasPermission(actor, "media.write")) return <Forbidden permission="media.write" />;
  const params = await searchParams;
  const editId = one(params, "edit");
  const assets = await prisma.mediaAsset.findMany({ orderBy: { createdAt: "desc" } });
  const editing = assets.find((asset) => asset.id === editId);
  return (
    <div className="grid gap-6">
      <PageIntro eyebrow="Site" title="Media" lede="Records point at a path or URL. Two workshop drawings live in /media." />
      <QueryBanner error={one(params, "error")} notice={one(params, "notice")} />
      <ul className="grid gap-3">
        {assets.map((asset) => (
          <li key={asset.id} className="card flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl">{asset.filename}</h2>
              <p className="text-sm text-muted">{asset.mimeType} · {asset.alt}</p>
              <a className="link text-sm" href={asset.url}>Open file</a>
            </div>
            <div className="flex gap-2">
              <a className="btn btn-ghost btn-small" href={`/admin/media?edit=${asset.id}`}>Edit</a>
              <form action={deleteMedia}>
                <input type="hidden" name="id" value={asset.id} />
                <ConfirmSubmit label="Delete" message="Delete this media record? The file on disk is left alone." />
              </form>
            </div>
          </li>
        ))}
      </ul>
      <section className="card max-w-xl">
        <h2 className="text-2xl">{editing ? "Edit media" : "New media record"}</h2>
        <div className="mt-4">
          <ActionForm action={saveMedia} submitLabel="Save media">
            {editing ? <input type="hidden" name="id" value={editing.id} /> : null}
            <Field name="filename" label="Filename" required defaultValue={editing?.filename ?? ""} />
            <Field name="mimeType" label="MIME type" required defaultValue={editing?.mimeType ?? "image/svg+xml"} />
            <Field name="url" label="URL" required defaultValue={editing?.url ?? "/media/"} />
            <TextArea name="alt" label="Alt text" rows={2} defaultValue={editing?.alt ?? ""} />
          </ActionForm>
        </div>
      </section>
    </div>
  );
}
