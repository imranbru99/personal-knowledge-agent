import Link from "next/link";
import { requireActor } from "@/lib/actor";
import { recallForUser } from "@/lib/recall";
import { recallEnabled } from "@/lib/settings";
import { PageIntro, QueryBanner } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { one, type SearchParams } from "@/lib/query";
import { saveRecall } from "@/server/library-actions";

export default async function SearchPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const actor = await requireActor();
  const params = await searchParams;
  const q = one(params, "q");
  const enabled = await recallEnabled();
  const result = q ? await recallForUser(actor.id, q) : { keywords: [], hits: [] };
  const hits = enabled ? result.hits : [...result.hits].sort((a, b) => b.when.getTime() - a.when.getTime());

  return (
    <div className="grid gap-6">
      <PageIntro
        eyebrow="Search"
        title="Find it the way you remember it"
        lede="Notes are matched on title, body, and tags. Memories are matched on title, content, and source."
      />
      <QueryBanner error={one(params, "error")} notice={one(params, "notice")} />
      <form className="card flex flex-wrap items-end gap-3" action="/app/search">
        <label className="grid flex-1 gap-1 text-sm font-semibold" htmlFor="search-q">
          Query
          <input id="search-q" className="field" name="q" defaultValue={q} />
        </label>
        <button className="btn btn-primary" type="submit">Search</button>
      </form>
      <p className="text-sm text-muted">
        {enabled
          ? "Score = keyword hits × 10 + importance − age penalty. Age penalty is one point per 30 days. Notes use importance 2, or 4 when pinned. Memories use the importance you set. Note recency uses the last edit. Memory recency uses the day it happened."
          : "Recall is turned off for this workspace. Matches are listed by date, without a score. An admin can turn recallEnabled back on."}
      </p>
      {q && result.keywords.length === 0 ? <p role="status">Use at least one word of two letters or more.</p> : null}
      {q && result.keywords.length > 0 && hits.length === 0 ? <p role="status">Nothing in your library matched those words.</p> : null}
      {hits.length > 0 ? (
        <section className="grid gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl">{enabled ? "Ranked recall" : "Matches"}</h2>
            {enabled ? (
              <form action={saveRecall}>
                <input type="hidden" name="query" value={q} />
                <button className="btn btn-ghost" type="submit">Save this recall</button>
              </form>
            ) : null}
          </div>
          <ol className="grid gap-3">
            {hits.map((hit, index) => (
              <li key={`${hit.kind}-${hit.id}`} className="card">
                <p className="text-sm text-muted">{index + 1}. {hit.kind === "note" ? "Note" : "Memory"} · {hit.meta}</p>
                <h3 className="text-2xl"><Link className="no-underline" href={hit.href}>{hit.title}</Link></h3>
                <p className="mt-2 text-muted">{hit.excerpt}</p>
                {enabled ? (
                  <p className="mt-2 text-sm">
                    Score {hit.score} · {hit.hits} keyword {hit.hits === 1 ? "hit" : "hits"} · importance {hit.importance} · age penalty {hit.agePenalty} · {formatDate(hit.when)}
                  </p>
                ) : (
                  <p className="mt-2 text-sm text-muted">{formatDate(hit.when)}</p>
                )}
              </li>
            ))}
          </ol>
        </section>
      ) : null}
    </div>
  );
}
