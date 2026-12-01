import type { MetadataRoute } from "next";
import { getProducts } from "@/lib/catalog";
import { indexingEnabled, siteOrigin } from "@/lib/store-metadata";

export const dynamic = "force-dynamic";
export default function sitemap(): MetadataRoute.Sitemap {
  const origin = siteOrigin();
  if (!origin || !indexingEnabled()) return [];
  return ["/", "/products", "/help", "/policies", ...getProducts().map(({slug}) => "/products/" + slug)]
    .map((path) => ({ url: origin + path }));
}
