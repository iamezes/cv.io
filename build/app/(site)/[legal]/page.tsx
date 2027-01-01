import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Empty } from "@/components/ui";
import { Markdown } from "@/components/markdown";
import { getSettings } from "@/services/content";

const pages = {
  "mentions-legales": { title: "Mentions légales", key: "mentions_legales" },
  cgv: { title: "Conditions générales de vente", key: "cgv" },
  confidentialite: { title: "Politique de confidentialité", key: "confidentialite" },
  cookies: { title: "Cookies", key: "cookies" },
} as const;
const find = (slug: string) => (Object.hasOwn(pages, slug) ? pages[slug as keyof typeof pages] : undefined);

export async function generateMetadata({ params }: PageProps<"/[legal]">): Promise<Metadata> {
  return { title: find((await params).legal)?.title };
}

export default async function LegalPage({ params }: PageProps<"/[legal]">) {
  const page = find((await params).legal);
  if (!page) notFound();
  const text = (await getSettings())[page.key];
  return (
    <div className="mx-auto w-[min(820px,calc(100%-40px))] pt-24 sm:pt-32">
      <h1 className="title-lg mb-12">{page.title}</h1>
      {text ? <Markdown>{text}</Markdown> : <Empty title="Ce document n'est pas encore publié.">Il le sera avant l&apos;ouverture des ventes.</Empty>}
    </div>
  );
}
