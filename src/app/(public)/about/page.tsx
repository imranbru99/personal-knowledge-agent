import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About",
  description: "Memory Agent is a personal memory system for people whose work lives in conversations.",
};

export default function AboutPage() {
  return (
    <article className="mx-auto grid max-w-3xl gap-6 px-4 py-14">
      <p className="eyebrow">About</p>
      <h1 className="text-5xl tracking-tight">A desk for what you meant to remember.</h1>
      <p className="text-lg text-muted">
        Memory Agent is for consultants, coaches, and anyone who thinks in rooms and then has to reconstruct the room later. It keeps notes, collections, tags, and memories, and it can rank a search by the words that overlap and by how recently the moment happened.
      </p>
      <h2 className="text-3xl">The sample library</h2>
      <p>
        The seeded workspace belongs to Mara Ellison, a fictional operations consultant in Portland. Her notes follow two retainers: Northwind Logistics, a regional freight company, and Harbor & Pine Studio, a small architecture practice. Lena Cho administers the workspace. Owen Briggs, on staff, looks after how collections are named. Nothing in that library is a client of a real firm.
      </p>
      <h2 className="text-3xl">What it refuses to pretend</h2>
      <p>
        Search is SQLite text matching across titles, bodies, and tags. It is not a semantic embedding search. A job called MEMORY_INDEX marks a note as indexed so a future embedding step can plug into the same queue without changing the screens you already use.
      </p>
      <p>
        Accounts are people with roles. Permissions live in the database. Staff can tend the library and the site. They cannot change roles or delete users.
      </p>
    </article>
  );
}
