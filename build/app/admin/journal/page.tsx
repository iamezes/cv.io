import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { Pagination, pageOf } from "@/components/pagination";
import { LogList } from "@/features/admin/log-list";
import { listLogs, PAGE_SIZE } from "@/services/admin";

export const metadata: Metadata = { title: "Journal" };

export default async function Journal({ searchParams }: PageProps<"/admin/journal">) {
  const page = pageOf((await searchParams).page);
  const logs = await listLogs({ page });
  return <><PageHeader title="Journal d'administration">Chaque création, modification, suppression et changement de droits, avec son auteur.</PageHeader><div className="card px-6 py-3"><LogList logs={logs.slice(0, PAGE_SIZE)} /></div><Pagination page={page} hasNext={logs.length > PAGE_SIZE} href={(p) => `/admin/journal?page=${p}`} /></>;
}
