import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MemberLibrary } from "@/features/library/member-library";
import { getCategories } from "@/services/content";

type Props = PageProps<"/espace/categorie/[slug]">;
const find = async ({ params }: Props) => { const { slug } = await params; return (await getCategories()).find((c) => c.slug === slug); };

export async function generateMetadata(props: Props): Promise<Metadata> {
  return { title: (await find(props))?.name };
}

export default async function CategoryPage(props: Props) {
  const category = await find(props);
  if (!category) notFound();
  return <MemberLibrary title={category.name} intro={category.description} category={category.slug} />;
}
