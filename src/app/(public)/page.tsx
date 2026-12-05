import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Keep the context you would otherwise lose",
  description:
    "Memory Agent is a personal knowledge base for notes, collections, and memories, with search you can save and rank.",
};

export default async function HomePage() {
  const [plans, testimonials, posts] = await Promise.all([
    prisma.pricingPlan.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.testimonial.findMany({ where: { published: true }, orderBy: { createdAt: "asc" } }),
    prisma.blogPost.findMany({
      where: { published: true },
      orderBy: { publishedAt: "desc" },
      take: 2,
    }),
  ]);

  return (
    <div className="mx-auto grid max-w-6xl gap-16 px-4 py-14">
      <section className="grid items-end gap-10 md:grid-cols-[1.3fr_0.7fr]">
        <div>
          <p className="eyebrow">Personal knowledge</p>
          <h1 className="mt-3 max-w-3xl text-5xl leading-tight tracking-tight md:text-6xl">
            Keep the context you would otherwise lose.
          </h1>
          <p className="mt-5 max-w-2xl text-lg text-muted">
            Notes, collections, and memories in one quiet place. Search them the way you remember them:
            by the words that mattered, and by how recently they happened.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link className="btn btn-primary" href="/register">
              Start a library
            </Link>
            <Link className="btn btn-ghost" href="/features">
              See how recall works
            </Link>
          </div>
        </div>
        <aside className="card">
          <p className="eyebrow">A recall, in plain arithmetic</p>
          <p className="mt-3 text-sm text-muted">Example query: yellow card</p>
          <p className="mt-4 text-2xl">Dispatch handoff, as it actually works</p>
          <p className="mt-2 text-sm text-muted">Note · Northwind Logistics · pinned</p>
          <dl className="mt-4 grid grid-cols-3 gap-2 text-sm">
            <div>
              <dt className="text-muted">Hits</dt>
              <dd className="text-xl">2 × 10</dd>
            </div>
            <div>
              <dt className="text-muted">Importance</dt>
              <dd className="text-xl">+4</dd>
            </div>
            <div>
              <dt className="text-muted">Age</dt>
              <dd className="text-xl">−0</dd>
            </div>
          </dl>
          <p className="mt-4 text-sm">Score 24. Keyword hits weigh the most. Recency keeps last month from burying last year.</p>
        </aside>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {[
          ["Notes", "Write the handoff, the fee, the open question. Pin what you will need on Monday."],
          ["Memories", "Keep the moment itself: who said it, when it happened, and how much it mattered."],
          ["Recall", "Save a search. The ranked list is keyword overlap, importance, and an age penalty."],
        ].map(([title, body]) => (
          <article key={title} className="card">
            <h2 className="text-2xl">{title}</h2>
            <p className="mt-2 text-muted">{body}</p>
          </article>
        ))}
      </section>

      <section>
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow">From the practice</p>
            <h2 className="mt-2 text-4xl">What people keep coming back to</h2>
          </div>
          <Link className="link" href="/blog">
            All writing
          </Link>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {posts.map((post) => (
            <article key={post.id} className="card">
              <h3 className="text-2xl">
                <Link className="no-underline" href={`/blog/${post.slug}`}>
                  {post.title}
                </Link>
              </h3>
              <p className="mt-2 text-muted">{post.excerpt}</p>
            </article>
          ))}
        </div>
      </section>

      <section>
        <p className="eyebrow">Plans</p>
        <h2 className="mt-2 text-4xl">Start with the notes. Grow the practice later.</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {plans.map((plan) => (
            <article key={plan.id} className="card" style={plan.highlighted ? { borderColor: "var(--teal)" } : undefined}>
              <h3 className="text-2xl">{plan.name}</h3>
              <p className="mt-1 text-3xl">{plan.priceLabel}</p>
              <p className="mt-2 text-sm text-muted">{plan.description}</p>
              <Link className="btn btn-primary mt-4" href="/register">
                Create an account
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {testimonials.map((item) => (
          <figure key={item.id} className="card">
            <blockquote className="text-lg">“{item.quote}”</blockquote>
            <figcaption className="mt-4 text-sm text-muted">
              {item.name}, {item.role}
            </figcaption>
          </figure>
        ))}
      </section>
    </div>
  );
}
