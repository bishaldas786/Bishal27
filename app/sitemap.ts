import type { MetadataRoute } from "next";
import { SITE, pages } from "@/lib/data";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: SITE, priority: 1 }, ...pages.map((p) => ({ url: SITE + p.href, priority: 0.7 }))];
}
