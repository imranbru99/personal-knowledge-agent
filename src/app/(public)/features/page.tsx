import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Features",
  description: "Notes, memories, collections, ranked recall, and a job queue ready for later embeddings.",
};

const features = [
  {
    title: "Notes with a place to live",
    body: "Each note has a title, a body, optional collection, tags, and a pin. Pins surface on the dashboard. Tags are shared words, so a later search for “handoff” can find every note that used it.",
  },
  {
    title: "Memories with a date and a weight",
    body: "A memory is the moment, not the write-up. You record when it happened, where it came from, and an importance from 1 to 5. Importance is part of the recall score.",
  },
  {
    title: "Search, then recall",
    body: "Search matches notes and memories with SQLite LIKE. Recall ranks those matches: keyword hits times 10, plus importance, minus one point for every 30 days of age. Saving the search writes a RecallQuery.",
  },
  {
    title: "A queue, not a promise of magic",
    body: "Queue a MEMORY_INDEX job from a note. The worker sets indexedAt. That stamp is the contract a later embedding step can honor. Run it with npm run jobs, or from the admin jobs screen.",
  },
  {
    title: "Roles that mean something",
    body: "Admin, staff, and personal accounts are permissions in the database, checked again on every change. The feature flag recallEnabled turns the ranked list on or off without hiding ordinary search.",
  },
];

export default function FeaturesPage() {
  return (
    <div className="mx-auto grid max-w-3xl gap-8 px-4 py-14">
      <div>
        <p className="eyebrow">Features</p>
        <h1 className="mt-2 text-5xl tracking-tight">The whole loop, from note to recall.</h1>
        <p className="mt-4 text-muted">
          Nothing here calls a paid API. The database is SQLite. Ranking is arithmetic you can read on the search page.
        </p>
      </div>
      {features.map((feature) => (
        <section key={feature.title} className="card">
          <h2 className="text-2xl">{feature.title}</h2>
          <p className="mt-2 text-muted">{feature.body}</p>
        </section>
      ))}
      <Link className="btn btn-primary w-fit" href="/pricing">
        See plans
      </Link>
    </div>
  );
}
