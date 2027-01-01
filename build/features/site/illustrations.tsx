import Image from "next/image";
import { Check, FileText, Play } from "lucide-react";

/** Chaîne d'objets 3D reliés, reprise du site de référence. */
export function Chain({ steps }: { steps: { object: string; label: string }[] }) {
  return (
    <ol className="stage flex min-h-56 items-center justify-center px-3 py-10 sm:px-8">
      {steps.map((s, i) => (
        <li key={s.label} className="flex flex-1 items-start last:flex-none">
          <span className="relative flex w-12 flex-col items-center gap-2 text-center text-xs font-medium sm:w-20 sm:text-sm">
            <Image src={`/objets/${s.object}.png`} alt="" width={72} height={72} className="w-11 sm:w-[72px]" />
            {s.label}
          </span>
          {i < steps.length - 1 && <span aria-hidden className="mt-5 h-0.5 flex-1 rounded bg-accent/60 sm:mt-9" />}
        </li>
      ))}
    </ol>
  );
}

export function LessonPreview() {
  return (
    <div aria-hidden className="stage grid min-h-56 items-center gap-3 p-6 sm:grid-cols-[1.5fr_1fr] sm:p-9">
      <div className="relative aspect-video overflow-hidden rounded-2xl bg-[radial-gradient(circle_at_70%_30%,#22d96e55,#070b09_65%)] ring-1 ring-line-2">
        <span className="absolute inset-x-4 bottom-4 flex items-center gap-3 rounded-full bg-black/50 p-1.5 pr-4">
          <span className="grid h-8 w-8 flex-none place-items-center rounded-full bg-ink text-bg"><Play size={14} fill="currentColor" /></span>
          <span className="h-1 flex-1 rounded bg-ink/25"><span className="block h-full w-2/5 rounded bg-accent" /></span>
        </span>
      </div>
      <div className="hidden space-y-2 rounded-2xl bg-bg p-2.5 sm:block">
        {["La fenêtre", "L'humain", "Le marché et l'offre"].map((t, i) => (
          <p key={t} className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm ${i === 1 ? "bg-accent/20" : "bg-surface text-ink-2"}`}>
            <span className={`grid h-4.5 w-4.5 flex-none place-items-center rounded-full ${i === 0 ? "bg-accent text-bg" : i === 1 ? "ring-2 ring-accent" : "bg-ink/20"}`}>{i === 0 && <Check size={11} strokeWidth={3.5} />}</span>
            {t}
          </p>
        ))}
      </div>
    </div>
  );
}

export function SkillPreview() {
  return (
    <div aria-hidden className="stage grid min-h-56 place-items-center p-6 sm:p-9">
      <div className="w-full max-w-sm space-y-2 rounded-2xl bg-bg p-2.5">
        {["Prompt", "Skill IA", "Workflow"].map((t) => (
          <p key={t} className="flex items-center gap-3 rounded-xl bg-surface p-3 text-[15px] font-medium">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-raised"><FileText size={16} /></span>{t}
            <span className="badge badge-accent ml-auto"><Check size={13} />Prêt</span>
          </p>
        ))}
      </div>
    </div>
  );
}
