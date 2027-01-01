import Link from "next/link";
import { Logo } from "@/components/ui";
import { MobileMenu, NavLinks } from "@/components/nav";
import { getUser } from "@/services/auth";
import { getSettings } from "@/services/content";

const nav = [
  { href: "/methode", label: "Méthode" },
  { href: "/formations", label: "Formations" },
  { href: "/ressources", label: "Ressources" },
  { href: "/tarifs", label: "Tarifs" },
  { href: "/faq", label: "Questions" },
];
const legal = [
  { href: "/cgv", label: "Conditions générales de vente" },
  { href: "/mentions-legales", label: "Mentions légales" },
  { href: "/confidentialite", label: "Politique de confidentialité" },
  { href: "/cookies", label: "Cookies" },
  { href: "/credits", label: "Crédits photos" },
];

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const [user, settings] = await Promise.all([getUser(), getSettings()]);
  const account = user
    ? [{ href: "/espace", label: "Mon espace" }]
    : [{ href: "/connexion", label: "Se connecter" }, { href: "/inscription", label: "Créer un compte" }];

  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <a href="#contenu" className="btn btn-primary fixed top-3 left-3 z-50 -translate-y-20 opacity-0 focus:translate-y-0 focus:opacity-100">Aller au contenu</a>
      <header className="sticky top-3.5 z-40 mx-auto w-[min(1040px,calc(100%-24px))]">
        <div className="flex h-[58px] items-center justify-between gap-3 rounded-full border border-white/10 bg-[#0a0f0c]/75 bg-[linear-gradient(135deg,#ffffff13,#22d96e0a_52%,#ffffff0b)] pr-2 pl-5 shadow-[0_16px_34px_-14px_#000a,inset_0_1px_0_#ffffff29] backdrop-blur-xl">
          <Logo />
          <nav aria-label="Navigation principale" className="hidden lg:block">
            <NavLinks items={nav} className="flex" itemClass="rounded-full px-4 py-2.5 text-[15px] text-ink/85 transition-colors hover:text-ink" activeClass="text-accent-soft!" />
          </nav>
          <div className="flex items-center gap-1">
            {user ? (
              <Link href="/espace" className="btn btn-ghost btn-sm min-h-[42px]">Mon espace</Link>
            ) : (
              <>
                <Link href="/connexion" className="hidden px-3 py-2 text-[15px] text-ink/85 hover:text-ink sm:block">Se connecter</Link>
                <Link href="/inscription" className="btn btn-ghost btn-sm min-h-[42px]">Créer mon compte</Link>
              </>
            )}
            <MobileMenu className="lg:hidden">
              <nav aria-label="Navigation mobile" className="mt-4">
                <NavLinks items={[...nav, ...account]} itemClass="block rounded-2xl px-4 py-3.5 text-lg font-medium" activeClass="bg-accent/15 text-accent-soft" />
              </nav>
            </MobileMenu>
          </div>
        </div>
      </header>
      <main id="contenu" className="flex-1">{children}</main>
      <footer className="mt-28 border-t border-line pt-20">
        <div className="wrap grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
          <div>
            <Logo />
            <p className="mt-4 text-[15px] text-ink-2">{settings.tagline}</p>
          </div>
          <FooterList title="BUILD" items={nav} />
          <FooterList title="Compte" items={[...account, ...(settings.contact_email ? [{ href: `mailto:${settings.contact_email}`, label: "Nous écrire" }] : [])]} />
          <FooterList title="Informations légales" items={legal} />
        </div>
        <div className="wrap mt-16 flex flex-wrap justify-between gap-3 border-t border-line pt-6 text-sm text-ink-3">
          <p>© {new Date().getFullYear()} BUILD</p>
          <p>Paiement sécurisé par Stripe</p>
        </div>
        <p aria-hidden className="mt-8 h-[19vw] overflow-hidden bg-linear-to-b from-ink/12 to-transparent bg-clip-text text-center font-display text-[25vw] leading-[.95] font-bold tracking-tighter text-transparent select-none">BUILD</p>
      </footer>
    </div>
  );
}

function FooterList({ title, items }: { title: string; items: { href: string; label: string }[] }) {
  return (
    <nav aria-label={title}>
      <p className="text-sm font-medium text-ink-3">{title}</p>
      <ul className="mt-3 space-y-1">
        {items.map((i) => <li key={i.href}><Link href={i.href} className="inline-block py-1.5 text-[15px] text-ink-2 hover:text-ink">{i.label}</Link></li>)}
      </ul>
    </nav>
  );
}
