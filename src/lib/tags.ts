import { prisma } from "./prisma";

export async function syncNoteTags(noteId: string, names: string[]) {
  await prisma.noteTag.deleteMany({ where: { noteId } });
  for (const name of names) {
    const tag = await prisma.tag.upsert({
      where: { name },
      update: {},
      create: { name },
    });
    await prisma.noteTag.create({ data: { noteId, tagId: tag.id } });
  }
}
