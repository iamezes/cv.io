import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FavoriteButton } from "@/features/library/favorite-button";
import { ResourceView } from "@/features/library/resource-view";
import { TrackView } from "@/features/library/track-view";
import { getResource } from "@/services/content";
import { getFavoriteIds } from "@/services/member";

type Props = PageProps<"/espace/bibliotheque/[slug]">;
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await getResource((await params).slug))?.name };
}

export default async function MemberResource({ params }: Props) {
  const resource = await getResource((await params).slug);
  if (!resource) notFound();
  const favorites = await getFavoriteIds();
  return (
    <div className="max-w-[860px]">
      {resource.resource_contents && <TrackView id={resource.id} />}
      <ResourceView resource={resource} signedIn back="/espace/bibliotheque" favorite={<FavoriteButton id={resource.id} name={resource.name} favorite={favorites.includes(resource.id)} />} />
    </div>
  );
}
