import { prisma } from "./prisma";
import { excerpt, keywordsOf } from "./text";

export type RecallHit = {
  kind: "note" | "memory";
  id: string;
  title: string;
  excerpt: string;
  score: number;
  hits: number;
  importance: number;
  agePenalty: number;
  when: Date;
  href: string;
  meta: string;
};

export function scoreRecord(text: string, keywords: string[], importance: number, when: Date) {
  const haystack = text.toLowerCase();
  const hits = keywords.reduce((count, word) => count + (haystack.includes(word) ? 1 : 0), 0);
  const days = Math.max(0, (Date.now() - when.getTime()) / 86_400_000);
  const agePenalty = Math.floor(days / 30);
  return { hits, agePenalty, score: hits * 10 + importance - agePenalty };
}

export async function recallForUser(userId: string, query: string) {
  const keywords = keywordsOf(query);
  if (keywords.length === 0) return { keywords, hits: [] as RecallHit[] };

  const noteOr = keywords.flatMap((word) => [
    { title: { contains: word } },
    { body: { contains: word } },
    { tags: { some: { tag: { name: { contains: word } } } } },
  ]);
  const memoryOr = keywords.flatMap((word) => [
    { title: { contains: word } },
    { content: { contains: word } },
    { source: { contains: word } },
  ]);

  const [notes, memories] = await Promise.all([
    prisma.note.findMany({
      where: { userId, OR: noteOr },
      include: { tags: { include: { tag: true } }, collection: true },
    }),
    prisma.memory.findMany({ where: { userId, OR: memoryOr } }),
  ]);

  const hits: RecallHit[] = [];

  for (const note of notes) {
    const tagText = note.tags.map((row) => row.tag.name).join(" ");
    const importance = note.pinned ? 4 : 2;
    const scored = scoreRecord(
      `${note.title}\n${note.body}\n${tagText}`,
      keywords,
      importance,
      note.updatedAt,
    );
    hits.push({
      kind: "note",
      id: note.id,
      title: note.title,
      excerpt: excerpt(note.body),
      ...scored,
      importance,
      when: note.updatedAt,
      href: `/app/notes/${note.id}`,
      meta: note.collection?.name ?? "No collection",
    });
  }

  for (const memory of memories) {
    const scored = scoreRecord(
      `${memory.title}\n${memory.content}\n${memory.source}`,
      keywords,
      memory.importance,
      memory.happenedOn,
    );
    hits.push({
      kind: "memory",
      id: memory.id,
      title: memory.title,
      excerpt: excerpt(memory.content),
      ...scored,
      importance: memory.importance,
      when: memory.happenedOn,
      href: `/app/memories/${memory.id}`,
      meta: memory.source || "Memory",
    });
  }

  hits.sort((a, b) => b.score - a.score || b.when.getTime() - a.when.getTime());
  return { keywords, hits };
}
