import { NextResponse } from "next/server";
import { getActor, hasPermission } from "@/lib/actor";
import { csvEscape } from "@/lib/csv";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.redirect(new URL("/login", request.url));
  if (!hasPermission(actor, "export.notes")) {
    return new NextResponse("Forbidden", { status: 403 });
  }
  const notes = await prisma.note.findMany({
    include: { collection: true, tags: { include: { tag: true } }, user: true },
    orderBy: { updatedAt: "desc" },
  });
  const header = ["id", "title", "body", "collection", "tags", "pinned", "indexedAt", "authorEmail", "createdAt", "updatedAt"];
  const lines = [header.join(",")];
  for (const note of notes) {
    lines.push(
      [
        note.id,
        note.title,
        note.body,
        note.collection?.name ?? "",
        note.tags.map((row) => row.tag.name).join("|"),
        note.pinned ? "true" : "false",
        note.indexedAt?.toISOString() ?? "",
        note.user.email,
        note.createdAt.toISOString(),
        note.updatedAt.toISOString(),
      ].map(csvEscape).join(","),
    );
  }
  return new NextResponse(lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="notes.csv"',
    },
  });
}
