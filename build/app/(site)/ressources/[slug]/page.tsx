import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ResourceView } from "@/features/library/resource-view";
import { getUser } from "@/services/auth";
import { getResource } from "@/services/content";

export async function generateMetadata({ params }: PageProps<"/ressources/[slug]">): Promise<Metadata> {
  const r = await getResource((await params).slug);
  return r ? { title: r.name, description: r.description } : {};
}

export default async function PublicResource({ params }: PageProps<"/ressources/[slug]">) {
  const [resource, user] = await Promise.all([getResource((await params).slug), getUser()]);
  if (!resource) notFound();
  return <div className="mx-auto w-[min(860px,calc(100%-40px))] pt-20 sm:pt-28"><ResourceView resource={resource} signedIn={!!user} back="/ressources" /></div>;
}
