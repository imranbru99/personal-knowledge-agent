import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Field Notes, Studio, and Practice. Create an account. There is no card form on this site.",
};

export default async function PricingPage() {
  const plans = await prisma.pricingPlan.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-14">
      <div className="max-w-2xl">
        <p className="eyebrow">Pricing</p>
        <h1 className="mt-2 text-5xl tracking-tight">Pay attention first. Payment can wait.</h1>
        <p className="mt-4 text-muted">
          These plans describe how a practice might grow. This installation does not charge a card. Every plan opens the same workspace so you can see the product.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {plans.map((plan) => (
          <article key={plan.id} className="card flex flex-col" style={plan.highlighted ? { borderColor: "var(--teal)" } : undefined}>
            <h2 className="text-3xl">{plan.name}</h2>
            <p className="mt-2 text-3xl">{plan.priceLabel}</p>
            <p className="mt-3 text-muted">{plan.description}</p>
            <ul className="mt-4 grid flex-1 gap-2 text-sm">
              {plan.features.split("\n").filter(Boolean).map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
            </ul>
            <Link className="btn btn-primary mt-6" href="/register">
              Create an account
            </Link>
          </article>
        ))}
      </div>
    </div>
  );
}
