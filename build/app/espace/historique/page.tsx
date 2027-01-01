import type { Metadata } from "next";
import { Empty, PageHeader } from "@/components/ui";
import { Pagination, pageOf } from "@/components/pagination";
import { ActivityList } from "@/features/member/activity";
import { getActivity } from "@/services/member";

export const metadata: Metadata = { title: "Historique" };
const SIZE = 30;

export default async function History({ searchParams }: PageProps<"/espace/historique">) {
  const page = pageOf((await searchParams).page);
  const rows = await getActivity(SIZE + 1, (page - 1) * SIZE);
  return <><PageHeader title="Historique">Tes chapitres terminés, consultations, téléchargements et achats.</PageHeader>{rows.length ? <div className="card px-6 py-3"><ActivityList items={rows.slice(0, SIZE)} /></div> : <Empty title="Ton activité apparaîtra ici." />}<Pagination page={page} hasNext={rows.length > SIZE} href={(p) => `/espace/historique?page=${p}`} /></>;
}
