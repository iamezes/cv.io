"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { saveProgress } from "@/features/member/actions";

export function LessonActions({ lessonId, completed, started, previous, next, back }: { lessonId: string; completed: boolean; started: boolean; previous?: string; next?: string; back: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [failed, setFailed] = useState(false);

  // À l'ouverture : la leçon devient la dernière consultée, sans toucher à la position vidéo.
  useEffect(() => { void saveProgress(lessonId, {}); }, [lessonId, started]);

  const complete = () => start(async () => {
    const { ok } = await saveProgress(lessonId, { completed: true }).catch(() => ({ ok: false }));
    setFailed(!ok);
    if (ok) router.push(next ?? back);
  });

  return (
    <div className="mt-14 border-t border-line pt-6">
      {failed && <p role="alert" className="mb-4 text-danger">Ta progression n&apos;a pas été enregistrée. Réessaie.</p>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {previous ? <Link href={previous} className="btn btn-ghost"><ArrowLeft size={17} aria-hidden />Précédent</Link> : <span />}
        {completed ? (
          <div className="flex flex-wrap items-center gap-3"><span className="badge badge-accent py-2!"><Check size={14} aria-hidden />Terminé</span><Link href={next ?? back} className="btn btn-primary">{next ? "Suivant" : "Retour au programme"}<ArrowRight size={17} aria-hidden /></Link></div>
        ) : (
          <div className="flex flex-wrap gap-3">{next && <Link href={next} className="btn btn-ghost">Suivant</Link>}<button type="button" disabled={pending} onClick={complete} className="btn btn-primary"><Check size={17} aria-hidden />{pending ? "Enregistrement…" : "J'ai terminé"}</button></div>
        )}
      </div>
    </div>
  );
}
