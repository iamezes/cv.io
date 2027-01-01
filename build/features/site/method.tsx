import Image from "next/image";

const steps = [
  { object: "recherche", title: "Choisis qui servir", text: "Pars des gens et de leur problème, pas d'un outil." },
  { object: "offre", title: "Construis ton offre", text: "Écris ta méthode une fois, puis applique-la avec ton IA." },
  { object: "vente", title: "Vends", text: "Propose un service clair à une entreprise qui en a besoin." },
  { object: "livraison", title: "Livre", text: "Automatise étape par étape, pour refaire à l'identique." },
];

export function MethodSteps() {
  return (
    <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {steps.map((s, i) => (
        <li key={s.title} className="card p-2.5">
          <div className="stage grid h-40 place-items-center"><Image src={`/objets/${s.object}.png`} alt="" width={92} height={92} /></div>
          <div className="p-4 pt-5"><h3 className="title-sm">{i + 1}. {s.title}</h3><p className="mt-2 text-ink-2">{s.text}</p></div>
        </li>
      ))}
    </ol>
  );
}
