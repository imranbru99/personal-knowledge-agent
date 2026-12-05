import { prisma } from "../src/lib/prisma";
import { processPendingJobs } from "../src/lib/jobs";

async function main() {
  const result = await processPendingJobs();
  console.log(
    `Processed ${result.processed} job(s): ${result.done} done, ${result.failed} failed.`,
  );
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
