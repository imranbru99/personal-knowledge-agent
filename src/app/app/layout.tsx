import { redirect } from "next/navigation";
import { hasPermission, requireActor } from "@/lib/actor";
import { AppShell } from "@/components/app-shell";

export const dynamic = "force-dynamic";

export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const actor = await requireActor();
  if (!hasPermission(actor, "app.access")) redirect("/");
  return (
    <main id="main" className="flex flex-1 flex-col">
      <AppShell actor={actor}>{children}</AppShell>
    </main>
  );
}
