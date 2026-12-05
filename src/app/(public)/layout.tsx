import { getActor } from "@/lib/actor";
import { PublicFooter, PublicHeader } from "@/components/public-chrome";

export const dynamic = "force-dynamic";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const actor = await getActor();
  return (
    <>
      <PublicHeader actor={actor} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <PublicFooter />
    </>
  );
}
