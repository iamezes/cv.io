import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/espace", "/api", "/auth", "/commande"] }, sitemap: `${siteUrl()}/sitemap.xml` };
}
