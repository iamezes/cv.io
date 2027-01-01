import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { Stat } from "@/features/admin/stat";
import { formatPrice } from "@/lib/utils";
import { getStats } from "@/services/admin";

export const metadata: Metadata = { title: "Statistiques" };

export default async function StatsPage() {
  const s = await getStats();
  return (
    <>
      <PageHeader title="Statistiques">Calculées en direct depuis la base, sur douze mois.</PageHeader>
      <div className="grid gap-4 sm:grid-cols-3"><Stat label="Chapitres terminés" value={s.lessons_completed} /><Stat label="Téléchargements" value={s.downloads} /><Stat label="Membres actifs sur 30 jours" value={s.active_members} /></div>
      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <Bars title="Chiffre d'affaires en euros" data={s.months.map((m) => ({ month: m.month, value: m.revenue }))} format={(v) => formatPrice(v)} />
        <Bars title="Inscriptions" data={s.months.map((m) => ({ month: m.month, value: m.signups }))} format={String} />
      </div>
    </>
  );
}

/** Une seule série : valeur étiquetée, barres ancrées à zéro, tableau lisible par un lecteur d'écran. */
function Bars({ title, data, format }: { title: string; data: { month: string; value: number }[]; format: (v: number) => string }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  const name = (m: string) => new Date(`${m}-15`).toLocaleDateString("fr-FR", { month: "short", year: "2-digit" });
  return (
    <section className="card p-6">
      <h2 className="title-sm mb-5">{title}</h2>
      <table className="w-full text-sm"><caption className="sr-only">{title} par mois</caption><tbody>
        {data.map((d) => <tr key={d.month}><th scope="row" className="w-20 py-1 text-left font-normal whitespace-nowrap text-ink-3">{name(d.month)}</th><td className="py-1"><div className="flex items-center gap-3"><div className="h-4 rounded-r bg-accent-deep" style={{ width: d.value ? `${Math.max(1, (d.value / max) * 75)}%` : 0 }} /><span className="whitespace-nowrap tabular-nums">{format(d.value)}</span></div></td></tr>)}
      </tbody></table>
    </section>
  );
}
