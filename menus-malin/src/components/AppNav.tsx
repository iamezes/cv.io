"use client";

import { BookOpen, CalendarDays, House, Refrigerator, ShoppingBasket, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/tableau-de-bord", label: "Accueil", icon: House },
  { href: "/planning", label: "Planning", icon: CalendarDays },
  { href: "/courses", label: "Courses", icon: ShoppingBasket },
  { href: "/placard", label: "Placard", icon: Refrigerator },
  { href: "/recettes", label: "Recettes", icon: BookOpen },
  { href: "/foyer", label: "Foyer", icon: Users },
];

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function DesktopNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Navigation principale" className="hidden md:block">
      <ul className="flex gap-1">
        {ITEMS.map((i) => {
          const active = isActive(pathname, i.href);
          return (
            <li key={i.href}>
              <Link
                href={i.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-semibold ${active ? "bg-brand-soft text-brand-strong" : "text-ink-soft hover:bg-sand"}`}
              >
                <i.icon className="h-4 w-4" aria-hidden="true" />
                {i.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function MobileNav() {
  const pathname = usePathname();
  const items = ITEMS.filter((i) => i.href !== "/recettes");
  return (
    <nav aria-label="Navigation principale" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <ul className="grid grid-cols-5">
        {items.map((i) => {
          const active = isActive(pathname, i.href);
          return (
            <li key={i.href}>
              <Link
                href={i.href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center gap-0.5 py-2.5 text-xs font-semibold ${active ? "text-brand" : "text-muted"}`}
              >
                <i.icon className="h-5 w-5" aria-hidden="true" />
                {i.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
