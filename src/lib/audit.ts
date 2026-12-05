import { prisma } from "./prisma";

export async function audit(
  userId: string | null,
  action: string,
  entity: string,
  entityId?: string | null,
  meta?: string,
) {
  await prisma.auditLog.create({
    data: {
      userId,
      action,
      entity,
      entityId: entityId ?? null,
      meta: meta ?? "",
    },
  });
}
