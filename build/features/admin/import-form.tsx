"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Upload } from "lucide-react";
import { Notice } from "@/components/ui";
import { importFiles, type ImportReport } from "./import-actions";

// Sous la limite de 4,5 Mo par requête de Vercel.
const MAX = 3_500_000;
type File_ = { name: string; text: string };

export function ImportForm() {
  const [pending, start] = useTransition();
  const [files, setFiles] = useState<File_[]>([]);
  const [publish, setPublish] = useState(false);
  const [reports, setReports] = useState<ImportReport[]>([]);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  const run = (list: File_[], commit: boolean) => start(async () => {
    try {
      setReports(await importFiles(list, commit, publish));
      setDone(commit);
      setError("");
    } catch {
      setError("L'opération a échoué. Vérifiez votre connexion, puis relancez : ce qui est déjà importé ne sera pas dupliqué.");
    }
  });
  async function choose(picked: File[]) {
    if (!picked.length) return;
    setReports([]); setDone(false); setFiles([]);
    if (picked.length > 200) return setError("Importez 200 fichiers au maximum à la fois.");
    if (picked.reduce((n, f) => n + f.size, 0) > MAX) return setError("Ces fichiers dépassent 3,5 Mo au total. Importez-les en plusieurs fois.");
    const list = await Promise.all(picked.map(async (f) => ({ name: f.name, text: await f.text() })));
    setError(""); setFiles(list); run(list, false);
  }
  const valid = reports.filter((r) => !r.error).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-4">
        <label className="btn btn-ghost focus-within:outline-2 focus-within:outline-accent">
          <Upload size={17} aria-hidden />{files.length ? "Choisir d'autres fichiers" : "Choisir des fichiers Markdown"}
          <input type="file" multiple accept=".md,.markdown,.txt" disabled={pending} onChange={(e) => { void choose([...(e.target.files ?? [])]); e.target.value = ""; }} className="sr-only" />
        </label>
        {pending && <p role="status" className="text-ink-2">{files.length && !reports.length ? "Analyse en cours…" : "Import en cours…"}</p>}
      </div>
      {error && <Notice tone="error">{error}</Notice>}
      {reports.length > 0 && (
        <section aria-live="polite" className="space-y-5">
          <h2 className="title-sm">{done ? "Résultat de l'import" : "Aperçu, rien n'est encore enregistré"}</h2>
          <ul className="card divide-y divide-line px-5">
            {reports.map((r, i) => (
              <li key={i} className="py-4">
                <p className="font-medium">{r.href ? <Link href={r.href} className="hover:underline">{r.title}</Link> : r.title ?? r.file} {r.title && <span className="text-sm font-normal text-ink-3">{r.file}</span>}</p>
                {r.error && <p className="mt-1 text-danger">{r.error}</p>}
                {r.lines.map((l) => <p key={l} className="mt-1 text-ink-2">{l}</p>)}
                {r.warnings.map((w) => <p key={w} className="mt-1 text-sm text-warn">{w}</p>)}
              </li>
            ))}
          </ul>
          {!done && valid > 0 && (
            <div className="space-y-5">
              <label className="flex gap-3"><input type="checkbox" checked={publish} onChange={(e) => setPublish(e.target.checked)} className="check" /><span>Si la formation est déjà publiée, publier aussi les chapitres ajoutés</span></label>
              <button type="button" disabled={pending} onClick={() => run(files, true)} className="btn btn-accent">{pending ? "Un instant…" : `Importer ${valid} ${valid > 1 ? "fichiers" : "fichier"}`}</button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
