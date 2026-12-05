import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Prose } from "@/components/prose";
import { formatDate } from "@/lib/format";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const post = await prisma.blogPost.findFirst({ where: { slug, published: true } });
  if (!post) return { title: "Post" };
  return { title: post.title, description: post.excerpt };
}

export default async function BlogPostPage({ params }: { params: Params }) {
  const { slug } = await params;
  const post = await prisma.blogPost.findFirst({
    where: { slug, published: true },
    include: { author: true },
  });
  if (!post) notFound();
  return (
    <article className="mx-auto grid max-w-3xl gap-4 px-4 py-14">
      <p className="eyebrow">{post.publishedAt ? formatDate(post.publishedAt) : "Journal"}</p>
      <h1 className="text-5xl tracking-tight">{post.title}</h1>
      <p className="text-muted">
        {post.author ? post.author.name : "Memory Agent"}
      </p>
      <Prose text={post.content} />
    </article>
  );
}
