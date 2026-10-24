import Link from "next/link";
import type { ReactNode } from "react";
import { formatEuros } from "@/lib/domain/basket";

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
        {subtitle ? <p className="mt-1 text-ink-soft">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </header>
  );
}

export function EmptyState({ icon, title, children, action }: { icon: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-3 px-6 py-10 text-center">
      <div className="text-4xl" aria-hidden="true">
        {icon}
      </div>
      <h2 className="text-lg font-bold">{title}</h2>
      {children ? <div className="max-w-md text-ink-soft">{children}</div> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

export function Money({ cents, className }: { cents: number; className?: string }) {
  return <span className={`tabular-nums ${className ?? ""}`}>{formatEuros(cents)}</span>;
}

/** Montant estimé : toujours signalé comme tel tant qu'aucune source de prix fiable n'est branchée. */
export function Estimate({ cents, className }: { cents: number; className?: string }) {
  return (
    <span className={className}>
      <span className="tabular-nums">≈ {formatEuros(cents)}</span>
      <span className="sr-only"> (estimation)</span>
    </span>
  );
}

export function Notice({ tone = "info", title, children }: { tone?: "info" | "warning" | "danger" | "success"; title?: string; children: ReactNode }) {
  const styles = {
    info: "border-line bg-sand text-ink",
    warning: "border-honey/30 bg-honey-soft text-ink",
    danger: "border-danger/30 bg-danger-soft text-ink",
    success: "border-herb/30 bg-herb-soft text-ink",
  }[tone];
  return (
    <div className={`rounded-2xl border px-4 py-3 text-sm ${styles}`} role={tone === "danger" ? "alert" : undefined}>
      {title ? <p className="mb-0.5 font-bold">{title}</p> : null}
      <div className="text-ink-soft [&_a]:font-semibold [&_a]:text-brand [&_a]:underline">{children}</div>
    </div>
  );
}

export function Badge({ tone = "neutral", children }: { tone?: "neutral" | "brand" | "herb" | "honey" | "danger"; children: ReactNode }) {
  const styles = {
    neutral: "bg-sand text-ink-soft",
    brand: "bg-brand-soft text-brand-strong",
    herb: "bg-herb-soft text-herb",
    honey: "bg-honey-soft text-honey",
    danger: "bg-danger-soft text-danger",
  }[tone];
  return <span className={`badge ${styles}`}>{children}</span>;
}

export function PremiumLink({ children = "Passer à Premium" }: { children?: ReactNode }) {
  return (
    <Link href="/abonnement" className="font-semibold text-brand underline">
      {children}
    </Link>
  );
}

export const PRICE_DISCLAIMER =
  "Prix estimés à partir de moyennes indicatives, sans relevé en temps réel. Modifiez-les pour refléter votre magasin.";
