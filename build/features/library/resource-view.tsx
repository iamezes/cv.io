import Link from "next/link";
import type { ReactNode } from "react";
import { Download, Lock } from "lucide-react";
import { CopyButton } from "@/components/copy-button";
import { Markdown } from "@/components/markdown";
import { formatDate } from "@/lib/utils";
import type { getResource } from "@/services/content";
import { difficultyLabel, resourceAccess } from "./labels";

/** L'en-tête d'un skill (---) s'affiche en bloc de code ; la copie garde le texte d'origine. */
const showHeader = (text: string) => text.replace(/^---\n([\s\S]*?)\n---(?=\n|$)/, "```yaml\n$1\n```\n");

type Props = { resource: NonNullable<Awaited<ReturnType<typeof getResource>>>; signedIn: boolean; favorite?: ReactNode; back: string };

/** Le contenu n'est présent que si le RLS l'a renvoyé : rien de payant ne part vers le navigateur sinon. */
export function ResourceView({ resource: r, signedIn, favorite, back }: Props) {
  const c = r.resource_contents;
  return (
    <div>
      <Link href={back} className="text-accent-soft hover:underline">Toutes les ressources</Link>
      <div className="mt-5 flex flex-wrap items-start gap-6">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={r.image_url ?? "/brand/build-3d.png"} alt="" className="h-20 w-20 rounded-3xl object-cover" />
        <div className="min-w-0 flex-1 basis-72">
          <h1 className="title-md">{r.name}</h1>
          <p className="mt-2 text-ink-2">{r.description}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="badge">{r.resource_categories.name}</span><span className="badge">{difficultyLabel[r.difficulty]}</span>
            <span className="badge badge-accent">{resourceAccess[r.access]}</span>
            {r.tags.map((t) => <span key={t} className="badge">#{t}</span>)}
            {r.published_at && <span className="badge">{formatDate(r.published_at)}</span>}
          </div>
        </div>
      </div>
      <div className="mt-7 flex flex-wrap items-center gap-2">
        {c?.content && <CopyButton text={c.content} label="Copier le contenu" className="btn btn-accent" />}
        {c?.file_path && <a href={`/api/fichiers/ressource/${r.id}`} className="btn btn-primary"><Download size={17} aria-hidden />Télécharger</a>}
        {r.allow_share && <CopyButton text={`/ressources/${r.slug}`} icon="share" label="Partager" className="btn btn-ghost" />}
        {favorite}
      </div>
      {c ? (
        <div className="mt-10 space-y-10">
          {c.instructions && <section><h2 className="title-sm mb-4">Instructions</h2><Markdown>{c.instructions}</Markdown></section>}
          {c.content && <section className="card p-6 sm:p-8"><Markdown>{showHeader(c.content)}</Markdown></section>}
        </div>
      ) : (
        <div className="card mt-10 px-6 py-12 text-center">
          <Lock size={26} className="mx-auto text-accent" aria-hidden />
          <p className="title-sm mt-4">{r.access === "member" ? "Crée ton compte gratuit pour ouvrir cette ressource." : "Cette ressource est incluse dans une offre."}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {r.access === "product" && <Link href="/tarifs" className="btn btn-primary">Voir les offres</Link>}
            {!signedIn && <Link href={`/connexion?next=/espace/bibliotheque/${r.slug}`} className="btn btn-ghost">Se connecter</Link>}
            {!signedIn && r.access === "member" && <Link href={`/inscription?next=/espace/bibliotheque/${r.slug}`} className="btn btn-primary">Créer mon compte</Link>}
          </div>
        </div>
      )}
    </div>
  );
}
