import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { BarChart } from "@/components/charts";
import { PageIntro, QueryBanner } from "@/components/ui";
import { shortDate, startOfWeek } from "@/lib/format";
import { one, type SearchParams } from "@/lib/query";
import { recallEnabled } from "@/lib/settings";

export default async function AdminHome({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const weeks = Array.from({ length: 8 }, (_, index) => {
    const start = startOfWeek(new Date());
    start.setDate(start.getDate() - (7 - index) * 7);
    return start;
  });
  const since = weeks[0];
  const [notes, memories, users, jobs, flag] = await Promise.all([
    prisma.note.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true } }),
    prisma.memory.findMany({ select: { importance: true } }),
    prisma.user.count(),
    prisma.job.count({ where: { status: "PENDING" } }),
    recallEnabled(),
  ]);
  const notePoints = weeks.map((start) => {
    const end = new Date(start);
    end.setDate(end.getDate() + 7);
    return {
      label: shortDate(start),
      value: notes.filter((note) => note.createdAt >= start && note.createdAt < end).length,
    };
  });
  const memoryPoints = [1, 2, 3, 4, 5].map((importance) => ({
    label: String(importance),
    value: memories.filter((memory) => memory.importance === importance).length,
  }));

  return (
    <div className="grid gap-6">
      <PageIntro
        eyebrow="Admin"
        title="Workspace health"
        lede={`${users} people · ${jobs} jobs waiting · recall ${flag ? "on" : "off"}.`}
        actions={
          <>
            <Link className="btn btn-primary" href="/admin/jobs">Jobs</Link>
            <Link className="btn btn-ghost" href="/admin/export">Export notes</Link>
          </>
        }
      />
      <QueryBanner error={one(params, "error")} notice={one(params, "notice")} />
      <div className="grid gap-4 lg:grid-cols-2">
        <BarChart title="Notes created per week" description="Counts use the note’s created date, grouped Monday to Monday." points={notePoints} />
        <BarChart title="Memories by importance" description="Every memory in the workspace, from 1 to 5." points={memoryPoints} />
      </div>
    </div>
  );
}
