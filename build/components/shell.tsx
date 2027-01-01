import type { ReactNode } from "react";
import { LogOut } from "lucide-react";
import { Logo } from "@/components/ui";
import { MobileMenu, NavLinks, type NavItem } from "@/components/nav";
import { signOut } from "@/features/auth/actions";

/** Cadre commun à l'espace membre et à l'administration. */
export function Shell({ groups, email, label, home, children }: { groups: { title?: string; items: NavItem[] }[]; email: string; label: string; home: string; children: ReactNode }) {
  const menu = (
    <>
      <nav aria-label={label} className="flex-1 space-y-6">
        {groups.map((g, i) => (
          <div key={g.title ?? i}>
            {g.title && <p className="mb-2 px-3 text-[13px] text-ink-3">{g.title}</p>}
            <NavLinks items={g.items} className="space-y-0.5" itemClass="flex min-h-11 items-center gap-3 rounded-xl px-3 text-[15px] text-ink-2 transition-colors hover:bg-ink/8 hover:text-ink [&_svg]:h-[18px] [&_svg]:w-[18px]" activeClass="bg-accent/15 text-ink! font-medium [&_svg]:text-accent" />
          </div>
        ))}
      </nav>
      <div className="mt-6 border-t border-line pt-4">
        <p className="truncate px-3 text-sm text-ink-3" title={email}>{email}</p>
        <form action={signOut}><button className="mt-1 flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-[15px] text-ink-2 hover:bg-ink/8 hover:text-ink"><LogOut size={18} aria-hidden />Se déconnecter</button></form>
      </div>
    </>
  );
  return (
    <div className="lg:grid lg:grid-cols-[264px_1fr]">
      <a href="#contenu" className="btn btn-primary fixed top-3 left-3 z-50 -translate-y-20 opacity-0 focus:translate-y-0 focus:opacity-100">Aller au contenu</a>
      <aside className="sticky top-0 hidden h-dvh flex-col overflow-y-auto border-r border-line bg-[#0a0e0c] p-5 lg:flex"><div className="mb-8 px-3 pt-2"><Logo href={home} /></div>{menu}</aside>
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-line bg-bg/85 px-5 backdrop-blur-lg lg:hidden"><Logo href={home} /><MobileMenu>{menu}</MobileMenu></header>
      <main id="contenu" className="mx-auto w-full max-w-[1180px] min-w-0 px-5 py-8 sm:px-8 lg:py-12">{children}</main>
    </div>
  );
}
