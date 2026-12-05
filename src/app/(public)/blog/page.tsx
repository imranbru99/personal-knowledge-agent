import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = {
  title: "Blog",
  description: "Notes on keeping a consulting practice from leaking context.",
};

export default async function BlogPage() {
  const posts = await prisma.blogPost.findMany({
    where: { published: true },
    orderBy: { publishedAt: "desc" },
  });
  return (
    <div className="mx-auto grid max-w-3xl gap-6 px-4 py-14">
      <div>
        <p className="eyebrow">Journal</p>
        <h1 className="mt-2 text-5xl tracking-tight">Writing from the practice</h1>
      </div>
      {posts.length === 0 ? (
        <p className="text-muted">No published posts yet.</p>
      ) : (
        posts.map((post) => (
          <article key={post.id} className="card">
            <p className="text-sm text-muted">{post.publishedAt ? formatDate(post.publishedAt) : "Draft"}</p>
            <h2 className="mt-2 text-3xl">
              <Link className="no-underline" href={`/blog/${post.slug}`}>
                {post.title}
              </Link>
            </h2>
            <p className="mt-2 text-muted">{post.excerpt}</p>
          </article>
        ))
      )}
    </div>
  );
}
