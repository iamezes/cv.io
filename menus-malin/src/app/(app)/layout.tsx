import Link from "next/link";
import type { ReactNode } from "react";
import { DesktopNav, MobileNav } from "@/components/AppNav";
import { Logo } from "@/components/Logo";
import { UserMenu } from "@/components/UserMenu";
import { getDb } from "@/db";
import { getEntitlements } from "@/lib/server/services/entitlements";
import { getHousehold } from "@/lib/server/services/households";
import { getHouseholdCtx, requireUser } from "@/lib/server/session";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  const ctx = await getHouseholdCtx();
  const [household, ent] = ctx ? await Promise.all([getHousehold(ctx), getEntitlements(getDb(), ctx.householdId)]) : [null, null];

  return (
    <div className="min-h-dvh pb-24 md:pb-10">
      <header className="sticky top-0 z-30 border-b border-line bg-cream/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <Link href={ctx ? "/tableau-de-bord" : "/bienvenue"} className="flex items-center gap-2 font-extrabold" aria-label="Menus Malin, tableau de bord">
            <Logo />
            <span className="hidden sm:inline">Menus Malin</span>
            {household ? <span className="max-w-40 truncate rounded-full bg-sand px-2.5 py-0.5 text-sm font-semibold text-ink-soft">{household.name}</span> : null}
          </Link>
          {ctx ? <DesktopNav /> : null}
          <UserMenu name={user.name} isAdmin={user.isAdmin} premium={Boolean(ent?.premium)} />
        </div>
      </header>
      <main id="contenu" className="mx-auto max-w-6xl px-4 py-6">
        {children}
      </main>
      {ctx ? <MobileNav /> : null}
    </div>
  );
}
