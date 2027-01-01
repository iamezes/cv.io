import type { Metadata } from "next";
import { Empty, PageHeader } from "@/components/ui";
import { OrphanCleaner } from "@/features/admin/orphan-cleaner";
import { formatDate, formatSize } from "@/lib/utils";
import { listOrphanFiles } from "@/services/admin";

export const metadata: Metadata = { title: "Fichiers inutilisés" };

export default async function Files() {
  const files = await listOrphanFiles();
  return (
    <>
      <PageHeader title="Fichiers inutilisés">Fichiers envoyés depuis l&apos;administration il y a plus d&apos;un jour, et qui ne sont plus cités dans aucun contenu.</PageHeader>
      {files.length ? <>
        <p className="mb-5 text-ink-2">{formatSize(files.reduce((n, f) => n + f.size, 0))} à libérer.</p>
        <ul className="card mb-6 divide-y divide-line px-5">{files.map((f) => <li key={f.path} className="flex flex-wrap justify-between gap-x-5 gap-y-1 py-3.5"><span className="min-w-0 break-all">{f.path.slice(42)}</span><span className="text-sm text-ink-3">{f.bucket === "media" ? "Image publique" : "Fichier privé"}, {formatSize(f.size)}, {formatDate(f.created_at)}</span></li>)}</ul>
        <OrphanCleaner paths={files.map((f) => f.path)} />
      </> : <Empty title="Aucun fichier inutilisé." />}
    </>
  );
}
