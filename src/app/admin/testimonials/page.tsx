import { hasPermission, requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { ActionForm } from "@/components/action-form";
import { Checkbox, Field, Forbidden, PageIntro, QueryBanner, TextArea } from "@/components/ui";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { one, type SearchParams } from "@/lib/query";
import { deleteTestimonial, saveTestimonial } from "@/server/admin-actions";

export default async function TestimonialsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const actor = await requireActor();
  if (!hasPermission(actor, "testimonials.write")) return <Forbidden permission="testimonials.write" />;
  const params = await searchParams;
  const editId = one(params, "edit");
  const rows = await prisma.testimonial.findMany({ orderBy: { createdAt: "asc" } });
  const editing = rows.find((row) => row.id === editId);
  return (
    <div className="grid gap-6">
      <PageIntro eyebrow="Site" title="Testimonials" />
      <QueryBanner error={one(params, "error")} notice={one(params, "notice")} />
      <ul className="grid gap-3">
        {rows.map((row) => (
          <li key={row.id} className="card">
            <p>“{row.quote}”</p>
            <p className="mt-2 text-sm text-muted">{row.name}, {row.role} · {row.published ? "Published" : "Hidden"}</p>
            <div className="mt-3 flex gap-2">
              <a className="btn btn-ghost btn-small" href={`/admin/testimonials?edit=${row.id}`}>Edit</a>
              <form action={deleteTestimonial}>
                <input type="hidden" name="id" value={row.id} />
                <ConfirmSubmit label="Delete" message="Delete this testimonial?" />
              </form>
            </div>
          </li>
        ))}
      </ul>
      <section className="card max-w-xl">
        <h2 className="text-2xl">{editing ? "Edit testimonial" : "New testimonial"}</h2>
        <div className="mt-4">
          <ActionForm action={saveTestimonial} submitLabel={editing ? "Save testimonial" : "Create testimonial"}>
            {editing ? <input type="hidden" name="id" value={editing.id} /> : null}
            <Field name="name" label="Name" required defaultValue={editing?.name ?? ""} />
            <Field name="role" label="Role" required defaultValue={editing?.role ?? ""} />
            <TextArea name="quote" label="Quote" required rows={4} defaultValue={editing?.quote ?? ""} />
            <Checkbox name="published" label="Published" defaultChecked={editing ? editing.published : true} />
          </ActionForm>
        </div>
      </section>
    </div>
  );
}
