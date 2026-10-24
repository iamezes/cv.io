"use client";

import { ChevronDown, CreditCard, LogOut, Shield, Tag, User } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { logoutAction } from "@/app/(auth)/actions";

export function UserMenu({ name, isAdmin, premium }: { name: string; isAdmin: boolean; premium: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("click", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("click", close);
      document.removeEventListener("keydown", esc);
    };
  }, []);
  return (
    <div className="relative" ref={ref}>
      <button type="button" className="btn-ghost btn-sm" aria-expanded={open} aria-haspopup="true" onClick={() => setOpen((o) => !o)}>
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-soft text-sm font-bold text-brand-strong" aria-hidden="true">
          {name.slice(0, 1).toUpperCase()}
        </span>
        <span className="hidden sm:inline">{name}</span>
        {premium ? <span className="badge bg-honey-soft text-honey">Premium</span> : null}
        <ChevronDown className="h-4 w-4" aria-hidden="true" />
        <span className="sr-only">Menu du compte</span>
      </button>
      {open ? (
        <div className="absolute right-0 z-50 mt-2 w-56 rounded-2xl border border-line bg-white p-1.5 shadow-lg">
          <Link href="/compte" className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm hover:bg-sand" onClick={() => setOpen(false)}>
            <User className="h-4 w-4" aria-hidden="true" /> Mon compte
          </Link>
          <Link href="/prix" className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm hover:bg-sand" onClick={() => setOpen(false)}>
            <Tag className="h-4 w-4" aria-hidden="true" /> Mes prix
          </Link>
          <Link href="/abonnement" className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm hover:bg-sand" onClick={() => setOpen(false)}>
            <CreditCard className="h-4 w-4" aria-hidden="true" /> Abonnement
          </Link>
          {isAdmin ? (
            <Link href="/admin" className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm hover:bg-sand" onClick={() => setOpen(false)}>
              <Shield className="h-4 w-4" aria-hidden="true" /> Administration
            </Link>
          ) : null}
          <form action={logoutAction}>
            <button type="submit" className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm text-danger hover:bg-danger-soft">
              <LogOut className="h-4 w-4" aria-hidden="true" /> Se déconnecter
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}
