import { prisma } from "./prisma";

export type JobRunResult = { processed: number; done: number; failed: number };

// MEMORY_INDEX payload: { "noteId": string }
// The worker stamps indexedAt. A future embedding step can replace the body of
// this branch and still receive the same job type from the existing screens.
export async function processPendingJobs(): Promise<JobRunResult> {
  const jobs = await prisma.job.findMany({
    where: { status: "PENDING" },
    orderBy: { createdAt: "asc" },
    take: 50,
  });

  let done = 0;
  let failed = 0;

  for (const job of jobs) {
    await prisma.job.update({
      where: { id: job.id },
      data: { status: "RUNNING", startedAt: new Date(), attempts: { increment: 1 } },
    });
    try {
      if (job.type !== "MEMORY_INDEX") {
        throw new Error(`Unknown job type ${job.type}`);
      }
      const payload = JSON.parse(job.payload) as { noteId?: string };
      if (!payload.noteId) throw new Error("MEMORY_INDEX payload is missing noteId");
      const note = await prisma.note.findUnique({ where: { id: payload.noteId } });
      if (!note) throw new Error("Note not found");
      await prisma.note.update({
        where: { id: note.id },
        data: { indexedAt: new Date() },
      });
      await prisma.job.update({
        where: { id: job.id },
        data: { status: "DONE", finishedAt: new Date(), lastError: "" },
      });
      done += 1;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Job failed";
      await prisma.job.update({
        where: { id: job.id },
        data: { status: "FAILED", finishedAt: new Date(), lastError: message },
      });
      failed += 1;
    }
  }

  return { processed: jobs.length, done, failed };
}

export async function enqueueMemoryIndex(noteId: string, userId: string) {
  const pending = await prisma.job.findMany({
    where: { type: "MEMORY_INDEX", status: { in: ["PENDING", "RUNNING"] } },
  });
  for (const job of pending) {
    try {
      const payload = JSON.parse(job.payload) as { noteId?: string };
      if (payload.noteId === noteId) return job;
    } catch {
      // A broken payload should not block a fresh job.
    }
  }
  return prisma.job.create({
    data: {
      type: "MEMORY_INDEX",
      payload: JSON.stringify({ noteId }),
      status: "PENDING",
      userId,
    },
  });
}
