import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/env";
import { getCourses, getResources } from "@/services/content";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [courses, resources] = await Promise.all([getCourses(), getResources()]);
  return [
    ...["", "/methode", "/formations", "/ressources", "/tarifs", "/faq"].map((p) => ({ url: siteUrl() + p })),
    ...courses.map((c) => ({ url: `${siteUrl()}/formations/${c.slug}`, lastModified: c.updated_at })),
    ...resources.map((r) => ({ url: `${siteUrl()}/ressources/${r.slug}`, lastModified: r.updated_at })),
  ];
}
