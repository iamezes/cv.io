import Link from "next/link";
import type { ReactNode } from "react";
import { cx, percent } from "@/lib/utils";

export function Progress({ done, total, label }: { done: number; total: number; label: string }) {
  const value = percent(done, total);
  return (
    <div className="flex items-center gap-3">
      <div role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} className="h-2 flex-1 overflow-hidden rounded-full bg-ink/10">
        <div className="h-full rounded-full bg-accent transition-[width] duration-500" style={{ width: `${value}%` }} />
      </div>
      <span className="w-11 text-right text-sm tabular-nums text-ink-2">{value} %</span>
    </div>
  );
}

export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: { href: string; label: string } }) {
  return (
    <div className="card px-6 py-12 text-center">
      <p className="title-sm">{title}</p>
      {children && <div className="mx-auto mt-2 max-w-md text-ink-2">{children}</div>}
      {action && <Link href={action.href} className="btn btn-ghost mt-6">{action.label}</Link>}
    </div>
  );
}

export function PageHeader({ title, children, actions }: { title: string; children?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="title-md">{title}</h1>
        {children && <div className="mt-2 max-w-2xl text-ink-2">{children}</div>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "success" | "error"; children: ReactNode }) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cx(
        "rounded-2xl px-4 py-3 text-[15px]",
        tone === "error" && "bg-danger/10 text-danger",
        tone === "success" && "bg-accent/15 text-accent-soft",
        tone === "info" && "bg-ink/10 text-ink-2",
      )}
    >
      {children}
    </div>
  );
}

export function Accordion({ title, children, open }: { title: string; children: ReactNode; open?: boolean }) {
  return (
    <details open={open} className="group card rounded-[22px]!">
      <summary className="flex list-none items-center justify-between gap-4 rounded-[22px] px-6 py-5 font-semibold [&::-webkit-details-marker]:hidden">
        {title}
        <svg aria-hidden width="18" height="18" viewBox="0 0 18 18" stroke="currentColor" strokeWidth="1.6" className="flex-none text-ink-2 transition-transform group-open:rotate-45">
          <path d="M9 3v12M3 9h12" />
        </svg>
      </summary>
      <div className="px-6 pb-6">{children}</div>
    </details>
  );
}

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} aria-label="BUILD, accueil" className="flex-none rounded-lg">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/logo.svg" alt="BUILD" width={94} height={27} />
    </Link>
  );
}

/** Image envoyée depuis l'administration, avec repli sur l'icône 3D de BUILD. */
export function Cover({ src, className }: { src: string | null; className?: string }) {
  return (
    <div className={cx("stage grid place-items-center", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src ? <img src={src} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" /> : <img src="/brand/build-3d.png" alt="" loading="lazy" className="h-20 w-20 object-contain" />}
    </div>
  );
}
