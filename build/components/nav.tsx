"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { Menu, X } from "lucide-react";
import { cx } from "@/lib/utils";

export type NavItem = { href: string; label: string; icon?: ReactNode; exact?: boolean };

export function NavLinks({ items, className, itemClass, activeClass }: { items: NavItem[]; className?: string; itemClass: string; activeClass: string }) {
  const path = usePathname();
  return (
    <ul className={className}>
      {items.map(({ href, label, icon, exact }) => {
        const active = path === href || (!exact && path.startsWith(`${href}/`));
        return (
          <li key={href}>
            <Link href={href} aria-current={active ? "page" : undefined} className={cx(itemClass, active && activeClass)}>{icon}{label}</Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Tiroir de navigation mobile, fermé à chaque changement de page. */
export function MobileMenu({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const path = usePathname();
  useEffect(() => ref.current?.close(), [path]);
  return (
    <>
      <button type="button" aria-label="Ouvrir le menu" onClick={() => ref.current?.showModal()} className={cx("icon-btn", className)}><Menu size={22} /></button>
      <dialog ref={ref} aria-label="Menu" onClick={(e) => (e.target === ref.current || (e.target as HTMLElement).closest("a")) && ref.current?.close()} className="mr-0 h-dvh max-h-none w-[min(340px,88vw)] overflow-y-auto bg-surface p-0">
        <div className="flex min-h-full flex-col p-5">
          <button type="button" aria-label="Fermer le menu" onClick={() => ref.current?.close()} className="icon-btn self-end"><X size={22} /></button>
          {children}
        </div>
      </dialog>
    </>
  );
}
