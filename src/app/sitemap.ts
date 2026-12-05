import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { siteUrl } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const paths = ["", "/about", "/features", "/pricing", "/blog", "/contact", "/privacy", "/terms", "/login", "/register"];
  const entries: MetadataRoute.Sitemap = paths.map((path) => ({
    url: path ? `${base}${path}` : base,
    lastModified: new Date(),
  }));
  try {
    const posts = await prisma.blogPost.findMany({
      where: { published: true },
      select: { slug: true, updatedAt: true },
    });
    for (const post of posts) {
      entries.push({ url: `${base}/blog/${post.slug}`, lastModified: post.updatedAt });
    }
  } catch {
    // A bare build can run before the database file exists.
  }
  return entries;
}
