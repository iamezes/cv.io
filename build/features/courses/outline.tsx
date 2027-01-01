import Link from "next/link";
import { Check, Circle, Lock } from "lucide-react";
import { cx } from "@/lib/utils";
import type { Course } from "@/services/content";

export function Outline({ course, accessible, progress, current }: { course: Course; accessible: boolean; progress: Map<string, { status: string }>; current?: string }) {
  return (
    <div className="space-y-6">
      {course.course_modules.map((m, i) => {
        const done = m.lessons.filter((l) => progress.get(l.id)?.status === "completed").length;
        return (
          <section key={m.id}>
            <div className="mb-2 flex items-baseline justify-between gap-3 px-3"><h3 className="font-semibold tracking-tight">{i + 1}. {m.title}</h3><span className="text-sm whitespace-nowrap text-ink-3 tabular-nums">{done}/{m.lessons.length}</span></div>
            <ol>
              {m.lessons.map((l) => {
                const open = accessible || l.is_preview;
                const status = progress.get(l.id)?.status;
                const icon = !open ? <Lock size={15} /> : status === "completed" ? <span className="grid h-5 w-5 place-items-center rounded-full bg-accent text-bg"><Check size={12} strokeWidth={3.5} /></span> : <Circle size={19} className={status ? "text-accent" : "text-ink/35"} />;
                const text = <><span className="grid w-5 flex-none place-items-center">{icon}</span><span className="flex-1">{l.title}<span className="sr-only">{!open ? ", verrouillé" : status === "completed" ? ", terminé" : status ? ", en cours" : ""}</span></span>{l.duration_minutes && <span className="text-sm text-ink-3">{l.duration_minutes} min</span>}</>;
                const style = "flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-[15px]";
                return <li key={l.id}>{open ? <Link href={`/espace/formations/${course.slug}/${l.id}`} aria-current={current === l.id ? "page" : undefined} className={cx(style, current === l.id ? "bg-accent/15" : "text-ink-2 hover:bg-ink/8 hover:text-ink")}>{text}</Link> : <span className={cx(style, "text-ink-3")}>{text}</span>}</li>;
              })}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
