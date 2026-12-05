import { redirect } from "next/navigation";
import { hasPermission, requireActor } from "@/lib/actor";
import { AdminShell } from "@/components/admin-shell";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const actor = await requireActor();
  if (!hasPermission(actor, "admin.access")) redirect("/app");
  return (
    <main id="main" className="flex flex-1 flex-col">
      <AdminShell actor={actor}>{children}</AdminShell>
    </main>
  );
}
