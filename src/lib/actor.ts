import { redirect } from "next/navigation";
import { prisma } from "./prisma";
import { getSession } from "./session";
import type { PermissionKey } from "./permissions";

export type Actor = {
  id: string;
  email: string;
  name: string;
  roleId: string;
  roleName: string;
  permissions: Set<string>;
  bio: string;
  timezone: string;
  digestEnabled: boolean;
};

export async function getActor(): Promise<Actor | null> {
  const session = await getSession();
  if (!session) return null;
  const user = await prisma.user.findUnique({
    where: { id: session.sub },
    include: {
      role: { include: { permissions: { include: { permission: true } } } },
    },
  });
  if (!user) return null;
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    roleId: user.roleId,
    roleName: user.role.name,
    permissions: new Set(user.role.permissions.map((row) => row.permission.key)),
    bio: user.bio,
    timezone: user.timezone,
    digestEnabled: user.digestEnabled,
  };
}

export function hasPermission(actor: Actor, key: PermissionKey | string) {
  return actor.permissions.has(key);
}

export async function requireActor() {
  const actor = await getActor();
  if (!actor) redirect("/login");
  return actor;
}

export async function requirePermission(key: PermissionKey, returnPath = "/admin") {
  const actor = await requireActor();
  if (!hasPermission(actor, key)) {
    const join = returnPath.includes("?") ? "&" : "?";
    redirect(
      `${returnPath}${join}error=${encodeURIComponent("You do not have permission to do that.")}`,
    );
  }
  return actor;
}
