import { hasPermission, requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { ActionForm } from "@/components/action-form";
import { Checkbox, Field, Forbidden, PageIntro, QueryBanner, TextArea } from "@/components/ui";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { one, type SearchParams } from "@/lib/query";
import { deletePlan, savePlan } from "@/server/admin-actions";

export default async function PricingAdminPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const actor = await requireActor();
  if (!hasPermission(actor, "pricing.write")) return <Forbidden permission="pricing.write" />;
  const params = await searchParams;
  const editId = one(params, "edit");
  const plans = await prisma.pricingPlan.findMany({ orderBy: { sortOrder: "asc" } });
  const editing = plans.find((plan) => plan.id === editId);
  return (
    <div className="grid gap-6">
      <PageIntro eyebrow="Site" title="Pricing" lede="One feature per line. The public buttons create an account. They do not charge a card." />
      <QueryBanner error={one(params, "error")} notice={one(params, "notice")} />
      <ul className="grid gap-3">
        {plans.map((plan) => (
          <li key={plan.id} className="card flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-2xl">{plan.name} · {plan.priceLabel}</h2>
              <p className="text-sm text-muted">{plan.description}</p>
            </div>
            <div className="flex gap-2">
              <a className="btn btn-ghost btn-small" href={`/admin/pricing?edit=${plan.id}`}>Edit</a>
              <form action={deletePlan}>
                <input type="hidden" name="id" value={plan.id} />
                <ConfirmSubmit label="Delete" message={`Delete the ${plan.name} plan?`} />
              </form>
            </div>
          </li>
        ))}
      </ul>
      <section className="card max-w-xl">
        <h2 className="text-2xl">{editing ? `Edit ${editing.name}` : "New plan"}</h2>
        <div className="mt-4">
          <ActionForm action={savePlan} submitLabel="Save plan">
            {editing ? <input type="hidden" name="id" value={editing.id} /> : null}
            <Field name="name" label="Name" required defaultValue={editing?.name ?? ""} />
            <Field name="priceLabel" label="Price label" required defaultValue={editing?.priceLabel ?? ""} hint="Example: $0" />
            <TextArea name="description" label="Description" required rows={3} defaultValue={editing?.description ?? ""} />
            <TextArea name="features" label="Features" required rows={5} defaultValue={editing?.features ?? ""} hint="One feature per line." />
            <Field name="sortOrder" label="Sort order" defaultValue={editing ? String(editing.sortOrder) : "0"} />
            <Checkbox name="highlighted" label="Highlight on the pricing page" defaultChecked={editing?.highlighted ?? false} />
          </ActionForm>
        </div>
      </section>
    </div>
  );
}
