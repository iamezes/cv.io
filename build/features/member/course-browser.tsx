"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { Empty } from "@/components/ui";
import { percent } from "@/lib/utils";
import type { MemberCourse } from "@/services/member";
import { MemberCourseCard } from "./course-row";

const normalize = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function CourseBrowser({ courses, catalogue }: { courses: MemberCourse[]; catalogue?: boolean }) {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState(catalogue ? "default" : "recent");
  const state = (c: MemberCourse) => (c.total && c.completed === c.total ? "done" : c.lastLesson ? "doing" : "new");
  const shown = courses
    .filter((c) => normalize([c.title, c.summary, c.category, ...c.skills].join(" ")).includes(normalize(q.trim())))
    .filter((c) => !status || (status === "open" ? c.accessible : status === "locked" ? !c.accessible : state(c) === status))
    .sort((a, b) => sort === "title" ? a.title.localeCompare(b.title, "fr") : sort === "progress" ? percent(b.completed, b.total) - percent(a.completed, a.total)
      : sort === "recent" ? (b.lastActivity ?? "").localeCompare(a.lastActivity ?? "") : a.position - b.position);
  return (
    <>
      <div role="search" className="mb-8 grid gap-3 sm:grid-cols-[2fr_1fr_1fr]">
        <div className="relative"><Search size={18} aria-hidden className="absolute top-[15px] left-4 text-ink-3" /><input type="search" aria-label="Rechercher une formation" placeholder="Rechercher une formation…" value={q} onChange={(e) => setQ(e.target.value)} className="field pl-11" /></div>
        <select aria-label="Filtrer" value={status} onChange={(e) => setStatus(e.target.value)} className="field">
          <option value="">Toutes</option>
          {catalogue ? <><option value="open">Accessibles</option><option value="locked">Verrouillées</option></> : <><option value="new">À commencer</option><option value="doing">En cours</option><option value="done">Terminées</option></>}
        </select>
        <select aria-label="Trier" value={sort} onChange={(e) => setSort(e.target.value)} className="field">
          {catalogue ? <option value="default">Ordre conseillé</option> : <><option value="recent">Dernière activité</option><option value="progress">Progression</option></>}
          <option value="title">Titre, A à Z</option>
        </select>
      </div>
      <h2 className="sr-only">Résultats</h2>
      {shown.length ? <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{shown.map((c) => <MemberCourseCard key={c.id} course={c} />)}</div>
        : <Empty title="Aucune formation ne correspond.">Essaie un autre mot ou retire un filtre.</Empty>}
    </>
  );
}
